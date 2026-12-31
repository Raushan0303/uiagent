/* The two pages under the film: eight attacks on meshloop (attacks.js), and a live simulation of InferRoute, where every call follows the
   rules of the code and the answers are counted. One scroll is one page. */
(() => {
  const { TAU, clamp, mix, seg, io, out, spring, rnd, C, box, ring, sv, Bit, once, print, robot, poker, tick, torn, wanted } = window.paper;
  const F = window.meshloopFilm, { letter } = F.parts, $ = (i) => document.getElementById(i), still = matchMedia("(prefers-reduced-motion:reduce)").matches;
  const breath = (c) => Math.sin(c * 2.4) * 1.6, blink = (c, f = "open") => c % 3.9 < .12 ? "shut" : f, any = (a, b) => a + Math.random() * (b - a);
  const put = (id, t) => { const e = $(id); if (e.was === t) return; const pop = e.was != null && !still; e.textContent = e.was = t; if (pop && e.dataset.pop != null) e.animate([{ transform: "scale(1.35)" }, { transform: "none" }], { duration: 260, easing: "cubic-bezier(.2,.7,.2,1)" }); };

  const badge = (t, col) => once("bd" + t + col, () => new Bit([-32, -32, 64, 64], [[ring(0, 0, 30), col], print(t, 36, 0, 13, { col: C.white })], 4, 1));
  const burst = () => once("burst", () => { const star = (r, q) => { const p = new Path2D(); for (let i = 0; i < 22; i++) { const a = i / 22 * TAU, l = r * (i % 2 ? .62 : 1) * (.86 + .26 * rnd(i, q)); p[i ? "lineTo" : "moveTo"](Math.cos(a) * l, Math.sin(a) * l); } p.closePath(); return p; }; return new Bit([-120, -120, 240, 240], [[star(108, 1), C.ink], [star(84, 1), C.white], [star(46, 2), C.hot]], 7, 1); });

  const face = (i, dead) => once("mh" + i + dead, () => { const col = dead ? "#b98f7f" : C.ink, eye = dead ? "#efd9cc" : C.white; return new Bit([-150, -345, 300, 357], [[sv("M-20-300V-336M20-300V-336"), col, { line: 9 }], [box(-26, -120, 52, 90, 4), col], [box(-112, -44, 224, 52, 12), col], [box(-142, -304, 284, 200, 34), col], [box(-112, -274, 224, 128, 26), eye], ...(dead ? [[sv("M-68-230l40 40m0-40l-40 40M28-230l40 40m0-40l-40 40"), "#7c4a38", { line: 11 }]] : [[ring(-48, -210, 21), C.ink], [ring(48, -210, 21), C.ink]]), print("model " + "ABC"[i], 34, 0, -8, { col: C.white })], 10, 1); });

  /** what flies, pops up or falls for a moment */
  class Things { constructor() { this.all = []; } add(long, draw, wait = 0) { this.all.push({ t: -wait, long, draw }); } run(dt) { let n = 0; for (const a of this.all) { a.t += dt; if (a.t < a.long) this.all[n++] = a; } this.all.length = n; } draw(g) { for (const a of this.all) if (a.t >= 0) a.draw(g, a.t, a.t / a.long); } }
  /** the paper hand plays by itself until somebody else does */
  const hand = (g, x, y, t, s) => { if (t < 0 || t > 1.5) return; const a = t < .6 ? out(t / .6) : 1 - io(seg(t, .85, 1.5)); poker().draw(g, x + (1 - a) * 900 + 14 * (1 - seg(t, .5, .62)), y + (1 - a) * 120, .1, s); };

  const bubble = (t, col = C.white) => once("bu" + t + col, () => { const l = t.split("|"), w = Math.max(...l.map((a) => a.length)) * 14.6 + 44, h = 22 + l.length * 36, b = new Bit([-w / 2, -h / 2, w, h], [[box(-w / 2, -h / 2, w, h, 12), col], ...l.map((a, i) => print(a, 30, 0, -h / 2 + 41 + i * 36, { col: col === C.white ? C.ink : C.white }))], 6, 1.1); b.w = w; return b; });
  /* ---- 2: break a model. The rules of InferRoute's circuit breaker, three times as fast: 5 failures in a row open it for 15 s; then up to
     3 test calls; the first that is answered closes it, two that fail open it for twice as long ---- */
  const FAST = 3, OPEN = 15 / FAST, TESTS = 3, INROW = 5;
  const models = {
    seen: "", fx: new Things(), calls: [], idle: -1.5, routed: true, now: 0, wait: 0, turn: 0, answered: 0, lost: 0, dial: 0, gone: 0, say: 0, poke: null,
    size(V) {
      if (this.seen === V.W + "|" + V.H) return; this.seen = V.W + "|" + V.H; const w = V.wide, y = V.H; this.V = V; this.k = w ? .66 : .55; this.rs = w ? .6 : .43;
      this.floor = w ? [y * .835, y * .835] : [y * .56, y * .872]; this.me = [0, 1, 2].map((i) => ({ x: V.W * (w ? .075 + i * .085 : .2 + i * .3), y: this.floor[1] + [0, 10, 3][i], glad: 9 })); this.hub = w ? { x: V.W * .43, y: y * .835 - 158, r: 104 } : { x: V.W * .5, y: y * .642, r: 74 };
      this.m ||= [0, 1, 2].map(() => ({ up: true, st: "closed", row: 0, tests: 0, bad: 0, times: 0, until: 0, fell: 9, hop: 9 })); this.m.forEach((m, i) => { m.x = V.W * (w ? .605 + i * .152 : .19 + i * .31); m.y = this.floor[0]; }); document.querySelectorAll("[data-model]").forEach((b, i) => { const u = F.k / F.dpr, q = 152 * this.k * u, t = 345 * this.k * u; b.style.cssText = `left:${this.m[i].x * u - q}px;top:${this.m[i].y * u - t}px;width:${2 * q}px;height:${t}px`; });
    },
    open(m) { m.times++; m.st = "open"; m.long = Math.min(300 / FAST, OPEN * 2 ** (m.times - 1)); m.until = this.now + m.long; m.tests = m.bad = 0; },
    admits(m) { if (m.st === "open" && this.now >= m.until) { m.st = "half"; m.tests = m.bad = 0; } return m.st === "closed" || m.st === "half" && m.tests < TESTS; },
    ok(m) { if (m.st === "half" || m.st === "open") m.closed = this.now; m.st = "closed"; m.row = 0; },
    bad(m, test) { if (m.st === "half" && test) { m.tests--; if (++m.bad >= 2) this.open(m); } else if (m.st === "closed" && ++m.row >= INROW) { if (this.now - (m.closed ?? -99) > 60 / FAST) m.times = 0; this.open(m); } },
    route(a) { const i = this.m.findIndex((m, i) => !a.tried.includes(i) && this.admits(m)); if (i < 0) return this.drop(a, this.hub.x, this.hub.y - this.hub.r); const m = this.m[i]; a.test = m.st === "half"; if (a.test) m.tests++; a.to = i; this.leg(a, "go", this.hub.x, this.hub.y - 20, m.x, m.y - 205 * this.k, .5); this.say = i; },
    leg(a, st, x, y, tx, ty, long, high = 70) { Object.assign(a, { st, x, y, tx, ty, long, high, t: 0 }); },
    drop(a, x, y) { a.st = "over"; this.lost++; const me = this.me[a.from]; me.sad = 0; this.fx.add(.9, (g, t) => { letter("?").draw(g, x - 90 * t, y - 200 * t + 900 * t * t, -t * 4, .5); }); },
    step(dt) {
      this.now += dt; this.fx.run(dt); this.gone += ((this.routed ? 0 : 1) - this.gone) * (1 - Math.exp(-dt * 9)); for (const p of this.me) { p.glad += dt; p.sad = (p.sad ?? 9) + dt; } for (const m of this.m) { m.fell += dt; m.hop += dt; }
      if ((this.wait -= dt) <= 0) { this.wait += .34; const f = this.turn++ % 3, p = this.me[f], a = { from: f, tried: [] }, y = p.y - 250 * this.rs, x = p.x + 40; if (this.routed) this.leg(a, "in", x, y, this.hub.x, this.hub.y - 20, .5); else { a.to = 0; this.leg(a, "alone", x, y, this.m[0].x, this.m[0].y - 205 * this.k, .8, 130); } this.calls.push(a); p.sent = this.now; }
      for (const a of this.calls) {
        if ((a.t += dt) < a.long) continue; const m = this.m[a.to], p = this.me[a.from];
        if (a.st === "in" || a.st === "back") this.route(a);
        else if (a.st === "answer") { a.st = "over"; this.answered++; p.glad = 0; }
        else if (m.up) { m.hop = 0; if (a.st === "go") this.ok(m); this.leg(a, "answer", m.x, m.y - 250 * this.k, p.x, p.y - 330 * this.rs, .75, this.V.wide ? 170 : 60); }
        else if (a.st === "alone") this.drop(a, a.tx - 60, a.ty);
        else { this.bad(m, a.test); a.tried.push(a.to); this.leg(a, "back", m.x - 50, m.y - 205 * this.k, this.hub.x, this.hub.y - 20, .42, 40); }
      }
      this.calls = this.calls.filter((a) => a.st !== "over");
      this.idle += dt; if (this.poke) { this.poke.t += dt; if (this.poke.t > .62 && !this.poke.hit) { this.poke.hit = true; this.flip(this.poke.i); } if (this.poke.t > 1.5) this.poke = null; } else if (this.idle > (this.m[0].up ? 2 : 8.5) && !still) { this.idle = 0; this.poke = { i: 0, t: 0 }; }
    },
    flip(i) { const m = this.m[i]; m.up = !m.up; m.fell = 0; const b = document.querySelectorAll("[data-model]")[i]; b.setAttribute("aria-pressed", !m.up); b.setAttribute("aria-label", `${m.up ? "Break" : "Repair"} model ${"ABC"[i]}`); this.fx.add(.42, (g, t, q) => burst().draw(g, m.x, m.y - 190 * this.k, t * 1.5, (.4 + .9 * out(q)) * (1 - seg(q, .6, 1)))); },
    press(i) { this.idle = -1e9; this.poke = null; this.flip(i); },
    take(on) { if (on === this.routed) return; this.routed = on; this.idle = -1e9; this.poke = null; this.calls = this.calls.filter((a) => a.st === "answer"); this.answered = this.lost = 0; },
    draw(g, c, V) {
      this.size(V); const k = this.k, H = this.hub, G = this.gone;
      torn("shelf", V.W + 90, V.H * .5, C.back[1], 5, 140, 2.2).draw(g, V.W / 2, this.floor[0] - 26); if (!V.wide) torn("shelf2", V.W + 90, V.H * .3, C.front[0], 5, 140, 3.2).draw(g, V.W / 2, this.floor[1] - 30);
      this.m.forEach((m, i) => {
        const f = m.up ? 1 - spring(m.fell * 1.4) : spring(m.fell * 1.6), hop = m.up ? Math.sin(Math.min(1, m.hop / .22) * Math.PI) * 9 : 0, idle = !this.routed && i > 0;
        
        g.save(); g.globalAlpha = idle ? .45 : 1; face(i, !m.up).draw(g, m.x, m.y + 4 * f, .13 * f, k, k * (1 + hop / 300)); g.restore();
        if (this.routed && m.st !== "closed") {   // the breaker: it is open, and this is how long it still waits
          const x = m.x, y = m.y - 345 * k - 48, left = m.st === "open" ? clamp((m.until - this.now) / m.long) : 0; once("lock", () => new Bit([-40, -40, 80, 80], [[ring(0, 0, 38), C.ink], [sv("M-10-13V13M10-13V13"), C.white, { line: 8 }]], 5, 1)); const test = once("test", () => new Bit([-52, -28, 104, 56], [[box(-50, -26, 100, 52, 26), C.white], print("test", 32, 0, 10)], 5, 1));
          if (m.st === "half") test.draw(g, x, y, 0, 1 + .06 * Math.sin(c * 8)); else { once("lock").draw(g, x, y); g.save(); g.beginPath(); g.arc(x, y, 31, -Math.PI / 2, -Math.PI / 2 + TAU * left); g.strokeStyle = "#ff8f6e"; g.lineWidth = 6; g.lineCap = "round"; if (left > .01) g.stroke(); g.restore(); }
        } });
      if (G < .99) {   // the gateway: a dial that points where the next call goes
        const y = H.y + G * (V.H - H.y + 260), m = this.m[this.say], a = Math.atan2(m.y - 205 * k - H.y, m.x - H.x); this.dial += (a - this.dial) * .22; once("stand", () => new Bit([-60, -10, 120, 190], [[box(-13, -8, 26, 170, 4), C.ink], [box(-54, 144, 108, 24, 8), C.ink]], 7, 1)).draw(g, H.x, y, 0, 1, V.wide ? 1 : .01);
        once("dial" + H.r, () => new Bit([-H.r, -H.r, 2 * H.r, 2 * H.r], [[ring(0, 0, H.r), C.ink], [ring(0, 0, H.r * .84), C.white]], 10, 1)).draw(g, H.x, y); once("needle", () => new Bit([-60, -44, 130, 88], [[sv("M-52-11H14V-36L62 0 14 36V11H-52Z"), C.hot]], 4, 1)).draw(g, H.x, y, this.dial, H.r / 98); once("irtag", () => new Bit([-100, -30, 200, 60], [[box(-98, -28, 196, 56, 7), C.ink], print("InferRoute", 34, 0, 11, { col: C.white })], 6, 1.1)).draw(g, H.x, y + (V.wide ? H.r + 26 : H.r + 12), 0, V.wide ? 1 : .84);
      }
      this.me.forEach((p, i) => { const up = this.now - (p.sent ?? -9) < .25; robot(g, p.x, p.y, this.rs, { dark: i % 2, key: null, breath: breath(c + i), face: p.sad < .9 ? "dead" : p.glad < .5 ? "glad" : blink(c + i * 1.7), nod: p.sad < .9 ? .16 : -.05, arm: up ? [1.6, .1] : [.7, .4] }); });
      for (const a of this.calls) { const q = clamp(a.t / a.long), e = io(q), x = mix(a.x, a.tx, e), y = mix(a.y, a.ty, e) - Math.sin(q * Math.PI) * a.high; if (a.st === "answer") tick(1.4).draw(g, x, y, 0, 1.05); else { letter("?").draw(g, x, y, (a.st === "back" ? -.5 : .14) * Math.sin(q * 3), .52); if (a.st === "back") badge("×", "#a92508").draw(g, x + 30, y - 20, 0, .6); } }
      this.fx.draw(g); if (this.poke) hand(g, this.m[0].x + 50 * k, this.m[0].y - 190 * k, this.poke.t, V.wide ? .5 : .42);
      put("yes", String(this.answered)); put("no", String(this.lost));
    },
    reset() { this.calls = []; this.answered = this.lost = 0; this.now = 0; this.idle = -1.5; this.poke = null; this.fx.all.length = 0; this.m?.forEach((m, i) => { if (!m.up) this.flip(i); Object.assign(m, { st: "closed", row: 0, times: 0, tests: 0, closed: undefined, fell: 9 }); }); this.fx.all.length = 0; } };

  const attacks = window.meshloopAttacks({ hand, burst, bubble, face, put, still, sound: { load: (ids) => load(ids), talk: (id, from) => talk(id, from), at: (id) => told !== id || !voice || asleep || au.ended || film() ? -1 : au.paused ? 0 : au.currentTime } });

  /* ---- the pages: each is a sheet that slides over the last one ---- */
  let c = 2, last = 0, was = "", vh = 1, pull = 0, at8 = 0;
  const slides = [["attacks", attacks], ["models", models]].map(([id, it]) => { const sec = $(id), cv = sec.querySelector("canvas"); return { id, it, sec, cv, g: cv.getContext("2d"), pin: sec.querySelector(".pin"), words: sec.querySelector(".in"), tear: sec.querySelector(".tear") }; }), stage = $("stage"), head = document.querySelector(".top");
  function fit() {
    const [W, H] = F.px, u = F.k / F.dpr; for (const s of slides) { s.cv.width = W; s.cv.height = H; s.g.k = s.g.u = F.k; s.sec.style.setProperty("--u", u + "px");
      const t = s.tear, g = t.getContext("2d"), v = F.V.W; t.width = W; t.height = Math.round(80 * F.k); g.k = g.u = F.k; g.setTransform(F.k, 0, 0, F.k, 0, 0); torn("sheet", v + 90, 60, C.sky[0], 7, 120, 4).draw(g, v / 2, 22); }
    $("snd").style.setProperty("--u", u + "px");
  }
  function paint(s, dt) { const g = s.g, y = slides[cur - 1] === s ? pull : 0; F.back(g, c, 0); g.save(); flat ? g.translate(-y, 0) : g.translate(0, -y); s.it.size(F.V); if (dt) s.it.step(dt); s.it.draw(g, c, F.V); g.restore(); const v = Math.abs(y) > .3 ? `translate${flat ? "X" : "Y"}(${(-y * F.k / F.dpr).toFixed(1)}px)` : ""; if (s.words.style.transform !== v) s.words.style.transform = v; }

  /* ---- one scroll, one page ---- */
  const LAST = slides.length, SLIDE = .85, say = () => cur ? slides[cur - 1].it.line?.() ?? "s2" : "", level = (n) => n ? slides[n - 1].sec.offsetTop : 0, film = () => document.body.classList.contains("film");
  let cur = 0, move = null, own = 0, idle = 0, queue = 0, live = 0;
  let flat = false; const turns = (d) => cur === 1 && !move && attacks.turns(d), tug = (d) => { flat = turns(Math.sign(d)); pull = clamp(pull + d, -90, 90); }, roll = (y) => { own = y; scrollTo({ top: y, behavior: "instant" }); };
  function to(n) { if (n === cur) return; const down = n > cur; move = { y0: scrollY, y1: level(n), t: 0 }; cur = n; hush(); if (n && down) { const it = slides[n - 1].it; it.idle = Math.min(it.idle, -1.2); } if (n) slides[n - 1].it.rest?.(); move.say = down; marks(); }
  /** a scroll while a page is still coming makes it come faster, and the next one follows */
  function step(d) { tug(d * 46); if (move) queue = d; else if (turns(d)) { live = .1; attacks.turn(d); marks(); } else to(clamp(cur + d, 0, LAST)); }
  function go(id) { queue = 0; to(slides.findIndex((s) => s.id === id) + 1); }
  /** a page has come to rest */
  function here(speak) { const it = slides[cur - 1].it; if (it.enter) it.enter(); else if (speak) talk(say()); }
  function run(dt) { if (!move) return; const m = move; m.t = Math.min(SLIDE, m.t + dt * (queue ? 2.2 : 1)); roll(mix(m.y0, m.y1, io(m.t / SLIDE))); if (m.t < SLIDE) return; move = null; const d = queue; queue = 0; const on = d && turns(d); if (d && !on) to(clamp(cur + d, 0, LAST)); if (on) { live = .1; attacks.turn(d); } else if (!move && cur) here(m.say); marks(); }

  /* ---- the voice. A browser gives no sound before the first press, so until then a button asks for it ---- */
  const au = new Audio(), snd = $("snd"); let told = "", voice = true, asleep = false; au.preload = "auto";
  const label = () => { snd.classList.toggle("ask", voice && asleep); snd.classList.toggle("off", !voice); snd.setAttribute("aria-label", voice && !asleep ? "Turn the voice off" : "Turn the voice on"); };
  function hush() { told = ""; au.pause(); }
  /** the next sentences are fetched before their turn: no silence while one loads */
  const clip = {}, load = (ids) => { for (const id of ids) if (!clip[id]) { const url = clip[id] = `/meshloop/say/${id}.m4a`; fetch(url).then((r) => r.ok ? r.blob() : Promise.reject()).then((b) => { clip[id] = URL.createObjectURL(b); }).catch(() => { clip[id] = ""; }); } };
  function talk(id, from = 0) { au.pause(); told = id; if (!voice || film()) return; au.src = clip[id] || `/meshloop/say/${id}.m4a`; if (from) au.currentTime = from; au.play().then(() => { asleep = false; label(); }).catch((e) => { if (e.name === "NotAllowedError") { asleep = true; label(); } }); }
  snd.onclick = () => { if (asleep) return talk(told || say()); voice = !voice; label(); if (voice) talk(say()); else au.pause(); };
  for (const k of ["pointerup", "touchend", "keydown"]) addEventListener(k, (e) => { if (asleep && voice && told && !e.target.closest?.("#snd")) talk(told); }, { passive: true });
  document.addEventListener("visibilitychange", () => { if (document.hidden) au.pause(); });

  const side = $("steps"); side.replaceChildren(...slides.map(() => document.createElement("i")));
  function marks() { document.body.classList.toggle("inside", cur > 0); [...side.children].forEach((e, j) => e.className = j < cur ? "on" : ""); $("next").classList.toggle("last", cur === LAST); $("next").classList.toggle("side", turns(1)); }

  function frame(n) {
    requestAnimationFrame(frame); const dt = Math.min(.05, (n - last) / 1000); last = n; if (!F.V.W) return;   // the fonts are still on their way, and the page has no size yet
    if (document.hidden || film()) { if (!au.paused) hush(); if (stage.style.transform) stage.style.transform = head.style.transform = ""; return; } live = Math.max(0, live - dt); c += still && !live ? 0 : dt; pull *= Math.exp(-dt * 7.5); document.body.classList.toggle("rest", !move); if (cur === 1 && attacks.i !== at8) { at8 = attacks.i; marks(); }
    const key = F.px + "|" + F.k; if (key !== was) { was = key; fit(); if (!still && !move) roll(level(cur)); } vh = slides[0].pin.offsetHeight; if (!still) run(dt); const top = slides.map((s) => s.sec.getBoundingClientRect().top);
    // the scrollbar itself, or a jump of the browser: take the nearest page
    if (!still && !move) { if (Math.abs(scrollY - own) > 2) { idle = own === scrollY ? idle : n; own = scrollY; } else if (idle && n - idle > 160) { idle = 0; let b = 0; for (let i = 0; i <= LAST; i++) if (Math.abs(level(i) - scrollY) < Math.abs(level(b) - scrollY)) b = i; roll(level(b)); if (b !== cur) { cur = b; hush(); marks(); if (b) { slides[b - 1].it.rest?.(); here(false); } } } }
    if (!still) { const f = clamp(1 - top[0] / vh), v = f > 0 && f < 1 ? `translateY(${(-f * vh * .09).toFixed(1)}px)` : cur ? "" : Math.abs(pull) > .3 ? `translateY(${(-pull * .6).toFixed(1)}px)` : ""; if (stage.style.transform !== v) stage.style.transform = head.style.transform = v; }
    slides.forEach((s, i) => { const next = i < LAST - 1 ? top[i + 1] : 1e9, f = !still && next < 1e9 ? clamp(1 - next / vh) : 0, v = f > 0 && f < 1 ? `translateY(${(-f * 9).toFixed(2)}%)` : ""; if (s.pin.style.transform !== v) s.pin.style.transform = v; if (top[i] >= vh - 1 || next < 1 || top[i] + s.sec.offsetHeight < 2) return; paint(s, still && !live ? 0 : dt); });
  }

  /* one gesture is one page. A trackpad goes on sending for a second after the fingers have left, ever weaker: another gesture is a pause,
     or a pull that has died away and grows again */
  let heard = 0, low = 0, peak = 0, grows = 0, used = false, sum = 0, since = -1e4, way = 0;
  addEventListener("wheel", (e) => {
    const over = Math.abs(e.deltaX) > Math.abs(e.deltaY); if (still || film() || e.ctrlKey || over && cur !== 1) return; e.preventDefault(); const D = over ? e.deltaX : e.deltaY, n = performance.now(), d = Math.abs(D) * (e.deltaMode ? 30 : 1), to = Math.sign(D); if (!d || over && !turns(to)) return;
    grows = low < peak * .6 && d > low * 1.6 + 2 ? grows + 1 : 0; const t = n - since, again = to !== way && d > 3 || t > 420 && (n - heard > 150 || grows > 1);
    if (again) { used = false; sum = 0; peak = low = d; grows = 0; } heard = n; way = to; if (d > peak && !grows) peak = low = d; else if (!grows) low = Math.min(low, d); sum += to * d; tug(to * Math.min(d, 60) * .16);
    if (!used && Math.abs(sum) > 4) { used = true; since = n; step(to); }
  }, { passive: false });
  let finger = null; addEventListener("touchstart", (e) => { const p = e.touches[0]; finger = e.touches.length === 1 ? { x: p.clientX, y: p.clientY } : null; }, { passive: true });
  addEventListener("touchmove", (e) => { if (still || film() || e.touches.length > 1) return; if (e.cancelable) e.preventDefault(); if (!finger) return; const y = finger.y - e.touches[0].clientY, x = finger.x - e.touches[0].clientX; const over = Math.abs(x) > Math.abs(y), v = over ? x : y; if (over && !turns(Math.sign(x))) return; flat = turns(Math.sign(v)); pull = clamp(v * 1.5, -60, 60); if (Math.abs(v) > 26) { finger = null; step(Math.sign(v)); } }, { passive: false });
  addEventListener("keydown", (e) => { if (still || film() || e.altKey || e.ctrlKey || e.metaKey) return; const k = e.key, b = e.target.closest?.("button,a"), d = k === "ArrowDown" || k === "PageDown" || k === " " && !e.shiftKey && !b ? 1 : k === "ArrowUp" || k === "PageUp" || k === " " && !b ? -1 : k === "ArrowRight" && turns(1) ? 1 : k === "ArrowLeft" && turns(-1) ? -1 : 0; if (d) { e.preventDefault(); if (!e.repeat) step(d); } });
  $("next").onclick = () => step(1); if (!still) document.documentElement.classList.add("step"); document.querySelector(".down").onclick = (e) => { e.preventDefault(); still ? $("attacks").scrollIntoView() : step(1); };

  /* ---- the hands of the visitor ---- */
  document.querySelectorAll("[data-attack]").forEach((b) => b.onclick = () => { live = .1; attacks.pick(+b.dataset.attack); }); $("layer").querySelectorAll("button").forEach((b, off) => b.onclick = () => { live = .1; attacks.pick(attacks.i || 1, !!off); });
  $("ask").querySelectorAll("button").forEach((b, yes) => b.onclick = () => { live = .1; attacks.answer(!!yes); });
  { const pin = $("attacks").querySelector(".pin"), at = (e) => { const k = F.k / F.dpr, r = pin.getBoundingClientRect(); return [(e.clientX - r.left) / k, (e.clientY - r.top) / k]; }; pin.addEventListener("click", (e) => { if (!e.target.closest("button")) attacks.again(...at(e)); });   // a step of the log
    pin.addEventListener("pointermove", (e) => { const [x, y] = at(e), on = Math.abs(y - attacks.tape) < 46 && attacks.hits.some((h) => x > h.a && x < h.b) ? "pointer" : ""; if (pin.style.cursor !== on) pin.style.cursor = on; }, { passive: true }); }
  document.querySelectorAll("[data-model]").forEach((b, i) => b.onclick = () => { live = 8; models.press(i); });
  document.querySelectorAll("[data-way]").forEach((b) => b.onclick = () => { live = 8; if (b.dataset.way === "off" && models.routed) talk("off"); else hush(); models.take(b.dataset.way === "on"); document.querySelectorAll("[data-way]").forEach((a) => a.setAttribute("aria-pressed", a === b)); });

  /* cut the paper of these pages as the page opens, before anybody comes to them: play them once, unseen */
  function ahead() {
    if (!F.V.W) return setTimeout(ahead, 200); fit(); const pile = [], see = (s) => { for (const b of wanted(() => { F.back(s.g, 0, 0); s.it.draw(s.g, 1, F.V); })) if (!pile.includes(b)) pile.push(b); };
    attacks.ahead(F.V, () => see(slides[0])); pile.push(poker(), badge("×", "#a92508"), tick(1.4));
    models.size(F.V); models.flip(0); models.flip(1); models.flip(2); for (let i = 0; i < 300; i++) { if (i === 160) models.flip(0); models.step(.05); if (!(i % 3)) see(slides[1]); }
    for (const b of pile) b.bake(F.k); models.reset(); pull = 0; load(["n1", "b1", "x1"]); if (cur) here(true); for (const i of ["yes", "no"]) $(i).was = null;
  }
  setTimeout(ahead, 60);
  /* a link to #attacks or #models opens there, not at the top */
  if (!still && (cur = slides.findIndex((s) => "#" + s.id === location.hash) + 1)) marks();
  addEventListener("resize", () => was = ""); document.fonts?.ready.then(() => was = ""); requestAnimationFrame((n) => { last = n; frame(n); });
  /** for the tests */
  window.meshloopSim = { slides, attacks, models, go, quiet: hush, LAST, get cur() { return cur; }, get moving() { return !!move; }, get pull() { return pull; }, get voice() { return { told, asleep, on: voice, plays: !au.paused && au.currentTime > 0, time: au.currentTime }; } };
})();
