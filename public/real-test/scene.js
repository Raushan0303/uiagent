/* The picture of /real-test, in the cut paper of the front page (meshloop/paper.js). It knows no story: it is given events, each with
   its second, and draws what is true at a second. What the events say (process numbers, log lines, charges) comes from a run. */
window.realScene = (() => {
  const { TAU, clamp, mix, seg, io, out, inn, spring, rnd, C, grain, box, ring, sv, Bit, once, print, robot, coin, pencil, poker, torn, wanted } = window.paper;
  const $ = (i) => document.getElementById(i), cv = $("c"), g = cv.getContext("2d"), still = matchMedia("(prefers-reduced-motion:reduce)").matches;
  const wind = (c) => c * 3.2, breath = (c) => Math.sin(c * 2.4) * 1.6, blink = (c, f = "open") => c % 3.9 < .12 ? "shut" : f, pop = (t, at) => spring((t - at) * 1.7);

  /* ---- pieces ---- */
  const chip = (t, { s = 27, col = C.ink, fg = C.white, pad = 14, r = 9, lift = 4 } = {}) => once(`ch${t}|${s}|${col}|${fg}`, () => { const w = paper.set(t, s, 700, -.02).w + pad * 2, h = s * 1.7, b = new Bit([-w / 2, -h / 2, w, h], [[box(-w / 2, -h / 2, w, h, r), col], print(t, s, 0, s * .35, { col: fg, track: -.02 })], lift, 1.2); b.w = w; return b; });
  const lamp = () => once("lamp", () => new Bit([-62, -150, 124, 156], [[sv("M-20-10L-34-74 8-116"), C.ink, { line: 9 }], [ring(-34, -74, 9), C.ink], [sv("M-6-142L46-104Q30-74 4-84-20-94-18-122Z"), C.hot], [sv("M4-84Q30-74 46-104L58-92Q46-62 14-72Z"), C.white], [box(-50, -14, 66, 16, 7), C.ink]], 7, 1.2));
  const receipt = () => once("receipt", () => new Bit([-58, -74, 116, 148], [[sv("M-52-68H52V66l-13-9-13 9-13-9-13 9-13-9-13 9-13-9-13 9Z"), C.white], print("receipt", 27, 0, -36), [sv("M-36-16H36M-36 2H20"), "#d9c3b6", { line: 8 }], print("$42", 32, 0, 42)], 7, 1.2));
  const note = (t) => once("note" + t, () => new Bit([-66, -56, 132, 112], [[box(-62, -52, 124, 104, 8), C.white], print("log", 24, -46, -24, { left: 1, col: C.hot }), [sv("M-46-13H46"), C.ink, { line: 3.5, cap: "butt" }], ...t.split("|").map((l, i, a) => print(l, 25, 0, a.length > 1 ? 13 + i * 26 : 25))], 7, 1.2));
  const bank = () => once("bank", () => new Bit([-170, -400, 340, 420], [[sv("M-160-250L0-392 160-250V-214H-160Z"), C.ink], [box(-138, -214, 276, 230, 4), C.ink], ...[-98, -34, 30, 94].map((x) => [box(x - 17, -200, 34, 170, 4), C.white]), [box(-150, -30, 300, 44, 5), C.white], [ring(0, -290, 32), C.hot], print("$", 44, 0, -274, { col: C.white })], 11, 1));
  const burst = () => once("burst", () => { const star = (r, q) => { const p = new Path2D(); for (let i = 0; i < 22; i++) { const a = i / 22 * TAU, l = r * (i % 2 ? .62 : 1) * (.86 + .26 * rnd(i, q)); p[i ? "lineTo" : "moveTo"](Math.cos(a) * l, Math.sin(a) * l); } p.closePath(); return p; }; return new Bit([-120, -120, 240, 240], [[star(108, 1), C.ink], [star(84, 1), C.white], [star(46, 2), C.hot]], 7, 1); });
  const LW = 420, LH = 408, ROW = 46;
  const sheet = () => once("logsheet", () => { let d = `M${-LW / 2} 0H${LW / 2}V${LH - 14}`; for (let i = 13; i >= 0; i--) d += `L${-LW / 2 + i * LW / 14 + 15} ${LH - (i % 2 ? 2 : 14)}L${-LW / 2 + i * LW / 14} ${LH - 14}`; return new Bit([-LW / 2, 0, LW, LH], [[sv(d + "Z"), C.white], print("its log", 32, 22 - LW / 2, 42, { left: 1 }), [sv(`M${22 - LW / 2} 60H${LW / 2 - 22}`), C.ink, { line: 4.5, cap: "butt" }]], 10, 1.1); });
  const nolog = () => once("nolog", () => new Bit([-LW / 2, 0, LW, LH], [[box(6 - LW / 2, 6, LW - 12, LH - 12, 16), "#fffaf34d"], print("no log", 58, 0, LH / 2 + 16)], 0));
  const row = (n, t, tone) => once(`row${n}|${t}|${tone}`, () => new Bit([-LW / 2, -34, LW, 46], [...(tone === "hot" ? [[box(8 - LW / 2, -31, LW - 16, 42, 7), C.hot]] : []), print(n, 21, 24 - LW / 2, 0, { left: 1, col: tone === "hot" ? C.white : "#a0745f", track: 0 }), print(t, 31, 66 - LW / 2, 0, { left: 1, col: tone === "hot" ? C.white : C.ink })], 0, 1.2));
  const died = (t) => once("died" + t, () => new Bit([-LW / 2, -34, LW, 46], [[sv(`M${20 - LW / 2}-10H${LW / 2 - 20}`), "#a92508", { line: 5, cap: "butt" }], [box(-paper.set(t, 25, 700, -.02).w / 2 - 12, -31, paper.set(t, 25, 700, -.02).w + 24, 42, 8), "#a92508"], print(t, 25, 0, -1, { col: C.white, track: -.02 })], 0, 1.2));
  const BW = 212, BH = 176, book = () => once("book", () => new Bit([-BW / 2, 0, BW, BH], [[box(-BW / 2, 0, BW, BH, 9), C.white], print("bank’s ledger", 25, 16 - BW / 2, 34, { left: 1 }), [sv(`M${16 - BW / 2} 49H${BW / 2 - 16}`), C.ink, { line: 4, cap: "butt" }]], 9, 1.3));
  const charge = (pid, two) => once(`charge${pid}|${two}`, () => new Bit([-BW / 2, -40, BW, 54], [...(two ? [[box(7 - BW / 2, -38, BW - 14, 50, 7), C.hot]] : []), print("$42", 42, 16 - BW / 2, 2, { left: 1, col: two ? C.white : C.ink }), print("by " + pid, 22, BW / 2 - 16 - paper.set("by " + pid, 22, 700, -.035).w, 0, { left: 1, col: two ? C.white : "#a0745f" })], 0, 1.3));
  const bubble = (t) => once("bu" + t, () => { const w = paper.set(t, 32, 700, -.035).w + 40; return new Bit([-w / 2, -32, w, 78], [[sv(`M${-w / 2 + 12}-30H${w / 2 - 12}q12 0 12 12V16q0 12-12 12H14L0 44-6 28H${-w / 2 + 12}q-12 0-12-12V-18q0-12 12-12Z`), C.white], print(t, 32, 0, 10)], 6, 1.2); });
  const dot = (i) => once("dot" + i, () => new Bit([-13, -13, 26, 26], [[ring(0, 0, 11), i ? C.ink : C.white]], 3, 1.2));

  /* ---- where things stand ---- */
  let V = {}, P = {}, k = 1, dpr = 1, bg = null;
  function size() {
    const w = innerWidth, h = cv.parentElement.clientHeight || innerHeight; dpr = Math.min(2, devicePixelRatio || 1, Math.sqrt(4.2e6 / (w * h))); cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    const wide = w / h > 1.1, u = wide ? Math.min(w / 1300, h / 900) : Math.min(w / 390, h / 844); k = dpr * u; g.k = g.u = k; const W = w / u, H = h / u, cx = W / 2, gy = H - (wide ? 152 : 128); V = { W, H, wide, cx, gy, u };
    P = wide ? { bot: cx - 440, s: .92, log: [cx + 6, gy - 508, .98], book: [cx + 456, gy - 470, 1.2], bank: [cx + 456, .56], lamp: (i) => [cx + 44 + i * 100, gy - 2, .86], text: 1, big: 1.9 }
      : { bot: cx - 122, s: .5, log: [cx - 66, 202, Math.min(.55, (gy - 468) / LH)], book: [cx + 124, 202, .58], bank: [cx + 124, .4], lamp: (i) => [cx + 8 + i * 48, gy - 170, .42], shelf: 1, text: .62, big: 1.1 };
    document.documentElement.style.setProperty("--u", u + "px"); document.body.classList.toggle("wide", wide);
    const at = (e, x, y) => { e.style.left = x * u + "px"; e.style.top = y * u + "px"; }; at($("answer"), wide ? cx - 190 : cx + 4, wide ? gy - 66 : gy - 100);
    P.piece = (i) => wide ? [cx + (i - 2) * 252, gy - 345] : [cx - 136, 226 + i * (gy - 258) / 4]; P.gap = (i) => { const a = P.piece(i), b = P.piece(i + 1); return [(a[0] + b[0]) / 2 + (wide ? 0 : 114), (a[1] + b[1]) / 2]; };
    document.querySelectorAll("[data-moment]").forEach((b, i) => at(b, ...P.gap(i)));
    bg = document.createElement("canvas"); bg.width = cv.width; bg.height = cv.height; const q = bg.getContext("2d"), s = q.createLinearGradient(0, 0, bg.width * .8, bg.height); s.addColorStop(0, C.sky[0]); s.addColorStop(1, C.sky[1]); q.fillStyle = s; q.fillRect(0, 0, bg.width, bg.height); const p = q.createPattern(grain, "repeat"); p.setTransform(new DOMMatrix().scale(Math.max(.6, k * .8))); q.fillStyle = p; q.fillRect(0, 0, bg.width, bg.height);
  }

  /* ---- what is true at t ---- */
  let E = [], end = 0;
  const NONE = { bots: [], rows: [], charges: [], lamps: [], coins: [], kill: null, ask: null, point: null, read: null, sent: null, reset: null, nolog: false };
  function state(t) {
    let s = { ...NONE, bots: [], rows: [], charges: [], lamps: [], coins: [] };
    for (const e of E) {
      if (e.do === "kill" && t > e.t - .6) { s.kill = e; if (t < e.t) continue; } else if (e.t > t) continue; const b = s.bots.at(-1);
      if (e.do === "clear") s = { ...NONE, bots: s.bots, rows: [], charges: [], lamps: [], coins: [], nolog: e.nolog, reset: { ...e, rows: s.rows, charges: s.charges, lamps: s.lamps, was: s.nolog } };
      else if (e.do === "enter") s.bots.push({ ...e }); else if (e.do === "pid") b.pid = e.pid; else if (e.do === "kill") b.dead = e; else if (e.do === "sink") b.gone = e.t; else if (e.do === "leave") b.left = e.t; else if (e.do === "glad") b.glad = e.t;
      else if (e.do === "row") s.rows.push(e); else if (e.do === "charge") s.charges.push(e); else if (e.do === "lamp") s.lamps.push(e); else if (e.do === "coin") s.coins.push(e); else if (e.do) s[e.do] = e.off ? null : e;
    } return s;
  }

  /* ---- drawing ---- */
  function sea(id, y, col, amp, len, seed, sway, c) { torn(id, V.W + 90, 400, col, amp, len, seed).draw(g, V.W / 2 + Math.sin(c * sway + seed) * 30, V.gy + y + Math.sin(c * .7 + seed * 2) * 3); }
  const back = (c) => { g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.drawImage(bg, 0, 0); g.setTransform(k, 0, 0, k, 0, 0); sea("b1", -96, C.back[0], 20, 210, 1, .21, c); sea("b2", -36, C.back[1], 16, 170, 2.6, .28, c); };
  const front = (c) => { sea("f1", V.wide ? 2 : -6, C.front[0], V.wide ? 8 : 5, 150, .6, .36, c); sea("f2", V.wide ? 46 : 14, C.front[1], V.wide ? 10 : 5, 130, 3.4, .44, c); };
  function bot(b, i, t, c, s, last) {
    const a = t - b.t, come = io(seg(a, 0, .85)), dead = b.dead, x0 = P.bot, off = -160 - P.s * 120; let x = mix(off, x0, come), y = V.gy, walk = come * (x0 - off) / (P.s * 100), go = come < 1 ? 1 : 0, r = 0, face = blink(c + i), arm, arm2, nod = 0, key = wind(c + i), flip = 0;
    if (b.left != null) { const q = io(seg(t, b.left, b.left + .7)); if (q >= 1) return; x = mix(x0, off, q); go = 1; walk = q * 4; flip = 1; }
    if (dead) { const d = t - dead.t, f = inn(seg(d, 0, .42)); r = f * (Math.PI / 2 - .1) - (d > .42 ? Math.sin((d - .42) * 9) * .07 * Math.exp(-(d - .42) * 3.4) : 0); y -= 84 * P.s * f; face = "dead"; key = null; go = 0; arm = [mix(.3, 1.7, f), .4]; arm2 = [mix(.2, 1.3, f), .3]; if (b.gone != null) { const q = inn(seg(t, b.gone, b.gone + .6)); if (q >= 1) return; y += q * 330 * P.s + q * 60; } }
    else if (b.left == null) {
      const w = s.rows.findLast((e) => !e.died && t - e.t < .7 && e.t > b.t), co = s.coins.findLast((e) => t - e.t < .5), rd = s.read && t < s.read.t + s.read.long;
      if (w) { arm = [1.55, .15]; arm2 = [.5, .3]; } else if (co) arm = [1.6 + .4 * Math.sin(seg(t, co.t, co.t + .5) * Math.PI), .1]; else if (rd) { nod = -.08 + .16 * seg(t, s.read.t, s.read.t + s.read.long); arm = [1.2, .5]; } else if (s.ask && last) { arm = [1.45, .15]; nod = Math.sin(c * 1.8) * .03; } else if (s.sent && t - s.sent.t < .6) arm = [1.7, .1];
      if (b.glad != null && t > b.glad) { face = "glad"; y -= Math.abs(Math.sin((t - b.glad) * 7)) * 16 * P.s * Math.exp(-(t - b.glad) * 1.6); }
    }
    robot(g, x, y, P.s, { dark: b.who % 2, r, key, walk, go, face, arm, arm2, nod, flip, breath: dead ? 0 : breath(c) });
  }
  function tags(b, t) {   // under each robot: which process it is
    if (b.gone != null && t > b.gone || b.left != null && t > b.left + .1) return; const y = V.gy + (V.wide ? 34 : 27), z = P.text, d = b.dead && t - b.dead.t; const x = P.bot + (V.wide ? 0 : 8);
    if (d > .5) chip(`process ${b.pid}: exit code ${b.dead.code}`, { col: "#a92508" }).draw(g, V.wide ? x + 90 : x + 58, y, 0, z * pop(d, .5)); else if (b.pid && t - b.t > .5) chip(`process ${b.pid}`).draw(g, x, y, 0, z * pop(t, Math.max(b.t + .5, b.known || 0)));
  }
  function papers(s, t) {
    const [lx, ly, lz] = P.log, [kx, ky, kz] = P.book, rs = s.reset, q = rs ? seg(t, rs.t, rs.t + .7) : 1;
    const log = (rows, tone) => { sheet().draw(g); rows.forEach((e, i) => { const f = seg(t, e.t, e.t + (e.died ? .15 : .45)), y = 98 + i * ROW; if (f <= 0) return; const now = tone && s.read && t < s.read.t + s.read.long && Math.floor((t - s.read.t) / s.read.long * rows.length) === i; g.save(); if (f < 1) { g.beginPath(); g.rect(-LW / 2, y - 40, LW * f, 56); g.clip(); } if (now) once("mark", () => new Bit([-LW / 2, -34, LW, 46], [[box(8 - LW / 2, -31, LW - 16, 42, 7), C.pale]], 0)).draw(g, 0, y); (e.died ? died(e.text) : row(String(e.n), e.text, e.hot != null && t > e.hot ? "hot" : "")).draw(g, 0, y); g.restore(); }); };
    g.save(); g.translate(lx, ly); g.scale(lz, lz); if (q < 1 || !s.nolog) { g.save(); if (rs && !rs.was) { g.translate(0, inn(q) * 900); g.rotate(q * .35); } if (!rs || !rs.was && q < 1) log(rs ? rs.rows : s.rows, 1); g.restore(); } if (rs) { if (s.nolog) nolog().draw(g, 0, 0, 0, spring(q * 1.4)); else { g.save(); g.translate(0, -(1 - out(q)) * 700); log(s.rows, 1); g.restore(); } } g.restore();
    const list = rs && q < .5 ? rs.charges : s.charges; bank().draw(g, P.bank[0], V.gy, 0, P.bank[1] * (1 + .05 * Math.sin(seg(t, (list.at(-1)?.t ?? -9), (list.at(-1)?.t ?? -9) + .35) * Math.PI))); g.save(); g.translate(kx, ky); g.scale(kz, kz * (rs ? Math.max(.04, Math.abs(Math.cos(q * Math.PI))) : 1)); book().draw(g);
    if (!list.length) once("empty", () => new Bit([-80, -40, 160, 54], [print("no charge", 30, 0, 0, { col: "#b79482" })], 0, 1.3)).draw(g, 0, 118);
    list.forEach((e, i) => charge(e.pid, i > 0).draw(g, 0, 96 + i * 52, 0, pop(t, e.t))); g.restore();
    if (s.count) { const e = s.count, z = pop(t, e.t); once("count" + e.text, () => { const w = paper.set(e.text, 44, 700, -.03).w + 40; return new Bit([-w / 2, -36, w, 72], [[box(-w / 2 + 3, -33, w - 6, 66, 10), e.bad ? C.hot : C.ink], print(e.text, 44, 0, 15, { col: C.white, track: -.03 })], 8, 1.2); }).draw(g, ...(e.lamps ? [P.lamp(0)[0] + (V.wide ? 60 : 26), P.lamp(0)[1] + (V.wide ? -172 : 24)] : [kx - (V.wide ? 0 : 4), ky + BH * kz + (V.wide ? 34 : 22)]), -.05, z * (V.wide ? .95 : .56)); }
    const lamps = rs && q < .5 ? rs.lamps : s.lamps; if (P.shelf && lamps.length) once("shelf", () => new Bit([-70, -4, 140, 10], [[box(-68, -3, 136, 7, 3), C.ink]], 4)).draw(g, P.lamp(0)[0] + 24, P.lamp(0)[1] + 2);
    lamps.forEach((e, i) => { const [x, y, z] = P.lamp(i); lamp().draw(g, x, y, 0, z * pop(t, e.t)); });
  }
  function moving(s, t, c) {
    const w = s.rows.findLast((e) => !e.died), f = w ? seg(t, w.t, w.t + .5) : 1, [lx, ly, lz] = P.log, i = s.rows.indexOf(w);
    if (f > 0 && f < 1) { const x = lx + lz * (66 - LW / 2 + (LW - 120) * f), y = ly + lz * (94 + i * ROW) + Math.sin(t * 40) * 2; pencil().draw(g, x, y, .5, V.wide ? .4 : .25); }
    for (const e of s.coins) { const q = seg(t, e.t, e.t + .8); if (q > 0 && q < 1) { const e2 = io(q), a = [P.bot + 100 * P.s, V.gy - 250 * P.s], b = [P.bank[0], V.gy - 330 * P.bank[1]]; coin(40).draw(g, mix(a[0], b[0], e2), mix(a[1], b[1], e2) - Math.sin(q * Math.PI) * (V.wide ? 170 : 40), q * 5, V.wide ? 1 : .55); } }
    if (s.sent) { const q = seg(t, s.sent.t, s.sent.t + 1.1); if (q < 1) { const e = inn(q); receipt().draw(g, mix(P.bot + 90 * P.s, V.W + 80, e), V.gy - 270 * P.s - Math.sin(q * 2.2) * (V.wide ? 200 : 90), .1 + q * .5, (V.wide ? .8 : .5) * pop(t, s.sent.t)); } }
    if (s.point) { const a = t - s.point.t, u = a < .5 ? out(a / .5) : 1 - io(seg(a, 1.5, 2)), [x, y, z] = P.book; if (u > 0) poker().draw(g, x + BW * z * .1 + (1 - u) * 760, y + (s.charges.length ? 92 : 112) * z + 8, .1, V.wide ? .46 : .27); if (a > .45) chip(s.point.text, { s: 40, col: C.ink }).draw(g, x - (V.wide ? 150 : 40), y + (V.wide ? 118 : 140) * z, -.06, P.text * (V.wide ? 1.1 : .9) * pop(a, .45)); }
    if (s.kill) { const e = s.kill, a = t - e.t, u = a < 0 ? out(seg(a, -.6, -.12)) * .86 + inn(seg(a, -.12, 0)) * .14 : 1 - io(seg(a, .5, 1.1)), z = V.wide ? .62 : .36, x = P.bot - 60 * P.s - (1 - u) * 900 * z, y = V.gy - 255 * P.s; if (u > 0) { poker().draw(g, x, y, .04, -z, z); } if (a > 0 && a < 1.5) chip("kill -9", { s: 40, col: "#a92508" }).draw(g, P.bot + (V.wide ? 0 : 10), V.gy - (V.wide ? 440 : 232), -.05, P.text * (V.wide ? 1.15 : 1) * pop(a, 0) * (1 - seg(a, 1.3, 1.5))); if (a > 0 && a < .4) burst().draw(g, P.bot, V.gy - 270 * P.s, a, P.s * 1.25 * out(a * 2.4) * (1 - seg(a, .25, .4))); }
    if (s.ask) bubble(s.ask.text).draw(g, V.wide ? P.bot + 30 : P.bot + 30, V.gy - (V.wide ? 418 : 246), Math.sin(c * 1.5) * .012, (V.wide ? 1 : .62) * pop(t, s.ask.t));
  }
  let waiting = 0;
  function dots(c) { const x = P.bot + (V.wide ? 10 : 0), y = V.gy - (V.wide ? 420 : 236), z = V.wide ? 1 : .6; for (let i = 0; i < 3; i++) dot(i % 2).draw(g, x + (i - 1) * 36 * z, y - Math.max(0, Math.sin(c * 6 - i * .8)) * 20 * z, 0, z * Math.min(1, waiting * 3)); }
  function play(t, c) { const s = state(t), n = s.bots.length; back(c); papers(s, t); s.bots.forEach((b, i) => bot(b, i, t, c, s, i === n - 1)); moving(s, t, c); front(c); s.bots.forEach((b) => tags(b, t)); if (waiting > .25) dots(c); }

  /* ---- the visitor's turn: the job as a row of things, with a place to die after each ---- */
  const JOB = [[lamp, "reserves the|lamp", 60], [() => note("about to|charge"), "writes “about|to charge”"], [() => coin(56), "charges|$42"], [() => note("charged"), "writes|“charged”"], [receipt, "sends the|receipt"]];
  function pick(c, t) {
    back(c); const w = V.wide, z = w ? 1 : .46;
    for (let i = 0; i < 4; i++) { const a = P.piece(i), b = P.piece(i + 1), n = w ? 12 : 9; for (let j = 0; j <= n; j++) dot(1).draw(g, mix(a[0], b[0], j / n), mix(a[1], b[1], j / n), 0, w ? .42 : .26); }
    JOB.forEach(([f, words, dy = 0], i) => { const [x, y] = P.piece(i), q = pop(t, .1 + i * .07); f().draw(g, x, y + dy * z * q, Math.sin(c * 1.1 + i) * .015, z * q); const l = (w ? words : words.replace("|", " ")).split("|"); l.forEach((s, j) => once("lab" + s, () => { const o = paper.set(s, 27, 700, -.035).w; const b = new Bit([-4, -28, o + 10, 38], [print(s, 27, 0, 0, { left: 1 })], 0, 1.2); b.w = o; return b; }).draw(g, w ? x - once("lab" + s, () => 0).w / 2 : x + 78, y + (w ? 108 + j * 30 : 6), 0, w ? 1 : .68)); });
    const L = V.W + 300, x = w ? (c * 105 + V.W * .3) % L - 150 : V.cx + 146, s = w ? .42 : .4; robot(g, x, V.gy, s, w ? { key: wind(c), walk: c * 105 / (s * 100), go: 1, face: blink(c), dark: Math.floor((c * 105 + V.W * .3) / L) % 2 } : { flip: 1, key: wind(c), breath: breath(c), face: blink(c), arm: [1.5 + .1 * Math.sin(c * 2), .2], nod: -.06 }); front(c);
  }

  /* cut the paper between frames, before it is needed */
  let pile = []; const cut = () => { const b = pile.shift(); if (b) { b.bake(k); setTimeout(cut, 8); } };
  function ahead(from, to) { const was = pile.length, w = waiting; waiting = 1; for (let t = from; t <= to; t += .2) for (const b of wanted(() => play(t, t))) if (!pile.includes(b)) pile.push(b); for (const b of wanted(() => pick(1, 9))) if (!pile.includes(b)) pile.push(b); waiting = w; if (!was && pile.length) setTimeout(cut, 8); }
  return { size, still, play, pick, ahead, state, get V() { return V; }, get P() { return P; }, get end() { return end; }, get events() { return E; }, clear() { E = []; end = 0; }, add(list, long) { const t0 = end; for (const e of list) { E.push({ ...e, t: t0 + e.t, ...(e.hot != null && { hot: t0 + e.hot }) }); } end = t0 + long; return t0; }, mend(f) { E.forEach(f); }, wait(on, dt = 0) { waiting = on ? waiting + dt : 0; } };
})();
