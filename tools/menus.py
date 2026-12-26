# Composes the other menu themes. Each has its own speed, key, tune and instruments, and loops without a seam; the first theme is in music.py.
# Which one plays when is in src/music.js. Each is a file of its own, so a phone only fetches the one it plays.
# usage: python menus.py OUT_DIR [WAV_DIR] [names]   (needs numpy, scipy and ffmpeg)
import sys, os, json, subprocess
import numpy as np
from scipy.signal import lfilter
import music as M
from music import SR, T, N, hz, flt, up, saw, bow, horn, pluck, felt, boom, tom, snap, tick, rise, loud
from cues import Score, bounce, far, line

# ---- instruments the raid music does not have
def string(note, d, damp=.35, bright=2600, pick=.17, hold=1.0):
    """A plucked steel string, worked out as one: a short scratch that runs round and round and loses its edge. hold: how long it rings."""
    f = hz(note); lap = SR / f - 1; n = int(lap); a = lap - n; t = T(d)
    x = np.zeros(len(t)); k = int(SR / f) + 1; b = flt(M.R.standard_normal(k + 400), bright)[400:]; b -= b.mean(); x[:k] = b / np.abs(b).max()
    p = max(1, int(k * pick)); x[p:] -= .85 * x[:-p].copy()
    ring = np.exp(-6.9 / (f * 5.5 * hold * (110 / f) ** .35)); loop = np.convolve([1 - a, a], [damp / 2, 1 - damp, damp / 2]) * ring
    y = lfilter([1], np.concatenate([[1], np.zeros(n - 1), -loop]), x); y = flt(y, 45, 'high'); y /= np.abs(y).max() + 1e-9
    return y * np.minimum(1, t / .0015) * np.clip((d - t) / .12, 0, 1)
def guitar(note, d, vel=1, hold=1.0): return flt(string(note, d, .6, 1200 + 1100 * vel, .2, hold), 2000) * vel  # clean, neck pickup
def lead(note, d, bend=0, drive=2.2):
    """An electric guitar that sings through a warm, half broken-up amplifier and a slow tremolo."""
    y = string(note, d + .5, .3, 2400, .28, 2.6); t = T(d + .5)[:len(y)]
    if bend or d > .8: w = -bend * np.exp(-t / .07) + .10 * np.sin(2 * np.pi * 5.1 * t) * np.clip((t - .45) / .6, 0, 1); src = np.cumsum(2 ** (w / 12)); y = np.interp(src, np.arange(len(y)), y)  # a slide up into the note, then a little vibrato
    y = np.tanh(y * drive * (1 + 1.2 * (1 - np.exp(-t / .5)))) / np.tanh(drive); y = flt(flt(y, 1900), 110, 'high')
    return y * (.84 + .16 * np.sin(2 * np.pi * 4.6 * t)) * np.where(t > d, np.exp(-(t - d) / .09), 1) * np.clip((d + .5 - t) / .05, 0, 1)
def upright(note, d, vel=1):  # a double bass, plucked with a finger
    t = T(d); f = hz(note); y = string(note, d, .7, 900, .3, .55); return np.tanh((flt(y, 900) * 1.1 + .55 * np.sin(2 * np.pi * f * t) * np.exp(-t / .55)) * 1.2) * vel * np.minimum(1, t / .004) * np.clip((d - t) / .06, 0, 1)
def tines(note, d, vel=.6):  # an electric piano late at night
    t = T(d); f = hz(note); m = np.exp(-t / .5) * vel; y = np.sin(2 * np.pi * f * t + 1.1 * m * np.sin(2 * np.pi * f * t)) + .10 * m * np.sin(2 * np.pi * f * 5 * t) * np.exp(-t / .06); y *= np.exp(-t / (1.9 * (220 / f) ** .3)) * np.minimum(1, t / .004) * np.clip((d - t) / .25, 0, 1); w = .22 * np.sin(2 * np.pi * 3.1 * t); return np.stack([y * (1 + w), y * (1 - w)], 1) * vel
