/* From the film's own scene data (made for "Did it pay") to files a phone can load: fewer triangles, whole numbers instead of
   floats, movement kept a few times a second. Writes ../public/meshloop/w/. FILM=/path/to/films/launch node data.mjs */
import fs from 'node:fs'; import os from 'node:os'
import path from 'node:path'; import zlib from 'node:zlib'; import { spawnSync } from 'node:child_process'
import { MeshoptEncoder as E, MeshoptSimplifier as S } from 'meshoptimizer'
await E.ready; await S.ready; S.useExperimentalFeatures = true
const FILM = process.env.FILM || path.join(os.homedir(), 'personal/films/launch'), D = `${FILM}/three/data`, OUT = path.resolve(import.meta.dirname, '../public/meshloop/w'); fs.mkdirSync(OUT, { recursive: true })
const SHOTS = 's15 s1 s2 s2b s3 s3b s4 s5 s8 s9 s10 s11 s11b s12 s12b s14 s6 s6b s6c s7 s7b'.split(' ')
const HZ = { s14: 10, s7: 10, s7b: 10 }                     // how often a movement is kept, a second (20 when not named)
const f16 = v => { const f = new Float32Array([v]), x = new Uint32Array(f.buffer)[0], s = (x >> 16) & 0x8000, e = ((x >> 23) & 255) - 112, m = (x >> 13) & 1023; return e <= 0 ? s : e > 30 ? s | 0x7bff : s | (e << 10) | m }
const gz = b => zlib.gzipSync(b, { level: 9 }), save = (n, b) => { fs.writeFileSync(`${OUT}/${n}`, b); return b.length }
class Blob_ { p = []; n = 0; put(a) { const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength), o = this.n; this.p.push(b); this.n += b.length; const pad = -this.n & 3; if (pad) { this.p.push(Buffer.alloc(pad)); this.n += pad } return o } }
/** triangles in an order that packs well and draws fast */
const neat = ix => { const x = Uint32Array.from(ix); return x }
/** head (JSON), then the bytes; packed together */
const box = (n, head, blob) => { const h = Buffer.from(JSON.stringify(head)), pad = Buffer.alloc(-h.length & 3, 32), len = Buffer.alloc(4); len.writeUInt32LE(h.length + pad.length); return save(n, gz(Buffer.concat([len, h, pad, ...blob.p]))) }
/** values that change slowly pack best as differences in time, low and high bytes apart */
function track(rows, w, lo, k, bits = 16) { const n = rows.length, q = new Uint16Array(n * w); for (let i = 0; i < n; i++) for (let j = 0; j < w; j++) q[j * n + i] = Math.max(0, Math.min(2 ** bits - 1, Math.round((rows[i][j] - lo[j]) * k[j]))); for (let j = 0; j < w; j++) for (let i = n - 1; i > 0; i--) q[j * n + i] = (q[j * n + i] - q[j * n + i - 1]) & 65535; return q }

