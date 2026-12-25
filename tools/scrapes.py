# Furniture dragged to a door, a handle that does not give, somebody holding his breath, the main switch, a chair thrown over. Added to the packed sounds; the bytes of the others stay the same.
# usage: python scrapes.py OUT_DIR   (needs numpy, scipy and ffmpeg; run after sounds.py, shots.py and car.py)
import numpy as np, sys, json, subprocess
from scipy.signal import butter, sosfilt
SR = 48000; OUT = sys.argv[1]; R = np.random.default_rng(11); f = lambda x, hz, kind, o=2: sosfilt(butter(o, hz, kind, fs=SR, output='sos'), x); T = lambda d: np.arange(int(d * SR)) / SR; N = lambda n: R.standard_normal(n)
def put(y, x, at, g=1): i = int(at * SR); x = x[:max(0, len(y) - i)]; y[i:i + len(x)] += x * g
def norm(y, p=.85, drive=1.3): y = np.tanh(y / abs(y).max() * drive); n = int(.004 * SR); y[:n] *= np.linspace(0, 1, n); m = int(.03 * SR); y[-m:] *= np.linspace(1, 0, m); return y * p / abs(y).max()
def knock(modes, d=.35, body=1.2, snap=.5): t = T(d); y = sum(a * np.sin(2 * np.pi * h * (1 + R.uniform(-.02, .02)) * t + R.uniform(0, 6)) * np.exp(-t / q) for h, a, q in modes); return y + f(N(len(t)), 800, 'low') * np.exp(-t / .012) * body + f(N(len(t)), [900, 3000], 'band') * np.exp(-t / .004) * snap
WOOD = ((155, 1, .05), (262, .8, .04), (410, .55, .03), (690, .3, .018), (1050, .12, .01)); PANEL = ((82, 1, .1), (131, .8, .08), (205, .5, .05), (340, .25, .03)); METAL = ((310, .7, .05), (520, .6, .04), (870, .35, .025), (1350, .14, .015))
def scrape(seed):  # chair legs on a floor: they stick and slip, in two pulls, then the back is jammed under the handle
    d = 1.5; t = T(d); y = np.zeros(len(t)); v = np.clip(np.interp(t, [0, .06, .42, .52, .6, .68, 1.08, 1.16], [0, .8, 1, .1, .1, .9, .8, 0]), 0, 1); rate = 62 + 38 * v + 14 * f(N(len(t)), 5, 'low') * 60; ph = np.cumsum(np.maximum(20, rate)) / SR; k = np.floor(ph).astype(int); g = (1 + .5 * N(k.max() + 2))[k]; x = np.exp(-(ph % 1) * 5) * g
    e = f(x - x.mean(), [110, 900], 'band'); y += sum(f(e, [h * .93, h * 1.07], 'band') * a for h, a in ((182, 1.6), (331, 1.5), (520, 1.1), (840, .5))) * v * 2 + f(x * N(len(t)), [250, 1900], 'band') * v * .35; put(y, knock(PANEL), 1.17, .55); put(y, knock(WOOD), 1.2, .5); put(y, knock(WOOD, .2), 1.31, .22); return norm(y)
def stuck():  # the handle goes down, the leaf gives a finger's breadth and stops dead
    y = np.zeros(int(.75 * SR)); put(y, knock(METAL, .2, .5, .5), .0, .35); put(y, knock(PANEL), .13, .9); put(y, knock(WOOD), .14, .5); put(y, knock(PANEL), .33, .6); put(y, knock(WOOD), .345, .4); put(y, knock(METAL, .2, .3, .4), .5, .2); return norm(y)
def breath(i):  # in through the nose, unsteady, and out through the mouth
    a, b, gap = R.uniform(.42, .55), R.uniform(.55, .75), .12; y = np.zeros(int((a + gap + b + .1) * SR)); s = T(a); x = N(len(s)); q = (f(x, [900, 2100], 'band') * .7 + f(x, [300, 700], 'band') * .5) * np.sin(np.pi * s / a) ** .8 * (1 + .35 * np.sin(2 * np.pi * (7 + i) * s)); put(y, q, 0, .8)
    s = T(b); x = N(len(s)); w = np.minimum(1, s / .05) * np.exp(-s / (b * .42)); q = (f(x, [420, 900], 'band') * 1.1 + f(x, [1100, 1900], 'band') * .55 + f(x, [160, 340], 'band') * .4) * w * (1 + .3 * np.sin(2 * np.pi * 9 * s + i)); put(y, q, a + gap, 1); return norm(y, .8, 1)
