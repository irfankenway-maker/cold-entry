# Composes the menu's songs. Each has its own speed, key, tune and instruments, and loops without a seam.
# Which one plays when is in src/music.js. Each is a file of its own, so a phone only fetches the one it plays.
# usage: python menus.py OUT_DIR [WAV_DIR] [names]   (needs numpy, scipy and ffmpeg)
import sys, os, json, subprocess
import numpy as np
import music as M
from music import SR, T, N, hz, flt, up, saw, bow, pluck, felt, snap, tick, rise, loud
from cues import Score, line

# ---- instruments the raid music does not have
def synth(note, d, cut, att=.01, rel=.15, n=3, det=9, q=0):  # analogue: a few saw teeth through a filter; cut is one number or a start and an end
    t = T(d + rel); f = hz(note); y = np.zeros((len(t), 2)); c0, c1 = cut if isinstance(cut, tuple) else (cut, cut)
    for i in range(n): p = 0 if n == 1 else i / (n - 1) * 2 - 1; v = saw(f * 2 ** (p * det / 1200), t, M.R.uniform()); y += np.stack([v * (1 - .7 * max(0, p)), v * (1 + .7 * min(0, p))], 1) / n
    a = flt(y, c0, o=4); b = a if c0 == c1 else flt(y, c1, o=4); u = np.clip(t / d, 0, 1)[:, None]; return (a * (1 - u) + b * u) * (np.minimum(1, t / att) * np.where(t > d, np.exp(-(t - d) / (rel / 4)), 1))[:, None]
def sub(note, d): t = T(d); f = hz(note); return np.tanh(1.5 * (np.sin(2 * np.pi * f * t) + .28 * np.sin(4 * np.pi * f * t) + .12 * np.sin(6 * np.pi * f * t))) * np.minimum(1, t / .012) * np.clip((d - t) / .05, 0, 1)
def kick(vel=1, f=48): t = T(.42); return np.tanh((np.sin(2 * np.pi * (f * t + 90 * .022 * (1 - np.exp(-t / .022)))) * np.exp(-t / .13) * 1.7 + flt(N(.42), 2200) * np.exp(-t / .006) * .7) * vel) * np.minimum(1, t / .001)
def rainfall(s, g):  # rain behind a window, the same all the way round so that the loop does not show
    n = s.len; f = np.fft.rfftfreq(n, 1 / SR); shape = (f / 350) / (1 + (f / 350) ** 2) / (1 + (f / 2600) ** 4); y = np.stack([np.fft.irfft(shape * np.exp(2j * np.pi * M.R.uniform(size=len(f))), n) for _ in 'LR'], 1); y /= np.sqrt((y ** 2).mean()); u = np.arange(n) / n; s.dry[:n] += y * (g * (1 + .3 * np.sin(2 * np.pi * 3 * u)))[:, None]
hum = lambda k=.012: M.R.uniform(0, k)  # nobody plays exactly on the beat

