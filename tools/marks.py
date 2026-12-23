# Draws the marks a raid leaves (holes, chips, cracks, blood) and the smoke and flash shapes. Each is a height map, so the gun light catches the edges.
# usage: python marks.py OUT_DIR
import numpy as np, sys, os
from PIL import Image
from scipy.ndimage import gaussian_filter as G
out = sys.argv[1]; os.makedirs(out, exist_ok=True); N = 256; R = np.random.default_rng(7)
yy, xx = np.mgrid[0:N, 0:N]; X = (xx + .5) / N * 2 - 1; Y = (yy + .5) / N * 2 - 1; r = np.hypot(X, Y); th = np.arctan2(Y, X)
def noise(o=5, s=.5, seed=0):
    q = np.random.default_rng(seed); a = np.zeros((N, N)); k = 1.
    for i in range(o):
        n = 4 * 2 ** i; g = q.standard_normal((n, n)); im = np.asarray(Image.fromarray(g.astype(np.float32)).resize((N, N), Image.BICUBIC)); a += im * k; k *= s
    return a / a.std()
def ring(seed, k=9):
    q = np.random.default_rng(seed); a = np.zeros((N, N))
    for i in range(1, k): a += q.standard_normal() / i ** .8 * np.sin(th * i + q.uniform(0, 7))
    return a / max(a.std(), 1e-6)
