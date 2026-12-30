/* The page is a film you move by scrolling. Each scene is a run of still frames; the scroll position picks the frame. */
(() => {
  // id, frames (filled by build), how long it lasts in screens, focus x for tall screens, how many log lines are written by its end, words
  const S = [
    ["open", .9, .5, 0, "AI agents that survive a crash.", "meshloop is a Python SDK. To see what it does, watch this machine pay a bill.", 1],
    ["pay", 1.7, .52, 7, "It is paying a bill. Then it dies.", "The log here is from a real run, killed on purpose."],
    ["gone", 1.3, .4, 7, "So, did it pay?", "The card may have been charged. It may not. The last step says started, and nothing says finished."],
    ["next", 1.1, .56, 8, "Another one takes over. It remembers nothing.", "Same job, new process."],
    ["habit", 1.4, .6, 8, "But the first machine had a habit.", "Before it took a step, it wrote the step down. Never the other way around."],
    ["road", 1.4, .55, 8, "So this is not a road. It is a log.", "It holds everything the machine ever did, one line after another."],
    ["read", 1.1, .62, 8, "The new machine reads it, line by line.", "It does none of it again."],
    ["last", 1.1, .5, 8, "Then the last line: charge card, started.", "After that, nothing."],
    ["twice", 1.2, .5, 8, "The easy thing is to guess.", "Guess wrong, and somebody pays twice."],
    ["ask", 1.3, .5, 10, "This machine says: I don't know.", "It stops, and it asks a person."],
    ["paid", 1.5, .47, 18, "The person checks the bank. Paid, once.", "The answer goes into the log, and the machine goes on."],
    ["kill", 1.8, .5, 18, "Who killed the first machine? I did.", "And the next one, and the next. At every step, until it got up every time."],
    ["mind", 1.8, .5, 18, "To think, it asks an AI model. Models fail.", "InferRoute sits in between. When one goes quiet, the question goes to the next."],
    ["dollar", 2.1, .5, 18, "A thousand machines ask at once. There is one dollar.", "A hundred get in. Nine hundred hear no. Not one cent more is spent."],
  ];
  // where to look on a narrow screen: [from frame, x]; and how far down the picture is cut when the screen is wider than it
  const X = { open: [[0, .7]], pay: [[0, .38], [15, .55], [30, .6]], gone: [[0, .42], [23, .7]], next: [[0, .5]], habit: [[0, .6]], road: [[0, .55]], read: [[0, .56]], twice: [[0, .34], [17, .5], [22, .68]],
    paid: [[0, .5], [28, .42]], mind: [[0, .4], [10, .6], [20, .41], [41, .55], [61, .5]] };
  const Y = { open: .3, next: 0, read: .1, twice: .3, paid: .12, mind: 0, dollar: 0 };
  const START = { pay: 5 };
  const LOG = [["run_started", "Pay invoice 1042."], ["model_requested", "turn 1"], ["model_responded", "find_invoice 1042"], ["tool_finished", "49.00 USD, unpaid"], ["model_requested", "turn 2"],
    ["model_responded", "charge_card 49.00"], ["tool_started", "charge_card  key 708683c7", "gap"], ["run_resumed", "a new process"], ["outcome_requested", "charge_card: did it happen?", "gap"], ["run_paused", "waiting for a person"],
    ["tool_finished", "the bank shows it: paid", "good"], ["model_requested", "turn 3"], ["model_responded", "send_receipt"], ["tool_started", "send_receipt  key 76f3d8b7"], ["tool_finished", "receipt sent", "good"],
    ["model_requested", "turn 4"], ["model_responded", "Invoice 1042 is paid."], ["run_finished", "answer", "good"]];
  const N = /*FRAMES*/{"open":1,"pay":73,"gone":46,"next":35,"habit":57,"road":54,"read":43,"last":41,"twice":42,"ask":47,"paid":53,"kill":71,"mind":83,"dollar":92}/*END*/;
  const $ = (i) => document.getElementById(i), film = $("film"), cv = $("c"), g = cv.getContext("2d", { alpha: false });
  const el = (t, h, c) => { const e = document.createElement(t); e.textContent = h; if (c) e.className = c; return e; };
  const says = S.map((s) => { const d = document.createElement("div"); d.append(el(s[6] ? "h1" : "h2", s[4]), el("p", s[5])); $("say").append(d); return d; });
  const lines = LOG.map((l, i) => { const li = el("li", "", l[2] || ""); li.append(el("span", i), el("span", l[0]), el("span", l[1])); $("log").append(li); return li; });
  const total = S.reduce((a, s) => a + s[1], 0);
  let W = 0, H = 0, dpr = 1, tall = false, small = "";
  const im = {}, asked = new Set();
  let live = 0; const queue = [];
  const key = (k, i) => k + i;
  function pump() {
    while (live < 8 && queue.length) {
      const [k, i] = queue.shift(), id = key(k, i); if (im[id]) continue;
      const x = new Image(); live++; x.decoding = "async";
      x.onload = () => { live--; im[id] = x; draw(); pump(); }; x.onerror = () => { live--; asked.delete(id); pump(); };
      x.src = `/meshloop/f/${k}/${String(i).padStart(3, "0")}${small}.webp`;
    }
  }
  function want(si) {   // this scene whole, the next two coarse first; what is asked last comes first
    const add = [];
    for (const [d, steps] of [[0, [8, 3, 1]], [1, [8, 2, 1]], [-1, [6]], [2, [10]]]) {
      const s = S[si + d]; if (!s) continue;
      for (const st of steps) for (let i = 0; i < N[s[0]]; i += st) { const id = key(s[0], i); if (!asked.has(id)) { asked.add(id); add.push([s[0], i]); } }
    }
    if (add.length) { queue.unshift(...add); pump(); }
  }
  function near(k, i) { for (let d = 0; d < N[k]; d++) { if (im[key(k, i - d)]) return im[key(k, i - d)]; if (im[key(k, i + d)]) return im[key(k, i + d)]; } return null; }
  function lookAt(k, f) { const a = X[k]; if (!a) return .5; let v = a[0][1]; for (let i = 1; i < a.length; i++) { const t = Math.min(1, Math.max(0, (f - a[i][0] + 3) / 3)); v += (a[i][1] - v) * t; } return v; }
  function put(k, x, fx, a, zoom = 1) {
    if (!x) return; const r = Math.max(W / x.width, H / x.height) * zoom, w = x.width * r, h = x.height * r;
    g.globalAlpha = a; g.drawImage(x, Math.min(0, Math.max(W - w, W / 2 - w * (tall ? fx : .5))), (H - h) * (Y[k] ?? .6), w, h); g.globalAlpha = 1;
  }
  let at = 0, on = -1;
  function draw() {
    let p = at * total, i = 0; while (i < S.length - 1 && p > S[i][1]) { p -= S[i][1]; i++; }
    const s = S[i], q = Math.min(1, p / s[1]), n = N[s[0]];
    const a = START[s[0]] || 0, f = Math.min(n - 1, a + Math.round(Math.min(1, q / .94) * (n - 1 - a)));   // the last moment of a scene holds, then dissolves
    put(s[0], near(s[0], f), lookAt(s[0], f), 1, s[0] === "open" ? 1 + q * .22 : 1);
    const nx = S[i + 1]; if (nx && q > .95) put(nx[0], near(nx[0], START[nx[0]] || 0), lookAt(nx[0], START[nx[0]] || 0), (q - .95) / .05);
    if (i !== on) { on = i; says.forEach((d, j) => d.classList.toggle("on", j === i)); want(i); }
    const from = i ? S[i - 1][3] : 0, m = Math.round(from + (s[3] - from) * Math.min(1, q / .7));
    lines.forEach((l, j) => { l.classList.toggle("on", j < m); l.classList.toggle("now", j === m - 1); });
    $("bar").style.transform = `scaleX(${at})`; $("cue").style.opacity = at > .012 ? 0 : 1;
  }
  let due = false;
  const read = () => { due = false; const r = film.getBoundingClientRect(); at = Math.min(1, Math.max(0, -r.top / (r.height - innerHeight))); draw(); };
  const ask = () => { if (!due) { due = true; requestAnimationFrame(read); } };
  function size() {
    dpr = Math.min(2, devicePixelRatio || 1); const r = cv.getBoundingClientRect(); W = cv.width = Math.round(r.width * dpr); H = cv.height = Math.round(r.height * dpr); tall = r.width / r.height < 1.5;
    if (!asked.size) small = Math.max(W, H * 1.78) < 1500 || r.width < 700 || (navigator.connection && navigator.connection.saveData) ? "s" : "";
    g.imageSmoothingQuality = "high"; read();
  }
  film.style.height = `${(total + 1) * 100}vh`;
  addEventListener("scroll", ask, { passive: true }); addEventListener("resize", size); size();
})();
