# The sound of the trailer: music, the storyteller, the game's own sounds and voices on the picture.
# python3 -I mix.py SHOTS.json FILM.txt AUDIO_DIR(public/audio) BED.wav VOICE.wav OUT.wav. Needs numpy and ffmpeg. FILM.txt: the lines "shot time code" printed by cut.mjs from film.mjs, for every shot fired in the picture.
import numpy as np, json, subprocess, sys, functools
SR = 48000; shots, film, AUD, bed, voice, out = sys.argv[1:7]; at = {s[2]: (s[1] / 2, s[3] / 2) for s in json.load(open(shots))}; rng = np.random.default_rng(7)
def dec(b=None, path=None):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', path or 'pipe:0', '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], input=b, capture_output=True).stdout; return np.frombuffer(r, np.float32).reshape(-1, 2).copy()
IDX = {n: json.load(open(f'{AUD}/{n}.json')) for n in ('sounds', 'voices')}; BIN = {n: open(f'{AUD}/{n}.bin', 'rb').read() for n in IDX}
@functools.lru_cache(None)
def snd(k):
    k, i = k.rsplit(':', 1) if ':' in k and k.rsplit(':', 1)[1].isdigit() else (k, 0); n = 'voices' if '.' in k else 'sounds'; L = IDX[n][k]; s = L[int(i) % len(L)]; return dec(BIN[n][s[0]:s[0] + s[1]])
def filt(x, lo=0, hi=0):
    f = np.fft.rfftfreq(len(x), 1 / SR); g = np.ones(len(f)); 
    if lo: g *= 1 / np.sqrt(1 + (lo / np.maximum(f, 1)) ** 6)
    if hi: g *= 1 / np.sqrt(1 + (f / hi) ** 6)
    return np.fft.irfft(np.fft.rfft(x, axis=0) * g[:, None], len(x), axis=0).astype(np.float32)
def room(T, dark):  # a made-up room: noise that dies away, darker as it goes
    n = int(T * SR); x = rng.standard_normal((n, 2)).astype(np.float32) * np.exp(-np.arange(n) / SR * 6.9 / T)[:, None]; x = filt(x, 120, dark); return x / np.sqrt((x ** 2).sum(0)).mean()
ROOM = {'s': room(0.5, 5000), 'm': room(1.1, 4200), 'l': room(2.6, 3400), 'xl': room(4.5, 2600)}
def wet(x, k, g):
    r = ROOM[k]; n = len(x) + len(r); N = 1 << int(np.ceil(np.log2(n))); return np.fft.irfft(np.fft.rfft(x, N, axis=0) * np.fft.rfft(r, N, axis=0), N, axis=0)[:n].astype(np.float32) * g
mix = np.zeros((124 * SR, 2), np.float32); amb = np.zeros_like(mix); say = np.zeros_like(mix)
def put(bus, x, t, g=1, pan=0):
    p = int(t * SR); 
    if p < 0: x = x[-p:]; p = 0
    x = x[:len(bus) - p]; l, r = np.cos((pan + 1) * np.pi / 4) * 1.414, np.sin((pan + 1) * np.pi / 4) * 1.414; bus[p:p + len(x)] += x * np.array([l, r], np.float32) * g
def play(k, t, g=1, pan=0, rate=1, r=None, w=0.25, lo=0, hi=0, cut=0, bus=None):
    x = snd(k)
    if rate != 1: n = int(len(x) / rate); q = np.arange(n) * rate; x = np.stack([np.interp(q, np.arange(len(x)), x[:, c]) for c in (0, 1)], 1).astype(np.float32)
    if cut: x = x[:int(cut * SR)].copy(); e = min(len(x), 2400); x[-e:] *= np.linspace(1, 0, e)[:, None]
    if lo or hi: x = filt(x, lo, hi)
    b = mix if bus is None else bus; put(b, x, t, g, pan)
    if r: put(b, wet(x, r, w), t, g, pan * 0.4)
