# A car that comes down the street, stops outside, and the doors that open and shut. Added to the packed sounds; the bytes of the others stay the same.
# usage: python car.py OUT_DIR   (needs numpy, scipy and ffmpeg; run after sounds.py and shots.py)
import numpy as np, sys, json, subprocess
from scipy.signal import butter, sosfilt
SR = 48000; OUT = sys.argv[1]; R = np.random.default_rng(5); f = lambda x, hz, kind, o=2: sosfilt(butter(o, hz, kind, fs=SR, output='sos'), x)
D = 6.2; n = int(D * SR); t = np.arange(n) / SR; stop, off = 3.0, 4.1
# Engine: four cylinders, so two bangs a turn. It slows, idles unevenly, and dies.
rpm = np.interp(t, [0, 1.2, 2.4, stop, off, off + .35], [1750, 1500, 1150, 820, 800, 220]); rpm *= 1 + .012 * f(R.standard_normal(n), 6, 'low') * 60; ph = np.cumsum(rpm / 60 * 2) / SR
k = np.floor(ph).astype(int); hit = 1 + .22 * R.standard_normal(k.max() + 2)[k]; x = ph % 1; pulse = np.exp(-x * 7) * hit
eng = f(pulse - pulse.mean(), [38, 420], 'band') * 1.3 + f(pulse * R.standard_normal(n), [250, 1500], 'band') * .22 + f(np.sin(2 * np.pi * ph * .5) * .5, 200, 'low') * .4
near = np.interp(t, [0, 2.2, stop, D], [.12, .8, 1, 1]); eng *= near * np.interp(t, [off, off + .4], [1, 0])
# Tyres on wet road, and the brakes giving at the end.
tyre = (f(R.standard_normal(n), [180, 1300], 'band') * .5 + f(R.standard_normal(n), [1300, 4200], 'band') * .14) * np.interp(t, [0, 1.7, 2.6, stop], [.05, .5, .3, 0]); y = eng * .75 + tyre
def knock(at, g):  # a car door: the latch, then the panel and the air
    m = int(.4 * SR); s = np.arange(m) / SR; q = sum(np.sin(2 * np.pi * h * s + R.uniform(0, 6)) * a * np.exp(-s / d) for h, a, d in ((74, 1, .07), (118, .8, .05), (187, .45, .035), (390, .2, .018))); q += f(R.standard_normal(m), 900, 'low') * np.exp(-s / .018) * 1.6 + f(R.standard_normal(m), [1200, 4000], 'band') * np.exp(-s / .006) * .5; i = int(at * SR); q = q[:n - i]; y[i:i + len(q)] += q * g
for a, g in ((4.35, .28), (4.62, .25), (5.2, .8), (5.46, .95)): knock(a, g)
y *= np.minimum(1, t / .25) * np.minimum(1, (D - t) / .15); y = np.tanh(y / abs(y).max() * 1.5); y *= .85 / abs(y).max()
if __name__ == '__main__':
    b = subprocess.run(['ffmpeg', '-loglevel', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libopus', '-b:a', '56k', '-f', 'ogg', '-'], input=y.astype(np.float32).tobytes(), stdout=subprocess.PIPE, check=True).stdout
    old, data = json.load(open(f'{OUT}/sounds.json')), open(f'{OUT}/sounds.bin', 'rb').read(); old.pop('car', None); pack = bytearray(); idx = {}
    for k, L in old.items():
        for o, m in L: idx.setdefault(k, []).append([len(pack), m]); pack += data[o:o + m]
    idx['car'] = [[len(pack), len(b)]]; pack += b; open(f'{OUT}/sounds.bin', 'wb').write(pack); json.dump(idx, open(f'{OUT}/sounds.json', 'w'), separators=(',', ':')); print('car', len(b) // 1024, 'KB,', len(pack) // 1024, 'KB in all')
