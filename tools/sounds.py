# Makes every sound in the game from scratch and packs them. usage: python sounds.py OUT_DIR   (needs numpy, scipy and ffmpeg)
import numpy as np, sys, json, subprocess, os
from scipy.signal import butter, sosfilt, fftconvolve
from concurrent.futures import ThreadPoolExecutor
SR = 48000; out = sys.argv[1]; os.makedirs(out, exist_ok=True); R = np.random.default_rng(5); bank = {}
T = lambda d: np.arange(int(d * SR)) / SR
def bp(x, lo, hi, o=2): return sosfilt(butter(o, [lo, hi], 'band', fs=SR, output='sos'), x)
def lp(x, f, o=2): return sosfilt(butter(o, f, 'low', fs=SR, output='sos'), x)
def hp(x, f, o=2): return sosfilt(butter(o, f, 'high', fs=SR, output='sos'), x)
N = lambda d: R.standard_normal(int(d * SR))
def env(d, a, r): t = T(d); return np.minimum(1, t / max(a, 1e-5)) * np.exp(-t / r)
def modes(d, F, dec, amp=None, bend=0):  # struck object: damped tones that aren't in tune
    t = T(d); y = np.zeros_like(t)
    for i, f in enumerate(F): y += (amp[i] if amp else 1 / (i + 1) ** .5) * np.sin(2 * np.pi * f * t * (1 + bend * np.exp(-t * 60)) + R.uniform(0, 6)) * np.exp(-t / (dec / (1 + i * .35)))
    return y
def put(y, x, at, g=1):
    i = int(at * SR); n = min(len(x), len(y) - i)
    if n > 0: y[i:i + n] += x[:n] * g
def save(name, y, peak=.9, br=56, fade=.01):
    n = int(fade * SR); y = y.copy(); y[-n:] *= np.linspace(1, 0, n); y = y / max(1e-9, abs(y).max()) * peak; bank.setdefault(name, []).append((y.astype(np.float32), br))
def clack(d, base, sharp=1): F = [base * k * R.uniform(.96, 1.04) for k in (1, 1.52, 2.31, 3.17, 4.4)]; return modes(d, F, .016, [1, .8, .6, .35, .2]) + bp(N(d), base, min(base * 5, 14000)) * env(d, .0002, .005) * 1.3 * sharp
def room(y, d=.35, wet=.25, cut=3500):  # a small furnished room
    n = int(d * SR); ir = lp(R.standard_normal(n), cut) * np.exp(-np.arange(n) / (d * SR / 6)); 
    for k in (.007, .013, .019, .028): ir[int(k * SR)] += R.choice([-1, 1]) * 6 * (1 - k * 18)
    w = fftconvolve(y, ir / np.sqrt((ir ** 2).sum())); r = np.zeros(len(w)); r[:len(y)] = y; return r + w * wet
for i in range(4):  # your suppressed carbine: a flat pop with the bolt clattering behind it
    d = .42; y = np.zeros(int(d * SR)); t = T(d); put(y, np.tanh(3 * bp(N(.12), 260, 2600 + i * 120) * env(.12, .0003, .019)), 0, 1.35); y += np.sin(2 * np.pi * (58 * t + 95 * .022 * (1 - np.exp(-t / .022)))) * env(d, .0008, .055) * 1.9; put(y, hp(N(.2), 3500) * env(.2, .002, .045), .004, .16); put(y, clack(.08, R.uniform(1250, 1450)), .022, .30); put(y, clack(.09, R.uniform(900, 1050)), .062, .34); put(y, lp(N(.1), 500) * env(.1, .001, .02), .062, .6); save('shot', np.tanh(room(y, .4, .36, 2800) * 1.9), .97, 80)
for i in range(3):  # their rifle, unsuppressed and indoors
    d = .9; t = T(d); y = np.tanh(6 * N(d) * env(d, .0002, .014)) + np.tanh(4 * lp(N(d), 1800 - i * 100) * env(d, .0006, .075)) * 1.15 + np.sin(2 * np.pi * (50 * t + 105 * .028 * (1 - np.exp(-t / .028)))) * env(d, .0008, .1) * 2.1; y += lp(N(d), 700) * env(d, .01, .26) * 1.2; save('rifle', np.tanh(room(y, .8, .55, 4200) * 1.5), .97, 80)
