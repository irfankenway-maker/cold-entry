"""Your own arms: gloved hands with every finger jointed, padded knuckles, wrist straps and creased sleeves.
python3 tools/arms.py MAKEHUMAN_DATA RIGS WORK_DIR"""
import sys, os, json, math
sys.path.insert(0, os.path.dirname(__file__))
import numpy as np, bpy, bl
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree
from people import Human, L
from made import bake
FING = [f'Hand{f}{i}' for f in ('Thumb', 'Index', 'Middle', 'Ring', 'Pinky') for i in (1, 2, 3)]; NAMES = ['Arm', 'ForeArm', 'Hand']+FING
GREEN = np.array([.105, .112, .075]); GLOVE = np.array([.055, .053, .05]); PALM = np.array([.085, .068, .05]); PAD = np.array([.03, .03, .032])
def wob(x, y, s): return np.sin(x*1.9+s)*np.sin(y*1.3+s*2.1)+.6*np.sin(x*3.7-y*2.1+s*1.7)+.35*np.sin(x*7+y*5+s*3)
def main(mh, rigs, W):
    H = Human(mh); q = L('male', .2, dict(caucasian=1), .8, .5, .5, '', '', '', None, '', '', 40, tall=1.82); V = H.shape(q)*.1; rig = json.load(open(f'{rigs}/rig.mixamo.json'))['bones']; ww = json.load(open(f'{rigs}/weights.mixamo.json'))['weights']; layers = json.load(open(f'{W}/surf/surfaces.json')); ids = json.load(open(f'{W}/layers.json')); at = lambda e: V[e['vertex_indices'] if e['strategy'] == 'MEAN' else list(H.cube[e['cube_name']])].mean(0); res = {}
    for side in ('Left', 'Right'):
        J = np.array([at(rig[f'mixamorig:{side}{n}']['head']) for n in NAMES]); tips = np.array([at(rig[f'mixamorig:{side}Hand{f}3']['tail']) for f in ('Thumb', 'Index', 'Middle', 'Ring', 'Pinky')]); BW = np.zeros((len(V), 18))
        for k, n in enumerate(NAMES):
            for i, w in ww[f'mixamorig:{side}{n}']: BW[i, k] += w
        for i, w in ww[f'mixamorig:{side}Shoulder']: BW[i, 0] += w
        al_ = np.zeros(len(V)); [np.add.at(al_, np.array([i for i, _ in l], int), np.array([w for _, w in l])) for l in ww.values() if l]; BW /= np.maximum(al_, 1e-9)[:, None]; tot = BW.sum(1); hand = BW[:, 2:].sum(1); f = J[9]-J[2]; f /= np.linalg.norm(f); ac = J[6]-J[15]; ac -= f*(ac@f); ac /= np.linalg.norm(ac); n = np.cross(f, ac); n *= -np.sign(n[1])  # out of the palm
        if n[1] > 0: n = -n
        parts = []  # p n u layer tint x(rough metal glow) weights
        def add(o, mat, tint, weight, rough=1., metal=0., scale=1., angle=60):
            p, no, _, _ = bl.arrays(o, angle); u = bl.boxuv(p, layers[mat]*scale); t = tint(p, no) if callable(tint) else np.tile(tint, (len(p), 1)); w = weight(p) if callable(weight) else np.tile(np.eye(18)[weight], (len(p), 1)); ix, (p, no, u, t, w) = bl.weld(p, no, u, t, w); parts.append((ix, p, no, u, np.full(len(p), ids[mat]), t, np.tile([rough, metal, 0.], (len(p), 1)), w))
        body = [[a for a, _ in g] for g in H.F if all(tot[a] > .5 for a, _ in g)]; fa = [g for g in body if any(hand[a] > .35 or (V[a]-J[2])@((J[1]-J[2])/np.linalg.norm(J[1]-J[2])) < .03 for a in g)]; used = sorted({a for g in fa for a in g}); m = {a: i for i, a in enumerate(used)}; kd = KDTree(len(V))
        for i in range(len(V)):
            if tot[i] > .5: kd.insert(V[i], i)
        kd.balance()
        def skin(p):
            w = np.zeros((len(p), 18))
            for i, a in enumerate(p):
                r = kd.find_n(a, 3); g = np.array([1/(d+1e-4) for _, _, d in r]); g /= g.sum(); w[i] = sum(BW[j]*e for (_, j, _), e in zip(r, g))
            return w/np.maximum(w.sum(1, keepdims=True), 1e-9)
        bl.reset(); o = bl.obj('hand', V[used], [[m[a] for a in g] for g in fa]); bl.mod(o, 'SUBSURF', levels=1); bl.mod(o, 'DISPLACE', strength=.0016, mid_level=0); along = lambda p: (p-J[2])@f
        def paint(p, no):
            s = no@n; a = along(p); seam = np.abs(s-.12) < .07; t = np.where((s > .12)[:, None], PALM, GLOVE); near = np.min([np.linalg.norm(p-tips[i], axis=1) for i in range(5)], 0); t = np.where((near < .021)[:, None], PALM*.8, t); t = np.where((seam | (np.abs(near-.021) < .0012))[:, None], t*.45, t); return t*(1+.10*wob(p[:, 0]*160, p[:, 2]*170, 1.)[:, None])
        add(o, 'leather', paint, skin, .95, scale=.45)
        def pad(c, d, up, l, w, h, bone, mat='smooth', tint=PAD, rough=.7):  # a moulded pad lying on the back of the hand or a finger
            d = d/np.linalg.norm(d); up = up-d*(up@d); up /= np.linalg.norm(up); r = np.cross(up, d); b = bl.box(-l/2, -w/2, -h/2, l/2, w/2, h/2); bl.mod(b, 'BEVEL', width=min(l, w, h*2.4)*.32, segments=3, affect='EDGES'); b.data.transform(Matrix((*[(d[i], r[i], up[i], c[i]) for i in range(3)], (0, 0, 0, 1)))); b.data.update(); add(b, mat, tint, bone, rough)
        bl.reset(); bv = BVHTree.FromPolygons(V.tolist(), body); back = -n
        def top(c, off=.0): h = bv.ray_cast(Vector(c+back*.06), Vector(-back), .1); return (np.array(h[0]) if h[0] is not None else c+back*.012)+back*off
        for k in range(1, 5):
            b1 = 3+k*3; d1 = J[b1+1]-J[b1]; d2 = J[b1+2]-J[b1+1]; pad(top(J[b1], .0022), d1, back, .024, .0165, .009, 2); pad(top(J[b1]+d1*.55, .0012), d1, back, .017, .0115, .0052, b1, 'leather', GLOVE*1.5, .9); pad(top(J[b1+1]+d2*.5, .001), d2, back, .012, .0098, .0045, b1+1, 'leather', GLOVE*1.5, .9)
        d = J[4]-J[3]; mid = (J[2]+(J[6]+J[15])/2)/2; [pad(top(mid+f*.012+ac*q_, .0026), f, back+ac*q_*7, .044, .0245, .0062, 2, 'leather', GLOVE*1.35, .9) for q_ in (-.0135, .0135)]; pad(top(mid+f*.02, .006), ac, back, .034, .011, .0035, 2, 'smooth', PAD*1.4, .8)
        # Wrist strap and sleeve: rings around the bones
        def ring(c, axis, off, k, ref): e = ref-axis*(ref@axis); e /= np.linalg.norm(e); g = np.cross(axis, e); a = np.arange(k)*2*math.pi/k; D = np.cos(a)[:, None]*e+np.sin(a)[:, None]*g; r = []; [r.append((lambda h: np.linalg.norm(np.array(h[0])-c) if h[0] is not None and np.linalg.norm(np.array(h[0])-c) < .1 else .045)(bv.ray_cast(Vector(c+x*.001), Vector(x), .12))) for x in D]; r = np.array(r); r = (r+np.roll(r, 1)+np.roll(r, -1))/3; return c+D*(r+off)[:, None], D, r
        def tube_(rows, cap=False): k = len(rows[0]); return bl.obj('t', np.concatenate(rows), [[i*k+j, i*k+(j+1) % k, (i+1)*k+(j+1) % k, (i+1)*k+j] for i in range(len(rows)-1) for j in range(k)])
        fore = J[1]-J[2]; lf = np.linalg.norm(fore); fd = fore/lf; up_ = J[0]-J[1]; lu = np.linalg.norm(up_); ud = up_/lu
        bl.reset(); rows = [ring(J[2]+fd*(.004+.034*t), fd, o_, 28, back)[0] for t, o_ in ((0, .001), (0, .004), (.06, .0052), (.94, .0052), (1, .004), (1, .001))]; o = tube_(rows); o.data.flip_normals() if side == 'Left' else None; add(o, 'cord', PAD*1.2, skin, 1., scale=.5, angle=40); c = ring(J[2]+fd*.021, fd, .0062, 28, back)[0]; pad(c[2], fd, c[2]-(J[2]+fd*.021), .029, .026, .0036, 1, 'smooth', PAD*1.7, .75)
        N = 74; K = 36; rows = []; fold = []; ang = np.arange(K)*2*math.pi/K; sd = 1.3 if side == 'Left' else 4.2; ax = None
        for i in range(N):
            t = i/(N-1)*(lf+lu*.86-.026); s = .026+t
            if s < lf: c = J[2]+fd*s; axis = fd
            else: c = J[1]+ud*(s-lf); axis = ud
            k_ = np.clip((s-lf)/.05+.5, 0, 1); axis = fd*(1-k_)+ud*k_; axis /= np.linalg.norm(axis); _, D, r = ring(c, axis, 0, K, back); el = np.exp(-((s-lf)/.055)**2); cuff = np.exp(-(t/.012)**2)
            w = np.sin(s*150+1.4*np.sin(ang+sd)+1.2*np.sin(ang*2+sd*2+s*30)+sd)*(.5+.5*np.sin(ang*1+s*23+sd*3)); w2 = np.sin(s*67+2*np.sin(ang*1+sd*1.7+s*11)+sd*2.2); h = (.0022+.0018*el)*w+.0024*w2+.0009*np.sin(s*310+3*np.sin(ang*2)); off = .0075+.007*min(1, t/.09)+.004*el; off = off*(1-cuff)+.0078*cuff; rows.append(c+D*(np.maximum(r, r.mean()*.86)+off+h*(1-cuff*.8))[:, None]); fold.append(h)
        first = rows[0]; c = first.mean(0); rows = [c+(first-c)*.84-fd*-.001, c+(first-c)*.985-fd*.0012]+rows; fold = [fold[0]*0-.004, fold[0]*0]+fold; o = tube_(rows); o.data.flip_normals() if side == 'Left' else None; F = np.concatenate(fold); kf = KDTree(len(F)); [kf.insert(p, i) for i, p in enumerate(np.concatenate(rows))]; kf.balance()
        def cloth(p, no): h = np.array([F[kf.find(a)[1]] for a in p]); s = along(p); return GREEN*(np.clip(1+h*75, .55, 1.3)*(1+.07*wob(p[:, 0]*60, p[:, 1]*70, sd)))[:, None]
        def sleeve(p): w = np.zeros((len(p), 18)); s = (p-J[1])@(fd/2+ud/2); a = np.clip(.5+(p-J[1])@((ud+fd)/np.linalg.norm(ud+fd))/.075, 0, 1); a = a*a*(3-2*a); w[:, 0] = a; w[:, 1] = 1-a; return w
        add(o, 'linen', cloth, sleeve, 1., scale=.8, angle=180)
        ix = []; k = 0
        for P in parts: ix.append(P[0]+k); k += len(P[1])
        ix = np.concatenate(ix); p, no, u, l, t, x, w = [np.concatenate([P[i] for P in parts]) for i in range(1, 8)]; vol = np.einsum('ij,ij->i', p[ix[0::3]]-p.mean(0), np.cross(p[ix[1::3]]-p[ix[0::3]], p[ix[2::3]]-p[ix[0::3]])); ao = bake(p*4, ix, no, False)**.7; tp = np.argsort(-w, 1)[:, :4]; tw = np.take_along_axis(w, tp, 1); tw /= np.maximum(tw.sum(1, keepdims=True), 1e-9); print(side, len(p), 'verts', len(ix)//3, 'tris', 'palm', n.round(2), 'fingers', f.round(2), 'fore', round(lf, 3), 'upper', round(lu, 3), 'ao', ao.mean().round(2), flush=True)
        res.update({side[0]+k_: v for k_, v in dict(p=p.astype(np.float32), n=no.astype(np.float32), u=u.astype(np.float32), i=ix, l=l, t=t.clip(0, 1).astype(np.float32), x=x, ao=ao, b=tp.astype(np.uint8), w=np.round(tw*255).astype(np.uint8), J=J, tips=tips, palm=n, fdir=f, across=ac).items()})
    os.makedirs(W+'/arms', exist_ok=True); np.savez(W+'/arms/arms.npz', **res)
if __name__ == '__main__': main(*sys.argv[1:4])
