# The gunshots and the gun handling: real recordings from the Free Firearm Sound Library (CC0, by Ben Jaszczak, Brian Nelson, Kevin Heras and Matthew Nanney),
# levelled the way ears hear a gun in a room. Run after sounds.py; it only replaces these sounds and leaves the bytes of the others alone.
# usage: python shots.py LIBRARY OUT_DIR [look]   LIBRARY is a clone of github.com/buddingmonkey/FreeFirearmsSFXLibrary (needs numpy, scipy and ffmpeg)
import numpy as np, sys, os, json, subprocess
from scipy.signal import butter, sosfilt
from concurrent.futures import ThreadPoolExecutor
SR = 48000; LIB, OUT = sys.argv[1] + '/Master Tracks/', sys.argv[2]; bank = {}; memo = {}; R = np.random.default_rng(11)
DIR = {'D': 'AR-15', 'U': 'SKS', 'T': 'Savage 10 .300 Blackout', 'X': 'Walther PPQ', 'A': '1911', 'O': 'Nova', 'W': 'Tikka', 'C': 'AK-47', 'J': 'Marvel Suppressed .22 Handgun'}
f = lambda x, hz, kind, o=2: sosfilt(butter(o, hz, kind, fs=SR, output='sos'), x, axis=0)
def load(k):
    if k not in memo:
        p = f'{LIB}{DIR[k[0]]}/{k}.wav'; memo[k] = np.frombuffer(subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', p, '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], stdout=subprocess.PIPE, check=True).stdout, np.float32).reshape(-1, 2).astype(float); memo[k] = f(memo[k], 28, 'high')
    return memo[k]