for i in range(3):  # their pistol
    d = .7; t = T(d); y = np.tanh(5 * hp(N(d), 300) * env(d, .0002, .009)) + np.tanh(3 * bp(N(d), 250, 2600) * env(d, .0005, .035)) * .8 + np.sin(2 * np.pi * (66 * t + 125 * .018 * (1 - np.exp(-t / .018)))) * env(d, .0006, .068) * 1.8; y += lp(N(d), 900) * env(d, .008, .18) * .85; save('pistol', np.tanh(room(y, .65, .5, 4500) * 1.4), .95, 72)
for i in range(4): save('brass', modes(.16, [R.uniform(2600, 3300), R.uniform(4300, 5000), R.uniform(6100, 6900)], .028, [1, .5, .2]) + hp(N(.16), 3000) * env(.16, .0002, .004) * .6, .5, 40)
save('dry', clack(.1, 1500) + modes(.1, [620, 1010], .01), .5, 48)
def two(a, b, gap, ga=1, gb=1, d=.4): y = np.zeros(int(d * SR)); put(y, a, 0, ga); put(y, b, gap, gb); return y
save('magout', room(two(clack(.1, 1150), lp(bp(N(.22), 500, 3000), 2400) * env(.22, .05, .06), .035, 1, .45), .2, .15), .6); save('cloth', bp(N(.4), 500, 3800) * (np.sin(np.pi * T(.4) / .4) ** 2) * (1 + .6 * np.sin(2 * np.pi * 9 * T(.4))), .28, 40); save('magin', room(two(bp(N(.12), 600, 2600) * env(.12, .03, .03), clack(.12, 860) + lp(N(.12), 420) * env(.12, .001, .02) * 2.2, .09, .3, 1.1), .2, .18), .75); save('bolt', room(two(clack(.09, 1020), clack(.12, 760) + lp(N(.12), 500) * env(.12, .0008, .02) * 2, .055, .5, 1.1), .25, .2), .8)
for i in range(5):
    y = lp(N(.24), 260) * env(.24, .004, .035) * 3 + modes(.24, [R.uniform(95, 125), R.uniform(190, 230), R.uniform(330, 400)], .03, [1.6, .5, .25]) * .6 + bp(N(.24), 700, 3200) * env(.24, .006, .022) * .28; save('wood', y, .6, 40)
    y = lp(N(.2), 380) * env(.2, .003, .022) * 2 + bp(N(.2), 1300, 5200) * env(.2, .001, .012) * .55 + modes(.2, [R.uniform(260, 330), R.uniform(700, 900)], .012) * .3; save('tile', y, .55, 40)
    y = lp(N(.24), 200) * env(.24, .008, .04) * 3 + bp(N(.24), 400, 1500) * env(.24, .015, .035) * .3; save('soft', y, .5, 36)
    y = lp(N(.24), 320) * env(.24, .003, .026) * 2 + bp(N(.24), 1200, 6500) * (env(.24, .004, .035)) * .5; save('stone', y, .55, 40)
def creak(d, f0, f1, g=1):
    t = T(d); f = np.linspace(f0, f1, len(t)) * (1 + .12 * np.sin(2 * np.pi * 3.1 * t + R.uniform(0, 6))); ph = np.cumsum(f) / SR; tick = np.diff(np.floor(ph), prepend=0) * R.uniform(.5, 1, len(t)); ir = modes(.05, [R.uniform(420, 520), R.uniform(880, 1050), R.uniform(1500, 1750)], .012); return fftconvolve(tick, ir)[:len(t)] * np.sin(np.pi * np.clip(t / d, 0, 1)) ** .7 * g
