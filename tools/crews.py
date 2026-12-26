# What each kind of crew says and the sounds only they make (src/sim/crews.js): one pack for each, so the game only fetches the one it needs. The voices are those of voices.py, spoken by the same free model.
# usage: python crews.py MODEL_DIR public/audio [gang|dug|pros] [new]   (only what is new is recorded, with `new` everything; pip install kokoro-onnx scipy; needs ffmpeg)
import ast, json, os, re, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from scipy.signal import butter, sosfilt
here = os.path.dirname(os.path.abspath(__file__)); W = {}
for n in ast.parse(open(f'{here}/voices.py').read()).body: # only the names it gives, never the recording
    if isinstance(n, ast.Assign) and getattr(n.targets[0], 'id', '') in ('SHOUT', 'CLOSE', 'MASK', 'MEN'): exec(compile(ast.Module([n], []), 'voices', 'exec'), W)
LOOKS = {k: re.findall(r"'(a\d+)'", v) for k, v in re.findall(r"(\w+): \{ name: '[^']+', looks: \[([^\]]+)\]", open(f'{here}/../src/sim/crews.js').read())}
HANDSET = 'highpass=f=330,lowpass=f=3300,acompressor=threshold=-24dB:ratio=5:makeup=6,asoftclip=type=tanh,loudnorm=I=-19:TP=-2'
# many: how many different ones each man gets. Loud ones are shouted, the others said close by; a handset is a voice into a radio.
LINES = {
  'gang': {
    'idle': (5, 1.08, 'close', ['Who keeps calling you? Who is that?', 'Danny went out for five minutes. That was last night.', 'Turn it up, turn it up!', 'You owe me, you know that. You all owe me.', 'He said he would pay on Friday. He is not going to pay.', 'You tell him, next time I come to his house.', 'I have not slept in three days, man.', 'Stop waving that thing around!', 'So I just drove off. I left him there, all right? I left him.', 'Look out of the window again. Just look.', 'Do not touch that one. That one is loaded.', 'Nobody is coming, man. Relax.']),
    'wait': (3, 1.15, 'close', ['Oh man. Oh man. Oh man.', 'Shut up! They can hear you!', 'What do we do? What do we do?', 'I am not going back to jail.', 'Did they go? Tell me they went.', 'I want to go home, man.']),
    'who': (2, 1.12, 'close', ['Yo! Who is that?', 'Hey, is somebody there?', 'Was that you? Say something!', 'Shh! You hear that?']),
    'alarm': (3, 1.25, 'shout', ['Yo! Yo! They are inside!', 'Police! Everybody up!', 'Somebody is in here! Somebody is in here!', 'Oh no, no, no! They came in!']),
    'contact': (3, 1.25, 'shout', ['There! Shoot him! Shoot him!', 'Get back! Get back!', 'Oh no! He is right there!', 'Come on, then! Come on!']),
    'bolt': (4, 1.25, 'shout', ['Run! Run! Run!', 'I am out! I am out of here!', 'Go! Go! Move!', 'Leave it! Just go!', 'Wait for me! Wait!', 'No way! No way! Go!']),
    'split': (1, 1.2, 'shout', ['You go there! No, there!', 'Get off me, take the other side!']),
    'dare': (2, 1.2, 'shout', ['Come in here and see what happens!', 'We are not scared of you!', 'Go away! Just go away!']),
    'block': (1, 1.25, 'shout', ['The door! Shut the door!', 'Push something in front of it! Quick!']),
    'stand': (1, 1.25, 'shout', ['In here! Everybody in here! Quick!', 'Get in here, all of you!']) },
  'dug': {
    'idle': (3, .96, 'close', ['Another board. Up here.', 'Pass me the nails.', 'Nobody opens this door. Nobody.', 'Hold that end. Higher.', 'That will keep them busy.', 'We have food for a week. We wait.', 'Check the boards again.', 'Stay away from the window.']),
    'wait': (3, .92, 'close', ['Stay where you are. Watch the door.', 'Let them come through. One at a time.', 'Nobody moves. The boards will hold.', 'Aim at the door. Just the door.', 'Wait until it breaks.']),
    'who': (1, 1.0, 'close', ['Quiet. Somebody is out there.', 'Stay in here. Listen.']),
    'alarm': (2, 1.12, 'shout', ['They are here! Shut every door!', 'Stay in your rooms! Hold the doors!', 'Nobody goes out! Hold your room!']),
    'contact': (2, 1.12, 'shout', ['At the door! At the door!', 'They are through! Hold them!', 'Do not let them in!']),
    'block': (3, 1.12, 'shout', ['Board it up! Now!', 'The hammer! Give me the hammer!', 'Nail it shut! Nail it shut!']),
    'through': (2, 1.12, 'shout', ['Leave that door, or I shoot through it!', 'One more kick, and I shoot through the boards!']),
    'dare': (2, 1.1, 'shout', ['We can wait longer than you can!', 'Come through that door and see!', 'You will have to come and get us!']),
    'stand': (1, 1.12, 'shout', ['Back to the last room! Board it up!', 'All of you, in here! Bring the boards!']) },
  'pros': {
    'idle': (3, 1.02, 'radio', ['Nothing here. Staying put.', 'Check in. All quiet.', 'Still quiet on this side.', 'In position.', 'Copy. Stay off the radio.', 'Radio check.']),
    'wait': (3, .95, 'close', ['Hold. Hold.', 'They are stacking up. Wait.', 'Not yet.', 'Let them commit first.', 'They will use the door. Wait.']),
    'who': (2, 1.0, 'close', ['Movement.', 'I heard something. Stand by.', 'Quiet. Listen.']),
    'alarm': (2, 1.1, 'radio', ['Contact, inside the building.', 'They are in. Positions.', 'Intruders. Go to positions.']),
    'contact': (2, 1.12, 'shout', ['Contact!', 'Contact, on the door!', 'Eyes on! Engaging!']),
    'flank': (3, 1.08, 'radio', ['Go round. I will hold them.', 'I have them here. Come in behind.', 'Take the long way. Go.', 'All right, take the back way in.', 'Close the back. Now.']),
    'round': (2, 1.08, 'radio', ['Moving round.', 'Going the long way.', 'I am moving. Stay off the radio.']),
    'split': (2, 1.05, 'close', ['Left is mine. You take right.', 'Two sides. Spread.', 'Cross over. I cover.']),
    'back': (1, 1.1, 'shout', ['Falling back! Cover!', 'Man down. Regroup on me.']),
    'block': (1, 1.08, 'close', ['Wedge that door.', 'Seal it. Quickly.']),
    'dare': (2, 1.0, 'shout', ['You should have brought more men.', 'You are good. Not good enough.', 'We know how you work.']),
    'stand': (1, 1.08, 'radio', ['All units, last room. On me.', 'Regroup. Final position.']) } }