// ---- shapes
const docs = Object.fromEntries(SHOTS.map(s => [s, JSON.parse(fs.readFileSync(`${D}/${s}.json`))])), geo = {}
for (const d of Object.values(docs)) for (const o of [...d.objs.map(o => o.geo), ...Object.keys(d.inst)]) { const g = d.geo[o]; (geo[g.h] ||= { ...g, key: o }) }
function goal(key, n) {   // [close, far] triangles, and how wrong each may be
  if (key.includes('CrowdBodyFar')) return [760, 170, .05, .2]; if (key.includes('CrowdArmFar')) return [90, 40, .1, .25]; if (key.includes('CrowdBody')) return [5000, 300, .012, .15]; if (key.includes('CrowdArm')) return [1200, 80, .012, .15]
  if (key.startsWith('FONT') || key.startsWith('CURVE')) return [n, Math.max(200, n * .4), .0004, .01]
  return n < 700 ? [n, n < 250 ? n : n * .5, 0, .02] : [Math.max(700, n * .15), Math.max(150, n * .028), .006, .05]
}
const GB = new Blob_(), GH = {}; let tri = [0, 0, 0]
for (const [h, g] of Object.entries(geo)) {
  const b = fs.readFileSync(`${D}/g/${h}.bin`), f = b.buffer.slice(b.byteOffset, b.byteOffset + b.length), P = new Float32Array(f, 0, g.n * 3), N = new Float32Array(f, g.n * 12, g.n * 3), U = g.uv ? new Float32Array(f, g.n * 24, g.n * 2) : null, I = new Uint32Array(f, g.n * (g.uv ? 32 : 24), g.count)
  const T = g.count / 3, [a, c, ea, ec] = goal(g.key, T), keep = a >= T * .97 && c >= T * .97, V = [[], [], []], map = new Map()   // V: the corners still used
  const corner = (p, n, t) => { const k = p.map(v => Math.round(v * 2e5)) + '|' + n.map(v => Math.round(v * 60)) + (t ? '|' + t.map(v => Math.round(v * 4096)) : ''); let i = map.get(k); if (i === undefined) { map.set(k, i = map.size); V[0].push(...p); V[1].push(...n); if (t) V[2].push(...t) } return i }
  const as = ix => Uint32Array.from(ix, v => corner([...P.subarray(v * 3, v * 3 + 3)], [...N.subarray(v * 3, v * 3 + 3)], U && [...U.subarray(v * 2, v * 2 + 2)])); let idx
  if (keep || U || g.key.startsWith('FONT')) { const at = new Float32Array(g.n * (U ? 5 : 3)); for (let i = 0; i < g.n; i++) { at.set(N.subarray(i * 3, i * 3 + 3), i * (U ? 5 : 3)); if (U) at.set(U.subarray(i * 2, i * 2 + 2), i * 5 + 3) }
    const cut = (ix, want, err) => { if (want >= ix.length / 3 * .97) return ix; const r = S.simplifyWithAttributes(ix, P, 3, at, U ? 5 : 3, U ? [.1, .1, .1, .6, .6] : [.1, .1, .1], null, Math.max(3, Math.floor(want) * 3), err, g.groups.length > 1 ? ['LockBorder'] : [])[0]; return r.length ? r : ix }
    idx = g.groups.map(([s, n]) => { const ix = I.subarray(s, s + n), hi = cut(ix, a * n / g.count, ea), lo = cut(hi, c * n / g.count, ec); return [as(hi), as(lo)] }) }
  else {   // hard edges hold every corner apart: join by place, take triangles away, then find the shading again from the angles between faces
    const place = new Map(), W = [], w = new Uint32Array(g.n); for (let i = 0; i < g.n; i++) { const p = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], k = p.map(v => Math.round(v * 2e4)).join(); let j = place.get(k); if (j === undefined) { place.set(k, j = place.size); W.push(...p) } w[i] = j }
    const Q = Float32Array.from(W), cut = (ix, want, err) => { const clean = []; for (let i = 0; i < ix.length; i += 3) if (ix[i] !== ix[i + 1] && ix[i + 1] !== ix[i + 2] && ix[i] !== ix[i + 2]) clean.push(ix[i], ix[i + 1], ix[i + 2]); const r = S.simplify(Uint32Array.from(clean), Q, 3, Math.max(3, Math.floor(want) * 3), err, g.groups.length > 1 ? ['LockBorder'] : [])[0]; return r.length ? r : Uint32Array.from(clean) }
    const lit = (ix, crease) => { const m = ix.length / 3, fn = new Float32Array(m * 3), near = new Map(); for (let t = 0; t < m; t++) { const [i, j, k] = [ix[t * 3], ix[t * 3 + 1], ix[t * 3 + 2]].map(v => v * 3), e = [Q[j] - Q[i], Q[j + 1] - Q[i + 1], Q[j + 2] - Q[i + 2]], f = [Q[k] - Q[i], Q[k + 1] - Q[i + 1], Q[k + 2] - Q[i + 2]]; fn.set([e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], t * 3); for (const v of [i, j, k]) { let L = near.get(v / 3); if (!L) near.set(v / 3, L = []); L.push(t) } }
      const o = new Uint32Array(ix.length); for (let t = 0; t < m; t++) { const x = fn[t * 3], y = fn[t * 3 + 1], z = fn[t * 3 + 2], l = Math.hypot(x, y, z) || 1; for (let c = 0; c < 3; c++) { const v = ix[t * 3 + c]; let r = [0, 0, 0]; for (const u of near.get(v)) { const a = fn[u * 3], b = fn[u * 3 + 1], d = fn[u * 3 + 2], q = Math.hypot(a, b, d) || 1; if ((a * x + b * y + d * z) / q / l > crease) r = [r[0] + a, r[1] + b, r[2] + d] } const q = Math.hypot(...r) || 1; o[t * 3 + c] = corner([Q[v * 3], Q[v * 3 + 1], Q[v * 3 + 2]], r.map(k => k / q)) } } return o }
    idx = g.groups.map(([s, n]) => { const ix = Uint32Array.from(I.subarray(s, s + n), v => w[v]), hi = cut(ix, a * n / g.count, ea), lo = cut(hi, c * n / g.count, ec); return [lit(hi, .8), lit(lo, .6)] }) }
  const n = map.size
  const lo = [1e9, 1e9, 1e9], top = [-1e9, -1e9, -1e9]; for (let i = 0; i < n * 3; i++) { lo[i % 3] = Math.min(lo[i % 3], V[0][i]); top[i % 3] = Math.max(top[i % 3], V[0][i]) } const sz = top.map((x, j) => Math.max(1e-6, x - lo[j]))
  if (n > 20000) console.log('  large', g.key.slice(0, 50), Math.round(T), '->', idx.map(([a]) => a.length / 3).reduce((a, b) => a + b), idx.map(([, b]) => b.length / 3).reduce((a, b) => a + b))
  const p = new Uint16Array(n * 4), q = new Int8Array(n * 4), u = U ? new Uint16Array(n * 2) : null; for (let i = 0; i < n; i++) { for (let j = 0; j < 3; j++) { p[i * 4 + j] = Math.round((V[0][i * 3 + j] - lo[j]) / sz[j] * 65535); q[i * 4 + j] = Math.round(V[1][i * 3 + j] * 127) } if (U) { u[i * 2] = f16(V[2][i * 2]); u[i * 2 + 1] = f16(V[2][i * 2 + 1]) } }
  const vb = (x, st) => { const e = E.encodeVertexBuffer(new Uint8Array(x.buffer), n, st); return [GB.put(e), e.length] }, ib = x => { const w = x.length; if (!w) return [0, 0, 0]; const e = E.encodeIndexSequence(new Uint8Array(x.buffer), w, 4); return [GB.put(e), e.length, w] }
  GH[h] = { n, lo, sz, p: vb(p, 8), q: vb(q, 4), ...(u ? { u: vb(u, 4) } : {}), g: idx.map(([a, b]) => [ib(a), a.length === b.length ? 0 : ib(b)]) }
  tri[0] += T; for (const [a, b] of idx) { tri[1] += a.length / 3; tri[2] += b.length / 3 }
}
console.log('shapes', Object.keys(GH).length, 'triangles', tri.map(Math.round).join(' -> '), (box('shapes.bin', GH, GB) / 1e6).toFixed(2), 'MB')

