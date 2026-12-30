/* The story, in cut paper. A scene starts when you arrive and always plays at its own speed; scrolling only chooses which one.
   One push of the wheel, one swipe or one key moves exactly one scene, however hard it is. */
(() => {
  const { TAU, clamp, mix, seg, io, out, inn, spring, rnd, C, grain, box, ring, sv, Bit, once, word, print, robot, coin, turn, mark, log, pencil, stamper, poker, bug, tick, torn, wanted } = window.paper;
  const $ = (i) => document.getElementById(i), stage = $("stage"), cv = $("c"), g = cv.getContext("2d"), play = $("play"), end = $("end");
  const still = matchMedia("(prefers-reduced-motion:reduce)").matches;

  /* ---- the scenes. (0,0) is where things stand, in the middle of the picture; a: seconds since you came; c: a clock that never stops ---- */
  const wind = (c) => c * 3.2, breath = (c) => Math.sin(c * 2.4) * 1.6, blink = (c, f = "open") => c % 3.9 < .12 ? "shut" : f;
  const dots = (g, f, n, to) => { const d = once("dot", () => new Bit([-6, -6, 12, 12], [[ring(0, 0, 5.5), C.ink]], 2)); for (let i = 0; i < n * to; i++) { const [x, y] = f(i / n); d.draw(g, x, y); } };
  const S = [
    { say: [["Did it", "pay?"]], big: 1, long: 3, tall: [255, 0.98], draw(g, a, c) {   // a wind-up robot with a coin
      dots(g, (q) => [440 + 330 * q, -440 - Math.sin(q * 2.4) * 190], 20, io(seg(a, .9, 2.4)));
      robot(g, 170, 0, 1.42, { key: wind(c), breath: breath(c), face: blink(c), nod: -.1 + Math.sin(c * .9) * .03, arm: [1.6 + Math.sin(c * 1.3) * .06, .5], held: (h) => coin(62).draw(h, 44, -40 + Math.sin(c * 1.3) * 3, Math.sin(c * 1.3) * .1) }); } },
    { say: [["An AI agent was", "paying a bill."]], long: 4, tall: [75, 0.76], draw(g, a, c) {   // close, from the waist up
      const r = Math.sin(c * 1.1) * .03; robot(g, -200, 330, 2.25, { key: wind(c), breath: breath(c), face: blink(c), nod: .12 + Math.sin(c * .8) * .03, look: 2, arm: [1.5 + r, .4], held: (h) => { h.save(); h.scale(.44, .44); once("bill", () => new Bit([-190, -230, 380, 540], [[sv("M-190-230H190V292l-27 14-27-14-27 14-27-14-28 14-27-14-27 14-27-14-27 14-27-14-28 14-27-14-27 14-27-14Z"), C.white], print("bill", 62, -152, -146, { left: 1 }), [sv("M-150-108H150"), C.ink, { line: 7, cap: "butt" }], [sv("M-146-48H60M-146 0H104M-146 48H20"), "#d9c3b6", { line: 15 }], print("49 USD", 92, -152, 212, { left: 1 }), [sv("M-150 106H150"), C.ink, { line: 7, cap: "butt" }]], 12, 1.2)).draw(h, 176, -150, .06 + r * 2); h.restore(); } }); } },
    { say: [["It wrote down", "every step first."]], long: 7, tall: [110, 0.74], draw(g, a, c) {   // a pencil taller than itself
      const n = clamp((a - .9) / 1.15, 0, 4.62), i = Math.min(4, Math.floor(n)), q = n - i, wob = n < 4.6 && a > .9 ? Math.sin(a * 38) * 4 : 0, sx = -70, sy = -272, z = .9, r = -.035;
      g.save(); g.translate(sx, sy); g.rotate(r); g.scale(z, z); log(g, n, Math.min(4, n - 1)); g.restore();
      const lx = (-196 + 330 * Math.min(1, q * 1.12)) * z, ly = (-132 + i * 88 - 8) * z + wob, tx = sx + lx - ly * r, ty = sy + ly + lx * r, hx = 296, hy = -268, an = Math.atan2(hy - ty, hx - tx) + Math.PI / 2;
      const bx = 398 + Math.sin(c * 2) * 3; robot(g, bx, 0, 1.12, { flip: 1, key: wind(c), breath: breath(c), face: blink(c), nod: .06 + i * .035, arm2: [1.6, .1], arm: [1.3, .2] });
      pencil().draw(g, tx, ty, an); once("grip", () => new Bit([-24, -22, 50, 46], [[box(-21, -19, 42, 38, 17), C.ink]], 5)).draw(g, hx, hy, an); } },
    { say: [["Halfway through", "the payment,", "it died."]], long: 6, night: 1, lift: 60, tall: [90, 0.86], draw(g, a, c) {   // it falls on its back, and floats
      const f = seg(a, 1.75, 2.5), fall = inn(f), r = -fall * (Math.PI / 2 - .12) + (a > 2.5 ? Math.sin((a - 2.5) * 7) * .1 * Math.exp(-(a - 2.5) * 2) + Math.sin(c * 1.2) * .025 : 0), wound = Math.min(a, 1.3) * 3.2 + .2, up = a - 1.45;
      if (a > .9 && a < 3.4) { const q = a - .9; turn(g, 58, 120 + q * 330, -430 - 560 * q + 330 * q * q, q * 9); }
      robot(g, mix(-40, 330, fall), mix(0, -12, fall) + (a > 2.5 ? Math.sin(c * 1.5) * 6 : 0), 1.3, { r, key: up > 0 ? null : wound, face: a > 1.4 ? "dead" : "open", nod: -.1 * f, arm: [a > .75 ? 1.7 + fall * .1 : 1.2, .5], arm2: [.3 + fall * 1.4, .3] });
      if (up > 0) { const y = -216 - 620 * up + 640 * up * up, on = y > 20; once("loose", () => new Bit([-52, -60, 104, 116], [[box(-7, -6, 14, 52, 4), C.ink], [(() => { const p = ring(-27, -22, 29, 11); p.addPath(ring(27, -22, 29, 11)); return p; })(), C.ink]], 7, 1.5)).draw(g, -120 - Math.min(up, 1.12) * 150, on ? -14 + Math.sin(c * 1.8) * 5 : y, on ? -.5 + Math.sin(c * 1.3) * .08 : -up * 7, 1.3); } } },
    { say: [["Did the money go?", "Nobody knew."]], long: 4, night: 1, lift: 20, tall: [70, 1.2], draw(g, a, c) {   // one coin, two answers
      turn(g, 224, 70, -350 + Math.sin(c * 1.2) * 14, 1.2 + c * 1.5, ["$", "?"], .1); } },
    { say: [["A new agent", "opened its log."]], long: 5, tall: [92, 1.12], draw(g, a, c) {   // behind the page, reading
      const q = seg(a, 1, 4), row = Math.floor(c * .8 % 5), x = 90, y = -236; robot(g, x - 6, y + 90, 1.3, { dark: 1, breath: breath(c), key: wind(c), face: blink(c), nod: .1 + row * .02 + Math.sin(c * 1.7) * .012, look: Math.sin(c * 2.6) * 4 - 2 });
      g.save(); g.translate(x, y); g.rotate(.03 + Math.sin(c * .9) * .008); g.scale(.88, .88); log(g, 5, 4); g.restore();
      const hand = once("hold", () => new Bit([-26, -46, 52, 92], [[box(-22, -42, 44, 84, 22), C.ink], [sv("M-12-14h26M-12 6h26"), C.white, { line: 3 }]], 7)); hand.draw(g, x - 202, y + 40, .06); hand.draw(g, x + 206, y + 52, Math.PI + .06); } },
    { say: [["It skipped what", "was already done."]], long: 5, tall: [28, 0.64], draw(g, a, c) {   // one jump over all of it
      const X = (i) => -262 + i * 168, Y = [-96, -176, -120, -210, -150], q = seg(a, 1.25, 3.05), px = mix(-440, X(4), q), py = mix(-40, Y[4], q) - Math.sin(q * Math.PI) * 330, land = a - 3.05;
      for (let i = 0; i < 5; i++) { const y = Y[i] + (i === 4 && land > 0 ? 26 * Math.exp(-land * 4) * Math.cos(land * 14) : 0); once("block" + (i < 4), () => new Bit([-70, 0, 140, 330], [[box(-70, 0, 140, 330, 12), i < 4 ? C.white : C.pale]], 9)).draw(g, X(i), y); if (i < 4) tick(1.6).draw(g, X(i), y + 56, 0, 1.5); else once("open5", () => new Bit([-40, -40, 80, 80], [[ring(0, 0, 32), C.hot, { line: 8 }]], 1)).draw(g, X(i), y + 56); }
      dots(g, (k) => [mix(-440, X(4), k), mix(-40, Y[4], k) - Math.sin(k * Math.PI) * 330 - 120], 28, Math.max(0, q - .05));
      if (a > .5) robot(g, a < 1.25 ? mix(-820, -440, seg(a, .5, 1.25)) : px, a < 1.25 ? -40 : py + (land > 0 ? 26 * Math.exp(-land * 4) * Math.cos(land * 14) : 0), .72, { dark: 1, key: wind(c * 2), r: q > 0 && q < 1 ? io(q) * TAU : land > 0 ? Math.sin(land * 9) * .12 * Math.exp(-land * 1.8) : 0, pivot: q > 0 && q < 1 ? 140 : 0, walk: a * 5, go: a < 1.25 ? 1 : 0, breath: breath(c), face: blink(c), arm: q > 0 && q < 1 ? [1.7, .5] : [.1 + (land > 0 ? .9 * Math.exp(-land * 1.6) : 0), .3], arm2: q > 0 && q < 1 ? [1.3, .3] : undefined, nod: land > .9 ? .16 * io(seg(land, .9, 1.4)) : 0 }); } },
    { say: [["It did not guess.", "It asked a human."], ["It did", "not guess.", "It asked", "a human."]], long: 6, tall: [-30, 0.8], draw(g, a, c, V) {   // the answer comes from above
      const hit = 3.5, up = a < hit ? mix(620, 210, out(seg(a, 1.7, 2.8))) * (1 - inn(seg(a, 3.2, hit))) : (V.wide ? 440 : 1500) * io(seg(a, hit + .5, hit + 1.5)), thud = a > hit ? Math.exp(-(a - hit) * 9) * 12 : 0, x = 120, y = -250 + thud;
      robot(g, -290, 0, 1.12, { dark: 1, key: wind(c), breath: breath(c), face: blink(c, a > hit + .5 ? "glad" : "open"), nod: -.2 + .1 * seg(a, hit, hit + .5), arm: [a < hit ? 1.55 * spring(a - .8) + Math.sin(c * 6) * .08 : mix(1.55, .3, io(seg(a, hit + .3, hit + .9))), a < hit ? .75 : .3] });
      g.save(); g.translate(x, y); g.rotate(.045); g.scale(.86, .86); log(g, 5, 4, a > hit ? 1 : 0); g.restore(); stamper().draw(g, x + 112, y + 186 - up, -.05 + (a > hit ? .03 : 0)); } },
    { say: [["The bill was", "paid once."]], long: 5, tall: [60, 1.02], draw(g, a, c) {   // on top of the only coin
      const up = a - 1.2, hop = up > 0 ? Math.abs(Math.sin(c * 4.2)) * 34 : 0; coin(196, "1").draw(g, 60, -160, Math.sin(c * .7) * .05);
      robot(g, 60, -350 - hop, .82, { dark: 1, key: wind(c * 1.5), face: "glad", arm: [1.7 + Math.sin(c * 8.4) * .16, .6], arm2: [-1.7 - Math.sin(c * 8.4) * .16, -.6], nod: -.08 });
      for (let i = 0; i < 60; i++) { const q = (up * .42 + rnd(i, 4)) % 1; if (up < 0 || up * .42 + rnd(i, 4) < 1) continue; once("conf" + i % 3, () => new Bit([-11, -7, 22, 14], [[box(-11, -7, 22, 14, 2), [C.ink, C.white, C.hot][i % 3]]], 3)).draw(g, 60 + (rnd(i) - .5) * 1000 + Math.sin(q * 9 + i) * 26, -840 + q * 900, q * 8 + i, 1, Math.cos(q * 22 + i)); } } },
    { say: [["9,600 tests.", "They kill it.", "It gets up."]], long: 5, tall: [-95, 0.92], draw(g, a, c) {   // a finger, again and again
      const T = 2.5, u = (a + T - 1.4) % T, on = a > 1.4, h = on ? u : -1, r = h >= 0 ? -1.95 * Math.exp(-1.75 * h) * Math.sin(4.6 * h) : 0, x = 10, tip = a < .7 ? 700 : on ? mix(0, 250, out(seg(u, .06, .7))) * (1 - inn(seg(u, T - .28, T))) : mix(700, 250, out(seg(a, .5, 1.1))) * (1 - inn(seg(a, 1.12, 1.4)));
      robot(g, x, -10, 1.32, { r, key: wind(c), face: h >= 0 && h < 1.1 ? "dead" : blink(c), breath: breath(c), arm: [.1 + Math.abs(r) * 1.6, .3], arm2: [.2 + Math.abs(r) * 1.2, .3], nod: r * .15 }); poker().draw(g, x + 152 + tip, -416, .04); } },
    { say: [["505 bugs", "planted.", "505 caught."]], long: 6, tall: [-10, 0.73], draw(g, a, c) {   // thrown in, one by one
      const jx = 210, B = .62, n = Math.floor(Math.max(0, a - .6) / B), full = Math.min(31, n - 1); once("jarb", () => new Bit([-180, -400, 360, 400], [[sv("M-110-396H110v36q66 18 66 84V-40q0 40-40 40H-136q-40 0-40-40V-276q0-66 66-84Z"), "rgba(255,250,243,.5)"]], 8)).draw(g, jx, 0);
      for (let i = 0; i < full; i++) { const row = Math.floor(i / 6), k = i % 6; bug(i).draw(g, jx - 128 + k * 50 + (row % 2) * 12, -34 - row * 42 + rnd(i, 5) * 8, rnd(i, 2) * TAU + Math.sin(c * (2 + rnd(i)) + i) * .1, 1.06); }
      once("jarf", () => new Bit([-186, -412, 372, 418], [[sv("M-110-396H110v36q66 18 66 84V-40q0 40-40 40H-136q-40 0-40-40V-276q0-66 66-84Z"), C.ink, { line: 10 }], [sv("M-142-250V-96"), C.white, { line: 13 }]], 5)).draw(g, jx, 0);
      const u = (Math.max(0, a - .6) % B) / B, throwing = Math.sin(clamp(u * 1.6) * Math.PI);
      for (let i = 0; i < 6; i++) { const j = n - i, q = u + i; if (j < 0) continue; let x, y, z = 1; const hx = -150, hy = -280; if (q < 1) continue; if (q < 2) { const k = q - 1; x = mix(hx, jx, k); y = mix(hy, -330, k) - Math.sin(k * Math.PI) * 190; bug(j).draw(g, x, y, k * 8, 1.06); } }
      for (let i = 1; i < 5; i++) { const q = 1 - (i - u) / 5; bug(n + i + 1).draw(g, mix(-900, -150, q), mix(-190, -280, q) + Math.sin(q * 14 + i * 2) * 36 * (1 - q), Math.sin(q * 20 + i) * .3, 1.06); }
      robot(g, -290, 0, 1.12, { key: wind(c), breath: breath(c), face: blink(c, "glad"), arm: [1.4 + throwing * .45, .5], nod: -.06 + throwing * .05, lean: throwing * .05 }); } },
    { say: [["1,000 ask.", "One dollar left.", "100 get in."]], long: 5, full: 1, draw(g, a, c, V) {   // InferRoute: the gate that counts
      const u = Math.max(0, a - .9), r = 118, x = V.wide ? 170 : 0, y = V.wide ? -560 : -860; once("spent", () => new Bit([-r, -r, 2 * r, 2 * r], [[ring(0, 0, r), C.ink], [ring(0, 0, r * .8), C.white, { line: 4 }]], 9)).draw(g, x, y); const left = 1 - io(seg(u, .6, 3.4)); if (left > .004) { g.save(); g.beginPath(); g.moveTo(x, y); g.arc(x, y, r * 1.5, -Math.PI / 2, -Math.PI / 2 + TAU * left); g.closePath(); g.clip(); coin(r).draw(g, x, y); g.restore(); }
      const mini = (id, b, v, e) => once("mini" + id, () => new Bit([-17, -46, 34, 50], [[box(-11, -20, 22, 24, 7), b], [box(-16, -46, 32, 29, 11), b], [box(-11, -39, 23, 14, 7), v], [ring(-3.5, -32, 2.4), e], [ring(6, -32, 2.4), e]], 2.6, 1.4)), no = mini("no", "#8f2a10", "#cf3513", "#8f2a10"), ask = mini("ask", C.ink, C.white, C.ink), yes = mini("yes", C.white, C.ink, C.white);
      const rows = 20, cols = 50; for (let j = 0; j < rows; j++) { const f = j / (rows - 1), yy = mix(V.wide ? -330 : -640, 150, f ** 1.2), s = mix(.75, 1.62, f) * (V.wide ? 1 : 1.3), w = Math.max(V.W, 1250) / V.s * mix(.9, 1.2, f); for (let i = 0; i < cols; i++) { const k = j * cols + i, xx = ((i + .5 + (j % 2) * .5) / cols - .5) * w + (V.W / 2 - V.cx) / V.s; if (Math.abs(xx * V.s + V.cx - V.W / 2) > V.W / 2 + 40) continue; const o = ORDER[k], inside = o < .1, at = .7 + o * 26, on = inside && u > at, out_ = !inside && u > 3.5 + o * .7, h = on ? Math.sin(clamp((u - at) / .5) * Math.PI) * 34 + Math.abs(Math.sin(c * 4 + o * 60)) * 7 : u < 3.5 ? Math.max(0, Math.sin(c * 5 + o * 40)) * 6 : 0; (on ? yes : out_ ? no : ask).draw(g, xx, yy - h * s + (out_ ? 6 : 0), 0, s * (on ? 1.12 : 1)); } } } },
    { say: [[]], long: 3, full: 1, draw(g, a, c, V) {   // the name
      const cx = (V.W / 2 - V.cx) / V.s, s = V.wide ? 156 : 124, w = word("meshloop", s), y = -(V.gy - V.H * (V.wide ? .275 : .3)) / V.s, m = s * .6, all = w.w + m * 1.5, x0 = cx - all / 2;
      once("mark" + s, () => new Bit([-m, -m, 2 * m, 2 * m], mark(m, C.ink), 9)).draw(g, x0 + m * .5, y - s * .27, c * .9, spring(a - .1)); const q = spring(a - .25); w.draw(g, x0 + m * 1.5, y + (1 - q) * 60, 0, 1, 1, clamp((a - .25) * 5));
      for (const [k, dark, sp] of [[0, 0, 1], [1, 1, 1]]) { const span = V.W / V.s + 400, x = ((c * 92 * sp + k * 260 + 300) % span) - span / 2 + cx; robot(g, x, -6, .62, { dark, key: wind(c), walk: c * 1.75 + k * .5, go: 1, face: blink(c + k) }); } } },
  ];
  const ORDER = (() => { const a = Array.from({ length: 1000 }, (_, i) => i).sort((x, y) => rnd(x, 9) - rnd(y, 9)), o = []; a.forEach((k, i) => o[k] = i / 1000); return o; })();   // who gets in: exactly 100 of the 1,000
  const ACTS = S.length;

  /* ---- the picture ---- */
  let w = 1, h = 1, k = 1, V = {}, bg = null, dpr = 1;
  function size() {
    const r = stage.getBoundingClientRect(); w = r.width; h = r.height; dpr = Math.min(2, devicePixelRatio || 1, Math.sqrt(4.2e6 / (w * h))); cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); const wide = w / h > 1.15;
    k = dpr * (wide ? Math.min(h / 900, w / 1290) : w / 620); const W = cv.width / k, H = cv.height / k; V = { W, H, wide, cx: W * (wide ? .635 : .5), gy: H - (wide ? 150 : Math.max(150, H * .16)), s: wide ? 1 : .68 }; g.k = k; g.u = k;
    bg = document.createElement("canvas"); bg.width = cv.width; bg.height = cv.height; const q = bg.getContext("2d"), s = q.createLinearGradient(0, 0, bg.width * .8, bg.height); s.addColorStop(0, C.sky[0]); s.addColorStop(1, C.sky[1]); q.fillStyle = s; q.fillRect(0, 0, bg.width, bg.height); const p = q.createPattern(grain, "repeat"); p.setTransform(new DOMMatrix().scale(Math.max(.6, k * .8))); q.fillStyle = p; q.fillRect(0, 0, bg.width, bg.height);
  }
  let night = 0, lift = 0;   // how dark it is and how high the paper sea stands: they move from scene to scene
  function words(i, a, gone) {
    const s = S[i], big = s.big, L = !V.wide && s.say[1] || s.say[0], z = V.wide ? (big ? 250 : 76) : (big ? 226 : 68), x0 = V.wide ? 58 : 34, y0 = V.wide ? (big ? 330 : 178) : (big ? 290 : 164), col = s.night ? C.white : C.ink; let n = 0;
    L.forEach((l, j) => { let x = x0; for (const t of l.split(" ")) { const b = word(t, z, col), q = still ? 1 : clamp((a - .24 - n * .06) / .45), e = 1 - (1 - q) ** 4, tilt = (rnd(n, i + 1) - .5) * .016; n++; if (q > 0 && gone < 1) b.draw(g, x, y0 + j * z * (big ? .9 : 1.02) + (1 - e) * z * .5 - inn(gone) * 40, tilt + (1 - e) * .06, 1, 1, clamp(q * 3) * (1 - gone)); x += b.w + z * .235; } });
  }
  function group(i, a, c, gone) { const s = S[i], up = still || i === 0 && a > 90 ? 0 : (1 - out(seg(a, .3, 1))) * (V.gy + 80) + inn(gone) * (V.gy + 260); g.save(); const n = !V.wide && s.tall, z = n ? n[1] : V.s; g.translate(V.cx - (n ? n[0] * z : 0), V.gy - lift + up); g.scale(z, z); s.draw(g, a, c, V); g.restore(); }
  const DARK = { b1: "#8c200c", b2: "#a12a13", f1: "#b63a1e", f2: "#8f220c", f3: "#701503" };
  function sea(j, id, y, col, amp, len, seed, sway, c) { const at = [V.W / 2 + Math.sin(c * sway + seed) * 30, V.gy + y - lift * (1 - j * .12) + Math.sin(c * .7 + seed * 2) * 4], hh = id[0] === "f" ? 300 : 380; if (night < .99) torn(id, V.W + 90, hh, col, amp, len, seed).draw(g, ...at); if (night > .01) torn(id + "n", V.W + 90, hh, DARK[id], amp, len, seed).draw(g, ...at, 0, 1, 1, night); }
  /** i, a: the scene and its seconds; from, gone: the one that is leaving and how far it has gone */
  function paint(i, a, c, from = -1, gone = 1, fa = 9) {
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.drawImage(bg, 0, 0); if (night > .01) { g.fillStyle = `rgba(120,22,8,${.86 * night})`; g.fillRect(0, 0, cv.width, cv.height); } g.setTransform(k, 0, 0, k, 0, 0);
    sea(2, "b1", -150, C.back[0], 24, 210, 1, .21, c); sea(1, "b2", -78, C.back[1], 20, 170, 2.6, .28, c);
    if (from >= 0 && gone < .8) group(from, fa, c, gone / .8); group(i, a, c, 0);
    sea(0, "f1", -38, C.front[0], 15, 150, .6, .36, c); sea(-1, "f2", 24, C.front[1], 14, 130, 3.4, .44, c); sea(-2, "f3", 78, C.front[2], 12, 110, 5, .5, c); if (!V.wide) { g.fillStyle = C.front[2]; g.fillRect(0, V.gy + 340, V.W, V.H); }
    if (from >= 0 && gone < .4) words(from, 9, gone / .4);
    words(i, a, 0);   // one sentence at a time: the old one is gone before this one comes
  }

  /* ---- one push, one sheet ---- */
  const LAST = ACTS;   // the page with the code, which may be longer than the screen
  let sheet = 0, act = -1, a = 0, c = 0, last = 0, ride = null, busy = 0, auto = false, prev = -1, gone = 1, was = 0;
  const top = (i) => i * h, now = () => performance.now();
  function go(i, quick) {
    i = clamp(i, 0, LAST); if (i === sheet && !ride && Math.abs(scrollY - top(i)) < 2) return; const from = scrollY, to = top(i), flat = i < ACTS && sheet < ACTS; sheet = i; busy = now() + (flat ? 560 : 820);
    if (still || quick || flat) { ride = null; scrollTo(0, to); } else ride = { from, to, at: now(), ms: 760 };
  }
  // A flick goes on sending for a second or more, only weaker and weaker. So after a move the rest of that flick is spent,
  // and a new one is a pause, a turn, or a speed that clearly climbs again.
  let sum = 0, speed = 0, low = 0, heard = 0, way = 0, spent = false;
  addEventListener("wheel", (e) => {
    if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return; const d = e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? h : 1), a = Math.abs(d), n = now(), dir = Math.sign(d), gap = n - heard; if (!d) return; stop();
    const v = a / clamp(gap, 8, 60), fresh = gap > 160 || dir !== way || (gap > 60 && (a % 100 === 0 || a % 120 === 0)); heard = n; way = dir;   // the last one: a wheel with notches
    if (sheet === LAST && !ride && n > busy && !(spent && !fresh) && (dir > 0 || scrollY > top(LAST) + 4)) return;   // reading the long sheet: the page scrolls as usual
    e.preventDefault(); if (fresh) { sum = 0; speed = low = v; spent = false; } else speed += (v - speed) * .25;
    if (n < busy) { spent = true; low = speed; return; }
    if (spent) { low = Math.min(low, speed); if (speed < low * 2.4 + 1) return; spent = false; sum = 0; }
    sum += a; if (sum >= 16) { spent = true; low = speed; go(sheet + dir); }
  }, { passive: false });
  addEventListener("keydown", (e) => { if (e.altKey || e.ctrlKey || e.metaKey || e.target.closest("a,button,pre")) return; const s = { ArrowDown: 1, PageDown: 1, " ": e.shiftKey ? -1 : 1, ArrowUp: -1, PageUp: -1, Home: -99, End: 99 }[e.key]; if (!s) return; stop(); if (sheet === LAST && (s > 0 && s < 99 || s === -1 && scrollY > top(LAST) + 4)) return; e.preventDefault(); if (now() > busy || Math.abs(s) > 1) go(sheet + s); });
  addEventListener("touchstart", () => { stop(); ride = null; document.documentElement.classList.add("touch"); }, { passive: true });   // fingers: the browser's own snapping, one sheet a swipe
  document.addEventListener("click", (e) => { const a = e.target.closest("[data-sheet]"); if (a) { e.preventDefault(); stop(); go(+a.dataset.sheet); } });
  for (let i = 0; i <= LAST; i++) { const s = document.createElement("i"); s.className = "snap"; s.style.top = `${i * 100}svh`; $("deck").append(s); }

  /* ---- or let it play ---- */
  function stop() { if (auto) { auto = false; play.classList.remove("on"); play.setAttribute("aria-label", "Play the story"); } }
  play.addEventListener("click", () => { if (auto) return stop(); auto = true; play.classList.add("on"); play.setAttribute("aria-label", "Pause"); if (sheet >= ACTS - 1) go(0); else if (a > S[act].long) go(sheet + 1); });

  function frame(n) {
    requestAnimationFrame(frame); const dt = Math.min(.05, (n - last) / 1000); last = n; if (document.hidden) return;
    if (ride) { const q = clamp((now() - ride.at) / ride.ms), e = q < .5 ? 4 * q ** 3 : 1 - (-2 * q + 2) ** 3 / 2; scrollTo(0, mix(ride.from, ride.to, e)); if (q >= 1) ride = null; }
    else { const s = clamp(Math.round(scrollY / h), 0, LAST); if (s !== sheet && now() > busy) sheet = s; }   // dragged by hand, or a link
    const i = Math.min(sheet, ACTS - 1); if (i !== act) { if (act >= 0) { prev = act; was = a; gone = 0; } act = i; a = 0; document.body.classList.toggle("dark", !!S[i].night); end.classList.toggle("on", i === ACTS - 1); }
    if (scrollY >= top(ACTS) - 1) return;   // the code covers it
    c += dt; a = still ? S[i].long : a + dt; gone = still ? 1 : Math.min(1, gone + dt / .5); const e = still ? 1 : 1 - Math.exp(-dt * 4); night += ((S[i].night || 0) - night) * e; lift += ((S[i].lift || 0) - lift) * e;
    if (auto && a > S[i].long + .6) { if (sheet < ACTS - 1) go(sheet + 1); else stop(); }
    paint(i, a, still ? 1 : c, prev, gone, was);
  }
  function start() {
    history.scrollRestoration = "manual"; size(); sheet = clamp(Math.round(scrollY / h), 0, LAST); if (location.hash === "#code") go(LAST, true);
    for (const b of wanted(() => paint(0, 2, 0))) b.bake(k); requestAnimationFrame((n) => { last = n; frame(n); });
    // cut the rest of the paper between frames, so that nothing stops when it first appears
    const pile = []; S.forEach((s, i) => { for (let q = .3; q < s.long + 2; q += .45) for (const b of wanted(() => paint(i, q, q))) if (!pile.includes(b)) pile.push(b); });
    const cut = () => { const b = pile.shift(); if (b) { b.bake(k); setTimeout(cut, 16); } }; setTimeout(cut, 300);
  }
  addEventListener("resize", () => { const s = sheet; size(); ride = null; scrollTo(0, top(s)); });
  (document.fonts ? Promise.all(["700 76px Instrument", "500 30px Instrument"].map((f) => document.fonts.load(f))) : Promise.resolve()).then(start, start);
  window.meshloopStory = { S, paint(i, q, c) { night = S[i].night || 0; lift = S[i].lift || 0; paint(i, q, c); }, go, get sheet() { return sheet; }, get a() { return a; } };
})();