SR = 48000; R = np.random.default_rng(23); f = lambda x, hz, kind, o=2: sosfilt(butter(o, hz, kind, fs=SR, output='sos'), x); T = lambda d: np.arange(int(d * SR)) / SR; N = lambda n: R.standard_normal(n)
def norm(y, p=.85, drive=1.3): y = np.tanh(y / abs(y).max() * drive); n = int(.002 * SR); y[:n] *= np.linspace(0, 1, n); m = int(.03 * SR); y[-m:] *= np.linspace(1, 0, m); return y * p / abs(y).max()
def ring(modes, d): t = T(d); return sum(a * np.sin(2 * np.pi * h * (1 + R.uniform(-.015, .015)) * t + R.uniform(0, 6)) * np.exp(-t / q) for h, a, q in modes)
def nail(i):  # a hammer on a nail: a dull steel tick, the board and the door behind it, and a little higher each time the nail goes in
    d = .42; t = T(d); up = 1 + .05 * i; y = ring([(118 * up, 1.2, .07), (196 * up, .9, .055), (305 * up, .7, .04), (520 * up, .4, .022)], d) + ring([(940 * up, .5, .02), (1480 * up, .34, .014), (2150 * up, .14, .008)], d) + f(N(len(t)), 900, 'low') * np.exp(-t / .01) * 1.3 + f(N(len(t)), [1200, 3200], 'band') * np.exp(-t / .003) * .8
    k = int(.045 * SR); y[k:] += (f(N(len(t)), [300, 1200], 'band') * np.exp(-t / .02) * .25)[:-k]; return norm(y)