def cough(i):  # two or three short bursts from the chest, the mouth mostly shut: dull, no whistle
    d = 1.5; y = np.zeros(int(d * SR)); at = .02
    for k in range(2 + i % 2 + (i == 2)):
        m = .2 + R.uniform(-.03, .05); s = T(m); x = N(len(s)); p = 92 + R.uniform(-8, 10) - 6 * k; vo = sum(np.sin(2 * np.pi * np.cumsum(p * h * (1 - .25 * s / m)) / SR + R.uniform(0, 6)) / h for h in range(1, 9)); e = np.minimum(1, s / .006) * np.exp(-s / (.055 + .02 * R.uniform(0, 1)))
        put(y, (f(x, [280, 1100], 'band') * 1.5 + f(x, [1100, 2300], 'band') * .5 + f(x, 260, 'low') * 1.2 + f(vo, [120, 900], 'band') * .3) * e, at, 1 - .16 * k); g = T(.16); put(y, f(N(len(g)), [500, 1500], 'band') * np.sin(np.pi * g / .16) ** 2, at + m * .85, .05); at += m + R.uniform(.06, .16)
    return norm(y, .85, 1.5)
def snore(i):  # slow and heavy through the nose, then a long breath out
    a, b = R.uniform(1.0, 1.25), R.uniform(.9, 1.1); y = np.zeros(int((a + .35 + b + .1) * SR)); s = T(a); r = 27 + 5 * np.sin(np.pi * s / a) + 1.5 * f(N(len(s)), 4, 'low') * 60; ph = np.cumsum(r) / SR; buzz = np.exp(-(ph % 1) * 4.5) - .22; x = N(len(s)); w = np.sin(np.pi * np.clip(s / a, 0, 1)) ** .7
    q = (f(buzz, [90, 420], 'band') * 1.5 + f(buzz, [420, 950], 'band') * .9 + f(x, [250, 1200], 'band') * (.25 + .5 * np.clip(buzz, 0, 1))) * w; put(y, q, 0, 1); s = T(b); x = N(len(s)); put(y, (f(x, [300, 900], 'band') + f(x, [140, 300], 'band') * .5) * np.sin(np.pi * s / b) ** 1.4, a + .35, .16); return norm(y, .8, 1.2)
def fuse():  # the cover, then the big switch goes over and everything that hummed stops
    y = np.zeros(int(1.0 * SR)); put(y, knock(METAL, .3, .6, .7), 0, .4); put(y, knock(((96, 1, .06), (172, .9, .05), (300, .6, .04), (610, .3, .02)), .4, 1.8, 1), .3, 1); put(y, knock(METAL, .3, .6, .7), .325, .45); t = T(.6); put(y, (np.sin(2 * np.pi * 100 * t) + .5 * np.sin(2 * np.pi * 200 * t)) * np.exp(-t / .12), .32, .25); return norm(y)
def crash(i):  # a wooden chair goes over and slides to a stop
    y = np.zeros(int(1.0 * SR)); at = 0
    for g in (1, .8, .55, .4, .22): put(y, knock(WOOD, .3), at, g); put(y, knock(PANEL, .3), at + .006, g * .5); at += R.uniform(.07, .16)
    s = T(.35); put(y, f(N(len(s)), [180, 1200], 'band') * np.exp(-s / .12), .2, .3); return norm(y)
def hiss():  # the lever flies, a dull pop, then the can blows itself empty
    d = 5.2; t = T(d); y = np.zeros(len(t)); put(y, knock(((74, 1, .07), (128, .8, .05), (240, .4, .03)), .3, 2.2, .3), .0, 1); w = np.clip(t / .09, 0, 1) * np.interp(t, [0, .25, .9, 3.4, 4.6, 5.2], [0, 1, .8, .55, .18, 0]); x = N(len(t)); g = 1 + .22 * f(N(len(t)), 11, 'low') * 45 / 3
    put(y, (f(x, [380, 1500], 'band') * 1. + f(x, [1500, 2900], 'band') * .55 + f(x, [90, 260], 'band') * .5) * w * np.clip(g, .4, 1.7), .05, .62); return norm(y, .8, 1.1)
