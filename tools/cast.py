# The English voices of the team, the player and Overwatch: recorded with ElevenLabs v4 (through Higgsfield), 98 takes with several lines each. This cuts the takes into lines, makes them deeper and equally loud, and puts them into the packed voices.
# usage: python cast.py TAKES_DIR OUT_DIR   TAKES_DIR has mp3/N.mp3, takes.json ([who, calm or loud, [[key, text], ...]] for each take) and cuts.json ({"take.line": [from, to]})
import json, subprocess, sys, numpy as np
from concurrent.futures import ThreadPoolExecutor
IN, OUT = sys.argv[1:3]; SR = 44100; T = json.load(open(f'{IN}/takes.json')); C = json.load(open(f'{IN}/cuts.json'))
HEAD = 'highpass=f=62,lowpass=f=6800,equalizer=f=125:t=q:w=1:g=3,equalizer=f=1900:t=q:w=1:g=2,equalizer=f=380:t=q:w=1:g=-2,acompressor=threshold=-24dB:ratio=4:attack=4:release=90:makeup=5,asoftclip=type=tanh:threshold=0.8'
RADIO = 'highpass=f=420,lowpass=f=3100,acompressor=threshold=-24dB:ratio=6:makeup=8,asoftclip=type=tanh'
WANT = {('me', 'calm'): -18.5, ('me', 'talk'): -17.5, ('me', 'order'): -15.5, ('hq', 'calm'): -17.4}
ff = lambda a, b=None: subprocess.run(['ffmpeg', '-loglevel', 'error', *a], input=b, stdout=subprocess.PIPE, check=True).stdout
def act(x): f = x[:len(x) // 480 * 480].reshape(-1, 480); r = np.sqrt((f ** 2).mean(1)); return np.sqrt((r[r > np.percentile(r, 95) * .1] ** 2).mean()), r
def take(i):
    w, m, X = T[i]; z = np.frombuffer(ff(['-i', f'{IN}/mp3/{i}.mp3', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-']), '<f4'); o = []
    for l, (k, t) in enumerate(X):
        a, b = C[f'{i}.{l}']; x = z[int(max(0, a - .03) * SR):int((b + .12) * SR)].copy(); u = 350; x[:u] *= np.linspace(0, 1, u); u = 2200; x[-u:] *= np.linspace(1, 0, u); x = x / act(x)[0] * .1
        y = np.frombuffer(ff(['-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-af', (RADIO if w == 'hq' else HEAD) + ',aresample=48000', '-f', 'f32le', '-'], x.astype('<f4').tobytes()), '<f4').copy()
        a, r = act(y); s = np.where(r > a * .06)[0]; y = y[max(0, s[0] * 480 - 1200):min(len(y), (s[-1] + 1) * 480 + 4800)]; y *= 10 ** (WANT.get((w, m), -15.5 if m == 'loud' else -17.6) / 20) / act(y)[0]; h = abs(y) > .6; y[h] = np.sign(y[h]) * (.6 + .24 * np.tanh((abs(y[h]) - .6) / .24)); n = 200; y[:n] *= np.linspace(0, 1, n); n = 2400; y[-n:] *= np.linspace(1, 0, n)
        o.append((k, t, ff(['-f', 'f32le', '-ar', '48000', '-ac', '1', '-i', '-', '-c:a', 'libopus', '-b:a', '32k', '-f', 'ogg', '-'], y.astype('<f4').tobytes()), len(y) / 48000))
    return o
D = OUT + '/voices'; old = json.load(open(D + '.json')); data = open(D + '.bin', 'rb').read(); N = {}
with ThreadPoolExecutor(4) as P:
    for o in P.map(take, range(len(T))):
        for k, t, b, d in o: N.setdefault(k, {})[t] = (b, d)
pack = bytearray(); idx = {}; miss = []
for k, L in old.items():
    M = [(b, t) for t, (b, d) in N[k].items()] if k in N else [(data[o:o + m], t) for o, m, t in L]
    if k not in N and k.split('.')[0] in ('s1', 's2', 's3', 'me', 'hq'): miss.append(k)
    if k in N and len(M) != len(L): print('count', k, len(L), len(M))
    for b, t in M: idx.setdefault(k, []).append([len(pack), len(b), t]); pack += b
open(D + '.bin', 'wb').write(pack); json.dump(idx, open(D + '.json', 'w'), separators=(',', ':'), ensure_ascii=False); print(len(pack) // 1024, 'KB', 'old lines left', miss)
