"""Motion capture (CMU, free to use) put onto our skeleton. python3 tools/clips.py CMU PEOPLE OUT [SHEET]"""
import sys, subprocess, json
import numpy as np
from scipy.spatial.transform import Rotation as R
sys.argv = sys.argv or ['']
BONES = ['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head', 'LeftShoulder', 'LeftArm', 'LeftForeArm', 'LeftHand', 'LeftGrip1', 'LeftGrip2', 'LeftThumb', 'RightShoulder', 'RightArm', 'RightForeArm', 'RightHand', 'RightGrip1', 'RightGrip2', 'RightThumb', 'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'LeftToeBase', 'RightUpLeg', 'RightLeg', 'RightFoot', 'RightToeBase']
PARENT = [-1, 0, 1, 2, 3, 4, 3, 6, 7, 8, 9, 10, 9, 3, 13, 14, 15, 16, 17, 16, 0, 20, 21, 22, 0, 24, 25, 26]
# our bone -> (their bone, their child that shows its direction, our child)
MAP = {'Hips': ('Hips', None, None), 'Spine': ('LowerBack', None, None), 'Spine1': ('Spine', None, None), 'Spine2': ('Spine1', None, None), 'Neck': ('Neck', None, None), 'Head': ('Head', None, None)}
for s in ('Left', 'Right'):
    MAP.update({s+'Shoulder': (s+'Shoulder', None, None), s+'Arm': (s+'Arm', s+'ForeArm', s+'ForeArm'), s+'ForeArm': (s+'ForeArm', s+'Hand', s+'Hand'), s+'Hand': (s+'Hand', None, None), s+'UpLeg': (s+'UpLeg', s+'Leg', s+'Leg'), s+'Leg': (s+'Leg', s+'Foot', s+'Foot'), s+'Foot': (s+'Foot', None, None), s+'ToeBase': (s+'ToeBase', None, None)})
def bvh(cmu, name):
    t = subprocess.run(['git', '-C', cmu, 'show', f'HEAD:data/{int(name.split("_")[0]):03d}/{name}.bvh'], capture_output=True, text=True, check=True).stdout.split('MOTION'); names = []; par = []; off = []; ch = []; st = []; skip = 0
    for l in t[0].split('\n'):
        w = l.split()
        if not w: continue
        if w[0] in ('ROOT', 'JOINT'): par.append(st[-1] if st else -1); st.append(len(names)); names.append(w[1]); off.append(None); ch.append(0)
        elif w[0] == 'End': skip = 1; st.append(-9)
        elif w[0] == 'OFFSET' and st[-1] >= 0: off[st[-1]] = [float(x) for x in w[1:]]
        elif w[0] == 'CHANNELS': ch[st[-1]] = int(w[1])
        elif w[0] == '}': st.pop()
    m = t[1].strip().split('\n'); dt = float(m[1].split(':')[1]); M = np.array([[float(x) for x in l.split()] for l in m[2:]]); return names, par, np.array(off), ch, M, dt
def between(a, b):
    a = a/np.linalg.norm(a); b = b/np.linalg.norm(b); c = np.cross(a, b); s = np.linalg.norm(c); return R.identity() if s < 1e-6 else R.from_rotvec(c/s*np.arctan2(s, a@b))
def take(cmu, name, J):
    """World turns of each of our bones and the place of the hips, 30 times a second."""
    names, par, off, ch, M, dt = bvh(cmu, name); step = max(1, round(1/30/dt)); M = M[1::step]; G = []; c = 0; pos = M[:, :3]
    for i, n in enumerate(names):
        e = M[:, c+(3 if ch[i] == 6 else 0):c+ch[i]]; c += ch[i]; q = R.from_euler('ZYX', e, degrees=True); G.append(q if par[i] < 0 else G[par[i]]*q)
    leg = lambda o, a: sum(np.linalg.norm(o[a(x)]) for x in ('LeftLeg', 'LeftFoot')); k = (np.linalg.norm(J[21]-J[20])+np.linalg.norm(J[22]-J[21]))/leg(off, names.index); W = []
    for b in BONES:
        if b not in MAP: W.append(None); continue
        t, tc, oc = MAP[b]; A = between(J[BONES.index(oc)]-J[BONES.index(b)], off[names.index(tc)]) if tc else R.identity(); W.append(G[names.index(t)]*A)
    for i, w in enumerate(W):
        if w is None: W[i] = W[PARENT[i]]
    return np.stack([w.as_quat() for w in W], 1), pos*k, k
def fk(W, root, J):
    P = np.zeros((len(W), len(BONES), 3)); P[:, 0] = root
    for i in range(1, len(BONES)): P[:, i] = P[:, PARENT[i]]+R.from_quat(W[:, PARENT[i]]).apply(J[i]-J[PARENT[i]])
    return P
def sheet(items, J, out, cols=12, s=130):
    from PIL import Image, ImageDraw
    im = Image.new('RGB', (cols*s, len(items)*s), (18, 18, 22)); d = ImageDraw.Draw(im)
    for r, (name, W, root) in enumerate(items):
        P = fk(W, root, J)
        for c in range(cols):
            f = int(c*(len(W)-1)/(cols-1)); p = P[f]-[P[f, 0, 0], 0, P[f, 0, 2]]; a = .6; X = p[:, 0]*np.cos(a)-p[:, 2]*np.sin(a); xy = lambda i: (c*s+s/2+X[i]*s*.5, r*s+s-6-p[i, 1]*s*.5)
            for i in range(1, len(BONES)):
                if PARENT[i] >= 0: d.line([xy(PARENT[i]), xy(i)], fill=(90, 190, 255) if 'Left' in BONES[i] else (255, 150, 90) if 'Right' in BONES[i] else (230, 230, 230), width=2)
            d.text((c*s+3, r*s+3), f'{name if c == 0 else ""} {f}', fill=(200, 200, 120))
    im.save(out)
KEEP = [i for i, b in enumerate(BONES) if 'Grip' not in b and 'Thumb' not in b]
def turn(W, root, a):
    q = R.from_rotvec([0, a, 0]); return np.stack([(q*R.from_quat(W[:, i])).as_quat() for i in range(W.shape[1])], 1), q.apply(root)
def face(W, root, way):
    """Turns a take so that it looks or walks toward +z."""
    d = root[-1]-root[0] if way == 'go' else R.from_quat(W[:, 0]).apply([0, 0, 1]).mean(0); return turn(W, root, -np.arctan2(d[0], d[2]))
def cycle(W, root, J, lo, hi):
    """The best looping piece: where the body comes back to the same shape."""
    P = fk(W, root*[0, 1, 0], J)[:, [3, 5, 9, 16, 21, 22, 23, 25, 26, 27]].reshape(len(W), -1); V = np.gradient(P, axis=0)*3; best = (9e9, 0, 0)
    for a in range(1, len(W)-lo-1):
        for b in range(a+lo, min(a+hi, len(W)-1)):
            e = np.abs(P[a]-P[b]).sum()+np.abs(V[a]-V[b]).sum()
            if e < best[0]: best = (e, a, b)
    return best
def slerp(a, b, t): d = (a*b).sum(-1, keepdims=True); b = np.where(d < 0, -b, b); q = a*(1-t)+b*t; return q/np.linalg.norm(q, axis=-1, keepdims=True)
def loop(W, root, J, lo, hi):
    e, a, b = cycle(W, root, J, lo, hi); n = b-a; k = min(8, a, n//3); w = W[a:b].copy(); r = root[a:b].copy(); gone = root[b]-root[a]; t = np.arange(n)[:, None]/n; r[:, [0, 2]] -= (t*gone[[0, 2]]); r[:, [0, 2]] -= r[:, [0, 2]].mean(0)
    for i in range(k):  # the end leans into the frames that come before the start
        f = (i+1)/(k+1); j = n-k+i; w[j] = slerp(w[j], W[a-k+i], f); r[j, 1] = r[j, 1]*(1-f)+root[a-k+i, 1]*f
    return w, r, np.hypot(gone[0], gone[2])/(n/30), e
def swing(W, root, a, b): i = list(range(a, b))+list(range(b, a, -1)); r = root[i].copy(); r[:, [0, 2]] -= r[:, [0, 2]].mean(0); return W[i], r
def main(cmu, people, out):
    J = np.load(people+'/a1.npz')['J']; res = {}; hip = J[0, 1]
    def put(n, W, r, v=0, loops=1): res[n] = (W, r, v, loops); print(n, len(W), 'frames, speed', round(float(v), 2))
    for n, f, cut, lo, hi in (('walk', '07_04', (0, 113), 26, 44), ('run', '09_01', (0, 37), 18, 26), ('crouch', '136_09', (76, 270), 24, 48), ('creep', '77_28', (100, 330), 36, 70)):
        W, r, k = take(cmu, f, J); W, r = face(W[cut[0]:cut[1]], r[cut[0]:cut[1]], 'go'); w, q, v, e = loop(W, r, J, lo, hi); put(n, w, q, v)
    for n, f, a, b in (('ready', '139_05', 88, 126), ('stand', '80_41', 2, 26), ('scared', '79_73', 40, 165), ('cower', '142_16', 1045, 1070), ('look', '105_32', 30, 200)): W, r, k = take(cmu, f, J); W, r = face(W[a:b+1], r[a:b+1], 'look'); put(n, *swing(W, r, 0, b-a))
    W, r, k = take(cmu, '77_16', J); W, r = W[:150][::-1], r[:150][::-1]; W, r = turn(W, r, -np.arctan2(*R.from_quat(W[0, 0]).apply([0, 0, 1])[[0, 2]])); r = r-[r[0, 0], 0, r[0, 2]]; put('down', W, r, 0, 0)
    P = {n: fk(w, r, J) for n, (w, r, _, _) in res.items()}
    B = bytearray(); clips = {}
    for n, (W, r, v, lp) in res.items():
        low = np.percentile(np.minimum(P[n][:, 23, 1], P[n][:, 27, 1]), 20 if n != 'down' else 5); r = r-[0, low-J[23, 1], 0]; L = []
        for i in KEEP: q = R.from_quat(W[:, i]) if PARENT[i] < 0 else R.from_quat(W[:, PARENT[i]]).inv()*R.from_quat(W[:, i]); q = q.as_quat(); q[q[:, 3] < 0] *= -1; L.append(q)
        q = np.round(np.stack(L, 1)*32767).astype('<i2'); clips[n] = [len(B), len(W), round(float(v/hip), 4), lp]; B += q.tobytes()+np.round(r/hip*8192).astype('<i2').tobytes(); B += bytes(-len(B) % 4)
    open(out+'/clips.bin', 'wb').write(B); json.dump({'bones': BONES, 'parent': PARENT, 'keep': KEEP, 'clips': clips}, open(out+'/clips.json', 'w')); print(len(B)); return res, J
if __name__ == '__main__':
    res, J = main(*sys.argv[1:4])
    if len(sys.argv) > 4: sheet([(n, W, r) for n, (W, r, _, _) in res.items()], J, sys.argv[4])
