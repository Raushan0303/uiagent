"""The server side of /real-test: it starts real worker processes, kills them, and returns what
they left on disk.

A process cannot live between two requests here, so each request does one whole act: start a
worker and kill it at the moment the visitor picked, or start a new worker on the files the last
one left. Between requests those files live in the visitor's browser. What comes back is
therefore untrusted: its size and shape are checked here, it is written only into a new folder of
its own, and it is read as JSON only. meshloop then checks each line of the log again, with its
checksum, and refuses one that was changed. There is no signature: a visitor who rewrites their
own files, checksums and all, changes only what they see themselves.

    GET                                            which meshloop runs here
    POST {"action": "crash", "moment"}             start an order, kill its worker
    POST {"action": "resume", "order", "log", "ledger"}            a new worker goes on
    POST {"action": "answer", "answer": "yes"|"no", and the same}  ... with a person's answer
    POST {"action": "control", "order", "moment"}  the same crash and a retry, without a log

The workers are in public/real-test/order.py, the file that visitors download too. vercel.json
puts it next to this function.
"""

import json
import os
import platform
import re
import sys
import tempfile
import threading
from http.server import BaseHTTPRequestHandler
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.append(str(ROOT / "public" / "real-test"))
import order as test  # noqa: E402

COMMIT = re.search(r"agent-mesh@([0-9a-f]{40})", (ROOT / "requirements.txt").read_text())[1]

MAX_BODY = 64_000
MAX_LOG, MAX_LOG_LINES = 40_000, 80
MAX_LEDGER, MAX_LEDGER_LINES = 6_000, 12
TOOLS = {"reserve_item", "charge_card", "send_receipt"}
LEDGER_KEYS = {
    "reserve": {"at", "what", "order", "item", "key", "pid"},
    "charge": {"at", "what", "order", "usd", "key", "pid"},
    "receipt": {"at", "what", "order", "key", "pid"},
}
AT = re.compile(r"\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}\+00:00")
KEY = re.compile(r"[0-9a-f]{32}")

# Workers at the same time in one server instance. One more visitor is asked to try again.
busy = threading.BoundedSemaphore(4)


class Refused(Exception):
    def __init__(self, status: int, why: str) -> None:
        super().__init__(why)
        self.status, self.why = status, why


# ---- what the browser sends back ---------------------------------------------------------------


def _object(text: str) -> dict:
    try:
        value = json.loads(text)
    except (ValueError, RecursionError):
        raise Refused(400, "That is not JSON.") from None
    if not isinstance(value, dict):
        raise Refused(400, "That is not a JSON object.")
    return value


def _lines(text: object, name: str, most: int, most_lines: int) -> list[dict]:
    if not isinstance(text, str) or not text.endswith("\n") or not text.isascii():
        raise Refused(400, f"The {name} is not a text file of whole lines.")
    lines = text[:-1].split("\n")
    if len(text) > most or len(lines) > most_lines:
        raise Refused(413, f"The {name} is too large for this test.")
    return [_object(line) for line in lines]


def check_order(order: object) -> str:
    if not isinstance(order, str) or not test.ORDER.fullmatch(order):
        raise Refused(400, "That is not an order of this test.")
    return order


def check_moment(moment: object) -> str:
    if not isinstance(moment, str) or moment not in test.MOMENTS:
        raise Refused(400, "That is not one of the four moments.")
    return moment


def check_log(text: object, order: str) -> str:
    """Whether this can be the log of ``order``. meshloop checks the rest when it loads it."""
    records = _lines(text, "event log", MAX_LOG, MAX_LOG_LINES)
    for seq, record in enumerate(records):
        event = record.get("event")
        if set(record) != {"v", "seq", "at", "event", "crc"} or not isinstance(event, dict):
            raise Refused(422, f"Line {seq} of the event log is not one that meshloop wrote.")
        call = event.get("call")
        names = [event.get("name"), call.get("name") if isinstance(call, dict) else None]
        if any(name is not None and name not in TOOLS for name in map(_word, names)):
            raise Refused(422, f"Line {seq} of the event log names a step this order has not.")
    first = records[0]["event"]
    if first.get("type") != "run_started" or first.get("run_id") != order:
        raise Refused(422, "This event log belongs to another order.")
    return text


def _word(value: object) -> str | None:
    return value if value is None or isinstance(value, str) else "?"


def check_ledger(text: object, order: str) -> str:
    for number, line in enumerate(_lines(text, "ledger", MAX_LEDGER, MAX_LEDGER_LINES)):
        what = line.get("what")
        good = (
            isinstance(what, str)
            and set(line) == LEDGER_KEYS.get(what)
            and line["order"] == order
            and isinstance(line["at"], str)
            and AT.fullmatch(line["at"])
            and isinstance(line["key"], str)
            and KEY.fullmatch(line["key"])
            and type(line["pid"]) is int
            and 0 < line["pid"] < 2**31
            and line.get("item", test.ITEM) == test.ITEM
            and line.get("usd", test.USD) == test.USD
        )
        if not good:
            raise Refused(422, f"Line {number} of the ledger is not one that this test wrote.")
    return text


# ---- the acts ----------------------------------------------------------------------------------


def worker_env() -> dict[str, str]:
    """What a worker needs to start Python, and nothing else of this server's environment."""
    keep = ("LD_LIBRARY_PATH", "PYTHONHOME", "SYSTEMROOT")
    env = {name: os.environ[name] for name in keep if name in os.environ}
    # On Vercel this path is relative to the project, and a worker runs in its own folder.
    env["PYTHONPATH"] = os.pathsep.join(os.path.abspath(p) for p in sys.path if p)
    if sys.pycache_prefix:
        env["PYTHONPYCACHEPREFIX"] = os.path.abspath(sys.pycache_prefix)
    return env | {"PYTHONDONTWRITEBYTECODE": "1", "LANG": "C.UTF-8"}