def bedof(k, a, b, g, fin=0.4, fout=0.5, hi=0, lo=0):  # a sound that goes on
    x = snd(k); n = int((b - a) * SR); L = len(x); f = min(SR, L // 4); y = np.zeros((n + L, 2), np.float32); w = np.ones((L, 1), np.float32); w[:f, 0] = np.linspace(0, 1, f) ** 0.5; w[-f:, 0] = np.linspace(1, 0, f) ** 0.5; p = 0
    while p < n: y[p:p + L] += x * w; p += L - f
    y = y[f // 2:f // 2 + n] if len(y) > n + f else y[:n]
    if hi or lo: y = filt(y, lo, hi)
    y = y.copy(); i, o = int(fin * SR), int(fout * SR); y[:i] *= np.linspace(0, 1, i)[:, None]; y[-o:] *= np.linspace(1, 0, o)[:, None]; put(amb, y, a, g)
S = lambda id, d=0: at[id][0] + d
# --- places: what the air sounds like
bedof('rain', 0, 8, 0.3, 1.2); bedof('fridge', 6, 8, 0.25); bedof('buzz', 8, 10, 0.05); bedof('rain', 10, 14, 0.36); bedof('roof', 10, 12, 0.25); bedof('rain', 14, 36, 0.3); bedof('dread', 0, 24, 0.45, 2, 1)
bedof('rain', 50, 53, 0.35, 0.1, 0.1); bedof('rain', 81, 83, 0.4, 0.05, 0.1); bedof('rain', 100.2, 116, 0.09, 1.5, 0.5, hi=900); bedof('rain', 115.8, 121.5, 0.5, 0.6, 1.8)
play('siren', 0.6, 0.10, 0.5, 0.9, 'xl', 0.9, hi=900); play('dog:0', 4.6, 0.10, -0.6, 1, 'xl', 0.8, hi=1600); play('thunder:0', 0.1, 0.22, 0, 0.8); play('thunder:1', 18.2, 0.3, 0.3, 0.9); play('rumble:1', 8, 0.35)
# --- the night
for i, t in enumerate((4.12, 6.12, 8.12, 10.12, 18.12, 21.12)): play('click:0', t, .3); play('static', t + .3, .1, 0, 1, lo=500)
play('cloth', S('a06', .72), 0.35); play('nvgoff', S('a07', .5), 0.7, 0, 1, 's', .3); play('magin', S('a08', .5), 0.95, 0, 1, 's', .3); play('bolt', S('a08', 1.0), 0.95, 0, 1, 's', .3); play('gear:2', S('a08', .05), 0.4)
for i in range(12): play(f'stone:{i}', 18.05 + i * 0.46 + (i % 3) * 0.03, 0.42, (-.3, .25, .05)[i % 3], 0.88, 'm', .2)
for t in (18.6, 20.3, 22.4): play(f'gear:{int(t) % 5}', t, 0.3, .2)
# --- the door
for i, t in enumerate((24.3, 25.7, 27.1, 28.5)): play(f'breath:{i}', t, 0.45, (-.2, .2)[i % 2])
for i in range(8): play('heart', 27 + i, 0.5 + i * 0.05, 0, 0.92)
play('gear:1', 26.1, .3); play('creak:0', S('b03', .55), 0.4, .4, .85, 'm', .4); play('switch', S('b04', .1), .2); play('lungin:0', S('b04', .2), 0.55); play('lungout:0', S('b04', 1.1), 0.55); play('s1.stack:3', 32.0, 0.5, -.15, 1, 's', .12, lo=250); play('s2.blow:0', 34.6, 0.55, .15, 1, 's', .12, lo=250)
play('heart', 36.4, .28, 0, .8); play('heart', 37.3, .28, 0, .7)
play('boom:0', 38.02, 1.5, 0, .82, 'xl', .7); play('bigshot:0', 38.02, 0.8, 0, .6, 'l', .4); play('bangplank:0', 38.1, .7, .2, .8); play('drop:1', 38.7, .3, -.4, .8, 'l', .4); play('clink:0', 39.2, .3, .5, .8, 'l', .4)
# --- every shot in the picture
ENEMY = {'c06': 'rifle', 'c23b': 'pistol', 'c18': 'heavy'}; SIZE = {'c16': 'm', 'c19': 'l', 'c22': 'l', 'c23b': 'l', 'c24': 'l', 'c02': 'm', 'c13': 's'}; n = 0
for l in open(film):
    id, t, who = l.split()
    if id in ('d-squad',) or id not in at: continue
    T = S(id, float(t)); n += 1; g, k, r = .62, f'rifle:{n}', SIZE.get(id, 's')
    if id == 'c34': play('shotgun:0', T, 1.0, 0, 1, 'm', .3); play('pumpback', T + .34, .7); play('pumpfwd', T + .5, .7); continue
    if id == 'e06' or id == 'e05': continue
    if id == 'c32': play('bigshot:1', T, 1.0, 0, .9, 'xl', .6); play('rifle:1', T, .8); play('brass:0', T + .5, .3, .4, .8); continue
    if who == 'enemy': k = ENEMY.get(id, 'rifle') + f':{n}'; g = .5
    play(k, T, g, (-.15, .12, 0)[n % 3], 1 + (n % 5 - 2) * .012, r, .22); play(f'brass:{n}', T + .28, .10, .4)
# --- the storm
play('a1.jump:0', S('c01', .35), .45, .3, 1, 's', .2); play('flashbang:0', S('c03', .2), .95, .1, 1, 'l', .3); play('a2.pain:0', S('c04', .02), .5, .1, 1, 's', .2, hi=900); play('glass:0', S('c07', .04), .95, .1, 1, 'm', .2); play('glass:1', S('c07', .3), .4, -.2, .7)
for id, k, t in (('c05', 'wood', .0), ('c08', 'stone', 0), ('c15', 'tile', 0), ('c17', 'stone', 0), ('c20', 'tile', 0), ('c21', 'tile', 0), ('c23', 'tile', 0), ('c25', 'stone', 0), ('c28', 'soft', 0), ('c29', 'stone', 0), ('c26x', 'tile', 0)):
    a, d = at[id]; step = .23 if id in ('c21', 'c25') else .3; m = int(d / step)
    for i in range(m): play(f'{k}:{i}', a + .04 + i * step, .4 if step < .3 else .3, (-.3, .3, 0)[i % 3], .92, 'm' if k == 'tile' else None, .2)
play('swish', S('c10', .1), .3, 0, .6); play('slide:0', S('c11b', .1), .35, 0, .8); play('click:0', S('c39', .05), .6); play('static', S('c39', .1), .15); play('nvgon', S('c13', .02), .75); play('s1.hear:0', S('c13', .35), .42, -.2, 1, 's', .1, lo=250); play('breath:1', S('c13', 1.2), .3)
play('hiss', S('c17', 0), .3, 0, 1, cut=2); play('rap:0', S('c18', .02), .5)
for i, t in enumerate((.02, .25, .5)): play(f'bangsteel:{i}', S('c18', t), .7, (.2, -.2, 0)[i], 1.1, 's', .3); play(f'crack:{i}', S('c18', t + .01), .6)
for i in range(4): play('heart', S('c32', .1 + i * .78), .95, 0, .85)
play('lungin:1', S('c32', .4), .4); play('lungout:1', S('c32', 1.7), .35); play('drop:0', S('c26', .3), .6, .1, 1, 'm', .3); play('tie:0', S('c36', .15), .7); play('s1.tied:0', S('c36', .3), .6, .1, 1, 's', .1, lo=250); play('thunder:2', S('c30', .12), 1.0, 0, 1, 'l', .2)
play('boom:1', S('c33b', .02), 1.35, 0, .85, 'xl', .6); play('drop:2', S('c33b', .5), .5, .3, .8)
# --- what you become
play('buzz', S('d02', 0), .5)
for i, t in enumerate((.04, .33, .66)): play(f'hush9:{i}', S('d03', t), .5); play(f'inmetal:{i}', S('d03', t + .05), .6, .2, 1.05, 's', .2)
play('buzz', S('d04', .55), .5)
for i, id in enumerate(('carbine', 'singa', 'remora', 'falk7', 'halberd', 'auto12')): play(('bolt', 'magin', 'bolt', 'magin', 'bolt', 'pumpfwd')[i], S('d-gun-' + id, .02), .9, 0, 1 - i * .02, 's', .25)
for i, k in enumerate(('tiger', 'hex', 'ember', 'redpixel', 'viper', 'gold')): play(f'cloth:{i}', S('d-camo-' + k, .0), .7, 0, 1.05); play('click:0', S('d-camo-' + k), .5)
play('switch', S('d-squad', .25), .9, 0, .9, 'l', .4); play('fridge', S('d-squad', .3), .15)
# --- the last room
for i in range(5): play(f'tile:{i}', S('e01', .2 + i * .6), .45, 0, .9, 'l', .5)
for i in range(11): play(f'clock:{i}', 100.25 + i, .22, .5, 1, 'm', .4)
play('a9.shield:0', S('e02', .25), .85, .15, 1, 'l', .35); play('c3.held:1', 107.15, .5, -.1, 1, 'l', .3); play('lungin:2', S('e04', .5), .6); play('lungout:2', S('e04', 1.25), .25)
for i, t in enumerate((.1, 1.0, 2.0)): play('heart', S('e05', t), .9 - i * .15, 0, .8 - i * .06)
play('bigshot:2', S('e06', .04), 1.5, 0, .85, 'xl', 1.0); play('rifle:0', S('e06', .04), 1.0, 0, 1, 'xl', .5); play('brass:1', S('e06', .75), .4, .3, .9, 'l', .5); play('fall:0', S('e06', .55), .45, .2, 1, 'l', .3)
c = snd('s2.side.l:1'); e = np.abs(c).max(1); e = np.convolve(e, np.ones(960) / 960, 'same'); mid = len(c) // 4 + int(np.argmin(e[len(c) // 4:len(c) * 3 // 5])); x = c[mid:].copy(); x[:300] *= np.linspace(0, 1, 300)[:, None]; put(mix, x, S('e07', -.2), 0.8); put(mix, wet(x, 'l', .25), S('e07', -.2), .8)
play('boom:0', 116.02, .8, 0, .6, 'xl', .8); play('thunder:0', 118.9, .2, 0, .8)
# --- the storyteller: [from, to] of every line in the take, and where it goes
V = dec(path=voice); LINE = [(0, 4.15), (5.15, 8.5), (9.4, 13.3), (14.15, 17.65), (18.5, 19.35), (19.4, 25.45), (26.2, 29.2), (30.2, 34.5), (35.3, 39.1), (39.1, 42.85), (43.8, 48.55), (49.8, 51.7), (52.6, 54.4), (55.55, 58.05), (58.05, 59.8)]
AT = [2, 7, 11.6, 16.1, 21.2, 25.4, 48, 64.3, 74, 85, 92.4, 101.2, 105.2, 113.45, 117.3]
for (a, b), t in zip(LINE, AT): x = V[int(a * SR):int(b * SR)].copy(); q = np.sort(np.convolve((filt(x, 250, 4500) ** 2).mean(1), np.ones(2400) / 2400, 'same'))[-len(x) // 3:]; x *= 0.16 / np.sqrt(q.mean()); x[:480] *= np.linspace(0, 1, 480)[:, None]; x[-480:] *= np.linspace(1, 0, 480)[:, None]; put(say, x, t)
B = dec(path=bed).copy()
# Where music or hits are dense, everything else steps back a little more for him: line -> dB.
for i, k in {1: 2, 3: 2, 5: 9, 6: 2, 7: 8, 10: 7, 14: 13}.items():
    a, b = AT[i] - 0.35, AT[i] + LINE[i][1] - LINE[i][0] + 0.3; t = np.arange(len(B)) / SR; g = np.interp(t, [a, a + 0.35, b, b + 0.5], [0, 1, 1, 0]); g = (10 ** (-k * g / 20)).astype(np.float32)[:, None]
    B *= g; m = min(len(g), len(mix)); mix[:m] *= g[:m]; amb[:m] *= g[:m]
D = '/tmp/mix'; N = 120 * SR; subprocess.run(['mkdir', '-p', D])
for n_, x in (('m', B[:N]), ('v', say[:N]), ('x', mix[:N]), ('a', amb[:N])): x.astype(np.float32).tofile(f'{D}/{n_}.raw')
F = "[0]volume=0.8[m];[1]highpass=f=60,bass=g=3:f=110,equalizer=f=300:t=q:w=1:g=-2,treble=g=1.5:f=4500,acompressor=threshold=-20dB:ratio=3:attack=6:release=140:makeup=7,aecho=0.9:0.25:43|71:0.10|0.07,asplit=3[v][k][k2];[2]volume=1.7,acompressor=threshold=-14dB:ratio=2.5:attack=2:release=120:makeup=1.6,asplit[x][kx];[m][kx]sidechaincompress=threshold=0.12:ratio=3.5:attack=5:release=180[m1];[m1][k]sidechaincompress=threshold=0.02:ratio=5:attack=60:release=600[m2];[3][x]amix=2:normalize=0[xa];[xa][k2]sidechaincompress=threshold=0.02:ratio=4:attack=40:release=400[x2];[m2][x2][v]amix=3:normalize=0,anull[o]"
a = ['ffmpeg', '-v', 'error', '-y']
for n_ in 'mvxa': a += ['-f', 'f32le', '-ar', '48000', '-ac', '2', '-i', f'{D}/{n_}.raw']
subprocess.run(a + ['-filter_complex', F, '-map', '[o]', '-c:a', 'pcm_f32le', f'{D}/pre.wav'], check=True)
# One gain for the whole film, so quiet stays quiet, and a limiter for the biggest hits.
r = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', f'{D}/pre.wav', '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr; I = float(r[r.rindex('I:') + 2:].split()[0]); print('loudness', I)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{D}/pre.wav', '-af', f'volume={-14.5 - I}dB,aresample=192000,alimiter=limit=0.82:attack=3:release=90:level=0:latency=1', '-ar', '48000', '-c:a', 'pcm_s16le', out], check=True)
