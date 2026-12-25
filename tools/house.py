# What a house and a street sound like when nobody shoots: fridge, ceiling fan, a tall clock, a dripping tap, dogs, a siren and a car far away; and you: breath in and out, straps and buckles. Added to the packed sounds; the bytes of the others stay the same.
# usage: python house.py OUT_DIR   (run after doors.py)
import numpy as np, sys, json
sys.argv = [sys.argv[0], sys.argv[1]]
from scrapes import SR, R, f, T, N, put, norm, knock, enc
OUT = sys.argv[1]; TAU = 2 * np.pi
def loop(y, x=.5):  # the end fades into the beginning
    n = int(x * SR); a = np.linspace(0, 1, n); z = y[:-n].copy(); z[:n] = z[:n] * np.sqrt(a) + y[-n:] * np.sqrt(1 - a); return z
def level(y, p): return y * p / abs(y).max()
def fridge():  # the compressor: mains hum with its overtones, a loose tray in it, air
    d = 8.5; t = T(d); w = 1 + .12 * np.sin(TAU * .37 * t) + .08 * np.sin(TAU * .91 * t + 1); y = sum(a * np.sin(TAU * h * t + p) for h, a, p in ((50, .5, 0), (100, 1, .4), (150, .35, 1.1), (200, .42, 2), (300, .22, .3), (400, .12, 1.7))) * w
    return level(loop(y + f(N(len(t)), [180, 900], 'band') * .55 + f(N(len(t)), [90, 180], 'band') * .7), .5)
def fan():  # blades go round about three times a second, the bearing knocks once a turn
    d = 6.5; t = T(d); turn = 3.0; b = .55 + .45 * np.cos(TAU * turn * 3 * t) ** 2; y = f(N(len(t)), [120, 700], 'band') * b * 1.4 + f(N(len(t)), [700, 1600], 'band') * b * .3 + .1 * np.sin(TAU * 100 * t)
    for k in range(int(d * turn)): put(y, knock(((210, .6, .02), (390, .4, .014)), .12, .2, .15), k / turn + .01, .16)
    return level(loop(y, .333), .5)
def tick(k):  # the escapement of a tall clock inside its wooden case
    y = np.zeros(int(.3 * SR)); put(y, knock(((330 - 50 * k, 1, .03), (610 - 80 * k, .8, .02), (1080 - 120 * k, .5, .01), (165, .5, .05)), .25, .4, .7), 0); return norm(y, .6)
def drip(i):  # a drop in a basin with a little water: short, low plop
    y = np.zeros(int(.3 * SR)); s = T(.12); hz = 520 + 110 * i + 900 * s; put(y, np.sin(TAU * np.cumsum(hz) / SR) * np.exp(-s / .022) * np.minimum(1, s / .002), .01, 1); put(y, f(N(int(.02 * SR)), [400, 2200], 'band') * np.exp(-T(.02) / .004), 0, .5); return norm(y, .5, 1)
def dog(i):  # a big dog some gardens away: two to four barks, no two alike
    y = np.zeros(int(2.6 * SR)); at = .02; base = (205, 250, 170)[i]
    for k in range((3, 4, 2)[i]):
        d = R.uniform(.15, .22); s = T(d); p = base * (1 + .55 * np.exp(-s / .03) - .25 * s / d) * R.uniform(.95, 1.06); ph = np.cumsum(p) / SR; src = sum(np.sin(TAU * ph * h + .3 * h) / h ** .7 for h in range(1, 12)) + f(N(len(s)), [300, 1800], 'band') * 1.1
        v = f(src, [430, 780], 'band') * 1.3 + f(src, [980, 1450], 'band') * .7 + f(src, 320, 'low') * .5; put(y, v * np.minimum(1, s / .012) * np.exp(-s / (d * .42)), at, R.uniform(.75, 1)); at += d + R.uniform(.12, .55)
    y = f(y, 1500, 'low'); e = y.copy()
    for w, g in ((.09, .3), (.17, .22), (.31, .12)): put(e, y, w, g)
    return norm(e, .6, 1.1)
