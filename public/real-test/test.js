/* The page of /real-test. It shows what the server sent and nothing else: every pid, exit code, log line and ledger line here
   comes from a process that ran. Between two clicks the files of the order live in `run`, and go back to the server with the
   next click. */
(() => {
  const $ = (id) => document.getElementById(id), API = "/api/realtest";
  const el = (tag, text, name) => { const e = document.createElement(tag); if (text != null) e.textContent = text; if (name) e.className = name; return e; };
  const lines = (text) => text.split("\n").filter(Boolean), rows = (text) => lines(text).map((l) => JSON.parse(l));
  const count = (text, what) => rows(text).filter((l) => l.what === what).length, times = (n) => n === 1 ? "1 charge" : `${n || "No"} charges`;
  let run = null, busy = false, ready = 0;

  /* ---- the server ---- */
  async function ask(body) {
    let answer;
    try { answer = await fetch(API, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout?.(60000) }); }
    catch { throw new Error("The server did not answer. Try again."); }
    const data = await answer.json().catch(() => null);
    if (!answer.ok || !data) throw new Error(data?.error || `The server answered ${answer.status}. Try again.`);
    return data;
  }
  const files = () => ({ order: run.order, log: run.log, ledger: run.ledger });
  const keep = (data) => { for (const k of ["order", "log", "log_name", "ledger", "trace", "commit"]) run[k] = data[k]; run.workers.push(...data.processes); return data.processes.at(-1); };

  /* ---- the acts, one for each button ---- */
  const acts = {
    async crash() {
      run = { moment: document.querySelector("[name=moment]:checked").value, workers: [], plain: null };
      const w = keep(await ask({ action: "crash", moment: run.moment })); run.died = lines(run.log).length;
      say("It died.", `Process ${w.pid} got ${w.signal} (kill -9): the system ends it at once, and it cannot clean up. Exit code ${w.exit_code}.`, ["resume", "Start a new worker"]);
    },
    async resume() {
      const w = keep(await ask({ action: "resume", ...files() }));
      if (w.result.finished) return done(`Process ${w.pid} read the log and went on from there. ${run.moment === "logged" ? "The log said “charged”, so it did not charge again." : "The log had no charge, so it charged once."}`);
      say("Did the charge go through?", "The log says “about to charge” and then nothing. So meshloop does not guess: it stops and asks. Look at the ledger.", ["yes", "Yes, it did"], ["no", "No, it did not"]);
    },
    yes: () => answer("yes"), no: () => answer("no"),
    async control() {
      const p = await ask({ action: "control", order: run.order, moment: run.moment }); run.plain = p;
      const n = count(p.ledger, "charge"), with_ = count(run.ledger, "charge");
      say(n > with_ ? `${n} charges without the log.` : `${times(n)} without the log.`, n > 1 ? `The retry knew nothing, so it started from the top and charged again. With the log: ${times(with_).toLowerCase()}.` : `It died before it charged, so the retry charged once. But it reserved the lamp ${count(p.ledger, "reserve")} times. Start over and kill it later to see two charges.`, ["save", "Download it all"]);
    },
    async save() {
      const own = await fetch("/real-test/order.py").then((r) => { if (!r.ok) throw 0; return r.text(); }).catch(() => { throw new Error("The download could not be made. Try again."); });
      const at = `real-test-${run.order}/`, seen = { note: "What the server answered about each process. The ledger names the same pids.", with_the_log: run.workers, without_the_log: run.plain?.processes ?? null };
      const all = { [`log/${run.log_name}`]: run.log, "ledger.jsonl": run.ledger, "trace.json": run.trace, "workers.json": JSON.stringify(seen, null, 1) + "\n", "order.py": own, "README.txt": readme() };
      if (run.plain) all["without-the-log/ledger.jsonl"] = run.plain.ledger;
      const a = el("a"); a.href = URL.createObjectURL(zip(Object.entries(all).map(([name, text]) => [at + name, text]))); a.download = `real-test-${run.order}.zip`; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    },
  };
  async function answer(said) {
    const had = count(run.ledger, "charge"), w = keep(await ask({ action: "answer", answer: said, ...files() }));
    done(said === "yes" && !had ? "The ledger had no charge, and you said yes. meshloop does what the person says, so it did not charge."
      : said === "no" && had ? "The ledger had the charge, and you said no. meshloop does what the person says, so it charged again."
      : `Process ${w.pid} wrote your answer in the log and finished the order.${said === "yes" ? " It did not charge again." : " It charged once."}`);
  }
  const done = (why) => say(`${times(count(run.ledger, "charge"))}.`, why, ["control", "Same crash, no log"], ["save", "Download it all"]);

  /* ---- the page ---- */
  let on = {};
  function say(head, why, one, two) {
    $("pick").hidden = true; $("show").hidden = $("again").hidden = false; $("head").textContent = head; $("why").textContent = why; buttons(one, two); draw();
    scrollTo(0, 0); $("head").focus({ preventScroll: true });
  }
  function buttons(one, two) {
    on = { one: one[0], two: two?.[0] }; $("one").textContent = one[1]; $("two").hidden = !two; if (two) $("two").textContent = two[1];
    ready = performance.now() + 450;   // a second tap that was meant for the last button does not press this one
  }
  function ledger(box, note, text) {
    box.replaceChildren(...lines(text).map((l) => el("div", l, JSON.parse(l).what === "charge" ? "charge" : "")));
    const n = count(text, "charge"); note.textContent = `${times(n)} in it.`; note.classList.toggle("bad", n > 1);
  }
  function term(box, workers) {
    box.replaceChildren(...workers.map((w) => {
      const d = el("div"); d.append(el("b", `process ${w.pid}`), "\n", ...w.says.map((s) => `  ${s}\n`));
      if (w.result && !w.result.finished) d.append("  stopped: asks a person\n"); if (w.signal) d.append(`  the server sends ${w.signal}\n`); d.append(`  exit code ${w.exit_code}`); return d;
    }));
  }
  const STEP = { reserve_item: "reserve the lamp", charge_card: "charge the card", send_receipt: "send the receipt" }, DONE = { reserve_item: "The lamp is reserved", charge_card: "The card is charged", send_receipt: "The receipt is sent" };
  const plain = (e) => ({
    run_started: "The order starts", model_requested: "Asks the model what to do", run_resumed: "A new process goes on", run_picked_up: "A new process goes on",
    model_responded: e.message?.tool_calls?.length ? `The model says: ${e.message.tool_calls.map((c) => STEP[c.name]).join(", ")}` : "The model says: done",
    tool_started: `About to ${STEP[e.name]}`, tool_finished: e.reported ? `You said: ${/^Not/.test(e.output) ? "not charged" : "charged"}` : DONE[e.name],
    outcome_requested: "Nobody knows if this happened", run_paused: "Stops, and waits for a person", run_finished: "The order is done",
  })[e.type] || e.type;
  function draw() {
    ledger($("ledger"), $("count"), run.ledger); term($("term"), run.workers); $("plain").hidden = !run.plain; if (run.plain) { ledger($("ledger2"), $("count2"), run.plain.ledger); term($("term2"), run.plain.processes); }
    $("file").textContent = `log/${run.log_name}`;
    $("log").replaceChildren(...lines(run.log).flatMap((l, i) => {
      const e = JSON.parse(l).event, li = el("li"), b = el("b"), code = el("code"), type = `"type":"${e.type}"`, at = l.indexOf(type); b.append(el("i", i), plain(e));
      if (at < 0) code.textContent = l; else code.append(l.slice(0, at), el("mark", type), l.slice(at + type.length)); li.append(b, code);
      return i + 1 === run.died ? [li, el("li", `Process ${run.workers[0].pid} died here`, "dead")] : [li];
    }));
    commit(run.commit);
  }
  function commit(id) { const url = `https://github.com/Raushan0303/agent-mesh/tree/${id}`; $("commit").href = $("code").href = url; $("commit").textContent = `meshloop at commit ${id.slice(0, 7)}`; }

  for (const id of ["one", "two"]) $(id).addEventListener("click", async () => {
    if (busy || performance.now() < ready) return; busy = true; $("wrong").hidden = true;
    const name = on[id], was = [$("one").textContent, $("two").textContent], bar = $("bar"), before = run && { ...run, workers: [...run.workers] };
    if (name !== "save") { $("one").textContent = "Running"; bar.classList.add("busy"); } $("one").disabled = $("two").disabled = true;
    try { await acts[name](); }
    catch (e) { run = before; $("one").textContent = was[0]; $("two").textContent = was[1]; $("wrong").textContent = e.message; $("wrong").hidden = false; }
    finally { busy = false; bar.classList.remove("busy"); $("one").disabled = $("two").disabled = false; }
  });
  function start() { run = null; $("wrong").hidden = true; $("show").hidden = $("again").hidden = true; $("pick").hidden = false; buttons(["crash", "Start it, then kill it"]); scrollTo(0, 0); }
  $("again").addEventListener("click", () => { if (!busy) start(); });
  $("cmd").textContent = `uv run ${location.origin}/real-test/order.py`;
  $("copy").addEventListener("click", async () => { try { await navigator.clipboard.writeText($("cmd").textContent); $("copy").textContent = "Copied"; } catch { getSelection().selectAllChildren($("cmd")); $("copy").textContent = "Selected"; } setTimeout(() => $("copy").textContent = "Copy", 1600); });
  start(); fetch(API).then((r) => r.json()).then((d) => commit(d.commit)).catch(() => {});   // which meshloop runs there; and the server wakes up

  /* ---- the download: a plain zip, made here from the files as they came ---- */
  const readme = () => `A real failure test of meshloop, order ${run.order}
meshloop commit ${run.commit}
https://github.com/Raushan0303/agent-mesh/tree/${run.commit}

log/${run.log_name}
    The event log, byte for byte as meshloop wrote it. Process ${run.workers[0].pid} was killed after line ${run.died}.
ledger.jsonl
    The outside world. Only the workers' tools write it. Each line has the pid of the process that wrote it,
    and the key of the log entry that announced it.
trace.json
    The run as OpenTelemetry spans, made from the log by meshloop's own export.
workers.json
    What the server saw of each process: pid, output, signal, exit code.${run.plain ? "\nwithout-the-log/ledger.jsonl\n    The same crash and a plain retry, without meshloop." : ""}
order.py
    The program that ran on the server.

Check these files (needs uv; it installs meshloop from the commit above):

    uv run order.py check .

It reads the log with meshloop, which checks the checksum of every line, and compares it with the ledger.
The files are not signed. To trust nobody, run the whole test yourself (macOS or Linux):

    uv run order.py

Without uv, with Python 3.11 or later:

    python3 -m venv venv
    venv/bin/pip install "meshloop[otel] @ git+https://github.com/Raushan0303/agent-mesh@${run.commit}" opentelemetry-sdk
    venv/bin/python order.py
`;
  const table = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ n >>> 1 : n >>> 1; return n >>> 0; });
  const crc = (bytes) => { let c = ~0; for (const b of bytes) c = table[(c ^ b) & 255] ^ c >>> 8; return ~c >>> 0; };
  function zip(entries) {
    const enc = new TextEncoder(), now = new Date(), day = Math.max(0, now.getFullYear() - 1980) << 9 | now.getMonth() + 1 << 5 | now.getDate(), time = now.getHours() << 11 | now.getMinutes() << 5 | now.getSeconds() >> 1, parts = [], index = []; let at = 0;
    const num = (...all) => { const v = new DataView(new ArrayBuffer(all.reduce((s, [, n]) => s + n, 0))); let o = 0; for (const [x, n] of all) { if (n === 2) v.setUint16(o, x, true); else v.setUint32(o, x, true); o += n; } return new Uint8Array(v.buffer); };
    for (const [name, text] of entries) {
      const n = enc.encode(name), d = enc.encode(text), about = [[20, 2], [2048, 2], [0, 2], [time, 2], [day, 2], [crc(d), 4], [d.length, 4], [d.length, 4], [n.length, 2], [0, 2]], head = num([0x04034b50, 4], ...about);
      parts.push(head, n, d); index.push(num([0x02014b50, 4], [20, 2], ...about, [0, 2], [0, 2], [0, 2], [0, 4], [at, 4]), n); at += head.length + n.length + d.length;
    }
    const size = index.reduce((s, p) => s + p.length, 0); return new Blob([...parts, ...index, num([0x06054b50, 4], [0, 2], [0, 2], [entries.length, 2], [entries.length, 2], [size, 4], [at, 4], [0, 2])], { type: "application/zip" });
  }

  /* ---- the paper: the same grain as the front page (see paper.js), as one small tile ---- */
  { const n = 192, rnd = (i) => { const x = Math.sin(i * 127.1 + 933.1) * 43758.5453; return x - Math.floor(x); }, at = (a, x, y) => a[(y + n) % n * n + (x + n) % n], soft = (a) => a.map((_, i) => { let s = 0; for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) s += at(a, i % n + k, (i / n | 0) + j); return s / 9; });
    const h = soft(Float32Array.from({ length: n * n }, (_, i) => rnd(i))), h2 = soft(soft(h)), c = el("canvas"); c.width = c.height = n; const g = c.getContext("2d"), d = g.createImageData(n, n);
    for (let i = 0; i < n * n; i++) { const x = i % n, y = i / n | 0, v = (at(h, x + 1, y + 1) - at(h, x - 1, y - 1)) * .5 + (at(h2, x + 2, y + 2) - at(h2, x - 2, y - 2)) * 1.1; d.data.fill(v < 0 ? 255 : 30, i * 4, i * 4 + 3); d.data[i * 4 + 3] = Math.min(30, Math.abs(v) * 80); }
    g.putImageData(d, 0, 0); document.documentElement.style.setProperty("--grain", `url(${c.toDataURL()})`);
    const top = Array.from({ length: 81 }, (_, i) => `${i * 1.25}% ${(6 + 5 * Math.sin(i * .37) + 7 * rnd(i + 7)).toFixed(1)}px`); document.querySelector(".sheet").style.clipPath = `polygon(${top.join(",")},100% 100%,0 100%)`; }
})();
