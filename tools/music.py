# Composes the game's music: a menu theme and the three quiet layers a raid mixes as it goes, all in D minor at 96 beats a minute.
# How loud each piece plays in the game is LOUD in src/music.js.
# usage: python music.py OUT_DIR [WAV_DIR]   (needs numpy, scipy and ffmpeg)
import numpy as np, sys, json, subprocess, os
from scipy.signal import butter, sosfilt, fftconvolve
SR = 48000; B = 60 / 96; BAR = 4 * B; LEAD = .1; R = np.random.default_rng(11)
def flt(x, f, kind='low', o=2): return sosfilt(butter(o, f, kind, fs=SR, output='sos'), x, axis=0)
KEY = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
def hz(n): return 440 * 2 ** ((KEY[n[0]] + ('#' in n) - ('b' in n[1:]) + 12 * (int(n[-1]) + 1) - 69) / 12)
T = lambda d: np.arange(int(d * SR)) / SR
N = lambda d: R.standard_normal(int(d * SR))
class Song:
    def __init__(s, bars, tail=5): s.len = int(round(bars * BAR * SR)); s.dry = np.zeros((s.len + int(tail * SR), 2)); s.wet = np.zeros_like(s.dry)
    def put(s, x, bar, beat=0, g=1, pan=0, wet=.3):  # bars and beats count from 0
        i = int(round((bar * BAR + beat * B) * SR)); x = x if x.ndim == 2 else np.stack([x * np.cos((pan + 1) * np.pi / 4), x * np.sin((pan + 1) * np.pi / 4)], 1) * 1.2
        if i < 0: x = x[-i:]; i = 0
        n = min(len(x), len(s.dry) - i); s.dry[i:i + n] += x[:n] * g; s.wet[i:i + n] += x[:n] * g * wet
    def mix(s, hall=2.8, cut=3000):  # what still sounds at the end carries on at the start, so it loops without a seam
        t = T(hall); ir = np.stack([flt(flt(R.standard_normal(len(t)), cut), 110, 'high') * np.exp(-t / (hall / 5.5)) * np.minimum(1, t / .025) for _ in 'LR'], 1); ir /= np.sqrt((ir ** 2).sum(0)); w = np.stack([fftconvolve(s.wet[:, c], ir[:, c]) for c in (0, 1)], 1); y = np.zeros((s.len * 2, 2)); n = min(len(s.dry), len(y)); y[:n] += s.dry[:n]; n = min(len(w), len(y)); y[:n] += w[:n]; return y[:s.len] + y[s.len:]
def saw(f, t, ph):  # a clean saw tooth; f may change over time
    dt = np.broadcast_to(f, t.shape) / SR; p = (ph + np.cumsum(dt)) % 1; y = 2 * p - 1; a = p < dt; y[a] -= 2 * (p / dt)[a] - (p / dt)[a] ** 2 - 1; b = p > 1 - dt; u = ((p - 1) / dt)[b]; y[b] -= u ** 2 + 2 * u + 1; return y
def bow(note, d, cut=1500, att=.5, rel=.7, vib=.0035, n=6, spread=.8, swell=0):  # a section of strings
    t = T(d + rel); y = np.zeros((len(t), 2)); f = hz(note)
    for i in range(n): c = R.uniform(-1, 1); v = saw(f * 2 ** (c * 8 / 1200) * (1 + vib * np.sin(2 * np.pi * R.uniform(4.6, 5.6) * t + R.uniform(0, 6)) * np.minimum(1, t / .9)), t, R.uniform()); p = spread * (i / max(1, n - 1) * 2 - 1); y += np.stack([v * np.cos((p + 1) * np.pi / 4), v * np.sin((p + 1) * np.pi / 4)], 1)
    e = np.minimum(1, t / att) ** 1.3 * np.where(t > d, np.exp(-(t - d) / (rel / 4)), 1) * (1 + swell * np.clip(t / d, 0, 1) ** 2); y = y / n * e[:, None]; lo = flt(y, cut * .55); hi = flt(y, cut); k = np.clip(e / (1 + swell), 0, 1)[:, None]; return flt(lo * (1 - k) + hi * k, max(40, f * .7), 'high', 1)