for i in range(3):
    y = np.zeros(int(1. * SR)); put(y, clack(.08, 700, .6), 0, .5); put(y, clack(.08, 980, .6), .06, .35); put(y, lp(N(.1), 300) * env(.1, .002, .02), .06, 1.2); put(y, creak(.75, 34 + i * 5, 58 + i * 9), .16, .10); put(y, bp(N(.8), 200, 900) * np.sin(np.pi * T(.8) / .8) ** 2, .1, .05); save('open', room(y, .3, .2), .55, 48); save('push', creak(.6, 28 + i * 6, 44 + i * 5) + bp(N(.6), 200, 800) * .02, .3, 40)
save('latch', room(two(lp(N(.12), 260) * env(.12, .001, .03) * 2.6 + clack(.12, 620, .5) * .5, clack(.08, 900, .5), .03, 1, .5), .3, .25), .7)
for i in range(2):
    d = 1.; y = np.zeros(int(d * SR)); put(y, np.tanh(2 * lp(N(.3), 420) * env(.3, .0008, .05)), 0, 1.6); put(y, modes(.4, [62, 97, 151, 238, 372], .07, [1.5, 1, .8, .5, .3]), 0, .9); put(y, np.tanh(3 * bp(N(.2), 700, 5000) * env(.2, .0004, .018)), .004, .8)
    for k in range(24): put(y, bp(N(.03), R.uniform(600, 1400), R.uniform(2500, 6000)) * env(.03, .0002, .004), .012 + abs(R.standard_normal()) * .11, R.uniform(.1, .6))
    put(y, clack(.2, 540), .02, .5); put(y, np.tanh(2 * lp(N(.25), 300) * env(.25, .001, .05)) + modes(.25, [84, 170, 290], .05), .24 + i * .03, .75); save('burst', np.tanh(room(y, .6, .4, 3000) * 1.3), .97, 72)
save('bang', np.tanh(room(lp(N(.3), 420) * env(.3, .001, .045) * 2 + modes(.3, [88, 164, 300], .05), .4, .3)), .8, 48); save('lock', room(two(clack(.08, 1300, .5), clack(.1, 760, .7) + lp(N(.1), 500) * env(.1, .001, .015), .07, .5, 1), .2, .15), .6)
y = np.zeros(int(1.1 * SR)); [put(y, clack(.05, R.uniform(1300, 2300), .5), R.uniform(0, 1), R.uniform(.15, .6)) for _ in range(13)]; save('pick', y, .32, 40)
def glass(n, d, lo=2000, hi=6200):
    y = hp(N(d), 1800) * env(d, .0003, .02) * .8
    for k in range(n): f = R.uniform(lo, hi); put(y, modes(.16, [f, f * 1.47], R.uniform(.012, .04)), abs(R.standard_normal()) * d * .22, R.uniform(.1, .5))
    return y
for i in range(2): save('glass', room(glass(34, .8), .4, .25, 5000), .75, 56); save('lamp', room(glass(16, .45) + np.pad(lp(N(.1), 700) * env(.1, .0005, .012) * 2.5, (0, int(.35 * SR))), .35, .25, 5000), .7, 48)
for i in range(3):
    save('inwall', room(lp(N(.22), 900) * env(.22, .0005, .018) * 2 + bp(N(.22), 900, 5000) * env(.22, .004, .05) * .5, .25, .2), .7, 44); save('inwood', room(modes(.2, [R.uniform(230, 290), R.uniform(470, 560), R.uniform(840, 990)], .022) + bp(N(.2), 700, 4200) * env(.2, .0003, .012) * 1.2, .25, .2), .75, 44); save('inmetal', room(modes(.3, [R.uniform(520, 640), R.uniform(1170, 1330), R.uniform(1900, 2200)], .05) * .7 + bp(N(.3), 900, 6000) * env(.3, .0002, .008) * 1.5, .3, .2), .7, 44); save('insoft', lp(N(.2), 500) * env(.2, .001, .03), .6, 36)
    t = T(.16); save('crack', lp(np.tanh(6 * hp(N(.16), 900) * env(.16, .0001, .003)), 6500) + bp(N(.16), 900, 4200) * env(.16, .004, .04) * .8, .8, 48); save('flesh', lp(N(.18), 420) * env(.18, .001, .022) * 2 + bp(N(.18), 500, 1900) * env(.18, .004, .025) * .5, .6, 40)
    save('fall', room(lp(N(.5), 170) * env(.5, .004, .06) * 3 + modes(.5, [58, 92], .06) + np.pad(bp(N(.3), 300, 2200) * env(.3, .02, .07) * .35, (int(.1 * SR), int(.1 * SR))), .35, .2, 1500), .8, 44); y = np.zeros(int(.48 * SR)); [put(y, clack(.12, R.uniform(480, 760)), a, g) for a, g in ((0, 1), (.09, .5), (.17, .3))]; save('drop', room(y, .3, .22), .7, 44)
