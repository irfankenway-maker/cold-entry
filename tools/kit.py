"""What your own team wears over their clothes: helmet, goggles, headset, plate carrier, belt, holster and pads.
Everything is shaped around the person it is for. Units are decimetres, y up, facing +z."""
import math, numpy as np
import bl
from mathutils.bvhtree import BVHTree
# Where each material sits in the person's 2048 picture: x, y, width, height.
AREA = {'cover': (1024, 1024, 512, 512), 'web': (1024, 1792, 512, 256), 'hard': (1536, 1792, 256, 256), 'lens': (1796, 1796, 56, 56), 'red': (1860, 1796, 40, 56), 'ring': (1904, 1796, 40, 56), 'metal': (1948, 1796, 40, 56), 'patch': (1992, 1796, 52, 56), 'pad': (1792, 1860, 256, 188), 'glove': (1792, 1536, 256, 256)}
def noise(p, seed=1):
    """Smooth random values from -1 to 1 for any place."""
    r = np.random.default_rng(seed); G = r.uniform(-1, 1, (32, 32, 32)); i = np.floor(p).astype(int); f = p-i; f = f*f*(3-2*f); o = 0
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1): o = o+G[(i[..., 0]+a) % 32, (i[..., 1]+b) % 32, (i[..., 2]+c) % 32]*np.where(a, f[..., 0], 1-f[..., 0])*np.where(b, f[..., 1], 1-f[..., 1])*np.where(c, f[..., 2], 1-f[..., 2])
    return o
def folds(p, y0):
    """How far cloth stands out: creases across the limbs, deepest at elbows, knees and waist."""
    q = p*np.array([1.1, 3.1, 1.1])+noise(p*.9, 5)[..., None]*1.1; a = 1-np.abs(noise(q, 60))*2.2; b = 1-np.abs(noise(q*np.array([1.9, 1.5, 1.9])+4, 61))*2; k = .45+.55*np.clip(noise(p*.55+3, 62)*1.6+.4, 0, 1); return (np.clip(a, 0, 1)**1.6*.7+np.clip(b, 0, 1)**2*.35)*k
def camo(p, base=(.2, .195, .13), plain=False):
    """Broken shapes in greens and browns, worked out in space so they run on over every seam."""
    b = np.array(base)
    if plain: return np.broadcast_to(b*1.2, p.shape)*(1+.12*noise(p*.8, 41)[..., None]+.08*noise(p*2.6, 42)[..., None])
    q = p*np.array([1, 1.75, 1]); n = lambda s, k: noise(q*s, k)+.5*noise(q*s*2.1+7, k+1)+.25*noise(q*s*4.6+3, k+2); out = np.broadcast_to(b*1.3, p.shape).copy(); g = noise(p*.55, 40)[..., None]*.5+.5; out = out*(1-g*.35)+np.array([.13, .15, .075])*1.35*g*.35
    for (s, k, t, c) in ((.62, 3, .3, (.135, .15, .078)), (.75, 11, .42, (.21, .155, .095)), (.9, 19, .5, (.075, .07, .05)), (1.5, 27, .72, (.36, .33, .24))): m = np.clip((n(s, k)-t)*9, 0, 1)[..., None]; out = out*(1-m)+np.array(c)*m
    return out
