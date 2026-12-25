"""Packs people, clips, guns and arms into public/data/people.bin + people.json. python3 tools/pack_people.py WORK PUBLIC"""
import sys, json, glob, os
import numpy as np
W, OUT = sys.argv[1:3]; B = bytearray(); J = {'mesh': {}, 'people': {}}
def put(a): global B; B += bytes(-len(B) % 4); o = len(B); B += a.tobytes(); return o
def mesh(name, ix, f=None, **k):
    e = {'f': f} if f else {}; e.update({'n': int(len(k['p'])), 'i': [put(ix.astype('<u2')), int(len(ix))]}); assert e['n'] < 65536; p = k.pop('p'); s = 32000/np.abs(p).max(); e['p'] = [put(np.round(p*s).astype('<i2')), float(1/s)]; n = np.round(k.pop('nrm')*127).astype('i1'); e['nrm'] = put(np.column_stack([n, np.zeros(len(n), 'i1')])); u = k.pop('u')
    if u.min() < 0 or u.max() > 1: u = u-np.round((u.min(0)+u.max(0))/2); e['u'] = [put(np.round(u*2048).astype('<i2')), 1/2048]
    else: e['u'] = [put(np.round(u*65535).astype('<u2')), 0]
    for a, b in k.items(): e[a] = put(b.astype('u1'))
    J['mesh'][name] = e
for f in sorted(glob.glob(f'{W}/people/*.npz')):
    k = os.path.basename(f)[:-4]; z = np.load(f); J['people'][k] = {'J': z['J'].round(4).tolist(), 'tips': z['tips'].round(4).tolist(), 'ends': z['ends'].round(4).tolist()}
    main = B; f = None if k in ('s1', 's2', 's3') else k  # each of the others in a file of their own, loaded when they are in the house
    if f: B = bytearray()
    for g in '01':
        mesh(k+g, z['i'+g], f, p=z['p'+g], nrm=z['n'+g], u=z['u'+g].clip(0, 1), b=z['b'+g], w=z['w'+g]); v = np.nonzero(z['f'+g].any(1))[0]; J['mesh'][k+g]['x'] = [put(v.astype('<u2')), int(len(v)), put(z['f'+g][v]), round(float(z['fs'+g]), 6)]  # which points of the face move, and how (tools/faces.py)
        if 'g'+g in z.files and len(set(z['g'+g])) > 1:  # stretches of triangles that belong together, for what the player can pick
            q = {}; o = 0
            for a, c in zip(z['g'+g].tolist(), z['c'+g].tolist()):
                L = q.setdefault(a, []); c = int(c)
                if L and L[-2]+L[-1] == o: L[-1] += c
                else: L += [o, c]
                o += c
            assert o == len(z['i'+g]); J['mesh'][k+g]['g'] = q
    if f: os.makedirs(f'{OUT}/data/people', exist_ok=True); open(f'{OUT}/data/people/{k}.bin', 'wb').write(B); B = main
for f, names in (('carbine', None), ('smg', None), ('shotgun', None), ('pistol', None), ('battle', None), ('varga', None), ('bullpup', None), ('auto12', None), ('heavy', None), ('wasp', None), ('falk5', None), ('falk7', None), ('singa', None), ('falk41', None), ('remora', None), ('halberd', None), ('enemy', ('rifle', 'pistol')), ('lite', ('carb',)), ('gear', ('bang', 'lever', 'pin', 'strip')), ('goal', ('bomb', 'book', 'papers', 'phone', 'case', 'cold', 'drive', 'plate')), ('extra', ('fuse', 'cover', 'lever')), ('carry', ('smokecan', 'smokelever', 'smokepin', 'wedge', 'shield'))):
    z = np.load(f'{W}/gun/{f}.npz')
    for n in names or sorted({a[:-2] for a in z.files}): mesh('breaker' if (f, n) == ('extra', 'lever') else n if names else f'{f}.{n}', z[n+'_i'], p=z[n+'_p'], nrm=z[n+'_n'], u=z[n+'_u'].clip(0, 1), m=np.column_stack([z[n+'_m'][:, 0]*0, z[n+'_m'][:, 0]*0+127, z[n+'_m'][:, 0]*255, z[n+'_m'][:, 0]*0]))
for f in ('clue', 'store'):  # what a story leaves lying about (tools/clues.py), each in a file of its own, loaded only when it is there
    main = B; B = bytearray(); z = np.load(f'{W}/gun/{f}.npz')
    for n in sorted({a[:-2] for a in z.files}): mesh(f'{f}.{n}', z[n+'_i'], f, p=z[n+'_p'], nrm=z[n+'_n'], u=z[n+'_u'].clip(0, 1), m=np.column_stack([z[n+'_m'][:, 0]*0, z[n+'_m'][:, 0]*0+127, z[n+'_m'][:, 0]*255, z[n+'_m'][:, 0]*0]))
    open(f'{OUT}/data/people/{f}.bin', 'wb').write(B); B = main
z = np.load(f'{W}/arms/arms.npz'); J['arms'] = {}
for s in 'LR':
    b, w = z[s+'b'], z[s+'w'].astype(float); hand = (w*(b >= 2)).sum(1) > w.sum(1)*.1; w[(b == 0) & hand[:, None]] = 0; w = (w/w.sum(1, keepdims=True)*255).round().astype(np.uint8)  # no finger ever follows the upper arm
    mesh('arm'+s, z[s+'i'], p=z[s+'p'], nrm=z[s+'n'], u=z[s+'u'], b=z[s+'b'], w=w, m=np.column_stack([z[s+'l'], z[s+'x'][:, 0]*127, z[s+'x'][:, 1]*255, z[s+'x'][:, 2]*255]).clip(0, 255), t=np.column_stack([np.sqrt(z[s+'t'])*255, z[s+'ao']*255]).round()); J['arms'][s] = {k: z[s+k].round(5).tolist() for k in ('J', 'tips', 'palm', 'fdir', 'across')}
c = json.load(open(f'{W}/clips/clips.json')); o = put(np.frombuffer(open(f'{W}/clips/clips.bin', 'rb').read(), 'u1')); c['clips'] = {k: [v[0]+o]+v[1:] for k, v in c['clips'].items()}; J.update(c); sys.path.insert(0, os.path.dirname(__file__)); import fingers; J['bones'], J['parent'] = fingers.NAMES, fingers.PARENT  # the clips never move a finger
open(f'{OUT}/data/people.bin', 'wb').write(B); json.dump(J, open(f'{OUT}/data/people.json', 'w'), separators=(',', ':')); print(len(B)/1e6, 'MB', {k: (v['n'], v['i'][1]//3) for k, v in J['mesh'].items()})