def horn(note, d, bright=7, att=.07, rel=.35, det=6, grit=1.4):  # low brass: opens up as it is blown harder
    t = T(d + rel); f = hz(note); e = np.minimum(1, t / att) * np.where(t > d, np.exp(-(t - d) / (rel / 4)), 1) * (.72 + .28 * np.exp(-t / .5)); y = np.zeros((len(t), 2))
    for i in range(3): p = 2 * np.pi * f * 2 ** ((i - 1) * det / 1200) * t + .02 * np.sin(2 * np.pi * 5 * t) * np.minimum(1, t / .8) + R.uniform(0, 6); v = sum(np.sin(k * p) * np.exp(-k / (.6 + bright * e ** 1.5)) for k in range(1, 26) if k * f < 5200); y += np.stack([v * (1 - .25 * i), v * (.5 + .25 * i)], 1)
    return np.tanh(y * grit / 2.4) * e[:, None]
def pluck(note, d=.32, cut=900, dec=.09, body=1):  # the pulse under everything
    t = T(d); f = hz(note); c = 130 + cut * np.exp(-t / dec); v = sum(np.sin(2 * np.pi * k * f * t) / k * np.exp(-(k * f / c) ** 2) for k in range(1, 30) if k * f < 6000); v = v + body * .6 * np.sin(2 * np.pi * f * t); return np.tanh(v * 1.3) * np.minimum(1, t / .003) * np.exp(-t / (d * .45)) * np.clip((d - t) / .03, 0, 1)
def felt(note, d=3.2, vel=1):  # a piano with felt on its hammers
    t = T(d); f = hz(note); y = sum(np.sin(2 * np.pi * f * k * np.sqrt(1 + .0004 * k * k) * t * (1 + s) + R.uniform(0, 6)) * np.exp(-k * (.72 - .14 * vel)) * np.exp(-t * (.75 + .42 * k) * (f / 260) ** .4) for k in range(1, 9) for s in (0, .0007) if f * k < 5000); return y * np.minimum(1, t / .006) * np.clip((d - t) / .2, 0, 1) + flt(N(d), 500) * np.exp(-t / .02) * .18 * vel