def rap():  # a rubber wedge pushed under a door and knocked home with the boot
    y = np.zeros(int(.95 * SR)); s = T(.26); put(y, f(N(len(s)), [160, 900], 'band') * np.sin(np.pi * s / .26) ** 1.5, 0, .22)
    for at, g in ((.3, .7), (.56, 1)): put(y, knock(((118, 1, .05), (190, .8, .035), (300, .45, .025)), .3, 1.6, .2), at, g); put(y, knock(PANEL, .3), at + .004, g * .5)
    return norm(y)
def lift(down):  # the shield comes up (or is let go): strap, plate, handle
    y = np.zeros(int(.85 * SR)); s = T(.3); put(y, f(N(len(s)), [220, 1300], 'band') * np.sin(np.pi * s / .3) ** 2, 0, .25); put(y, knock(((92, 1, .06), (171, .9, .045), (287, .6, .03), (455, .3, .02)), .35, 1.2, .25), .22 if not down else .06, .8); put(y, knock(METAL, .2, .4, .3), .34 if not down else .2, .28); return norm(y, .7)
def plate(i):  # a bullet stopped by the shield: a hard dull blow in the arm, nothing rings
    y = np.zeros(int(.5 * SR)); s = T(.05); put(y, f(N(len(s)), [500, 3200], 'band') * np.exp(-s / .009), 0, 3.2); put(y, knock(((68 + 7 * i, 1.3, .05), (137, 1, .04), (223, .8, .032), (361 + 20 * i, .5, .022), (590, .28, .014)), .4, 2.6, .8), .001, 1); return norm(y, .92, 2.2)
def cable():  # a thin cable slides in under the door
    d = .9; t = T(d); v = np.interp(t, [0, .1, .45, .52, .8, .9], [0, 1, .7, .25, .8, 0]); x = N(len(t)); return norm(f(x, [420, 1900], 'band') * v * (1 + .5 * np.sin(2 * np.pi * np.cumsum(26 + 14 * v) / SR)), .55, .8)
NEW = {'cough': [cough(i) for i in range(4)], 'hiss': [hiss()], 'rap': [rap()], 'shieldup': [lift(0)], 'shielddown': [lift(1)], 'plate': [plate(i) for i in range(3)], 'cable': [cable()], 'scrape': [scrape(0), scrape(1)], 'stuck': [stuck()], 'breath': [breath(i) for i in range(4)], 'fuse': [fuse()], 'chair': [crash(0), crash(1)], 'snore': [snore(i) for i in range(3)]}
enc = lambda y: subprocess.run(['ffmpeg', '-loglevel', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libopus', '-b:a', '56k', '-f', 'ogg', '-'], input=y.astype(np.float32).tobytes(), stdout=subprocess.PIPE, check=True).stdout
if __name__ == '__main__':
    old, data = json.load(open(f'{OUT}/sounds.json')), open(f'{OUT}/sounds.bin', 'rb').read(); pack = bytearray(); idx = {}
    for k, L in old.items():
        if k in NEW: continue
        for o, m in L: idx.setdefault(k, []).append([len(pack), m]); pack += data[o:o + m]
    for k, L in NEW.items():
        for y in L: b = enc(y); idx.setdefault(k, []).append([len(pack), len(b)]); pack += b; S = abs(np.fft.rfft(y)) ** 2; hz = np.fft.rfftfreq(len(y), 1 / SR); print(k, f'{len(y) / SR:.2f}s', 'middle', int((S * hz).sum() / S.sum()), 'Hz, above 4 kHz', f'{S[hz > 4000].sum() / S.sum():.3f}')
    open(f'{OUT}/sounds.bin', 'wb').write(pack); json.dump(idx, open(f'{OUT}/sounds.json', 'w'), separators=(',', ':')); print(len(pack) // 1024, 'KB in all')
