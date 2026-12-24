# Composes the pieces that come and go in a raid, in the manner of a quiet military thriller: six for creeping, three for shooting, two for the breath after it.
# Each has its own speed, key and tune. When and how loud they play is in src/music.js.
# usage: python cues.py OUT_DIR [WAV_DIR] [names]   (needs numpy, scipy and ffmpeg)
import sys, os, json, subprocess
import numpy as np
from scipy.signal import fftconvolve
import music as M
from music import SR, T, N, hz, flt, up, bow, horn, pluck, felt, boom, tom, tick, rise, loud
class Score(M.Song):
    """Like Song, with its own speed (beats a minute) and beats in a bar."""
    def __init__(s, bars, bpm, beats=4, tail=6): s.b = 60 / bpm; s.bar = beats * s.b; s.len = int(round(bars * s.bar * SR)); s.dry = np.zeros((s.len + int(tail * SR), 2)); s.wet = np.zeros_like(s.dry)
    def put(s, x, bar, beat=0, g=1, pan=0, wet=.3):
        i = int(round((bar * s.bar + beat * s.b) * SR)); x = x if x.ndim == 2 else np.stack([x * np.cos((pan + 1) * np.pi / 4), x * np.sin((pan + 1) * np.pi / 4)], 1) * 1.2; n = min(len(x), len(s.dry) - i); s.dry[i:i + n] += x[:n] * g; s.wet[i:i + n] += x[:n] * g * wet
    def once(s, hall=3.4, cut=2600):
        """The piece as it is, with its echo dying away at the end."""
        t = T(hall); ir = np.stack([flt(flt(M.R.standard_normal(len(t)), cut), 110, 'high') * np.exp(-t / (hall / 5.5)) * np.minimum(1, t / .025) for _ in 'LR'], 1); ir /= np.sqrt((ir ** 2).sum(0)); y = s.dry + np.stack([fftconvolve(s.wet[:, c], ir[:, c])[:len(s.dry)] for c in (0, 1)], 1); e = int(3 * SR); y[-e:] *= np.linspace(1, 0, e)[:, None] ** 1.5; return y
def bounce(note, d=.16, cut=900): return bow(note, d, cut, .012, .13, 0, 6, .7)  # a bow that bounces off the string
def far(note, d, bright=2.2, att=.5): return horn(note, d, bright, att, 1.2, 5, .9)  # a horn in the next valley
def line(s, notes, f, g, wet=.6, pan=0):
    """notes: (bar, beat, note, beats)"""
    for b, q, n, l in notes: s.put(f(n, l * s.b), b, q, g=g, pan=pan, wet=wet)
def pad(s, b, tones, bars, g, cut=700, att=1.4):
    for i, n in enumerate(tones): s.put(bow(n, bars * s.bar, cut, att, 1.6, .002, 6, .9), b, g=g * (1.3 if i == 0 else 1), wet=.6)
def approach():  # boots on wet stone: a small piano figure that does not stop, and one cello
    s = Score(12, 84); P = [('D2', ['D4', 'A4', 'F4', 'A4']), ('D2', ['D4', 'Bb4', 'F4', 'Bb4']), ('G1', ['D4', 'Bb4', 'G4', 'Bb4']), ('A1', ['C#4', 'A4', 'E4', 'A4'])]
    for b in range(12):
        root, F = P[b % 4 if b < 11 else 0]
        for i in range(8 if b < 11 else 1): s.put(felt(F[i % 4], 2.2, .55 if i % 4 == 0 else .3), b, i / 2, g=.17 if i % 4 == 0 else .11, pan=-.3 + .12 * (i % 4), wet=.9)
        s.put(bow(up(root) if root[0] == 'G' else root, s.bar, 330, .9, 1.2, .001, 5, .4), b, g=.30, wet=.3)
        if b >= 2: s.put(pluck('D2', .4, 240, .06), b, 0, g=.24, wet=.2); s.put(pluck('D2', .4, 200, .06), b, 2.5, g=.16, wet=.2)
    line(s, [(4, 0, 'A3', 3), (4, 3, 'Bb3', 1), (5, 0, 'A3', 2), (5, 2, 'G3', 1), (5, 3, 'F3', 1), (6, 0, 'G3', 3), (6, 3, 'A3', 1), (7, 0, 'E3', 4), (8, 0, 'D4', 3), (8, 3, 'C4', 1), (9, 0, 'Bb3', 2), (9, 2, 'F3', 2), (10, 0, 'G3', 2), (10, 2, 'E3', 2), (11, 0, 'D3', 4)], lambda n, d: bow(n, d * .97, 1300, .18, .5, .005, 4, .3), .22)
    return s.once()
