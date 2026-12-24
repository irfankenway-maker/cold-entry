"""Gives every hand real fingers: three joints each, after people.py made the bodies. python3 tools/fingers.py MAKEHUMAN_DATA RIGS WORK/people"""
import sys, os, json, glob, re
sys.path.insert(0, os.path.dirname(__file__))
import numpy as np
from scipy.spatial import cKDTree
import people as M
# The first finger bones keep their old names: Grip1 and Grip2 are the middle finger, Thumb its first joint. The others come after all the rest.
MORE = [s+f for s in ('Left', 'Right') for f in ('Grip3', 'Index1', 'Index2', 'Index3', 'Ring1', 'Ring2', 'Ring3', 'Pinky1', 'Pinky2', 'Pinky3', 'Thumb2', 'Thumb3')]; NAMES = M.BONES+MORE
def bone(n):
    n = n.split(':')[1]; m = re.match(r'(Left|Right)Hand(Index|Middle|Ring|Pinky|Thumb)(\d)', n)
    if not m: return NAMES.index(n)
    k = min(int(m[3]), 3); return NAMES.index(m[1]+(f'Grip{k}' if m[2] == 'Middle' else 'Thumb' if m[2] == 'Thumb' and k == 1 else f'{m[2]}{k}'))
def parent(n):
    m = re.match(r'(Left|Right)(Grip|Index|Ring|Pinky|Thumb)(\d)', n); return NAMES.index(m[1]+('Hand' if m[3] == '1' else 'Thumb' if m[2] == 'Thumb' and m[3] == '2' else f'{m[2]}{int(m[3])-1}'))
PARENT = M.PARENT+[parent(n) for n in MORE]
if __name__ == '__main__':
    mh, rigs, out = sys.argv[1:4]; H = M.Human(mh); rig = json.load(open(f'{rigs}/rig.mixamo.json'))['bones']; ww = json.load(open(f'{rigs}/weights.mixamo.json'))['weights']; BW = np.zeros((len(H.V), len(NAMES)))
    for n, L in ww.items():
        for i, w in L: BW[i, bone(n)] += w
    BW /= np.maximum(BW.sum(1, keepdims=True), 1e-9); hand = [i for i, n in enumerate(NAMES) if re.search('Hand|Grip|Index|Ring|Pinky|Thumb', n)]; body = np.unique([a for f in H.F for a, _ in f])
    for f in sorted(glob.glob(f'{out}/*.npz')):
        k = os.path.basename(f)[:-4]; z = dict(np.load(f)); V = H.shape(M.LOOKS[k]); feet = V[[x[0][0] for x in H.F]][:, 1].min(); at = lambda e: V[e['vertex_indices'] if e['strategy'] == 'MEAN' else list(H.cube[e['cube_name']])].mean(0)*.1-[0, feet*.1, 0]; J = np.zeros((len(NAMES), 3)); J[:28] = z['J'][:28]; E = np.zeros((10, 3)); Q = V*.1-[0, feet*.1, 0]
        for n, b in rig.items():
            m = re.match(r'(Left|Right)Hand(Index|Middle|Ring|Pinky|Thumb)([123])', n.split(':')[1])
            if m: J[bone(n)] = at(b['head'])
            if m and m[3] == '3': E[(m[1] == 'Right')*5+['Index', 'Middle', 'Ring', 'Pinky', 'Thumb'].index(m[2])] = at(b['tail'])
        z['J'] = J; z['ends'] = E
        for g in '01':
            b, w = z['b'+g].astype(int), z['w'+g].astype(float)/255; P = z['p'+g]; W = np.zeros((len(P), len(NAMES)))
            for i in range(4): np.add.at(W, (np.arange(len(P)), b[:, i]), w[:, i])
            share = W[:, hand].sum(1); h = np.nonzero(share > .02)[0]; far = 0
            for s in ('Left', 'Right'):
                ids = [i for i in hand if NAMES[i].startswith(s)]; q = body[BW[body][:, ids].sum(1) > .3]; own = h[W[h][:, ids].sum(1) > .01]
                if not len(own): continue
                d, j = cKDTree(Q[q]).query(P[own], 4); far = max(far, d[:, 0].max()); c = 1/(d+2e-4)**3; c /= c.sum(1, keepdims=True); new = (BW[q][j][:, :, ids]*c[..., None]).sum(1); new /= new.sum(1, keepdims=True); W[np.ix_(own, ids)] = new*share[own][:, None]
            o = np.argsort(-W, 1)[:, :4]; v = np.take_along_axis(W, o, 1); v /= v.sum(1, keepdims=True); r = np.round(v*255).astype(int); r[:, 0] += 255-r.sum(1); z['b'+g] = o.astype(np.uint8); z['w'+g] = r.astype(np.uint8); print(k, g, len(h), 'points on hands, furthest from the body', round(float(far), 4))
        np.savez(f, **z)
