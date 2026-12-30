"""The sky, the colour table and the surfaces, small enough for a page. Called by data.mjs: pictures.py <film folder> <out>
sky.bin: the dusk sky above the horizon as a small smooth base (half floats); sky.webp: how far each point is from that base, so no bands show."""
import sys, os, json, gzip, numpy as np
from PIL import Image
F, O = sys.argv[1:3]; D = F + "/three/data"; J = json.load(open(D + "/s1.json"))["sky"]
W, H = 4096, 2048
s = np.fromfile(f"{D}/{J['file']}.bin", np.float16).reshape(H, W, 4)[H // 2:, :, :3].astype(np.float32)      # row 0 = horizon
v = s.max(2, keepdims=True); mn = s.min(2, keepdims=True); sat = np.where(v > 0, (v - mn) / np.maximum(v, 1e-9), 0); k = np.where(sat > 0, np.minimum(1, sat * J["sat"]) / np.maximum(sat, 1e-9), 1)
s = np.maximum(0, v - (v - s) * k) ** J["gamma"] * np.array(J["tint"], np.float32)
s = s.reshape(H // 4, 2, W // 2, 2, 3).mean((1, 3)); h, w = s.shape[:2]; L = np.log2(s + 1e-4)
bh, bw = h // 16, w // 16; b = L.reshape(bh, 16, bw, 16, 3).mean((1, 3))
def up(b):      # the same straight-line reading the graphics card does; it wraps round sideways
    y = np.clip((np.arange(h) + .5) / 16 - .5, 0, bh - 1); x = (np.arange(w) + .5) / 16 - .5; y0 = np.floor(y).astype(int); y1 = np.minimum(bh - 1, y0 + 1); x0 = np.floor(x).astype(int); u = (y - y0)[:, None, None]; t = (x - x0)[None, :, None]
    return (b[y0][:, x0 % bw] * (1 - t) + b[y0][:, (x0 + 1) % bw] * t) * (1 - u) + (b[y1][:, x0 % bw] * (1 - t) + b[y1][:, (x0 + 1) % bw] * t) * u
d = L - up(b); print("sky", s.shape, "brightest", s.max(), "detail stops", np.percentile(d, [0.05, 99.95]))
q = np.clip(d / 3 + .5, 0, 1); Image.fromarray((q * 255 + np.random.default_rng(1).uniform(0, 1, q.shape)).clip(0, 255).astype(np.uint8)).save(O + "/sky.webp", quality=88, method=6)
open(O + "/sky.bin", "wb").write(gzip.compress(np.dstack([b, np.zeros((bh, bw, 1), np.float32)]).astype(np.float16).tobytes(), 9))
# how much light each part of the sky gives, for the sun and the glow (the page does not have to work it out)
el = (np.arange(h) + .5) / h * np.pi / 2; az = -((np.arange(w) + .5) / w - .5) * 2 * np.pi; dO = np.cos(el)[:, None] * (np.pi / 2 / h) * (2 * np.pi / w); lum = (s @ np.array([.3, .5, .2])) * dO; S = lum.sum()
dirs = np.stack([np.cos(el)[:, None] * np.cos(az), np.cos(el)[:, None] * np.sin(az), np.repeat(np.sin(el)[:, None], w, 1)], 2)
def cluster(n):
    c = np.array([[np.cos(a) * .8, np.sin(a) * .8, .6] for a in np.linspace(0, 2 * np.pi, n, endpoint=False)]); y = dirs[::8, ::8].reshape(-1, 3); m = lum.reshape(h // 8, 8, w // 8, 8).sum((1, 3)).ravel(); col = (s * dO[..., None]).reshape(h // 8, 8, w // 8, 8, 3).sum((1, 3)).reshape(-1, 3)
    for _ in range(60):
        a = (y @ c.T).argmax(1); c = np.array([(y[a == i] * m[a == i, None]).sum(0) for i in range(n)]); c /= np.linalg.norm(c, axis=1, keepdims=True)
    return [dict(d=[round(float(x), 4) for x in c[i]], c=[round(float(x), 5) for x in col[a == i].sum(0)]) for i in range(n)]
json.dump(dict(S=float(S), suns=cluster(3), mean=[float(x) for x in s.mean((0, 1))]), open(O + "/sky.json", "w")); print(open(O + "/sky.json").read())
l = np.fromfile(D + "/lut.bin", np.float32).reshape(64, 64, 64, 4)[..., :3]; i = np.linspace(0, 63, 33); a = np.floor(i).astype(int).clip(0, 62); t = i - a
for ax in range(3):
    sh = [1] * 4; sh[ax] = 33; l = np.take(l, a, ax) * (1 - t.reshape(sh)) + np.take(l, a + 1, ax) * t.reshape(sh)
q = np.clip(l, 0, 1); open(O + "/lut.bin", "wb").write(gzip.compress((np.concatenate([q, np.ones(q.shape[:3] + (1,))], 3)).astype(np.float16).tobytes(), 9))
want = {}
for f in os.listdir(D):
    if f.endswith(".json") and f[:-5] in "s15 s1 s2 s2b s3 s3b s4 s5 s8 s9 s10 s11 s11b s12 s12b s14 s6 s6b s6c s7 s7b".split():
        for m in json.load(open(f"{D}/{f}"))["mats"].values():
            if m.get("scan"): n = m["scan"]["folder"]; want[n + "-diff"] = (f"{F}/assets/ph/{n}/diff.jpg", 1024); want[n + "-rough"] = (f"{F}/assets/ph/{n}/rough.jpg", 512)
            for k in ("map", "roughMap", "metalMap", "normalMap", "alphaMap"):
                if m.get(k): x = m[k]["file"].replace(".exr", ".png"); want[os.path.splitext(x)[0]] = (f"{D}/tex/{x}", 1024 if k in ("map", "normalMap") else 512)
            for x in m.get("screens", []): want[os.path.splitext(x)[0]] = (f"{D}/tex/{x}", 1100)
t = 0
for n, (p, z) in want.items():
    im = Image.open(p); im = im.convert("RGBA" if im.mode in ("RGBA", "LA", "P") else "RGB"); im.thumbnail((z, z), Image.LANCZOS); im.save(f"{O}/{n}.webp", quality=82, method=5); t += os.path.getsize(f"{O}/{n}.webp")
print(len(want), "pictures", round(t / 1e6, 2), "MB;", {f: os.path.getsize(f"{O}/{f}") // 1000 for f in ("sky.webp", "sky.bin", "lut.bin")})