def boom(d=1.6, f=46, vel=1): t = T(d); return np.tanh((np.sin(2 * np.pi * (f * t + 60 * .035 * (1 - np.exp(-t / .035)))) * np.exp(-t / .34) * 1.5 + flt(N(d), 420) * np.exp(-t / .05) * 2.4) * vel) * np.minimum(1, t / .002)
def tom(f=88, d=.7, vel=1): t = T(d); return np.tanh((np.sin(2 * np.pi * (f * t + 40 * .03 * (1 - np.exp(-t / .03)))) * np.exp(-t / .14) * 1.3 + flt(N(d), 900) * np.exp(-t / .03) * 1.6) * vel)
def snap(d=.4): t = T(d); return (flt(N(d), [260, 2600], 'band') * np.exp(-t / .07) * 1.5 + np.sin(2 * np.pi * 170 * t) * np.exp(-t / .05)) * np.minimum(1, t / .002)
def tick(d=.06, hi=1): t = T(d); return flt(N(d), [1500 * hi, 4600], 'band') * np.exp(-t / .009) * np.minimum(1, t / .001)
def rise(d, lo=200, hi=2600): t = T(d); u = t / d; a = flt(N(d), lo * 2); b = flt(N(d), [lo * 2, hi], 'band'); y = (a * (1 - u) + b * u) * u ** 2.5; return np.stack([y, np.roll(y, 311)], 1) * np.clip((d - t) / .02, 0, 1)[:, None]
CH = {'Dm': ('D2', ['D3', 'A3', 'D4', 'F4']), 'Bb': ('Bb1', ['D3', 'Bb3', 'D4', 'F4']), 'F': ('F1', ['C3', 'A3', 'C4', 'F4']), 'C': ('C2', ['C3', 'G3', 'C4', 'E4']), 'Gm': ('G1', ['D3', 'G3', 'Bb3', 'D4']), 'A': ('A1', ['E3', 'A3', 'C#4', 'E4']), 'Asus': ('A1', ['E3', 'A3', 'D4', 'E4'])}
up = lambda n, k=1: n[:-1] + str(int(n[-1]) + k)
# ---- the menu: a slow, dark march with one long tune in it. 40 bars, 100 seconds.
PROG = ['Dm', 'Bb', 'F', 'C', 'Dm', 'Bb', 'Gm', 'A']
TUNE = [[('D4', 0, 3), ('E4', 3, 1)], [('F4', 0, 3), ('D4', 3, 1)], [('C5', 0, 3), ('A4', 3, 1)], [('G4', 0, 2), ('E4', 2, 2)], [('A4', 0, 3), ('D5', 3, 1)], [('F5', 0, 3), ('D5', 3, 1)], [('Bb4', 0, 2), ('D5', 2, 1), ('C5', 3, 1)], [('C#5', 0, 2), ('A4', 2, 2)]]
LAST = TUNE[:5] + [[('F5', 0, 2), ('G5', 2, 1), ('F5', 3, 1)], [('D5', 0, 3), ('G5', 3, 1)], [('E5', 0, 2), ('C#5', 2, 2)]]
FALL = {'Dm': ['D4', 'A4', 'F4', 'A4'], 'Bb': ['D4', 'Bb4', 'F4', 'Bb4'], 'F': ['C4', 'A4', 'F4', 'A4'], 'C': ['C4', 'G4', 'E4', 'G4'], 'Gm': ['D4', 'Bb4', 'G4', 'Bb4'], 'A': ['C#4', 'A4', 'E4', 'A4'], 'Asus': ['D4', 'A4', 'E4', 'A4']}
def theme():
    s = Song(40)
    for b in range(40):
        c = PROG[b % 8]; root, tri = CH[c]; part = b // 8; k = b % 8  # 0 alone, 1 the pulse, 2 the tune, 3 everything, 4 falls away
        if not (part == 0 and k < 4): s.put(bow(root, BAR, 420, .25, .6, n=5, spread=.3), b, g=.34, wet=.15)
        else: s.put(bow('D2', BAR, 260, .8, 1, n=4, spread=.4), b, g=.30, wet=.3)
        for i, n in enumerate(tri): s.put(bow(n, BAR, [620, 850, 1250, 1900, 800][part], .55, .9, swell=.25), b, g=[.10, .12, .15, .19, .12][part], wet=.45)
        if part in (0, 1, 4) or k in (3, 7):
            for i, n in enumerate(FALL[c]): s.put(felt(n, 3, .8 if i == 0 else .5), b, i, g=[.30, .26, .16, .15, .28][part], pan=-.25 + .17 * i, wet=.6)
        if part >= 1 and not (part == 4 and k > 5):
            for i in range(16): a = (i in (0, 6, 12)); n = root if i % 8 != 6 else up(root) ; s.put(pluck(n if hz(n) > 48 else up(n), .3, [0, 520, 800, 1150, 500][part] * (1.5 if a else .8), .07), b, i / 4, g=(.30 if a else .17) * [0, .8, 1, 1.05, .7][part], pan=.12 * (-1) ** i, wet=.1)
        if part in (1, 2, 3) or (part == 4 and k < 4): s.put(boom(1.8, 44, 1.1), b, 0, g=[0, .42, .6, .72, .4][part], wet=.35)
        if part in (2, 3): s.put(boom(1.2, 50, .8), b, 2.5, g=.34, wet=.3); s.put(snap(), b, 2, g=.20 + .09 * (part == 3), wet=.7)
        if part == 3:
            for i, (q, v) in enumerate(((.75, .5), (1.5, .7), (3, .6), (3.5, .8), (3.75, .9))): s.put(tom(82 + 12 * (i % 3), .6, v), b, q, g=.20, pan=.5 - .25 * i, wet=.4)
            s.put(horn(up(root) if hz(root) < 60 else root, 1.7 * B, 6), b, 0, g=.17, wet=.4)
        if part >= 1 and part < 4:
            for i in range(8): s.put(tick(), b, i / 2 + (.0 if i % 2 == 0 else .01), g=.035 + .02 * (i % 2), pan=.4 * (-1) ** i, wet=.25)
        if part in (2, 3, 4) and not (part == 4 and k >= 4):
            for n, q, l in (TUNE if part != 3 else LAST)[k]:
                if part == 4: s.put(felt(n, 3.4, .9), b, q, g=.34, pan=.1, wet=.7); continue
                s.put(bow(n, l * B * .96, 2100 + 700 * (part == 3), .12, .35, .006, 5, .5), b, q, g=.27, wet=.5)
                if part == 3: s.put(horn(up(n, -1), l * B * .94, 6.5, .06, .3), b, q, g=.17, wet=.5); s.put(bow(up(n, 1) if hz(n) < 480 else n, l * B * .96, 2600, .15, .35, .006, 5, .9), b, q, g=.08, wet=.6)
                else: s.put(horn(up(n, -1), l * B * .94, 2.6, .12, .3), b, q, g=.12, wet=.5)
        if k == 7 and part < 3: s.put(rise(2 * B), b, 2, g=.10 + .05 * part, wet=.4)
    return s.mix()