def nightwork():  # a muted pulse in threes, and brass that opens like a slow door
    s = Score(14, 104); H = [('E3', 'B3'), ('E3', 'B3'), ('G3', 'D4'), ('F#3', 'B3'), ('C3', 'G3'), ('E3', 'B3'), ('D3', 'A3'), ('A2', 'E3'), ('E3', 'B3'), ('D3', 'A3'), ('E3', 'B3')]
    for b in range(14):
        for i in range(16):
            if i in (0, 3, 6, 8, 11, 14): s.put(pluck('E2' if i not in (6, 14) else 'B2', .3, 300 + 160 * min(1, b / 8) * (i % 8 == 0), .06, .8), b, i / 4, g=(.28 if i % 8 == 0 else .17) * min(1, .4 + b / 5) * (1 if b < 13 else .5), pan=.16 * (-1) ** i, wet=.2)
        for i in range(8): s.put(tick(.05, .7), b, i / 2 + .25, g=.016, pan=.5 * (-1) ** i, wet=.5)
        if b >= 2 and b < 13:
            lo, hi = H[b - 2]; s.put(far(lo, s.bar * .9, 2.6, .9), b, g=.11, wet=.8); s.put(far(hi, s.bar * .85, 2, 1.1), b, g=.07, wet=.8)
        if b % 2 == 0: s.put(bow('E2', 2 * s.bar, 280, 1, 1.5, .001, 5, .4), b, g=.22, wet=.3)
    line(s, [(6, 0, 'E4', 3), (6, 3, 'F#4', 1), (7, 0, 'G4', 3), (7, 3, 'E4', 1), (8, 0, 'D4', 4), (9, 0, 'C#4', 4), (10, 0, 'E4', 2), (10, 2, 'G4', 2), (11, 0, 'F#4', 3), (11, 3, 'D4', 1), (12, 0, 'E4', 6)], lambda n, d: bow(n, d * .98, 1200, .4, .9, .004, 6, .8), .13)
    return s.once()
def corridor():  # five beats to a bar, so it never quite settles
    s = Score(9, 92, 5); L = [('C2', 'Eb4', 'G3'), ('C2', 'D4', 'G3'), ('Ab1', 'C4', 'Eb3'), ('Ab1', 'Eb4', 'Ab3'), ('F2', 'Ab4', 'C4'), ('F2', 'G4', 'C4'), ('G1', 'F4', 'B3'), ('G1', 'D4', 'B3'), ('C2', 'C4', 'Eb3')]
    for b in range(9):
        root, hi, lo = L[b]; r = root if hz(root) > 60 else up(root)
        for q, v in ((0, 1), (1.5, .5), (3, .8), (4, .45)): s.put(pluck(r, .5, 260 * v + 120, .07, .9), b, q, g=.27 * v, wet=.25)
        s.put(M.shiver(hi, s.bar * .96, 900, 1, 6.5), b, g=.14, wet=.8); s.put(M.shiver(lo, s.bar * .96, 700, 1, 6), b, g=.13, wet=.8); s.put(bow(r, s.bar, 300, .8, 1.2, .001, 5, .4), b, g=.22, wet=.3)
        if b % 2: s.put(felt(up(hi) if hz(hi) < 270 else hi, 3.4, .4), b, 2, g=.17, pan=.3, wet=1.2); s.put(felt(up(lo), 3.4, .3), b, 3.5, g=.13, pan=-.3, wet=1.2)
    return s.once(4)