# ---- the themes
def rain():  # Rain on the Block: somebody alone at a piano, and a cello that answers. G minor, very slow, the bass walks down by half steps.
    s = Score(24, 63); C = {'Gm': ['G2', 'D3', 'Bb3', 'D4'], 'Eb': ['Eb2', 'Bb2', 'G3', 'Bb3'], 'Bb': ['Bb2', 'F3', 'Bb3', 'D4'], 'F': ['F2', 'C3', 'A3', 'C4'], 'Cm': ['C3', 'G3', 'Eb4', 'G3'], 'DF': ['F#2', 'D3', 'A3', 'D4'], 'Dm': ['F2', 'D3', 'A3', 'D4'], 'CE': ['E2', 'C3', 'G3', 'C4'], 'GD': ['D2', 'D3', 'G3', 'Bb3'], 'Ds': ['D2', 'A2', 'G3', 'A3'], 'D': ['D2', 'A2', 'F#3', 'A3']}
    P = 'Gm DF Dm CE Eb GD Cm D Eb F Gm Bb Eb Cm Ds D Gm DF Dm CE Eb GD Cm D'.split(); rainfall(s, .011)
    for b, c in enumerate(P):
        L = C[c]; mid = 8 <= b < 16
        for i, k in enumerate((0, 1, 2, 3, 2, 3, 1, 2) if mid or b >= 16 else (0, 1, 2, 3, 2)): s.put(felt(L[k], min(3.6, s.bar - i / 2 * s.b + .3), .7 if i == 0 else .42), b, i / 2 + hum(), g=(.34 if i == 0 else .17) * (1.1 if mid else 1), pan=-.3 + .1 * k, wet=.6)
        if b >= 4: s.put(bow(L[0], s.bar, 340, .8, 1.2, .001, 5, .4), b, g=.10 if b < 8 else .17, wet=.4)
        if b >= 8:
            for n in L[1:3]: s.put(bow(n, s.bar, 700, 1.0, 1.3, .002, 6, .9), b, g=.065 if mid else .05, wet=.7)
    tune = [(0, 1, 'D5', 1), (0, 2, 'Bb4', 1), (0, 3, 'G4', 1), (1, 0, 'A4', 3), (1, 3, 'D4', 1), (2, 1, 'A4', 1), (2, 2, 'F4', 1), (2, 3, 'D4', 1), (3, 0, 'G4', 3), (3, 3, 'C4', 1), (4, 1, 'Bb4', 1), (4, 2, 'G4', 1), (4, 3, 'Eb4', 1), (5, 0, 'D4', 2), (5, 2, 'G4', 2), (6, 0, 'Eb4', 1.5), (6, 1.5, 'G4', .5), (6, 2, 'C5', 2), (7, 0, 'A4', 2), (7, 2, 'F#4', 2)]
    line(s, tune, lambda n, d: felt(n, max(3, d), 1), .44, .7, .12); line(s, [(b + 16, q, n, l) for b, q, n, l in tune], lambda n, d: felt(n, max(3, d), .85), .42, .8, .12)
    for b, q, n in ((9, 3, 'F4'), (11, 2, 'F4'), (11, 3, 'D4'), (13, 2, 'Eb4'), (13, 3, 'G4'), (15, 1, 'A4'), (15, 2, 'D5'), (15, 3, 'C5')): s.put(felt(n, 3, .5), b, q + hum(), g=.2, pan=.2, wet=1)
    cello = lambda n, d: bow(n, d * .99, 1500, .16, .5, .0055, 4, .25)
    line(s, [(8, 0, 'G3', 3), (8, 3, 'Bb3', 1), (9, 0, 'A3', 2), (9, 2, 'C4', 2), (10, 0, 'D4', 3), (10, 3, 'C4', 1), (11, 0, 'Bb3', 2), (11, 2, 'F3', 2), (12, 0, 'G3', 1.5), (12, 1.5, 'Bb3', .5), (12, 2, 'Eb4', 2), (13, 0, 'D4', 1), (13, 1, 'C4', 1), (13, 2, 'G3', 2), (14, 0, 'G3', 2), (14, 2, 'A3', 2), (15, 0, 'F#3', 4)], cello, .46, .6, -.15)
    line(s, [(16, 0, 'D3', 4), (17, 0, 'D3', 4), (18, 0, 'D3', 4), (19, 0, 'E3', 4), (20, 0, 'Eb3', 4), (21, 0, 'D3', 4), (22, 0, 'C3', 4), (23, 0, 'D3', 4)], cello, .2, .7, -.15)
    return s.mix(3.4, 2600)
def nightshift():  # Night Shift: machines, a city at three in the morning. E minor.
    s = Score(40, 108); Em, Bm, Cc, Am, Bb = ('E2', ['E3', 'B3', 'G3', 'E4', 'G4', 'E4', 'B3', 'G3']), ('B1', ['D3', 'B3', 'F#3', 'D4', 'F#4', 'D4', 'B3', 'F#3']), ('C2', ['E3', 'C4', 'G3', 'E4', 'G4', 'E4', 'C4', 'G3']), ('A1', ['E3', 'C4', 'A3', 'E4', 'G4', 'E4', 'C4', 'A3']), ('B1', ['D#3', 'B3', 'F#3', 'D#4', 'F#4', 'D#4', 'B3', 'F#3']); C = [Em, Bm, Cc, Am, Em, Bm, Am, Bb]
    for b in range(40):
        i8 = b // 2 % 8 if b < 32 else (0, 1, 6, 7)[(b - 32) // 2]; root, A = C[i8]; r = root if hz(root) > 60 else up(root); x = min(1, b / 24) if b < 32 else .35 - .02 * (b - 32); beat = 8 <= b < 32
        for i in range(16):
            v = (1, .45, .6, .8, .4, .7, .5, .85)[i % 8]; y = pluck(A[i % 8], .34, 480 + 1700 * x * v, .10, .3)
            for k, (dl, g) in enumerate(((0, 1), (.75, .36), (1.5, .16))): s.put(y, b, i / 4 + dl, g=.21 * v * g * (1 if beat else 1.35), pan=(.25, -.6, .6)[k] * (-1) ** i, wet=.35)
        if b % 2 == 0:
            for n in dict.fromkeys(A): s.put(synth(n, 2 * s.bar, (420 + 500 * x, 700 + 900 * x), 1.2, 1.4, 5, 14), b, g=.075, wet=.6)
        if b < 8 or b >= 32: s.put(sub(r, s.bar * .98), b, g=.16 if b >= 4 else .1, wet=.05)
        if beat:
            for q, l in ((0, .7), (.75, .6), (1.5, .4), (2.25, .6), (3, .45), (3.5, .4)): s.put(sub(r, l * s.b), b, q, g=.25, wet=.04); s.put(synth(r, l * s.b, (900, 260), .004, .08, 2, 6), b, q, g=.15, wet=.06)
            for q in ((0, 2.5) if b < 16 else (0, 1.75, 2.5)): s.put(kick(.9), b, q, g=.42, wet=.06)
            s.put(snap(), b, 1, g=.20, wet=.55); s.put(snap(), b, 3, g=.24, wet=.55)
            for i in range(8): s.put(tick(.05, .9), b, i / 2 + (.02 if i % 2 else 0), g=.05 if i % 2 else .028, pan=.3, wet=.15)
        if b in (7, 15): s.put(rise(2 * s.b, 200, 2000), b, 2, g=.13, wet=.5)
    T8 = [(0, 0, 'G4', 3), (0, 3, 'F#4', 1), (1, 0, 'E4', 1.5), (1, 1.5, 'B3', 2.5), (2, 0, 'D4', 3), (2, 3, 'E4', 1), (3, 0, 'F#4', 4), (4, 0, 'E4', 3), (4, 3, 'G4', 1), (5, 0, 'G4', 1.5), (5, 1.5, 'E4', 2.5), (6, 0, 'C4', 3), (6, 3, 'B3', 1), (7, 0, 'A3', 4), (8, 0, 'G4', 3), (8, 3, 'A4', 1), (9, 0, 'B4', 4), (10, 0, 'B4', 2), (10, 2, 'F#4', 2), (11, 0, 'D4', 4), (12, 0, 'E4', 2), (12, 2, 'C4', 2), (13, 0, 'A3', 4), (14, 0, 'D#4', 2), (14, 2, 'F#4', 2), (15, 0, 'B3', 4)]
    voice = lambda n, d: synth(n, d * .97, (2000, 1300), .05, .35, 3, 7) + .5 * synth(up(n, -1), d * .97, 700, .05, .35, 1)
    line(s, [(b + 16, q, n, l) for b, q, n, l in T8], voice, .36, .5); line(s, [(b + 16, q + .75, n, l) for b, q, n, l in T8 if l >= 2.5], voice, .07, .9, .6)
    line(s, [x for x in T8 if x[0] < 8] + [(b + 32, q, n, l) for b, q, n, l in T8 if b < 4] + [(b + 24, q, n, l) for b, q, n, l in T8 if b >= 12], voice, .24, .8)  # alone at the start and at the end
    line(s, [(8, 0, 'B3', 8), (10, 0, 'F#3', 8), (12, 0, 'G3', 8), (14, 0, 'A3', 7)], lambda n, d: synth(n, d * .9, (500, 1000), 1, 1.2, 3, 8), .2, .8)
    return s.mix(2.8, 2800)
