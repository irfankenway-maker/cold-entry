# Records the calls you can play before a raid (src/calls.js) with the free Kokoro speech model, in their own file so that they only load when somebody presses the button. usage: python calls.py MODEL_DIR OUT_DIR [new]   (new: only lines that are not there yet)
import json, os, subprocess, sys
from kokoro_onnx import Kokoro
here = os.path.dirname(os.path.abspath(__file__)); d, out = sys.argv[1:3]; k = Kokoro(f'{d}/kokoro-v1.0.int8.onnx', f'{d}/voices-v1.0.bin')
C = json.loads(subprocess.check_output(['node', '-e', f"import('{here}/../src/calls.js').then(m => console.log(JSON.stringify(m.CALLS)))"]))
# voice, how fast, pitch
WHO = {'op': ({'bf_emma': .7, 'bf_alice': .3}, 1.0, 1.0), 'w1': ('af_heart', 1.0, 1.0), 'w2': ({'af_sarah': .7, 'af_nicole': .3}, .96, 1.0), 'w3': ('bf_alice', .9, .95), 'w4': ('bf_emma', .86, .92), 'w5': ({'af_bella': .6, 'bf_isabella': .4}, .93, .97), 'm1': ('bm_daniel', .98, 1.0), 'm2': ({'am_puck': .6, 'bm_fable': .4}, 1.04, 1.0), 'm3': ({'am_michael': .6, 'am_echo': .4}, 1.02, .98), 'm4': ({'bm_lewis': .6, 'am_onyx': .4}, .92, .95), 'm5': ({'bm_george': .7, 'am_santa': .3}, .88, .96), 'm6': ({'am_onyx': .6, 'am_eric': .4}, .95, .95)}
PHONE = 'highpass=f=330,lowpass=f=3300,equalizer=f=1500:t=q:w=1:g=4,acompressor=threshold=-26dB:ratio=5:attack=4:release=90:makeup=7,asoftclip=type=tanh:threshold=0.75,loudnorm=I=-18:TP=-2'
old = json.load(open(f'{out}/calls.json')) if sys.argv[3:4] == ['new'] else {}; raw = open(f'{out}/calls.bin', 'rb').read() if old else b''; had = {(key, t): raw[a:a + n] for key, (a, n, t) in old.items()}
def rec(w, t):
    v, s, p = WHO[w]; a, sr = k.create(t, voice=sum(x * k.get_voice_style(n) for n, x in v.items()) if isinstance(v, dict) else v, speed=s / p, lang='en-gb' if w == 'op' or (isinstance(v, str) and v[0] == 'b') else 'en-us')
    return subprocess.run(['ffmpeg', '-loglevel', 'error', '-f', 'f32le', '-ar', str(sr), '-ac', '1', '-i', '-', '-af', f'asetrate={int(sr * p)},aresample=48000,{PHONE},silenceremove=start_periods=1:start_threshold=-45dB', '-ar', '48000', '-c:a', 'libopus', '-b:a', '24k', '-f', 'ogg', '-'], input=a.astype('<f4').tobytes(), stdout=subprocess.PIPE, check=True).stdout
idx, pack = {}, bytearray()
for n, c in C.items():
    for i, (w, t) in enumerate(c['L']): b = had.get((f'{n}.{i}', t)) or rec(w, t); idx[f'{n}.{i}'] = [len(pack), len(b), t]; pack += b
open(f'{out}/calls.bin', 'wb').write(pack); json.dump(idx, open(f'{out}/calls.json', 'w'), separators=(',', ':')); print(len(idx), 'lines', len(pack) // 1024, 'KB')