def mute(note, d, vel=1, bend=.35):
    """A trumpet with a mute in it, played low and close."""
    t = T(d + .25); f = hz(note) * 2 ** ((-bend * np.exp(-t / .05) + .13 * np.sin(2 * np.pi * 5.2 * t) * np.clip((t - .35) / .5, 0, 1)) / 12); e = np.minimum(1, t / .055) * np.where(t > d, np.exp(-(t - d) / .06), 1) * (.8 + .2 * np.exp(-t / .35)); y = saw(f, t, M.R.uniform()); y = flt(y, 1500, o=1) + .9 * flt(y, [900, 1700], 'band', 1); y = flt(flt(y, 2800), 230, 'high', 1); air = flt(N(d + .25), [700, 2200], 'band')[:len(t)] * .05; return (y + air) * e * vel
def synth(note, d, cut, att=.01, rel=.15, n=3, det=9, q=0):  # analogue: a few saw teeth through a filter; cut is one number or a start and an end
    t = T(d + rel); f = hz(note); y = np.zeros((len(t), 2)); c0, c1 = cut if isinstance(cut, tuple) else (cut, cut)
    for i in range(n): p = 0 if n == 1 else i / (n - 1) * 2 - 1; v = saw(f * 2 ** (p * det / 1200), t, M.R.uniform()); y += np.stack([v * (1 - .7 * max(0, p)), v * (1 + .7 * min(0, p))], 1) / n
    a = flt(y, c0, o=4); b = a if c0 == c1 else flt(y, c1, o=4); u = np.clip(t / d, 0, 1)[:, None]; return (a * (1 - u) + b * u) * (np.minimum(1, t / att) * np.where(t > d, np.exp(-(t - d) / (rel / 4)), 1))[:, None]
def sub(note, d): t = T(d); f = hz(note); return np.tanh(1.5 * (np.sin(2 * np.pi * f * t) + .28 * np.sin(4 * np.pi * f * t) + .12 * np.sin(6 * np.pi * f * t))) * np.minimum(1, t / .012) * np.clip((d - t) / .05, 0, 1)
def kick(vel=1, f=48): t = T(.42); return np.tanh((np.sin(2 * np.pi * (f * t + 90 * .022 * (1 - np.exp(-t / .022)))) * np.exp(-t / .13) * 1.7 + flt(N(.42), 2200) * np.exp(-t / .006) * .7) * vel) * np.minimum(1, t / .001)
def snare(vel=1, d=.32): t = T(d); return np.tanh(flt(N(d), [420, 3800], 'band') * np.exp(-t / .075) * 1.5 * vel + (np.sin(2 * np.pi * 186 * t) + .6 * np.sin(2 * np.pi * 278 * t)) * np.exp(-t / .045) * vel) * np.minimum(1, t / .001)
def brush(d=.3, long=0): t = T(d); return flt(N(d), [700, 3600], 'band') * (np.sin(np.pi * np.clip(t / d, 0, 1)) ** 2 * .5 if long else np.exp(-t / .055) * np.minimum(1, t / .004))
def roll(d, a=.2, b=1):  # a field drum, far off, coming closer
    y = np.zeros(int((d + .4) * SR)); q = 0; i = 0
    while q < d: s = snare((a + (b - a) * (q / d) ** 1.6) * (.9 if i % 2 else 1) * M.R.uniform(.85, 1)); k = int(q * SR); y[k:k + len(s)] += s[:len(y) - k]; q += .066 + M.R.uniform(-.004, .004); i += 1
    return y * .7
def rainfall(s, g):  # rain behind a window, the same all the way round so that the loop does not show
    n = s.len; f = np.fft.rfftfreq(n, 1 / SR); shape = (f / 350) / (1 + (f / 350) ** 2) / (1 + (f / 2600) ** 4); y = np.stack([np.fft.irfft(shape * np.exp(2j * np.pi * M.R.uniform(size=len(f))), n) for _ in 'LR'], 1); y /= np.sqrt((y ** 2).mean()); u = np.arange(n) / n; s.dry[:n] += y * (g * (1 + .3 * np.sin(2 * np.pi * 3 * u)))[:, None]
