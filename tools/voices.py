# Records every spoken line with the free Kokoro speech model. usage: python voices.py MODEL_DIR OUT_DIR   (pip install kokoro-onnx; needs ffmpeg)
import json, os, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
from kokoro_onnx import Kokoro
d, out = sys.argv[1:3]; k = Kokoro(f'{d}/kokoro-v1.0.int8.onnx', f'{d}/voices-v1.0.bin')
SHOUT = 'highpass=f=150,equalizer=f=1700:t=q:w=1:g=6,equalizer=f=320:t=q:w=1:g=-3,acompressor=threshold=-26dB:ratio=7:attack=2:release=60:makeup=9,asoftclip=type=tanh:threshold=0.7,loudnorm=I=-15:TP=-1.5'
CLOSE = 'highpass=f=110,acompressor=threshold=-22dB:ratio=4:makeup=5,loudnorm=I=-19:TP=-2'
RADIO = 'highpass=f=420,lowpass=f=3100,acompressor=threshold=-24dB:ratio=6:makeup=8,asoftclip=type=tanh,loudnorm=I=-18:TP=-2'
MASK = 'lowpass=f=4200,highpass=f=130,equalizer=f=700:t=q:w=1:g=4,acompressor=threshold=-26dB:ratio=7:attack=2:release=60:makeup=9,asoftclip=type=tanh:threshold=0.7,loudnorm=I=-15:TP=-1.5'
MEN = {'a1': ('am_onyx', 1.03, SHOUT), 'a2': ('am_eric', 1.04, SHOUT), 'a3': ('am_fenrir', 1.0, SHOUT), 'a4': ('bm_lewis', 1.02, MASK)}; CALM = {'c1': ('af_bella', 1.05), 'c2': ('bm_george', 1.03), 'c3': ('bf_emma', 1.04)}
SAY = {'who': ['Who is there?', 'Did you hear that?', 'Hello? Is that you?'], 'alarm': ["They're in the house!", "Someone's inside!", 'Get up! Get your gun!'], 'contact': ['There! There!', 'I see you!', 'Over here! Over here!'], 'yield': ["Okay! Okay! Don't shoot!", 'I give up! I give up!', "Don't shoot! Don't shoot!"], 'pain': ['Aah! No!', 'Ugh! I am hit!']}
SOFT = {'plead': ["Please! Don't hurt me!", 'Please! I live here!', "I'm not with them!"], 'scream': ['No! No! No!', 'Oh my God!'], 'sob': ['Please... please...', 'Make it stop...']}
ME = {'order': ['Get down! Get on the ground!', 'Hands! Show me your hands!', "Don't move! Get down!", 'On the floor! Now!']}
HQ = {'go': ['Control to entry. The street is dark. Go when you are ready.', 'Control to entry. The house is yours. Nice and quiet.', 'Control to entry. Lights are out on the street. You are clear to go in.'], 'loud': ['They know you are there. Move.'], 'clear': ['House clear. Good work. Come on out.', 'All clear. That was clean. Come home.'], 'mistake': ['Check your targets. That was a resident.'], 'gave': ['Hold your fire. He had given up.'], 'down': ['Entry, respond. Entry, come in.'], 'rooms': ['All threats down. Check the rooms you have not seen.']}
TV = ['And turning to the weather. Rain moving in from the west tonight, clearing by the early morning, with a chance of fog along the river.', 'He came home late, and the kitchen light was still on. She had not slept. You said nine, she told him. You always say nine.', 'Tonight on the programme, we visit a small workshop where three brothers still build wooden boats entirely by hand.']
L = [(f'{w}.{key}', t, v, 1.2 if key != 'who' else 1.05, p, f) for w, (v, p, f) in MEN.items() for key, T in SAY.items() for t in T] + [(f'{w}.{key}', t, v, 1.15 if key != 'sob' else .85, p, SHOUT if key != 'sob' else CLOSE) for w, (v, p) in CALM.items() for key, T in SOFT.items() for t in T] + [(f'me.{key}', t, 'am_michael', 1.22, 1.0, SHOUT) for key, T in ME.items() for t in T] + [(f'hq.{key}', t, 'bf_isabella', 1.08, 1.0, RADIO) for key, T in HQ.items() for t in T] + [('tv.talk', t, v, 1.0, 1.0, CLOSE) for t, v in zip(TV, ('bf_emma', 'af_bella', 'bm_george'))]
def rec(l):
    _, t, v, s, p, f = l; a, sr = k.create(t, voice=v, speed=s / p, lang='en-gb' if v[0] == 'b' else 'en-us'); f = f'asetrate={int(sr * p)},aresample=48000,' + f
    return subprocess.run(['ffmpeg', '-loglevel', 'error', '-f', 'f32le', '-ar', str(sr), '-ac', '1', '-i', '-', '-af', f + ',silenceremove=start_periods=1:start_threshold=-45dB', '-ar', '48000', '-c:a', 'libopus', '-b:a', '26k', '-f', 'ogg', '-'], input=a.astype('<f4').tobytes(), stdout=subprocess.PIPE, check=True).stdout
idx, pack = {}, bytearray()
with ThreadPoolExecutor(4) as ex:
    for l, b in zip(L, ex.map(rec, L)): idx.setdefault(l[0], []).append([len(pack), len(b), l[1]]); pack += b
open(f'{out}/voices.bin', 'wb').write(pack); json.dump(idx, open(f'{out}/voices.json', 'w'), separators=(',', ':')); print(len(L), 'lines', len(pack) // 1024, 'KB')
