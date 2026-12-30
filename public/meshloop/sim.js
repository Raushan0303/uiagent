/* Three pages under the film: real runs, played again in paper (window.meshloopRuns). One scroll is one step, however hard it was: the
   step plays at its own pace, a voice tells it, and then the page waits. A hand on the controls takes over until the next scroll. Empty .box elements say where a picture goes. */
(() => {
  const { TAU, clamp, mix, seg, io, out, inn, spring, rnd, C, box, ring, sv, Bit, once, print, robot, coin, log, pencil, stamper, poker, tick, torn, wanted } = window.paper;
  const F = window.meshloopFilm, { bank, letter, keyed } = F.parts, D = window.meshloopRuns, $ = (i) => document.getElementById(i), still = matchMedia("(prefers-reduced-motion:reduce)").matches;
  const MONO = (s) => `500 ${s}px PlexMono,ui-monospace,monospace`, SANS = (s) => `700 ${s}px Instrument,Arial,sans-serif`;
  const wind = (c) => c * 3.2, breath = (c) => Math.sin(c * 2.4) * 1.6, blink = (c, f = "open") => c % 3.9 < .12 ? "shut" : f, put = (id, t) => { const e = $(id); if (e.was !== t) e.textContent = e.was = t; };

  /** a small one that stands for one run or one call */
  const mini = (id, b, v, e) => once("sm" + id, () => new Bit([-17, -46, 34, 50], [[box(-11, -20, 22, 24, 7), b], [box(-16, -46, 32, 29, 11), b], [box(-11, -39, 23, 14, 7), v], [ring(-3.5, -32, 2.4), e], [ring(6, -32, 2.4), e]], 2.6, 1.8));
  const ASK = () => mini("ask", C.ink, C.white, C.ink), YES = () => mini("yes", C.white, C.ink, C.white), NO = () => mini("no", "#8f2a10", "#cf3513", "#8f2a10");
  const tag = (t, col = C.ink) => once("tg" + t + col, () => { const w = t.length * 15.5 + 44, b = new Bit([-w / 2, -28, w, 56], [[box(-w / 2, -26, w, 52, 7), col], print(t, 31, 0, 10, { col: C.white })], 6, 1.2); b.w = w; return b; });

  /* ---- 1: kill it at any step. The way of one real run: 21 places, 106 points where it can die ---- */
  const N = D.kills.length, STEP = 600, WAY = D.path.map(([type, a, b], i) => ({ type, a, b, i, x: i * STEP })), place = (p) => WAY.find((s) => p <= s.b) || WAY.at(-1);
  const spot = (i) => { const s = place(i); return s.x - 200 + 200 * (i - s.a) / (s.b - s.a); }, X = (p) => { const i = clamp(Math.floor(p), 1, N), j = Math.min(N, i + 1); return mix(spot(i), spot(j), p - i); };
  const SPOT = Array.from({ length: N }, (_, i) => spot(i + 1)), back = (x) => { let a = 0, b = N - 1; if (x <= SPOT[0]) return 1; if (x >= SPOT[b]) return N; while (b - a > 1) { const m = a + b >> 1; if (SPOT[m] <= x) a = m; else b = m; } return a + 1 + (x - SPOT[a]) / (SPOT[b] - SPOT[a]); };
  const LONG = WAY.length * STEP, part01 = (x) => clamp((x + 400) / LONG), from01 = (f) => clamp(f * LONG - 400, SPOT[0], SPOT[N - 1]), even = (f) => .5 - Math.cos(f * Math.PI) / 2, near = (dt, rate) => dt ? 1 - Math.exp(-dt * rate) : 1;
  const NAME = { start: "start", model: "model", lookup: "look up", charge: "charge", email: "email", approval: "approve?", refund: "refund", end: "done" };
  const HOUSE = {
    start: () => once("h0", () => new Bit([-20, -330, 190, 340], [[box(-9, -324, 18, 334, 5), C.ink], [sv("M8-316H150L118-264 150-212H8Z"), C.white]], 8, 1.2)),
    end: () => once("h1", () => new Bit([-20, -330, 190, 340], [[box(-9, -324, 18, 334, 5), C.ink], [sv("M8-316H156V-212H8Z"), C.white], ...[0, 1, 2, 3, 4, 5].map((i) => [box(8 + i * 24.7, -316 + (i % 2) * 52, 24.7, 52, 0), C.ink])], 8, 1.2)),
    model: () => once("h2", () => new Bit([-150, -340, 300, 352], [[sv("M-20-300V-336M20-300V-336"), C.ink, { line: 9 }], [box(-26, -120, 52, 90, 4), C.ink], [box(-112, -44, 224, 52, 12), C.ink], [box(-142, -304, 284, 200, 34), C.ink], [box(-112, -274, 224, 128, 26), C.white], [ring(-48, -210, 21), C.ink], [ring(48, -210, 21), C.ink]], 10, 1.2)),
    lookup: () => once("h3", () => new Bit([-130, -350, 260, 362], [[sv("M0-140V-8"), C.ink, { line: 40 }], [ring(0, -236, 104), C.ink], [ring(0, -236, 72), C.white], [sv("M-34-262H34M-34-236H34M-34-210H8"), "#d9c3b6", { line: 12 }]], 10, 1.2)),
    email: () => once("h4", () => new Bit([-150, -340, 300, 352], [[box(-22, -130, 44, 142, 5), C.ink], [sv("M-138-120V-236q0-86 86-86H52q86 0 86 86V-120Z"), C.ink], [box(-92, -236, 184, 20, 8), C.white], [sv("M-34-188h68v44h-68Z"), C.white], [sv("M-32-186L0-162 32-186"), C.ink, { line: 5 }]], 10, 1.2)),
    approval: () => once("h5", () => new Bit([-150, -320, 300, 332], [[box(-14, -140, 28, 152, 4), C.ink], [box(-138, -304, 276, 176, 12), C.white], print("refund", 52, 0, -226), print("ok?", 60, 0, -160)], 9, 1.2)),
    charge: bank, refund: bank };
  const ROOF = { start: -380, end: -380, model: -400, lookup: -402, charge: -452, refund: -452, email: -388, approval: -372 };
  const AT = { start: "start", model: "model", lookup: "lookup", charge: "charge", email: "email", approval: "approval", refund: "refund", end: "end" };
  const DO = { start: "It starts from the top.", lost: "The reply was lost. It asks again.", key: "Same key again. It counts once.", ask: "It asks a person.", seen: "It is in the log. It goes on.", over: "The run was over. Nothing runs again." };
  const past = (t) => t.replace("goes out", "went out").replace("answers", "was answering").replace("is asked", "was asked").replace(/the write of (\w+)/, "it logged $1");

  /** what one place shows. q: the point the run has come to; ok: it is settled; f: a call on its way (0..1), n: how often it was sent */
  function house(g, s, gy, q, ok, look, c) {
    const x = s.x + 170, y = gy + ROOF[s.type]; HOUSE[s.type]().draw(g, x + (s.type === "start" || s.type === "end" ? -60 : 0), gy + 6);
    const t = tag(NAME[s.type]); t.draw(g, x, y - 34); const bx = x + t.w / 2 + 22;
    const open = !ok && q >= s.a + 1 && s.type !== "start" && s.type !== "lookup"; if (ok) tick(1.4).draw(g, bx, y - 34, 0, .95 + look * .55); else if (open) once("quest", () => new Bit([-26, -26, 52, 52], [[ring(0, 0, 24), C.hot], print("?", 40, 0, 14, { col: C.white })], 4, 1.4)).draw(g, bx, y - 34, 0, 1 + .07 * Math.sin(c * 6));
  }
  /** something flies from the hand into the house */
  const fly = (g, bit, s, x, gy, f, z = .8, back) => { if (f <= 0 || f >= 1) return; const k = back ? 1 - f : f, tx = s.x + 170; bit.draw(g, mix(x + 60, tx, io(k)), gy + mix(-210, -230, k) - Math.sin(k * Math.PI) * 110, (back ? -1 : 1) * .12, z * (1 - .3 * k)); };
  const what = (s) => s.type === "model" ? letter("?") : s.type === "email" ? letter("email") : keyed();

  /** the end of the log: one line on white paper from the one who died, one on black from the one who came after */
  function page(g, b, r, rows, more, hot) {
    const h = 116, fit = Math.min(1, b.w / 440), line = ([n, w], y, a, z) => { g.font = MONO(25 * fit); g.fillStyle = a; g.fillText(n, b.x + 20, y); g.fillStyle = z; g.fillText(w, b.x + b.w - 20 - g.measureText(w).width, y); }, tear = (k) => { let d = ""; for (let i = 0; i <= 40; i++) d += `L${b.w - i / 40 * b.w} ${(h + (rnd(i, k) - .5) * 12).toFixed(1)}`; return d; };
    if (more > 0) { const y = b.y + h + 2, e = spring(clamp(more * 3)); g.save(); g.translate(0, (1 - e) * 60); g.globalAlpha = clamp(more * 8); once("lg2" + (b.w | 0), () => new Bit([0, -8, b.w, 78], [[sv(`M0 70V0L${b.w} 0V70Z`), C.ink]], 8)).draw(g, b.x, y); g.globalAlpha = clamp(more * 6 - 1); line(r.a.slice(0, 3).at(-1) || ["(nothing to do)", ""], y + 43, C.white, "#ffb8a0"); g.restore(); g.globalAlpha = 1; }
    once("lg1" + (b.w | 0), () => new Bit([0, -4, b.w, h + 12], [[sv(`M0 0H${b.w}V${h}${tear(7)}Z`), C.white]], 9)).draw(g, b.x, b.y); g.font = SANS(24); g.letterSpacing = "-.8px"; g.fillStyle = C.ink; g.fillText("log", b.x + 20, b.y + 35); g.letterSpacing = "0px";
    const l = rows.at(-1); if (!l) return; if (hot) { g.fillStyle = C.hot; g.fillRect(b.x + 8, b.y + 53, b.w - 16, 44); } line(l, b.y + 83, hot ? C.white : C.ink, hot ? C.white : "#8a5f50");
  }

  /* the story: walk, die at 14 (the charge went out, nobody wrote down how it ended), a new one, then a death at every one of them */
  const PLOT = [["walk", 0, .2, 9, 14], ["kill", .2, .8, 14]], LAST = .8, DEAD = [14];
  const kill = { p: 0, end: 0, hand: null, drag: null, used: false, x: 0, far: 0, heap: 0, slip: 1, point: 0, legs: 0, loose: false,
    /** x: where it stands, u: how far a kill has come (0..1), n: how many came before it */
    now(dt) {
      if (this.drag != null) return { x: from01(this.drag), u: 0, n: 1, held: 1 };
      if (this.hand) { const x = X(this.hand.k); if (still || !dt || Math.abs(this.x - x) < 5) this.hand.t += dt; return { x, u: still ? 1 : clamp(this.hand.t / 5), n: 1 }; }
      const p = this.p; if (p >= LAST) { this.end = (p - LAST) / (1 - LAST); return { x: mix(X(14), X(N), even(this.end)), u: 0, n: 1, all: this.end }; } this.end = 0;
      const [k, a, b, x, y] = PLOT.find((s) => p < s[2]), f = seg(p, a, b), n = DEAD.filter((d) => k === "kill" ? d < x : d <= x).length; return k === "walk" ? { x: mix(X(x), X(y), even(f)), u: 0, n } : { x: X(x), u: Math.max(.001, f), n };
    },
    draw(g, B, dt, c, V) {
      this.show = still ? 1 : clamp((this.show || 0) + (this.on ? 3 : -3) * dt); const S = this.now(dt), [L, T0] = B, T = { ...T0, y: T0.y + (1 - io(this.show)) * 150 }, { u, n } = S, all = S.all != null, hand = !!(S.held || this.hand);
      // nothing jumps: the one who walks, the picture around it and the log all glide to where they should be
      if (hand) this.loose = true; const was = this.x, gap = S.x - was; if (!this.loose || !dt || Math.abs(gap) < .5) { this.x = S.x; if (!hand) this.loose = false; } else this.x += gap * near(dt, S.held ? 11 : 9);
      this.far += ((all ? 1 : S.held ? .62 : 0) - this.far) * near(dt, 4.5); this.heap += ((all ? 1 : 0) - this.heap) * near(dt, 7); this.slip += ((all || S.held ? 0 : 1) - this.slip) * near(dt, 8); this.point += ((all && S.all === 1 && !this.used ? 1 : 0) - this.point) * near(dt, 6);
      const v = dt ? Math.abs(this.x - was) / dt : 0; this.legs += Math.min(v / 58, 10) * dt;
      const x = this.x, at = u ? this.hand ? this.hand.k : back(S.x) : back(x), K = Math.round(at), r = D.kills[K - 1], here = place(K), wide = V.wide, z = (wide ? .74 : .72) * mix(1, .56, this.far), gy = V.H - (wide ? 172 : 210), px = V.W * (wide ? .44 : .36);
      const come = seg(u, .36, .6), act = seg(u, .6, .92), dead = u > .15, cam = x, kind = r.kind, fixed = act > .7 && kind !== "seen" && kind !== "start", nx = mix(-px / z - 160, 0, out(come));
      // the ground, and on it the places where it can die
      torn("path", V.W + 90, 420, C.front[0], 5, 140, 2.2).draw(g, V.W / 2, gy - 18); torn("path2", V.W + 90, 420, C.front[1], 7, 120, 4.1).draw(g, V.W / 2 + Math.sin(c * .4) * 14, gy + 44);
      g.save(); g.translate(px, gy); g.scale(z, z); g.translate(-cam, 0); const lo = cam - px / z - 420, hi = cam + (V.W - px) / z + 420;
      for (const s of WAY) if (s.x > lo && s.x < hi) { const ok = K > s.b || K === s.b && !u && s.type !== "end" || K === N && s.type === "end" && !u || s === here && fixed || s === here && K === s.b && dead, tx = s.x + 170, look = come > 0 && come < 1 ? Math.exp(-((((x + nx) - s.x) / 130) ** 2)) : 0; house(g, s, 0, all ? 0 : at, ok, look, c);
        // what has arrived: one coin, one letter, however often it was sent
        const e = s.a + 3; let has = 0; if (s.type === "charge" || s.type === "refund" || s.type === "email") { const sent = u ? D.kills[K - 1].fx : at >= e; has = K > s.b || (s === here ? (sent || fixed && !(kind === "ask" && !r.fx) ? 1 : 0) : 0); }
        const hop = s === here && kind === "key" && act > .5 ? Math.exp(-(act - .5) * 9) * Math.abs(Math.sin((act - .5) * 26)) * 40 : 0; if (has && s.type !== "email") coin(44, "1").draw(g, tx, -292 - hop * .6, 0, 1.12); if (has && s.type === "email") letter("1").draw(g, tx, -262, .06, .82); }
      for (let i = Math.max(1, place(1).a); i <= N; i++) { const q = spot(i); if (q < lo || q > hi) continue; const on = i === K, k = D.kills[i - 1].ask; const h = on && u > .15 ? 2 : k; const bar = 1 - this.heap; if (bar > .02) once("pt" + h, () => new Bit([-6, -34, 12, 40], [[box(-5, -32, 10, 38, 3), [C.white, C.ink, "#8f1d06"][h]]], 2.6, 2)).draw(g, q, 36, 0, on && u ? 2.2 : 1, on && u ? 1.7 : 1, bar);
        const lay = i > 14 && this.heap > .02 ? all ? clamp((x - q - 60) / 160) : 1 : 0; if (lay) YES().draw(g, q + 16, 14, -1.5, 1.4 * out(lay), undefined, this.heap); }
      // the ones who fell before
      const lie = (X, d, k = 1, y = 0) => robot(g, X, -8 + y, .82, { dark: d, r: -(Math.PI / 2 - .12) * k, key: null, face: "dead", arm: [1.5, .4], arm2: [.3 + 1.2 * k, .3] });
      if (!hand) DEAD.slice(0, n).forEach((d, i) => { const q = X(d); if (q > lo && q < hi) lie(q, i % 2); });
      const going = !u && v > 25, me = n % 2; let hx = x;
      // a call goes out as it passes
      if (all) ; else if (!u && here.type === "model") { fly(g, what(here), here, x, 0, seg(at, here.a + 2, here.a + 3)); fly(g, tick(1.4), here, x, 0, seg(at, here.a + 3.2, here.a + 4.6), 1.6, 1); } else if (!u && ["charge", "email", "refund"].includes(here.type)) fly(g, what(here), here, x, 0, seg(at, here.a + 2, here.a + 3));
      if (!u) robot(g, x, 0, .82, { dark: me, key: wind(c * 2), walk: this.legs, go: going ? 1 : 0, breath: breath(c), face: all && S.all === 1 ? "glad" : blink(c), arm: all && S.all === 1 ? [2.2 + Math.sin(c * 5) * .2, .4] : undefined });
      else {
        const f = inn(seg(u, .15, .24)), rock = u > .24 ? Math.sin((u - .24) * 90) * .07 * Math.exp(-(u - .24) * 34) : 0; lie(x, me, f + rock);
        const hit = u - .15; if (hit > 0 && hit < .12) { const q = hit / .12; g.globalAlpha = 1 - q; g.strokeStyle = C.ink; g.lineWidth = 9; g.lineCap = "round"; g.beginPath(); for (let i = 0; i < 9; i++) { const a = -Math.PI * (i - 1) / 7, r1 = 110 + q * 120, r2 = r1 + 60; g.moveTo(x + 30 + Math.cos(a) * r1, -270 + Math.sin(a) * r1); g.lineTo(x + 30 + Math.cos(a) * r2, -270 + Math.sin(a) * r2); } g.stroke(); g.globalAlpha = 1; }
        const tip = u < .15 ? mix(900, 0, out(seg(u, 0, .11))) + (u > .11 ? Math.sin(seg(u, .11, .15) * Math.PI) * 70 : 0) : 900 * inn(seg(u, .17, .3)); if (u < .3) poker().draw(g, x + 92 + tip, -262, .05, .92);
        if (come > 0) { hx = x + nx; const wave = kind === "ask" && act > .05 && act < .55; if (kind === "lost") { fly(g, letter("?"), here, hx, 0, seg(act, 0, .35)); fly(g, tick(1.4), here, hx, 0, seg(act, .4, .75), 1.6, 1); } if (kind === "key") fly(g, keyed(), here, hx, 0, seg(act, .05, .5), .9);
          robot(g, hx, 0, .82, { dark: 1 - me, key: wind(c * 2), walk: hx / 58, go: come < 1 ? 1 : 0, breath: breath(c), face: act > .8 ? "glad" : blink(c), nod: kind === "seen" && act > 0 ? Math.sin(act * 9) * .1 : 0, arm: wave ? [2.5 + Math.sin(c * 9) * .2, .3] : act > 0 && act < .3 && kind !== "seen" ? [1.4, .2] : undefined });
          if (kind === "ask") { const cx = here.x + 196, cy = -150, hit = seg(act, .2, .52), e = spring(seg(act, .02, .2) * 1.2); if (e > 0) { once("ask" + here.type, () => new Bit([-120, -80, 240, 160], [[box(-116, -76, 232, 152, 10), C.white], print(here.type === "email" ? "Did it go?" : "Paid back?", 40, 0, -28)], 10, 1.2)).draw(g, cx, cy, -.03, e); if (hit === 1) once("ans" + r.fx, () => new Bit([-96, -36, 192, 72], [[box(-92, -32, 184, 64, 8), C.hot, { line: 7 }], print(r.fx ? "YES" : "NO", 50, 0, 18, { col: C.hot, track: .02 })], 0, 1.4)).draw(g, cx, cy + 28, -.06); const up = hit < 1 ? 700 * (1 - out(seg(hit, 0, .8))) + (hit > .8 ? Math.sin(seg(hit, .8, 1) * Math.PI) * 60 : 0) : 900 * inn(seg(act, .58, .85)); if (hit > 0 && act < .86) V.W / V.H > 1.5 ? stamper().draw(g, cx, cy + 58 - up, -.04, .8) : poker().draw(g, cx + 40 + up, cy + 30, .04, .8); } } }
      }
      g.restore();
      if (this.slip > .01) { g.save(); g.translate(0, -(1 - this.slip) * (L.y + 260)); page(g, L, r, u ? r.b : D.kills[Math.max(0, Math.floor(at) - 1)].b, u ? seg(u, .5, .95) : 0, dead && r.b.length && r.b.at(-1)[0] === "tool_started"); g.restore(); }
      // the whole way, small: a paper cell for every place, a knob for the hand
      const M = WAY.length, sw = T.w / M, ty = T.y + T.h / 2, w = sw - Math.max(2, sw * .1), f = S.held ? this.drag : part01(x), kx = T.x + clamp(f, .012, .988) * T.w;
      WAY.forEach((s, i) => { const k = s.type === "email" || s.type === "approval" || s.type === "refund" || s.type === "charge", d = Math.abs(f * M - i - .5), up = d < 2.5 ? Math.cos(d / 2.5 * Math.PI / 2) ** 2 * 9 : 0; once(`sl${k}${sw.toFixed(1)}`, () => new Bit([-w / 2, -18, w, 36], [[box(-w / 2, -18, w, 36, 4), k ? C.ink : C.white]], 2.5)).draw(g, T.x + (i + .5) * sw, ty - up); });
      const bob = S.held ? 1.25 : 1 + .05 * Math.sin(c * 4); once("knob", () => new Bit([-30, -30, 60, 60], [[ring(0, 0, 29), C.ink], [ring(0, 0, 24), C.hot], [sv("M-8-7l-8 7 8 7M8-7l8 7-8 7"), C.white, { line: 5 }]], 6, 1.4)).draw(g, kx, ty, 0, bob);
      if (this.point > .01) { const q = Math.sin(c * 2.2) * 30; poker().draw(g, kx - 34 + q * .9, ty - 20 - (1 - this.point) * 620, -Math.PI / 2 + .1, .3); }
      if (!S.held) $("cut").value = f;
      // one sentence
      put("try1", S.held ? "Let go" : "Try it"); $("at").classList.toggle("less", !!(S.held || this.hand)); if (S.held) return put("at", `Kill it at the ${AT[here.type]}?`); if (all) return put("at", `${Math.max(14, K)} kills.\n0\u00a0went wrong.`);
      if (this.hand && !dead) return put("at", `Kill it at the ${AT[place(this.hand.k).type]}.`); if (this.hand) { if (act > .02 && !this.hand.told) { this.hand.told = 1; talk(kind); } return put("at", act > .02 ? DO[kind] : `Killed ${past(r.at)}.`); } put("at", act > .3 ? "A new one goes on.\nPaid once." : dead ? "It dies while it pays." : "It is paying.");
    } };

  /* ---- 2: take one part out ---- */
  const SAY = { log: ["Take out\nthe log.", "No log:"], lease: ["Let two\ndrive.", "Two drive:"], on: ["All four in:", "All four in:"], ask: ["Do not\nask.", "It guesses:"], key: ["Use a\nnew key.", "New key:"] }, PARTS = Object.keys(SAY), TOLD = { log: "log", lease: "lease", on: "on", ask: "guess", key: "newkey" };
  const part = { m: "", t: 0, p: 0, hand: false,
    pick(m) { if (m === this.m) return; this.m = m; this.t = 0; document.querySelectorAll("[data-part]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.part !== m))); },
    scene(g, S, t, c) {
      const m = this.m, z = Math.min(S.w / 860, S.h * .56 / 500), gy = S.y + S.h * .57; torn("shelf" + (S.w | 0), S.w, 60, C.front[0], 4, 90, 1.4).draw(g, S.x + S.w / 2, gy - 18); g.save(); g.translate(S.x + S.w / 2, gy); g.scale(z, z);
      const L = (n, d, x = 0, r = -.02, k = .62) => { g.save(); g.translate(x, -262); g.rotate(r); g.scale(k, k); log(g, n, d); g.restore(); }, big = (id, w, txt, x, y, r, a) => { if (a > 0) once("st" + id, () => new Bit([-w / 2, -50, w, 100], [[box(-w / 2 + 2, -48, w - 4, 96, 12), C.hot], print(txt, 70, 0, 25, { col: C.white, track: 0 })], 5, 1.3)).draw(g, x, y, r, 1 + 1.1 * Math.exp(-a * 14), undefined, clamp(a * 12)); };
      const one = { key: wind(c * 2), breath: breath(c), face: blink(c) }, down = (f, d) => robot(g, -290, -6, .9, { dark: d, r: (Math.PI / 2 - .1) * inn(f), key: null, face: "dead", arm: [.3, .2], arm2: [-.4, .2] }), dart = (bit, f, y = -230) => f > 0 && f < 1 && bit.draw(g, mix(-220, 300, io(f)), y - Math.sin(f * Math.PI) * 130, .1, 1);
      if (m === "on") { HOUSE.email().draw(g, 300, 0, 0, 1); letter("1").draw(g, 300, -262, .05, .9); tick(1.6).draw(g, 372, -322, 0, 1.5); L(5, 5); robot(g, -290, 0, .9, { ...one, face: blink(c, "glad"), arm: [1.2, .3] }); }
      if (m === "log") { HOUSE.email().draw(g, 300, 0); if (t > 1.1) letter("1").draw(g, 300, -262, .05, .9); L(0, 0); if (t > 1.7) { const e = spring((t - 1.7) * 1.4); once("qq", () => new Bit([-90, -130, 180, 190], [print("?", 220, 0, 50, { col: C.hot })], 0, 1.3)).draw(g, 0, -230, Math.sin(c * 2) * .06, e); } dart(letter("email"), seg(t, .3, 1.1)); if (t < 1.3) robot(g, -290, 0, .9, { ...one, arm: [t > .2 && t < .8 ? 1.5 : .3, .2] }); else down(seg(t, 1.3, 1.6)); }
      if (m === "ask") { HOUSE.email().draw(g, 300, 0); L(4.6, 4); if (t > .8) letter("1").draw(g, 288, -256, -.06, .9); if (t > 2.3) { letter("2").draw(g, 318, -290 - 40 * Math.exp(-(t - 2.3) * 7), .12, .95); big("tw", 230, "TWICE", 300, -400, -.08, t - 2.4); } dart(letter("email"), seg(t, .15, .8)); if (t > 1.3) down(1); else if (t > 1) down(seg(t, 1, 1.25)); else robot(g, -290, 0, .9, { ...one, arm: [1.4, .2] }); if (t > 1.3) { dart(letter("email"), seg(t, 1.75, 2.3)); robot(g, mix(-620, -270, out(seg(t, 1.3, 1.7))), 0, .9, { ...one, dark: 1, walk: t * 5, go: t < 1.7 ? 1 : 0, arm: t > 1.7 && t < 2.2 ? [1.5, .2] : undefined }); } }
      if (m === "key") { bank().draw(g, 300, 0, 0, .9); keyed().draw(g, 300, -440, -.05, .85); L(4.6, 4); const f = seg(t, .4, 1.1), b = seg(t, 1.25, 1.8), nk = once("nkey", () => new Bit([-86, -58, 172, 116], [[box(-82, -54, 164, 108, 10), C.ink], [ring(-38, 0, 25, 10), C.white], [box(-16, -7, 84, 14, 3), C.white], [box(22, 0, 12, 18, 3), C.white], [box(42, 0, 12, 26, 3), C.white], [box(60, 0, 8, 14, 3), C.white]], 8, 1.2)); nk.draw(g, mix(-190, 0, io(f)) - 110 * out(b), -230 - Math.sin(f * Math.PI) * 120 + 190 * inn(b), .1 - b * .8, spring(t * 2)); big("rf", 330, "REFUSED", 0, -262, -.14, t - 1.15); robot(g, -290, 0, .9, { ...one, dark: 1, face: t > 1.5 ? "shut" : blink(c), nod: t > 1.5 ? .16 : 0, arm: [t < 1 ? 1.4 : .2, .2] }); }
      if (m === "lease") { const q = clamp(t - .9), sh = t > .5 && t < 1 ? Math.sin(t * 60) * 5 : 0, d = out(clamp(q * 2)) * 74; for (const k of [-1, 1]) { g.save(); g.translate(sh + k * d, d * .25); g.rotate(k * d * .0028); g.beginPath(); g.moveTo(-k * 0, -500); for (let i = 0; i <= 12; i++) g.lineTo((rnd(i, 4) - .5) * 34, -500 + i * 44); g.lineTo(k * 300, 40); g.lineTo(k * 300, -500); g.closePath(); g.clip(); L(5, 3, 0, 0, .74); g.restore(); } for (const k of [-1, 1]) robot(g, k * mix(400, 285, out(seg(t, 0, .5))) + sh, 0, .9, { ...one, flip: k > 0, dark: k > 0, arm: [1.35 + Math.sin(c * 7 + k) * .08, .2], lean: -.05 - q * .1, walk: t * 4, go: t < .5 ? 1 : 0 }); }
      g.restore();
    },
    draw(g, B, dt, c) {
      if (!this.hand) { const q = clamp(this.p, 0, .9999) * 2, i = Math.floor(q); this.pick(PARTS[i]); this.t = (q - i) * 4.6; } else this.t += dt; if (still) this.t = 9;
      const [S] = B, s = D.off[this.m] || "0".repeat(N), n = s.length, t = this.t, bad = [...s].filter((x) => x === "1").length; put("harm", t < 1.1 && this.m !== "on" ? SAY[this.m][0] : `${SAY[this.m][1]}\n${bad}\u00a0of\u00a0${n}\ngo wrong.`);
      const Y = S.y + S.h * .655, H = S.y + S.h - Y, c0 = Math.ceil(Math.sqrt(n * S.w / H * 1.25)), cols = [0, 1, -1, 2, -2, 3].map((d) => c0 + d).find((k) => n % k === 0 || n % k > k * .45) || c0, rows = Math.ceil(n / cols), cw = S.w / cols, ch = H / rows, z = Math.min(cw / 50, ch / 52);
      for (let i = 0; i < n; i++) { const x = S.x + (i % cols + .5) * cw, y = Y + (Math.floor(i / cols) + .92) * ch, at = .9 + rnd(i, 6) * 1.3, f = s[i] === "1" ? seg(t, at, at + .3) : 0, hop = f ? 0 : Math.max(0, Math.sin(c * 3.4 + i * .7)) * 5 * z; if (f < .5) YES().draw(g, x, y - hop, inn(f) * 1.4, z); else NO().draw(g, x - 21 * z * f, y - 14 * z * f, inn(f) * 1.5, z); }
      this.scene(g, S, t, c);
    } };

  /* ---- 3: a thousand calls, one dollar ---- */
  const WHO = Array.from({ length: 1000 }, (_, i) => i).sort((a, b) => rnd(a, 9) - rnd(b, 9)), PLACE = []; WHO.forEach((k, i) => PLACE[k] = i);
  const cash = { m: "", t: 0, p: 0, hand: false,
    pick(m) { if (m === this.m) return; this.m = m; this.t = 0; document.querySelectorAll("[data-way]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.way === m))); },
    draw(g, B, dt, c) {
      if (!this.hand) { const p = this.p; this.pick(p < .52 ? "naive" : "hold"); this.t = p < .52 ? seg(p, .04, .44) * 3.4 : seg(p, .54, .92) * 3.2; } else this.t += dt; if (still) this.t = 9;
      const [S] = B, t = this.t, naive = this.m === "naive", take = naive ? 1000 : D.limit.held, r = Math.min(S.w / 23, 40), top = r * 2 + 62, H = S.h - top - 14, want = Math.sqrt(1000 * S.w / H * 1.45), cols = [20, 25, 40, 50].reduce((a, b) => Math.abs(b - want) < Math.abs(a - want) ? b : a), rows = 1000 / cols, cw = S.w / cols, ch = H / rows, z = Math.min(cw / 33, ch / 44), full = naive ? 2.6 : 1.6, got = clamp((t - .4) / (full - .4)), spent = got * take / 100;
      // ten coins could go; only the first one is yours
      const cx = (i) => S.x + r + 4 + i * (S.w - 2 * r - 8) / 9, cy = S.y + r + 40; g.font = SANS(25); g.letterSpacing = "-.8px"; g.fillStyle = C.ink; g.fillText("yours", S.x + 4, S.y + 20); const over = `${Math.max(0, spent - 1).toFixed(2)} dollars over the limit`; g.fillStyle = spent > 1 ? "#8f1d06" : C.ink; g.fillText(naive ? over : `${spent.toFixed(2)} dollars held`, S.x + S.w - g.measureText(naive ? over : `${spent.toFixed(2)} dollars held`).width - 4, S.y + 22); g.letterSpacing = "0px";
      const x0 = (cx(0) + cx(1)) / 2; g.fillStyle = C.ink; g.fillRect(x0 - 2, S.y + 32, 4, r * 2 + 20);
      for (let i = 0; i < 10; i++) { const f = clamp(spent - i); once("slot" + (r | 0), () => new Bit([-r, -r, 2 * r, 2 * r], [[ring(0, 0, r - 2), C.pale], [ring(0, 0, r - 4), "#e98d70", { line: 3 }]], 2, 1.2)).draw(g, cx(i), cy); if (!i && (f < 1 || !naive)) coin(r, "$").draw(g, cx(i), cy, 0, 1); if (f > 0) { const b = i ? once("owed" + (r | 0), () => new Bit([-r, -r, 2 * r, 2 * r], [[ring(0, 0, r), C.hot], [ring(0, 0, r * .74), C.white, { line: 2.5 }], print("$", r * 1.12, 0, r * .4, { col: C.white })], 6, 1.3)) : naive ? once("gone" + (r | 0), () => new Bit([-r, -r, 2 * r, 2 * r], [[ring(0, 0, r), C.ink], [sv(`M${-r * .4} ${-r * .4}L${r * .4} ${r * .4}M${r * .4} ${-r * .4}L${-r * .4} ${r * .4}`), C.white, { line: 7 }]], 6, 1.3)) : null; if (b) { if (i || f === 1) b.draw(g, cx(i), cy - (1 - out(f)) * 30, 0, spring(f)); } else if (f === 1) tick(1.6).draw(g, cx(0) + r * .7, cy + r * .62, 0, r / 36); } }
      for (let k = 0; k < 1000; k++) { const o = PLACE[k], x = S.x + (k % cols + .5) * cw, y = S.y + top + (Math.floor(k / cols) + .95) * ch, inside = o < take, on = inside && o < got * take, no = !inside && t > full + (o - take) / 900 * .7, hop = on ? Math.abs(Math.sin(c * 4 + o)) * 7 * z : no ? 0 : Math.max(0, Math.sin(c * 5 + o)) * 5 * z; (on ? YES() : no ? NO() : ASK()).draw(g, x, y - hop, 0, z); }
      put("got", naive ? t < .5 ? "1 dollar left. 1,000 calls." : "All 1,000 get in." : "InferRoute lets 100 in.");
    } };

  /* ---- the player: where you have scrolled to is where the story is ---- */
  const slides = [["kill", kill], ["part", part], ["cash", cash]].map(([id, it]) => { const sec = $(id), cv = sec.querySelector("canvas"), tear = sec.querySelector(".tear"); return { id, it, sec, pin: sec.firstElementChild, cv, tear, g: cv.getContext("2d"), boxes: [] }; }), stage = $("stage"), head = document.querySelector(".top");
  function fit() {
    const [W, H] = F.px, u = F.k / F.dpr; for (const s of slides) {
      if (s.cv.width !== W || s.cv.height !== H) { s.cv.width = W; s.cv.height = H; } s.g.k = s.g.u = F.k; const o = s.pin.getBoundingClientRect(); s.boxes = [...s.sec.querySelectorAll(".box")].map((b) => { const r = b.getBoundingClientRect(); return { x: (r.left - o.left) / u, y: (r.top - o.top) / u, w: r.width / u, h: r.height / u }; });
      const t = s.tear, g = t.getContext("2d"), v = F.V.W; t.width = W; t.height = Math.round(80 * F.k); g.k = g.u = F.k; g.setTransform(F.k, 0, 0, F.k, 0, 0); once(`rip${s.id}${v | 0}`, () => { let d = "M-20 46", e = ""; for (let x = -20, i = 0; x <= v + 20; x += 7, i++) { d += `L${x} ${(24 + Math.sin(x / 90 + s.id.length) * 7 + (rnd(i, 3) - .5) * 6).toFixed(1)}`; e = `L${x} ${(46 + Math.sin(x / 60) * 4 + (rnd(i, 8) - .5) * 5).toFixed(1)}` + e; } return new Bit([-20, 0, v + 40, 60], [[sv(d + e + "Z"), C.white]], 9); }).draw(g, 0, 0);
    }
  }
  let c = 0, last = 0, was = "", vh = innerHeight;
  function paint(s, dt) { const g = s.g; F.back(g, c, 0); s.it.draw(g, s.boxes, dt, c, F.V); }
  /* ---- the steps. i: the page, p: how far its story is then, way: [seconds, p] on the way there, say: what the voice tells. The first step of a page lays its sheet on the last one, and plays on ---- */
  const STEPS = [{ i: -1, p: 0 },
    { i: 0, p: .398, way: [[0, 0], [1.7, .2], [3.5, .398]], say: "k1" }, { i: 0, p: .7999, way: [[0, .398], [3.4, .7999]], say: "k2" }, { i: 0, p: 1, way: [[0, .8], [5, 1]], say: "k3" },
    { i: 1, p: .375, way: [[0, .0001], [3, .375]], say: "p1" }, { i: 1, p: .875, way: [[0, .5001], [3, .875]], say: "p2" },
    { i: 2, p: .46, way: [[0, .03], [1, .03], [3.4, .46]], say: "c1" }, { i: 2, p: .94, way: [[0, .53], [2.8, .94]], say: "c2" }], SHEET = .95;
  const mine = [0, 1, 2].map((i) => STEPS.filter((s) => s.i === i)), START = [0, 1, 2].map((i) => STEPS.findIndex((s) => s.i === i)); STEPS.forEach((s) => { if (s.i >= 0) s.k = mine[s.i].indexOf(s) / (mine[s.i].length - 1); });
  const level = (s) => { if (s.i < 0) return 0; const e = slides[s.i].sec; return e.offsetTop + s.k * (e.offsetHeight - vh * (s.i < 2 ? 2 : 1)); };   // where the scrollbar stands at a step
  let cur = 0, move = null, own = 0, idle = 0;
  const film = () => document.body.classList.contains("film"), free = () => { kill.hand = null; kill.drag = null; part.hand = cash.hand = false; };
  const roll = (y) => { own = y; scrollTo({ top: y, behavior: "instant" }); };
  function rest(n) { cur = n; move = null; slides.forEach((s, i) => { const a = STEPS[n]; s.it.p = i === a.i ? a.p : i < a.i ? mine[i].at(-1).p : 0; }); dashes(); }
  const to = (n, sheet) => { const b = STEPS[n], len = b.way.at(-1)[0]; move = { n, y0: scrollY, y1: level(b), t: 0, sheet, way: b.way, len: sheet + len, rate: 1 }; if (sheet) slides[b.i].it.p = b.way[0][1]; else talk(b.say); cur = n; dashes(); };
  /** one step on (1) or back (-1). While one is playing, another scroll only makes it finish sooner. */
  function step(d) {
    if (move) { move.rate = 3; return; } const n = clamp(cur + d, 0, STEPS.length - 1), a = STEPS[cur], b = STEPS[n]; if (n === cur) return; free(); if (d > 0) return to(n, a.i === b.i ? 0 : SHEET);
    hush(); if (a.i !== b.i) move = { n, y0: scrollY, y1: level(b), t: 0, sheet: SHEET, len: SHEET, rate: 1 }; else if (b.i) { roll(level(b)); return rest(n); } else move = { n, y0: scrollY, y1: level(b), t: 0, sheet: 0, len: .7, way: [[0, a.p], [.7, b.p]], rate: 1 }; cur = n; dashes();
  }
  /** straight to a step of a page */
  function go(id, k = 0) { free(); const n = START[slides.findIndex((s) => s.id === id)] + k; if (cur !== n) to(n, SHEET); }
  function run(dt) {
    if (!move) return; const m = move, was = m.t; m.t = Math.min(m.len, m.t + dt * m.rate); const q = m.t - m.sheet; roll(mix(m.y0, m.y1, m.sheet ? io(clamp(m.t / m.sheet)) : m.t / m.len)); if (m.way && m.sheet && was < m.sheet && q >= 0) talk(STEPS[m.n].say);
    if (m.way && q >= 0) { const w = m.way, j = Math.max(1, w.findIndex((k) => k[0] >= q - 1e-9)); slides[STEPS[m.n].i].it.p = mix(w[j - 1][1], w[j][1], seg(q, w[j - 1][0], w[j][0])); } if (m.t >= m.len) rest(m.n);
  }

  /* ---- the voice. A browser gives no sound before the first press, so until then a button asks for it ---- */
  const au = new Audio(), clips = {}, snd = $("snd"); let told = "", voice = true, asleep = false, fetched = false;
  const label = () => { snd.classList.toggle("ask", voice && asleep); snd.classList.toggle("off", !voice); snd.setAttribute("aria-label", voice && !asleep ? "Turn the voice off" : "Turn the voice on"); };
  function hush() { told = ""; au.pause(); }
  function talk(id) {
    au.pause(); told = id; if (!fetched) { fetched = true; ["k1", "k2", "k3", "p1", "p2", "c1", "c2", ...Object.keys(DO), ...Object.values(TOLD), "naive", "hold"].forEach((k) => fetch(`/meshloop/say/${k}.m4a`).then((r) => r.ok ? r.blob() : null).then((b) => { if (b) clips[k] = URL.createObjectURL(b); }).catch(() => {})); }
    if (!voice || film()) return; au.src = clips[id] || `/meshloop/say/${id}.m4a`; au.play().then(() => { asleep = false; label(); }).catch((e) => { if (e.name === "NotAllowedError") { asleep = true; label(); } });
  }
  snd.onclick = () => { if (asleep) return talk(told || STEPS[cur].say); voice = !voice; label(); if (voice) talk(told || STEPS[cur].say); else au.pause(); };
  for (const k of ["pointerup", "touchend", "keydown"]) addEventListener(k, (e) => { if (asleep && voice && told && !e.target.closest?.("#snd,button,a")) talk(told); }, { passive: true });
  document.addEventListener("visibilitychange", () => { if (document.hidden) au.pause(); });

  // the light dashes at the side: how many steps this page has, and where you are
  const side = $("steps"); let drawn = "";
  function dashes() { const i = STEPS[cur].i, k = i < 0 ? 0 : cur - START[i], key = i + "|" + k; document.body.classList.toggle("inside", i >= 0); if (key === drawn || i < 0) return; if (drawn.split("|")[0] !== String(i)) side.replaceChildren(...mine[i].map(() => document.createElement("i"))); drawn = key; [...side.children].forEach((e, j) => e.className = j <= k ? "on" : ""); $("next").classList.toggle("last", cur === STEPS.length - 1); }

  function frame(n) {
    requestAnimationFrame(frame); const dt = Math.min(.05, (n - last) / 1000); last = n; if (document.hidden || film()) { if (!au.paused) hush(); if (stage.style.transform) stage.style.transform = head.style.transform = ""; return; } c += still ? 0 : dt;
    const key = F.px + "|" + F.k; if (key !== was) { was = key; fit(); vh = slides[0].pin.offsetHeight; if (!still && !move) roll(level(STEPS[cur])); } vh = slides[0].pin.offsetHeight; if (!still) run(dt); const top = slides.map((s) => s.sec.getBoundingClientRect().top);
    // the scrollbar itself, or a jump of the browser: take the nearest step
    if (!still && !move) { if (Math.abs(scrollY - own) > 2) { idle = own === scrollY ? idle : n; own = scrollY; } else if (idle && n - idle > 160) { idle = 0; let b = 0; STEPS.forEach((s, i) => { if (Math.abs(level(s) - scrollY) < Math.abs(level(STEPS[b]) - scrollY)) b = i; }); roll(level(STEPS[b])); if (b !== cur) { free(); rest(b); } } }
    if (!still) { const f = clamp(1 - top[0] / vh), v = f > 0 && f < 1 ? `translateY(${(-f * vh * .09).toFixed(1)}px)` : ""; if (stage.style.transform !== v) stage.style.transform = head.style.transform = v; }
    slides.forEach((s, i) => {
      const next = i < 2 ? top[i + 1] : 1e9, f = i < 2 && !still ? clamp(1 - next / vh) : 0, v = f > 0 && f < 1 ? `translateY(${(-f * 9).toFixed(2)}%)` : ""; if (s.pin.style.transform !== v) s.pin.style.transform = v; if (still) s.it.p = 1; const a = STEPS[cur], on = still || !!s.it.hand || s.it.drag != null || a.i === i && a === mine[i].at(-1) && (!move || move.t > move.len - .5); if (s.it.on !== on) { s.it.on = on; s.sec.classList.toggle('try', on); }
      if (top[i] >= vh - 1 || i < 2 && next < vh * .5 || top[i] + s.sec.offsetHeight < 2) return; paint(s, dt);
    });
  }

  /* one gesture is one step. A trackpad goes on sending for a second after the fingers have left: only a pause or a new push counts as another one */
  let heard = 0, force = 0, used = false, sum = 0, since = 0;
  addEventListener("wheel", (e) => {
    if (still || film() || e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return; e.preventDefault(); const n = performance.now(), d = Math.abs(e.deltaY) * (e.deltaMode ? 30 : 1);
    if (n - heard > 170 || n - since > 500 && d > force * 1.7 + 14) { used = false; sum = 0; force = 0; } heard = n; force = Math.max(d, force * .94); sum += Math.sign(e.deltaY) * d; if (!used && Math.abs(sum) > 5) { used = true; since = n; step(Math.sign(sum)); }
  }, { passive: false });
  let finger = null; addEventListener("touchstart", (e) => { finger = e.touches.length === 1 && e.target !== $("cut") ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null; }, { passive: true });
  addEventListener("touchmove", (e) => { if (still || film() || e.touches.length > 1) return; if (e.target !== $("cut") && e.cancelable) e.preventDefault(); if (!finger) return; const y = finger.y - e.touches[0].clientY, x = finger.x - e.touches[0].clientX; if (Math.abs(y) > 26 && Math.abs(y) > Math.abs(x)) { finger = null; step(Math.sign(y)); } }, { passive: false });
  addEventListener("keydown", (e) => { if (still || film() || e.altKey || e.ctrlKey || e.metaKey || e.target === $("cut")) return; const k = e.key, b = e.target.closest?.("button,a"), d = k === "ArrowDown" || k === "PageDown" || k === " " && !e.shiftKey && !b ? 1 : k === "ArrowUp" || k === "PageUp" || k === " " && !b ? -1 : 0; if (d) { e.preventDefault(); if (!e.repeat) step(d); } });
  $("next").onclick = () => step(1); if (!still) document.documentElement.classList.add("step");
  /* cut the paper of these pages as the page opens, before anybody comes to them */
  function ahead() {
    if (!F.k) return setTimeout(ahead, 300); fit(); const pile = [], see = (s) => { for (const b of wanted(() => { F.back(s.g, 0, 0); s.it.draw(s.g, s.boxes, 0, 1, F.V); })) if (!pile.includes(b)) pile.push(b); };
    for (const s of slides) { const p = s.it.p, hand = s.it.hand; s.it.hand = null; for (let q = 0; q < 1.001; q += .02) { s.it.p = Math.min(q, .9999); see(s); } if (s.it === kill) { for (const k of [6, 14, 25, 26, 96, 94, 106]) for (const t of [2.3, 3.6, 4.1, 4.7]) { kill.hand = { k, t }; see(s); } kill.end = 1; kill.hand = null; kill.p = 1; see(s); kill.end = 0; } if (s.it === part) for (const m of PARTS) { part.hand = true; part.m = ''; part.pick(m); for (const t of [.6, 1.5, 2, 3]) { part.t = t; see(s); } } s.it.p = p; s.it.hand = hand; }
    for (const f of [ASK, YES, NO]) pile.push(f()); for (const b of pile) b.bake(F.k);
  }
  setTimeout(ahead, 60);
  const hold = (it, v) => { it.hand = v; };
  const cut = $("cut"), die = (k) => { hush(); kill.drag = null; kill.used = true; hold(kill, { k: clamp(Math.round(k), 1, N), t: 0 }); };
  cut.oninput = () => { if (kill.drag == null) hush(); kill.hand = null; kill.drag = +cut.value; cut.setAttribute("aria-valuetext", D.kills[Math.round(back(from01(kill.drag))) - 1].at); }; cut.onchange = () => die(back(from01(+cut.value))); $("now").onclick = () => die(kill.hand ? kill.hand.k : back(kill.x));
  document.querySelectorAll("[data-part]").forEach((b) => b.onclick = () => { const m = part.m === b.dataset.part && b.getAttribute("aria-pressed") === "false" ? "on" : b.dataset.part; hold(part, true); part.pick(m); part.t = 0; talk(TOLD[m]); });
  document.querySelectorAll("[data-way]").forEach((b) => b.onclick = () => { hold(cash, true); cash.pick(b.dataset.way); cash.t = 0; talk(b.dataset.way); });
  document.querySelector(".down").onclick = (e) => { e.preventDefault(); still ? $("kill").scrollIntoView() : step(1); };
  part.pick("on"); cash.pick("naive"); addEventListener("resize", () => was = ""); document.fonts?.ready.then(() => was = ""); document.fonts?.load(MONO(20)); if (still) kill.hand = { k: 14, t: 9 };
  requestAnimationFrame((n) => { last = n; frame(n); });
  /** for the tests: a page as it is at p of its story, or after a hand chose something, some seconds ago */
  window.meshloopSim = { slides, kill, value: (k) => part01(X(k)), part, cash, STEPS, go, get cur() { return cur; }, get moving() { return !!move; }, get voice() { return { told, asleep, on: voice, plays: !au.paused && au.currentTime > 0 }; }, at(id, p, choice, t = 9) { fit(); const s = slides.find((x) => x.id === id), it = s.it; it.p = p; it.hand = null; if (choice != null) { if (it === kill) it.hand = { k: choice, t }; else { it.hand = true; it.pick(choice); it.t = t; } } if (it === kill) it.end = 0; c = 2 + p * 9; paint(s, 0); } };
})();
