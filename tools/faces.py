"""Faces that move: four expressions for everybody (blink, fear, anger, mouth open) from MakeHuman's own face targets (CC0), after fingers.py. python3 tools/faces.py MAKEHUMAN_DATA WORK/people
Each point of a head gets four small moves, twelve numbers in all; the shader adds them up (uFace)."""
import sys, os, glob
sys.path.insert(0, os.path.dirname(__file__))
import numpy as np
from scipy.spatial import cKDTree
import people as M
SHAPES = [
    {'eye-left-closure': 1, 'eye-right-closure': 1},
    {'eyebrows-left-inner-up': 1.25, 'eyebrows-right-inner-up': 1.25, 'eyebrows-left-up': .45, 'eyebrows-right-up': .45, 'eye-left-opened-up': 1.1, 'eye-right-opened-up': 1.1, 'mouth-open': .3, 'mouth-retraction': .5, 'mouth-depression': .4, 'neck-platysma': .5},
    {'eyebrows-left-down': 1.4, 'eyebrows-right-down': 1.4, 'eye-left-slit': .4, 'eye-right-slit': .4, 'nose-left-elevation': .8, 'nose-right-elevation': .8, 'nose-compression': .5, 'mouth-upward-retraction': .75, 'mouth-depression-retraction': .4, 'mouth-part-later': .4},
    {'mouth-open': 1}]
if __name__ == '__main__':
    mh, out = sys.argv[1:3]; H = M.Human(mh); used = np.unique([a for f in H.F for a, _ in f]); uv = np.zeros((len(H.V), 2)); n = 0
    for f in H.F:
        for a, b in f: uv[a] = H.U[b]
    for f in sorted(glob.glob(f'{out}/*.npz')):
        k = os.path.basename(f)[:-4]; q = M.LOOKS[k]; z = dict(np.load(f)); V = H.shape(q); feet = V[[x[0][0] for x in H.F]][:, 1].min(); P = V*.1-[0, feet*.1, 0]; D = np.zeros((len(V), 4, 3))
        for i, S in enumerate(SHAPES):
            for t, w in S.items():
                for race, wr in q['race'].items():
                    ids, d = H.tg(f'expression/units/{race}/{t}'); assert len(ids), (race, t); np.add.at(D, (ids, i), d*w*wr*.1)
        near = [a for a in used if P[a, 1] > z['J'][4][1]-.02 and abs(P[a, 0]) < .14]; near = np.array(near)
        hu = z['u0']; skin = (hu[:, 0] < .5) & (hu[:, 1] < .5)
        for g in '01':
            p, u = z['p'+g].astype(float), z['u'+g].astype(float); F = np.zeros((len(p), 12))
            if g == '0':
                own = np.nonzero(skin)[0]
                # the skin finds its own points again by place and by picture, so the upper lip never follows the lower one
                U0 = np.column_stack([uv[near][:, 0], 1-uv[near][:, 1]]); _, j = cKDTree(P[near]).query(p[own], 1); A = np.column_stack([U0[j], np.ones(len(j))]); X, *_ = np.linalg.lstsq(A, u[own], rcond=None)
                for _ in range(3): r = np.abs(A@X-u[own]).sum(1); ok = r < max(.004, np.quantile(r, .7)); X, *_ = np.linalg.lstsq(A[ok], u[own][ok], rcond=None)
                fit = np.column_stack([U0, np.ones(len(U0))])@X; K = .35; tree = cKDTree(np.column_stack([P[near], fit*K])); d, j = tree.query(np.column_stack([p[own], u[own]*K]), 4)
            else:
                own = np.nonzero((u[:, 0] > .625) & (u[:, 0] < .875) & (u[:, 1] > .75) & (u[:, 1] < .875))[0]; d, j = cKDTree(P[near]).query(p[own], 3) if len(own) else (np.zeros((0, 3)), np.zeros((0, 3), int))
            if len(own): c = 1/(d+3e-4)**2; c /= c.sum(1, keepdims=True); F[own] = (D[near][j].reshape(len(own), -1, 12)*c[..., None]).sum(1)
            if g == '0':
                # a point that found the wrong place (a lip instead of a cheek) goes along with those around it, or the skin would tear
                key = np.unique(np.round(p, 4), axis=0, return_inverse=True)[1].ravel(); T = key[z['i0'].reshape(-1, 3)]; m = key.max()+1; Q = np.zeros((m, 12)); Q[key] = F; E = np.unique(np.sort(np.vstack([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]), 1), axis=0); N = [[] for _ in range(m)]
                for a, b in E:
                    if a != b: N[a].append(b); N[b].append(a)
                pos = np.zeros((m, 3)); pos[key] = p; hot = [a for a in np.unique(key[own]) if len(N[a]) > 2]
                for _ in range(6):
                    R = Q.copy(); c = 0
                    for a in hot:
                        near_ = sorted(N[a], key=lambda b: ((pos[a]-pos[b])**2).sum()); q_ = np.median(Q[near_], 0); d_ = np.abs(Q[a]-q_).reshape(4, 3).max(1); lim = .0022+.35*np.sqrt(((pos[near_]-pos[a])**2).sum(1)).max()
                        bad = d_ > lim
                        if bad.any(): W = R[a].reshape(4, 3); W[bad] = q_.reshape(4, 3)[bad]; c += 1
                    Q = R
                F = np.where(np.isin(np.arange(len(p)), own)[:, None], Q[key], 0)
                # the inside of the mouth: skin with other skin in front of it. It draws back and narrows as the mouth opens, or its corners come out through the cheeks
                mo = np.abs(F[:, 9:12]).max(1); C = p[mo > mo.max()*.55]; y0 = C[:, 1].max(); mid = [a for a in own if abs(p[a, 0]) < .045 and y0-.05 < p[a, 1] < y0+.025 and p[a, 2] > C[:, 2].min()-.03]; tri = p[z['i0'].reshape(-1, 3)]; tri = tri[(np.abs(tri.mean(1)[:, 0]) < .06) & (np.abs(tri.mean(1)[:, 1]-y0+.012) < .06)]; n_in = 0
                e1, e2 = tri[:, 1]-tri[:, 0], tri[:, 2]-tri[:, 0]; dt = e1[:, 0]*e2[:, 1]-e1[:, 1]*e2[:, 0]; ok = np.abs(dt) > 1e-10; tri, e1, e2, dt = tri[ok], e1[ok], e2[ok], dt[ok]
                for a in mid:
                    q = p[a]-tri[:, 0]; u_ = (q[:, 0]*e2[:, 1]-q[:, 1]*e2[:, 0])/dt; v_ = (e1[:, 0]*q[:, 1]-e1[:, 1]*q[:, 0])/dt; hit = (u_ > .001) & (v_ > .001) & (u_+v_ < .999); front = (tri[:, 0, 2]+u_*e1[:, 2]+v_*e2[:, 2]-p[a, 2])[hit]
                    if (front > .0015).any():
                        n_in += 1
                        for i, w in ((1, .35), (2, .6), (3, 1)): F[a, i*3] -= p[a, 0]*.32*w; F[a, i*3+2] -= .010*w
                print('inside', n_in, end=' '); print(k, 'put right in the last round', c, end=' ')
            s = max(np.abs(F).max(), 1e-6); z['f'+g] = np.round(F.reshape(-1, 4, 3).transpose(0, 2, 1).reshape(-1, 12)/s*127).astype(np.int8); z['fs'+g] = np.array(s); print(k, g, len(own), 'points of the face, furthest move', round(float(s)*100, 1), 'cm, off', round(float(d[:, 0].max())*100 if len(d) else 0, 1))
        np.savez(f, **z)