t = T(.5); save('nvgon', np.sin(2 * np.pi * np.cumsum(190 + 330 * np.clip(t / .3, 0, 1)) / SR) * np.exp(-t / .16) * .22 + lp(np.pad(clack(.08, 900), (0, len(t) - int(.08 * SR))), 3500) * .8, .4, 44); save('nvgoff', np.pad(clack(.1, 760), (0, int(.1 * SR))), .4, 40); save('switch', clack(.06, 1500, .7), .35, 40)
y = np.zeros(int(.9 * SR)); [put(y, clack(.03, 1700 + k * 12, .8), .08 + k * .017, .45 + .3 * (k % 3 == 0)) for k in range(30)]; save('tie', y + np.pad(bp(N(.5), 500, 3000) * .05, (0, int(.4 * SR))), .5, 44)
save('hurt', np.tanh(lp(N(.35), 260) * env(.35, .001, .05) * 3 + modes(.35, [70, 116], .06)), .8, 44); y = np.zeros(int(.9 * SR)); put(y, np.sin(2 * np.pi * 52 * T(.2)) * env(.2, .012, .045), .02, 1); put(y, np.sin(2 * np.pi * 46 * T(.2)) * env(.2, .012, .05), .27, .75); save('heart', y, .85, 36)
save('kick', np.tanh(lp(N(.25), 200) * env(.25, .003, .05) * 3), .7, 36); save('tick', modes(.05, [520, 910], .008) + bp(N(.05), 600, 2500) * env(.05, .0005, .004) * .4, .25, 36); save('ok', two(modes(.09, [330, 495], .03), modes(.16, [440, 660], .045), .06, .7, 1, .24), .35, 40); save('grade', np.tanh(lp(N(.9), 160) * env(.9, .002, .14) * 3 + modes(.9, [55, 82.4, 110], .3)), .8, 48); save('static', bp(N(.14), 700, 2800) * env(.14, .01, .05), .3, 36)
def loop(d, f): n = int(d * SR); x = int(1.5 * SR); y = f(n + x); w = np.linspace(0, 1, x); y[:x] = y[:x] * np.sqrt(w) + y[n:n + x] * np.sqrt(1 - w); return y[:n]
def slow(n, f, a=.5): t = np.arange(n) / SR; return 1 - a + a * (.5 + .5 * np.sin(2 * np.pi * f * t + R.uniform(0, 6)) * np.sin(2 * np.pi * f * .37 * t + R.uniform(0, 6)))
save('street', loop(14, lambda n: lp(R.standard_normal(n), 240, 1) * 1.6 * slow(n, .11, .4) + bp(R.standard_normal(n), 300, 900) * .10 * slow(n, .17, .8)), .5, 40, .0005); save('house', loop(12, lambda n: lp(R.standard_normal(n), 130, 1) * .8 + (np.sin(2 * np.pi * 50 * np.arange(n) / SR) * .08 + np.sin(2 * np.pi * 100 * np.arange(n) / SR) * .05) * slow(n, .08, .3)), .4, 36, .0005)
def drone(n): t = np.arange(n) / SR; y = sum(np.sin(2 * np.pi * f * t + R.uniform(0, 6)) * g * slow(n, w, .7) for f, g, w in ((41.2, 1, .05), (41.55, .8, .07), (61.7, .45, .06), (82.6, .22, .09), (97.8, .12, .11), (123.5, .10, .13), (164.8, .06, .15))); return y + lp(R.standard_normal(n), 300, 2) * .35 * slow(n, .08, .9)
save('dread', loop(24, drone), .6, 48, .0005)
# Flashbangs and charges. No ringing afterwards: the game dulls everything for a moment instead.
for i in range(2):
    d = 1.7; t = T(d); y = np.tanh(9 * N(d) * env(d, .0001, .016)) * 1.1 + np.tanh(4 * lp(N(d), 2300 - i * 300) * env(d, .0005, .07)) + np.sin(2 * np.pi * (52 * t + 120 * .03 * (1 - np.exp(-t / .03)))) * env(d, .0008, .12) * 1.7 + lp(N(d), 900) * env(d, .01, .34) * 1.1 + lp(N(d), 260) * env(d, .02, .5) * 1.4; save('flashbang', np.tanh(room(y, 1., .6, 2600) * 1.6), .98, 80)
    y = np.tanh(7 * N(d) * env(d, .0002, .02)) + np.tanh(4 * lp(N(d), 1500) * env(d, .0008, .1)) * 1.2 + np.sin(2 * np.pi * (42 * t + 130 * .035 * (1 - np.exp(-t / .035)))) * env(d, .001, .17) * 2 + lp(N(d), 420) * env(d, .01, .45) * 1.6; put(y, modes(.5, [66, 104, 160, 250], .08, [1.4, 1, .7, .4]), .01, .9)
    for k in range(46): put(y, bp(N(.035), R.uniform(500, 1200), R.uniform(2200, 5200)) * env(.035, .0003, .005), .02 + abs(R.standard_normal()) * .3, R.uniform(.08, .5))
    put(y, np.tanh(2 * lp(N(.3), 280) * env(.3, .001, .06)) + modes(.3, [78, 150, 260], .06), .5 + i * .05, .5); save('boom', np.tanh(room(y, .9, .5, 2400) * 1.5), .98, 80)
