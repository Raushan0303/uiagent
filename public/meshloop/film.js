/* meshloop's film, in cut paper. It is drawn live, so it is sharp on any screen and as smooth as the screen is; the voice is the
   clock, and every picture waits for its word (window.meshloopTimes). The front of the page is its first scene, without a voice. */
(() => {
  const { TAU, clamp, mix, seg, io, out, inn, spring, rnd, C, grain, box, ring, sv, Bit, once, word, print, robot, coin, turn, mark, log, stamper, pencil, poker, bug, tick, torn, wanted } = window.paper;
  const $ = (i) => document.getElementById(i), stage = $("stage"), cv = $("c"), g = cv.getContext("2d"), voice = $("voice"), TIMES = window.meshloopTimes, body = document.body;
  const still = matchMedia("(prefers-reduced-motion:reduce)").matches;
  let over = 0, hover = false;   // the hand on the wheel

  /* ---- "a1.crashes+.2": when a word is said, in seconds ---- */
  const bare = (t) => t.toLowerCase().replace(/[^a-z0-9]/g, "");
  function when(x, near) {
    if (typeof x === "number") return x; const m = /^(?:([a-z]\d)(?:\.|(?=[+-])|$))?([A-Za-z]+)?([+-][\d.]+)?$/.exec(x), l = TIMES.lines[m[1] || near], o = +(m[3] || 0); if (!m[2]) return l.start + o; if (m[2] === "end") return l.end + o;
    const c = bare(m[2]), cap = /^[A-Z]/.test(m[2]), hit = (cap && l.words.find((w) => w[0].replace(/[^A-Za-z]/g, "") === m[2])) || l.words.find((w) => bare(w[0]) === c) || l.words.find((w) => bare(w[0]).startsWith(c)); if (!hit) throw Error(`"${m[2]}" is not said in ${m[1] || near}`); return hit[1] + o;
  }

  /* ---- the scenes. (0,0) is where things stand, in the middle of the picture; a: seconds since you came; c: a clock that never stops ---- */
  const wind = (c) => c * 3.2, breath = (c) => Math.sin(c * 2.4) * 1.6, blink = (c, f = "open") => c % 3.9 < .12 ? "shut" : f;
  const dots = (g, f, n, to) => { const d = once("dot", () => new Bit([-6, -6, 12, 12], [[ring(0, 0, 5.5), C.ink]], 2)); for (let i = 0; i < n * to; i++) { const [x, y] = f(i / n); d.draw(g, x, y); } };
  const bill = () => once("bill", () => new Bit([-190, -230, 380, 540], [[sv("M-190-230H190V292l-27 14-27-14-27 14-27-14-28 14-27-14-27 14-27-14-27 14-27-14-28 14-27-14-27 14-27-14Z"), C.white], print("bill", 62, -152, -146, { left: 1 }), [sv("M-150-108H150"), C.ink, { line: 7, cap: "butt" }], [sv("M-146-48H60M-146 0H104M-146 48H20"), "#d9c3b6", { line: 15 }], print("49 USD", 92, -152, 212, { left: 1 }), [sv("M-150 106H150"), C.ink, { line: 7, cap: "butt" }]], 12, 1.2));
  const paid = () => once("paid2", () => new Bit([-122, -52, 244, 104], [[box(-116, -46, 232, 92, 12), C.hot, { line: 9 }], print("PAID", 78, 0, 28, { col: C.hot, track: 0 })], 0, 1.4));
  /** the sign of meshloop as a wheel: it turns, and pressing it plays the film. A robot walks on it, dies, and the next one goes on. */
  const R = 186;
  function wheel(g, c, on) {
    const T = 8, n = Math.floor(c / T), t = c - n * T, die = 5.6, fell = Math.max(0, t - die), come = seg(t, .15, .95), roll = (n * (die + .5 - .9) + clamp(t - .9, 0, die - .9) + .5 * (1 - (1 - seg(t, die, die + .5)) ** 2) * .5) * .62, y = -132, z = 1 + .035 * on;
    const who = (k) => ({ dark: k % 2 }), s = .74, top = y - R * z + 3;
    if (fell > 0 && fell < 2.2) { const x = 60 * fell + 150 * fell * fell; robot(g, x, top - 150 * fell + 620 * fell * fell, s, { ...who(n), flip: 1, r: fell * 2.5, pivot: 150, face: "dead", key: null, arm: [1.5, .5], arm2: [.9, .3] }); }
    once("wheel", () => new Bit([-R, -R, 2 * R, 2 * R], [[ring(0, 0, R), C.ink], [ring(0, 0, R * .9), C.white]], 12, 1.1)).draw(g, 0, y, 0, z);
    once("sign", () => new Bit([-150, -150, 300, 300], mark(146, C.hot), 4, 1.1)).draw(g, 0, y, roll, z);
    once("tri", () => new Bit([-44, -50, 100, 100], [[sv("M-26-40Q-26-48-18-44L40-6Q47 0 40 6L-18 44Q-26 48-26 40Z"), C.ink]], 4, 1.2)).draw(g, 0, y, 0, z * (1 + .05 * Math.sin(c * 3)));
    if (fell > 0) return; const air = 1 - come, going = t > .9;
    robot(g, air * 330, top - Math.sin(come * Math.PI) * 190 + air * air * 330, s, { ...who(n), flip: 1, key: wind(c), walk: roll * R / 92 * 1.75 * .62 / s, go: going ? 1 : 0, breath: breath(c), face: blink(c), r: going ? 0 : air * .4, nod: .06, arm: going ? undefined : [1.2, .4] });
  }
  /** one face of a model: a box with two eyes */
  const model = (i, dead) => once("model" + i + dead, () => new Bit([-120, -70, 240, 140], [[box(-116, -66, 232, 132, 22), dead ? "#c9b3a8" : C.ink], [box(-98, -50, 92, 100, 16), dead ? "#a8928a" : C.white], ...(dead ? [[sv("M-82-16l22 22m0-22l-22 22M-42-16l22 22m0-22l-22 22"), "#6d5148", { line: 6 }]] : [[ring(-68, -2, 11), C.ink], [ring(-34, -2, 11), C.ink]]), print("model", 28, 4, -6, { left: 1, col: dead ? "#6d5148" : C.white }), print("ABC"[i], 44, 4, 36, { left: 1, col: dead ? "#6d5148" : C.white })], 8, 1.2));
  /** a thousand of them at the gate: a share gets in, one after another, until the rest are sent away */
  function crowd(g, c, V, u, rest, share) {
    const r = 118, x = V.wide ? 170 : 0, y = V.wide ? -560 : -860; once("spent", () => new Bit([-r, -r, 2 * r, 2 * r], [[ring(0, 0, r), C.ink], [ring(0, 0, r * .8), C.white, { line: 4 }]], 9)).draw(g, x, y);
    const left = 1 - io(seg(u, .5, share < 1 ? rest - .3 : .5 + (rest - .8) * .25)); if (left > .004) { g.save(); g.beginPath(); g.moveTo(x, y); g.arc(x, y, r * 1.5, -Math.PI / 2, -Math.PI / 2 + TAU * left); g.closePath(); g.clip(); coin(r).draw(g, x, y); g.restore(); }
    const mini = (id, b, v, e) => once("mini" + id, () => new Bit([-17, -46, 34, 50], [[box(-11, -20, 22, 24, 7), b], [box(-16, -46, 32, 29, 11), b], [box(-11, -39, 23, 14, 7), v], [ring(-3.5, -32, 2.4), e], [ring(6, -32, 2.4), e]], 2.6, 1.4)), no = mini("no", "#8f2a10", "#cf3513", "#8f2a10"), ask = mini("ask", C.ink, C.white, C.ink), yes = mini("yes", C.white, C.ink, C.white);
      const rows = 20, cols = 50; for (let j = 0; j < rows; j++) { const f = j / (rows - 1), yy = mix(V.wide ? -330 : -640, 150, f ** 1.2), s = mix(.75, 1.62, f) * (V.wide ? 1 : 1.3), w = Math.max(V.W, 1250) / V.s * mix(.9, 1.2, f); for (let i = 0; i < cols; i++) { const k = j * cols + i, xx = ((i + .5 + (j % 2) * .5) / cols - .5) * w + (V.W / 2 - V.cx) / V.s; if (Math.abs(xx * V.s + V.cx - V.W / 2) > V.W / 2 + 40) continue; const o = ORDER[k], inside = o < share, at = .6 + o / share * (rest - 1.1), on = inside && u > at, out_ = !inside && u > rest + o * .6, h = on ? Math.sin(clamp((u - at) / .5) * Math.PI) * 34 + Math.abs(Math.sin(c * 4 + o * 60)) * 7 : u < rest ? Math.max(0, Math.sin(c * 5 + o * 40)) * 6 : 0; (on ? yes : out_ ? no : ask).draw(g, xx, yy - h * s + (out_ ? 6 : 0), 0, s * (on ? 1.12 : 1)); } } }
  /** the payment service: a house of its own, where nobody can look in */
  const bank = () => once("bank", () => new Bit([-170, -400, 340, 420], [[sv("M-160-250L0-392 160-250V-214H-160Z"), C.ink], [box(-138, -214, 276, 230, 4), C.ink], ...[-98, -34, 30, 94].map((x) => [box(x - 17, -200, 34, 170, 4), C.white]), [box(-150, -30, 300, 44, 5), C.white], [ring(0, -290, 32), C.hot], print("$", 44, 0, -274, { col: C.white })], 11, 1.2));
  const letter = (t) => once("letter" + t, () => new Bit([-78, -52, 156, 104], [[box(-74, -48, 148, 96, 8), C.white], [sv("M-70-44L0 8 70-44"), C.ink, { line: 5 }], print(t, 28, 0, 38)], 8, 1.2));
  /** a call that carries its key */
  const keyed = () => once("keyed", () => new Bit([-86, -58, 172, 116], [[box(-82, -54, 164, 108, 10), C.white], [ring(-38, 0, 25, 10), C.hot], [box(-16, -7, 84, 14, 3), C.hot], [box(34, 0, 12, 24, 3), C.hot], [box(54, 0, 12, 18, 3), C.hot]], 8, 1.2));
  /* from: when it comes, in the words of the voice. say: what stands there, a line waits for its word. */
  const S = [
    { from: 0, long: 8, lift: -72, size: [128, 92], tall: [0, .84], x: .755, say: [{ L: ["AI agents", "that survive", "a crash."] }], draw(g, a, c, V) { wheel(g, c, over); } },
    { from: "a1-.4", tall: [-4, .64], say: [{ L: ["An AI agent", ["is a loop.", "loop"]] }], draw(g, a, c, V, q) {   // it runs inside our sign
      const y = -318, r = c * .8, m = 460, s = .76; once("ring", () => new Bit([-380, -380, 760, 760], mark(m, C.hot), 12)).draw(g, 0, y, r); robot(g, 0, y + 184, s, { key: wind(c), walk: r * 190 * .0118 / s, go: 1, face: blink(c), nod: .04, lean: .06 });
      for (const [t, k, x, h] of [["ask the model", "Ask", -300, -190], ["run a tool", "run", 300, -190], ["repeat", "repeat", 0, -352]]) { const f = a - q(k) + .1; if (f > 0) { const w = t.length * 19 + 56; once("tag" + t, () => new Bit([-w / 2, -40, w, 80], [[box(-w / 2, -36, w, 72, 8), C.ink], print(t, 40, 0, 13, { col: C.white })], 8, 1.2)).draw(g, x, y + h, Math.sin(c + x) * .02, spring(f)); } } } },
    { from: "a2-.4", night: 1, lift: 60, tall: [90, .86], say: [{ L: ["Kill the process", ["right after", "right"], ["it pays.", "calls"]] }], draw(g, a, c, V, q) {
      a += 1.42 - q("payment") - .25;   // it falls on its back, and floats
      const f = seg(a, 1.75, 2.5), fall = inn(f), r = -fall * (Math.PI / 2 - .12) + (a > 2.5 ? Math.sin((a - 2.5) * 7) * .1 * Math.exp(-(a - 2.5) * 2) + Math.sin(c * 1.2) * .025 : 0), wound = Math.min(a, 1.3) * 3.2 + .2, up = a - 1.45;
      if (a > .9 && a < 3.4) { const q = a - .9; turn(g, 58, 120 + q * 330, -430 - 560 * q + 330 * q * q, q * 9); }
      robot(g, mix(-40, 330, fall), mix(0, -12, fall) + (a > 2.5 ? Math.sin(c * 1.5) * 6 : 0), 1.3, { r, key: up > 0 ? null : wound, face: a > 1.4 ? "dead" : "open", nod: -.1 * f, arm: [a > .75 ? 1.7 + fall * .1 : 1.2, .5], arm2: [.3 + fall * 1.4, .3] });
      if (up > 0) { const y = -216 - 620 * up + 640 * up * up, on = y > 20; once("loose", () => new Bit([-52, -60, 104, 116], [[box(-7, -6, 14, 52, 4), C.ink], [(() => { const p = ring(-27, -22, 29, 11); p.addPath(ring(27, -22, 29, 11)); return p; })(), C.ink]], 7, 1.5)).draw(g, -120 - Math.min(up, 1.12) * 150, on ? -14 + Math.sin(c * 1.8) * 5 : y, on ? -.5 + Math.sin(c * 1.3) * .08 : -up * 7, 1.3); } } },
    { from: "a3-.4", night: 1, lift: 40, tall: [-30, .61], say: [{ L: [["The request went.", "request"], ["No reply came.", "reply"]], T: [["The request", "request"], ["went.", "went"], ["No reply", "reply"], ["came.", "came"]] }], draw(g, a, c, V, q) {   // a letter goes, the answer gets lost
      const bx = 290, X = (k) => mix(-250, bx - 60, k), Y = (k) => -190 - Math.sin(k * Math.PI) * 250 + (1 - k) * 20; bank().draw(g, bx, 0); robot(g, -120, -8, .95, { r: -(Math.PI / 2 - .12) + Math.sin(c * 1.2) * .02, face: "dead", key: null, arm: [1.7, .5], arm2: [1.6, .3] });
      const f = io(seg(a, .5, q("out") + .3)); dots(g, (k) => [X(k), Y(k)], 26, f); if (a > .3 && f < 1) letter("pay").draw(g, X(f), Y(f), .05 + Math.sin(c * 3) * .04, spring(a - .3));
      const h = a - q("reply"), n = .42; if (h > 0) { const k = 1 - n * out(seg(h, 0, .8)), d = Math.max(0, h - .75); if (d < 2) letter("?").draw(g, X(k) - d * 60, Y(k) + d * d * 620, -d * 2.4, spring(h * 1.4)); } } },
    { from: "a3.Was-.35", night: 1, lift: 20, tall: [70, 1.2], say: [{ L: [["Was the card", "Was"], ["charged?", "charged"]] }], draw(g, a, c, V, q) {   // one coin, two answers
      turn(g, 224, 70, -350 + Math.sin(c * 1.2) * 14, 1.2 + c * 1.5, ["$", "?"], .1); } },
    { from: "a4-.4", night: 1, lift: 20, tall: [43, .74], say: [{ L: [["Retry: pay twice.", "Retry"], ["Skip: never pay.", "Skip"]], T: [["Retry:", "Retry"], ["pay twice.", "charge"], ["Skip:", "Skip"], ["never pay.", "never"]] }], draw(g, a, c, V, q) {   // two bills: one paid two times, one not at all
      for (const [i, x] of [[0, -150], [1, 236]]) { const no = i ? io(seg(a, q("Skip"), q("Skip") + .4)) : 0; g.save(); g.translate(x, -250 + (i ? (1 - out(seg(a, q("Skip") - .4, q("Skip") + .2))) * 700 : 0) + Math.sin(c * 1.1 + i) * 4); g.rotate(i ? .05 : -.04); g.scale(.92, .92); bill().draw(g);
        if (!i) for (const [w, y, r] of [["Retry", -60, -.14], ["twice", 84, .1]]) { const t = a - q(w) - .15; if (t > 0) paid().draw(g, 20, y, r, 1.4 * (1 + 1.1 * Math.exp(-t * 16)), undefined, clamp(t * 12)); }
        const t = a - q("never") - .1; if (i && t > 0) once("due", () => new Bit([-122, -52, 244, 104], [[box(-116, -46, 232, 92, 12), C.ink, { line: 9 }], print("DUE", 78, 0, 28, { track: 0 })], 0, 1.4)).draw(g, 16, 0, .12, 1.4 * (1 + 1.1 * Math.exp(-t * 16)), undefined, clamp(t * 12)); g.restore(); } } },
    { from: "a5-.4", tall: [110, .74], say: [{ L: ["One log.", ["Append-only.", "append"]] }, { at: "a5.Before-.2", L: ["Write first.", ["fsync.", "syncs"], ["Then run.", "Only"]] }], draw(g, a, c, V, q) {   // a pencil taller than itself
      const n = clamp((a - q("Before") + .1) / ((q("end") - q("Before") + .5) / 4.7), 0, 4.62), i = Math.min(4, Math.floor(n)), f = n - i, wob = n < 4.6 && a > q("Before") ? Math.sin(a * 38) * 4 : 0, sx = -70, sy = -272, z = .9, r = -.035;
      g.save(); g.translate(sx, sy); g.rotate(r); g.scale(z, z); log(g, n, Math.min(4, n - 1)); g.restore();
      const lx = (-196 + 330 * Math.min(1, f * 1.12)) * z, ly = (-132 + i * 88 - 8) * z + wob, tx = sx + lx - ly * r, ty = sy + ly + lx * r, hx = 296, hy = -268, an = Math.atan2(hy - ty, hx - tx) + Math.PI / 2;
      const bx = 398 + Math.sin(c * 2) * 3; robot(g, bx, 0, 1.12, { flip: 1, key: wind(c), breath: breath(c), face: blink(c), nod: .06 + i * .035, arm2: [1.6, .1], arm: [1.3, .2] });
      pencil().draw(g, tx, ty, an); once("grip", () => new Bit([-24, -22, 50, 46], [[box(-21, -19, 42, 38, 17), C.ink]], 5)).draw(g, hx, hy, an); } },
    { from: "a6-.4", tall: [92, 1.12], say: [{ L: [["A new process", "new"], ["takes the lease.", "takes"]] }], draw(g, a, c, V, q) {   // behind the page, reading
      const row = Math.floor(c * .8 % 5), x = 90, y = -236; robot(g, x - 6, y + 90, 1.3, { dark: 1, breath: breath(c), key: wind(c), face: blink(c), nod: .1 + row * .02 + Math.sin(c * 1.7) * .012, look: Math.sin(c * 2.6) * 4 - 2 });
      g.save(); g.translate(x, y); g.rotate(.03 + Math.sin(c * .9) * .008); g.scale(.88, .88); log(g, 5, 4); g.restore();
      const hand = once("hold", () => new Bit([-26, -46, 52, 92], [[box(-22, -42, 44, 84, 22), C.ink], [sv("M-12-14h26M-12 6h26"), C.white, { line: 3 }]], 7)); hand.draw(g, x - 202, y + 40, .06); hand.draw(g, x + 206, y + 52, Math.PI + .06); } },
    { from: "a6.Finished-.45", tall: [28, .64], say: [{ L: [["Done steps", "Finished"], ["are read, not run.", "read"]], T: [["Done steps", "Finished"], ["are read,", "read"], ["not run.", "never"]] }], draw(g, a, c, V, q) {
      a = a * 1.25 + .15;   // one jump over all of it
      const X = (i) => -262 + i * 168, Y = [-96, -176, -120, -210, -150], f = seg(a, 1.25, 3.05), px = mix(-440, X(4), f), py = mix(-40, Y[4], f) - Math.sin(f * Math.PI) * 330, land = a - 3.05;
      for (let i = 0; i < 5; i++) { const y = Y[i] + (i === 4 && land > 0 ? 26 * Math.exp(-land * 4) * Math.cos(land * 14) : 0); once("block" + (i < 4), () => new Bit([-70, 0, 140, 330], [[box(-70, 0, 140, 330, 12), i < 4 ? C.white : C.pale]], 9)).draw(g, X(i), y); if (i < 4) tick(1.6).draw(g, X(i), y + 56, 0, 1.5); else once("open5", () => new Bit([-40, -40, 80, 80], [[ring(0, 0, 32), C.hot, { line: 8 }]], 1)).draw(g, X(i), y + 56); }
      dots(g, (k) => [mix(-440, X(4), k), mix(-40, Y[4], k) - Math.sin(k * Math.PI) * 330 - 120], 28, Math.max(0, f - .05));
      if (a > .5) robot(g, a < 1.25 ? mix(-820, -440, seg(a, .5, 1.25)) : px, a < 1.25 ? -40 : py + (land > 0 ? 26 * Math.exp(-land * 4) * Math.cos(land * 14) : 0), .72, { dark: 1, key: wind(c * 2), r: f > 0 && f < 1 ? io(f) * TAU : land > 0 ? Math.sin(land * 9) * .12 * Math.exp(-land * 1.8) : 0, pivot: f > 0 && f < 1 ? 140 : 0, walk: a * 5, go: a < 1.25 ? 1 : 0, breath: breath(c), face: blink(c), arm: f > 0 && f < 1 ? [1.7, .5] : [.1 + (land > 0 ? .9 * Math.exp(-land * 1.6) : 0), .3], arm2: f > 0 && f < 1 ? [1.3, .3] : undefined, nod: land > .9 ? .16 * io(seg(land, .9, 1.4)) : 0 }); } },
    { from: "a7-.4", tall: [80, .78], say: [{ L: [["Started.", "Started"], ["No result?", "result"]] }], draw(g, a, c, V, q) {   // close to the last line of the log
      const z = 1.62; g.save(); g.translate(80, -236 - 134 * z + Math.sin(c * .8) * 3); g.rotate(-.02); g.scale(z, z); log(g, 5, 4); const t = a - q("result"), p = t > 0 ? io(seg(t, 0, .5)) : 0; if (p) { g.strokeStyle = C.hot; g.lineWidth = 7; g.lineCap = "round"; g.beginPath(); g.ellipse(-16, 206, 236, 46, -.03, -2.6, -2.6 + p * (TAU + .25)); g.stroke(); } g.restore(); } },
    { from: "a7.idempotent-.5", tall: [22, .68], say: [{ L: [["Idempotent?", "idempotent"], ["Same key, again.", "same"]], T: [["Idempotent?", "idempotent"], ["Same key,", "same"], ["again.", "key"]] }], draw(g, a, c, V, q) {   // the same key twice, and still one payment
      const bx = 280, go = q("again") - .1, f = io(seg(a, go, go + 1)), hit = a - go - 1, w = hit > 0 ? Math.sin(hit * 20) * Math.exp(-hit * 4) * .16 : 0; coin(92, "1").draw(g, bx, -462 + (hit > 0 ? -26 * Math.exp(-hit * 5) * Math.abs(Math.sin(hit * 9)) : 0), w); if (hit > .1) tick(1.6).draw(g, bx + 78, -520, 0, 1.4 * spring(hit - .1));
      const x = mix(-150, bx, f), y = mix(-248, -110, f) - Math.sin(f * Math.PI) * 190; if (f > 0 && f < 1 || f === 0 && a > .3) keyed().draw(g, x, y, Math.sin(c * 2) * .04 + f * .3, spring(a - .3) * (1 - .35 * f)); bank().draw(g, bx, 0);
      if (f > 0 && f < .8) keyed().draw(g, x, y, Math.sin(c * 2) * .04 + f * .3, 1 - .35 * f); robot(g, -310, 0, .98, { dark: 1, key: wind(c), breath: breath(c), face: hit > .3 ? "glad" : blink(c), arm: [a < go + .2 ? 1.45 : .5, .2], nod: .02 }); } },
    { from: "a7.not-.6", tall: [-30, .8], say: [{ L: [["If not: stop.", "not"], ["A person decides.", "person"]], T: [["If not:", "not"], ["stop.", "stops"], ["A person", "person"], ["decides.", "decides"]] }], draw(g, a, c, V, q) {   // the answer comes from above
   // the answer comes from above
      const hit = q("decides") + .05, up = a < hit ? mix(V.wide ? 760 : 1700, 210, out(seg(a, hit - 1.7, hit - .8))) * (1 - inn(seg(a, hit - .25, hit))) : (V.wide ? 440 : 1500) * io(seg(a, hit + .5, hit + 1.5)), thud = a > hit ? Math.exp(-(a - hit) * 9) * 12 : 0, x = 120, y = -250 + thud;
      robot(g, -290, 0, .95, { dark: 1, key: wind(c), breath: breath(c), face: blink(c, a > hit + .5 ? "glad" : "open"), nod: -.2 + .1 * seg(a, hit, hit + .5), arm: [a < hit ? 1.55 * spring(a - .8) + Math.sin(c * 6) * .08 : mix(1.55, .3, io(seg(a, hit + .3, hit + .9))), a < hit ? .75 : .3] });
      g.save(); g.translate(x, y); g.rotate(.045); g.scale(.86, .86); log(g, 5, 4, a > hit ? 1 : 0); g.restore(); if (a > hit - 1.7) stamper().draw(g, x + 112, y + 186 - up, -.05 + (a > hit ? .03 : 0)); } },
    { from: "a8-.4", tall: [36, .66], say: [{ L: [["The old one", "old"], ["wakes up?", "wakes"]] }, { at: "a8.Its-.2", L: [["Lease ran out.", "lease"], ["Write refused.", "write"]] }], draw(g, a, c, V, q) {   // it was frozen, not dead, and it wants to write on
      const w = a - q("wakes"), no = a - q("refused"), m = seg(w, 0, .5), reach = io(seg(w, .5, 1.3)) * (1 - io(seg(no, .15, .6))), k = no > 0 ? Math.exp(-no * 6) : 0;
      robot(g, 372, 0, .95, { dark: 1, flip: 1, key: wind(c), breath: breath(c), face: blink(c), arm: [1.3, .2], nod: .05 }); g.save(); g.translate(110, -246 + k * 8); g.rotate(.02); g.scale(.74, .74); log(g, 5, 5); if (no > 0) once("refused", () => new Bit([-190, -52, 380, 104], [[box(-188, -50, 376, 100, 12), C.hot], print("REFUSED", 74, 0, 27, { col: C.white, track: 0 })], 4, 1.4)).draw(g, -10, -40, -.16, 1.1 * (1 + 1.1 * Math.exp(-no * 16)), undefined, clamp(no * 12)); g.restore();
      robot(g, -300 + reach * 60 - io(seg(no, .1, .6)) * 60, 0, .98, { key: w > .3 ? wind(c) : .4, breath: w > .3 ? breath(c) : 0, face: w > .1 ? (no > .3 ? "shut" : blink(c)) : "shut", arm: [.2 + reach * 1.3, .3], lean: reach * .1 - (no > 0 ? .08 * Math.exp(-no) : 0), nod: no > .2 ? .2 : 0, held: reach > .02 ? (h) => { h.save(); h.scale(.5, .5); pencil().draw(h, 170, -40, -1.5); h.restore(); } : undefined });
      if (m < 1) for (const i of [-1, 1]) once("ice" + i, () => new Bit([-90, -470, 180, 490], [[sv(i < 0 ? "M-84-440Q-84-462-60-462H84L40-330 84-220 30-120 84-20V14H-84Z" : "M84-440Q84-462 60-462H-84L-128-330-84-220-138-120-84-20V14H84Z"), "rgba(255,250,243,.72)"]], 8, 1.2)).draw(g, -300 + i * (84 + inn(m) * 190), inn(m) * 60, i * inn(m) * .7, 1, 1, 1 - inn(m)); } },
    { from: "b1-.4", tall: [4, .63], say: [{ L: [["InferRoute:", "Infer"], ["one door,", "stands"], ["many models.", "models"]] }, { at: "b1.When-.2", L: [["One keeps failing.", "keeps"], ["The next answers.", "next"]], T: [["One keeps", "keeps"], ["failing.", "failing"], ["The next", "next"], ["answers.", "answers"]] }], draw(g, a, c, V, q) {   // a question, a door, and three who could answer
      const dx = -20, my = [-392, -238, -84], mx = 350, go = q("models") - .3, dead = q("failing"), next = q("breaker") + .1, there = q("next") + .35, back = there + .7;
      const dead1 = a > dead, y0 = -196, P = (i, k) => [mix(dx + 70, mx - 126, k), mix(y0, my[i], io(k))];
      for (let i = 0; i < 3; i++) { const k = seg(a, q("front") + i * .12, q("front") + .6 + i * .12); dots(g, (f) => P(i, f), 9, k); }
      robot(g, -370, 0, .84, { key: wind(c), breath: breath(c), face: a > back + .6 ? "glad" : blink(c), nod: -.04, arm: [a < go - .2 || a > back ? 1.45 : .5, .2] });
      once("door", () => new Bit([-134, -440, 268, 470], [[sv("M-92 40V-240Q-92-352 0-352T92-240V40Z"), C.ink], [sv("M-60 40V-238Q-60-312 0-312T60-238V40Z"), C.hot], [box(-128, -434, 256, 76, 12), C.ink], print("InferRoute", 46, 0, -381, { col: C.white })], 10, 1.2)).draw(g, dx, 0);
      for (let i = 2; i >= 0; i--) { const lit = i === 1 && a > there ? Math.exp(-(a - there) * 4) * .1 : 0, sag = i === 0 && dead1 ? Math.sin((a - dead) * 26) * Math.exp(-(a - dead) * 5) * .05 : 0; model(i, i === 0 && dead1).draw(g, mx, my[i], sag, 1 + lit); }
      const note = once("ask?", () => new Bit([-44, -34, 88, 68], [[box(-40, -30, 80, 60, 8), C.white], print("?", 52, 0, 19)], 7, 1.2)), hand = [-252, -188]; let p = null;
      if (a < go) p = hand; else if (a < go + .55) { const k = io(seg(a, go, go + .55)); p = [mix(hand[0], dx, k), mix(hand[1], y0, k) - Math.sin(k * Math.PI) * 50]; } else if (a < go + 1.2) p = P(0, seg(a, go + .55, go + 1.2)); else if (a < next) p = P(0, 1); else if (a < next + .45) p = P(0, 1 - seg(a, next, next + .45)); else if (a < there) p = P(1, seg(a, next + .45, there));
      if (p && (a < go + .3 || p[0] > dx + 66 || p[0] < dx - 100)) note.draw(g, p[0], p[1], Math.sin(c * 2) * .05, .5 + .5 * seg(a, .3, .8));
      if (a > there) { const k = seg(a, there, back), j = io(seg(a, back, back + .6)); const u = k < 1 ? P(1, 1 - k) : [mix(dx, hand[0], j), mix(y0, hand[1], j) - Math.sin(j * Math.PI) * 50]; if (k < .95 || j > .3) tick(1.6).draw(g, u[0], u[1], 0, 1.35); } } },
    { from: "b2-.4", full: 1, tall: null, say: [{ L: [["1 dollar left.", "dollar"], ["1,000 calls.", "thousand"]] }, { at: "b2.Check-.2", L: [["Check, then charge:", "Check"], ["all get in.", "all"]], T: [["Check, then", "Check"], ["charge:", "charge"], ["all get in.", "all"]] }], draw(g, a, c, V, q) { crowd(g, c, V, Math.max(0, a - q("Check")), q("in") - q("Check") + .6, 1); } },
    { from: "b3-.4", full: 1, tall: null, say: [{ L: [["Hold it first:", "reserves"], ["100 get in.", "hundred"], ["900 do not.", "Nine"]] }], draw(g, a, c, V, q) { crowd(g, c, V, Math.max(0, a - q("hundred") + 1), q("Nine") - q("hundred") + 1.1, .1); } },
    { from: "c1-.4", tall: [-95, .92], say: [{ L: ["Does it hold?"] }, { at: "c1.We-.2", L: [["Killed at", "killed"], ["every step.", "every"]] }, { at: "c1.And-.2", L: [["12,000 times", "twelve"], ["at random.", "random"]] }, { at: "c1.No-.2", L: [["Nothing", "No"], ["happened twice.", "happened"]] }], draw(g, a, c, V, q) {   // a finger, again and again
   // a finger, again and again
      a += 1.4 - q("killed"); const T = 2.5, u = (a + T - 1.4) % T, on = a > 1.4, h = on ? u : -1, r = h >= 0 ? -1.95 * Math.exp(-1.75 * h) * Math.sin(4.6 * h) : 0, x = 10, tip = a < .7 ? 700 : on ? mix(0, 250, out(seg(u, .06, .7))) * (1 - inn(seg(u, T - .28, T))) : mix(700, 250, out(seg(a, .5, 1.1))) * (1 - inn(seg(a, 1.12, 1.4)));
      robot(g, x, -10, 1.32, { r, key: wind(c), face: h >= 0 && h < 1.1 ? "dead" : blink(c), breath: breath(c), arm: [.1 + Math.abs(r) * 1.6, .3], arm2: [.2 + Math.abs(r) * 1.2, .3], nod: r * .15 }); poker().draw(g, x + 152 + tip, -416, .04); } },
    { from: "c2-.4", tall: [-10, .73], say: [{ L: ["505 bugs", ["planted.", "planted"], ["505 caught.", "caught"]] }], draw(g, a, c, V, q) {   // thrown in, one by one
   // thrown in, one by one
      const jx = 210, B = .62, n = Math.floor(Math.max(0, a - .6) / B), full = Math.min(31, n - 1); once("jarb", () => new Bit([-180, -400, 360, 400], [[sv("M-110-396H110v36q66 18 66 84V-40q0 40-40 40H-136q-40 0-40-40V-276q0-66 66-84Z"), "rgba(255,250,243,.5)"]], 8)).draw(g, jx, 0);
      for (let i = 0; i < full; i++) { const row = Math.floor(i / 6), k = i % 6; bug(i).draw(g, jx - 128 + k * 50 + (row % 2) * 12, -34 - row * 42 + rnd(i, 5) * 8, rnd(i, 2) * TAU + Math.sin(c * (2 + rnd(i)) + i) * .1, 1.06); }
      once("jarf", () => new Bit([-186, -412, 372, 418], [[sv("M-110-396H110v36q66 18 66 84V-40q0 40-40 40H-136q-40 0-40-40V-276q0-66 66-84Z"), C.ink, { line: 10 }], [sv("M-142-250V-96"), C.white, { line: 13 }]], 5)).draw(g, jx, 0);
      const u = (Math.max(0, a - .6) % B) / B, throwing = Math.sin(clamp(u * 1.6) * Math.PI);
      for (let i = 0; i < 6; i++) { const j = n - i, q = u + i; if (j < 0) continue; let x, y, z = 1; const hx = -150, hy = -280; if (q < 1) continue; if (q < 2) { const k = q - 1; x = mix(hx, jx, k); y = mix(hy, -330, k) - Math.sin(k * Math.PI) * 190; bug(j).draw(g, x, y, k * 8, 1.06); } }
      for (let i = 1; i < 5; i++) { const q = 1 - (i - u) / 5; bug(n + i + 1).draw(g, mix(-900, -150, q), mix(-190, -280, q) + Math.sin(q * 14 + i * 2) * 36 * (1 - q), Math.sin(q * 20 + i) * .3, 1.06); }
      robot(g, -290, 0, 1.12, { key: wind(c), breath: breath(c), face: blink(c, "glad"), arm: [1.4 + throwing * .45, .5], nod: -.06 + throwing * .05, lean: throwing * .05 }); } },
    { from: "d1-.5", full: 1, say: [], draw(g, a, c, V, q) {   // the names
      const cx = (V.W / 2 - V.cx) / V.s, s = V.wide ? 132 : 112, m = s * .6; let y = -(V.gy - V.H * (V.wide ? .2 : .24)) / V.s;
      for (const [t, k] of [["meshloop", "Meshloop"], ["InferRoute", "Infer"]]) { const w = word(t, s), own = t === "meshloop", all = w.w + (own ? m * 1.5 : 0), x0 = cx - all / 2, h = a - q(k) + .1, e = spring(h); if (h > 0) { if (own) once("mark" + s, () => new Bit([-m, -m, 2 * m, 2 * m], mark(m, C.ink), 9)).draw(g, x0 + m * .5, y - s * .27, c * .9, e); w.draw(g, x0 + (own ? m * 1.5 : 0), y + (1 - e) * 60, 0, 1, 1, clamp(h * 5)); } y += s * 1.02; }
      for (const k of [0, 1]) { const span = V.W / V.s + 400, x = ((a * 92 + k * 190 + (V.wide ? 260 : 120)) % span) - span / 2 + cx; robot(g, x, -6, .5, { dark: k, key: wind(c), walk: a * 2.17 + k * .5, go: 1, face: blink(c + k) }); } } },
  ];
  const ORDER = (() => { const a = Array.from({ length: 1000 }, (_, i) => i).sort((x, y) => rnd(x, 9) - rnd(y, 9)), o = []; a.forEach((k, i) => o[k] = i / 1000); return o; })();   // who gets in: exactly 100 of the 1,000
  S.forEach((s, i) => { s.near = i ? /^([a-z]\d)/.exec(s.from)[1] : "a1"; s.t0 = i ? when(s.from) : 0; s.q = (x) => when(x, s.near) - s.t0;
    for (const b of s.say) { b.t = b.at ? s.q(b.at) : 0; const near = b.at ? b.at.slice(0, 2) : s.near; for (const k of ["L", "T"]) if (b[k]) b[k] = b[k].map((l) => Array.isArray(l) ? [l[0], Math.max(b.t, when(l[1], near) - s.t0 - .16)] : [l, b.t + (i ? .24 : 0)]); } });
  S.forEach((s, i) => s.long ||= (S[i + 1] ? S[i + 1].t0 : TIMES.total) - s.t0);
  const LAST = S.length - 1;

  /* ---- the picture ---- */
  let w = 1, h = 1, k = 1, V = {}, bg = null, dpr = 1;
  function size() {
    const r = stage.getBoundingClientRect(); w = r.width; h = r.height; dpr = Math.min(2, devicePixelRatio || 1, Math.sqrt(4.2e6 / (w * h))); cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); const wide = w / h > 1.15;
    k = dpr * (wide ? Math.min(h / 900, w / 1290) : Math.min(w / 620, h / 1080)); const W = cv.width / k, H = cv.height / k; V = { W, H, wide, cx: W * (wide ? .635 : .5), gy: H - (wide ? 150 : Math.max(150, H * .16)), s: wide ? 1 : .68 }; g.k = k; g.u = k;
    document.documentElement.style.setProperty("--u", k / dpr + "px"); stage.style.setProperty("--x0", (wide ? 58 : W / 2 - 276) * k / dpr + "px"); V.x0 = wide ? 58 : W / 2 - 276; const m = hub(); stage.style.setProperty("--wx", m[0] * k / dpr + "px"); stage.style.setProperty("--wy", m[1] * k / dpr + "px"); stage.style.setProperty("--wr", m[2] * k / dpr + "px");
    bg = document.createElement("canvas"); bg.width = cv.width; bg.height = cv.height; const q = bg.getContext("2d"), s = q.createLinearGradient(0, 0, bg.width * .8, bg.height); s.addColorStop(0, C.sky[0]); s.addColorStop(1, C.sky[1]); q.fillStyle = s; q.fillRect(0, 0, bg.width, bg.height); const p = q.createPattern(grain, "repeat"); p.setTransform(new DOMMatrix().scale(Math.max(.6, k * .8))); q.fillStyle = p; q.fillRect(0, 0, bg.width, bg.height);
  }
  const cx = (s) => V.W * (V.wide ? s.x || .635 : .5), zoom = (s) => !V.wide && s.tall ? s.tall[1] : V.s, off = (s) => !V.wide && s.tall ? s.tall[0] : 0;
  const hub = () => { const s = S[0], z = zoom(s); return [cx(s), V.gy - s.lift - 132 * z, R * z]; };   // where the wheel is on the page: the button lies on it
  let night = 0, lift = 0;
  function words(i, a, gone) {
    const s = S[i], z = s.size ? s.size[V.wide ? 0 : 1] : V.wide ? 76 : 68, y0 = s.size ? (V.wide ? 206 : 176) : V.wide ? 178 : 164, col = s.night ? C.white : C.ink; if (gone >= 1) return;
    s.say.forEach((b, j) => {
      const next = s.say[j + 1], left = next ? clamp((a - next.t) / .2) : 0, bye = Math.max(left, gone); if (bye >= 1 || a < b.t && !still) return; let n = 0, last = 0;
      (!V.wide && b.T || b.L).forEach(([l, at], r) => { let x = V.x0; if (at > last + .3) n = 0; last = at; for (const t of l.split(" ")) { const p = word(t, z, col), f = still && !film ? 1 : clamp((a - at - (j && !r ? .2 : 0) - n * .06) / .42), e = 1 - (1 - f) ** 4, tilt = (rnd(n + r * 5, i + 1) - .5) * .016; n++; if (f > 0) p.draw(g, x, y0 + r * z * 1.02 + (1 - e) * z * .5 - inn(bye) * 40, tilt + (1 - e) * .06, 1, 1, clamp(f * 3) * (1 - bye)); x += p.w + z * .235; } });
    });
  }
  function group(i, a, c, gone) { const s = S[i], up = !i || still && !film ? inn(gone) * (V.gy + 260) : (1 - out(seg(a, .3, 1))) * (V.gy + 80) + inn(gone) * (V.gy + 260), z = zoom(s), v = V.cx; V.cx = cx(s); g.save(); g.translate(V.cx - off(s) * z, V.gy - lift + up); g.scale(z, z); s.draw(g, a, c, V, s.q); g.restore(); V.cx = v; }
  const DARK = { b1: "#8c200c", b2: "#a12a13", f1: "#b63a1e", f2: "#8f220c", f3: "#701503" };
  function sea(j, id, y, col, amp, len, seed, sway, c, to = g) { const at = [V.W / 2 + Math.sin(c * sway + seed) * 30, V.gy + y - lift * (1 - j * .12) + Math.sin(c * .7 + seed * 2) * 4], hh = id[0] === "f" ? 300 : 380; if (night < .99) torn(id, V.W + 90, hh, col, amp, len, seed).draw(to, ...at); if (night > .01) torn(id + "n", V.W + 90, hh, DARK[id], amp, len, seed).draw(to, ...at, 0, 1, 1, night); }
  /** i, a: the scene and its seconds; c: a clock that never stops; from, gone, fa: the scene that is leaving, how far it has gone, its seconds */
  function paint(i, a, c, from = -1, gone = 1, fa = 9) {
    const e = from < 0 ? 1 : 1 - Math.exp(-a * 5), f = S[Math.max(0, from)]; night = mix(f.night || 0, S[i].night || 0, e); lift = mix(f.lift || 0, S[i].lift || 0, e);
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.drawImage(bg, 0, 0); if (night > .01) { g.fillStyle = `rgba(120,22,8,${.86 * night})`; g.fillRect(0, 0, cv.width, cv.height); } g.setTransform(k, 0, 0, k, 0, 0);
    sea(2, "b1", -150, C.back[0], 24, 210, 1, .21, c); sea(1, "b2", -78, C.back[1], 20, 170, 2.6, .28, c);
    if (from >= 0 && gone < .8) group(from, fa, c, gone / .8); group(i, a, c, 0);
    sea(0, "f1", -38, C.front[0], 15, 150, .6, .36, c); sea(-1, "f2", V.wide && film ? 8 : 24, C.front[1], 14, 130, 3.4, .44, c); sea(-2, "f3", V.wide && film ? 46 : 78, C.front[2], 12, 110, 5, .5, c); if (V.H > V.gy + 340) { g.fillStyle = C.front[2]; g.fillRect(0, V.gy + 340, V.W, V.H); }
    if (from >= 0 && gone < .4) words(from, fa, gone / .4);
    words(i, a, 0);   // one sentence at a time: the old one is gone before this one comes
  }

  /* ---- the film: the voice is the clock ---- */
  let film = false, run = false, t = 0, c = 0, last = 0, shown = -1, rest = 0, cap = -1;
  const act = (t) => { let i = 1; while (i < LAST && S[i + 1].t0 <= t) i++; return i; };
  const show = () => { rest = performance.now(); body.classList.remove("idle"); };
  function sound(on) { if (!on) return voice.pause(); voice.currentTime = t; const p = voice.play(); if (p) p.catch(() => {}); }
  function go(on) { run = on; if (on && t >= TIMES.total - .05) t = 0; sound(on); body.classList.toggle("running", on); $("pp").setAttribute("aria-label", on ? "Pause" : "Play"); show(); }
  function open() { if (film) return; film = true; t = 0; c = c % 1000; body.classList.add("film"); scrollTo(0, 0); size(); go(true); $("pp").focus({ preventScroll: true }); }
  function close() { if (!film) return; go(false); film = false; body.classList.remove("film", "dark", "over", "idle"); shown = -1; size(); $("wheel").focus({ preventScroll: true }); }
  function seek(x) { t = clamp(x, 0, TIMES.total); if (run) sound(true); show(); }
  document.querySelectorAll("[data-play]").forEach((b) => b.addEventListener("click", open));
  $("pp").onclick = () => go(!run); $("again").onclick = () => { t = 0; go(true); }; $("x").onclick = close; $("try").onclick = () => { close(); still ? $("attacks").scrollIntoView() : window.meshloopSim.go("attacks"); };
  const bar = $("bar"), dash = S.slice(1).map((x) => { const e = document.createElement("i"); $("dashes").prepend(e); return e; }).reverse();
  bar.max = TIMES.total; bar.oninput = () => seek(+bar.value); cv.addEventListener("click", () => { if (film) go(!run); });
  for (const e of ["pointermove", "pointerdown"]) stage.addEventListener(e, () => film && show());
  for (const b of [$("wheel"), $("pill")]) { b.onpointerenter = b.onfocus = () => { hover = true; voice.preload = "auto"; }; b.onpointerleave = b.onblur = () => hover = false; }
  addEventListener("keydown", (e) => { if (!film || e.altKey || e.ctrlKey || e.metaKey) return; const b = e.target.closest("button,a"); show(); if (e.key === "Escape") close(); else if (e.key === " " && !b || e.key === "k") { e.preventDefault(); go(!run); } else if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); seek(t + (e.key === "ArrowRight" ? 5 : -5)); } else if (e.key === "c") body.classList.toggle("cc"); else if (e.key === "m") voice.muted = !voice.muted; });

  /* what is said, a sentence at a time */
  const LINES = Object.values(TIMES.lines).flatMap((l) => { const o = []; let q = []; for (const w of l.words) { q.push(w); if (/[.?!]$/.test(w[0])) { o.push([q[0][1], q.at(-1)[2], q.map((x) => x[0]).join(" ")]); q = []; } } return o; });

  function frame(n) {
    requestAnimationFrame(frame); const dt = Math.min(.05, (n - last) / 1000); last = n; if (document.hidden) return;
    if (!film) { if (scrollY >= h - 2) return; c += still ? 0 : dt; over += ((hover ? 1 : 0) - over) * (1 - Math.exp(-dt * 12)); paint(0, 9, still ? 3 : c); return; }
    if (run) { t += dt; c += dt; const d = voice.currentTime - t; if (!voice.paused && voice.readyState > 2) t += Math.abs(d) > .15 ? d : d * .08; else if (!voice.paused && voice.readyState < 3) t -= dt; if (t >= TIMES.total) { t = TIMES.total; go(false); } }
    const i = act(t), a = t - S[i].t0, first = i === 1; paint(i, a, c, i - 1, clamp(a / .5), first ? 9 : t - S[i - 1].t0);
    if (i !== shown) { shown = i; body.classList.toggle("dark", !!S[i].night); }
    body.classList.toggle("over", t > S[LAST].q("Infer") + S[LAST].t0 + .7 || t >= TIMES.total - .1); if (run && n - rest > 2600) body.classList.add("idle");
    bar.value = t; for (let j = 1; j <= LAST; j++) { const f = clamp((t - S[j].t0) / S[j].long) * 100; if (dash[j - 1].f !== f) dash[j - 1].style.setProperty("--f", (dash[j - 1].f = f) + "%"); }
    const l = LINES.findLastIndex((x) => x[0] - .1 <= t && t < x[1] + .7); if (l !== cap) { cap = l; $("cap").textContent = l < 0 ? "" : LINES[l][2]; }
  }
  function start() {
    size(); for (const b of wanted(() => paint(0, 9, 3))) b.bake(k); body.classList.add("ready"); requestAnimationFrame((n) => { last = n; frame(n); });
    // cut the rest of the paper between frames, so that nothing stops when it first appears
    const pile = []; S.forEach((s, i) => { for (let q = .1; q < s.long + .4; q += .3) for (const b of wanted(() => paint(i, q, q + 3))) if (!pile.includes(b)) pile.push(b); });
    const cut = () => { if (body.classList.contains("inside")) return setTimeout(cut, 400); const b = pile.shift(); if (b) { b.bake(k); setTimeout(cut, 16); } else voice.preload = "auto"; }; setTimeout(cut, 300);
  }
  addEventListener("resize", size);
  (document.fonts ? Promise.all(["700 76px Instrument", "500 30px Instrument"].map((f) => document.fonts.load(f))) : Promise.resolve()).then(start, start);
  /** the empty world, for the slides: sky and sea, with the edge of the slide above */
  function back(g, c, over = 1) {
    const keep = [night, lift]; night = lift = 0; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.drawImage(bg, 0, 0); g.setTransform(k, 0, 0, k, 0, 0); const G = V.gy; V.gy = V.H - 40;
    sea(1, "b2", -52, C.back[1], 20, 170, 2.6, .28, c, g); sea(0, "f1", -10, C.front[0], 15, 150, .6, .36, c, g); sea(-1, "f2", 44, C.front[1], 14, 130, 3.4, .44, c, g); V.gy = G; [night, lift] = keep;
    if (over) torn("top", V.W + 90, 300, C.front[2], 9, 110, 5).draw(g, V.W / 2, 34, 0, 1, -1);
  }
  window.meshloopFilm = { back, parts: { bank, letter, keyed }, get V() { return V; }, get k() { return k; }, get dpr() { return dpr; }, get px() { return [cv.width, cv.height]; }, S, TIMES, at(x) { film = true; t = x; const i = act(x), a = x - S[i].t0; size(); paint(i, a, x + 3, i - 1, clamp(a / .5), i === 1 ? 9 : x - S[i - 1].t0); }, hero(c) { paint(0, 9, c); }, get t() { return t; }, get run() { return run; }, voice };
})();
