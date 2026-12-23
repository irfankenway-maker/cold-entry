"""Packs meshes into public/data/props.bin + props.json, and lists the texture layers for tools/textures.sh. python3 tools/pack.py WORK_DIR PUBLIC_DIR"""
import sys, os, json, glob
import numpy as np
W, OUT = sys.argv[1:3]; names = json.load(open(f'{W}/layers.json')); surf = json.load(open(f'{W}/surf/surfaces.json')); os.makedirs(f'{OUT}/data', exist_ok=True)
D = np.dtype([('p', '<i2', 3), ('pad', '<i2'), ('n', 'i1', 4), ('u', '<i2', 2), ('m', 'u1', 4), ('t', 'u1', 4)]); V = []; I = []; J = {}; v0 = i0 = 0
for f in sorted(glob.glob(f'{W}/props/*.npz'))+sorted(glob.glob(f'{W}/made/*.npz')):
    k = os.path.basename(f)[:-4]; z = np.load(f); n = len(z['p']); a = np.zeros(n, D); made = 'l' in z; big = True if made else bool(z['big'])
    a['p'] = np.round(z['p']*8000).clip(-32767, 32767); a['n'][:, :3] = np.round(z['n']*127); u = z['u']; u = u-np.round((u.min(0)+u.max(0))/2) if made else u; a['u'] = np.round(u*4096).clip(-32767, 32767)
    if made: x = z['x']; a['m'] = np.stack([z['l'], x[:, 0]*127, x[:, 1]*255, x[:, 2]*255], 1).clip(0, 255); a['t'][:, :3] = np.round(np.sqrt(z['t'].clip(0, 1))*255); a['t'][:, 3] = np.round(z['ao']*255)
    else: L = names['#'+k if big else '~'+k]; a['m'] = np.stack([np.full(n, L), np.full(n, 127), (z['m'] > .5)*255, np.zeros(n)], 1); a['t'] = 255
    ix = z['i'].astype(np.uint16) if n < 65536 else None; V.append(a.tobytes()); I.append(ix.tobytes()); J[k] = [v0, n, i0, len(ix), 1 if big else 0]; v0 += n; i0 += len(ix)
b = b''.join(V); c = b''.join(I); open(f'{OUT}/data/props.bin', 'wb').write(b+c); json.dump({'verts': v0, 'index': i0, 'items': J, 'layers': {k: v for k, v in names.items()}, 'tile': surf}, open(f'{OUT}/data/props.json', 'w'), separators=(',', ':')); print(len(J), 'models', v0, 'verts', i0//3, 'tris', round(len(b+c)/1e6, 2), 'MB')
def path(k, e): return f'{W}/props/{k[1:]}.{e}.png' if k[0] in '#~' else f'{W}/surf/{k}.{e}.png'
for name, sel in (('big', [k for k in names if k[0] != '~']), ('small', [k for k in names if k[0] == '~'])):
    for e in ('col', 'nor'): open(f'{W}/{name}.{e}.txt', 'w').write('\n'.join(path(k, e) for k in sorted(sel, key=lambda k: names[k])))