S = lambda a, b, x: np.clip((x - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((x - a) / (b - a), 0, 1))
cells = []
def cell(rgb, a, h=None, rough=.9): cells.append((np.clip(rgb, 0, 1), np.clip(a, 0, 1), np.zeros((N, N)) if h is None else h))
def col(*c): return np.ones((N, N, 1)) * np.array(c)[None, None]
def mix(a, b, k): return a * (1 - k[..., None]) + b * k[..., None]
def edge(a): return a * S(1., .93, np.maximum(abs(X), abs(Y)))
def plaster(seed, hole, crater):
    e = crater + ring(seed) * crater * .14 + noise(5, .6, seed) * .02; bowl = S(e, e * .45, r); h = -bowl * .6 + noise(5, .7, seed + 1) * .03 * bowl; o = S(hole * 1.25, hole * .7, r + noise(4, .6, seed + 2) * .012); h -= o * 1.2
    c = mix(col(.86, .84, .80), col(.72, .69, .64), np.clip(noise(5, .7, seed + 3) * .3 + .4, 0, 1)); c = mix(c, col(.02, .02, .02), o); dust = S(e * 2.1, e * .9, r + noise(4, .6, seed + 4) * .05) * .30; a = np.maximum(S(e * 1.02, e * .93, r), dust)
    crack = np.zeros((N, N)); q = np.random.default_rng(seed)
    for i in range(5):
        t = q.uniform(-3.14, 3.14); l = crater * q.uniform(1.4, 2.4); d = abs(np.sin(th - t - noise(3, .5, seed + i + 9) * .07) * r); crack = np.maximum(crack, S(.012, .004, d) * (np.cos(th - t) > 0) * S(l, l * .5, r))
    c = mix(c, col(.2, .19, .18), crack * .8); cell(c, edge(np.maximum(a, crack * .7)), h - crack * .15)
plaster(1, .085, .22); plaster(5, .17, .46)
def wood(seed, hole, out=False):
    o = S(hole * 1.2, hole * .75, r + noise(4, .6, seed) * .01); spl = np.zeros((N, N)); q = np.random.default_rng(seed)
    for i in range(26 if out else 12):
        x0 = q.uniform(-hole * 1.5, hole * 1.5); l = q.uniform(.25, .8 if out else .42) * q.choice([-1, 1]); w = q.uniform(.012, .035); yk = Y / l; k = S(1, .7, yk) * (yk > -.05) * S(w, w * .5, abs(X - x0 - yk * q.uniform(-.06, .06)) + yk * w * .8); spl = np.maximum(spl, k * q.uniform(.6, 1))
    c = mix(col(.62, .47, .30), col(.78, .64, .44), np.clip(noise(5, .7, seed + 1) * .25 + .5, 0, 1)); rim = S(hole * 2.1, hole * 1.1, r + noise(4, .6, seed + 5) * .02); a = np.maximum(np.maximum(spl, rim * .9), o); c = mix(c, col(.015, .012, .01), o); cell(c, edge(a), (spl * (.35 if out else -.25)) - o * 1.2 - rim * .2)
wood(11, .095); wood(15, .15, True)
def chip(seed, base, dark, size):
    e = size + ring(seed) * size * .16 + noise(5, .7, seed) * .03; b = S(e, e * .6, r); h = -b * .7 + noise(5, .8, seed + 1) * .10 * b; cell(mix(col(*base), col(*dark), np.clip(noise(5, .8, seed + 2) * .3 + .4, 0, 1) * .8), edge(np.maximum(S(e, e * .9, r), S(e * 2, e, r) * .22)), h)
chip(21, (.62, .36, .27), (.42, .22, .16), .36)
o = S(.13, .07, r); rim = np.exp(-((r - .17) / .045) ** 2); cell(mix(col(.62, .62, .62), col(.03, .03, .03), o), edge(np.maximum(o, np.maximum(rim * .85, S(.34, .15, r) * .4))), rim * .5 - o)
crack = np.zeros((N, N)); q = np.random.default_rng(3)
for i in range(17):
    t = q.uniform(-3.14, 3.14); l = q.uniform(.4, 1.); d = abs(np.sin(th - t - noise(3, .5, 60 + i) * .03) * r); crack = np.maximum(crack, S(.014, .003, d) * (np.cos(th - t) > 0) * S(l, l * .4, r))
for k in (.16, .29, .47): crack = np.maximum(crack, S(.014, .002, abs(r - k - ring(int(k * 100), 14) * .018)) * (np.sin(th * 5 + k * 40) > -.35) * .8)
o = S(.07, .05, r + ring(4) * .006); fr = S(.2, .06, r) * .7; cell(mix(col(.85, .92, .95), col(.02, .02, .02), o), edge(np.maximum(np.maximum(crack * .8, fr), o)), crack * .5 - o)
o = S(.1, .05, r + noise(5, .8, 71) * .02); cell(mix(col(.35, .33, .3), col(.02, .02, .02), o), edge(np.maximum(o, S(.2, .08, r + noise(5, .8, 72) * .03) * .6)), -o)
def blood(seed, n, core, spread):
    q = np.random.default_rng(seed); f = S(core * 1.05, core * .85, r + ring(seed) * core * .13)
    for i in range(n):
        t = q.uniform(-3.14, 3.14) ; d = core * .7 + abs(q.standard_normal()) * spread; s = q.uniform(.012, .06) * (1.2 - min(d, 1)); x0, y0 = np.cos(t) * d, np.sin(t) * d; u = (X - x0) * np.cos(t) + (Y - y0) * np.sin(t); v = -(X - x0) * np.sin(t) + (Y - y0) * np.cos(t); f = np.maximum(f, S(1.1, .8, np.hypot(u / (1 + d * 1.6), v) / s))
    return f
for s, n, c, sp in ((31, 90, .24, .30), (32, 140, .12, .34), (33, 60, .33, .22)):
    f = blood(s, n, c, sp); t = G(f, 3); cell(mix(col(.30, .012, .010), col(.13, .004, .004), np.clip(t * 1.2 - .1, 0, 1)), edge(f * .94), t * .10)
e = .74 + ring(41, 7) * .05; f = S(e, e * .95, r); cell(mix(col(.20, .006, .006), col(.10, .003, .003), S(e, e * .5, r)), edge(f * .97), S(e, e * .88, r) * .08)
for s in (51, 57):
    n = noise(6, .62, s); f = np.clip((1 - r * 1.05) * 1.25 + n * .20 - .12, 0, 1) ** 1.35 * S(1, .7, r); cell(col(1, 1, 1) * (.82 + .18 * np.clip(noise(5, .6, s + 2) * .4 + .5, 0, 1))[..., None], f * .9, G(f, 4) * .8)
st = np.zeros((N, N)); q = np.random.default_rng(8)
for i in range(9): t = i / 9 * 6.283 + q.uniform(-.2, .2); l = q.uniform(.45, .98); st = np.maximum(st, np.exp(-(np.sin(th - t) * r / .06) ** 2) * (np.cos(th - t) > 0) * np.clip(1 - r / l, 0, 1))
f = np.clip(st * 1.1 + np.exp(-(r / .22) ** 2) * 1.2 + np.exp(-(r / .5) ** 2) * .25, 0, 1) * S(1, .8, r); cell(mix(col(1, .45, .12), col(1, .92, .7), np.clip(f * 1.4 - .2, 0, 1)), f)
f = np.exp(-(r / .3) ** 2) * S(1, .7, r); cell(col(1, 1, 1), f)
C = np.zeros((1024, 1024, 4)); M = np.zeros((1024, 1024, 4))
for i, (c, a, h) in enumerate(cells):
    y, x = divmod(i, 4); s = slice(y * N, y * N + N), slice(x * N, x * N + N); C[s[0], s[1], :3] = c; C[s[0], s[1], 3] = a; h = G(h, .8) * 14; gx = np.gradient(h, axis=1); gy = np.gradient(h, axis=0); l = np.sqrt(gx * gx + gy * gy + 1); nx, ny = -gx / l, gy / l; M[s[0], s[1], :3] = (nx * .5 + .5)[..., None]; M[s[0], s[1], 3] = ny * .5 + .5
Image.fromarray((C * 255 + .5).astype(np.uint8)).save(f'{out}/marks.col.png'); Image.fromarray((M * 255 + .5).astype(np.uint8)).save(f'{out}/marks.nor.png'); bg = np.array([.45, .47, .5]); p = C[..., :3] * C[..., 3:] + bg * (1 - C[..., 3:]); L = np.clip(.75 + (M[..., :1] - .5) * -1.2 + (M[..., 3:] - .5) * 1.2, 0, 1.6); Image.fromarray((np.clip(p * L, 0, 1) * 255).astype(np.uint8)).save(f'{out}/marks.view.jpg'); print(len(cells))
