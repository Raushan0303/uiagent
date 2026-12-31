# /// script
# requires-python = ">=3.11"
# dependencies = [
#   "meshloop[otel] @ git+https://github.com/Raushan0303/agent-mesh@6e8bfc3e820f578a578bd8624528fce047e034ac",
#   "opentelemetry-sdk>=1.30",
# ]
# ///
"""Kill an agent with SIGKILL in the middle of an order, and let a new process finish it.

This is the file the page /real-test runs on its server. On your own machine (macOS or Linux):

    uv run order.py                  the whole test, on your terminal
    uv run order.py check FOLDER     check the files you downloaded from the page

The order and the money are made up. The model's replies come from a script, so there is no AI
call, no key and no network. The rest is real: the processes, the SIGKILL, the files, and the SDK
(meshloop, https://github.com/Raushan0303/agent-mesh, at the commit above).

An order is three steps that change the outside world: reserve the item, charge the card, send
the receipt. Each step adds a line to ``ledger.jsonl``. That file stands for the outside world:
meshloop does not know it exists. What meshloop knows is in its own file, the event log.

A worker told to hold at a moment prints ``@hold`` and stops there. Whoever started it reads that
line and sends SIGKILL, so the process always dies at the moment that was asked for.
"""

import asyncio
import json
import os
import re
import secrets
import signal
import subprocess
import sys
import tempfile
import threading
import time
from datetime import UTC, datetime
from pathlib import Path

ITEM, USD = "desk lamp", 42.0

# The four moments, in the order they come.
MOMENTS = {
    "before": "before the charge is in the log",
    "intent": "the log says 'about to charge', nothing is charged yet",
    "charged": "the charge is in the ledger, the log does not know",
    "logged": "the charge is in the ledger and in the log",
}

# What the person who looked at the ledger tells the run. The scripted model reads these words.
ANSWERS = {
    "yes": "Charged. A person looked: the charge is in the ledger.",
    "no": "Not charged. A person looked: there is no charge in the ledger.",
}

ORDER = re.compile(r"order-[a-z0-9]{8}")
WORKER_SECONDS = 20  # a worker that is still there after this is ended by the system


def new_order() -> str:
    return "order-" + "".join(secrets.choice("abcdefghjkmnpqrstuvwxyz23456789") for _ in range(8))


# ---- the outside world -------------------------------------------------------------------------


class Ledger:
    """The outside world: a file that only grows. Each line says which process wrote it."""

    def __init__(self, folder: Path) -> None:
        self.path = folder / "ledger.jsonl"

    def add(self, what: str, order: str, **more: object) -> None:
        line = {"at": datetime.now(UTC).isoformat(timespec="milliseconds"), "what": what}
        line |= {"order": order, **more, "pid": os.getpid()}
        with self.path.open("a", encoding="utf-8") as file:
            file.write(json.dumps(line) + "\n")
            file.flush()
            os.fsync(file.fileno())
        print(f"ledger: {what}", flush=True)

    def lines(self) -> list[dict]:
        if not self.path.exists():
            return []
        return [json.loads(line) for line in self.path.read_text("utf-8").splitlines()]

    def charges(self) -> int:
        return sum(line["what"] == "charge" for line in self.lines())


def hold(moment: str, wanted: str | None) -> None:
    """Stand still at ``moment`` when it is the wanted one, until the SIGKILL comes."""
    if moment == wanted:
        print(f"@hold {moment}", flush=True)
        time.sleep(WORKER_SECONDS)
        os._exit(3)  # nobody killed it


# ---- the worker with meshloop ------------------------------------------------------------------


def make_agent(folder: Path, order: str, wanted: str | None = None):
    from meshloop import Agent, Hooks, JsonlJournal, ToolContext, tool
    from meshloop.events import ToolFinished, ToolStarted
    from meshloop.testing import call, calls, reply

    ledger = Ledger(folder)

    @tool(side_effect=True)
    def reserve_item(order: str, item: str, ctx: ToolContext) -> str:
        """Reserve the item in stock."""
        ledger.add("reserve", order, item=item, key=ctx.idempotency_key)
        return f"Reserved: {item}."

    @tool(side_effect=True)
    def charge_card(order: str, usd: float, ctx: ToolContext) -> str:
        """Charge the customer's card."""
        ledger.add("charge", order, usd=usd, key=ctx.idempotency_key)
        hold("charged", wanted)
        return f"Charged {usd:.2f} USD."

    @tool(side_effect=True)
    def send_receipt(order: str, ctx: ToolContext) -> str:
        """Send the receipt."""
        ledger.add("receipt", order, key=ctx.idempotency_key)
        return "Receipt sent."

    class ScriptedModel:
        """Stands in for a real model. It only reads the conversation, as a model does: so a new
        process, which knows nothing, picks the right next step from what the log holds."""

        async def complete(self, request):
            results = {m.tool_call_id: str(m.content) for m in request.messages if m.role == "tool"}
            tries = [text for name, text in results.items() if name.startswith("charge-")]
            if "reserve-1" not in results:
                return calls(call("reserve_item", {"order": order, "item": ITEM}, id="reserve-1"))
            if not tries or tries[-1] == ANSWERS["no"]:
                again = f"charge-{len(tries) + 1}"
                return calls(call("charge_card", {"order": order, "usd": USD}, id=again))
            if "receipt-1" not in results:
                return calls(call("send_receipt", {"order": order}, id="receipt-1"))
            return reply(f"{order} is done.")

    class Watch(Hooks):
        """meshloop calls this right after it has stored an event."""

        def on_event(self, run_id, record):
            event = record.event
            if isinstance(event, ToolFinished) and event.name == "reserve_item":
                hold("before", wanted)
            if isinstance(event, ToolStarted) and event.name == "charge_card":
                hold("intent", wanted)
            if isinstance(event, ToolFinished) and event.name == "charge_card":
                hold("logged", wanted)

    return Agent(
        "scripted",
        system="You handle orders: reserve the item, charge the card, send the receipt.",
        tools=[reserve_item, charge_card, send_receipt],
        provider=ScriptedModel(),
        journal=JsonlJournal(folder / "log"),
        hooks=[Watch()],
    )