// ---- what stands where, in each shot
let total = 0
for (const s of SHOTS) {
  const d = docs[s], bb = fs.readFileSync(`${D}/${s}.bin`), F = new Float32Array(bb.buffer.slice(bb.byteOffset, bb.byteOffset + (bb.length & ~3))), step = Math.round(60 / (HZ[s] || 20)), n = d.frames + 1, at = []; for (let i = 0; i < n - 1; i += step) at.push(i); at.push(n - 1)
  const B = new Blob_(), keys = [], kid = {}, r5 = v => +v.toFixed(5), k_ = k => kid[k] ??= keys.push({ h: d.geo[k].h, m: d.geo[k].groups.map(g => g[2]) }) - 1
  const objs = d.objs.map(o => { const x = { g: k_(o.geo) }; if (o.name.startsWith('t_')) x.t = 1; if (o.hide) x.hide = o.hide
    if (o.m) x.m = [0, 1, 2, 4, 5, 6, 8, 9, 10, 12, 13, 14].map(i => r5(o.m[i]))
    else { if (o.p16 !== undefined) throw new Error('matrix track ' + o.name); const rows = at.map(i => Array.from(F.subarray(o.p / 4 + i * 7, o.p / 4 + i * 7 + 7))), lo = [0, 1, 2].map(j => Math.min(...rows.map(r => r[j]))), hi = [0, 1, 2].map(j => Math.max(...rows.map(r => r[j]))), sz = hi.map((v, j) => Math.max(1e-6, v - lo[j]))
      x.p = B.put(track(rows, 7, [...lo, -1, -1, -1, -1], [...sz.map(v => 65535 / v), 32767, 32767, 32767, 32767])); x.lo = lo.map(r5); x.sz = sz.map(v => +v.toPrecision(6)); x.s = o.s.map(r5) }
    if (o.c !== undefined) { if (typeof o.c === 'number') x.c = B.put(track(at.map(i => Array.from(F.subarray(o.c / 4 + i * 4, o.c / 4 + i * 4 + 4))), 4, [0, 0, 0, 0], [255, 255, 255, 255], 8)); else x.c = o.c.map(v => +v.toFixed(3)) } return x })
  const inst = Object.entries(d.inst).map(([k, [o, c]]) => { const m = new Float32Array(c * 12); for (let i = 0; i < c; i++) [0, 1, 2, 4, 5, 6, 8, 9, 10, 12, 13, 14].forEach((j, q) => m[q * c + i] = Math.round(F[o / 4 + i * 16 + j] * 1e4) / 1e4); return { g: k_(k), n: c, m: B.put(m) } })
  const cam = []; for (let i = 0; i < n; i += 2) cam.push(d.cam[Math.min(i, d.cam.length - 1)]); cam.push(d.cam.at(-1))
  const anim = Object.fromEntries(Object.entries(d.anim).map(([k, r]) => { const w = r[0].length, rows = at.map(i => r[Math.min(i, r.length - 1)].map(v => Math.min(v, 1e9))); return [k, { w, o: B.put(Float32Array.from(rows.flat())) }] }))
  const one = L => L.length > 1 ? at.map(i => r5(L[Math.min(i, L.length - 1)])) : L, used = new Set(keys.flatMap(k => k.m))
  const head = { shot: s, t0: d.t0, frames: d.frames, step, n: at.length, water: d.water, keys, objs, inst, cam: { o: B.put(Float32Array.from(cam.flat())), n: cam.length }, anim, mats: Object.fromEntries(Object.entries(d.mats).filter(([k]) => used.has(k))), sky: { ...d.sky, strength: one(d.sky.strength), turn: one(d.sky.turn) }, bloom: d.bloom, lamps: d.lamps.map(l => ({ kind: l.kind, m: l.m.map(r5), w: l.w, h: l.h, r: l.r, power: one(l.power), color: l.color.map(r5) })) }
  const z = box(`${s}.bin`, head, B); total += z; console.log(s, objs.length, 'things', at.length, 'moments', (z / 1e3).toFixed(0), 'KB')
}
console.log('shots', (total / 1e6).toFixed(2), 'MB')
spawnSync(process.env.PYTHON || 'python3', [path.join(import.meta.dirname, 'pictures.py'), FILM, OUT], { stdio: 'inherit' })