def onsets(k, gap=.5, th=.3):
    m = abs(load(k)).max(1); n = 96; e = m[:len(m) // n * n].reshape(-1, n).max(1); out = []; last = -1e9
    for i in np.where(e > e.max() * th)[0]:
        if (i - last) * n > gap * SR: out.append(i * n + int(np.argmax(m[i * n:i * n + n] > e.max() * th)))
        last = i
    return out
def cut(k, n=0, d=.5, pre=.0012, rate=1, gap=.5, th=.3):  # the n-th bang in a recording, both sides as loud
    x = load(k); L = onsets(k, gap, th); i = L[n % len(L)]; a = max(0, i - int(pre * SR)); y = x[a:a + int(d * rate * SR) + 2].copy(); y /= abs(y).max(0) + 1e-9
    if rate != 1: t = np.arange(int(d * SR)) * rate; y = np.stack([np.interp(t, np.arange(len(y)), y[:, c]) for c in (0, 1)], 1)
    y = y[:int(d * SR)]; return np.pad(y, ((0, int(d * SR) - len(y)), (0, 0)))
def squeeze(x, ratio, top=30, rel=.014):  # a microphone hears a spike and then almost nothing; ears hear the gas, the steel and the room as well
    m = abs(x).max(1); n = len(m); e = np.zeros(n); g = 0; k = np.exp(-1 / (rel * SR))
    for i in range(n): g = max(m[i], g * k); e[i] = g
    w = int(.0008 * SR); e = np.convolve(np.pad(e, (w, w), 'edge'), np.ones(2 * w + 1) / (2 * w + 1), 'valid'); return x * np.minimum(10 ** (top / 20), np.maximum(e, 1e-6) ** (1 / ratio - 1))[:, None]
def fade(x, a, b): t = np.arange(len(x)) / SR; return x * np.clip((b - t) / (b - a), 0, 1)[:, None] ** 1.5
def put(y, x, at=0, g=1):
    i = int(at * SR); n = min(len(x), len(y) - i); y[i:i + n] += x[:n] * g
# How much of a shot is deep, heavy, warm, hard and bright: up to 80, 160, 350, 1000 and 3000 Hz, and above. Hardly anything goes below 80: only big loudspeakers play it, and it takes the room of everything else. Only the balance is set, the recording stays as it is.
EDGE = (80, 160, 350, 1000, 3000); OPEN = (.06, .22, .24, .2, .17, .11); LOW = (.05, .25, .28, .15, .17, .1); SMALL = (.03, .17, .32, .19, .18, .11)
def balance(x, want, over=.12):
    n = int(over * SR); Hz = np.fft.rfftfreq(n, 1 / SR); mask = [(Hz >= a) & (Hz < b) for a, b in zip((0, *EDGE), (*EDGE, 1e9))]
    for _ in range(20):
        F = (abs(np.fft.rfft(x[:n], axis=0)) ** 2).sum(1); have = np.array([F[m].sum() for m in mask]); g = np.clip((np.array(want) / (have / have.sum() + 1e-9)) ** .3, .5, 2); y = 0; rest = x
        for hz, k in zip(EDGE, g): part = f(rest, hz, 'low', 2); y = y + part * k; rest = rest - part
        x = y + rest * g[-1]; x = x / abs(x).max()
    return x
def save(name, y, peak=.96, br=112, loud=None):  # loud: how loud the first 60 ms are, in dB below full
    y = y / abs(y).max(); g = 1
    if loud is not None:
        for _ in range(40):
            z = np.tanh(y * g); r = 20 * np.log10(np.sqrt((z[:int(.06 * SR)] ** 2).mean()) / abs(z).max())
            if r > loud: break
            g *= 1.08
    y = np.tanh(y * g); y[-240:] *= np.linspace(1, 0, 240)[:, None]; bank.setdefault(name, []).append(((y / abs(y).max() * peak).astype(np.float32), br))
# Steel: the bolt of the carbine, the slide of the pistol, going back and forward.
def steel(k, n, d=.12, hz=700): return fade(squeeze(f(cut(k, n, d, .002, gap=.35), hz, 'high'), 1.7), d * .5, d)
# Suppressed. What makes it sound like one and not like a puff of noise: a very short hard snap that is over in a few thousandths of a second, a deep knock right under it, the gas breathing out of the can after it,
# and then, clearly apart, the bolt slamming back and home. Every part has its own fall, nothing is pressed flat, and a little of the room follows.
def fall(x, tau, at=0): t = np.arange(len(x)) / SR - at; return x * np.where(t < 0, 1, np.exp(-np.maximum(t, 0) / tau))[:, None]
def bloom(x, g, t60=.38):  # the room, dull and soft, behind it
    n = int(t60 * SR); t = np.arange(n) / SR; ir = R.standard_normal((n, 2)) * np.exp(-6.9 * t / t60)[:, None] * np.minimum(1, t / .012)[:, None]; ir = f(f(ir, 2600, 'low'), 160, 'high'); ir /= np.sqrt((ir ** 2).sum(0)); y = np.zeros((len(x), 2))
    for c in (0, 1): y[:, c] = np.convolve(x[:, c], ir[:, c])[:len(x)]
    return y * g
# The weight (0.49.3, the owner's words: "more punchy and more boom and oomph", also silenced). Three things make it: a push that drops in pitch and lasts about a tenth of a second instead of a few hundredths,
# overtones of that push, because the loudspeakers of a phone or a Deck play nothing below about 150 Hz and the ear fills in the rest, and the low rush of air out of the recording itself, so that it is a gun and not a drum.
def push(d, f0, f1, tau, r=.02, drive=1.6):
    t = np.arange(int(d * SR)) / SR; w = f(R.standard_normal((len(t) + 4800, 1)), 45, 'low')[4800:, 0]; w /= w.std(); q = np.sin(2 * np.pi * (f1 * t + (f0 - f1) * r * (1 - np.exp(-t / r))) + 1.1 * w * np.minimum(1, t / .03));  # w: it wanders, or it hums like a drum
    y = np.tanh(drive * q + .45 * q * q) * np.minimum(1, t / .0015) * np.exp(-t / tau); y = f(y[:, None], 30, 'high')[:, 0]; return np.stack([y, y], 1)
def rush(x, tau, top=420): return fall(f(f(squeeze(x, 3, 40, .03), 55, 'high'), top, 'low'), tau, .012)
MIX = json.loads(os.environ.get('MIX', '{}'))  # for trying things out
SOFT = {'snap': .8, 'body': .95, 'gas': .5, 'deep': 1.0, 'rush': .8, 'bolt': .36, 'room': .16}
def hushed(gas, body, back, home, d, *, knk, at, mix=None, dark=9000, want=LOW):
    m = {**SOFT, **(mix or {})}; one = lambda q, k: q / (abs(q).max() + 1e-9) * k; y = np.zeros((int(d * SR), 2)); G, B = cut(*gas, d), cut(*body, d)
    put(y, one(fall(f(G, 900, 'high'), .0035, .0012), m['snap'])); put(y, one(fall(f(f(squeeze(B, 1.5), 170, 'high'), 3400, 'low'), .017, .002), m['body']))
    put(y, one(fall(f(f(squeeze(G, 2.2), 1500, 'high'), dark, 'low', 1), .034, .004), m['gas'])); put(y, one(push(d, *knk), m['deep']), .0006); put(y, one(rush(B, knk[2] * 1.1), m['rush']), .001)
    put(y, one(steel(*back, hz=600), m['bolt']), at[0]); put(y, one(steel(*home, hz=420), m['bolt'] * 1.2), at[1]); y += bloom(y, m['room']); return fade(balance(y, want, .2), d * .55, d)
for i in range(3): save('thump', fade(f(squeeze(cut(('D_27', 'D_29', 'W_28')[i], i, .16), 2.2), 210, 'low', 3), .05, .16), .95, 40, loud=-7)
for i in range(6):
    p = 1 + ((i * 5) % 6 - 2.5) * .012
    save('shot', hushed((('T_28', 'T_30')[i % 2], i // 2, .5, .0012, p), (('U_17', 'U_19')[i % 2], i, .5, .0012, p), ('D_6', i), ('D_13', i), .42, knk=(210 * p, 68, .085), at=(.03, .074), mix=MIX.get('shot')), loud=-9)
    save('hush9', hushed((('X_42', 'X_44')[i % 2], i, .5, .0012, p), (('X_38', 'X_40')[i % 2], i, .5, .0012, p), ('X_6', i), ('X_17', i), .36, knk=(235 * p, 82, .05), at=(.024, .06), mix=MIX.get('hush9'), want=SMALL), loud=-9.5)
for i in range(4):
    p = 1 + (i - 1.5) * .014
    save('bigshot', hushed((('T_30', 'T_28', 'T_26', 'T_28')[i], i % 2, .5, .0012, .9 * p), ('U_19', i, .5, .0012, .82 * p), ('D_6', i), ('D_13', i), .5, knk=(190 * p, 56, .11), at=(.036, .084), mix=MIX.get('bigshot'), dark=7500), loud=-8.5)
    save('hushp', hushed((('X_46', 'X_42', 'X_44', 'X_42')[i], i, .5, .0012, p), ('X_40', i, .5, .0012, p), ('X_8', i), ('X_17', i), .38, knk=(225 * p, 78, .055), at=(.028, .068), mix=MIX.get('hushp'), want=SMALL), loud=-9.5)
# Open. A crack that fills the room, and weight behind it. The recordings were made outside: without fall() the squeezing brings up the echo from the trees as a second bang after 0.15 s.
def bang(near, behind, d, *, weight, ratio=2.7, tone=.8, rate=1, hz=7500): y = np.zeros((int(d * SR), 2)); one = lambda q: fall(squeeze(cut(*q, d, rate=rate), ratio), .05, .07); put(y, one(behind)); put(y, one(near), 0, tone); put(y, push(d, weight[0] + weight[1], weight[0], weight[2] * 3.2), .0004, weight[3] * 1.7); put(y, rush(cut(*behind, d, rate=rate), weight[2] * 2.6), .001, weight[3] * 1.3); y -= .3 * f(y, hz, 'high', 1); y = balance(y, OPEN, .2); return fade(y, .1, .5)
for i in range(3):
    save('rifle', bang((('D_31', 'D_32')[i % 2], i), (('D_27', 'D_29')[i % 2], i), .7, weight=(54, 90, 0.03, 0.54)), loud=-5.5); save('pistol', bang((('X_39', 'X_41')[i % 2], i), (('X_38', 'X_40')[i % 2], i), .55, weight=(68, 80, 0.02, 0.45)), loud=-6.5)
    save('varga', bang((('C_25', 'C_28')[i % 2], i), (('C_39', 'U_15')[i % 2], i), .75, weight=(50, 95, 0.033, 0.63)), loud=-5.2); save('battle', bang((('W_27', 'W_29')[i % 2], i), (('W_26', 'W_28')[i % 2], i), .9, weight=(44, 100, 0.042, 0.72), tone=.9), loud=-4.8)
    save('heavy', bang((('A_41', 'A_42')[i % 2], i), (('A_35', 'A_36')[i % 2], i), .65, weight=(58, 90, 0.027, 0.57)), loud=-5.8); save('shotgun', bang((('O_19', 'O_21')[i % 2], i), (('O_18', 'O_20')[i % 2], i), .85, weight=(47, 95, 0.039, 0.69)), loud=-4.8)
# Handling. at: when the loudest knock comes, so that it falls together with the hands.
def handle(name, k, n, d, at, peak, ratio=1.6, th=.5, br=64): x = load(k); L = onsets(k, .4, th); i = L[n % len(L)]; a = i - int(at * SR); y = np.pad(x[max(0, a):a + int(d * SR)], ((max(0, -a), 0), (0, 0))); y = y / (abs(y).max(0) + 1e-9); y = squeeze(y, ratio, 18); t = np.arange(len(y)) / SR; y = f(y * np.clip(t / .01, 0, 1)[:, None], 90, 'high'); save(name, fade(y, d * .6, d), peak, br)
HAND = [('magout', 'D_5', 0, .34, .035, .6), ('magin', 'D_4', 0, .34, .1, .75), ('bolt', 'D_13', 0, .3, .055, .8), ('slide', 'X_17', 0, .28, .04, .75), ('dry', 'D_16', 0, .14, .002, .5), ('pumpback', 'O_4', 0, .28, .07, .8), ('pumpback', 'O_4', 1, .28, .07, .8), ('pumpfwd', 'O_5', 0, .3, .065, .85), ('pumpfwd', 'O_5', 1, .3, .065, .85), *[('shellin', 'O_3', i, .28, .1, .6) for i in range(3)], ('switch', 'D_20', 0, .09, .002, .35)]
for h in HAND: handle(*h)
def enc(a): y, br = a; return subprocess.run(['ffmpeg', '-loglevel', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'libopus', '-b:a', f'{br}k', '-f', 'ogg', '-'], input=y.tobytes(), stdout=subprocess.PIPE, check=True).stdout
if __name__ == '__main__':
    if len(sys.argv) > 3: np.savez(sys.argv[3], **{f'{k}.{i}': a[0] for k, v in bank.items() for i, a in enumerate(v)})
    old, data = json.load(open(f'{OUT}/sounds.json')), open(f'{OUT}/sounds.bin', 'rb').read(); L = [(k, a) for k, v in bank.items() for a in v]; new = {}
    with ThreadPoolExecutor(4) as ex:
        for (k, _), b in zip(L, ex.map(enc, [a for _, a in L])): new.setdefault(k, []).append(b)
    idx = {}; pack = bytearray()
    for k in old:
        for b in new.get(k) or [data[o:o + n] for o, n in old[k]]: idx.setdefault(k, []).append([len(pack), len(b)]); pack += b
    assert set(new) <= set(old); open(f'{OUT}/sounds.bin', 'wb').write(pack); json.dump(idx, open(f'{OUT}/sounds.json', 'w'), separators=(',', ':')); print(len(L), 'sounds from recordings,', len(pack) // 1024, 'KB in all')