def crack(i):  # boards torn off: wood splits, the nails groan out, and the pieces land
    d = 1.1; t = T(d); y = f(N(len(t)), [180, 1700], 'band') * np.exp(-t / .05) * 1.6 + ring([(92, 1.4, .09), (150, 1, .07), (240, .7, .05)], d); at = .02
    while at < .3: n = int(at * SR); s = f(N(len(t)), [600 + 300 * R.random(), 2600], 'band') * np.exp(-t / R.uniform(.003, .012)) * R.uniform(.5, 1.5); y[n:] += s[:len(t) - n]; at += R.uniform(.012, .05)
    for a, g in ((.52, .8), (.64, .55), (.83, .35)): n = int((a + R.uniform(-.03, .03)) * SR); s = ring([(210, 1, .05), (345, .8, .035), (560, .4, .02)], d) + f(N(len(t)), 900, 'low') * np.exp(-t / .01); y[n:] += s[:len(t) - n] * g
    return norm(y)
def click(i):  # one press: somebody answers
    y = clicks(i)[:int(.2 * SR)].copy(); m = int(.03 * SR); y[-m:] *= np.linspace(1, 0, m); return y
def clicks(i):  # a radio key pressed twice: press, a breath of hiss, let go
    d = .5; t = T(d); y = np.zeros(len(t)); m = int(.105 * SR)
    for a in (.01, .22):
        n = int(a * SR); y[n:n + m] += f(N(m), [500, 2600], 'band') * .35
        for b, g in ((a, 1.5), (a + .105, 1.1)): s = ring([(620, .8, .008), (1150, .6, .006), (1900, .3, .004)], .06) * g; n = int(b * SR); y[n:n + len(s)] += s
    return norm(y, .8, 1.4)
SOUNDS = {'gang': {}, 'dug': {'nail': [nail(i) for i in range(5)], 'planks': [crack(i) for i in range(2)]}, 'pros': {'clicks': [clicks(i) for i in range(2)], 'click': [click(i) for i in range(2)]}}
def ogg(a, sr, chain, rate): return subprocess.run(['ffmpeg', '-loglevel', 'error', '-f', 'f32le', '-ar', str(sr), '-ac', '1', '-i', '-', *(['-af', chain] if chain else []), '-ar', '48000', '-c:a', 'libopus', '-b:a', rate, '-f', 'ogg', '-'], input=a.astype('<f4').tobytes(), stdout=subprocess.PIPE, check=True).stdout
if __name__ == '__main__':
    d, out = sys.argv[1:3]; only = [a for a in sys.argv[3:] if a != 'new']; from kokoro_onnx import Kokoro; k = Kokoro(f'{d}/kokoro-v1.0.int8.onnx', f'{d}/voices-v1.0.bin')
    def rec(l):
        _, t, look, speed, how = l; v, pitch, shout = W['MEN'][look]; a, sr = k.create(t, lang='en-gb' if isinstance(v, str) and v[0] == 'b' else 'en-us', voice=sum(x * k.get_voice_style(n) for n, x in v.items()) if isinstance(v, dict) else v, speed=speed / pitch)
        return ogg(a, sr, f'asetrate={int(sr * pitch)},aresample=48000,' + {'shout': shout, 'close': W['CLOSE'], 'radio': HANDSET}[how] + ',silenceremove=start_periods=1:start_threshold=-45dB', '26k')
    for c in only or LINES:
        idx, pack = {}, bytearray(); L = [(f'{w}.{c}.{key}', X[(n * many + n // 3 + j) % len(X)], w, sp, how) for n, w in enumerate(LOOKS[c]) for key, (many, sp, how, X) in LINES[c].items() for j in range(many)]
        F = f'{out}/crew-{c}'; had = {}
        if os.path.exists(F + '.json') and 'new' not in sys.argv: raw = open(F + '.bin', 'rb').read(); had = {(key, q[2]): raw[q[0]:q[0] + q[1]] for key, Q in json.load(open(F + '.json')).items() for q in Q if len(q) > 2}
        with ThreadPoolExecutor(4) as ex:
            for l, b in zip(L, ex.map(lambda l: had.get((l[0], l[1])) or rec(l), L)): idx.setdefault(l[0], []).append([len(pack), len(b), l[1]]); pack += b
        for q, Y in SOUNDS[c].items():
            for y in Y: b = ogg(y, SR, '', '56k'); idx.setdefault(q, []).append([len(pack), len(b)]); pack += b
        open(f'{out}/crew-{c}.bin', 'wb').write(pack); json.dump(idx, open(f'{out}/crew-{c}.json', 'w'), separators=(',', ':')); print(c, len(L), 'lines', len(pack) // 1024, 'KB')
