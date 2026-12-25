# Doors by what they are made of: a solid front door, a steel one, a light bathroom door, planks; and creaks and rattles. Added to the packed sounds; the bytes of the others stay the same.
# usage: python doors.py OUT_DIR   (run after scrapes.py)
import numpy as np, sys, json
sys.argv = [sys.argv[0], sys.argv[1]]
from scrapes import SR, R, f, T, N, put, norm, knock, enc
OUT = sys.argv[1]
M = { # what rings in the leaf: [Hz, how much, how long]
  'front': ((58, 1.2, .11), (94, 1, .09), (151, .6, .06), (243, .3, .035), (420, .12, .02)), 'steel': ((74, 1, .16), (118, .9, .14), (187, .7, .12), (296, .5, .1), (455, .32, .075), (702, .16, .05), (1010, .06, .03)),
  'light': ((142, 1, .045), (236, .9, .035), (388, .6, .025), (640, .35, .015), (980, .15, .01)), 'plank': ((104, 1, .05), (176, .9, .045), (268, .7, .035), (431, .4, .025), (690, .2, .015)) }
WANT = {'front': ((.2, .24, .36, .18, .02), (.42, .22, .24, .11, .01), (.55, .27, .12, .05, .01)), 'steel': ((.12, .24, .4, .22, .02), (.24, .26, .32, .17, .01), (.34, .34, .22, .09, .01)), 'light': ((.02, .14, .5, .31, .03), (.1, .25, .43, .2, .02), (.22, .42, .25, .1, .01)), 'plank': ((.06, .26, .44, .22, .02), (.16, .32, .36, .15, .01), (.28, .42, .21, .08, .01))}  # opened, shut, kicked
HANDLE = { 'front': ((240, .8, .03), (410, .6, .025), (760, .35, .014), (1180, .15, .01)), 'steel': ((190, .9, .045), (340, .8, .04), (610, .5, .03), (980, .25, .02)), 'light': ((520, .7, .014), (880, .5, .01), (1400, .25, .007)), 'plank': ((290, .7, .025), (560, .5, .02), (930, .3, .014)) }
EDGE = (0, 150, 400, 1000, 2500, 6000)
def voice(y, want, most=9):  # balances low body against the click of the parts, so that it is clear on a phone too: how much of the whole each band gets
    Y = np.fft.rfft(y); hz = np.fft.rfftfreq(len(y), 1 / SR); S = abs(Y) ** 2; g = [min(most, np.sqrt(w * S.sum() / (S[(hz >= a) & (hz < b)].sum() + 1e-12))) for w, a, b in zip(want, EDGE, EDGE[1:])]
    mid = [90, 260, 640, 1600, 3600]; G = np.exp(np.interp(np.log(np.maximum(hz, 20)), np.log(mid), np.log(g))); G[hz > 5200] = 0; return np.fft.irfft(Y * G, len(y))
def move(k, d):  # the leaf on its way: air and hinge, no tune
    s = T(d); lo, hi = {'front': (90, 480), 'steel': (110, 620), 'light': (220, 1100), 'plank': (180, 900)}[k]; return f(N(len(s)), [lo, hi], 'band') * np.sin(np.pi * s / d) ** 1.6
def open_(k, i):
    y = np.zeros(int(1.05 * SR)); H = HANDLE[k]; put(y, knock(H, .25, .5, .45), .0, .55); put(y, knock(H, .25, .4, .35), .07 + .01 * i, .4)
    if k == 'steel': put(y, knock(M[k], .6, .8, .2), .1, .5) # the bolt lets go and the whole sheet answers
    if k == 'front': put(y, f(N(int(.09 * SR)), [200, 1400], 'band') * np.exp(-T(.09) / .03), .1, .5); put(y, knock(M[k], .4, 1, .1), .11, .35) # the rubber seal
    if k == 'plank': put(y, knock(M[k], .3, .7, .3), .09, .45)
    put(y, move(k, .75), .16, {'front': .13, 'steel': .15, 'light': .1, 'plank': .16}[k]); return norm(voice(y, WANT[k][0]), .55)