def paint(col, al, nor, q, tile):
    """Fills the material areas."""
    r = np.random.default_rng(q['seed']); y, x = np.mgrid[0:512, 0:512]; k = q['kit']; weave = tile('denim_fabric', 160)[:512, :512]**.5; c = camo(np.stack([x/512*4.2, y/512*4.2, x*0+q['seed']], -1), k['camo'], k.get('plain')); X, Y, w, h = AREA['cover']; col[Y:Y+h, X:X+w] = c*weave; al[Y:Y+h, X:X+w] = .9
    X, Y, w, h = AREA['web']; y, x = np.mgrid[0:h, 0:w]; web = tile('denim_fabric', 128)[:h, :w]*(1-.34*((y % 26) < 3)-.24*((y % 26) < 13)*((x % 34) < 2))[..., None]; col[Y:Y+h, X:X+w] = np.array(k['web'])*web; al[Y:Y+h, X:X+w] = .9
    X, Y, w, h = AREA['hard']; g = r.normal(0, 1, (h, w)); g = (g+np.roll(g, 1, 0)+np.roll(g, 1, 1))/3; s = (r.random((h, w)) > .9965)*.09; col[Y:Y+h, X:X+w] = (.028+.004*g+s)[..., None]*np.array([1, 1, 1.03]); al[Y:Y+h, X:X+w] = .55+.05*g
    X, Y, w, h = AREA['lens']; col[Y-4:Y+h+4, X-4:X+w+4] = (.012, .03, .024); al[Y-4:Y+h+4, X-4:X+w+4] = .08; X, Y, w, h = AREA['red']; col[Y:Y+h, X:X+w] = (.3, .03, .02); al[Y:Y+h, X:X+w] = .5
    for n, c, a in (('ring', (.05, .42, .2), .3), ('metal', (.2, .2, .21), .32)): X, Y, w, h = AREA[n]; col[Y:Y+h, X:X+w] = c; al[Y:Y+h, X:X+w] = a
    X, Y, w, h = AREA['patch']; y, x = np.mgrid[0:h, 0:w]; e = (x-w/2)/(w*.42); f = (y-h/2)/(h*.42); col[Y:Y+h, X:X+w] = np.where(((np.abs(np.abs(e)-(.55-.75*f)*.5-.12) < .1) & (np.abs(f) < .8))[..., None], np.array([.42, .4, .33]), np.array([.05, .052, .05])); al[Y:Y+h, X:X+w] = .85  # a chevron, nobody's real badge
    X, Y, w, h = AREA['pad']; col[Y:Y+h, X:X+w] = np.array(k['pad'])*tile('polar_fleece', 128)[:h, :w]; al[Y:Y+h, X:X+w] = .85
    X, Y, w, h = AREA['glove']; col[Y:Y+h, X:X+w] = np.array(k['glove'])*tile('polar_fleece', 96)[:h, :w]; al[Y:Y+h, X:X+w] = .82
