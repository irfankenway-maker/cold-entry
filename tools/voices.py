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
HQ = {'go': ['Zero to Entry. Cordon is set, no movement outside. You have control.', 'Entry, this is Zero. All call signs in position. Stand by. Stand by. You have control.', 'Zero to Entry. Side streets are sealed. Approach is clear. On your go.'], 'loud': ['Compromised, compromised. Go loud.'], 'mistake': ['Check fire, check fire. That was a non combatant.'], 'gave': ['Cease fire. That one had surrendered.'], 'down': ['Entry, radio check. Entry, respond.'], 'won': ['All call signs, this is Zero. Building secure. Good work.', 'Zero to Entry. That is the last of them. Building secure.']}
TV = ['And turning to the weather. Rain moving in from the west tonight, clearing by the early morning, with a chance of fog along the river.', 'He came home late, and the kitchen light was still on. She had not slept. You said nine, she told him. You always say nine.', 'Tonight on the programme, we visit a small workshop where three brothers still build wooden boats entirely by hand.']
# Your team, on a headset: voice, pitch, how fast they talk.
CREW = {'s1': ('bm_daniel', .98, 1.14), 's2': ('bm_fable', .95, 1.1), 's3': ('bf_alice', 1.0, 1.12)}
HEAD = 'highpass=f=170,lowpass=f=7500,equalizer=f=1900:t=q:w=1:g=4,equalizer=f=350:t=q:w=1:g=-2,acompressor=threshold=-24dB:ratio=5:attack=3:release=80:makeup=7,asoftclip=type=tanh:threshold=0.8,loudnorm=I=-17:TP=-2'
ROOMS = {'kitchen': 'Kitchen', 'living': 'Living room', 'study': 'Study', 'bathroom': 'Bathroom', 'bedroom': 'Bedroom', 'utility': 'Utility room', 'dining': 'Dining room', 'storage': 'Storeroom', 'wc': 'Toilet', 'hall': 'Hallway'}
# Short calls, the way a team talks through a house: who has which side, what is behind a door, and who is moving.
TEAM = {'contact.f': ['Contact front!', 'Shooter! Front!', 'X-ray, front!'], 'contact.l': ['Contact left!', 'X-ray, left side!'], 'contact.r': ['Contact right!', 'X-ray, right side!'], 'contact.b': ['Contact rear! Behind us!'], 'contact.o': ['Contact! Contact!', 'Contact! Engaging!'],
    'hands': ['Hands! Show me your hands!', 'Drop the weapon! Drop it!', 'Let me see your hands!'], 'getdown': ['Get down! Stay down!', 'On the floor! Hands where I can see them!', 'Down! Do not move!'], 'civ': ['Unarmed! Hold fire!', 'Non combatant! No shot!'],
    'kill': ['Tango down.', 'X-ray down.', 'Target down. Moving.', 'One down.'], 'stack': ['Stacked. Set.', 'On the door. Ready.', 'Next door. Stack on me.', 'Set on the door.'], 'move': ['Making entry.', 'Moving.', 'Go, go, go.', 'On me. Moving.'], 'short': ['Short room.', 'Short room. Hold there.'], 'flash': ['Banger out!', 'Flash out!', 'Bang going in!'],
    'side.l': ['Left side clear.', 'Left clear.'], 'side.r': ['Right side clear.', 'Right clear.'], 'out': ['Coming out.', 'All clear. Coming out.'], 'tied': ['One secured.', 'Cuffs on. Secure.', 'Prisoner secure.'],
    'door': ['Front door, locked. Your breach.', 'Locked. On you, boss.'], 'stairs': ["Stairwell. I've got high.", 'Stairs. Covering up.'], 'hold': ['Holding.', "I've got rear security.", 'Set. Covering your six.'], 'mag': ['Changing mags! Cover!', 'Mag change!'], 'up': ["I'm up.", 'Back up.'],
    'hit': ["I'm hit! Still in the fight!", "Taking fire! I'm good!"], 'friendly': ['Blue! Blue! Check your fire!', 'Blue on blue! Hold fire!'], 'thanks': ['Back in the fight.', 'Good to go, boss.'], 'charge': ['Charge set. Stand clear.', "Charge is on. Get off the door."],
    'down.moss': ['Man down! Moss is down!'], 'down.tully': ['Man down! Tully is hit!'], 'down.finch': ['Man down! Finch is down!']}
L = [(f'{w}.{key}', t, v, r * (1.12 if '!' in t else 1), p, HEAD) for w, (v, p, r) in CREW.items() for key, T in [*TEAM.items(), *((f'clear.{k}', [f'{n} clear.']) for k, n in ROOMS.items())] for t in T if key != 'down.' + {'s1': 'moss', 's2': 'tully', 's3': 'finch'}[w]]
L += [(f'{w}.{key}', t, v, 1.2 if key != 'who' else 1.05, p, f) for w, (v, p, f) in MEN.items() for key, T in SAY.items() for t in T] + [(f'{w}.{key}', t, v, 1.15 if key != 'sob' else .85, p, SHOUT if key != 'sob' else CLOSE) for w, (v, p) in CALM.items() for key, T in SOFT.items() for t in T] + [(f'me.{key}', t, 'am_michael', 1.22, 1.0, SHOUT) for key, T in ME.items() for t in T] + [(f'hq.{key}', t, 'bf_isabella', 1.08, 1.0, RADIO) for key, T in HQ.items() for t in T] + [('tv.talk', t, v, 1.0, 1.0, CLOSE) for t, v in zip(TV, ('bf_emma', 'af_bella', 'bm_george'))]
def rec(l):
    _, t, v, s, p, f = l; a, sr = k.create(t, voice=v, speed=s / p, lang='en-gb' if v[0] == 'b' else 'en-us'); f = f'asetrate={int(sr * p)},aresample=48000,' + f
    return subprocess.run(['ffmpeg', '-loglevel', 'error', '-f', 'f32le', '-ar', str(sr), '-ac', '1', '-i', '-', '-af', f + ',silenceremove=start_periods=1:start_threshold=-45dB', '-ar', '48000', '-c:a', 'libopus', '-b:a', '26k', '-f', 'ogg', '-'], input=a.astype('<f4').tobytes(), stdout=subprocess.PIPE, check=True).stdout
idx, pack = {}, bytearray()
with ThreadPoolExecutor(4) as ex:
    for l, b in zip(L, ex.map(rec, L)): idx.setdefault(l[0], []).append([len(pack), len(b), l[1]]); pack += b
open(f'{out}/voices.bin', 'wb').write(pack); json.dump(idx, open(f'{out}/voices.json', 'w'), separators=(',', ':')); print(len(L), 'lines', len(pack) // 1024, 'KB')