hum = lambda k=.012: M.R.uniform(0, k)  # nobody plays exactly on the beat
PIANO = lambda n, d: felt(n, max(2.6, d), .75)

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
def sleep():  # So They Can Sleep: one electric guitar, wide open and tired, in three. The only one in a major key: C.
    s = Score(40, 84, 3); C = {'C': ['C3', 'E3', 'G3', 'C4', 'G3', 'E3'], 'Em': ['E2', 'B2', 'E3', 'G3', 'B3', 'G3'], 'Am': ['A2', 'E3', 'A3', 'C4', 'A3', 'E3'], 'F': ['F2', 'C3', 'F3', 'A3', 'C4', 'A3'], 'G': ['G2', 'D3', 'G3', 'B3', 'D4', 'B3'], 'Dm': ['D3', 'F3', 'A3', 'D4', 'A3', 'F3']}
    LOW = {'C': ('C2', 'G2'), 'Em': ('E2', 'B2'), 'Am': ('A2', 'E2'), 'F': ('F2', 'C2'), 'G': ('G2', 'D2'), 'Dm': ('D2', 'A2')}; A = 'C Em Am F C Em F G '; P = (A + A + 'Am G F C Dm F G G ' + A + A).split()
    for b, c in enumerate(P):
        full = 8 <= b < 32; k = 1 if full else 1.55 if b < 8 else 1.55 - .07 * (b - 32)
        for i, n in enumerate(C[c]): s.put(guitar(n, min(2.6, s.bar - i / 2 * s.b + .15), (.95, .5, .62, .7, .8, .55)[i], .9), b, i / 2 + hum(.018), g=(.30 if i == 0 else .23) * k, pan=-.35 if full else -.15, wet=.4)
        if full:
            r, f = LOW[c]; s.put(upright(r, 1.9 * s.b, .9), b, hum(), g=.36, wet=.1); s.put(upright(f, .9 * s.b, .6), b, 2 + hum(), g=.26, wet=.1)
            s.put(brush(.5, 1), b, 0, g=.06, pan=.25, wet=.3); s.put(brush(), b, 1, g=.07, pan=.3, wet=.35); s.put(brush(), b, 2, g=.09, pan=.2, wet=.35); s.put(brush(.2), b, 2.67, g=.04, pan=.3, wet=.3)
            if b % 2 == 0: s.put(kick(.55, 44), b, 0, g=.26, wet=.15)
        if b >= 16:
            for n in C[c][1:4]: s.put(bow(n, s.bar, 900 if b < 32 else 600, .7, 1.1, .002, 6, .9), b, g=(.07 if b < 24 else .085) if b < 32 else .05, wet=.7)
    V = [(8, 0, 'E4', 1), (8, 1, 'G4', 2), (9, 0, 'G4', 1.5), (9, 1.5, 'E4', .5), (9, 2, 'B3', 1), (10, 0, 'C4', 1), (10, 1, 'E4', 1), (10, 2, 'A4', 1), (11, 0, 'A4', 2), (11, 2, 'F4', 1), (12, 0, 'E4', 1), (12, 1, 'G4', 2), (13, 0, 'B4', 2), (13, 2, 'G4', 1), (14, 0, 'A4', 1.5), (14, 1.5, 'G4', .5), (14, 2, 'F4', 1), (15, 0, 'D4', 3)]
    B = [(16, 0, 'C5', 2), (16, 2, 'A4', 1), (17, 0, 'B4', 2), (17, 2, 'G4', 1), (18, 0, 'A4', 3), (19, 0, 'G4', 1.5), (19, 1.5, 'E4', 1.5), (20, 0, 'F4', 1), (20, 1, 'A4', 2), (21, 0, 'C5', 2), (21, 2, 'A4', 1), (22, 0, 'B4', 2), (22, 2, 'D5', 1), (23, 0, 'B4', 3)]
    soft = [(2, 0, 'C4', 1), (2, 1, 'E4', 1), (2, 2, 'A4', 1), (3, 0, 'A4', 3), (4, 0, 'E4', 1), (4, 1, 'G4', 2), (5, 0, 'G4', 3), (6, 0, 'A4', 1.5), (6, 1.5, 'G4', .5), (6, 2, 'F4', 1), (7, 0, 'D4', 3), (33, 0, 'G3', 3), (34, 1, 'E4', 1), (34, 2, 'C4', 1), (35, 0, 'A3', 3), (37, 0, 'B3', 3), (38, 1, 'A3', 1), (38, 2, 'C4', 1), (39, 0, 'B3', 3)]
    for L, g in ((V + B + [(b + 16, q, n, l) for b, q, n, l in V], .29), (soft, .17)):
        for b, q, n, l in L: y = lead(n, l * s.b * .98, .9 if l >= 2 else 0); s.put(y, b, q + hum(), g=g, pan=.2, wet=.55); s.put(flt(y, 1500), b, q + 1, g=g * .2, pan=-.5, wet=.8)
    return s.mix(3, 2600)
