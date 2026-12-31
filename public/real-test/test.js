/* The page of /real-test. First it plays a recording of a real run (recorded.json, made by live/data/realtest.py), then the visitor
   chooses where the worker dies. Both are drawn from what the server sent and nothing else: every process number, exit code, log line and
   charge comes from a process that ran. The files of the order live in `run`, and go back to the server with the next act. */
(() => {
  const $ = (id) => document.getElementById(id), API = "/api/realtest", S = window.realScene, still = S.still, body = document.body;
  const el = (tag, text, name) => { const e = document.createElement(tag); if (text != null) e.textContent = text; if (name) e.className = name; return e; };
  const lines = (text) => text.split("\n").filter(Boolean), rows = (text) => lines(text).map((l) => JSON.parse(l));
  const count = (text, what) => rows(text).filter((l) => l.what === what).length, times = (n) => n === 1 ? "1 charge" : `${n || "No"} charges`;
  let run = null, mode = "", turn = 0;   // turn: each new start leaves the one before it behind

  /* ---- the server ---- */
  async function ask(body) {
    let answer;
    try { answer = await fetch(API, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout?.(60000) }); }
    catch { throw new Error("The server did not answer. Try again."); }
    const data = await answer.json().catch(() => null);
    if (!answer.ok || !data) throw new Error(data?.error || `The server answered ${answer.status}. Try again.`);
    return data;
  }
  const soon = (body) => ask(body).catch((e) => e);   // asked ahead, while the picture still plays; an error is shown when its turn comes
  const wrong = (text) => { $("wrong").textContent = text || ""; $("wrong").hidden = !text; };
  /** what the server said, or a button to ask it again */
  async function sure(first, body, me) {
    let r = await first; while (r instanceof Error && me === turn) { S.wait(false); held = true; wrong(r.message); main("Try again"); await new Promise((ok) => next = ok); if (me !== turn) return; wrong(); main(); held = false; r = await soon(body); } return r;
  }
  const files = () => ({ order: run.order, log: run.log, ledger: run.ledger });
  const keep = (data) => { for (const k of ["order", "log", "log_name", "ledger", "trace", "commit"]) run[k] = data[k]; run.workers.push(...data.processes); return data.processes.at(-1); };

  /* ---- the story: events for the picture, made from the answers of the server. [second, sentence, the technical word for it] ---- */
  const say = (t, text, code = "") => ({ t, say: text, code });
  /** the log as the picture shows it: the lines about a step, with their own numbers */
  const shown = (log) => rows(log).flatMap((l, n) => { const e = l.event, w = { reserve_item: ["", "lamp reserved"], charge_card: ["about to charge", e.reported ? /^Not/.test(e.output) ? "you: not charged" : "you: it was charged" : "charged"], send_receipt: ["", "receipt sent"] }[e.name], text = w?.[e.type === "tool_started" ? 0 : e.type === "tool_finished" ? 1 : 9]; return text ? [{ n, text, asked: e.type === "tool_started" }] : []; });
  const row = (t, r) => ({ t, do: "row", ...r });
  let told = 0;   // how many lines of the log are on the picture
  const fresh = () => { const all = shown(run.log), l = all.slice(told); told = all.length; return l; };
  const charge = (t, pid) => [{ t, do: "coin" }, { t: t + .75, do: "charge", pid }];
  const KILLED = { before: "It dies before it can charge.", intent: "It dies before the money moves.", charged: "It dies before it can write that down.", logged: "It dies right after writing that down." };

  function crashed(w, at) {   // the first process, up to the kill
    const [lamp, about, done] = fresh(), m = run.moment, e = []; let t = at;
    e.push({ t: t + .1, do: "lamp" }, row(t + .5, lamp)); t += 1.8;
    if (about) { e.push(say(t, "First it writes down its next step."), row(t + .4, about)); t += 2.2; }
    if (m === "charged" || m === "logged") { e.push(say(t, "Then it charges 42 dollars."), ...charge(t + .3, w.pid)); t += 2.1; }
    if (done) { e.push(say(t, "It writes that down too."), row(t + .3, done)); t += 1.8; }
    t += .5; e.push({ t, do: "kill", code: w.exit_code }, say(t + .1, KILLED[m], `kill -9 ends it at once. Exit code ${w.exit_code}.`), row(t + .9, { died: true, text: `process ${w.pid} died here` }));
    S.add(e, t + 2.7);
  }
  function ends(t, e, text, code) { const l = fresh().find((x) => x.text === "receipt sent"); e.push(say(t, text, code), { t: t + .1, do: "sent" }, row(t + .4, l), { t: t + .5, do: "glad" }); const n = count(run.ledger, "charge"); e.push({ t: t + 1, do: "count", text: times(n), bad: n !== 1 }); S.add(e, t + 3); }
  const news = (who, pid, t = 0) => [{ t, do: "sink" }, { t: t + .25, do: "enter", who, pid }];
  function resumed(w, here) {   // a new process, and what it finds in the log
    const e = [...(here ? [] : news(1, w.pid)), say(0, "A new robot opens the log.", `process ${w.pid}`), { t: 1.1, do: "read", long: 1.3 }], l = shown(run.log);
    if (!w.result.finished) { const at = S.events.findLast((x) => x.do === "row" && x.asked); S.mend((x) => { if (x === at) x.hot = S.end + 2.6; }); e.push(say(2.6, "“About to charge”. And then nothing."), say(4.8, "It will not guess. It asks a person.", "outcome_unknown: the log cannot tell"), { t: 5, do: "ask", text: "Did it go through?" }); return S.add(e, 7); }
    if (run.moment === "before") { const [about, done] = fresh(); told--; e.push(say(2.6, "No charge in there. So it charges."), row(2.9, about), ...charge(3.6, w.pid), row(4.6, done)); return ends(5.5, e, "One lamp, one charge."); }
    ends(2.6, e, "“Charged”. So it does not charge again.");
  }
  function answered(w, said, before, mine) {   // the person has looked, and a third process goes on
    const e = mine ? [] : [say(0, "The bank shows one charge. So: yes."), { t: .2, do: "point", text: "Yes" }]; let t = mine ? 0 : 2.4; const [you, about, done] = fresh(), again = said === "no"; you.text = mine ? you.text : you.text.replace("you:", "person:");
    e.push({ t, do: "ask", off: true }, row(t + .1, you), { t: t + .5, do: "point", off: true }, { t: t + .5, do: "leave" }, { t: t + .8, do: "enter", who: 0, pid: w.pid }, say(t, mine ? `Noted. Your answer goes in the log.` : "That goes in the log, for the next robot.", `process ${w.pid} goes on`)); t += 2.3;
    told--;   // the receipt comes at the end
    if (again) { e.push(say(t, "You said no. So it charges."), row(t + .2, about), ...charge(t + .7, w.pid), row(t + 1.7, done)); t += 2.7; }
    ends(t, e, again ? before ? "It charged twice: it trusts your answer." : "One lamp, one charge." : before ? "It finishes. One lamp, one charge." : "Nothing was charged: it trusts your answer.");
  }
  function control(p, m) {   // the same crash, for a worker that keeps no log
    const [a, b] = p.processes, n = count(p.ledger, "charge"), paid = m === "charged" || m === "logged", e = [{ t: .1, do: "leave" }, { t: .1, do: "clear", nolog: true }, { t: .9, do: "enter", who: 1, pid: a.pid }, say(0, "Now the same crash, without a log."), { t: 1.9, do: "lamp" }]; let t = 2.4;
    if (paid) { e.push(...charge(t, a.pid)); t += 1.1; }
    t += .5; e.push({ t, do: "kill", code: a.exit_code }); t += 1.5; e.push(say(t, "The next robot has nothing to read.", `process ${b.pid}`), ...news(0, b.pid, t)); t += 1.5; e.push(say(t + .4, paid ? "So it charges again." : "So it starts from the top."), { t: t + .3, do: "lamp" }, ...charge(t + .9, b.pid)); t += 2.2;
    e.push({ t: t + .2, do: "sent" }, { t: t + .3, do: "count", lamps: !paid, text: paid ? times(n) : `${count(p.ledger, "reserve")} lamps`, bad: true }, say(t, paid ? `One lamp, ${n === 2 ? "two" : n} charges.` : "One order, two lamps reserved.")); S.add(e, t + 3);
  }

  /* ---- the clock ---- */
  let t = 0, c = 0, last = 0, going = true, held = false, ended = null, was = null, since = 0, next = null, picked = 0;
  const done = () => new Promise((ok) => ended = ok);
  const words = (text, code = "") => { const key = text + "|" + code; if (key === was) return; was = key; $("say").textContent = text; $("code").textContent = code; if (!still) $("words").animate([{ opacity: 0, transform: "translateY(14px)" }, { opacity: 1, transform: "none" }], { duration: 260, easing: "cubic-bezier(.2,.7,.2,1)" }); };
  function frame(n) {
    requestAnimationFrame(frame); const dt = Math.min(.05, (n - last) / 1000); last = n; if (document.hidden || !S.V.W) return; if (going && !still) c += dt;
    if (mode === "pick") { picked += dt; return S.pick(still ? 3 : c, still ? 9 : picked); }
    const wait = t >= S.end - .001; if (going && !held) { t = Math.min(S.end, t + dt * (still ? .75 : 1)); S.wait(wait && !ended && busy, dt); }
    const l = S.events.filter((e) => e.say && e.t <= t).sort((a, b) => a.t - b.t).at(-1); if (l) words(l.say, l.code);
    let at = t; if (still) { at = Math.min(S.end, ...S.events.filter((e) => e.say && e.t > t).map((e) => e.t - .01)); }   // without movement: one settled picture for each sentence
    S.play(at, still ? 3 : c); if (t >= S.end - .001 && ended) { const f = ended; ended = null; f(); }
  }
  let busy = false;
  const main = (text) => { $("main").hidden = !text; if (text) $("main").textContent = text; };
  const tag = (text, on) => { $("tag").textContent = text; $("tag").classList.toggle("on", !!on); };
  const quiet = () => { next = ended = null; turn++; busy = held = false; S.wait(false); wrong(); $("answer").hidden = true; return turn; };
  const show = (m) => { mode = m; body.dataset.mode = m; $("where").hidden = m !== "pick"; $("pause").hidden = m === "pick"; $("again").hidden = m !== "pick" || !recorded; };
  const begin = () => { S.clear(); t = 0; told = 0; going = true; pauses(); };

  /** the recording: the same acts, with the answers the server gave that day */
  let recorded = null;
  async function recording() {
    const me = quiet(), R = recorded; begin(); show("play"); main("Try it yourself"); tag(`Recording of a real run, ${new Date(R.day + "T12:00").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}`); run = { moment: R.moment, workers: [], plain: null, day: R.day };
    S.add([say(0, "An order comes in: one lamp."), { t: 0, do: "clear" }, { t: .1, do: "enter", who: 0, pid: R.crash.processes[0].pid }], 0);
    const w = keep(R.crash); run.died = lines(run.log).length; crashed(w, 1.1); resumed(keep(R.resume)); answered(keep(R.answer), R.said, 1, false); run.plain = R.control; control(R.control, R.moment); draw(); S.ahead(0, S.end); await done(); if (me === turn) choose();
  }
  function choose(text) { quiet(); picked = 0; going = true; show("pick"); main(); tag("Your turn"); words("Where should it die?", "Each one starts and kills a real process."); wrong(text); }

  /** the visitor's own run */
  async function live(moment) {
    const me = quiet(); begin(); show("play"); main(); tag("Live: your own run", true); $("say").focus({ preventScroll: true }); const old = run; run = { moment, workers: [], plain: null };
    S.add([say(0, "Your order comes in: one lamp.", "The server starts a real process."), { t: 0, do: "clear" }, { t: .1, do: "enter", who: 0 }], 1.2); busy = true;
    const a = await soon({ action: "crash", moment }); if (me !== turn) return; if (a instanceof Error) { run = old; return choose(a.message); }
    const w = keep(a); run.died = lines(run.log).length; draw(); let more = { action: "resume", ...files() }, ahead = soon(more), plain = null; if (t < S.end) await done(); if (me !== turn) return;
    S.mend((e) => { if (e.do === "enter") { e.pid = w.pid; e.known = t + .1; } }); let from = S.end; crashed(w, .1); S.ahead(from, S.end); await done(); if (me !== turn) return;
    const r = await sure(ahead, more, me); if (me !== turn) return; const v = keep(r), body2 = { action: "control", order: run.order, moment }; plain = soon(body2); from = S.end; resumed(v); S.ahead(from, S.end); draw(); await done(); if (me !== turn) return;
    if (!v.result.finished) {
      busy = false; S.add([say(0, "Did the 42 dollars go through?", "The log cannot tell. The bank’s ledger can.")], .1); $("answer").hidden = false; const said = await new Promise((ok) => next = ok); if (me !== turn) return; $("answer").hidden = true; $("say").focus({ preventScroll: true }); busy = true;
      const had = count(run.ledger, "charge"), again = { action: "answer", answer: said, ...files() }, z = await sure(soon(again), again, me); if (me !== turn) return; const x = keep(z); from = S.end; answered(x, said, had, true); S.ahead(from, S.end); draw(); await done(); if (me !== turn) return;
    }
    const mine = count(run.ledger, "charge"), p = await sure(plain, body2, me); if (me !== turn) return; run.plain = p; busy = false; from = S.end; control(p, moment); S.ahead(from, S.end); draw(); await done(); if (me !== turn) return;
    const n = count(p.ledger, "charge"); S.add([mine > 1 ? say(0, "The second charge was your answer.", "Without the log, nobody even asks.") : n > 1 ? say(0, `With the log: ${times(mine).toLowerCase()}. Without: ${n}.`) : say(0, "With the log: 1 lamp. Without: 2.")], .1); main("Kill it again"); $("pause").hidden = true; next = () => choose();
  }

  /* ---- the buttons ---- */
  const pauses = () => { $("pause").setAttribute("aria-label", going ? "Pause" : "Play"); $("pause").classList.toggle("off", !going); };
  $("pause").onclick = () => { going = !going; pauses(); };
  $("main").onclick = () => { if (next) { const f = next; next = null; f(); } else choose(); };
  $("again").onclick = () => recording();
  document.querySelectorAll("[data-moment]").forEach((b) => b.onclick = () => live(b.dataset.moment));
  document.querySelectorAll("[data-said]").forEach((b) => b.onclick = () => { const f = next; next = null; f?.(b.dataset.said); });
  let before = true; $("open").onclick = () => { before = going; going = false; $("files").showModal(); $("files").scrollTop = 0; }; $("files").addEventListener("close", () => { going = before; pauses(); }); $("shut").onclick = () => $("files").close();
  $("files").addEventListener("click", (e) => { if (e.target === $("files")) $("files").close(); });
  $("save").onclick = () => save().catch((e) => { $("save").textContent = e.message; });
  $("cmd").textContent = `uv run ${location.origin}/real-test/order.py`;
  $("copy").onclick = async () => { try { await navigator.clipboard.writeText($("cmd").textContent); $("copy").textContent = "Copied"; } catch { getSelection().selectAllChildren($("cmd")); $("copy").textContent = "Selected"; } setTimeout(() => $("copy").textContent = "Copy", 1600); };

  /* ---- the real files, as they came ---- */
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
    $("which").textContent = run.day ? "The files of the recorded run." : "The files of your own run."; $("open").hidden = false; ledger($("ledger"), $("count"), run.ledger); term($("term"), run.workers); $("plain").hidden = !run.plain; if (run.plain) { ledger($("ledger2"), $("count2"), run.plain.ledger); term($("term2"), run.plain.processes); }
    $("file").textContent = `log/${run.log_name}`;
    $("log").replaceChildren(...lines(run.log).flatMap((l, i) => {
      const e = JSON.parse(l).event, li = el("li"), b = el("b"), code = el("code"), type = `"type":"${e.type}"`, at = l.indexOf(type); b.append(el("i", i), plain(e));
      if (at < 0) code.textContent = l; else code.append(l.slice(0, at), el("mark", type), l.slice(at + type.length)); li.append(b, code);
      return i + 1 === run.died ? [li, el("li", `Process ${run.workers[0].pid} died here`, "dead")] : [li];
    }));
    commit(run.commit);
  }
  async function save() {
    const own = await fetch("/real-test/order.py").then((r) => { if (!r.ok) throw 0; return r.text(); }).catch(() => { throw new Error("The download could not be made. Try again."); });
    const at = `real-test-${run.order}/`, seen = { note: "What the server answered about each process. The ledger names the same pids.", with_the_log: run.workers, without_the_log: run.plain?.processes ?? null };
    const all = { [`log/${run.log_name}`]: run.log, "ledger.jsonl": run.ledger, ...(run.trace && { "trace.json": run.trace }), "workers.json": JSON.stringify(seen, null, 1) + "\n", "order.py": own, "README.txt": readme() };
    if (run.plain) all["without-the-log/ledger.jsonl"] = run.plain.ledger;
    const a = el("a"); a.href = URL.createObjectURL(zip(Object.entries(all).map(([name, text]) => [at + name, text]))); a.download = `real-test-${run.order}.zip`; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); $("save").textContent = "Download them all";
  }
  function commit(id) { const url = `https://github.com/Raushan0303/agent-mesh/tree/${id}`; $("commit").href = $("source").href = url; $("commit").textContent = `meshloop at commit ${id.slice(0, 7)}`; }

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

  /* ---- begin ---- */
  addEventListener("resize", S.size);
  const fonts = document.fonts ? Promise.all(["700 32px Instrument"].map((f) => document.fonts.load(f))).catch(() => {}) : null;
  Promise.all([fetch("/real-test/recorded.json").then((r) => r.ok ? r.json() : null).catch(() => null), fonts]).then(([r]) => { recorded = r; S.size(); r ? recording() : choose(); requestAnimationFrame((n) => { last = n; frame(n); }); });
  fetch(API).then((r) => r.json()).then((d) => commit(d.commit)).catch(() => {});   // which meshloop runs there; and the server wakes up
  /** for the tests */
  window.realTest = { get t() { return t; }, set t(x) { t = x; }, get end() { return S.end; }, get mode() { return mode; }, get run() { return run; }, get waits() { return !$("answer").hidden; }, choose };
})();