def brothers():  # the ones who did not come back: a horn, and strings that hold it up
    s = Score(9, 66); C = [['G2', 'D3', 'Bb3'], ['Eb2', 'Bb2', 'G3'], ['C3', 'G3', 'Eb4'], ['D3', 'A3', 'F#4'], ['G2', 'D3', 'Bb3'], ['Bb2', 'F3', 'D4'], ['C3', 'G3', 'Eb4'], ['D3', 'A3', 'F#3'], ['G2', 'D3', 'Bb3']]
    for b, c in enumerate(C): pad(s, b, c, 1, .12, 760, .9); s.put(bow(c[0] if hz(c[0]) < 100 else up(c[0], -1), s.bar, 300, .7, 1.4, .001, 5, .4), b, g=.22, wet=.3)
    line(s, [(0, 2, 'D3', 1), (0, 3, 'G3', 1), (1, 0, 'Bb3', 2.5), (1, 2.5, 'A3', .5), (1, 3, 'G3', 1), (2, 0, 'C4', 2), (2, 2, 'Bb3', 1), (2, 3, 'G3', 1), (3, 0, 'A3', 3), (3, 3, 'D3', 1), (4, 0, 'D4', 2.5), (4, 2.5, 'C4', .5), (4, 3, 'Bb3', 1), (5, 0, 'F3', 2), (5, 2, 'Bb3', 2), (6, 0, 'Eb4', 1.5), (6, 1.5, 'D4', .5), (6, 2, 'C4', 1), (6, 3, 'G3', 1), (7, 0, 'A3', 2), (7, 2, 'F#3', 2), (8, 0, 'G3', 4)], lambda n, d: far(n, d * .92, 3.2, .1), .19, .7)
    for b, q, n in ((3, 1, 'F#4'), (3, 2, 'A4'), (7, 1, 'A4'), (7, 2, 'D5'), (8, 1, 'G4'), (8, 2, 'Bb4')): s.put(felt(n, 3, .4), b, q, g=.14, pan=.25, wet=1)
    return s.once(4)
def clockwork():  # seven short beats: something is counting down
    s = Score(16, 120, 3.5); F = ['F#3', 'C#4', 'A3', 'F#3', 'G#3', 'A3', 'C#4']; G = ['D3', 'A3', 'F#3', 'D3', 'E3', 'F#3', 'A3']; K = ['C#3', 'G#3', 'F3', 'C#3', 'D#3', 'F3', 'G#3']; O = [F, F, G, G, F, F, K, K]
    for b in range(16):
        f = O[b % 8]; soft = min(1, .35 + b / 8) * (1 if b < 14 else .6)
        for i, n in enumerate(f): s.put(bounce(n, .12, 700 + 350 * (i in (0, 3, 5))), b, i / 2, g=(.23 if i in (0, 3, 5) else .13) * soft, pan=-.3, wet=.4)
        r = up(f[0], -1); s.put(pluck(r, .4, 300, .06), b, 0, g=.27 * soft, wet=.2); s.put(pluck(r, .35, 220, .06), b, 1.5, g=.18 * soft, wet=.2)
        for i in (0, 3, 5): s.put(tick(.05, .75), b, i / 2, g=.02, pan=.4, wet=.4)
        if b % 2 == 0: s.put(bow(r, 2 * s.bar, 300, .6, 1, .001, 5, .4), b, g=.2, wet=.3)
    line(s, [(4, 0, 'C#4', 7), (6, 0, 'G#3', 3.5), (7, 0, 'F3', 3.5), (8, 0, 'A3', 7), (10, 0, 'F#4', 3.5), (11, 0, 'D4', 3.5), (12, 0, 'C#4', 7), (14, 0, 'C#4', 3.5), (15, 0, 'F4', 3.5)], lambda n, d: bow(n, d * .98, 1100, .7, 1.2, .004, 7, .9), .15)
    return s.once()
