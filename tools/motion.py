"""Hours of steps in one table: recorded walks, turns, side steps, stops and runs (CMU motion capture, free to use) for src/gfx/motion.js, which looks up the piece that fits what somebody is doing.
python3 tools/motion.py CMU PEOPLE_JSON OUT [SHEET]   needs numpy and scipy; CMU is a clone of github.com/una-dinosauria/cmu-mocap"""
import sys, os, json
import numpy as np
from scipy.spatial.transform import Rotation as R
from scipy.ndimage import gaussian_filter1d as soft
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import clips as K
# take, first frame, last frame (30 a second). Subject 69 walks, turns, steps back and to the side for minutes; 16, 35 and 09 are quicker.
TAKES = [('69_01', 0, 0), ('69_03', 0, 0), ('69_05', 0, 0), ('69_06', 0, 700), ('69_10', 0, 700), ('69_12', 0, 700), ('69_13', 0, 700), ('69_16', 0, 0), ('69_18', 0, 0)]
TAKES += [('69_%02d' % i, 0, 0) for i in (20, 22, 24, 26, 28, 31)] + [('69_%02d' % i, 0, 600) for i in (34, 36, 38, 39, 42, 44, 46, 48, 49)] + [('69_%02d' % i, 0, 0) for i in (50, 51, 53, 54, 56, 58, 59, 61, 62, 64, 65, 67)]
TAKES += [('16_%02d' % i, 0, 0) for i in (15, 17, 18, 21, 22, 23, 25, 27, 29, 31, 33, 34, 35, 36, 37, 39, 41, 43, 45, 46, 47, 57, 58)] + [('35_%02d' % i, 0, 0) for i in (17, 18, 19, 20, 21, 22)] + [('09_%02d' % i, 0, 0) for i in (1, 4, 5)] + [('77_02', 0, 0), ('111_28', 0, 0), ('113_21', 0, 0)]
KEEP = [i for i, b in enumerate(K.BONES) if 'Grip' not in b and 'Thumb' not in b and not b.endswith('Hand')]
AHEAD = (6, 12, 22)  # frames: where he will be in a fifth of a second, in two fifths and in three quarters
def yawof(q): f = R.from_quat(q).apply([0, 0, 1]); return np.unwrap(np.arctan2(f[:, 0], f[:, 2]))
def local(v, y): c, s = np.cos(y), np.sin(y); return np.stack([v[:, 0]*c-v[:, 2]*s, v[:, 1], v[:, 0]*s+v[:, 2]*c], 1)
def build(cmu, people, out, sheet=None):
    J = np.array(json.load(open(people))['people']['a1']['J'])[:28]; hip = J[0, 1]; ib = K.BONES.index; toe = [ib('LeftToeBase'), ib('RightToeBase')]; foot = [ib('LeftFoot'), ib('RightFoot')]
    real = K.subprocess; K.subprocess = type('S', (), {'run': staticmethod(lambda a, **k: type('P', (), {'stdout': open(f"{cmu}/{a[-1].split(':')[1]}").read()}))})
    raw = {}; tilt = {}
    for n, a, b in TAKES:
        W, p, k = K.take(cmu, n, J); W, p = W[a:b or None], p[a:b or None]; P = K.fk(W, p, J); lo = np.percentile(np.minimum(P[:, toe[0], 1], P[:, toe[1], 1]), 8); p = p-[0, lo-J[toe[0], 1], 0]; P = K.fk(W, p, J); raw[n] = [W, p, P]
        for i, f in enumerate(foot):  # how a boot of this actor is turned while it stands flat
            v = np.linalg.norm(np.gradient(P[:, toe[i]], axis=0), axis=1)*30; w = np.linalg.norm(np.gradient(P[:, f], axis=0), axis=1)*30; st = (v < .12) & (w < .12); tilt.setdefault((n.split('_')[0], i), []).append(np.degrees(np.arcsin(-R.from_quat(W[st, f]).apply([0, 0, 1])[:, 1])))
    tilt = {k: (lambda a: float(np.median(a)) if len(a) > 25 else 4.)(np.concatenate(v)) for k, v in tilt.items()}  # runners never stand still; print({k: round(float(v), 1) for k, v in tilt.items()})
    Q = []; H = []; F = []; C = []; rng = []; at = 0
    for n, a, b in TAKES:
        W, p, P = raw[n]; W = W.copy(); s = n.split('_')[0]
        for i, f in enumerate(foot):
            fix = R.from_rotvec([np.radians(-tilt[(s, i)]), 0, 0])
            o = R.from_quat(W[:, f]); bend = o.inv()*R.from_quat(W[:, toe[i]]); W[:, f] = (o*fix).as_quat(); W[:, toe[i]] = (o*fix*bend).as_quat()
        P = K.fk(W, p, J); lo = np.percentile(np.minimum(P[:, toe[0], 1], P[:, toe[1], 1]), 8); p = p-[0, lo-J[toe[0], 1], 0]; P = K.fk(W, p, J); m = len(W)
        y = soft(yawof(W[:, 0]), 5, mode='nearest'); r = np.stack([soft(p[:, 0], 6, mode='nearest'), np.zeros(m), soft(p[:, 2], 6, mode='nearest')], 1); inv = R.from_rotvec(np.stack([y*0, -y, y*0], 1))
        L = []
        for i in KEEP: q = inv*R.from_quat(W[:, i]) if K.PARENT[i] < 0 else R.from_quat(W[:, K.PARENT[i]]).inv()*R.from_quat(W[:, i]); q = q.as_quat(); q[q[:, 3] < 0] *= -1; L.append(q[:, :3])
        Q.append(np.stack(L, 1)); H.append(np.column_stack([local(p-r, y)/hip]))
        f = []; con = np.zeros(m, int)
        for d in AHEAD:
            j = np.arange(m)+d; e = np.maximum(j-(m-1), 0)[:, None]; j = np.minimum(j, m-1); v1 = (r[-1]-r[-3])/2; w1 = (y[-1]-y[-3])/2; t = r[j]+v1*e-r; f += [local(t, y)[:, [0, 2]], (y[j]+w1*e[:, 0]-y)[:, None]]
        hv = local(np.gradient(p, axis=0)*30, y); f.append(hv[:, [0, 2]])
        for i in (0, 1):
            t = P[:, foot[i]]; v = np.gradient(t, axis=0)*30; f += [local(t-r, y), local(v, y)]; T = P[:, toe[i]]; tv = np.linalg.norm(np.gradient(soft(T, 1, axis=0), axis=0), axis=1)*30; sp = np.linalg.norm(np.gradient(r, axis=0), axis=1)*30; ok = (T[:, 1] < J[toe[i], 1]+.035) & (tv < np.maximum(.22, .28*sp))
            for q in range(1, m-1):  # no gaps or blinks of one picture
                if ok[q-1] == ok[q+1] != ok[q]: ok[q] = ok[q-1]
            con |= ok.astype(int) << i
        F.append(np.column_stack(f)); C.append(con); rng.append([at, m]); at += m
    Q = np.concatenate(Q); H = np.concatenate(H); F = np.concatenate(F); C = np.concatenate(C); mean = F.mean(0); g = lambda a, b, w: [(i, w) for i in range(a, b)]
    group = [([0, 1, 3, 4, 6, 7], 1.5), ([2, 5, 8], 1.15), ([9, 10], .9), ([11, 12, 13, 17, 18, 19], .8), ([14, 15, 16, 20, 21, 22], .75)]; scale = np.zeros(F.shape[1])
    for ix, w in group: scale[ix] = w/F[:, ix].std(0).mean()
    # near and far places count alike
    for j in range(3): ix = [j*3, j*3+1]; scale[ix] = 1.5/F[:, ix].std(0).mean()
    k = 127/np.percentile(np.abs((F-mean)*scale), 99.8); N = np.clip(np.round((F-mean)*scale*k), -127, 127).astype('i1'); print(at, 'frames', F.shape, 'both feet', np.mean(C == 3).round(2), 'none', np.mean(C == 0).round(2), 'k', k)
    B = bytearray(); put = lambda a: (B.extend(bytes(-len(B) % 4)), B.extend(a.tobytes()))
    o = {}; 
    for name, a in (('q', np.round(Q*32767).astype('<i2')), ('h', np.round(H*16384).astype('<i2')), ('f', N), ('c', C.astype('u1'))): B.extend(bytes(-len(B) % 4)); o[name] = len(B); B.extend(a.tobytes())
    head = json.dumps({'n': at, 'd': F.shape[1], 'keep': KEEP, 'takes': rng, 'mean': [round(float(v), 5) for v in mean], 'scale': [round(float(v), 5) for v in scale*k], 'ahead': AHEAD, 'at': o}).encode(); head += b' '*(-(len(head)+4) % 4)
    open(out, 'wb').write(np.array([len(head)], '<u4').tobytes()+head+bytes(B)); print(os.path.getsize(out)); K.subprocess = real
    if sheet: K.sheet([(n, raw[n][0], raw[n][1]) for n in ('69_06', '69_34', '69_42', '69_16', '16_22', '16_35', '35_18', '77_02', '111_28')], J, sheet, 16)
if __name__ == '__main__': build(*sys.argv[1:])
