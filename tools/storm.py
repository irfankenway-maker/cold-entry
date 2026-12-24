# Rain in the street, rain as you hear it from inside, and thunder near and far. Added to the packed sounds like scrapes.py does; the bytes of the others stay the same.
# usage: python storm.py OUT_DIR   (run last, after scrapes.py)
import numpy as np, sys, json; from scrapes import SR, OUT, f, T, N, enc
from scipy.signal import fftconvolve
R = np.random.default_rng(23)
def loop(y, over=1.0): n = int(over * SR); a = np.linspace(0, 1, n); y = y.copy(); y[:n] = y[:n] * np.sqrt(a) + y[-n:] * np.sqrt(1 - a); return y[:-n]
def drops(d, rate, lo, hi, dec, amp):  # thousands of single drops, each a short dull tick with its own pitch
    n = int(d * SR); y = np.zeros(n + SR // 4); k = R.poisson(rate * d); at = R.integers(0, n, k); hz = np.exp(R.uniform(np.log(lo), np.log(hi), k)); g = R.pareto(2.6, k).clip(0, 6) * amp; q = np.exp(R.uniform(np.log(dec * .5), np.log(dec * 1.8), k))
    for a, h, v, e in zip(at, hz, g, q): m = int(e * 6 * SR); t = np.arange(m) / SR; y[a:a + m] += v * np.sin(2 * np.pi * h * t * (1 + 5 * t)) * np.exp(-t / e)
    return y[:n]
def slow(d, hz, depth): x = f(N(int(d * SR)), hz, 'low'); return 1 + depth * x / (abs(x).max() + 1e-9)
def street(): d = 11.; x = N(int(d * SR)); y = (f(x, [500, 3800], 'band', 1) * .55 + f(x, [140, 600], 'band', 1) * .5) * slow(d, .35, .3) + drops(d, 900, 900, 3600, .0035, .16) + drops(d, 60, 500, 1500, .008, .3); y = f(y, 5200, 'low'); y = loop(y); return y / np.sqrt((y ** 2).mean()) * .11
def roof(): d = 11.; x = N(int(d * SR)); y = f(x, [90, 700], 'band', 1) * slow(d, .3, .35) + drops(d, 260, 170, 620, .011, .42) + drops(d, 34, 420, 1300, .009, .5); y = f(y, 1900, 'low'); y = loop(y); return y / np.sqrt((y ** 2).mean()) * .1
def thunder(near, seed):  # a tear if it is close, then the long roll that comes back from everywhere
    r = np.random.default_rng(seed); d = 6.6; t = T(d); y = np.zeros(len(t)); n = 26 if near else 14; at = np.sort(r.beta(1.1, 2.6, n)) * (3.6 if near else 4.6); at[0] = 0.02
    for i, a in enumerate(at):
        w = r.uniform(.05, .22) * (1.6 if i % 3 == 0 else 1); m = int(w * 9 * SR); s = np.arange(m) / SR; b = f(r.standard_normal(m), [22, r.uniform(90, 260 if near else 130)], 'band') * np.minimum(1, s / (.006 if near and i < 5 else .05)) * np.exp(-s / (w * 2.1)); b /= abs(b).max() + 1e-9; k = int(a * SR); b = b[:len(y) - k]; y[k:k + len(b)] += b * r.uniform(.35, 1) * np.exp(-a / 2.4)
    if near:
        for a in np.concatenate([[.0], np.sort(r.uniform(.02, .5, 9))]): m = int(.16 * SR); s = np.arange(m) / SR; b = f(r.standard_normal(m), [220, 2400], 'band', 1) * np.exp(-s / .022); k = int(a * SR); y[k:k + m] += b * r.uniform(.12, .42)
    h = np.exp(-T(2.6) / .8) * f(r.standard_normal(int(2.6 * SR)), [30, 500 if near else 180], 'band'); wet = fftconvolve(y, h)[:len(y)]; wet /= abs(wet).max(); y = y / abs(y).max() + wet * .8; y = np.tanh(y * 1.5); y *= np.minimum(1, np.minimum(t / (.004 if near else .25), (d - t) / 1.6)); return y / abs(y).max() * .95
NEW = {'rain': [street()], 'roof': [roof()], 'thunder': [thunder(True, 3), thunder(True, 8), thunder(True, 15)], 'rumble': [thunder(False, 4), thunder(False, 9), thunder(False, 21)]}
if __name__ == '__main__':
    old, data = json.load(open(f'{OUT}/sounds.json')), open(f'{OUT}/sounds.bin', 'rb').read(); pack = bytearray(); idx = {}
    for k, L in old.items():
        if k in NEW: continue
        for o, m in L: idx.setdefault(k, []).append([len(pack), m]); pack += data[o:o + m]
    for k, L in NEW.items():
        for y in L: b = enc(y); idx.setdefault(k, []).append([len(pack), len(b)]); pack += b; S = abs(np.fft.rfft(y)) ** 2; hz = np.fft.rfftfreq(len(y), 1 / SR); print(k, f'{len(y) / SR:.2f}s {len(b) // 1024} KB', 'middle', int((S * hz).sum() / S.sum()), 'Hz, above 4 kHz', f'{S[hz > 4000].sum() / S.sum():.3f}, loud {np.sqrt((y ** 2).mean()):.3f}')
    open(f'{OUT}/sounds.bin', 'wb').write(pack); json.dump(idx, open(f'{OUT}/sounds.json', 'w'), separators=(',', ':')); print(len(pack) // 1024, 'KB in all')
