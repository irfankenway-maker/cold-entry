# The shooting house: a round through a printed board, a board that falls flat, one that swings round to you and one that starts along its rail. Added to the packed sounds like storm.py does.
# usage: python plywood.py OUT_DIR   (run last, after storm.py)
import numpy as np, json; from scrapes import SR, OUT, f, T, enc, put, norm
R = np.random.default_rng(31); N = lambda n: R.standard_normal(n)
def knock(modes, d=.3, body=1., snap=.6): t = T(d); y = sum(a * np.sin(2 * np.pi * h * R.uniform(.96, 1.04) * t + R.uniform(0, 6)) * np.exp(-t / q) for h, a, q in modes); return y + f(N(len(t)), 900, 'low') * np.exp(-t / .01) * body + f(N(len(t)), [900, 3000], 'band') * np.exp(-t / .004) * snap
PLY = ((174, 1, .045), (291, .9, .036), (468, .7, .026), (742, .4, .016), (1180, .2, .009)); BIG = ((66, 1.2, .09), (118, 1, .07), (197, .8, .05), (322, .5, .032), (540, .25, .018)); STEEL = ((330, .7, .05), (560, .6, .035), (910, .35, .022), (1420, .12, .012))
def pock(): y = np.zeros(int(.32 * SR)); put(y, knock(PLY, .28, 1.6, 2.2), 0); s = T(.09); put(y, f(N(len(s)), [700, 3400], 'band') * np.exp(-s / .018), .004, .5); return norm(y, .8, 1.5)
def flop(): # the air goes out from under it, then the whole sheet lands and bounces once
    y = np.zeros(int(.8 * SR)); s = T(.16); put(y, f(N(len(s)), [120, 900], 'band') * (s / .16) ** 2, 0, .5); put(y, knock(BIG, .4, 2.6, 1.2), .15); put(y, knock(PLY, .3, 1.2, 1.4), .152, .8); put(y, knock(BIG, .3, 1.6, .6), .15 + R.uniform(.11, .15), .35); put(y, knock(PLY, .2, .6, .8), .16 + R.uniform(.12, .16), .3); return norm(y, .9, 1.6)
def turn(): # a latch lets go, a spring turns the board, and it stops dead
    y = np.zeros(int(.62 * SR)); put(y, knock(STEEL, .2, .8, .9), 0, .6); s = T(.2); put(y, f(N(len(s)), [220, 1300], 'band') * np.sin(np.pi * s / .2) ** 1.2, .02, .55); put(y, knock(STEEL, .22, 1.2, .8), .215, .85); put(y, knock(PLY, .25, 1.2, .8), .22, .8); return norm(y, .85, 1.4)
def slide(): # small wheels on a rail
    d = 1.5; t = T(d); y = np.zeros(len(t)); put(y, knock(STEEL, .2, .8, .8), 0, .5); w = np.interp(t, [0, .12, .5, 1.1, 1.5], [0, 1, .8, .55, 0]); x = f(N(len(t)), [90, 700], 'band') * (1 + .5 * np.sign(np.sin(2 * np.pi * 23 * t))) * .8; y += x * w
    for a in np.arange(.14, 1.35, .17): put(y, knock(STEEL, .1, .5, .3), a, .14 * np.interp(a, t, w))
    return norm(y, .7, 1.2)
def buzz(): # the buzzer at the door: low and flat, nothing that rings
    t = T(.42); y = sum(np.sign(np.sin(2 * np.pi * h * t)) * a for h, a in ((233, 1), (236.5, .8), (117, .5))); return norm(f(y, 1500, 'low') * np.clip(t / .008, 0, 1) * np.clip((.42 - t) / .05, 0, 1), .5, 1.2)
NEW = {'buzz': [buzz()], 'pock': [pock() for _ in range(4)], 'flop': [flop() for _ in range(3)], 'turnto': [turn() for _ in range(2)], 'rail': [slide() for _ in range(2)]}
if __name__ == '__main__':
    old, data = json.load(open(f'{OUT}/sounds.json')), open(f'{OUT}/sounds.bin', 'rb').read(); pack = bytearray(); idx = {}
    for k, L in old.items():
        if k in NEW: continue
        for o, m in L: idx.setdefault(k, []).append([len(pack), m]); pack += data[o:o + m]
    for k, L in NEW.items():
        for y in L: b = enc(y); idx.setdefault(k, []).append([len(pack), len(b)]); pack += b; S = abs(np.fft.rfft(y)) ** 2; hz = np.fft.rfftfreq(len(y), 1 / SR); print(k, f'{len(y) / SR:.2f}s {len(b) // 1024} KB', 'middle', int((S * hz).sum() / S.sum()), 'Hz, above 4 kHz', f'{S[hz > 4000].sum() / S.sum():.3f}')
    open(f'{OUT}/sounds.bin', 'wb').write(pack); json.dump(idx, open(f'{OUT}/sounds.json', 'w'), separators=(',', ':')); print(len(pack) // 1024, 'KB in all')