for i in range(3): save('clink', room(modes(.14, [R.uniform(880, 1050), R.uniform(1500, 1750), R.uniform(2300, 2700)], .014, [1, .6, .3]) + lp(N(.14), 500) * env(.14, .0006, .014) * 1.8, .25, .2, 3000), .6, 44)
save('pin', two(clack(.08, 1350, .6), bp(N(.12), 900, 3600) * env(.12, .02, .03) * .8 + np.pad(clack(.06, 980, .5), (0, int(.06 * SR))), .11, .8, 1, .32), .5, 44); save('tape', bp(N(1.), 600, 3200) * (.25 + .75 * np.clip(np.sin(2 * np.pi * 27 * T(1.) + 3 * np.sin(2 * np.pi * 2.1 * T(1.))), 0, 1)) * np.interp(T(1.), [0, .06, .8, 1], [0, 1, .7, 0]) + np.pad(lp(N(.12), 400) * env(.12, .002, .03) * 2, (int(.88 * SR), 0)), .4, 44); save('click', two(clack(.07, 1100, .5), clack(.07, 820, .5), .07, 1, .7, .2), .55, 44)
save('swish', bp(N(.32), 300, 1800) * np.sin(np.pi * T(.32) / .32) ** 3, .35, 40)
# The other weapons: a hushed submachine gun and pistol, a shotgun with its pump, shells going in, empty shells on the floor.
for i in range(4):
    d = .34; t = T(d); y = np.sin(2 * np.pi * (72 * t + 80 * .018 * (1 - np.exp(-t / .018)))) * env(d, .0008, .042) * 1.6; put(y, np.tanh(3 * bp(N(.1), 340, 2300 + i * 110) * env(.1, .0004, .0095)), 0, .85); put(y, hp(N(.14), 3200) * env(.14, .002, .03), .003, .10); put(y, clack(.07, R.uniform(1050, 1250)), .016, .34); put(y, clack(.08, R.uniform(760, 900)), .046, .36); put(y, lp(N(.09), 460) * env(.09, .001, .017), .046, .6); save('hush9', np.tanh(room(y, .32, .28, 2600) * 1.35), .92, 64)
