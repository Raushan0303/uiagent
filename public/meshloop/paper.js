/* The numbers, as five cut-paper cards. Every piece of paper is drawn once, with its grain, lit edge and soft shadow, and
   then only moved, so the cards run at the screen's own speed. Only the card you look at is drawn. */
(() => {
  const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;
  const seg = (t, a, b) => clamp((t - a) / (b - a)), io = (t) => t * t * (3 - 2 * t), out = (t) => 1 - (1 - t) ** 3, inn = (t) => t * t;
  const spring = (t) => t <= 0 ? 0 : 1 - Math.exp(-6.5 * t) * Math.cos(11 * t);   // overshoots a little, then rests
  const rnd = (i, k = 1) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
  const still = matchMedia("(prefers-reduced-motion:reduce)").matches;
  const C = { cream: "#fff3e2", white: "#fffaf2", ink: "#1d1522", ink2: "#35293f", rose: "#e58f8c", coral: "#ef6a52", gold: "#f6b545", mint: "#6fcf9c", sky: "#8fb9dd", plum: "#5a3a5e", deep: "#2b2036", red: "#d8433b" };

  /* ---- paper ---- */
  let wish = null;   // while this is a list, a piece not cut yet is put on it instead of being drawn
  const grain = (() => { const c = document.createElement("canvas"); c.width = c.height = 220; const g = c.getContext("2d"), d = g.createImageData(220, 220);
    for (let i = 0; i < d.data.length; i += 4) { const v = rnd(i, 3) + rnd(i, 7) - 1; d.data[i] = d.data[i + 1] = d.data[i + 2] = v > 0 ? 255 : 0; d.data[i + 3] = Math.abs(v) * 26; } g.putImageData(d, 0, 0);
    g.globalAlpha = .1; g.lineWidth = .7; for (let i = 0; i < 90; i++) { g.strokeStyle = i % 2 ? "#fff" : "#000"; const x = rnd(i) * 220, y = rnd(i, 2) * 220, a = rnd(i, 4) * TAU; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 8 * Math.cos(a + .6), y + 8 * Math.sin(a + .6), x + 15 * Math.cos(a), y + 15 * Math.sin(a)); g.stroke(); } return c; })();
  const box = (x, y, w, h, r) => { const p = new Path2D(); p.roundRect(x, y, w, h, r); return p; };
  const ring = (x, y, r) => { const p = new Path2D(); p.arc(x, y, r, 0, TAU); return p; };
  const sv = (d) => new Path2D(d);
  /** a piece of paper: its bounds in its own units round its own pivot (0,0), and the coloured shapes on it, from the back */
  class Bit {
    constructor(b, layers, lift = 6) { this.b = b; this.layers = layers; this.lift = lift; this.k = 0; }
    bake(k) {
      if (this.k === k) return; this.k = k; const [x, y, w, h] = this.b, m = this.lift * 2.6 + 3, W = Math.ceil((w + 2 * m) * k), H = Math.ceil((h + 2 * m) * k); this.m = m;
      const mk = () => { const c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d"); g.setTransform(k, 0, 0, k, (m - x) * k, (m - y) * k); return [c, g]; };
      const [c, g] = mk(); for (const [p, col, how] of this.layers) { if (how && how.line) { g.strokeStyle = col; g.lineWidth = how.line; g.lineCap = g.lineJoin = "round"; g.stroke(p); } else if (how && how.text) { g.fillStyle = col; g.font = how.font; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(how.text, how.x || 0, how.y || 0); } else { g.fillStyle = col; g.fill(p); } }
      g.globalCompositeOperation = "source-atop"; const t = g.createPattern(grain, "repeat"); t.setTransform(new DOMMatrix().scale(1 / k * Math.max(1, k * .6))); g.fillStyle = t; g.fillRect(x - m, y - m, w + 2 * m, h + 2 * m);
      // the cut edge catches the light at the top left
      const [e, f] = mk(); f.setTransform(1, 0, 0, 1, 0, 0); f.drawImage(c, 0, 0); f.globalCompositeOperation = "destination-out"; const o = Math.max(1, 1.3 * k); f.drawImage(c, o, o); f.globalCompositeOperation = "source-in"; f.fillStyle = "rgba(255,255,255,.55)"; f.fillRect(0, 0, W, H); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(e, 0, 0);
      const [s, q] = mk(); q.setTransform(1, 0, 0, 1, 0, 0); q.filter = "none"; q.shadowColor = "rgba(34,12,26,.62)"; q.shadowBlur = this.lift * 1.5 * k; q.shadowOffsetX = W * 2; q.drawImage(c, -W * 2, 0);
      if (this.lift < 3) { const [a, z] = mk(); z.setTransform(1, 0, 0, 1, 0, 0); z.globalAlpha = .62; z.drawImage(s, this.lift * .75 * k, this.lift * 1.15 * k); z.globalAlpha = 1; z.drawImage(c, 0, 0); this.c = a; this.s = null; } else { this.c = c; this.s = s; }   // small ones carry their shadow with them: half the drawing
    }
    draw(g, x, y, r = 0, sx = 1, sy = sx, a = 1) {
      if (wish && this.k !== g.k) { if (!wish.some((x) => x[0] === this)) wish.push([this, g.k]); return; }
      this.bake(g.k); const [bx, by, w, h] = this.b, m = this.m, n = this.lift; if (a <= 0) return;
      const put = (im, dx, dy, al) => { g.save(); g.globalAlpha *= al; g.translate(x + dx, y + dy); if (r) g.rotate(r); if (sx !== 1 || sy !== 1) g.scale(sx, sy); g.drawImage(im, bx - m, by - m, w + 2 * m, h + 2 * m); g.restore(); };
      if (this.s) put(this.s, n * .75, n * 1.15, a * .62); put(this.c, 0, 0, a);
    }
  }

  /* ---- our robot ---- */
  const hex = (p, r) => { let d = ""; for (let i = 0; i < 6; i++) d += `${i ? "L" : "M"}${r * Math.cos(i / 6 * TAU + .52)} ${r * Math.sin(i / 6 * TAU + .52)}`; return sv(d + "Z"); };
  function robotBits(body, dark, glow) {
    const head = (eyes) => new Bit([-44, -76, 88, 78], [[box(-6, -78, 12, 14, 4), dark], [box(-40, -68, 80, 68, 27), body], [box(-29, -52, 62, 35, 17), dark], ...eyes], 5);
    return { head: head([[ring(-6, -34, 5.6), glow], [ring(17, -34, 5.6), glow]]), shut: head([[sv("M-12-33q6 5 12 0M11-33q6 5 12 0"), glow, { line: 3 }]]), dead: head([[sv("M-11-39l9 9m0-9l-9 9M12-39l9 9m0-9l-9 9"), glow, { line: 3.2 }]]),
      body: new Bit([-34, -2, 68, 76], [[sv("M-25 0h50q9 0 8 10l-5 48q-1 14-15 14h-26q-14 0-15-14l-5-48q-1-10 8-10z"), body], [hex(0, 13), dark], [hex(0, 7), glow]].map((l, i) => i ? [(() => { const p = new Path2D(); p.addPath(l[0], new DOMMatrix().translate(0, 32)); return p; })(), l[1]] : l), 6),
      arm: new Bit([-9, -8, 18, 66], [[box(-7, -7, 14, 46, 7), dark], [ring(0, 46, 9), body]], 4), leg: new Bit([-12, -8, 32, 62], [[box(-8, -8, 16, 50, 8), dark], [sv("M-10 53v-7q0-10 10-10h4q14 0 14 17z"), body]], 4) };
  }
  const WHITE = robotBits(C.white, C.ink, C.gold), DARK = robotBits(C.ink2, "#120c17", C.coral);
  /** x, y: where the feet stand. p: walk (steps), arm, arm2 (radians), lean, sit (0 to 1), face */
  function robot(g, x, y, s, p = {}) {
    const R = p.dark ? DARK : WHITE, w = p.walk || 0, go = p.go || 0, a = Math.sin(w * Math.PI) * .55 * go, bob = Math.abs(Math.cos(w * Math.PI)) * 5 * go + (p.breath || 0), sit = p.sit || 0;
    g.save(); g.translate(x, y); g.scale(s * (p.flip ? -1 : 1), s); if (p.lean) g.rotate(p.lean); g.translate(0, -124 + sit * 34 + bob);
    R.arm.draw(g, 26, 12, p.arm2 ?? -a * .9 - .12); R.leg.draw(g, 13, 70, -a - sit * 1.25, 1, 1 - .1 * sit); R.leg.draw(g, -13, 70, a - sit * 1.35, 1, 1 - .1 * sit); R.body.draw(g, 0, 0, (p.twist || 0) * .5);
    R[p.face || "head"].draw(g, 2, 4 + sit * 5, (p.nod || 0) + sit * .32); R.arm.draw(g, -25, 12, p.arm ?? a * .9 + .12);
    if (p.hold) { const r = p.arm ?? .12; p.hold(g, -25 - Math.sin(r) * 54, 12 + Math.cos(r) * 54); } g.restore();
  }

  /* ---- shared scenery ---- */
  const memo = {}, once = (k, f) => memo[k] ||= f();
  /** a long hill of paper, wide enough to slide */
  const hill = (id, w, h, col, amp, len, seed) => once(id + "|" + Math.round(w), () => { let d = `M${-w / 2 - 80} ${h}`; for (let x = -w / 2 - 80; x <= w / 2 + 80; x += 12) d += `L${x} ${amp + Math.sin(x / len + seed) * amp * .62 + Math.sin(x / len * 2.3 + seed * 2) * amp * .3}`; return new Bit([-w / 2 - 80, 0, w + 160, h], [[sv(d + `L${w / 2 + 80} ${h}Z`), col]], 9); });
  const coin = (r) => once("coin" + r, () => new Bit([-r, -r, 2 * r, 2 * r], [[ring(0, 0, r), "#c97b1e"], [ring(-r * .05, -r * .06, r * .9), C.gold], [ring(0, 0, r * .66), "#c97b1e", { line: r * .07 }], [null, "#7a430c", { text: "$", font: `600 ${r * 1.05}px Plex,sans-serif`, y: r * .06 }]], 5));
  const tag = (txt, bg, fg, w) => once("tag" + txt + bg, () => new Bit([-w / 2, -21, w, 42], [[box(-w / 2, -21, w, 42, 9), bg], [null, fg, { text: txt, font: "600 24px Plex,sans-serif", y: 2 }]], 5));

  /* ---- the five scenes: g is in units where the picture is about 1000 wide and stands on y = 0; W is how wide it really is ---- */
  const ORDER = (() => { const a = Array.from({ length: 1000 }, (_, i) => i).sort((x, y) => rnd(x, 9) - rnd(y, 9)), o = []; a.forEach((k, i) => o[k] = i / 1000); return o; })();   // who gets in: exactly 100 of the 1,000
  const S = {
    // the machine dies in the middle of the payment; another reads the steps, asks, and it is paid once
    once(g, t, W) {
      const u = t % 13, X = (i) => -350 + i * 118, top = -150;
      hill("a1", W, 420, "#d9787a", 26, 170, 1).draw(g, Math.sin(t * .23) * 26, -330); hill("a2", W, 330, "#b65568", 22, 140, 2.4).draw(g, Math.sin(t * .31 + 1) * 30, -218);
      const fall = seg(u, 3.5, 4.5), n1 = Math.min(5, Math.floor(clamp((u - .2) / .62, 0, 5) + .02));
      for (let i = 0; i < 7; i++) {
        const lit = i < n1 && i < 4 || i === 4 && u > 10.1 || i > 4 && u > 10.7 + (i - 5) * .75, half = i === 4 && u > 2.7 && u < 10.1, d = lit ? spring(u - (i === 4 ? 10.1 : i > 4 ? 10.7 + (i - 5) * .75 : .2 + i * .62)) : 0;
        const y = top + Math.sin(t * 1.1 + i) * 3; once("post", () => new Bit([-9, 0, 18, 230], [[box(-9, 0, 18, 230, 4), "#7c3350"]], 4)).draw(g, X(i), y + 10);
        once("slab" + (half ? "h" : lit ? "l" : "d"), () => new Bit([-53, -11, 106, 26], [[box(-53, -11, 106, 26, 7), half ? "#f3a19a" : lit ? C.cream : "#8d4660"], [box(-40, -2, half ? 34 : 56, 6, 3), half ? C.red : lit ? "#c98f7c" : "#a75f75"]], 7)).draw(g, X(i), y);
        if (lit) once("tick", () => new Bit([-15, -15, 30, 30], [[ring(0, 0, 15), "#2fae74"], [sv("M-7 0l5 6 9-11"), "#fff", { line: 4 }]], 4)).draw(g, X(i) + 33, y - 2, 0, d);
      }
      // the first one
      const w1 = clamp((u - .1) / .62, 0, 4), sink = inn(seg(u, 3.9, 4.9));
      if (u < 5.2) robot(g, mix(-468, X(4), w1 / 4) - fall * 20, top - 10 + sink * 420, .92, { walk: w1 * 1.5, go: w1 < 4 && w1 > 0 ? 1 : 0, lean: -out(fall) * 1.25 - inn(seg(u, 3.05, 3.5)) * .12, face: u > 3.1 ? "dead" : "head", arm: u > 2.55 ? -2.2 * spring(u - 2.55) + sink * 1.4 : undefined, hold: u > 2.4 && u < 3.3 ? (h, x, y) => coin(24).draw(h, x, y + 6) : null });
      if (u > 3.1 && u < 4.1) { const z = spring(u - 3.1), k = 1 - seg(u, 3.75, 4.1); once("bang", () => { let d = ""; for (let i = 0; i < 20; i++) { const r = i % 2 ? 33 : 66 + rnd(i) * 18; d += `${i ? "L" : "M"}${r * Math.cos(i / 20 * TAU)} ${r * Math.sin(i / 20 * TAU)}`; } return new Bit([-86, -86, 172, 172], [[sv(d + "Z"), C.gold], [ring(0, 0, 24), C.white]], 6); }).draw(g, X(4) + 6, top - 128, t * .8, z * k); }
      // the next one walks the same steps without doing them again
      if (u > 5) { const w = clamp((u - 5.2) / .36, 0, 3.55), w2 = u > 10.5 ? clamp((u - 10.6) / .6, 0, 2.6) : 0, x = mix(-468, X(4) - 62, w / 3.55) + w2 / 2.6 * (X(6) - X(4) + 62), wait = u > 6.6 && u < 9.9;
        robot(g, x, top - 10, .92, { walk: (w * 1.3 + w2) * 1.4, go: w > 0 && w < 3.55 || w2 > 0 && w2 < 2.6 ? 1 : 0, breath: Math.sin(t * 2.4) * 1.4, arm: wait ? 2.5 * spring(u - 6.7) - 2.5 * io(seg(u, 9.4, 9.9)) : undefined, nod: wait ? -.14 : 0, face: u > 12.4 && u < 12.55 ? "shut" : "head" });
        if (u > 6.8 && u < 9.9) once("ask", () => new Bit([-34, -74, 68, 84], [[sv("M-24-74h48q10 0 10 10v42q0 10-10 10h-14l-10 20-10-20h-14q-10 0-10-10v-42q0-10 10-10z"), C.white], [null, C.ink, { text: "?", font: "600 50px Plex,sans-serif", y: -40 }]], 6)).draw(g, x + 12, top - 176, Math.sin(t * 3) * .05, spring(u - 6.8) * (1 - inn(seg(u, 9.6, 9.9)))); }
      // the person
      const hin = out(seg(u, 7.7, 8.6)) - inn(seg(u, 10.3, 11.2)); if (hin > 0) { const hx = mix(W / 2 + 330, X(4) + 128, hin), hy = top - 190 + Math.sin(t * 1.7) * 4 + io(seg(u, 9.4, 9.9)) * 70 * (1 - seg(u, 10.2, 10.9));
        once("sleeve", () => new Bit([60, -40, 620, 104], [[sv("M96-26L680-40V64L92 46Z"), "#3d6f8f"], [sv("M66-28h38v76H62z"), C.white]], 8)).draw(g, hx, hy, -.06);
        tag("paid", C.mint, "#0e3a25", 128).draw(g, hx - 74, hy - 16, -.1 + Math.sin(t * 2) * .02, 1.15);
        once("hand", () => new Bit([-40, -40, 122, 84], [[sv("M76-26C50-34 30-34 14-30L-22-34q-16-1-16 9t14 11l26 3-6 6q-18 6-18 14 0 9 13 8 0 10 13 11 24 9 72 10z"), "#a8663f"], [sv("M-6 3q14-4 26-2M-4 18q12-2 24 1"), "#7f4727", { line: 3 }]], 5)).draw(g, hx, hy, -.06); }
      hill("a3", W, 220, "#7e3450", 18, 120, .4).draw(g, Math.sin(t * .42 + 2) * 34, -96); hill("a4", W, 160, "#5b233f", 14, 100, 4).draw(g, Math.sin(t * .5) * 28, -44);
    },
    // a tape of log lines runs under the machine; the scissors cut at every one; it gets up every time
    cuts(g, t, W) {
      const beat = 1.7, n = Math.floor(t / beat), u = t % beat, run = (n + io(seg(u, .95, 1.7))) * 150, cut = seg(u, .1, .3), open = u < .1 ? 1 : u < .3 ? 1 - inn(cut) : Math.min(1, seg(u, .5, .9));
      hill("b1", W, 420, "#2f7f7a", 26, 190, 2).draw(g, Math.sin(t * .2) * 24, -330); hill("b2", W, 300, "#256864", 20, 150, 5).draw(g, Math.sin(t * .27 + 2) * 26, -200);
      const cell = once("cell", () => new Bit([-74, -24, 148, 48], [[box(-74, -24, 148, 48, 3), C.cream], [box(-58, -9, 70, 7, 3), "#c5a58f"], [box(-58, 5, 44, 7, 3), "#dcc2ae"], [ring(-67, -18, 2.6), "#b99"], [ring(-67, 18, 2.6), "#b99"]], 5)), at = 150 / 2;
      for (let i = -Math.ceil(W / 300) - 1; i <= Math.ceil(W / 300) + 1; i++) { const x = i * 150 - (run % 150) + 0, right = x > 20, gap = u > .22 && u < 1 ? spring((u - .22) * 1.4) * 15 * (1 - io(seg(u, .7, 1))) : 0; cell.draw(g, x + (right ? gap : -gap), -118 + (Math.abs(x) < 150 ? gap * .5 : 0), (Math.abs(x) < 100 ? gap * .003 * (right ? 1 : -1) : 0)); const k = i + n; if (x < 20) once("tick", () => new Bit([-15, -15, 30, 30], [[ring(0, 0, 15), "#2fae74"], [sv("M-7 0l5 6 9-11"), "#fff", { line: 4 }]], 4)).draw(g, x + 46 - gap, -118, 0, 1); }
      const dn = u > .24 ? inn(seg(u, .24, .5)) - spring((u - .72) * 1.25) * (u > .72 ? 1 : 0) : 0, lie = clamp(dn, -.06, 1);
      robot(g, -150 + lie * 14, -144, 1.12, { lean: -lie * 1.42, walk: run / 60, go: u > .95 ? 1 : 0, face: lie > .3 ? "dead" : "head", breath: Math.sin(t * 3) * 1.2, arm: lie > .1 ? -1.3 * lie : undefined });
      const blade = once("blade", () => new Bit([-22, -206, 44, 330], [[sv("M-9 0L-6-196q3-12 11 0L13 0q-2 22-10 32l-4 14h-12q-6-22 4-46z"), "#e8eef0"], [sv("M-4 44a30 36 0 1 0 2 0z"), C.coral], [(() => { const p = new Path2D(); p.ellipse(-2, 80, 16, 21, 0, 0, TAU); return p; })(), "#256864"]], 6));
      const sy = -340 + Math.sin(t * 2.2) * 5 + (cut > 0 && u < .6 ? 24 * (1 - seg(u, .35, .6)) : 0), sp = .1 + open * .34; g.save(); g.translate(76, sy + 4); g.scale(1, -1); blade.draw(g, 0, 0, sp); g.scale(-1, 1); blade.draw(g, 0, 0, sp); g.restore(); once("pin", () => new Bit([-9, -9, 18, 18], [[ring(0, 0, 9), C.gold]], 3)).draw(g, 76, sy + 4);
      for (let i = 0; i < 7; i++) { const a = (t / beat - i * .5) % 3.5; if (a < 0 || t < i * .5 * beat) continue; once("slip" + (i % 3), () => new Bit([-20, -7, 40, 14], [[box(-20, -7, 40, 14, 2), [C.cream, C.gold, C.coral][i % 3]]], 3)).draw(g, 78 + Math.sin(i * 2.4) * 40 + (rnd(i) - .4) * 210 * a, -150 - 210 * a + 120 * a * a, a * 3 + i, 1, Math.cos(a * 7 + i), 1 - seg(a, 2.3, 3)); }
      hill("b3", W, 150, "#174a4a", 14, 110, 1).draw(g, Math.sin(t * .4) * 26, -58);
    },
    // planted bugs fly in; the net takes every one
    bugs(g, t, W) {
      hill("c1", W, 420, "#e7a33b", 26, 180, 3).draw(g, Math.sin(t * .22) * 24, -300); hill("c2", W, 300, "#cf7f2c", 20, 140, 1).draw(g, Math.sin(t * .3 + 1) * 26, -170);
      const bug = (i) => once("bug" + i % 3, () => { const c = [C.red, "#3b6ea5", "#7b4b94"][i % 3]; return new Bit([-27, -23, 58, 46], [[sv("M-12-14l-7-7M2-16l0-7M14-13l7-7M-12 14l-7 7M2 16l0 7M14 13l7 7"), C.ink, { line: 3.4 }], [(() => { const p = new Path2D(); p.ellipse(0, 0, 21, 16, 0, 0, TAU); return p; })(), c], [ring(21, 0, 9), C.ink], [sv("M-20 0h36"), C.ink, { line: 2.6 }], [ring(-7, -7, 3.4), C.ink], [ring(5, 8, 3.4), C.ink], [ring(-6, 8, 2.8), C.ink], [ring(6, -8, 2.8), C.ink]], 4); });
      const jar = once("jar", () => new Bit([-92, -214, 184, 218], [[sv("M-60-196h120v18q32 12 32 42v112q0 26-26 26H-66q-26 0-26-26v-112q0-30 32-42z"), "rgba(255,250,240,.42)"], [box(-68, -214, 136, 24, 8), "#8a4b1f"], [sv("M-76-118v84"), "rgba(255,255,255,.85)", { line: 8 }]], 6));
      const full = Math.min(34, Math.floor(t / .42)); for (let i = 0; i < full; i++) { const row = Math.floor(i / 5), k = i % 5, wob = Math.sin(t * (2 + rnd(i)) + i) * .12; bug(i).draw(g, 285 - 58 + k * 29 + (row % 2) * 9, -108 - row * 20 + rnd(i, 5) * 6, rnd(i, 2) * TAU + wob, .7); } jar.draw(g, 285, -84);
      const beat = .84, sw = Math.sin(t / beat * Math.PI), nx = -84, ny = -330;
      for (let i = 0; i < 9; i++) { const a = ((t + i * .42) % 3.78) / 3.78, hit = .74, j = Math.floor((t + i * .42) / 3.78) * 9 + i; if (t + i * .42 < 3.78 && a > .74) continue;
        const sx = -W / 2 - 60, sy = -470 + rnd(j) * 330; let x, y, r, z = 1; if (a < hit) { const q = a / hit; x = mix(sx, nx, io(q)); y = mix(sy, ny, io(q)) + Math.sin(q * 15 + j) * 32 * (1 - q); r = Math.sin(q * 15 + j) * .4; } else { const q = (a - hit) / (1 - hit); x = mix(nx, 285, q); y = mix(ny, -300, q) - Math.sin(q * Math.PI) * 120 + inn(q) * 60; r = q * 7; z = mix(1, .75, q); } bug(j).draw(g, x, y, r, z); }
      const net = once("net", () => new Bit([-60, -66, 124, 330], [[box(-5, 44, 10, 218, 5), "#8a4b1f"], [ring(0, 0, 52), "rgba(255,250,240,.5)"], [sv("M-40-28L30 42M-22-44L44 22M-48-6L6 50M40-28L-30 42M22-44L-44 22M48-6L-6 50"), "rgba(120,70,30,.55)", { line: 2 }], [ring(0, 0, 52), C.ink, { line: 9 }]], 6));
      robot(g, -158, -66, 1.16, { arm2: -2.5 + sw * .16, arm: .5 - sw * .2, breath: Math.sin(t * 3) * 1.5, nod: sw * .06, lean: sw * .025 }); net.draw(g, nx - 6 + sw * 10, ny + sw * 8, -.16 + sw * .14);
      hill("c3", W, 160, "#9b521d", 14, 110, 2).draw(g, Math.sin(t * .4) * 26, -62);
    },
    // a thousand ask at once; the coin has enough for a hundred
    dollar(g, t, W) {
      const u = t % 9, spent = io(seg(u, 1, 3.6)); once("moon", () => new Bit([-150, -150, 300, 300], [[ring(0, 0, 150), "#4d4377"]], 8)).draw(g, 0, -420 + Math.sin(t * .6) * 4);
      const cx = 0, cy = -420 + Math.sin(t * .6) * 6, r = 96; once("thread", () => new Bit([-1.5, -400, 3, 400], [[box(-1.5, -400, 3, 400, 1), "#a99ad0"]], 2)).draw(g, 0, cy - 90); once("empty", () => new Bit([-r, -r, 2 * r, 2 * r], [[ring(0, 0, r), "#3a3160"], [ring(0, 0, r * .8), "#6a5c98", { line: 4 }]], 7)).draw(g, cx, cy);
      const left = 1 - spent + io(seg(u, 8.4, 8.95)); if (left > .004) { g.save(); g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, r * 1.4, -Math.PI / 2, -Math.PI / 2 + TAU * Math.min(1, left)); g.closePath(); g.clip(); coin(r).draw(g, cx, cy); g.restore(); }
      const mini = (id, c, d, e) => once("mini" + id, () => new Bit([-14, -34, 28, 38], [[box(-10, -14, 20, 20, 6), c], [box(-13, -34, 26, 22, 9), c], [box(-9, -29, 19, 11, 5.5), d], [ring(-3, -23.5, 1.9), e], [ring(5, -23.5, 1.9), e]], 2.4)), dim = mini("d", "#7d74a8", "#262042", "#a99ad0"), lit = mini("l", C.gold, "#4a2507", C.white), hop = mini("w", C.cream, "#262042", C.gold);
      const rows = 20, cols = 50, span = Math.min(W / 1.2, 1560); for (let j = 0; j < rows; j++) { const f = j / (rows - 1), y = -300 + 288 * f ** 1.25, s = mix(.62, 1.5, f), w = span * mix(.72, 1.16, f); for (let i = 0; i < cols; i++) { const k = j * cols + i, x = ((i + .5 + (j % 2) * .5) / cols - .5) * w; if (Math.abs(x) > W / 2 + 30) continue;
        const o = ORDER[k], inside = o < .1, at = 1 + o * 26, on = inside && u > at && u < 8.4, no = !inside && u > 3.7 + o * .7 && u < 8.4, a = inside ? u - at : 0, up = u < 3.7 ? Math.max(0, Math.sin(t * 5 + o * 40)) * 5 : 0, j1 = on ? Math.sin(clamp(a / .5) * Math.PI) * 26 : 0; (on ? lit : no ? dim : hop).draw(g, x, y - (up + j1) * s + (no ? 5 * s : 0), 0, s * (on ? 1.08 : 1)); } }
    },
    // the loud neighbour floods the gate; a fair gate gives the quiet one a lane
    fair(g, t, W) {
      const u = t % 10, wall = spring((u - 4.2) * .9) * (u > 4.2 ? 1 : 0) * (1 - io(seg(u, 9.4, 9.9))), gx = 120;
      hill("e1", W, 420, "#6f9fca", 26, 180, 2.6).draw(g, Math.sin(t * .2) * 24, -330); hill("e2", W, 320, "#4d7fae", 20, 150, 4).draw(g, Math.sin(t * .28 + 1) * 26, -215);
      const ball = (c, k) => once("note" + k, () => new Bit([-19, -14, 38, 28], [[box(-19, -14, 38, 28, 4), c], [sv("M-17-11L0 3 17-11"), "rgba(40,20,30,.55)", { line: 2.6 }]], 3.5)), loud = ball(C.coral, "r"), kind = ball(C.white, "w");
      const house = once("gate", () => new Bit([-64, -272, 214, 290], [[sv("M-52-232L43-272 138-232V18H-52Z"), "#22405e"], [box(-26, -196, 136, 72, 10), "#0f2235"], [box(-26, -92, 136, 76, 10), "#0f2235"], [sv("M-62-226L43-272 148-226"), C.gold, { line: 9 }]], 9)); house.draw(g, gx + 40, -92);
      // upper lane: the loud one. lower lane: the quiet one, blocked until the wall stands
      for (let i = 0; i < 22; i++) { const a = (t * .62 + i / 22) % 1, j = Math.floor(t * .62 + i / 22) * 22 + i, low = rnd(j, 3) > .5 && wall < .5, x = mix(-262, gx + 34, a), y = mix(-300, low ? -146 : -250, io(a)) - Math.sin(a * Math.PI) * (50 + rnd(j) * 60); if (a < .97) loud.draw(g, x, y, (rnd(j, 5) - .5) * 1.4 + a * 2, .95); }
      const open = wall > .5; for (let i = 0; i < 5; i++) { const a = (t * .4 + i / 5) % 1; if (open) { const x = mix(-300, gx + 60, a); if (a < .95) kind.draw(g, x, -152 - Math.sin(a * Math.PI) * 14, Math.sin(a * 9) * .06); } else { const h = .7, x = a < h ? mix(-300, gx - 44, a / h) : mix(gx - 44, gx - 170, out((a - h) / (1 - h))), y = a < h ? -150 : -150 + inn((a - h) / (1 - h)) * 120 - Math.sin((a - h) / (1 - h) * Math.PI) * 40; kind.draw(g, x, y, a < h ? 0 : -(a - h) * 9); } }
      if (wall > .01) once("wall", () => new Bit([-196, -9, 392, 18], [[box(-196, -9, 392, 18, 8), C.mint], [box(-186, -2, 372, 4, 2), "#3f9c6d"]], 6)).draw(g, gx - 186, -204, 0, Math.max(0, wall), 1);
      once("shelf", () => new Bit([-120, -10, 240, 26], [[box(-120, -10, 240, 26, 8), "#2c5478"]], 7)).draw(g, -350, -222); robot(g, -352, -230, 1.02, { dark: true, arm2: -1.75 + Math.sin(t * 16) * .05, arm: .3 + Math.sin(t * 8) * .3, lean: Math.sin(t * 8) * .03, breath: Math.sin(t * 16) * 1.6 });
      once("horn", () => new Bit([-14, -48, 96, 96], [[sv("M-12-12L60-46v92L-12 12Z"), C.gold], [box(58, -48, 20, 96, 10), C.coral], [box(-14, -14, 14, 28, 4), C.ink]], 6)).draw(g, -300, -318 + Math.sin(t * 16) * 1.5, -.06 + Math.sin(t * 16) * .02);
      robot(g, -352, -58, .8, { arm2: -1.5, breath: Math.sin(t * 2) * 1.4, nod: open ? -.05 : .16, face: open ? "head" : u % 2.2 > 2 ? "shut" : "head", sit: open ? 0 : .12 });
      hill("e3", W, 170, "#22405e", 14, 120, 1).draw(g, Math.sin(t * .4) * 26, -70);
    },
  };

  /* ---- cards on the page ---- */
  const cards = [...document.querySelectorAll(".card")].map((el) => { const cv = el.querySelector("canvas"), g = cv.getContext("2d"), num = el.querySelector("[data-to]"); return { el, cv, g, id: el.dataset.scene, sky: el.dataset.sky.split(","), t: 0, on: false, num, to: num && +num.dataset.to }; });
  function size() { for (const c of cards) { const r = c.el.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1, Math.sqrt(3.4e6 / (r.width * r.height))); c.w = r.width; c.h = r.height; const W = Math.round(r.width * d), H = Math.round(r.height * d); if (c.cv.width !== W || c.cv.height !== H) { c.cv.width = W; c.cv.height = H; }
      const wide = r.width / r.height > 1.1; c.k = d * (wide ? Math.min(r.width / 1130, r.height / 625) : Math.min(r.width / (c.id === "once" ? 850 : 745), r.height * .66 / 600)); c.x = W * (wide ? .56 : .5) + c.k * ({ fair: wide ? 80 : 128, bugs: wide ? 0 : -88 }[c.id] || 0); c.d = d; c.g.k = Math.ceil(c.k * 8) / 8; c.bg = null; c.drawn = false; } }
  function paint(c) {
    const { g, cv } = c, W = cv.width, H = cv.height; if (!c.bg) { const b = c.bg = document.createElement("canvas"); b.width = W; b.height = H; const q = b.getContext("2d"), s = q.createLinearGradient(0, 0, 0, H); s.addColorStop(0, c.sky[0]); s.addColorStop(1, c.sky[1]); q.fillStyle = s; q.fillRect(0, 0, W, H); const p = q.createPattern(grain, "repeat"); p.setTransform(new DOMMatrix().scale(Math.max(1, c.d))); q.fillStyle = p; q.fillRect(0, 0, W, H); }
    g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(c.bg, 0, 0); g.setTransform(c.k, 0, 0, c.k, c.x, H); S[c.id](g, c.t, 2 * Math.max(c.x, W - c.x) / c.k); c.drawn = true;
  }
  const fmt = (n) => Math.round(n).toLocaleString("en-US");
  let last = 0; function tick(t) {
    requestAnimationFrame(tick); const dt = Math.min(.05, (t - last) / 1000); last = t; if (document.hidden) return; const vh = innerHeight; let i = 0;
    const R = cards.map((c) => c.el.getBoundingClientRect()); if (R[0].top > vh * 1.5 || R[R.length - 1].bottom < -100) return;
    for (const c of cards) { const r = R[i], nx = R[i + 1]; i++; if (r.bottom < 0 || r.top > vh * 1.2 || (nx && nx.top <= r.top + 24)) continue;
      const seen = (Math.min(vh, r.bottom) - Math.max(0, r.top)) / Math.min(vh, r.height); if (seen > .4) c.on = true;
      if (c.on && !still) c.t += dt; if (still) c.t = +c.el.dataset.still; if (!c.drawn || (c.on && !still)) paint(c);
      if (c.num) { const v = still ? c.to : c.to * out(clamp(c.t / 2.6)), s = fmt(v); if (c.txt !== s) c.num.textContent = c.txt = s; }
      if (c.id === "fair") { const f = still || (c.t % 10 > 4.6 && c.t % 10 < 9.5); if (c.f !== f) { c.f = f; c.el.classList.toggle("fixed", f); } } }
  }
  const go = () => { size(); requestAnimationFrame((t) => { last = t; tick(t); }); }; addEventListener("resize", size); (document.fonts ? Promise.all([document.fonts.load("600 24px Plex")]) : Promise.resolve()).then(go, go);
  // cut the paper before the reader arrives, one piece at a time and never while the page is being scrolled, unless the cards are near
  const early = { once: [.5, 2.8, 3.4, 7, 9.7, 11, 12.9], cuts: [.2, .6, 3], bugs: [1, 6, 14], dollar: [0, 2.5, 5], fair: [1, 7] }; let pile = [], moved = 0; addEventListener("scroll", () => moved = performance.now(), { passive: true });
  const looks = cards.flatMap((c) => early[c.id].map((t) => [c, t]));
  const cut = () => {
    const near = cards[0].el.getBoundingClientRect().top < innerHeight * 3; if (!near && performance.now() - moved < 400) return setTimeout(cut, 200);
    if (pile.length) { const [b, k] = pile.shift(); b.bake(k); } else if (looks.length) { const [c, t] = looks.shift(); if (!c.on) { const k = c.t; c.t = t; wish = pile; paint(c); wish = null; c.t = k; c.drawn = false; } } else return;
    setTimeout(cut, near ? 16 : 45);
  }; setTimeout(cut, 3500);
  window.meshloopCards = { cards, paint, size };
})();