def siren():  # far off behind houses: rises and falls, comes and goes, only its low part arrives
    d = 11; t = T(d); hz = 520 + 130 * np.sin(TAU * .24 * t - 1.2); ph = np.cumsum(hz) / SR; y = f(np.sin(TAU * ph) + .4 * np.sin(TAU * 2 * ph), 800, 'low') * np.sin(np.pi * t / d) ** 1.5 * (1 + .25 * f(N(len(t)), 1.2, 'low') * 90); e = y.copy()
    for w, g in ((.13, .5), (.29, .4), (.52, .25)): put(e, y, w, g)
    return level(e, .5)
def car(i):  # somebody drives past two streets away
    d = (7.5, 9.0)[i]; t = T(d); w = np.exp(-((t - d * .48) / (d * .17)) ** 2); hz = 46 + 5 * i - 5 * (t / d); ph = np.cumsum(hz) / SR; y = (f(N(len(t)), [110, 620], 'band') * 1.3 + f(N(len(t)), 120, 'low') * 1.2 + .3 * np.sin(TAU * ph) + .2 * np.sin(TAU * ph * 2)) * w; return level(y, .5)
def lungs(i, out):  # through the mouth: air over the teeth on the way in, warmer and with some chest on the way out
    d = R.uniform(.5, .62) if out else R.uniform(.4, .5); s = T(d); x = N(len(s)); r = 1 + .18 * f(N(len(s)), 14, 'low') * 30
    if out: y = (f(x, [330, 760], 'band') * 1.2 + f(x, [900, 1700], 'band') * .5 + f(x, [150, 330], 'band') * .55 + f(x, [1900, 2900], 'band') * .12) * np.minimum(1, s / .045) * np.exp(-s / (d * .36))
    else: y = (f(x, [620, 1250], 'band') * .8 + f(x, [1500, 2700], 'band') * .6 + f(x, [250, 520], 'band') * .4) * np.sin(np.pi * np.clip(s / d, 0, 1)) ** 1.1
    y = y * r; m = int(.06 * SR); y[-m:] *= np.linspace(1, 0, m); return level(y, .5)
def gear(i):  # a strap, a pouch, a buckle that moves with you
    y = np.zeros(int(.34 * SR)); s = T(.2); put(y, f(N(len(s)), [260, 1500], 'band') * np.sin(np.pi * s / .2) ** 1.6 * (1 + .6 * f(N(len(s)), 40, 'low') * 12), 0, .5); put(y, knock(((420 + 60 * i, .6, .012), (760 + 90 * i, .5, .009), (1320, .3, .006)), .1, .3, .6), .05 + .02 * i, .28)
    if i % 2: put(y, knock(((360, .5, .012), (690, .4, .01)), .1, .2, .4), .13, .2)
    return norm(y, .5, 1)
NEW = {'fridge': [fridge()], 'fan': [fan()], 'clock': [tick(0), tick(1)], 'drip': [drip(i) for i in range(3)], 'dog': [dog(i) for i in range(3)], 'siren': [siren()], 'pass': [car(0), car(1)], 'lungin': [lungs(i, 0) for i in range(4)], 'lungout': [lungs(i, 1) for i in range(4)], 'gear': [gear(i) for i in range(5)]}
if __name__ == '__main__':
    old, data = json.load(open(f'{OUT}/sounds.json')), open(f'{OUT}/sounds.bin', 'rb').read(); pack = bytearray(); idx = {}
    for k, L in old.items():
        if k in NEW: continue
        for o, m in L: idx.setdefault(k, []).append([len(pack), m]); pack += data[o:o + m]
    for k, L in NEW.items():
        for y in L: b = enc(y); idx.setdefault(k, []).append([len(pack), len(b)]); pack += b; S = abs(np.fft.rfft(y)) ** 2; hz = np.fft.rfftfreq(len(y), 1 / SR); print(k, f'{len(y) / SR:.2f}s', 'middle', int((S * hz).sum() / S.sum()), 'Hz, rms', f'{np.sqrt((y ** 2).mean()):.3f}', 'above 3 kHz', f'{S[hz > 3000].sum() / S.sum():.3f}')
    open(f'{OUT}/sounds.bin', 'wb').write(pack); json.dump(idx, open(f'{OUT}/sounds.json', 'w'), separators=(',', ':')); print(len(pack) // 1024, 'KB in all')
