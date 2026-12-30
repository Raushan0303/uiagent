/* Three slides under the film: real runs, played again in paper (window.meshloopRuns). The words, buttons and places are HTML;
   each empty .box says where its picture goes, so the page alone decides the layout. */
(() => {
  const { TAU, clamp, mix, seg, io, out, inn, spring, rnd, C, box, ring, sv, Bit, once, robot, wanted } = window.paper;
  const F = window.meshloopFilm, D = window.meshloopRuns, $ = (i) => document.getElementById(i), still = matchMedia("(prefers-reduced-motion:reduce)").matches;
  const MONO = (s) => `500 ${s}px PlexMono,ui-monospace,monospace`, SANS = (s) => `700 ${s}px Instrument,Arial,sans-serif`;
  const wind = (c) => c * 3.2, breath = (c) => Math.sin(c * 2.4) * 1.6;

  /** a small one that stands for one run or one call */
  const mini = (id, b, v, e) => once("sm" + id, () => new Bit([-17, -46, 34, 50], [[box(-11, -20, 22, 24, 7), b], [box(-16, -46, 32, 29, 11), b], [box(-11, -39, 23, 14, 7), v], [ring(-3.5, -32, 2.4), e], [ring(6, -32, 2.4), e]], 2.6, 1.8));
  const ASK = () => mini("ask", C.ink, C.white, C.ink), YES = () => mini("yes", C.white, C.ink, C.white), NO = () => mini("no", "#8f2a10", "#cf3513", "#8f2a10");

  /** a sheet of the log, torn at the bottom (it was cut off there) or at the top (it goes on from there) */
  const sheet = (w, h, end) => once(`log${w | 0}|${h | 0}|${end}`, () => {
    const tear = (y, s) => { let d = ""; for (let i = 0; i <= 40; i++) d += `L${s > 0 ? i / 40 * w : w - i / 40 * w} ${(y + (rnd(i, end ? 7 : 5) - .5) * 13).toFixed(1)}`; return d; };
    return new Bit([0, -8, w, h + 16], [[sv(end ? `M0 0H${w}V${h}${tear(h, -1)}Z` : `M0 0${tear(0, 1)}V${h}H0Z`), C.white]], 9);
  });
  function lines(g, x, y, w, h, title, rows, from, end, open) {
    sheet(w, h, end).draw(g, x, y); const s = clamp(w / 22, 17, 25), gap = (h - 74) / 5.15;
    g.font = SANS(s * 1.12); g.letterSpacing = "-.8px"; g.fillStyle = C.ink; g.fillText(title, x + 24, y + 42); g.letterSpacing = "0px"; g.fillRect(x + 24, y + 57, w - 48, 3); g.font = MONO(s);
    rows.forEach(([name, what], i) => {
      const f = clamp((from - i * .17) / .2); if (!f) return; const yy = y + 74 + gap * (i + .62), hot = open && i === rows.length - 1; g.globalAlpha = f;
      if (hot) { g.fillStyle = C.hot; g.fillRect(x + 12, yy - s * 1.12, w - 24, s * 1.68); }
      g.fillStyle = hot ? C.white : C.ink; g.fillText(name, x + 24, yy); if (what) { g.fillStyle = hot ? C.white : "#8a5f50"; const m = g.measureText(what).width; g.fillText(what, x + w - 24 - m, yy); } g.globalAlpha = 1;
    });
  }

  /* ---- 1: kill it at any step ---- */
  const kill = { p: 25, t: 9, auto: true,
    pick(p, by) { this.p = clamp(p, 1, D.kills.length); this.t = by ? .62 : 0; if (by) this.auto = false; const r = D.kills[this.p - 1]; $("why").textContent = r.why; $("at").textContent = `Kill ${this.p} of 106: ${r.at}.`; $("cut").value = this.p; $("cut").setAttribute("aria-valuetext", `${r.at}. ${r.why}`); },
    draw(g, B, dt, c, V) {
      this.t += dt; const [S, L] = B, n = D.kills.length, r = D.kills[this.p - 1], t = this.t; if (this.auto && t > 5 && !still) this.pick([25, 31, 19, 96, 42, 5, 52, 105][(this.k = ((this.k || 0) + 1) % 8)]);
      // the two halves of the log
      const wide = S.w > 620, gap = 26, w = wide ? (S.w - gap) / 2 : S.w, h = wide ? Math.min(S.h, 400) : (S.h - 20) / 2, y = S.y + (wide ? (S.h - h) / 2 : 0), dead = t > .6, after = dead ? t - 1.05 : 0;
      lines(g, S.x, y, w, h, "The log when it died", r.b.length ? r.b : [["(empty)", ""]], 9, 1, r.b.length && r.b.at(-1)[0] === "tool_started" && dead);
      if (after > 0) { const e = spring(after * 1.6), x2 = wide ? S.x + w + gap : S.x, y2 = wide ? y : y + h + 20; g.save(); g.translate(0, (1 - e) * 46); g.globalAlpha = clamp(after * 6); lines(g, x2, y2, w, h, "What the new process did", r.a.length ? r.a : [["(nothing left to do)", ""]], after - .1, 0); g.restore(); g.globalAlpha = 1; }
      // every place where it was killed
      const step = L.w / n, X = (i) => L.x + (i - .5) * step, top = L.y + L.h - 62, sw = step * .7;
      const slip = (id, col, h) => once(`slip${id}${sw.toFixed(1)}`, () => new Bit([-sw / 2, -h, sw, h], [[box(-sw / 2, -h, sw, h, Math.min(3, sw / 2)), col]], 2));
      for (let i = 1; i <= n; i++) { const d = Math.abs(i - this.p), up = d < 6 ? (1 - d / 6) ** 2 * 12 : 0; (D.kills[i - 1].ask ? slip("ask", C.ink, 44) : slip("on", C.white, 44)).draw(g, X(i), top + 46 - up); }
      once("knob", () => new Bit([-25, -25, 50, 50], [[ring(0, 0, 24), C.hot], [sv("M-6-8l-8 8 8 8M6-8l8 8-8 8"), C.white, { line: 4.5 }]], 5, 1.2)).draw(g, X(this.p), top + 26, 0, 1 + (this.auto ? .06 * Math.sin(c * 4) : 0));
      // one falls there, and the next one goes on from there
      const x = Math.max(L.x + 205, X(this.p)), s = Math.min(.42, L.h / 520), gy = top - 14, f = inn(seg(t, .62, 1)), from = this.auto ? mix(-150, 0, clamp(t / .6)) : 0, end = L.x + L.w - 30, side = x > L.x + L.w * .5 ? 1 : 1;
      const fall = Math.PI / 2 - .1; robot(g, Math.max(L.x + 30, x + from) - f * 20, gy, s, { r: -f * fall * side, key: dead ? null : wind(c * 2), walk: t * 6, go: dead ? 0 : this.auto ? 1 : 0, face: dead ? "dead" : "open", arm: dead ? [1.5, .4] : undefined });
      const go = t - 1.05; if (go > 0) { const run = clamp((go - .5) / 3), px = Math.min(end, x + 44 + (end - x - 44) * io(run) * (end > x + 44 ? 1 : 0)), ask = r.ask && go > .55 && go < 2.2, wait = r.ask ? clamp((go - 2.2) / 2) : run, qx = Math.min(end, x + 44 + Math.max(0, end - x - 44) * io(wait));
        robot(g, r.ask ? qx : px, gy - (1 - out(clamp(go / .4))) * 240, s, { dark: 1, key: wind(c * 2), walk: (r.ask ? qx : px) / (62 * s), go: go > .5 && !ask && (r.ask ? wait : run) < 1 ? 1 : 0, breath: breath(c), face: c % 3.9 < .12 ? "shut" : "open", arm: ask ? [2.1 + Math.sin(c * 9) * .2, .4] : undefined }); }
      if (dead && t < 1.5) { const q = t - .6; g.globalAlpha = clamp(1 - q * 1.3); g.strokeStyle = C.ink; g.lineWidth = 5; g.lineCap = "round"; g.beginPath(); for (let i = 0; i < 9; i++) { const a = -Math.PI * (i + .5) / 9, r1 = 40 + q * 90, r2 = r1 + 26; g.moveTo(x + Math.cos(a) * r1, gy - 60 + Math.sin(a) * r1); g.lineTo(x + Math.cos(a) * r2, gy - 60 + Math.sin(a) * r2); } g.stroke(); g.globalAlpha = 1; }
    } };

  /* ---- 2: take one part out ---- */
  const SAY = {
    on: ["Everything is in place. The agent finishes, and nothing happens twice."],
    log: ["Emails and charges went out that the log knows nothing about."],
    ask: ["It guessed. An email or a refund went out twice."],
    key: ["The retry came with a new key. The log refuses it, and the run is stuck."],
    lease: ["Two processes drove the same run, and broke each other's log."] };
  const part = { m: "on", t: 0, auto: true, shown: "",
    pick(m, by) { this.m = m; this.t = 0; if (by) this.auto = false; document.querySelectorAll("[data-part]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.part !== m))); $("harm").textContent = SAY[m][0]; this.count(0); },
    count(f) { const s = D.off[this.m] || "0".repeat(D.kills.length), bad = [...s].filter((x) => x === "1").length, v = `${Math.round(bad * f)} of ${s.length}`; if (v !== this.shown) $("wrong").textContent = this.shown = v; },
    draw(g, B, dt, c) {
      this.t += dt; const [S] = B, s = D.off[this.m] || "0".repeat(D.kills.length), n = s.length, t = this.t; if (this.auto && t > 4.6 && !still) { const o = Object.keys(SAY); return this.pick(o[(o.indexOf(this.m) + 1) % o.length]); }
      this.count(still ? 1 : io(seg(t, .3, 1.5)));
      const cols = Math.ceil(Math.sqrt(n * S.w / S.h * 1.25)), rows = Math.ceil(n / cols), cw = S.w / cols, ch = S.h / rows, z = Math.min(cw / 58, ch / 58);
      for (let i = 0; i < n; i++) {
        const x = S.x + (i % cols + .5) * cw, y = S.y + (Math.floor(i / cols) + .92) * ch, bad = s[i] === "1", at = .3 + rnd(i, 6) * 1.1, f = bad ? (still ? 1 : seg(t, at, at + .3)) : 0, hop = f ? 0 : Math.max(0, Math.sin(c * 3.4 + i * .7)) * 5 * z;
        if (f < .5) YES().draw(g, x, y - hop, inn(f) * 1.4, z); else NO().draw(g, x - 21 * z * f, y - 14 * z * f, inn(f) * 1.5, z);
      }
    } };

  /* ---- 3: a thousand calls, one dollar ---- */
  const WHO = Array.from({ length: 1000 }, (_, i) => i).sort((a, b) => rnd(a, 9) - rnd(b, 9)), PLACE = []; WHO.forEach((k, i) => PLACE[k] = i);
  const cash = { m: "naive", t: 0, auto: true, shown: "",
    pick(m, by) { this.m = m; this.t = 0; if (by) this.auto = false; document.querySelectorAll("[data-way]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.way === m))); $("how").textContent = m === "naive" ? "Every call reads the balance before any of them has paid. So every call sees one dollar." : "The cost is held first, in one atomic Redis script. The other 900 get a 402."; },
    draw(g, B, dt, c) {
      this.t += dt; const [S] = B, t = still ? 9 : this.t, naive = this.m === "naive"; if (this.auto && t > 6 && !still) return this.pick(naive ? "hold" : "naive");
      const inn_ = naive ? 1000 : D.limit.held, barH = 34, H = S.h - barH - 62, want = Math.sqrt(1000 * S.w / H * 1.45), cols = [20, 25, 40, 50].reduce((a, b) => Math.abs(b - want) < Math.abs(a - want) ? b : a), rows = 1000 / cols, cw = S.w / cols, ch = H / rows, z = Math.min(cw / 33, ch / 44), full = naive ? 2.4 : 1.5, got = clamp((t - .5) / (full - .5));
      for (let k = 0; k < 1000; k++) {
        const o = PLACE[k], x = S.x + (k % cols + .5) * cw, y = S.y + (Math.floor(k / cols) + .95) * ch, inside = o < inn_, on = inside && o < got * inn_, no = !inside && t > full + (o - inn_) / 900 * .7, hop = on ? Math.abs(Math.sin(c * 4 + o)) * 7 * z : no ? 0 : Math.max(0, Math.sin(c * 5 + o)) * 5 * z;
        (on ? YES() : no ? NO() : ASK()).draw(g, x, y - hop, 0, z);
      }
      // what is spent, against the limit
      const y = S.y + S.h - barH, one = S.w / 10, spent = got * inn_ / 100; once(`bar${S.w | 0}`, () => new Bit([0, 0, S.w, barH], [[box(0, 0, S.w, barH, 6), C.pale]], 4)).draw(g, S.x, y);
      g.fillStyle = C.ink; const p = new Path2D(); p.roundRect(S.x, y, Math.max(1, one * spent), barH, 6); g.fill(p); g.fillStyle = C.hot; g.fillRect(S.x + one - 3, y - 14, 6, barH + 22);
      g.font = SANS(24); g.letterSpacing = "-.8px"; g.fillStyle = C.ink; g.fillText("limit: 1 dollar", S.x + one + 12, y - 9); const txt = `${spent.toFixed(2)} dollars ${naive ? "spent" : "held"}`; g.fillText(txt, S.x + S.w - g.measureText(txt).width, y - 9); g.letterSpacing = "0px";
      const v = `${Math.round(got * inn_).toLocaleString("en-US")} get in`; if (v !== this.shown) $("got").textContent = this.shown = v;
    } };

  /* ---- the player: a slide moves only while you see it ---- */
  const slides = [["kill", kill], ["part", part], ["cash", cash]].map(([id, it]) => { const sec = $(id), cv = sec.querySelector("canvas"); return { id, it, sec, cv, g: cv.getContext("2d"), seen: false, boxes: [] }; });
  function fit() {
    const [W, H] = F.px, u = F.k / F.dpr; for (const s of slides) { if (s.cv.width !== W || s.cv.height !== H) { s.cv.width = W; s.cv.height = H; } s.g.k = s.g.u = F.k; const o = s.sec.getBoundingClientRect(); s.boxes = [...s.sec.querySelectorAll(".box")].map((b) => { const r = b.getBoundingClientRect(); return { x: (r.left - o.left) / u, y: (r.top - o.top) / u, w: r.width / u, h: r.height / u }; }); }
  }
  let c = 0, last = 0, was = "";
  function paint(s, dt) { const g = s.g; F.back(g, c); s.it.draw(g, s.boxes, dt, c, F.V); }
  function frame(n) {
    requestAnimationFrame(frame); const dt = Math.min(.05, (n - last) / 1000); last = n; if (document.hidden || document.body.classList.contains("film")) return; c += still ? 0 : dt;
    const key = F.px + "|" + F.k; if (key !== was) { was = key; fit(); }
    for (const s of slides) { const r = s.sec.getBoundingClientRect(), on = r.top < innerHeight - 2 && r.bottom > 2; if (on && !s.seen && r.top < innerHeight * .6) { s.seen = true; s.it.t = 0; } if (!on) s.seen = false; if (on) paint(s, dt); }
  }
  /* cut the paper of the slides as the page opens, before anybody comes to them */
  function ahead() {
    if (!F.k) return setTimeout(ahead, 300); fit(); const pile = [], keep = slides.map((s) => s.it.t);
    slides.forEach((s, i) => { for (const t of [.1, 1.2, 3]) { s.it.t = t; const auto = s.it.auto; s.it.auto = false; for (const b of wanted(() => { F.back(s.g, 0); s.it.draw(s.g, s.boxes, 0, 0, F.V); })) if (!pile.includes(b)) pile.push(b); s.it.auto = auto; } s.it.t = keep[i]; });
    for (const f of [ASK, YES, NO]) pile.push(f()); for (const b of pile) b.bake(F.k);
  }
  setTimeout(ahead, 60);
  $("cut").max = D.kills.length; $("cut").oninput = (e) => kill.pick(+e.target.value, 1);
  document.querySelectorAll("[data-part]").forEach((b) => b.onclick = () => part.pick(part.m === b.dataset.part ? "on" : b.dataset.part, 1));
  document.querySelectorAll("[data-way]").forEach((b) => b.onclick = () => cash.pick(b.dataset.way, 1));
  kill.pick(25); part.pick("on"); cash.pick("naive"); addEventListener("resize", () => was = ""); document.fonts?.ready.then(() => was = ""); document.fonts?.load(MONO(20));
  requestAnimationFrame((n) => { last = n; frame(n); });
  window.meshloopSim = { slides, kill, part, cash, at(id, set, t) { fit(); const s = slides.find((x) => x.id === id); Object.assign(s.it, { auto: false }); set != null && s.it.pick(set, 1); s.it.t = t; c = t + 2; paint(s, 0); } };
})();