def log_path(folder: Path, order: str) -> Path:
    from meshloop import JsonlJournal

    return JsonlJournal(folder / "log").path(order)


async def worker(folder: Path, order: str, wanted: str | None, answer: str | None) -> dict:
    """One process: start the order, or go on with it from its log."""
    agent = make_agent(folder, order, wanted)
    if not log_path(folder, order).exists():
        result = await agent.arun(f"Handle {order}.", run_id=order)
    elif answer is None:
        result = await agent.arun(run_id=order)
    else:
        waiting = (await agent.aget(order)).unknown_outcomes
        result = await agent.arun(run_id=order, outcomes={c.id: ANSWERS[answer] for c in waiting})
    if result.finished:
        write_trace(folder, await agent.journal.load(order))
    return {
        "stop_reason": str(result.stop_reason.value),
        "finished": result.finished,
        "answer": result.answer,
        "unknown": [{"name": c.name, "arguments": c.arguments} for c in result.unknown_outcomes],
    }


def write_trace(folder: Path, records: list) -> None:
    """The run as OpenTelemetry spans, built from its log by meshloop's own export."""
    from meshloop.otel import export_run
    from opentelemetry.sdk.resources import Resource
    from opentelemetry.sdk.trace import TracerProvider
    from opentelemetry.sdk.trace.export import SimpleSpanProcessor
    from opentelemetry.sdk.trace.export.in_memory_span_exporter import InMemorySpanExporter

    spans = InMemorySpanExporter()
    tracer = TracerProvider(resource=Resource({"service.name": "real-test"}), shutdown_on_exit=False)
    tracer.add_span_processor(SimpleSpanProcessor(spans))
    export_run(records, tracer_provider=tracer, agent_name="orders", provider_name="scripted")
    trace = [json.loads(span.to_json()) for span in spans.get_finished_spans()]
    (folder / "trace.json").write_text(json.dumps(trace, indent=1) + "\n", encoding="utf-8")


# ---- the worker without a log ------------------------------------------------------------------


def plain_worker(folder: Path, order: str, wanted: str | None) -> None:
    """The same three steps with no log. After a crash, the retry starts from the top."""
    ledger = Ledger(folder)
    ledger.add("reserve", order, item=ITEM)
    hold("before", wanted)
    hold("intent", wanted)
    ledger.add("charge", order, usd=USD)
    hold("charged", wanted)
    hold("logged", wanted)
    ledger.add("receipt", order)


# ---- starting a worker, and killing it ---------------------------------------------------------


def run_process(
    kind: str,
    folder: Path,
    order: str,
    *,
    kill_at: str | None = None,
    answer: str | None = None,
    env: dict[str, str] | None = None,
    timeout: float = 15,
) -> dict:
    """Run one worker as a process of its own, and say what was seen of it from outside."""
    command = [sys.executable or "python3", os.path.abspath(__file__), kind, str(folder), order]
    command += [kill_at or "-", answer or "-"]
    seen: dict = {"pid": 0, "says": [], "signal": None, "exit_code": None, "result": None}
    with subprocess.Popen(
        command,
        stdin=subprocess.DEVNULL,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        text=True,
        encoding="utf-8",
        errors="replace",
        env=env,
        cwd=folder,
    ) as process:
        seen["pid"] = process.pid
        too_slow = threading.Timer(timeout, process.kill)
        too_slow.start()
        try:
            for line in process.stdout:
                line = line.rstrip("\n")
                if line.startswith("@hold "):
                    os.kill(process.pid, signal.SIGKILL)
                    seen["signal"] = "SIGKILL"
                    break
                if line.startswith("@result "):
                    seen["result"] = json.loads(line.removeprefix("@result "))
                elif line.startswith("@refused "):
                    seen["refused"] = line.removeprefix("@refused ")
                else:
                    seen["says"].append(line)
            errors = process.stderr.read()
            seen["exit_code"] = process.wait()
        finally:
            too_slow.cancel()
            process.kill()  # does nothing to a process that has ended
    if seen["exit_code"] != 0 and seen["signal"] is None and "refused" not in seen:
        raise RuntimeError(f"the worker ended with {seen['exit_code']}: {errors[-2000:]}")
    return seen