def run(kind: str, folder: Path, order: str, **how: str | None) -> dict:
    seen = test.run_process(kind, folder, order, env=worker_env(), **how)
    if "refused" in seen:
        raise Refused(422, f"meshloop refused this log: {seen['refused']}")
    return {name: seen[name] for name in ("pid", "says", "signal", "exit_code", "result")}


def left_behind(folder: Path, order: str) -> dict:
    """The files as they are on disk now."""
    log = test.log_path(folder, order)
    trace = folder / "trace.json"
    return {
        "order": order,
        "log": log.read_text("ascii"),
        "log_name": log.name,
        "ledger": (folder / "ledger.jsonl").read_text("ascii"),
        "trace": trace.read_text("ascii") if trace.exists() else None,
        "commit": COMMIT,
    }


def crash(body: dict, folder: Path) -> dict:
    order, moment = test.new_order(), check_moment(body.get("moment"))
    seen = run("worker", folder, order, kill_at=moment)
    return {"processes": [seen], **left_behind(folder, order)}


def go_on(body: dict, folder: Path, answer: str | None = None) -> dict:
    order = check_order(body.get("order"))
    log, ledger = check_log(body.get("log"), order), check_ledger(body.get("ledger"), order)
    path = test.log_path(folder, order)
    path.parent.mkdir(mode=0o700)
    path.touch(mode=0o600)
    path.write_text(log, "ascii")
    (folder / "ledger.jsonl").write_text(ledger, "ascii")
    seen = run("worker", folder, order, answer=answer)
    return {"processes": [seen], **left_behind(folder, order)}


def with_answer(body: dict, folder: Path) -> dict:
    answer = body.get("answer")
    if answer not in ("yes", "no"):
        raise Refused(400, "The answer is yes or no.")
    return go_on(body, folder, answer)


def control(body: dict, folder: Path) -> dict:
    order, moment = check_order(body.get("order")), check_moment(body.get("moment"))
    seen = [run("plain", folder, order, kill_at=moment), run("plain", folder, order)]
    return {"processes": seen, "ledger": (folder / "ledger.jsonl").read_text("ascii")}


ACTS = {
    "crash": (crash, {"action", "moment"}),
    "resume": (go_on, {"action", "order", "log", "ledger"}),
    "answer": (with_answer, {"action", "order", "log", "ledger", "answer"}),
    "control": (control, {"action", "order", "moment"}),
}


def act(raw: bytes) -> dict:
    """One request: check it, run its processes in a new folder, and remove the folder."""
    try:
        body = _object(raw.decode("utf-8"))
    except UnicodeDecodeError:
        raise Refused(400, "That is not JSON.") from None
    name = body.get("action")
    if not isinstance(name, str) or name not in ACTS:
        raise Refused(400, "There is no such action.")
    do, fields = ACTS[name]
    if set(body) != fields:
        raise Refused(400, f"This action takes {', '.join(sorted(fields))}.")
    if not busy.acquire(timeout=5):
        raise Refused(503, "Too many tests at the same moment. Try again.")
    try:
        with tempfile.TemporaryDirectory(prefix="real-test-") as folder:
            return do(body, Path(folder).resolve())
    finally:
        busy.release()


class handler(BaseHTTPRequestHandler):
    timeout = 20  # for a body that never comes

    def do_GET(self) -> None:
        self._send(200, {"commit": COMMIT, "python": platform.python_version()})

    def do_POST(self) -> None:
        try:
            self._send(200, act(self._body()))
        except Refused as refused:
            self._send(refused.status, {"error": refused.why})
        except Exception as error:
            # The kind of error only: a message could quote what a visitor sent.
            print(f"real-test: {type(error).__name__}", file=sys.stderr)
            self._send(500, {"error": "The server could not run this. Try again."})

    def _body(self) -> bytes:
        """The request's body, never more than ``MAX_BODY`` of it. A proxy may send it in chunks."""
        if self.headers.get("transfer-encoding", "").lower() != "chunked":
            return self.rfile.read(self._size(self.headers.get("content-length", ""), 10))
        body = b""
        while size := self._size(self.rfile.readline(100).split(b";")[0].decode("latin-1"), 16):
            body += self.rfile.read(size)
            self._size(str(len(body)), 10)
            self.rfile.readline(3)
        while self.rfile.readline(1000).strip():  # trailers
            pass
        return body

    def _size(self, text: str, base: int) -> int:
        if not re.fullmatch(r"[0-9a-fA-F]{1,12}", text.strip()):
            raise Refused(411, "Say how long the request is.")
        try:
            size = int(text, base)
        except ValueError:
            raise Refused(411, "Say how long the request is.") from None
        if size > MAX_BODY:
            raise Refused(413, "That is too large for this test.")
        return size

    def _send(self, status: int, answer: dict) -> None:
        data = json.dumps(answer).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        if status >= 400:
            self.close_connection = True
            self.send_header("Connection", "close")
        self.end_headers()
        self.wfile.write(data)

    def log_request(self, *_: object) -> None:
        """Nothing about visitors is written down here."""


if __name__ == "__main__":  # for `next dev`, which sends /api/realtest here: see next.config.ts
    from http.server import ThreadingHTTPServer

    port = int(sys.argv[1]) if len(sys.argv) > 1 else 5328
    ThreadingHTTPServer(("127.0.0.1", port), handler).serve_forever()