def latch(k):
    y = np.zeros(int(.8 * SR)); put(y, knock(M[k], .6, 1.5 if k in ('front', 'steel') else .9, .2), 0, 1); put(y, knock(HANDLE[k], .25, .4, .5), .028, .55)
    if k == 'steel': put(y, knock(M[k], .6, .4, .1), .09, .3)
    return norm(voice(y, WANT[k][1]), .7)
def bang(k):
    y = np.zeros(int(1.1 * SR)); put(y, knock(M[k], .9, 2.4, .5), 0, 1.2); put(y, knock(M[k], .7, 1.1, .3), .085, .5); put(y, knock(HANDLE[k], .3, .4, .6), .012, .4); put(y, f(N(int(.05 * SR)), [400, 2600], 'band') * np.exp(-T(.05) / .012), 0, 1.4)
    return norm(voice(y, WANT[k][2]), .85, 1.9)
def creak(i):  # a dry hinge: it sticks and slips, slow and low, faster as the leaf gets going; two or three pulls
    d = R.uniform(.95, 1.35); s = T(d); a, b = 21 + 5 * i, 46 + 7 * i; w = np.clip(np.interp(s, [0, .08, .4, .52, .7, d - .1, d], [0, .8, 1, .25, .9, .7, 0]), 0, 1); hz = (a + (b - a) * (s / d) ** .7) * (1 + .1 * f(N(len(s)), 6, 'low') * 55) * (.72 + .28 * w); ph = np.cumsum(np.maximum(9, hz)) / SR; k = np.floor(ph).astype(int); g = (1 + .35 * N(k.max() + 2))[k]; x = np.exp(-(ph % 1) * 16) * g; x -= f(x, 30, 'low')
    y = sum(f(x, [h * .9, h * 1.1], 'band') * q for h, q in ((236 + 22 * i, 1), (418 + 30 * i, 1.15), (690 + 35 * i, .8), (1120 + 40 * i, .3))) * w; return norm(voice(y + f(N(len(s)), [150, 700], 'band') * w * .012, (.01, .36, .46, .16, .01)), .5, 1.6)
def rattle(i):  # the leaf knocks in its frame, quick and uneven, and settles
    y = np.zeros(int(.75 * SR)); at, g, gap = .005, 1, .05
    for k in range(6 + i): put(y, knock(M['light'], .2, .6, .4), at, g); put(y, knock(HANDLE['light'], .15, .1, .5), at + .004, g * .35); at += gap * R.uniform(.75, 1.3); gap *= 1.09; g *= R.uniform(.62, .86)
    return norm(voice(y, (.12, .34, .36, .17, .01)), .55)
NEW = {**{'open' + k: [open_(k, i) for i in range(2)] for k in M}, **{'latch' + k: [latch(k)] for k in M}, **{'bang' + k: [bang(k)] for k in M}, 'creak': [creak(i) for i in range(4)], 'rattle': [rattle(i) for i in range(3)]}
if __name__ == '__main__':
    old, data = json.load(open(f'{OUT}/sounds.json')), open(f'{OUT}/sounds.bin', 'rb').read(); pack = bytearray(); idx = {}
    for k, L in old.items():
        if k in NEW: continue
        for o, m in L: idx.setdefault(k, []).append([len(pack), m]); pack += data[o:o + m]
    for k, L in NEW.items():
        for y in L: b = enc(y); idx.setdefault(k, []).append([len(pack), len(b)]); pack += b; S = abs(np.fft.rfft(y)) ** 2; hz = np.fft.rfftfreq(len(y), 1 / SR); print(k, f'{len(y) / SR:.2f}s', 'middle', int((S * hz).sum() / S.sum()), 'Hz, above 3 kHz', f'{S[hz > 3000].sum() / S.sum():.3f}')
    open(f'{OUT}/sounds.bin', 'wb').write(pack); json.dump(idx, open(f'{OUT}/sounds.json', 'w'), separators=(',', ':')); print(len(pack) // 1024, 'KB in all')