# name: what composes it, how much of the upper part it gets
ALL = {'rain': (rain, .6), 'nightshift': (nightshift, 1.3)}
def make(k): M.R = np.random.default_rng(sum(map(ord, k))); return ALL[k][0]()
def finish(y, air, lu=-17):  # as loud as each other
    y = flt(np.concatenate([y[-SR:], y]), 34, 'high'); y = (y - .3 * flt(y, 95, o=1) + air * flt(y, 420, 'high', 1))[SR:]; y *= 10 ** ((lu - loud(y)) / 20); return np.where(abs(y) > .7, np.sign(y) * (.7 + .28 * np.tanh((abs(y) - .7) / .28)), y)
def pack(y, rate='96k'): n = int(M.LEAD * SR); z = np.concatenate([y[-n:], y, y[:n]]); return subprocess.run(['ffmpeg', '-loglevel', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'libopus', '-b:a', rate, '-f', 'ogg', '-'], input=z.astype(np.float32).tobytes(), stdout=subprocess.PIPE, check=True).stdout
def main():
    out = sys.argv[1]; wav = sys.argv[2] if len(sys.argv) > 2 else None; names = sys.argv[3].split(',') if len(sys.argv) > 3 else list(ALL); os.makedirs(out, exist_ok=True); from concurrent.futures import ProcessPoolExecutor; f = f'{out}/menus.json'; idx = json.load(open(f)) if os.path.exists(f) else {}; idx['lead'] = M.LEAD
    with ProcessPoolExecutor(4) as ex: got = dict(zip(names, ex.map(make, names)))
    for k in names:
        y = finish(got[k], ALL[k][1]); r = pack(y); open(f'{out}/menu-{k}.ogg', 'wb').write(r); idx[k] = round(len(y) / SR, 6)
        F = abs(np.fft.rfft(y.mean(1))) ** 2; h = np.fft.rfftfreq(len(y), 1 / SR); band = lambda a, b: F[(h >= a) & (h < b)].sum() / F.sum() * 100; print(f'{k:11s} {len(y) / SR:5.1f}s {len(r) // 1024:5d} KB peak {abs(y).max():.2f}  <120 {band(0, 120):.0f}%  120-500 {band(120, 500):.0f}%  500-2k {band(500, 2000):.0f}%  2-5k {band(2000, 5000):.1f}%  >5k {band(5000, 24000):.2f}%  seam {abs(y[0] - y[-1]).max():.3f}')
        if wav: import scipy.io.wavfile as W; os.makedirs(wav, exist_ok=True); W.write(f'{wav}/{k}.wav', SR, (y * 32767).astype(np.int16))
    json.dump(idx, open(f, 'w'), separators=(',', ':'))
if __name__ == '__main__': main()