# ---- the raid: a background you feel more than hear. No tune, no drums, no brass. One low note that never moves, and a slow line above it that keeps leaning
# (D minor with a raised seventh). Two bars to a step, the same steps in every layer, so any mix of them fits.
STEP = [('A3', 'F4'), ('A3', 'E4'), ('Bb3', 'D4'), ('G3', 'D4'), ('Bb3', 'G4'), ('G3', 'E4'), ('A3', 'D4'), ('A3', 'C#4')]
def shiver(note, d, cut, g=1, rate=7.5):  # strings trembling very softly
    y = bow(note, d, cut, 1.8, 1.4, .002, 7, .9); t = T(d + 1.4)[:len(y)]; w = .62 + .38 * np.sin(2 * np.pi * (rate * t + .35 * np.sin(2 * np.pi * .4 * t))); return y * w[:, None] * g
def floor(s, bars, g):  # the low note, breathing
    for b in range(0, bars, 2): s.put(bow('D2', 2 * BAR, 300, 1.8, 2, .001, 5, .4), b, g=.30 * g, wet=.3); s.put(bow('A2', 2 * BAR, 340, 2.2, 2, .001, 4, .6), b, g=(.16 if b % 4 else .10) * g, wet=.4)
def calm():  # a held breath, and a piano far away once in a while
    s = Song(32); floor(s, 32, 1)
    for b in range(0, 32, 2): lo, hi = STEP[b // 2 % 8]; s.put(bow(lo, 2 * BAR, 520, 2, 2, .002, 5, .9), b, g=.12, wet=.7); s.put(bow(hi, 2 * BAR, 620, 2.4, 2, .002, 5, .9), b, g=.055, wet=.8)
    for b, q, n in ((3, 1, 'A4'), (3, 2.5, 'F4'), (9, 2, 'D4'), (14, 1, 'E4'), (15, 0, 'C#4'), (20, 2, 'Bb4'), (21, .5, 'G4'), (27, 1, 'D4'), (30, 2, 'E4')): s.put(felt(n, 3.6, .4), b, q, g=.15, pan=R.uniform(-.5, .5), wet=1.3)
    return s.mix(4, 1800)
def tense():  # somebody may be behind the next door: a muted pulse, and the line starts to tremble
    s = Song(16)
    for b in range(16):
        for i in range(8): s.put(pluck('D2' if i != 5 else 'A2', .34, 230 + 90 * (i == 0) + 60 * (b % 8 > 5), .06, .8), b, i / 2, g=[.30, .13, .19, .13, .25, .15, .19, .13][i], pan=.1 * (-1) ** i, wet=.2)
        for i in (1, 3): s.put(tick(.05, .7), b, i, g=.022, pan=.4 * (i - 2), wet=.5)
    for b in range(0, 16, 2): lo, hi = STEP[b // 2 % 8]; s.put(shiver(hi, 2 * BAR * .97, 1000), b, g=.15, wet=.6); s.put(shiver(lo, 2 * BAR * .97, 760, 1, 6.8), b, g=.13, wet=.6)
    return s.mix(3.2, 2200)
def fight():  # shots: the pulse runs, low strings with it, a heart under them
    s = Song(16); RUN = [0, 0, 1, 0, 0, 2, 0, 1, 0, 0, 1, 0, 2, 0, 1, 0]
    for b in range(16):
        lo, hi = STEP[b // 2 % 8]; low = up(lo, -1); N3 = ['D3', low if hz(low) > 100 else lo, 'A2']
        for i in range(16): a = i % 4 == 0; s.put(bow(N3[RUN[i]], B / 4 * .62, 950 if a else 700, .014, .1, 0, 5, .7), b, i / 4, g=.30 if a else .19, wet=.3)
        for i in range(8): s.put(pluck('D2', .3, 420 if i % 2 == 0 else 280, .07), b, i / 2, g=.27 if i % 2 == 0 else .19, wet=.12)
        s.put(boom(1.2, 42, .55), b, 0, g=.34, wet=.3); s.put(boom(1.1, 40, .4), b, .5, g=.24, wet=.3)
    for b in range(0, 16, 2): lo, hi = STEP[b // 2 % 8]; s.put(shiver(hi, 2 * BAR * .97, 1300, 1, 9), b, g=.17, wet=.5); s.put(shiver(lo, 2 * BAR * .97, 1000, 1, 8.4), b, g=.13, wet=.5)
    return s.mix(2.6, 2600)
def cue(kind):  # the end of a raid: a door closing on it, or a chord left hanging
    s = Song(5, 5)
    if kind == 'won':
        for n in ('D2', 'A2', 'D3', 'F#3', 'A3'): s.put(horn(n, 3.4 * B, 5, .06, 1.2), 0, 0, g=.15, wet=.5)
        for i, (n, q) in enumerate((('A4', 0), ('D5', 1), ('E5', 2), ('F#5', 3), ('D5', 5))): s.put(felt(n, 3.6, .9), 0, q, g=.34, pan=-.2 + .1 * i, wet=.8)
        for n in ('D3', 'A3', 'D4', 'F#4'): s.put(bow(n, 7 * B, 1500, .4, 2.4, swell=-.3), 0, 0, g=.15, wet=.6)
        s.put(boom(2, 42, 1.2), 0, 0, g=.7, wet=.4)
    else:
        for n in ('D2', 'Eb3', 'A2'): s.put(bow(n, 6 * B, 700, .05, 2.6, .002, 6, .8, -.6), 0, 0, g=.24, wet=.6)
        s.put(boom(2.2, 38, 1.2), 0, 0, g=.8, wet=.5); s.put(felt('D4', 4, .7), 0, 2, g=.3, wet=1); s.put(felt('Eb4', 4, .5), 0, 3.5, g=.22, wet=1); s.put(boom(2, 36, .7), 0, 4, g=.4, wet=.6)
    y = s.mix(3.4); y[-int(1.2 * SR):] *= np.linspace(1, 0, int(1.2 * SR))[:, None] ** 2; return y
def loud(y): x = flt(y, 60, 'high'); w = int(.4 * SR); p = np.array([(x[i:i + w] ** 2).mean() for i in range(0, len(x) - w, w // 2)]); p = p[p > p.max() * .01]; return 10 * np.log10(p.mean())
def main():
    out = sys.argv[1]; os.makedirs(out, exist_ok=True); from concurrent.futures import ProcessPoolExecutor; jobs = {'menu': (theme, (), -17, 112, 1, 1), 'calm': (calm, (), -25, 72, 1, 1.4), 'tense': (tense, (), -24, 80, 1, 1.8), 'fight': (fight, (), -22, 88, 1, 1.4), 'won': (cue, ('won',), -19, 88, 0, .2), 'lost': (cue, ('lost',), -20, 80, 0, .8)}; idx = {'lead': LEAD, 'bar': BAR}; pack = bytearray()
    with ProcessPoolExecutor(4) as ex: got = {k: ex.submit(f, *a) for k, (f, a, *_) in jobs.items()}
    for k, (_, _, lu, br, loop, air) in jobs.items():  # air: more of the upper part, because that is all a small speaker plays
        y = flt(got[k].result(), 34, 'high'); y = y - .3 * flt(y, 95, o=1) + air * flt(y, 420, 'high', 1); y *= 10 ** ((lu - loud(y)) / 20); y = np.where(abs(y) > .7, np.sign(y) * (.7 + .28 * np.tanh((abs(y) - .7) / .28)), y); n = int(LEAD * SR); z = np.concatenate([y[-n:], y, y[:n]]) if loop else y  # a little of each end again, so the loop point is never at the edge of the file
        r = subprocess.run(['ffmpeg', '-loglevel', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'libopus', '-b:a', f'{br}k', '-f', 'ogg', '-'], input=z.astype(np.float32).tobytes(), stdout=subprocess.PIPE, check=True).stdout; idx[k] = [len(pack), len(r), round(len(y) / SR, 6)]; pack += r; F = (abs(np.fft.rfft(y[:, 0])) ** 2); f = np.fft.rfftfreq(len(y), 1 / SR); band = lambda a, b: F[(f >= a) & (f < b)].sum() / F.sum() * 100
        print(f'{k:6s} {len(y) / SR:6.1f}s {len(r) // 1024:5d} KB peak {abs(y).max():.2f} rms {np.sqrt((y ** 2).mean()):.3f}  <120 {band(0, 120):.0f}%  120-500 {band(120, 500):.0f}%  500-2k {band(500, 2000):.0f}%  2-5k {band(2000, 5000):.1f}%  >5k {band(5000, 24000):.2f}%  seam {abs(y[0] - y[-1]).max():.3f}')
        if len(sys.argv) > 2: os.makedirs(sys.argv[2], exist_ok=True); import scipy.io.wavfile as W; W.write(f'{sys.argv[2]}/{k}.wav', SR, (y * 32767).astype(np.int16))
    open(f'{out}/music.bin', 'wb').write(pack); json.dump(idx, open(f'{out}/music.json', 'w'), separators=(',', ':')); print(len(pack) // 1024, 'KB')
if __name__ == '__main__': main()