def only_this_folder() -> None:
    """Limits on a worker, set before it reads anything: little time, small files, no network."""
    import resource

    signal.alarm(WORKER_SECONDS)
    resource.setrlimit(resource.RLIMIT_CPU, (WORKER_SECONDS, WORKER_SECONDS))
    resource.setrlimit(resource.RLIMIT_FSIZE, (1_000_000, 1_000_000))
    resource.setrlimit(resource.RLIMIT_CORE, (0, 0))
    forbidden = ("socket.connect", "socket.bind", "socket.getaddrinfo", "socket.gethostbyname")
    forbidden += ("socket.sendto", "socket.sendmsg", "subprocess.Popen", "os.system", "os.exec")

    def refuse(event: str, arguments: tuple) -> None:
        if event in forbidden:
            raise PermissionError(f"a worker of this test may not use {event}")

    sys.addaudithook(refuse)


def as_worker(kind: str, folder: str, order: str, kill_at: str, answer: str) -> None:
    only_this_folder()
    from meshloop import LogError, ReplayError

    wanted = None if kill_at == "-" else kill_at
    if kind == "plain":
        plain_worker(Path(folder), order, wanted)
        return
    try:
        done = asyncio.run(
            worker(Path(folder), order, wanted, None if answer == "-" else answer)
        )
    except (LogError, ReplayError) as error:  # the log was changed: meshloop will not go on
        print("@refused " + " ".join(str(error).split()).replace(folder, "")[:300], flush=True)
        return
    print("@result " + json.dumps(done), flush=True)


# ---- on your own machine -----------------------------------------------------------------------


def show(title: str, seen: dict) -> None:
    print(f"\n{title}: process {seen['pid']}")
    for line in seen["says"]:
        print(f"  {line}")
    if seen["signal"]:
        print(f"  {seen['signal']} sent")
    print(f"  exit code {seen['exit_code']}")


def pick() -> str:
    print("When should the worker die?")
    for number, text in enumerate(MOMENTS.values(), 1):
        print(f"  {number}. {text}")
    number = input("1-4, Enter for 3: ").strip() or "3"
    return list(MOMENTS)[int(number) - 1] if number in ("1", "2", "3", "4") else "charged"


def whole_test() -> None:
    folder, order, moment = Path(tempfile.mkdtemp(prefix="real-test-")), new_order(), pick()
    ledger = Ledger(folder)
    show("Worker", run_process("worker", folder, order, kill_at=moment))
    seen = run_process("worker", folder, order)
    show("Restart from the log", seen)
    if not seen["result"]["finished"]:
        print("\nThe log cannot say if the card was charged, so the run stopped. The ledger:")
        print("  " + "\n  ".join(ledger.path.read_text("utf-8").splitlines()))
        yes = input("Is the charge there? y/n: ").strip().lower().startswith("y")
        seen = run_process("worker", folder, order, answer="yes" if yes else "no")
        show("Restart with your answer", seen)
    print(f"\nCharges with meshloop: {ledger.charges()}")

    plain = folder / "without-the-log"
    plain.mkdir()
    show("Same crash, no log", run_process("plain", plain, order, kill_at=moment))
    show("Retry", run_process("plain", plain, order))
    print(f"\nCharges without a log: {Ledger(plain).charges()}")
    print(f"\nThe files: {folder}")
    print(f"  {log_path(folder, order).relative_to(folder)}\n  ledger.jsonl\n  trace.json")


def check(folder: Path) -> None:
    """Read the downloaded files with meshloop, which checks the CRC-32 of every line."""
    from meshloop import JsonlJournal
    from meshloop.events import ToolFinished, ToolStarted

    order = Ledger(folder).lines()[0]["order"]
    records = asyncio.run(JsonlJournal(folder / "log").load(order))
    if not records:
        raise SystemExit(f"no log for {order} in {folder / 'log'}")
    print(f"{order}: {len(records)} entries, every checksum is right")
    started = {r.event.idempotency_key for r in records if isinstance(r.event, ToolStarted)}
    ended = [r.event for r in records if isinstance(r.event, ToolFinished)]
    print(f"steps started: {len(started)}, steps with a result: {len(ended)}")
    known = all(line["key"] in started for line in Ledger(folder).lines())
    print(f"every ledger line has a start in the log: {'yes' if known else 'NO'}")
    print(f"charges in the ledger: {Ledger(folder).charges()}")


if __name__ == "__main__":
    if sys.argv[1:2] in (["worker"], ["plain"]):
        as_worker(*sys.argv[1:])
    elif sys.argv[1:2] == ["check"] and len(sys.argv) == 3:
        check(Path(sys.argv[2]))
    else:
        whole_test()