def rooftop():  # wires, wind and a city that does not know: notes that answer themselves
    s = Score(12, 96); C = [('A2', ['A3', 'E4', 'C4', 'E4']), ('F2', ['A3', 'F4', 'C4', 'F4']), ('D2', ['A3', 'D4', 'F4', 'D4']), ('E2', ['B3', 'E4', 'G#3', 'E4'])]
    for b in range(12):
        root, A = C[b // 2 % 4] if b < 8 else C[(b - 8)]
        for i in range(8):
            n = A[i % 4]
            for k, (dl, v) in enumerate(((0, 1), (.75, .42), (1.5, .18))): s.put(pluck(n, .5, 700, .1, .4), b, i / 2 + dl, g=.10 * v * (1.3 if i % 4 == 0 else 1) * min(1, .5 + b / 6), pan=(.45, -.45, .2)[k] * (-1) ** i, wet=.7)
        s.put(bow(root, s.bar, 330, .5, 1, .001, 5, .4), b, g=.26, wet=.3); s.put(boom(1.4, 41, .45), b, 0, g=.2, wet=.4)
    line(s, [(2, 0, 'C4', 3), (2, 3, 'B3', 1), (3, 0, 'A3', 4), (4, 0, 'D4', 3), (4, 3, 'E4', 1), (5, 0, 'F4', 4), (6, 0, 'E4', 2), (6, 2, 'D4', 1), (6, 3, 'C4', 1), (7, 0, 'B3', 4), (8, 0, 'A4', 3), (8, 3, 'G4', 1), (9, 0, 'F4', 4), (10, 0, 'D4', 4), (11, 0, 'E4', 4)], lambda n, d: bow(n, d * .98, 1250, .35, .8, .005, 6, .7), .16)
    return s.once(3.8)
def breach():  # low strings running, and a tune in the horns when it matters
    s = Score(16, 128); C = [('D2', 'D3', 'A3', 'F3'), ('D2', 'D3', 'A3', 'F3'), ('Bb1', 'D3', 'Bb3', 'F3'), ('C2', 'E3', 'G3', 'C3')]; RUN = [0, 0, 1, 0, 0, 2, 0, 1, 0, 0, 1, 0, 2, 0, 1, 0]
    for b in range(16):
        r, x, y_, z = C[b // 2 % 4]; q = [up(r) if hz(up(r)) > 70 else r, z, x]
        for i in range(16): s.put(bounce(q[RUN[i]], s.b / 4 * .6, 900 if i % 4 == 0 else 650), b, i / 4, g=.27 if i % 4 == 0 else .16, wet=.3)
        for i in range(8): s.put(pluck(r if hz(r) > 62 else up(r), .26, 420 if i % 2 == 0 else 260, .06), b, i / 2, g=.25 if i % 2 == 0 else .16, wet=.12)
        s.put(boom(1.2, 43, .6), b, 0, g=.32, wet=.3); s.put(boom(1, 41, .45), b, 2.5, g=.22, wet=.3)
        if b % 4 == 3:
            for i in range(3): s.put(tom(80 + 10 * i, .5, .5), b, 3 + i / 3, g=.13, pan=.3 - .3 * i, wet=.5)
        if b < 8 and b % 2 == 0: s.put(horn(x, .5 * s.b, 4, .02, .4), b, 0, g=.13, wet=.7); s.put(horn(z, .5 * s.b, 4, .02, .4), b, 1.5, g=.11, wet=.7)
    line(s, [(8, 0, 'D3', 3), (8, 3, 'E3', 1), (9, 0, 'F3', 4), (10, 0, 'A3', 3), (10, 3, 'G3', 1), (11, 0, 'F3', 2), (11, 2, 'D3', 2), (12, 0, 'Bb3', 3), (12, 3, 'A3', 1), (13, 0, 'F3', 4), (14, 0, 'G3', 2), (14, 2, 'C4', 2), (15, 0, 'E3', 4)], lambda n, d: horn(n, d * .93, 4.4, .05, .35), .17, .6)
    return s.mix(2.6, 2600)
def push():  # a gallop that keeps climbing by half steps
    s = Score(12, 116); L = ['E3', 'E3', 'F3', 'F3', 'F#3', 'F#3', 'G3', 'G3', 'C4', 'B3', 'A3', 'B3']; Z = ['E2', 'E2', 'F2', 'F2', 'F#2', 'F#2', 'G2', 'G2', 'C2', 'B1', 'A1', 'B1']
    for b in range(12):
        r = Z[b]; o = r if hz(r) > 62 else up(r)
        for q in range(4):
            for k, v in ((0, 1), (1 / 3 * 2, .55), (1 / 3, .35 * (b % 2))): s.put(bounce(o, .1, 850 if k == 0 else 600), b, q + k, g=.30 * v, pan=-.2, wet=.3)
            s.put(bounce(up(L[b], 0), .1, 700), b, q + 2 / 3, g=.13, pan=.3, wet=.4)
        s.put(boom(1.2, 42, .55), b, 0, g=.3, wet=.3); s.put(boom(1, 40, .4), b, 2, g=.2, wet=.3); s.put(tom(76, .5, .5), b, 3 + 2 / 3, g=.12, wet=.5)
        s.put(M.shiver(up(L[b]) if hz(L[b]) < 200 else L[b], s.bar * .97, 1100, 1, 9), b, g=.13, wet=.5); s.put(bow(o, s.bar, 420, .1, .4, .001, 5, .4), b, g=.16, wet=.2)
        if b % 2 == 0: s.put(horn(L[b], 1.6 * s.b, 4.2, .05, .5), b, 0, g=.14, wet=.6); s.put(horn(up(L[b], -1), 1.6 * s.b, 4.2, .05, .5), b, 0, g=.12, wet=.5)
    return s.mix(2.6, 2600)
def crossfire():  # three, three, two: a machine that has made up its mind
    s = Score(16, 138); R = ['C2', 'C2', 'Ab1', 'Ab1', 'F2', 'F2', 'G1', 'G1']; X = ['Eb4', 'D4', 'C4', 'Eb4', 'Ab4', 'G4', 'F4', 'D4']
    for b in range(16):
        r = R[b % 8]; o = r if hz(r) > 62 else up(r)
        for i in range(16): a = i % 8 in (0, 3, 6); s.put(pluck(o, .24, 620 if a else 240, .055), b, i / 4, g=.29 if a else .11, pan=.12 * (-1) ** i, wet=.15)
        for i in (0, 3, 6, 8, 11, 14): s.put(bounce(up(o), .1, 900), b, i / 4, g=.17, pan=.2, wet=.35)
        s.put(boom(1.1, 44, .6), b, 0, g=.32, wet=.3); s.put(boom(.9, 42, .4), b, 1.5, g=.18, wet=.3)
        for i in range(8): s.put(tick(.05, .8), b, i / 2, g=.022, pan=.4 * (-1) ** i, wet=.3)
        s.put(M.shiver(X[b % 8], s.bar * .97, 1100, 1, 8.5), b, g=.13 if b < 8 else .16, wet=.5)
    line(s, [(b + d, q, n, l) for b in (0, 8) for d, q, n, l in ((0, 0, 'C3', 1.5), (0, 1.5, 'Eb3', 1.5), (0, 3, 'D3', 1), (1, 0, 'C3', 3), (2, 0, 'Ab2', 1.5), (2, 1.5, 'C3', 1.5), (2, 3, 'D3', 1), (3, 0, 'Eb3', 3), (4, 0, 'F3', 1.5), (4, 1.5, 'Ab3', 1.5), (4, 3, 'G3', 1), (5, 0, 'F3', 3), (6, 0, 'D3', 1.5), (6, 1.5, 'F3', 1.5), (6, 3, 'G3', 1), (7, 0, 'B2', 3))], lambda n, d: horn(n, d * .9, 4, .04, .35), .15, .6)
    return s.mix(2.4, 2600)
def after(kind):  # it is quiet again
    s = Score(4, 72, 4, 5)
    if kind == 0:
        pad(s, 0, ['D3', 'A3', 'F4'], 1.5, .13); pad(s, 1.5, ['Bb2', 'F3', 'D4'], 1.2, .13); pad(s, 2.7, ['D3', 'A3'], 1.2, .12)
        for b, q, n in ((0, 1, 'A4'), (0, 2.5, 'F4'), (1, 2, 'D4'), (1, 3, 'F4'), (2, 1.5, 'E4'), (2, 3, 'D4')): s.put(felt(n, 3.4, .5), b, q, g=.22, pan=.1, wet=1)
    else:
        for n in ('C2', 'G2'): s.put(bow(n, 3 * s.bar, 320, 1, 2, .001, 5, .5), 0, g=.22, wet=.4)
        line(s, [(0, 1, 'G3', 2), (0, 3, 'Ab3', 1), (1, 0, 'G3', 2), (1, 2, 'Eb3', 2), (2, 0, 'D3', 2), (2, 2, 'C3', 4)], lambda n, d: bow(n, d * .98, 1200, .25, .8, .005, 4, .3), .24, .8)
    return s.once(4)
ALL = {'approach': (approach, (), 'soft', -23), 'nightwork': (nightwork, (), 'soft', -23), 'corridor': (corridor, (), 'soft', -23), 'brothers': (brothers, (), 'soft', -23), 'clockwork': (clockwork, (), 'keen', -23), 'rooftop': (rooftop, (), 'keen', -23), 'breach': (breach, (), 'hot', -21), 'push': (push, (), 'hot', -21), 'crossfire': (crossfire, (), 'hot', -21), 'after1': (after, (0,), 'after', -24), 'after2': (after, (1,), 'after', -24)}
def make(k): M.R = np.random.default_rng(sum(map(ord, k))); f, a, *_ = ALL[k]; return f(*a)
def main():
    out = sys.argv[1]; wav = sys.argv[2] if len(sys.argv) > 2 else None; names = sys.argv[3].split(',') if len(sys.argv) > 3 else list(ALL); from concurrent.futures import ProcessPoolExecutor; idx = {'lead': M.LEAD}; pack = bytearray()
    with ProcessPoolExecutor(4) as ex: got = dict(zip(names, ex.map(make, names)))
    for k in names:
        kind, lu = ALL[k][2:]; y = flt(got[k], 34, 'high'); y = y - .3 * flt(y, 95, o=1) + 1.4 * flt(y, 420, 'high', 1); y *= 10 ** ((lu - loud(y)) / 20); y = np.where(abs(y) > .7, np.sign(y) * (.7 + .28 * np.tanh((abs(y) - .7) / .28)), y); loop = kind == 'hot'; n = int(M.LEAD * SR); z = np.concatenate([y[-n:], y, y[:n]]) if loop else y
        r = subprocess.run(['ffmpeg', '-loglevel', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'libopus', '-b:a', '72k', '-f', 'ogg', '-'], input=z.astype(np.float32).tobytes(), stdout=subprocess.PIPE, check=True).stdout; idx[k] = [len(pack), len(r), round(len(y) / SR, 6), kind]; pack += r
        F = abs(np.fft.rfft(y[:, 0])) ** 2; f = np.fft.rfftfreq(len(y), 1 / SR); band = lambda a, b: F[(f >= a) & (f < b)].sum() / F.sum() * 100; print(f'{k:10s} {kind:5s} {len(y) / SR:5.1f}s {len(r) // 1024:4d} KB peak {abs(y).max():.2f}  <120 {band(0, 120):.0f}%  120-500 {band(120, 500):.0f}%  500-2k {band(500, 2000):.0f}%  2-5k {band(2000, 5000):.1f}%  >5k {band(5000, 24000):.2f}%  seam {abs(y[0] - y[-1]).max() if loop else 0:.3f}')
        if wav: import scipy.io.wavfile as W; os.makedirs(wav, exist_ok=True); W.write(f'{wav}/{k}.wav', SR, (y * 32767).astype(np.int16))
    open(f'{out}/cues.bin', 'wb').write(pack); json.dump(idx, open(f'{out}/cues.json', 'w'), separators=(',', ':')); print(len(pack) // 1024, 'KB')
if __name__ == '__main__': main()
