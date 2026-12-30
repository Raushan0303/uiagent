/* Cut paper: one colour, black and white. Every piece is cut once, with its grain, its lit edge and its soft shadow, and then
   only moved, so the page runs at the screen's own speed. The robot, the hand and the words are made of these pieces. */
window.paper = (() => {
  const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;
  const seg = (t, a, b) => clamp((t - a) / (b - a)), io = (t) => t * t * (3 - 2 * t), out = (t) => 1 - (1 - t) ** 3, inn = (t) => t * t;
  const spring = (t) => t <= 0 ? 0 : 1 - Math.exp(-6.5 * t) * Math.cos(11 * t);   // overshoots a little, then rests
  const rnd = (i, k = 1) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
  const C = { ink: "#1b1311", white: "#fffaf3", sky: ["#ffb8a0", "#ff8f6e"], back: ["#ff9a7b", "#ff7f5b"], front: ["#fb6540", "#ea4a26", "#cf3513"], hot: "#ea4a26", pale: "#ffc9b6" };

  // the feel of the sheet: small bumps, lit from the top left
  const grain = (() => { const n = 384, r = new Float32Array(n * n).map((_, i) => rnd(i, 3)), at = (a, x, y) => a[((y + n) % n) * n + (x + n) % n], soft = (a) => a.map((_, i) => { const x = i % n, y = i / n | 0; let s = 0; for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) s += at(a, x + k, y + j); return s / 9; });
    const h = soft(r), h2 = soft(soft(h)), c = document.createElement("canvas"); c.width = c.height = n; const g = c.getContext("2d"), d = g.createImageData(n, n);
    for (let i = 0; i < n * n; i++) { const x = i % n, y = i / n | 0, v = (at(h, x + 1, y + 1) - at(h, x - 1, y - 1)) * .5 + (at(h2, x + 2, y + 2) - at(h2, x - 2, y - 2)) * 1.1; d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = v < 0 ? 255 : 30; d.data[i * 4 + 3] = Math.min(46, Math.abs(v) * 125); } g.putImageData(d, 0, 0); return c; })();
  const box = (x, y, w, h, r) => { const p = new Path2D(); p.roundRect(x, y, w, h, r); return p; };
  const ring = (x, y, r, hole) => { const p = new Path2D(); p.arc(x, y, r, 0, TAU); if (hole) { p.moveTo(x + hole, y); p.arc(x, y, hole, 0, TAU, true); } return p; };
  const sv = (d) => new Path2D(d);
  let wish = null;
  /** b: bounds round its own pivot; layers: [shape, colour, how]; lift: how far above the sheet; z: how large it will be shown */
  class Bit {
    constructor(b, layers, lift = 7, z = 1) { Object.assign(this, { b, layers, lift, z, k: 0 }); }
    bake(base) {
      if (this.k === base) return; this.k = base; const k = base * this.z, [x, y, w, h] = this.b, m = this.m = this.lift * 3 + 4, W = Math.ceil((w + 2 * m) * k), H = Math.ceil((h + 2 * m) * k);
      const mk = (s = 1) => { const c = document.createElement("canvas"); c.width = Math.ceil(W * s); c.height = Math.ceil(H * s); return [c, c.getContext("2d")]; };
      const [c, g] = mk(); g.setTransform(k, 0, 0, k, (m - x) * k, (m - y) * k);
      for (const [p, col, how = {}] of this.layers) { if (how.draw) how.draw(g, col); else if (how.line) { g.strokeStyle = col; g.lineWidth = how.line; g.lineCap = how.cap || "round"; g.lineJoin = "round"; g.stroke(p); } else { g.fillStyle = col; g.fill(p, how.even ? "evenodd" : "nonzero"); } }
      g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = "source-atop"; const t = g.createPattern(grain, "repeat"); t.setTransform(new DOMMatrix().scale(Math.max(.6, base * .62))); g.fillStyle = t; g.globalAlpha = this.layers[0][1] === C.ink ? .55 : 1; g.fillRect(0, 0, W, H); g.globalAlpha = 1;
      const [e, f] = mk(); f.drawImage(c, 0, 0); f.globalCompositeOperation = "destination-out"; const o = Math.max(1, 1.2 * base); f.drawImage(c, o, o); f.globalCompositeOperation = "source-in"; f.fillStyle = "rgba(255,255,255,.5)"; f.fillRect(0, 0, W, H); g.drawImage(e, 0, 0); g.globalCompositeOperation = "source-over"; this.c = c;
      if (!this.lift) { this.s = null; return; } const q = .5, [s, r] = mk(q); r.shadowColor = "rgba(92,14,0,.62)"; r.shadowBlur = this.lift * 1.7 * base * q; r.shadowOffsetX = W * 2; r.drawImage(c, -W * 2, 0, W * q, H * q); this.s = s;   // a shadow is soft: half as sharp is enough
      if (this.lift < 3) { const [a, z] = mk(); z.globalAlpha = .8; z.drawImage(s, this.lift * .8 * base, this.lift * 1.25 * base, W, H); z.globalAlpha = 1; z.drawImage(c, 0, 0); this.c = a; this.s = null; }   // small ones carry theirs: half the drawing
    }
    draw(g, x = 0, y = 0, r = 0, sx = 1, sy = sx, a = 1) {
      if (wish && this.k !== g.k) { if (!wish.includes(this)) wish.push(this); return; } if (a <= 0 || !sx || !sy) return; this.bake(g.k); const [bx, by, w, h] = this.b, m = this.m, n = this.lift;
      // the light stays where it is: the shadow falls the same way however the piece is turned
      const M = g.getTransform(), put = (im, dx, dy, al) => { g.save(); g.globalAlpha *= al; g.setTransform(M.a, M.b, M.c, M.d, M.e + dx, M.f + dy); g.translate(x, y); if (r) g.rotate(r); if (sx !== 1 || sy !== 1) g.scale(sx, sy); g.drawImage(im, bx - m, by - m, w + 2 * m, h + 2 * m); g.restore(); };
      if (this.s) put(this.s, n * .8 * g.u, n * 1.25 * g.u, a * .8); put(this.c, 0, 0, a);
    }
  }
  const memo = {}, once = (k, f) => memo[k] ||= f();

  /* ---- words, cut out letter by letter and set tight ---- */
  const pen = document.createElement("canvas").getContext("2d");
  const FONT = (s, w = 700) => `${w} ${s}px Instrument,"Helvetica Neue",Arial,sans-serif`;
  function set(txt, s, w = 700, track = -.042) { pen.font = FONT(s, w); const at = [...txt].map((_, i) => pen.measureText(txt.slice(0, i)).width + i * track * s); return { at, w: pen.measureText(txt).width + txt.length * track * s, draw(g, x = 0, y = 0) { g.font = FONT(s, w); [...txt].forEach((c, i) => g.fillText(c, x + at[i], y)); } }; }
  const word = (txt, s, col = C.ink, lift = s > 100 ? 9 : 5) => once(`w${txt}|${s}|${col}`, () => { const t = set(txt, s), b = new Bit([-s * .06, -s * .86, t.w + s * .16, s * 1.16], [[null, col, { draw: (g, c) => { g.fillStyle = c; t.draw(g); } }]], lift); b.w = t.w; return b; });
  /** ink printed on another piece */
  const print = (txt, s, x, y, how = {}) => [null, how.col || C.ink, { draw: (g, c) => { const t = set(txt, s, how.w || 700, how.track ?? -.035); g.save(); g.translate(x, y); if (how.r) g.rotate(how.r); g.fillStyle = c; t.draw(g, how.left ? 0 : -t.w / 2, 0); g.restore(); } }];

  /** our sign: a loop that comes round again */
  const mark = (m, col) => { const e = 5 * Math.PI / 3, r = m * .56, p = new Path2D(), q = new Path2D(), x = r * Math.cos(e), y = r * Math.sin(e), tx = .866, ty = .5, h = m * .5; p.arc(0, 0, r, .35, e); q.moveTo(x + tx * h, y + ty * h); q.lineTo(x + ty * h * .82, y - tx * h * .82); q.lineTo(x - ty * h * .82, y + tx * h * .82); q.closePath(); return [[p, col, { line: m * .29, cap: "butt" }], [q, col], [q, col, { line: m * .06 }]]; };

  /* ---- the robot: a wind-up toy, seen from the side, walking right ---- */
  const kit = (dark, z) => once(`kit${dark}${z}`, () => { const m = dark ? C.ink : C.white, l = dark ? C.white : C.ink, B = (b, y, n = 5) => new Bit(b, y, n, z);
    const eye = (d) => B([18, -90, 90, 56], d, 1);
    return { leg: B([-16, -14, 66, 116], [[sv("M-13-12h26v76q0 6 6 8 28 8 28 28H-13Z"), l]]),
      upper: B([-15, -14, 30, 76], [[box(-13, -12, 26, 72, 13), m]], 4), fore: B([-22, -12, 48, 92], [[sv("M-11-10h22v48q14 2 13 20-1 20-22 20-20 0-20-20 0-12 7-17Z"), l], [sv("M10 40q12-14 14 0-1 12-12 12"), l]], 5),
      body: B([-72, -138, 144, 160], [[sv("M-66-2Q-72-126 0-132 66-132 66-40 66 18 22 18H-36Q-64 18-66-2Z"), m]], 8), plate: B([-32, -32, 64, 64], [[ring(0, 0, 30), C.hot], ...mark(20, C.white)], 3),
      head: B([-92, -152, 206, 168], [[sv("M-84-20Q-92-140 12-146 106-146 110-62 112 8 62 12H-46Q-82 10-84-20Z"), m]], 9), visor: B([-20, -116, 134, 98], [[sv("M20-112H86Q108-100 109-66 110-34 92-24H20Q-16-26-16-68-14-110 20-112Z"), l]], 2), ear: B([-29, -29, 58, 58], [[ring(0, 0, 27), C.hot], [ring(0, 0, 11), l]], 4), rod: B([-16, -66, 32, 72], [[sv("M0 4L-3-44"), l, { line: 7 }], [ring(-4, -50, 14), dark ? C.white : C.hot]], 4),
      open: eye([[ring(40, -67, 15), m], [ring(86, -67, 12), m]]), shut: eye([[sv("M26-66q14 11 28 0M76-66q10 9 20 0"), m, { line: 6 }]]), dead: eye([[sv("M29-78l22 22m0-22l-22 22M77-77l19 21m0-21l-19 21"), m, { line: 7 }]]), glad: eye([[sv("M26-60q14-16 28 0M76-60q10-14 20 0"), m, { line: 7 }]]),
      key: B([-92, -62, 98, 124], [[box(-34, -7, 40, 14, 4), l], [(() => { const p = ring(-60, -29, 29, 11); p.addPath(ring(-60, 29, 29, 11)); return p; })(), l]], 5) }; });
  /** x, y: where it stands. s: size. arm, arm2: [shoulder, elbow]; key: how far it is wound, null when it has none */
  function robot(g, x, y, s, p = {}) {
    const R = kit(p.dark, Math.min(2.4, Math.ceil(s * 2) / 2)), go = p.go || 0, w = (p.walk || 0) * Math.PI, a = Math.sin(w) * .62 * go, bob = -Math.abs(Math.sin(w)) * 7 * go + (p.breath || 0), sit = p.sit || 0;
    const arm = ([u, f], sx, near) => { g.save(); g.translate(sx, -200); g.rotate(-u); R.fore.draw(g, 0, 50, -f); R.upper.draw(g, 0, 0); if (p.held && near) { g.translate(0, 50); g.rotate(-f); g.translate(0, 58); g.rotate(u + f); p.held(g); } g.restore(); };
    g.save(); g.translate(x, y); if (p.r) { g.translate(0, -(p.pivot ?? 0)); g.rotate(p.r); g.translate(0, p.pivot ?? 0); } g.scale(s * (p.flip ? -1 : 1), s); g.translate(0, bob);
    arm(p.arm2 || [a * .8 + .1, .25], 26); R.leg.draw(g, 14, -98 + sit, a - sit * .02); if (p.key != null) R.key.draw(g, -58, -166, 0, 1, Math.max(.06, Math.abs(Math.cos(p.key))) * (Math.cos(p.key) < 0 ? -1 : 1)); R.leg.draw(g, -18, -98 + sit, -a);
    g.save(); g.translate(0, -112); g.rotate(p.lean || 0); R.body.draw(g, 0, 0); R.plate.draw(g, 30, -54); g.translate(6, -126); g.rotate(p.nod || 0); R.rod.draw(g, -14, -142, p.rod || 0); R.head.draw(g, 0, 0); R.visor.draw(g, 0, 0); R[p.face || "open"].draw(g, p.look || 0, 0); R.ear.draw(g, -46, -66); g.restore();
    arm(p.arm || [-a * .8 + .06, .25], p.arm && p.arm[0] > .9 ? 18 : -12, 1); g.restore();
  }

  /* ---- things ---- */
  const coin = (r, t = "$", dark) => once(`coin${r}${t}${dark}`, () => new Bit([-r, -r, 2 * r, 2 * r], [[ring(0, 0, r), dark ? C.white : C.ink], [ring(0, 0, r * .87), dark ? C.ink : C.white], [ring(0, 0, r * .74), dark ? C.white : C.ink, { line: r * .025 }], print(t, r * 1.12, -r * .02, r * .39, { col: dark ? C.white : C.ink })], Math.min(14, 5 + r * .05)));
  /** a turning coin has an edge */
  function turn(g, r, x, y, a, sides = ["$", "$"], tilt = 0) { const c = Math.cos(a), th = r * .1 * Math.sin(a); once("edge" + r, () => new Bit([-r, -r, 2 * r, 2 * r], [[ring(0, 0, r), C.ink]], 9)).draw(g, x + th, y, tilt, Math.max(.05, Math.abs(c)), 1); coin(r, sides[c < 0 ? 1 : 0], c < 0 && sides[0] !== sides[1]).draw(g, x, y, tilt, Math.max(.02, Math.abs(c)), 1); }
  const STEPS = ["run_started", "model_requested", "model_responded", "tool_finished"];
  const sheet = () => once("sheet", () => new Bit([-230, -300, 460, 600], [[sv("M-230-300H230V286l-24 12-28-9-31 11-27-12-33 11-29-10-31 11-28-12-30 12-29-11-31 10-27-12-32 12-28-10-32 9-20-8Z"), C.white], print("log", 40, -196, -236, { left: 1 }), [sv("M-196-206H196"), C.ink, { line: 5, cap: "butt" }]], 11, 1.2));
  const line = (i) => once("line" + i, () => new Bit([-200, -34, 330, 48], [print(STEPS[i] || "tool_started", 40, -196, 0, { left: 1 })], 0, 1.2));
  const tick = (z = 1) => once("tick" + z, () => new Bit([-24, -24, 48, 48], [[ring(0, 0, 23), C.ink], [sv("M-11 1l8 8 14-16"), C.white, { line: 6.5 }]], 3, z));
  const hole = () => once("hole", () => new Bit([-24, -24, 48, 48], [[ring(0, 0, 21), C.hot, { line: 5 }]], 0, 1.2));
  /** the log: how many lines are written (a part of one is half written), how many are done, how far the last one is stamped */
  function log(g, n, done, stamp = 0) { sheet().draw(g); for (let i = 0; i < 5; i++) { const q = clamp(n - i); if (q < .06) continue; const y = -132 + i * 88; g.save(); if (q < 1) { g.beginPath(); g.rect(-210, y - 44, 420 * q, 70); g.clip(); } line(i).draw(g, 0, y); g.restore(); if (i < done) tick(1.2).draw(g, 172, y - 15, 0, spring((done - i) * 1.2)); else if (q === 1 && !stamp) hole().draw(g, 172, y - 15); }
    if (stamp) once("PAID", () => new Bit([-122, -52, 244, 104], [[box(-116, -46, 232, 92, 12), C.hot, { line: 9 }], print("PAID", 78, 0, 28, { col: C.hot, track: 0 })], 0, 1.2)).draw(g, 138, 204, -.12, .64); }
  const pencil = () => once("pencil", () => new Bit([-26, -470, 52, 474], [[sv("M-22-440H22V-62L0 0-22-62Z"), C.white], [sv("M-22-440H-7V-62h-15M7-440H22V-62H7"), C.hot], [sv("M-9-26L0 0 9-26Z"), C.ink], [box(-22, -468, 44, 40, 8), C.ink]], 8));
  const fingers = (x, y, n, w, h) => Array.from({ length: n }, (_, i) => [[box(x + i * w, y, w + 3, h, w / 2), C.white], [box(x + i * w, y, w + 3, h, w / 2), "#e9d3c6", { line: 3 }]]).flat();
  /** a person's hand coming down from above, holding a stamp; (0,0) is where the rubber meets the paper */
  const stamper = () => once("stamper", () => new Bit([-150, -1900, 330, 1904], [[box(-24, -170, 48, 110, 10), C.ink], [box(-118, -74, 236, 56, 14), C.ink], [box(-108, -20, 216, 20, 5), C.hot], [sv("M-70-330H94V-190q0 44-46 44H-34q-44 0-44-44Z"), C.white], ...fingers(-86, -236, 4, 42, 92), [sv("M94-290q40 16 30 78-6 40-34 34-22-6-10-52Z"), C.white], [sv("M94-290q40 16 30 78-6 40-34 34-22-6-10-52"), "#e9d3c6", { line: 3 }], [box(-86, -392, 196, 84, 12), C.pale], [sv("M-98-1900H124V-376H-98Z"), C.ink]], 14));
  /** the same hand from the right, one finger out; (0,0) is the finger tip */
  const poker = () => once("poker", () => new Bit([-6, -90, 1100, 200], [[box(0, -22, 210, 48, 24), C.white], [sv("M150-60h110q50 0 50 50v44q0 60-60 60H190q-54 0-54-54V-10q0-50 14-50Z"), C.white], ...[0, 1, 2].flatMap((i) => [[box(128 + i * 6, 20 + i * 24, 92, 30, 15), C.white], [box(128 + i * 6, 20 + i * 24, 92, 30, 15), "#e9d3c6", { line: 3 }]]), [sv("M170-46q50-44 92-8 14 20-10 26-44 10-76 8Z"), C.white], [sv("M170-46q50-44 92-8 14 20-10 26-44 10-76 8"), "#e9d3c6", { line: 3 }], [box(296, -78, 70, 176, 12), C.pale], [sv("M352-90H1094V110H352Z"), C.ink]], 13));
  const bug = (i) => once("bug" + i % 2, () => { const a = i % 2 ? C.white : C.ink, b = i % 2 ? C.ink : C.white; return new Bit([-34, -28, 72, 56], [[sv("M-14-16l-9-9M2-18v-9M17-15l9-9M-14 16l-9 9M2 18v9M17 15l9 9"), C.ink, { line: 4.5 }], [(() => { const p = new Path2D(); p.ellipse(0, 0, 26, 20, 0, 0, TAU); return p; })(), a], [ring(26, 0, 11), C.ink], [sv("M-25 0h42"), b, { line: 3 }], [ring(-9, -9, 4), b], [ring(6, 10, 4), b], [ring(-8, 10, 3.5), b], [ring(8, -9, 3.5), b]], 4); });
  /** a torn sheet across the whole width: the tear is white */
  const torn = (id, w, h, col, amp, len, seed) => once(`torn${id}|${Math.round(w)}`, () => { const e = (o, k) => { let d = `M${-w / 2 - 70} ${h}`; for (let x = -w / 2 - 70, i = 0; x <= w / 2 + 70; x += 7, i++) d += `L${x} ${(16 + o + amp + Math.sin(x / len + seed) * amp * .7 + Math.sin(x / len * 2.7 + seed * 3) * amp * .3 + (rnd(i, seed + k) - .5) * 5 + Math.sin(i * .37 + k) * 2.4).toFixed(1)}`; return sv(d + `L${w / 2 + 70} ${h}Z`); }; return new Bit([-w / 2 - 70, 0, w + 140, h], [[e(0, 1), C.white], [e(9, 5), col]], 12); });
  return { TAU, clamp, mix, seg, io, out, inn, spring, rnd, C, grain, box, ring, sv, Bit, once, set, word, print, robot, coin, turn, mark, log, pencil, stamper, poker, bug, tick, torn, FONT,
    wanted(f) { const l = []; wish = l; try { f(); } finally { wish = null; } return l; } };
})();