for i in range(3):
    d = .38; t = T(d); y = np.sin(2 * np.pi * (78 * t + 90 * .018 * (1 - np.exp(-t / .018)))) * env(d, .0008, .044) * 1.6; put(y, np.tanh(3 * bp(N(.12), 380, 2900) * env(.12, .0004, .012)), 0, .95); put(y, hp(N(.16), 3300) * env(.16, .002, .036), .003, .13); put(y, clack(.08, R.uniform(1300, 1500)), .024, .30); put(y, clack(.09, R.uniform(950, 1100)), .07, .34); save('hushp', np.tanh(room(y, .34, .3, 2900) * 1.35), .92, 64)
for i in range(3):
    d = 1.15; t = T(d); y = np.tanh(6 * lp(N(d), 5200) * env(d, .0002, .015)) * .9 + np.tanh(4 * lp(N(d), 1500 - i * 120) * env(d, .0006, .075)) * 1.15 + np.sin(2 * np.pi * (47 * t + 100 * .03 * (1 - np.exp(-t / .03)))) * env(d, .0008, .1) * 1.9 + lp(N(d), 600) * env(d, .01, .26) * 1.1; save('shotgun', np.tanh(room(y, .85, .5, 3400) * 1.5), .98, 80)
for i in range(2):
    slide = lambda d, a, b: bp(N(d), a, b) * np.sin(np.pi * np.clip(T(d) / d, 0, 1)) ** .6
    save('pumpback', room(two(slide(.085, 500, 2600) * .9, clack(.12, R.uniform(620, 690)) * .9 + lp(N(.12), 420) * env(.12, .001, .02) * 2.4, .06, .45, 1, .26), .2, .18, 3200), .8, 48); save('pumpfwd', room(two(slide(.08, 600, 3000) * .9, clack(.13, R.uniform(780, 860)) + lp(N(.13), 480) * env(.13, .0008, .022) * 2.6, .055, .45, 1.1, .28), .2, .18, 3400), .85, 48)
for i in range(3): save('shellin', room(two(bp(N(.11), 420, 2200) * env(.11, .02, .035), clack(.09, R.uniform(560, 660), .5) * .8 + lp(N(.09), 380) * env(.09, .001, .017) * 1.8, .085, .5, .9, .24), .2, .16, 2800), .6, 44)
for i in range(3):
    y = np.zeros(int(.3 * SR)); [put(y, modes(.1, [R.uniform(420, 520), R.uniform(900, 1050)], .011, [1, .5]) + bp(N(.1), 700, 2600) * env(.1, .0004, .005) * .8, a, g) for a, g in ((0, 1), (.075, .5), (.13, .28))]; save('hull', y, .45, 40)
save('slide', room(two(clack(.07, 1250, .8), clack(.1, 900) + lp(N(.1), 520) * env(.1, .0008, .017) * 1.8, .04, .45, 1.1, .26), .2, .18), .75, 48); save('sling', bp(N(.34), 260, 2400) * np.sin(np.pi * T(.34) / .34) ** 2 * (1 + .5 * np.sin(2 * np.pi * 11 * T(.34))) + np.pad(clack(.09, 700, .5) * .35, (int(.19 * SR), int(.06 * SR))), .4, 40)
# What you feel when your own gun goes off, and what a bullet does to a body: a deep knock, then something wet.
for i in range(3):
    d = .3; t = T(d); save('thump', np.tanh((np.sin(2 * np.pi * (43 * t + 110 * .02 * (1 - np.exp(-t / .02)))) * env(d, .0008, .06) * 2 + lp(N(d), 560) * env(d, .0008, .026) * 3.2) * 1.5), .95, 48)
    d = .34; t = T(d); y = np.tanh(lp(N(d), 330) * env(d, .0006, .03) * 4) + np.sin(2 * np.pi * (70 * t + 70 * .015 * (1 - np.exp(-t / .015)))) * env(d, .0006, .036) * 1.2; put(y, bp(N(.12), 480, 2600) * env(.12, .0006, .016), .001, 1.8)
    for k in range(9): put(y, bp(N(.05), R.uniform(350, 700), R.uniform(1200, 2400)) * env(.05, .003, .009), .02 + abs(R.standard_normal()) * .055, R.uniform(.12, .5))
    save('meat', np.tanh(y * 1.5), .92, 56)
    y = np.pad(modes(.2, [R.uniform(300, 380), R.uniform(620, 760), R.uniform(1100, 1300)], .014, [1, .8, .4]), (0, int(.12 * SR))) * 1.1; y += np.pad(np.tanh(lp(N(.2), 420) * env(.2, .0005, .026) * 4), (0, int(.12 * SR))); put(y, bp(N(.2), 400, 2300) * env(.2, .006, .04), .012, .7); save('skull', np.tanh(y * 1.4), .92, 56)