def kit(J, B, body, ix, head, q, joint):
    """J joints, B bone names, body and ix the clothes to wrap around, head the skin of the head. Gives pieces [p, n, u, ix, bone or None]."""
    A = []; bv = BVHTree.FromPolygons(body.tolist(), ix.reshape(-1, 3).tolist()); j = lambda n: J[B.index(n)]
    def put(o, mat, bone, ang=40, scale=.085):
        p, n, _, _ = bl.arrays(o, ang); T = p.reshape(-1, 3, 3); f = np.abs(np.cross(T[:, 1]-T[:, 0], T[:, 2]-T[:, 0])); a = np.repeat(f.argmax(1), 3); u = np.where((a == 0)[:, None], p[:, [2, 1]], np.where((a == 1)[:, None], p[:, [0, 2]], p[:, [0, 1]])); X, Y, w, h = AREA[mat]; s = 2048*scale; u = u-u.min(0); u[:, 1] = u[:, 1].max()-u[:, 1]; m = 4; k = min(s, (w-2*m)/max(u[:, 0].max(), 1e-6), (h-2*m)/max(u[:, 1].max(), 1e-6)); u = (u*k+[X+m, Y+m])/2048; A.append((p, n, u.astype(np.float32), bone))
    def new(): bl.reset()
    def box(c, s, mat, bone, b=.05, seg=1, rot=(0, 0, 0), scale=.085): new(); o = bl.box(-s[0]/2, -s[1]/2, -s[2]/2, s[0]/2, s[1]/2, s[2]/2); bl.mod(o, 'BEVEL', width=min(b, min(s)*.42), segments=seg); bl.move(o, rx=rot[0], ry=rot[1], rz=rot[2]); bl.move(o, *c); put(o, mat, bone, scale=scale)
    def tube(path, r, mat, bone, n=7): new(); put(bl.tube([tuple(p) for p in path], r, n), mat, bone, 60)
    def lathe(c, d, prof, mat, bone, n=12):
        """prof: (radius, distance along d)."""
        from mathutils import Vector, Matrix
        new(); o = bl.lathe(prof, n); M = Vector((0, 0, 1)).rotation_difference(Vector(d)).to_matrix().to_4x4(); o.data.transform(M); o.data.transform(Matrix.Translation(Vector(c))); put(o, mat, bone, 38)
    def shell(G, mat, bone, th, ang=50, closed=False):
        new(); h, w = G.shape[:2]; V = G.reshape(-1, 3); F = [[i*w+k, i*w+(k+1) % w, (i+1)*w+(k+1) % w, (i+1)*w+k] for i in range(h-1) for k in range(w if closed else w-1)]; o = bl.obj('s', V, F); bl.mod(o, 'SOLIDIFY', thickness=th, offset=1, use_rim=True); put(o, mat, bone, ang)
    # ---- head: measured from the skull
    top = head[:, 1].max(); eye = joint['eye']; ear = joint['ear']; hd = head[(head[:, 1] > eye[1]+.05)]; rx = np.abs(hd[np.abs(hd[:, 1]-eye[1]-.45) < .2][:, 0]).max(); zf, zb = hd[:, 2].max(), hd[:, 2].min(); zc = (zf+zb)/2; RX, RZ = rx+.2, (zf-zb)/2+.2; cy = eye[1]+.35; RY = top-cy+.2; E = 2.25
    ring = lambda y: max(0, 1-(max(0, y-cy)/RY)**E)**(1/E); N = 28; yf, ys, yb = eye[1]+.52, ear[1]+.42, ear[1]-.22
    def brim(a): c = math.cos(a); s = c*c; return ys+(yf-ys)*s**.8 if c > 0 else ys+(yb-ys)*min(1, (s*1.25))**1.15
    def hel(a, t, o=0): b = brim(a); y = b+(top+.2-b)*math.sin(t*math.pi/2)**.9; k = ring(y); return np.array([math.sin(a)*(RX*k+o*(k > .05)), y+o*(k <= .05), zc+math.cos(a)*(RZ*k+o*(k > .05))])
    G = np.array([[hel(-math.pi+2*math.pi*i/N, t) for i in range(N)] for t in (0, .06, .17, .32, .5, .68, .84, .95, 1)]); shell(G, 'cover', 'Head', .07, closed=True)
    G = np.array([[hel(-math.pi+2*math.pi*i/N, t, .078) for i in range(N)] for t in (0, .035)]); shell(G, 'hard', 'Head', .02, closed=True)
    for s in (-1, 1):
        G = np.array([[hel(s*(math.pi/2)+(-.62+1.24*i/8)*s, .1+.11*r, .1) for i in range(9)] for r in (0, 1)]); shell(G, 'hard', 'Head', .06, 30)
        ex = RX+.02; box((s*(ex+.03), ear[1]-.02, ear[2]+.05), (.32, .82, .62), 'pad', 'Head', .13, 3); box((s*(ex+.2), ear[1]+.0, ear[2]+.05), (.1, .56, .4), 'hard', 'Head', .05); tube([(s*(ex-.02), ear[1]+.36, ear[2]+.02), (s*(ex+.05), ear[1]+.62, ear[2]), (s*(ex+.05), ear[1]+.8, ear[2])], .045, 'hard', 'Head', 6)
        ch = joint['chin']; tube([(s*(RX-.1), ear[1]+.35, ear[2]+.42), (s*(rx-.02), ch[1]+.55, (ear[2]+ch[2])/2+.1), (s*rx*.62, ch[1]+.03, ch[2]-.32), (0, ch[1]-.12, ch[2]-.22)], .04, 'web', 'Head', 5)
    mo = joint['mouth']; tube([(RX+.14, ear[1]-.28, ear[2]+.25), (RX+.02, mo[1]-.1, (ear[2]+mo[2])/2+.15), (rx*.45, mo[1]-.12, mo[2]+.16)], .03, 'hard', 'Head', 5); box((rx*.4, mo[1]-.12, mo[2]+.18), (.2, .11, .11), 'hard', 'Head', .04)
    f = hel(0, .22, .1); box((0, f[1], f[2]-.01), (.46, .42, .12), 'hard', 'Head', .03, rot=(-.22, 0, 0)); box((0, f[1]-.05, f[2]+.12), (.2, .3, .24), 'hard', 'Head', .04)
    # Four tubes in front of the eyes, the outer two turned out.
    ez = eye[2]+.42; ey = eye[1]+.02; box((0, (f[1]+ey)/2+.12, max(f[2]+.2, ez+.2)), (.15, abs(f[1]-ey)*.85, .16), 'hard', 'Head', .04); box((0, ey+.25, ez+.22), (1.02, .15, .3), 'hard', 'Head', .05)
    for s in (-1, 1):
        for x, a, dz in ((.27, .0, .12), (.66, .42, -.02)):
            d = np.array([s*math.sin(a), 0, math.cos(a)]); c = np.array([s*x, ey, ez+dz]); lathe(c, d, [(.13, -.08), (.17, .0), (.17, .36), (.195, .4), (.195, .72), (.165, .73), (.16, .69)], 'hard', 'Head'); lathe(c+d*.702, d, [(.0, 0), (.146, 0), (.11, .018), (0, .03)], 'lens', 'Head', 12); lathe(c+d*.7, d, [(.142, -.01), (.142, .02), (.166, .034), (.168, -.01)], 'ring', 'Head', 14)
    b = hel(math.pi, .3, .12); box((0, b[1], b[2]-.06), (.72, .42, .22), 'web', 'Head', .06); t = hel(math.pi, .74, .1); box((0, t[1]+.02, t[2]), (.3, .13, .42), 'hard', 'Head', .05, rot=(.5, 0, 0)); box((0, t[1]+.1, t[2]-.03), (.17, .05, .2), 'lens', 'Head', .02, rot=(.5, 0, 0))
    # ---- body: rays from outside find the clothes
    def hit(o, d, r=6): h = bv.ray_cast(o.tolist() if hasattr(o, 'tolist') else o, d.tolist() if hasattr(d, 'tolist') else d, r); return np.array(h[0]) if h[0] is not None else None
    sp, sh, hip = j('Spine2'), j('LeftArm'), j('Hips'); lo, hi = j('Spine1')[1]-.45, sh[1]-.28
    def round_(a0, a1, w, y0, y1, h, o, c, wide=2.05, smooth=3):
        a = np.linspace(a0, a1, w); Y = np.linspace(y0, y1, h); R = np.zeros((h, w))
        for i, y in enumerate(Y):
            for k, t in enumerate(a): d = np.array([math.sin(t), 0, math.cos(t)]); far = np.array([0, y, c])+d*(wide if abs(d[0]) > .62 else 3); p = hit(far, -d); R[i, k] = np.dot(p-[0, y, c], d) if p is not None else np.nan
        R = np.where(np.isnan(R), np.nanmedian(R), R)+o
        for _ in range(smooth): Q = np.pad(R, 1, 'edge'); R = np.maximum(R, (Q[1:-1, 2:]+Q[1:-1, :-2]+Q[2:, 1:-1]+Q[:-2, 1:-1])/4)
        return np.stack([np.sin(a)[None]*R, np.repeat(Y[:, None], w, 1), c+np.cos(a)[None]*R], -1)
    G = round_(-math.pi, math.pi, 29, lo+.25, lo+1.45, 5, .1, sp[2]); shell(G, 'web', None, .1); side = G
    fr = round_(-.78, .78, 11, lo-.05, hi, 9, .24, sp[2], smooth=6); k = np.linspace(0, 1, 9); taper = np.where(k > .72, 1-(k-.72)*1.3, 1)[:, None]; fr[..., 0] *= taper; shell(fr, 'web', None, .16); ba = round_(math.pi-.8, math.pi+.8, 11, lo-.05, hi+.22, 9, .22, sp[2], smooth=6); ba[..., 0] *= taper; shell(ba, 'web', None, .16)
    for s in (-1, 1):
        x = s*sh[0]*.55; P0 = fr[-1, 5+s*4]+[0, -.1, 0]; P1 = ba[-1, 5-s*4]+[0, -.1, 0]; L = []
        for t in np.linspace(0, 1, 8): z = P0[2]+(P1[2]-P0[2])*t; p = hit(np.array([x, sh[1]+2.5, z]), np.array([0., -1, 0]), 4); y = p[1]+.07 if p is not None else P0[1]; y = max(y, P0[1]+(P1[1]-P0[1])*t) if 0 < t < 1 else (P0, P1)[int(t)][1]; L.append([[x-.25, y, z], [x+.25, y, z]])
        g = np.array(L); shell(g, 'web', None, .11, 60)
    F = lambda i, k, o: fr[i, k]+np.array([0, 0, o])
    for i, k in ((-1, 2), (0, 5), (1, 8)):
        a = i*.36; m = (fr[2, k]+fr[3, k])/2; c = m+np.array([math.sin(a)*.3, .02, math.cos(a)*.3]); box(c, (.62, 1.02, .32), 'web', None, .07, rot=(0, a, 0)); box(c+[0, .6, 0], (.5, .42, .2), 'hard', None, .05, rot=(.04, a, 0)); box(c+np.array([math.sin(a)*.17, .33, math.cos(a)*.17]), (.3, .5, .03), 'web', None, .01, 1, rot=(0, a, 0))
    c = fr[6, 5]; box(c+[0, 0, .17], (1.0, .62, .16), 'web', None, .05); box(c+[-.22, .1, .27], (.42, .2, .03), 'pad', None, .01, 1)
    s1 = side[3, 21]; r = np.array([s1[0], 0, s1[2]-sp[2]]); r /= np.linalg.norm(r); a = math.atan2(r[0], r[2]); c = s1+r*.26+np.array([0, .12, 0]); box(c, (.5, 1.15, .36), 'web', None, .07, rot=(0, a, 0)); box(c+[0, .68, 0], (.42, .3, .28), 'hard', None, .04, rot=(0, a, 0)); tube([c+[0, .8, 0], c+[.02, 1.6, -.12], np.array([sh[0]*.62, sh[1]+.35, sh[2]-.75]), np.array([sh[0]*.64, sh[1]+1.5, sh[2]-.9])], [.05, .045, .04, .025], 'hard', None, 6)
    s2 = side[2, 7]; r = np.array([s2[0], 0, s2[2]-sp[2]]); r /= np.linalg.norm(r); a = math.atan2(r[0], r[2]); box(s2+r*.2, (.75, .7, .32), 'web', None, .09, rot=(0, a, 0)); box(s2+r*.38+[0, .12, 0], (.4, .24, .03), 'red', None, .01, 1, rot=(0, a, 0))
    c = (ba[3, 5]+ba[4, 5])/2; box(c+[0, .05, -.22], (1.35, 1.5, .3), 'web', None, .12, 3); box(c+[0, -.25, -.42], (1.0, .6, .16), 'web', None, .07); [box(c+[0, .15+.2*i, -.385], (1.1, .06, .03), 'pad', None, .01, 1) for i in range(3)]
    # ---- belt, holster, pouches
    y = hip[1]+.42; G = round_(-math.pi, math.pi, 27, y-.2, y+.24, 3, .07, hip[2], 2.3, 2); shell(G, 'web', 'Hips', .09)
    for a, s, z in ((.95, (.42, .62, .3), 'web'), (-.75, (.36, .5, .28), 'web'), (-1.15, (.36, .5, .28), 'web'), (2.35, (.8, .85, .34), 'web')):
        d = np.array([math.sin(a), 0, math.cos(a)]); p = hit(np.array([0, y-.1, hip[2]])+d*2.4, -d); p = p if p is not None else np.array([0, y, hip[2]])+d*1.4; box(p+d*(s[2]/2+.1)+[0, -.12, 0], s, z, 'Hips', .07, rot=(0, a, 0))
    ul = j('RightUpLeg'); kn = j('RightLeg'); m = ul+(kn-ul)*.3; p = hit(m+np.array([-3., 0, 0]), np.array([1., 0, 0])); p = p if p is not None else m-[.8, 0, 0]; tilt = math.atan2(kn[0]-ul[0], ul[1]-kn[1]); box(p+[-.2, -.05, .06], (.3, 1.25, .46), 'hard', 'RightUpLeg', .07, rot=(0, 0, tilt)); box(p+[-.22, .72, -.06], (.24, .5, .36), 'hard', 'RightUpLeg', .06, rot=(-.32, 0, tilt)); box(p+[-.03, .1, .06], (.09, 1.0, .85), 'pad', 'RightUpLeg', .03, rot=(0, 0, tilt))
    for s in ('Left', 'Right'):
        k = j(s+'Leg'); up = j(s+'UpLeg'); p = hit(k+np.array([0, 0, 3.]), np.array([0., 0, -1])); p = p if p is not None else k+[0, 0, .6]; w = .5; box(p+[0, -.02, -.02], (.98, 1.2, .3), 'pad', s+'Leg', .14, 3); box(p+[0, .02, .13], (.72, .86, .16), 'hard', s+'Leg', .08, 3)
        for dy in (-.36, .4): c = k+np.array([0, dy, 0]); rr = [hit(c+np.array([math.sin(a), 0, math.cos(a)])*2, -np.array([math.sin(a), 0, math.cos(a)])) for a in np.linspace(.75, 2*math.pi-.75, 9)]; rr = [x+(x-c)/np.linalg.norm(x-c)*.03 for x in rr if x is not None and np.linalg.norm(x-c) < 1.1]; len(rr) > 3 and tube(rr, .055, 'web', s+'Leg', 5)
    w = j('LeftHand'); e = j('LeftForeArm'); d = (w-e)/np.linalg.norm(w-e); c = w-d*.35; p = hit(c+np.array([0., 2, 0]), np.array([0., -1, 0])); c2 = p if p is not None else c+[0, .3, 0]; box(c2+[0, .05, 0], (.44, .13, .42), 'hard', 'LeftForeArm', .05, rot=(0, 0, math.atan2(d[1], d[0])))
    # ---- what makes them look like people who carry a lot: scarf, sling, shoulder plates, a big radio with its aerials, straps and cans on the thigh
    def band(c, d, r0, y0, y1, mat, bone, o=.05, th=.07, n=16, a0=0, a1=2*math.pi, lim=1.3):
        """A strap around a limb: c a point on its axis, d the axis, y0 and y1 along it."""
        d = d/np.linalg.norm(d); e = np.cross(d, [0, 0, 1.]); e /= np.linalg.norm(e); g = np.cross(e, d); full = a1-a0 > 6; A_ = np.linspace(a0, a1, n, endpoint=not full); R = np.zeros((len(y0) if hasattr(y0, '__len__') else 2, n)); Y = y0 if hasattr(y0, '__len__') else (y0, y1); D = [e*math.sin(a)+g*math.cos(a) for a in A_]
        for i, y in enumerate(Y):
            for k, q_ in enumerate(D): p = hit(c+d*y+q_*lim, -q_, lim); r = np.dot(p-c-d*y, q_) if p is not None else np.nan; R[i, k] = r if r > r0*.5 else np.nan
        R = np.where(np.isnan(R), np.nanmedian(R) if np.isfinite(R).any() else r0, R)
        for _ in range(2): Q = np.roll(R, 1, 1), np.roll(R, -1, 1); R = np.maximum(R, (Q[0]+Q[1])/2) if full else R
        G = np.array([[c+d*y+D[k]*(R[i, k]+o) for k in range(n)] for i, y in enumerate(Y)]); shell(G[::-1] if full else G, mat, bone, th, 50, closed=full); return G
    kk = q['kit']; nk, hd_ = j('Neck'), j('Head')
    if kk.get('scarf'):
        n = 30; Y = np.linspace(-.42, 1.0, 13); G = np.zeros((13, n, 3)); ch = joint['chin']; C = np.array([0, 0, nk[2]+.1])
        for i, y in enumerate(Y):
            for k in range(n): a = 2*math.pi*k/n; t = i/12; s_, c_ = math.sin(a), math.cos(a); yy = nk[1]+y*.86-.28*max(c_, 0)*(1-t)**2+.16*c_*t; d_ = np.array([s_, 0, c_]); hh_ = hit(np.array([0, yy, C[2]])+d_*2.2, -d_, 2.2); base = min(1.12, max(.74+.16*(1-t)**2, (np.dot(hh_-C, d_)+.1) if hh_ is not None and t < .75 else 0)); w_ = noise(np.array([s_*1.3+3, y*1.1, c_*1.3]), 12); f = .1*abs(math.sin((y*3.1+.35*c_+.22*math.sin(a*2)+w_*.5)*3.1)); G[i, k] = C+[s_*(base+f), yy, c_*(base+f)+.1*t]
        shell(G, 'pad', None, .06, 60, closed=True)
    if kk.get('pads', True):
        for s, sg in (('Left', 1), ('Right', -1)):
            a_, b_ = j(s+'Arm'), j(s+'ForeArm'); d = (b_-a_)/np.linalg.norm(b_-a_); e = np.cross(d, [0, 0, 1.]); e /= np.linalg.norm(e); mid = math.pi/2 if np.dot(e, [sg, 1, 0]) > 0 else -math.pi/2; G = band(a_, d, .55, (.28, .5, .8, 1.1, 1.32), 0, 'web', s+'Arm', .02, .09, 9, mid-.95, mid+.95); c = G[2, 4]; o = c-a_-d*np.dot(c-a_, d); o /= np.linalg.norm(o); band(a_, d, .5, 1.02, 1.2, 'pad', s+'Arm', .03, .05)
            box(c+o*.17, (.05, .5, .46), 'patch', s+'Arm', .01, 1, rot=(0, 0, math.atan2(o[1], o[0])))
    if kk.get('sling', True):  # over the left shoulder, across the chest, to the right hip
        P0 = np.array([sh[0]*.62, sh[1]+.25, sh[2]+.1]); P1 = np.array([-1.25, lo-.1, sp[2]+.3]); L = []
        for t in np.linspace(0, 1, 13): c = P0+(P1-P0)*t; w_ = np.array([.62, .78, 0])*.17; row = []; [row.append((lambda p: [v[0], v[1], (p[2] if p is not None else sp[2]+.9)])(hit(np.array([v[0], v[1], sp[2]+4]), np.array([0, 0, -1.]), 5))) for v in (c-w_, c+w_)]; L.append(row)
        g = np.array(L); z = g[..., 2].max(1); z = np.maximum(z, np.maximum(np.pad(z, 1, 'edge')[:-2], np.pad(z, 1, 'edge')[2:])*.97)+.3; g[..., 2] = z[:, None]; g[0, :, 2] -= .12; shell(g[:, ::-1], 'pad', None, .05, 60); c = g[4].mean(0); box(c+[0, 0, .06], (.4, .26, .08), 'metal', None, .02, 1, rot=(0, 0, -.9))
    c = fr[5, 8]+[.06, .3, .22]; box(c, (.58, 1.28, .42), 'hard', 'Spine2', .07, 2, rot=(0, .3, 0)); box(c+[.04, -.2, .2], (.62, .7, .1), 'web', 'Spine2', .03, 1, rot=(0, .3, 0)); box(c+[.05, .2, .22], (.34, .2, .03), 'lens', 'Spine2', .01, 1, rot=(0, .3, 0))
    for x, l, t in ((-.14, 2.3, .06), (.16, 1.55, .14)): lathe(c+[x, .62, 0], np.array([0., 1, 0]), [(.075, 0), (.075, .22), (.05, .26), (.05, .4)], 'metal', 'Spine2', 8); tube([c+[x, .9, 0], c+[x+t*.3, .9+l*.5, -.02], c+[x+t, .9+l, -.12]], .024, 'hard', 'Spine2', 5)
    m = fr[5, 4]+[-.1, .1, .27]; lathe(m, np.array([0., 0, 1]), [(.0, 0), (.26, 0), (.26, .1), (.2, .15), (0, .15)], 'hard', 'Spine2', 14); lathe(m+[0, 0, .14], np.array([0., 0, 1]), [(.0, 0), (.13, 0), (.12, .05), (0, .06)], 'metal', 'Spine2', 12); tube([m+[.1, .2, .03], (m+c)/2+[0, .45, .06], c+[-.2, .5, .1]], .035, 'hard', 'Spine2', 6)
    for s, sg in (('Left', 1), ('Right', -1)):  # wide straps around both thighs
        u_, k_ = j(s+'UpLeg'), j(s+'Leg'); d = (k_-u_)/np.linalg.norm(k_-u_); l_ = np.linalg.norm(k_-u_)
        for t in (.34, .5): G = band(u_, d, .75, l_*t-.12, l_*t+.12, 'pad', s+'UpLeg', .03, .06, 18, lim=1.15); p = max((G[0, i]+G[1, i] for i in range(18)), key=lambda v: v[2]+v[0]*sg*.6)/2; box(p+[sg*.04, 0, .06], (.34, .28, .1), 'hard', s+'UpLeg', .03, 1, rot=(0, sg*.5, 0))
        if s == 'Left' and kk.get('cans', True):
            c0 = u_+d*l_*.42; p = hit(c0+[3., 0, 0], np.array([-1., 0, 0])); p = p if p is not None else c0+[.85, 0, 0]; tl = math.atan2(d[0], -d[1]); box(p+[.05, .0, .05], (.1, 1.2, 1.0), 'web', s+'UpLeg', .03, rot=(0, 0, tl))
            for z in (-.24, .32): b0 = p+np.array([.32, -.45, z+.03]); lathe(b0, -d, [(0, 0), (.27, 0), (.285, .03), (.285, .88), (.25, .93), (.1, .95), (.1, 1.08), (0, 1.08)], 'hard', s+'UpLeg', 14); band_ = b0-d*.5; lathe(band_, -d, [(.292, 0), (.3, .01), (.3, .1), (.292, .11)], 'metal', s+'UpLeg', 14)
            box(p+[.36, -.12, .05], (.06, .5, 1.25), 'web', s+'UpLeg', .02, 1, rot=(0, 0, tl))
    return A