def hymn():  # A War We Can't Win: brass and strings, slow and proud, for the ones who go in anyway. C minor.
    s = Score(20, 58); C = {'Cm': ['C2', 'G2', 'Eb3', 'G3', 'C4'], 'Ab': ['Ab1', 'Ab2', 'Eb3', 'Ab3', 'C4'], 'Eb': ['Eb2', 'Bb2', 'G3', 'Bb3'], 'Bb': ['Bb1', 'Bb2', 'F3', 'Bb3', 'D4'], 'Fm': ['F2', 'C3', 'Ab3', 'C4'], 'G': ['G1', 'G2', 'D3', 'G3', 'B3'], 'CG': ['G1', 'G2', 'Eb3', 'G3', 'C4'], 'Dd': ['D2', 'Ab2', 'F3', 'Ab3', 'C4']}
    P = 'Cm Ab Eb Bb Cm Ab Fm G Ab Bb Cm Eb Fm CG Dd G Cm Ab Fm G'.split()
    for b, c in enumerate(P):
        part = min(4, b // 4) if b < 16 else 4; big = part in (2, 3); L = C[c]; r = L[0]
        s.put(bow(r if hz(r) > 60 else up(r), s.bar, 420, .4, 1, .001, 6, .4), b, g=(.24, .24, .28, .30, .23)[part], wet=.3)
        for i, n in enumerate(L[1:]): s.put(bow(n, s.bar, (650, 900, 1700, 2100, 650)[part], .5, 1, .003, 7, .95, .3 if big else 0), b, g=(.11, .12, .14, .16, .11)[part], wet=.55)
        if part in (1, 2, 3):
            for n in L[1:3]: s.put(horn(n, s.bar * .93, (2.4, 4, 5)[part - 1], .12, .8), b, g=(.07, .10, .12)[part - 1], wet=.6)
        if part >= 1 and part < 4: s.put(boom(2, 43, .9), b, 0, g=(.28, .5, .6)[part - 1], wet=.5)
        if big: s.put(tom(72, .8, .8), b, 2, g=.26, wet=.6); s.put(tom(72, .8, .6), b, 3.5, g=.18, wet=.6)
        if part in (1, 2, 3):
            for q, v in ((1, .5), (1.75, .28), (2, .4), (3, .55), (3.5, .28), (3.75, .35)): s.put(snare(v), b, q + hum(.006), g=(.07, .13, .15)[part - 1], pan=.15, wet=.7)
        if part == 4:
            for i, n in enumerate(L[1:4]): s.put(felt(n, 4, .5), b, i, g=.2, pan=-.1 + .1 * i, wet=.8)
    s.put(roll(2 * s.b, .1, .8), 7, 2, g=.15, pan=.15, wet=.7); s.put(roll(2 * s.b, .1, .7), 11, 2, g=.12, pan=.15, wet=.7)
    A = [(0, 0, 'G3', 2), (0, 2, 'C4', 1), (0, 3, 'D4', 1), (1, 0, 'Eb4', 3), (1, 3, 'C4', 1), (2, 0, 'Bb3', 2), (2, 2, 'G3', 1), (2, 3, 'Bb3', 1), (3, 0, 'D4', 3), (3, 3, 'Bb3', 1), (4, 0, 'G3', 2), (4, 2, 'C4', 1), (4, 3, 'D4', 1), (5, 0, 'Eb4', 2), (5, 2, 'F4', 1), (5, 3, 'Eb4', 1), (6, 0, 'C4', 2), (6, 2, 'Ab3', 2), (7, 0, 'B3', 4)]
    H = [(8, 0, 'C4', 1.5), (8, 1.5, 'D4', .5), (8, 2, 'Eb4', 2), (9, 0, 'F4', 3), (9, 3, 'D4', 1), (10, 0, 'G4', 3), (10, 3, 'F4', 1), (11, 0, 'Eb4', 2), (11, 2, 'Bb3', 2), (12, 0, 'Ab4', 2), (12, 2, 'G4', 1), (12, 3, 'F4', 1), (13, 0, 'Eb4', 2), (13, 2, 'C4', 2), (14, 0, 'D4', 2), (14, 2, 'F4', 2), (15, 0, 'D4', 2), (15, 2, 'B3', 2)]
    line(s, [x for x in A if x[0] < 4], lambda n, d: far(n, d * .95, 3, .1), .30, .75); line(s, [x for x in A if x[0] >= 4], lambda n, d: horn(n, d * .95, 4, .08, .5), .24, .65)
    line(s, H, lambda n, d: horn(n, d * .95, 6, .06, .45), .27, .55); line(s, H, lambda n, d: bow(n, d * .98, 2300, .14, .5, .005, 7, .8), .17, .6); line(s, H, lambda n, d: horn(up(n, -1), d * .95, 5, .07, .4), .13, .5)
    line(s, [(16, 0, 'G3', 2), (16, 2, 'C4', 1), (16, 3, 'D4', 1), (17, 0, 'Eb4', 4), (18, 0, 'C4', 2), (18, 2, 'Ab3', 2), (19, 0, 'G3', 4)], lambda n, d: far(n, d * .95, 2.4, .15), .28, .9)
    return s.mix(3.6, 3000)
def gearup():  # Gear Up: vests on, magazines in. Low strings, a dirty bass and a tune that will not lie down. F sharp minor.
    s = Score(52, 126); C = [('F#2', 'C#3', 'A3'), ('G2', 'D3', 'B3'), ('F#2', 'C#3', 'A3'), ('E2', 'B2', 'G#3'), ('B1', 'D3', 'F#3'), ('D2', 'A2', 'F#3'), ('G2', 'D3', 'B3'), ('C#2', 'G#2', 'F3')]; RUN = [0, 0, 2, 0, 1, 0, 2, 0, 0, 0, 2, 0, 1, 2, 1, 0]
    bass = lambda n, d: flt(np.tanh(string(n, d, .4, 1800, .15, 1.2) * 4), 1300)
    for b in range(52):
        c = C[b // 2 % 8 if b < 48 else 7]; r = c[0] if hz(c[0]) > 60 else up(c[0]); part = (0, 1, 2, 2, 3, 4, 5)[b // 8]; q3 = [up(r) if hz(up(r)) < 150 else r, c[1] if hz(c[1]) > 100 else up(c[1]), c[2]]  # 0 strings alone, 1 the band, 2 the tune, 3 it holds its breath, 4 everything, 5 dies away
        for i in range(16): a = i % 4 == 0; s.put(bounce(q3[RUN[i]], s.b / 4 * .7, (1200, 900, 900, 950, 1100, 1100)[part] * (1.2 if a else .85)), b, i / 4, g=(.27 if a else .16) * (3.4, 1.6, .75, 2, .85, 2.4 - .15 * (b - 48))[part], pan=-.25, wet=.3)
        if part in (1, 2, 4):
            for q, l in ((0, .5), (.5, .25), (.75, .5), (1.5, .5), (2, .5), (2.75, .5), (3.5, .5)): s.put(bass(r, l * s.b + .05), b, q, g=.24, wet=.05)
            for q in ((0, 1.5, 2.5) if b % 2 == 0 else (0, .75, 2.5, 3.25)): s.put(kick(1), b, q, g=.42, wet=.08)
            for q in (1, 3): s.put(snare(.9), b, q, g=.19 + .04 * (part == 4), wet=.4)
            for i in range(8): s.put(tick(.05, .9), b, i / 2, g=.05 if i % 2 else .03, pan=.35, wet=.15)
            if b % 8 == 7:
                for i, f in enumerate((110, 110, 92, 78)): s.put(tom(f, .5, .8), b, 3 + i / 4, g=.24, pan=.4 - .25 * i, wet=.35)
        else: s.put(boom(1.4, 46, .7), b, 0, g=.42, wet=.4)
        if b % 2 == 0:
            for n in (c[1], c[2]): s.put(bow(n if hz(n) > 130 else up(n), 2 * s.bar, (1000, 800, 1100, 1200, 1400, 1000)[part], .5, .8, .003, 6, .9), b, g=(.19, .07, .09, .18, .10, .17)[part], wet=.5)
        if part in (2, 4) and b % 2 == 0: s.put(horn(up(r) if hz(r) < 80 else r, 1.4 * s.b, 5, .03, .5), b, 0, g=.13, wet=.5)
        if b in (15, 39): s.put(rise(3 * s.b, 220, 2400), b, 1, g=.16, wet=.4)
    V = [(0, 0, 'F#4', 1.5), (0, 1.5, 'C#4', 1.5), (0, 3, 'A3', 1), (1, 0, 'C#4', 4), (2, 0, 'G4', 1.5), (2, 1.5, 'D4', 1.5), (2, 3, 'B3', 1), (3, 0, 'D4', 4), (4, 0, 'C#4', 2), (4, 2, 'F#4', 2), (5, 0, 'A4', 2), (5, 2, 'F#4', 2), (6, 0, 'E4', 3), (6, 3, 'F#4', 1), (7, 0, 'G#4', 2), (7, 2, 'E4', 2), (8, 0, 'D4', 3), (8, 3, 'F#4', 1), (9, 0, 'B3', 4), (10, 0, 'F#4', 3), (10, 3, 'E4', 1), (11, 0, 'D4', 2), (11, 2, 'A3', 2), (12, 0, 'B3', 2), (12, 2, 'D4', 2), (13, 0, 'G4', 4), (14, 0, 'F4', 2), (14, 2, 'G#4', 2), (15, 0, 'C#4', 4)]
    line(s, [x for x in V if x[0] < 8], lambda n, d: far(n, d * .93, 3.4, .06), .30, .7)
    line(s, [(b + 16, *x) for b, *x in V], lambda n, d: horn(n, d * .93, 5, .05, .3), .31, .5); line(s, [(b + 16, *x) for b, *x in V], lambda n, d: bow(n, d * .96, 1900, .1, .35, .005, 5, .6), .19, .5)
    line(s, [(32, 0, 'A3', 8), (34, 0, 'B3', 8), (36, 0, 'C#4', 8), (38, 0, 'B3', 7), (48, 0, 'G#3', 8), (50, 0, 'F3', 7)], lambda n, d: bow(n, d * .98, 1500, .6, .8, .005, 6, .6, .4), .36, .7)
    line(s, [(b + 32, *x) for b, *x in V if b >= 8], lambda n, d: horn(n, d * .93, 6.5, .05, .3), .27, .5); line(s, [(b + 32, *x) for b, *x in V if b >= 8], lambda n, d: bow(n, d * .96, 2400, .1, .35, .005, 7, .9), .18, .5); line(s, [(b + 32, q, up(n, -1), l) for b, q, n, l in V if b >= 8], lambda n, d: horn(n, d * .93, 5, .05, .3), .14, .5)
    return s.mix(2.2, 2800)
def lastround():  # Last Orders: an empty bar near the station after the shift. Electric piano, double bass, brushes, a muted trumpet. F minor.
    s = Score(24, 66); C = {'Bb': ('Bb1', 'F2', ['Db3', 'F3', 'Ab3', 'C4']), 'Eb': ('Eb2', 'Bb2', ['G3', 'Bb3', 'Db4', 'F4']), 'Ab': ('Ab1', 'Eb2', ['C3', 'Eb3', 'G3', 'C4']), 'Db': ('Db2', 'Ab2', ['F3', 'Ab3', 'C4', 'Eb4']), 'Gd': ('G1', 'Db2', ['F3', 'Bb3', 'Db4']), 'C7': ('C2', 'G2', ['E3', 'Bb3', 'C4']), 'Fm': ('F2', 'C3', ['Eb3', 'Ab3', 'C4'])}
    P = 'Bb Eb Ab Db Gd C7 Fm Fm '.split() * 3; rainfall(s, .006); sw = 2 / 3  # round the circle, and home at the end
    for b, c in enumerate(P):
        r, f, V = C[c]; r = r if hz(r) > 50 else up(r); f = f if hz(f) > 60 else up(f)
        for i, n in enumerate(V): s.put(tines(n, s.bar * .9, .62), b, i * .035 + hum(), g=.21 if b >= 4 else .30, pan=-.15, wet=.4)
        for n in V[1:3]: s.put(tines(n, 1.2 * s.b, .4), b, 2 + sw, g=.15, pan=-.15, wet=.4)
        if b >= 4:
            nx = C[P[(b + 1) % 24]][0]; nx = nx if hz(nx) > 50 else up(nx); s.put(upright(r, 1.9 * s.b), b, hum(), g=.42, wet=.08); s.put(upright(f, .95 * s.b, .75), b, 2 + hum(), g=.36, wet=.08); near = 12 * np.log2(hz(nx) / 440); K = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B']; m = int(round(near)) + 69 + 1; s.put(upright(K[m % 12] + str(m // 12 - 1), .9 * s.b, .6), b, 3 + hum(), g=.32, wet=.08)  # a half step above the next one, sliding home
            for q, l in ((0, 1), (2, 1)): s.put(brush(s.b * .95, 1), b, q, g=.07, pan=.25, wet=.2)
            for q, g in ((1, .11), (1 + sw, .05), (3, .12), (3 + sw, .05)): s.put(brush(), b, q + hum(), g=g, pan=.2, wet=.25)
            if b % 2 == 0: s.put(kick(.4, 46), b, 0, g=.2, wet=.1)
    V = [(0, 1, 'F4', 1.5), (0, 2 + sw, 'Eb4', 1 / 3), (0, 3, 'Db4', 1), (1, 0, 'G4', 2.5), (1, 3, 'F4', 1), (2, 0, 'Eb4', 1.5), (2, 2, 'C4', 1), (2, 3, 'Eb4', 1), (3, 0, 'Ab4', 3), (4, 1, 'G4', 1), (4, 2, 'F4', 1), (4, 3, 'Db4', 1), (5, 0, 'E4', 1.8), (5, 2, 'G4', 1.6), (6, 0, 'Ab4', 1.6), (6, 2, 'G4', sw), (6, 2 + sw, 'F4', 1.2), (7, 0, 'C4', 3),
         (16, 0, 'Bb4', 1.6), (16, 2, 'Ab4', 1), (16, 3, 'F4', 1), (17, 0, 'G4', 3), (18, 0, 'C5', 2), (18, 2, 'Bb4', sw), (18, 2 + sw, 'G4', 1.2), (19, 0, 'F4', 3), (20, 1, 'Db4', 1), (20, 2, 'F4', 1), (20, 3, 'Bb4', 1), (21, 0, 'G4', 1.8), (21, 2, 'E4', 1.6), (22, 0, 'F4', 1.6), (22, 2, 'Ab4', sw), (22, 2 + sw, 'G4', 1 / 3), (22, 3, 'F4', 1), (23, 0, 'C4', 3.4)]
    line(s, V, lambda n, d: mute(n, d * .93, .95), .27, .55, .12)
    for b, q, n in ((8, 0, 'F4'), (8, 1, 'Ab4'), (8, 2, 'Db5'), (9, 0, 'Bb4'), (9, 1 + sw, 'G4'), (9, 2 + sw, 'F4'), (10, 0, 'Eb4'), (10, 1, 'Ab4'), (10, 2, 'C5'), (11, 0, 'Ab4'), (11, 2, 'F4'), (12, 1, 'Bb4'), (12, 2, 'G4'), (13, 0, 'E4'), (13, 1, 'G4'), (13, 2, 'Bb4'), (14, 0, 'Ab4'), (14, 1 + sw, 'F4'), (14, 2 + sw, 'C4'), (15, 0, 'F4'), (15, 2, 'C4')): s.put(tines(n, 1.9, .85), b, q + hum(), g=.27, pan=.1, wet=.5)
    for b in range(16, 24):
        for n in C[P[b]][2][:3]: s.put(bow(n, s.bar, 750, .8, 1.2, .002, 6, .9), b, g=.055, wet=.6)
    return s.mix(2.4, 2600)

# name: what composes it, how much of the upper part it gets
ALL = {'rain': (rain, .6), 'nightshift': (nightshift, 1.3), 'sleep': (sleep, .25), 'hymn': (hymn, 1), 'gearup': (gearup, .9), 'lastround': (lastround, .4)}
def make(k): M.R = np.random.default_rng(sum(map(ord, k))); return ALL[k][0]()
def finish(y, air, lu=-17):  # the same loudness and tone as the first theme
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