# The bigger guns: an old rifle with a wooden bark, a heavy rifle, the same kind of gun with a suppressor, and a .45 pistol.
def big(d, crack, body, low, f0, drop, tail, k, cut):
    t = T(d); y = np.tanh(6 * N(d) * env(d, .0002, crack)) + np.tanh(4 * lp(N(d), cut) * env(d, .0006, body)) * 1.2 + np.sin(2 * np.pi * (f0 * t + drop * .03 * (1 - np.exp(-t / .03)))) * env(d, .0008, low) * 2.3; return y + lp(N(d), 620) * env(d, .01, tail) * 1.25 + np.pad(modes(.2, [R.uniform(150, 190), R.uniform(310, 380), R.uniform(560, 660)], .03, [1, .6, .35]) * k, (0, int(d * SR) - int(.2 * SR)))
for i in range(3):
    save('varga', np.tanh(room(big(.95, .015, .085, .105, 48, 100, .27, 1.1, 1650 - i * 90), .8, .55, 3800) * 1.5), .97, 80); save('battle', np.tanh(room(big(1.2, .017, .1, .13, 42, 112, .34, .5, 1500 - i * 90), .95, .58, 3600) * 1.6), .98, 80)
    d = .55; t = T(d); y = np.zeros(int(d * SR)); put(y, np.tanh(3 * bp(N(.16), 210, 2200 + i * 110) * env(.16, .0003, .026)), 0, 1.45); y += np.sin(2 * np.pi * (49 * t + 95 * .026 * (1 - np.exp(-t / .026)))) * env(d, .0008, .078) * 2.2; put(y, hp(N(.24), 3200) * env(.24, .002, .05), .004, .15); put(y, clack(.09, R.uniform(980, 1120)), .026, .3); put(y, clack(.1, R.uniform(700, 800)), .074, .36); put(y, lp(N(.1), 440) * env(.1, .001, .022), .074, .65); save('bigshot', np.tanh(room(y, .5, .4, 2500) * 1.9), .97, 80)
    save('heavy', np.tanh(room(big(.8, .01, .055, .09, 55, 105, .2, .35, 1900 - i * 120), .7, .5, 3900) * 1.45), .97, 76)
def enc(a): y, br = a; return subprocess.run(['ffmpeg', '-loglevel', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libopus', '-b:a', f'{br}k', '-f', 'ogg', '-'], input=y.tobytes(), stdout=subprocess.PIPE, check=True).stdout
idx = {}; pack = bytearray(); L = [(k, i, a) for k, v in bank.items() for i, a in enumerate(v)]
with ThreadPoolExecutor(4) as ex:
    for (k, i, a), b in zip(L, ex.map(enc, [q[2] for q in L])): idx.setdefault(k, []).append([len(pack), len(b)]); pack += b
open(f'{out}/sounds.bin', 'wb').write(pack); json.dump(idx, open(f'{out}/sounds.json', 'w'), separators=(',', ':')); print(len(L), 'sounds', len(pack) // 1024, 'KB')
if len(sys.argv) > 2:  # how loud and how high each one is, for checking without ears
    for k, v in bank.items(): y = v[0][0]; F = abs(np.fft.rfft(y)) ** 2; f = np.fft.rfftfreq(len(y), 1 / SR); print(f'{k:8s} {len(y) / SR:5.2f}s peak {abs(y).max():.2f} rms {np.sqrt((y ** 2).mean()):.3f} centre {(F * f).sum() / F.sum():6.0f} Hz  above 4k {F[f > 4000].sum() / F.sum() * 100:4.1f}%')
