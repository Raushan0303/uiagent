/* The front page's film. Each scene is a piece of the 3D world in world.js. Scrolling moves through it, and while nobody
   scrolls the scene goes on by itself, so nothing ever stands still. Where the world cannot be drawn, still frames are. */
(() => {
  // id, how long it lasts in screens, log lines written by its end, headline, words, pieces of the film [shot, from, to] in film seconds
  const S = [
    ["open", 1, 0, "AI agents that survive a crash.", "meshloop is a Python SDK. To see what it does, watch this machine pay a bill.", [["s15", 114.9, 118.4]]],
    ["pay", 1.5, 7, "It is paying a bill. Then it dies.", "The log here is from a real run, killed on purpose.", [["s1", .1, 8.2]]],
    ["gone", 1.2, 7, "So, did it pay?", "The card may have been charged. It may not. The last step says started, and nothing says finished.", [["s2", 8.35, 11.75], ["s2b", 11.85, 14.9]]],
    ["next", 1.1, 8, "Another one takes over. It remembers nothing.", "Same job, new process.", [["s3", 15.05, 17.05], ["s3b", 17.15, 20.1]]],
    ["habit", 1.3, 8, "But the first machine had a habit.", "Before it took a step, it wrote the step down. Never the other way around.", [["s4", 20.25, 28.4]]],
    ["road", 1.3, 8, "So this is not a road. It is a log.", "It holds everything the machine ever did, one line after another.", [["s5", 28.55, 36.3]]],
    ["read", 1.1, 8, "The new machine reads it, line by line.", "It does none of it again.", [["s8", 63.9, 70.1]]],
    ["last", 1.1, 8, "Then the last line: charge card, started.", "After that, nothing.", [["s9", 70.25, 76.1]]],
    ["twice", 1.1, 8, "The easy thing is to guess.", "Guess wrong, and somebody pays twice.", [["s10", 76.25, 82.3]]],
    ["ask", 1.2, 10, "This machine says: I don't know.", "It stops, and it asks a person.", [["s11", 82.45, 86.9], ["s11b", 87, 89.2]]],
    ["paid", 1.4, 18, "The person checks the bank. Paid, once.", "The answer goes into the log, and the machine goes on.", [["s12", 89.35, 93.05], ["s12b", 93.15, 96.9]]],
    ["kill", 1.6, 18, "Who killed the first machine? I did.", "And the next one, and the next. At every step, until it got up every time.", [["s14", 102.85, 114.7]]],
    ["mind", 1.6, 18, "To think, it asks an AI model. Models fail.", "InferRoute sits in between. When one goes quiet, the question goes to the next.", [["s6", 36.45, 41.55], ["s6b", 41.65, 45.25], ["s6c", 45.35, 48.3]]],
    ["dollar", 1.8, 18, "A thousand machines ask at once. There is one dollar.", "A hundred get in. Nine hundred hear no. Not one cent more is spent.", [["s7", 48.45, 54.35], ["s7b", 54.45, 63.7]]],
  ];
  // where to look on a narrow screen: [part of the scene, x]; and how far down the picture is cut when the screen is wider than it
  const X = { open: [[0, .86]], pay: [[0, .38], [.2, .55], [.4, .6]], gone: [[0, .42], [.5, .77]], next: [[0, .5]], habit: [[0, .6]], road: [[0, .55]], read: [[0, .74]], twice: [[0, .34], [.4, .5], [.53, .68]],
    paid: [[0, .5], [.52, .42]], mind: [[0, .4], [.12, .6], [.24, .41], [.5, .55], [.75, .5]] };
  const Y = { open: .3, next: 0, read: .1, twice: .3, paid: .12, mind: 0, dollar: 0 };
  const LOG = [["run_started", "Pay invoice 1042."], ["model_requested", "turn 1"], ["model_responded", "find_invoice 1042"], ["tool_finished", "49.00 USD, unpaid"], ["model_requested", "turn 2"],
    ["model_responded", "charge_card 49.00"], ["tool_started", "charge_card  key 708683c7", "gap"], ["run_resumed", "a new process"], ["outcome_requested", "charge_card: did it happen?", "gap"], ["run_paused", "waiting for a person"],
    ["tool_finished", "the bank shows it: paid", "good"], ["model_requested", "turn 3"], ["model_responded", "send_receipt"], ["tool_started", "send_receipt  key 76f3d8b7"], ["tool_finished", "receipt sent", "good"],
    ["model_requested", "turn 4"], ["model_responded", "Invoice 1042 is paid."], ["run_finished", "answer", "good"]];
  const N = {"open":1,"pay":73,"gone":46,"next":35,"habit":57,"road":54,"read":43,"last":41,"twice":42,"ask":47,"paid":53,"kill":71,"mind":83,"dollar":92};   // still frames a scene has
  const $ = (i) => document.getElementById(i), film = $("film"), stage = film.querySelector(".stage"), bar = $("bar"), cue = $("cue");
  const el = (t, h, c) => { const e = document.createElement(t); e.textContent = h; if (c) e.className = c; return e; };
  const says = S.map((s, i) => { const d = document.createElement("div"); d.append(el(i ? "h2" : "h1", s[3]), el("p", s[4])); $("say").append(d); return d; });
  const lines = LOG.map((l, i) => { const li = el("li", "", l[2] || ""); li.append(el("span", i), el("span", l[0]), el("span", l[1])); $("log").append(li); return li; });
  const total = S.reduce((a, s) => a + s[1], 0), still = matchMedia("(prefers-reduced-motion:reduce)").matches, touch = matchMedia("(pointer:coarse)").matches;
  const D = S.map((s) => s[5].reduce((a, g) => a + g[2] - g[1], 0)), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  let cv = $("c"), world = null, stills = null;
  film.style.height = `${(total + 1) * 100}vh`;

  // the size of the picture: as sharp as this machine can draw while every frame arrives in time
  let cw = 1, ch = 1, under = .27, level = 0, ceiling = 0; const STEP = [1, .84, .7, .59, .5, .42, .35];
  function shape() {
    const r = stage.getBoundingClientRect(); cw = r.width; ch = r.height; under = $("band").offsetHeight / ch * .9;
    const dpr = Math.min(2, devicePixelRatio || 1), most = Math.sqrt((touch ? 1.5e6 : 4.2e6) / (cw * ch)), s = Math.min(dpr, most) * STEP[level];
    if (world) world.size(cw * s, ch * s); if (stills) stills.size();
  }
  const pace = { a: [], best: 34, calm: 0, slow: 0 };
  function judge(ms) {   // called for every drawn frame with the time since the one before
    pace.a.push(ms); if (pace.a.length < 40) return;
    const a = pace.a.sort((x, y) => x - y)[26]; pace.a = [];   // two frames of three are at least this quick: one hiccup says nothing
    pace.best = Math.min(pace.best, Math.max(6.5, a));
    const late = a > 18.6 || (a > pace.best * 1.35 && a > 10.5 && level < 2);
    if (late) { pace.calm = 0; if (level < STEP.length - 1) { ceiling = Math.max(ceiling, level + 1); level++; shape(); } else if (a > 90 && ++pace.slow > 7) toStills(); }
    else { pace.slow = 0; pace.calm++; if (pace.calm > 5 && level > ceiling) { pace.calm = 0; level--; shape(); } else if (pace.calm > 24 && ceiling) { pace.calm = 0; ceiling--; } }   // a busy moment passes: try to be sharper again later
  }

  let want = 0, at = 0, now = -1, lead = 0, mix = 0, melt = .5, shot = "", last = 0, clock = 0, px = 0, py = 0, mx = 0, my = 0, first = true, words = -1;
  const read = () => { const r = film.getBoundingClientRect(); want = clamp(-r.top / innerHeight, 0, total); return r.bottom > 0 && r.top < innerHeight; };
  const look = (k, q) => { const a = X[k]; if (!a) return .5; let v = a[0][1]; for (let i = 1; i < a.length; i++) v += (a[i][1] - v) * (t => t * t * (3 - 2 * t))(clamp((q - a[i][0] + .1) / .1, 0, 1)); return v; };
  function tell(i, q) {
    if (i !== now) { says.forEach((d, j) => d.classList.toggle("on", j === i)); now = i; }
    const from = i ? S[i - 1][2] : 0, m = Math.round(from + (S[i][2] - from) * Math.min(1, q / .75));
    if (m !== words) { words = m; lines.forEach((l, j) => { l.classList.toggle("on", j < m); l.classList.toggle("now", j === m - 1); }); }
  }
  function tick(t) {
    requestAnimationFrame(tick); const ms = t - last, dt = Math.min(.05, ms / 1000); last = t;
    if (!read() || document.hidden) { pace.a = []; return; }
    if (first || Math.abs(want - at) > 3) { at = want; first = false; } else { at += (want - at) * (1 - Math.exp(-dt * 6.5)); if (Math.abs(want - at) < .0004) at = want; }
    let p = at, i = 0; while (i < S.length - 1 && p > S[i][1]) { p -= S[i][1]; i++; }
    const s = S[i], q = Math.min(1, p / s[1]), scrub = D[i] * clamp(q / .93, 0, 1);
    if (i !== now) lead = 0; else if (!still) lead += dt;
    lead = Math.min(lead, D[i] - scrub); const pos = scrub + lead, part = pos / D[i];
    tell(i, part); bar.style.transform = `scaleX(${at / total})`; cue.style.opacity = at > .12 ? 0 : 1;
    if (stills) return stills.draw(i, part, q); if (!world) return;
    let g = 0, d = pos; while (g < s[5].length - 1 && d > s[5][g][2] - s[5][g][1]) { d -= s[5][g][2] - s[5][g][1]; g++; }
    let name = s[5][g][0], frame = (s[5][g][1] + d - world.t0(name)) * 60;
    if (!world.has(name)) { if (!shot) return; name = shot; frame = tick.frame; }   // not loaded yet: stay with the one before
    if (name !== shot) { if (shot && !still) { world.hold(); mix = 1; melt = Math.abs(want - at) > .5 ? .22 : .55; } shot = name; }
    clock += dt; mix = Math.max(0, mix - dt / melt); tick.frame = frame = clamp(frame, 0, world.frames(name) - 1.01);
    px += (mx - px) * (1 - Math.exp(-dt * 3)); py += (my - py) * (1 - Math.exp(-dt * 3));
    const w = still ? 0 : 1, m = mix * mix * (3 - 2 * mix);
    world.draw(name, frame, { fx: look(s[0], part), fy: Y[s[0]] ?? .6, under, mix: m, clock: still ? 0 : clock, sway: [w * (Math.sin(clock * .43) * .022 + px * .06), w * (Math.sin(clock * .31 + 1) * .014 - py * .035)] });
    if (!cv.classList.contains("on")) { cv.classList.add("on"); }
    judge(ms);
  }

  function toStills() {   // the plain way: still frames, for a machine that cannot draw the world
    if (stills) return; world = null; const n = cv.cloneNode(); cv.replaceWith(n); cv = n; cv.classList.add("on");
    const g = cv.getContext("2d", { alpha: false }), im = {}, asked = new Set(), queue = []; let W = 0, H = 0, live = 0, seen = -1;
    const id = (k, i) => k + i, near = (k, i) => { for (let d = 0; d < N[k]; d++) { const a = im[id(k, i - d)] || im[id(k, i + d)]; if (a) return a; } };
    const small = cw * (devicePixelRatio || 1) < 1500 ? "s" : "";
    const pump = () => { while (live < 8 && queue.length) { const [k, i] = queue.shift(), x = new Image(); live++; x.onload = () => { live--; im[id(k, i)] = x; pump(); }; x.onerror = () => { live--; pump(); }; x.src = `/meshloop/f/${k}/${String(i).padStart(3, "0")}${small}.webp`; } };
    const get = (i) => { const add = []; for (const [d, st] of [[0, 8], [0, 1], [1, 8], [1, 1], [-1, 6]]) { const s = S[i + d]; if (s) for (let j = 0; j < N[s[0]]; j += st) if (!asked.has(id(s[0], j))) { asked.add(id(s[0], j)); add.push([s[0], j]); } } queue.unshift(...add); pump(); };
    const put = (k, x, fx, a) => { if (!x) return; const hh = H * (1 - under), r = Math.max(W / x.width, hh / x.height), w = x.width * r, h = x.height * r; g.globalAlpha = a; g.drawImage(x, Math.min(0, Math.max(W - w, W / 2 - w * fx)), (hh - h) * (Y[k] ?? .6), w, h); g.globalAlpha = 1; };
    stills = { size() { const d = Math.min(1.5, devicePixelRatio || 1); W = cv.width = Math.round(cw * d); H = cv.height = Math.round(ch * d); },
      draw(i, part, q) { const k = S[i][0]; if (i !== seen) { seen = i; get(i); } put(k, near(k, Math.round(part * (N[k] - 1))), look(k, part), 1); const nx = S[i + 1]; if (nx && q > .95) put(nx[0], near(nx[0], 0), look(nx[0], 0), (q - .95) / .05); } };
    shape();
  }
  async function start() {
    try {
      const order = ["s15", "s1", "s2", "s2b", "s3", "s3b", "s4", "s5", "s8", "s9", "s10", "s11", "s11b", "s12", "s12b", "s14", "s6", "s6b", "s6c", "s7", "s7b"];
      await new Promise((ok, no) => { const e = document.createElement("script"); e.src = "/meshloop/world.js"; e.onload = ok; e.onerror = no; document.head.append(e); });
      let p = want, i = 0; while (i < S.length - 1 && p > S[i][1]) { p -= S[i][1]; i++; }   // a reader who comes back in the middle gets that part first
      cv.addEventListener("webglcontextlost", (e) => { e.preventDefault(); toStills(); });
      const w = await createWorld(cv, { first: i ? S[i][5].map((g) => g[0]) : ["s15", "s1"], shots: order });
      world = w; shape(); window.meshloopWorld = { w, pace, get level() { return level; }, get at() { return at; } };
    } catch (e) { console.warn("still frames instead of the 3D world:", e && e.message); toStills(); }
  }
  addEventListener("resize", shape); addEventListener("pointermove", (e) => { if (!touch) { mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; } }, { passive: true });
  read(); at = want; shape(); requestAnimationFrame((t) => { last = t; tick(t); });
  if (new URLSearchParams(location.search).has("stills")) toStills(); else start();
})();
