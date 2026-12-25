"""What your own team wears over their clothes: helmet, goggles, headset, plate carrier, belt, holster and pads.
Everything is shaped around the person it is for. Units are decimetres, y up, facing +z.
Every piece carries the name of its group (`on()`), so the game can put together the ones the player picked: src/gear.js says which groups make up a choice.
The cloth is painted grey (`GREY` is its middle), camouflage and colours come from the shader (KIT in src/gfx/shader.js)."""
GREY = .6
import math, numpy as np
import bl
from mathutils.bvhtree import BVHTree
# Where each material sits in the person's 2048 picture: x, y, width, height.
AREA = {'cover': (1024, 1024, 512, 256), 'web': (1024, 1792, 512, 256), 'hard': (1536, 1792, 256, 256), 'lens': (1796, 1796, 56, 56), 'red': (1860, 1796, 40, 56), 'ring': (1904, 1796, 40, 56), 'metal': (1948, 1796, 40, 56), 'patch': (1992, 1796, 52, 56), 'pad': (1792, 1860, 256, 188), 'glove': (1792, 1536, 256, 256)}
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
def paint(col, al, nor, q, tile):
    """Fills the material areas."""
    r = np.random.default_rng(q['seed']); y, x = np.mgrid[0:512, 0:512]; weave = tile('denim_fabric', 160)[:512, :512]**.5; X, Y, w, h = AREA['cover']; col[Y:Y+h, X:X+w] = GREY*weave[:h]; al[Y:Y+h, X:X+w] = .9
    X, Y, w, h = AREA['web']; y, x = np.mgrid[0:h, 0:w]; web = tile('denim_fabric', 128)[:h, :w]*(1-.34*((y % 26) < 3)-.24*((y % 26) < 13)*((x % 34) < 2))[..., None]; col[Y:Y+h, X:X+w] = GREY*web; al[Y:Y+h, X:X+w] = .9
    X, Y, w, h = AREA['hard']; g = r.normal(0, 1, (h, w)); g = (g+np.roll(g, 1, 0)+np.roll(g, 1, 1))/3; s = (r.random((h, w)) > .9965)*.09; col[Y:Y+h, X:X+w] = (GREY*(1+.12*g+s*3))[..., None]; al[Y:Y+h, X:X+w] = .55+.05*g
    X, Y, w, h = AREA['lens']; col[Y-4:Y+h+4, X-4:X+w+4] = (.012, .03, .024); al[Y-4:Y+h+4, X-4:X+w+4] = .08; X, Y, w, h = AREA['red']; col[Y:Y+h, X:X+w] = (.3, .03, .02); al[Y:Y+h, X:X+w] = .5
    for n, c, a in (('ring', (.05, .42, .2), .3), ('metal', (.2, .2, .21), .32)): X, Y, w, h = AREA[n]; col[Y:Y+h, X:X+w] = c; al[Y:Y+h, X:X+w] = a
    X, Y, w, h = AREA['patch']; col[Y-4:Y+h+4, X-4:X+w+4] = GREY; al[Y-4:Y+h+4, X-4:X+w+4] = .85  # the badge itself is one of the player's (src/gfx/camo.js)
    X, Y, w, h = AREA['pad']; col[Y:Y+h, X:X+w] = GREY*tile('polar_fleece', 128)[:h, :w]; al[Y:Y+h, X:X+w] = .85
    X, Y, w, h = AREA['glove']; col[Y:Y+h, X:X+w] = GREY*tile('polar_fleece', 96)[:h, :w]; al[Y:Y+h, X:X+w] = .82
def kit(J, B, body, ix, head, q, joint):
    """J joints, B bone names, body and ix the clothes to wrap around, head the skin of the head. Gives pieces [p, n, u, bone or None, group]."""
    A = []; G_ = ['base']
    def on(name): G_[0] = name
    bv = BVHTree.FromPolygons(body.tolist(), ix.reshape(-1, 3).tolist()); j = lambda n: J[B.index(n)]
    def put(o, mat, bone, ang=40, scale=.085):
        p, n, _, _ = bl.arrays(o, ang); T = p.reshape(-1, 3, 3); f = np.abs(np.cross(T[:, 1]-T[:, 0], T[:, 2]-T[:, 0])); a = np.repeat(f.argmax(1), 3); u = np.where((a == 0)[:, None], p[:, [2, 1]], np.where((a == 1)[:, None], p[:, [0, 2]], p[:, [0, 1]])); X, Y, w, h = AREA[mat]; s = 2048*scale; u = u-u.min(0); u[:, 1] = u[:, 1].max()-u[:, 1]; m = 4 if mat != 'patch' else 0; s = 9e9 if mat == 'patch' else s; k = min(s, (w-2*m)/max(u[:, 0].max(), 1e-6), (h-2*m)/max(u[:, 1].max(), 1e-6)); u = (u*k+[X+m, Y+m])/2048; A.append((p, n, u.astype(np.float32), bone, G_[0]))
    def badge(c, o, bone):
        """A square badge facing o."""
        o = o/np.linalg.norm(o); r = np.cross([0, 1., 0], o); r /= np.linalg.norm(r); up = np.cross(o, r); h = .26; P = np.array([c-r*h-up*h, c+r*h-up*h, c+r*h+up*h, c-r*h+up*h]); X, Y, w, hh = AREA['patch']; U = np.array([[0, 1], [1, 1], [1, 0], [0, 0]])*[w, hh]+[X, Y]; ii = [0, 1, 2, 0, 2, 3]; A.append((P[ii].astype(np.float32), np.repeat(o[None], 6, 0).astype(np.float32), (U[ii]/2048).astype(np.float32), bone, G_[0]))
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
    # Two helmets: a high one that leaves the ears free, and a full one down over them.
    def helmet(name, brim, up=0):
        on(name)
        def hel(a, t, o=0): b = brim(a); y = b+(top+.2+up-b)*math.sin(t*math.pi/2)**.9; k = ring(y); return np.array([math.sin(a)*((RX+up)*k+o*(k > .05)), y+o*(k <= .05), zc+math.cos(a)*((RZ+up)*k+o*(k > .05))])
        shell(np.array([[hel(-math.pi+2*math.pi*i/N, t) for i in range(N)] for t in (0, .06, .17, .32, .5, .68, .84, .95, 1)]), 'cover', 'Head', .07, closed=True); shell(np.array([[hel(-math.pi+2*math.pi*i/N, t, .078) for i in range(N)] for t in (0, .035)]), 'hard', 'Head', .02, closed=True); return hel
    hel = helmet('high', brim)
    for s in (-1, 1): shell(np.array([[hel(s*(math.pi/2)+(-.62+1.24*i/8)*s, .1+.11*r, .1) for i in range(9)] for r in (0, 1)]), 'hard', 'Head', .06, 30)
    for i, (a, t) in enumerate(((0.75, .52), (-.75, .52), (2.3, .5), (-2.3, .5))): p = hel(a, t, .1); d = p-np.array([0, cy, zc]); d /= np.linalg.norm(d); yaw = math.atan2(d[0], d[2]); box(p, (.46, .34, .035), 'pad', 'Head', .012, 1, rot=(-math.asin(d[1]), yaw, 0))  # soft squares where things stick to the cover
    def low(a): c = math.cos(a); return yf+(ear[1]-.12-yf)*min(1, (1-c)*.95)**1.4 if c > 0 else ear[1]-.16-.12*min(1, -c*1.4)
    big = helmet('full', low, .05)
    for a in (.55, -.55, 1.5, -1.5, 2.6, -2.6): p = big(a, .3, .075); d = p-np.array([0, cy, zc]); d /= np.linalg.norm(d); lathe(p-d*.02, d, [(0, 0), (.075, 0), (.06, .03), (0, .035)], 'hard', 'Head', 8)
    shell(np.array([[big(-math.pi+2*math.pi*i/N, t, .085) for i in range(N)] for t in (.24, .35)]), 'web', 'Head', .035, closed=True)  # the band around the cover
    ex = RX+.02; mo = joint['mouth']; ch = joint['chin']
    for s in (-1, 1):
        on('cups'); box((s*(ex+.03), ear[1]-.02, ear[2]+.05), (.32, .82, .62), 'pad', 'Head', .13, 3); box((s*(ex+.2), ear[1]+.0, ear[2]+.05), (.1, .56, .4), 'hard', 'Head', .05); on('high'); tube([(s*(ex-.02), ear[1]+.36, ear[2]+.02), (s*(ex+.05), ear[1]+.62, ear[2]), (s*(ex+.05), ear[1]+.8, ear[2])], .045, 'hard', 'Head', 6)
        for n in ('high', 'full'): on(n); tube([(s*(RX-.1), ear[1]+.35, ear[2]+.42), (s*(rx-.02), ch[1]+.55, (ear[2]+ch[2])/2+.1), (s*rx*.62, ch[1]+.03, ch[2]-.32), (0, ch[1]-.12, ch[2]-.22)], .04, 'web', 'Head', 5)
    on('cups'); tube([(RX+.14, ear[1]-.28, ear[2]+.25), (RX+.02, mo[1]-.1, (ear[2]+mo[2])/2+.15), (rx*.45, mo[1]-.12, mo[2]+.16)], .03, 'hard', 'Head', 5); box((rx*.4, mo[1]-.12, mo[2]+.18), (.2, .11, .11), 'hard', 'Head', .04)
    # Soft hats sit on the head itself. sk(a, y): how far the head reaches at that height, that way.
    HV = BVHTree.FromPolygons(head.tolist(), [[i, i+1, i+2] for i in range(0, len(head)-2, 3)]) if False else None
    def sk(a, y): d = np.array([math.sin(a), math.cos(a)]); m = np.abs(head[:, 1]-y) < .22; q_ = head[m][:, [0, 2]]-[0, zc]; r = np.linalg.norm(q_, axis=1); g = r > .3; q_, r = q_[g], r[g]; c = (q_@d)/np.maximum(r, 1e-6); k = c > .97; return r[k].max() if k.any() else (rx+zf-zc)/2
    def cloth_(name, mat, y0, prof, o, th, nn=28, tilt=0):
        """prof: (height 0 to 1, how much of the widest ring). Wraps a hat around the head from y0 to a little above the crown."""
        on(name); an = [-math.pi+2*math.pi*i/nn for i in range(nn)]; base = np.array([max(sk(a, y0+.1), sk(a, y0+.45)) if abs(math.sin(a)) < .8 else min(max(sk(a, y0+.35), sk(a, y0+.6)), rx+.1) for a in an]); base = np.maximum(base, (np.roll(base, 1)+np.roll(base, -1))/2)+o; Y1 = top+.1; G = np.array([[[math.sin(a)*base[i]*k, y0+(Y1-y0)*h+tilt*math.cos(a)*(1-h), zc+math.cos(a)*base[i]*k] for i, a in enumerate(an)] for h, k in prof]); shell(G, mat, 'Head', th, 50, closed=True); return base, an
    dome = ((0, 1), (.12, 1.01), (.3, 1.0), (.5, .94), (.68, .82), (.82, .64), (.92, .44), (.98, .22), (1.0, .02)); hy = eye[1]+.62
    cloth_('beanie', 'pad', hy-.08, ((0, 1.03), (.03, 1.07), (.2, 1.07), (.23, 1.01), (.36, .99), (.52, .92), (.7, .8), (.84, .62), (.95, .36), (1.0, .03)), .06, .06, tilt=.1)
    for name, turn in (('peak', 1), ('back', -1)):
        base, an = cloth_(name, 'cover', hy+.02, dome, .05, .05, tilt=.04); P = []
        for i in range(13): a = (-.82+1.64*i/12); f = 1-(abs(a)/.82)**2.4; k = np.interp(a if turn > 0 else (a+math.pi if a < 0 else a-math.pi), an, base); y = hy+.05+.04*math.cos(a); c_, s_ = math.cos(a)*turn, math.sin(a)*turn; P.append([[s_*k*.99, y, zc+c_*k*.99], [s_*(k+.38*f), y-.05-.05*(1-f), zc+c_*(k+.42*f)], [s_*(k+.62*f), y-.15-.12*(1-f), zc+c_*(k+.8*f)]])
        shell(np.array(P)[::turn], 'cover', 'Head', .045, 40); lathe((0, top+.09, zc), np.array([0., 1, 0]), [(0, 0), (.07, 0), (.05, .04), (0, .05)], 'cover', 'Head', 8)
    # A jungle hat: a crown with a band around it and a wide, floppy brim.
    base, an = cloth_('boonie', 'cover', hy, ((0, 1.02), (.3, 1.05), (.62, 1.03), (.85, .97), (.95, .86), (1.0, .6), (1.02, .02)), .07, .05); rows = []
    for t in (0, .35, .7, 1): rows.append([[math.sin(a)*(base[i]*1.0+t*.82), hy+.06-t*(.18+.16*math.cos(a*2))-.05*math.sin(a*5+1)*t, zc+math.cos(a)*(base[i]*1.0+t*.82)] for i, a in enumerate(an)])
    shell(np.array(rows)[::-1], 'cover', 'Head', .04, 60, closed=True); shell(np.array([[[math.sin(a)*(base[i]*1.045+.02), hy+h, zc+math.cos(a)*(base[i]*1.045+.02)] for i, a in enumerate(an)] for h in (.12, .3)]), 'web', 'Head', .03, closed=True)
    # The headset's own band, for heads without a helmet, a little above hair and hats.
    on('band'); L = []
    for i in range(13): a = -math.pi/2+math.pi*i/12; L.append([math.sin(a)*(RX+.06), ear[1]+.3+(top+.27-ear[1]-.3)*math.cos(a)**.75, ear[2]+.02])
    shell(np.array([[[x, y, z-.11], [x, y, z+.11]] for x, y, z in L]), 'pad', 'Head', .06, 60)
    # What carries the goggles without a helmet: straps around and over the head with a plate on the brow.
    on('skull'); an = [-math.pi+2*math.pi*i/26 for i in range(26)]; R_ = [max(min(sk(a, hy+.2), 1.3), rx*.98)+.13 for a in an]; shell(np.array([[[math.sin(a)*R_[i], hy+.16+h, zc+math.cos(a)*R_[i]] for i, a in enumerate(an)] for h in (0, .17)]), 'web', 'Head', .035, closed=True)
    L = [[0, hy+.3+(top+.17-hy-.3)*math.cos(a)**.6, zc+math.sin(a)*(zf-zc+.12)] for a in np.linspace(-1.5, 1.5, 11)]; shell(np.array([[[-.1, y, z], [.1, y, z]] for _, y, z in L])[:, ::-1], 'web', 'Head', .035, 60)
    f = hel(0, .22, .1); fs = np.array([0, hy+.34, zc+sk(0, hy+.2)+.2]); box(fs-[0, .06, .02], (.5, .4, .1), 'hard', 'Head', .04, 2, rot=(-.15, 0, 0))
    on('high'); box((0, f[1], f[2]-.01), (.46, .42, .12), 'hard', 'Head', .03, rot=(-.22, 0, 0)); on('full'); fb = big(0, .16, .09); box((0, fb[1], fb[2]-.01), (.46, .42, .12), 'hard', 'Head', .03, rot=(-.2, 0, 0))
    # Night vision in front of the eyes: four tubes with the outer two turned out, two, or one. The arm that holds it folds with it (`goggles()` in people.js).
    ez = eye[2]+.42; ey = eye[1]+.02
    def tube_(c, d, r=1, ring_=True): lathe(c, d, [(.13*r, -.08), (.17*r, .0), (.17*r, .36), (.195*r, .4), (.195*r, .72), (.165*r, .73), (.16*r, .69)], 'hard', 'Head'); lathe(c+d*.702, d, [(.0, 0), (.146*r, 0), (.11*r, .018), (0, .03)], 'lens', 'Head', 12); lathe(c+d*.7, d, [(.142*r, -.01), (.142*r, .02), (.166*r, .034), (.168*r, -.01)], 'ring', 'Head', 14)
    for name in ('quad', 'dual', 'mono'):
        on(name); box((0, (f[1]+ey)/2+.12, max(f[2]+.2, ez+.2)), (.15, abs(f[1]-ey)*.85, .16), 'hard', 'Head', .04); box((0, f[1]-.05, f[2]+.12), (.2, .3, .24), 'hard', 'Head', .04)
        if name == 'quad':
            box((0, ey+.25, ez+.22), (1.02, .15, .3), 'hard', 'Head', .05)
            for s in (-1, 1):
                for x, a, dz in ((.27, .0, .12), (.66, .42, -.02)): tube_(np.array([s*x, ey, ez+dz]), np.array([s*math.sin(a), 0, math.cos(a)]))
        elif name == 'dual':
            box((0, ey+.24, ez+.2), (.74, .16, .34), 'hard', 'Head', .06); box((0, ey+.1, ez+.24), (.2, .26, .2), 'hard', 'Head', .04)
            for s in (-1, 1): tube_(np.array([s*.31, ey, ez+.1]), np.array([0., 0, 1]), 1.12); lathe(np.array([s*.31, ey+.2, ez+.4]), np.array([0., 1, 0]), [(0, 0), (.07, 0), (.07, .08), (0, .09)], 'hard', 'Head', 8)
        else:
            box((-.12, ey+.26, ez+.2), (.52, .13, .24), 'hard', 'Head', .04); tube_(np.array([-.3, ey, ez+.06]), np.array([0., 0, 1]), 1.22); box((-.3, ey+.2, ez+.34), (.24, .16, .34), 'hard', 'Head', .05); lathe(np.array([-.53, ey, ez+.36]), np.array([-1., 0, 0]), [(0, 0), (.09, 0), (.09, .07), (0, .08)], 'hard', 'Head', 9)
    for n, H in (('high', hel), ('full', big)): on(n); b = H(math.pi, .3, .12); box((0, b[1], b[2]-.06), (.72, .42, .22), 'web', 'Head', .06); t = H(math.pi, .74, .1); box((0, t[1]+.02, t[2]), (.3, .13, .42), 'hard', 'Head', .05, rot=(.5, 0, 0)); box((0, t[1]+.1, t[2]-.03), (.17, .05, .2), 'lens', 'Head', .02, rot=(.5, 0, 0))
    # Eyewear: shooting glasses that wrap around, and goggles with a wide strap.
    def visor(w, y0, y1, z0, bend, th, mat, n=13, cut=0): G = []; [G.append([[math.sin(a)*w, y+(cut*max(0, 1-(math.sin(a)*w/.2)**2) if r == 0 else 0), z0-(1-math.cos(a))*bend] for a in np.linspace(-1.15, 1.15, n)]) for r, y in enumerate((y0, (y0+y1)/2, y1))]; shell(np.array(G), mat, 'Head', th, 60)
    def pane(w, y0, y1, z0, bend, th, mat, nose, low, up, a1=1.15, n=25, rows=5):
        """A lens or a frame bent around the face: cut out over the nose, rounded towards the temples."""
        G = []; A_ = np.linspace(-a1, a1, n); U_ = np.abs(np.sin(A_)/math.sin(a1)); lo_ = y0+nose*np.exp(-(np.sin(A_)*w/.17)**2)+low*np.clip((U_-.35)/.65, 0, 1)**2.2; hi_ = y1-up*np.clip((U_-.45)/.55, 0, 1)**2.4
        for t in np.linspace(0, 1, rows): G.append([[math.sin(a)*w, l+(h-l)*t, z0-(1-math.cos(a))*bend+.03*math.sin(t*math.pi)] for a, l, h in zip(A_, lo_, hi_)])
        shell(np.array(G), mat, 'Head', th, 60)
    on('glasses'); gw = rx*1.0; gz = joint['nose'] if 'nose' in joint else eye[2]+.2; pane(gw, eye[1]-.27, eye[1]+.2, gz+.09, .68, .03, 'lens', .33, .24, .02); pane(gw, eye[1]+.17, eye[1]+.255, gz+.102, .68, .04, 'hard', 0, 0, .02, rows=2)
    for s in (-1, 1): tube([(s*gw*math.sin(1.15), eye[1]+.18, gz+.09-.68*(1-math.cos(1.15))), (s*(rx+.03), eye[1]+.17, (gz+ear[2])/2-.05), (s*(rx+.02), ear[1]+.22, ear[2]+.02)], .035, 'hard', 'Head', 5)
    on('goggles'); gw = rx*1.0; pane(gw, eye[1]-.4, eye[1]+.38, gz+.13, .8, .07, 'hard', .3, .24, .2); pane(gw*.9, eye[1]-.29, eye[1]+.28, gz+.2, .72, .035, 'lens', .29, .2, .17, 1.08); shell(np.array([[[math.sin(a)*(rx+.1), eye[1]+.02+h+.12*(1-math.cos(a-math.pi))*0, zc+math.cos(a)*(zf-zc+.1)] for a in np.linspace(1.05, 2*math.pi-1.05, 19)] for h in (-.13, .13)]), 'web', 'Head', .035, 60)
    # Over mouth and nose: a hard mask with slots, or a respirator with two filters.
    on('half'); nz = joint.get('nose', eye[2]+.3); nh = nz+.1; G = []
    for t in (0, .22, .45, .7, 1): y = eye[1]-.3+(ch[1]-.08-eye[1]+.3)*t; w = rx*(1.03-.3*t**2); zf_ = nh+.1-.1*t+(.03 if t == 0 else 0); G.append([[math.sin(a)*w, y-.12*math.sin(a)**2*(1-t)+(.26 if t == 0 else .06 if t < .3 else 0)*math.exp(-(a/.24)**2), zf_-(1-math.cos(a))*(zf_-ear[2]-.35)] for a in np.linspace(-1.3, 1.3, 15)])
    shell(np.array(G)[::-1], 'hard', 'Head', .05, 45); [box((x, mo[1]-.06, nh+.13-.25*abs(x)), (.05, .3, .05), 'metal', 'Head', .015, 1, rot=(0, x*1.2, 0)) for x in (-.3, -.15, 0, .15, .3)]
    for s in (-1, 1): tube([(s*rx*.95, mo[1]+.1, ear[2]+.5), (s*(rx+.05), ear[1]-.1, ear[2]+.1), (s*rx*.9, ear[1]+.05, zb+.35)], .04, 'web', 'Head', 5)
    on('gas'); G = []
    for t in (0, .2, .45, .7, 1): y = eye[1]-.22+(ch[1]-.02-eye[1]+.22)*t; w = (.36+.5*math.sin(min(1, t*1.25)*math.pi/2))*(1-.25*max(0, t-.7)/.3); G.append([[math.sin(a)*w, y, nz+.18+.12*math.sin(t*math.pi)-(1-math.cos(a))*(.62+.3*t)] for a in np.linspace(-1.5, 1.5, 15)])
    shell(np.array(G)[::-1], 'pad', 'Head', .06, 60); lathe(np.array([0, mo[1]-.02, nz+.24]), np.array([0, -.15, 1.]), [(0, 0), (.21, 0), (.21, .12), (.17, .18), (0, .18)], 'hard', 'Head', 14)
    for s in (-1, 1): d = np.array([s*.86, -.3, .42]); d /= np.linalg.norm(d); c = np.array([s*.42, mo[1]-.12, nz+.02]); lathe(c, d, [(.15, 0), (.15, .1), (.32, .12), (.34, .16), (.34, .42), (.3, .47), (0, .47)], 'hard', 'Head', 16); lathe(c+d*.2, d, [(.35, 0), (.36, .02), (.36, .08), (.35, .1)], 'red', 'Head', 16); [tube([(s*.62, y0, nz-.3), (s*(rx+.05), y1, ear[2]+.3), (s*rx*.85, y1+.05, zb+.3)], .045, 'web', 'Head', 5) for y0, y1 in ((mo[1]+.25, ear[1]+.35), (ch[1]+.25, ear[1]-.35))]
    # ---- body: rays from outside find the clothes
    def hit(o, d, r=6): h = bv.ray_cast(o.tolist() if hasattr(o, 'tolist') else o, d.tolist() if hasattr(d, 'tolist') else d, r); return np.array(h[0]) if h[0] is not None else None
    sp, sh, hip = j('Spine2'), j('LeftArm'), j('Hips'); lo, hi = j('Spine1')[1]-.45, sh[1]-.28
    def round_(a0, a1, w, y0, y1, h, o, c, wide=2.05, smooth=3):
        a = np.linspace(a0, a1, w); Y = np.linspace(y0, y1, h); R = np.zeros((h, w))
        for i, y in enumerate(Y):
            for k, t in enumerate(a): d = np.array([math.sin(t), 0, math.cos(t)]); far = np.array([0, y, c])+d*(wide if abs(d[0]) > .62 else 3); p = hit(far, -d); R[i, k] = np.dot(p-[0, y, c], d) if p is not None else np.nan
        R = np.where(np.isnan(R), np.nanmedian(R), R); R = np.minimum(R, R[:, ::-1])+o  # an arm in the way on one side does not count
        for _ in range(smooth): Q = np.pad(R, 1, 'edge'); R = np.maximum(R, (Q[1:-1, 2:]+Q[1:-1, :-2]+Q[2:, 1:-1]+Q[:-2, 1:-1])/4)
        return np.stack([np.sin(a)[None]*R, np.repeat(Y[:, None], w, 1), c+np.cos(a)[None]*R], -1)
    def plates(wide, thick, o, hi_=0): fr = round_(-wide, wide, 11, lo-.05, hi, 9, o, sp[2], smooth=6); k = np.linspace(0, 1, 9); taper = np.where(k > .72, 1-(k-.72)*1.3, 1)[:, None]; fr[..., 0] *= taper; shell(fr, 'web', None, thick); ba = round_(math.pi-wide-.02, math.pi+wide+.02, 11, lo-.05, hi+.22, 9, o-.02, sp[2], smooth=6); ba[..., 0] *= taper; shell(ba, 'web', None, thick); return fr, ba
    def over(fr, ba, w, th, at=.55, kf=4):
        """Straps over the shoulders from the front plate to the back one."""
        for s in (-1, 1):
            x = s*sh[0]*at; P0 = fr[-1, 5+s*kf]+[0, -.1, 0]; P1 = ba[-1, 5-s*kf]*[.8, 1, 1]+[0, -.16, 0]; L = []
            for t in np.linspace(0, .94, 8): z = P0[2]+(P1[2]-P0[2])*t; p = hit(np.array([x, sh[1]+2.5, z]), np.array([0., -1, 0]), 4); y = p[1]+.07 if p is not None else P0[1]; y = y if t else P0[1]; q = x+(P1[0]-x)*max(0, t-.55)*1.1 if t else P0[0]*.82; y = y if t else y-.16; L.append([[q-w, y, z], [q+w, y, z]])
            y0 = L[-1][0][1]; q0 = q; zz = L[-1][0][2]
            for t in (.3, .55, .8, 1): y = y0+(P1[1]-.12-y0)*t; q = q0+(P1[0]-q0)*t; p = hit(np.array([q, y, sp[2]-4.]), np.array([0., 0, 1]), 6); z = min(p[2]-.07 if p is not None else zz, P1[2]+.3); z = z if t < 1 else P1[2]-.02; L.append([[q-w, y, z], [q+w, y, z]])  # and down the back until it meets the plate
            shell(np.array(L), 'web', None, th, 60)
    def mag(c, a, w=.62, n=1): box(c, (w, 1.02, .32), 'web', None, .07, rot=(0, a, 0)); box(c+[0, .6, 0], (w*.8, .42, .2), 'hard', None, .05, rot=(.04, a, 0)); box(c+np.array([math.sin(a)*.17, .33, math.cos(a)*.17]), (w*.5, .5, .03), 'web', None, .01, 1, rot=(0, a, 0))
    # The plate carrier: a band around the ribs, two plates, straps, magazines, a flat pouch with a badge, a radio pouch and a medical one.
    on('carrier'); G = round_(-math.pi, math.pi, 29, lo+.25, lo+1.45, 5, .1, sp[2]); shell(G, 'web', None, .1); side = G; fr, ba = plates(.78, .16, .24); over(fr, ba, .25, .11)
    for i, k in ((-1, 2), (0, 5), (1, 8)): a = i*.36; m = (fr[2, k]+fr[3, k])/2; mag(m+np.array([math.sin(a)*.3, .02, math.cos(a)*.3]), a)
    c = fr[6, 5]; box(c+[0, 0, .17], (1.0, .62, .16), 'web', None, .05); badge(c+[-.22, .02, .262], np.array([0, 0, 1.]), None); box(c+[.26, .1, .26], (.36, .2, .03), 'pad', None, .01, 1)
    def flank(side):
        s1 = side[3, 21]; r = np.array([s1[0], 0, s1[2]-sp[2]]); r /= np.linalg.norm(r); a = math.atan2(r[0], r[2]); c = s1+r*.26+np.array([0, .12, 0]); box(c, (.5, 1.15, .36), 'web', None, .07, rot=(0, a, 0)); box(c+[0, .68, 0], (.42, .3, .28), 'hard', None, .04, rot=(0, a, 0)); tube([c+[0, .8, 0], c+[.02, 1.6, -.12], np.array([sh[0]*.62, sh[1]+.35, sh[2]-.75]), np.array([sh[0]*.64, sh[1]+1.5, sh[2]-.9])], [.05, .045, .04, .025], 'hard', None, 6)
        s2 = side[2, 7]; r = np.array([s2[0], 0, s2[2]-sp[2]]); r /= np.linalg.norm(r); a = math.atan2(r[0], r[2]); box(s2+r*.2, (.75, .7, .32), 'web', None, .09, rot=(0, a, 0)); box(s2+r*.38+[0, .12, 0], (.4, .24, .03), 'red', None, .01, 1, rot=(0, a, 0))
    flank(side)
    # A slim one: smaller plates, two thin straps at the side, two magazines.
    on('slim'); f2, b2 = plates(.6, .13, .16); over(f2, b2, .17, .09, .47, 4)
    for y0 in (lo+.45, lo+1.05): shell(round_(-math.pi, math.pi, 29, y0, y0+.24, 2, .07, sp[2]), 'web', None, .07)
    for i, k in ((-1, 3), (1, 7)): a = i*.24; m = (f2[2, k]+f2[3, k])/2; mag(m+np.array([math.sin(a)*.24+i*.03, .02, math.cos(a)*.24]), a, .6)
    c = f2[6, 5]; box(c+[0, .02, .14], (.8, .5, .1), 'web', None, .04); badge(c+[0, .02, .197], np.array([0, 0, 1.]), None)
    # No plates at all: a row of pouches on the belly held by thin straps.
    on('rig'); G = round_(-1.75, 1.75, 21, lo+.1, lo+1.12, 4, .1, sp[2]); shell(G, 'web', None, .09); shell(round_(-math.pi, math.pi, 29, lo+.55, lo+.75, 2, .07, sp[2]), 'web', None, .06)
    for i in range(4): a = (i-1.5)*.38; k = int(round(10+a/1.75*10)); m = (G[1, k]+G[2, k])/2; r = np.array([m[0], 0, m[2]-sp[2]]); r /= np.linalg.norm(r); mag(m+r*.26, math.atan2(r[0], r[2]), .56)
    for s in (-1, 1): a = s*1.16; k = int(round(10+a/1.75*10)); m = (G[1, k]+G[2, k])/2; r = np.array([m[0], 0, m[2]-sp[2]]); r /= np.linalg.norm(r); box(m+r*.24, (.62, .8, .34), 'web', None, .09, 2, rot=(0, math.atan2(r[0], r[2]), 0)); f3 = round_(-.62, .62, 11, lo+1.0, hi+.1, 6, .05, sp[2]); b3 = round_(math.pi-.62, math.pi+.62, 11, lo+.6, hi+.3, 6, .05, sp[2])
    for s in (-1, 1): shell(np.array([[f3[i, 5+s*3]-[.13, 0, 0], f3[i, 5+s*3]+[.13, 0, 0]] for i in range(6)]), 'web', None, .06, 60); shell(np.array([[b3[i, 5-s*3]+[.13, 0, 0], b3[i, 5-s*3]-[.13, 0, 0]] for i in range(6)]), 'web', None, .06, 60)
    over(f3, b3, .14, .06, .45, 3)
    # Everything: the carrier with a collar, plates at the sides and one hanging in front. Worn on top of the carrier.
    on('heavy'); nk_ = j('Neck'); C = np.array([0, nk_[1], nk_[2]+.12]); rows = []
    for t in (0, .5, 1): rows.append([[math.sin(a)*(1.02-.12*t), C[1]-.02+t*.62-.2*max(0, math.cos(a))+.06*abs(math.sin(a)), C[2]+math.cos(a)*(1.0-.1*t)] for a in np.linspace(.42, 2*math.pi-.42, 25)])
    shell(np.array(rows), 'web', None, .13, 60); p = hit(np.array([0, hip[1]-.25, hip[2]+4]), np.array([0, 0, -1.]), 5); p = p if p is not None else np.array([0, hip[1]-.2, hip[2]+1.1]); G = np.array([[[x*(1-.45*t), lo+.1-t*(lo+.1-hip[1]+1.0), max(p[2], fr[0, 5, 2]-.1)+.2-.12*(x/.7)**2+.03*math.sin(t*3)] for x in np.linspace(-.72, .72, 7)] for t in np.linspace(0, 1, 6)]); shell(G, 'web', 'Hips', .13, 60)
    for s, k in ((-1, 7), (1, 21)):
        m = (side[1, k]+side[3, k])/2; r = np.array([m[0], 0, m[2]-sp[2]]); r /= np.linalg.norm(r); a = math.atan2(r[0], r[2]); box(m+r*.14+np.array([-r[2], 0, r[0]])*0, (1.0, 1.3, .2), 'web', None, .06, 2, rot=(0, a, 0))
    # On the back: a small pack, a large one with a roll, a water bladder, or the tools for doors.
    c = (ba[3, 5]+ba[4, 5])/2; on('pack'); box(c+[0, .05, -.22], (1.35, 1.5, .3), 'web', None, .12, 3); box(c+[0, -.25, -.42], (1.0, .6, .16), 'web', None, .07); [box(c+[0, .15+.2*i, -.385], (1.1, .06, .03), 'pad', None, .01, 1) for i in range(3)]
    on('large'); box(c+[0, .2, -.42], (1.85, 2.3, .72), 'web', None, .2, 3); box(c+[0, -.2, -.85], (1.45, 1.1, .26), 'web', None, .1, 2); [box(c+[s*1.02, -.25, -.4], (.3, 1.1, .5), 'web', None, .1, 2) for s in (-1, 1)]; box(c+[0, .95, -.82], (1.5, .5, .2), 'web', None, .09, 2); lathe(c+[-.95, 1.6, -.42], np.array([1., 0, 0]), [(0, 0), (.3, 0), (.33, .04), (.33, 1.86), (.3, 1.9), (0, 1.9)], 'pad', None, 14)
    for s in (-1, 1): shell(np.array([[c+[s*.55-.05, y, z], c+[s*.55+.05, y, z]] for y, z in ((1.5, -.04), (1.85, -.2), (1.97, -.44), (1.8, -.72), (1.45, -.88), (.3, -.99), (-.75, -.98))])[:, ::-1], 'pad', None, .035, 60)
    on('water'); box(c+[0, .1, -.16], (.95, 1.95, .24), 'web', None, .11, 3); box(c+[0, .75, -.31], (.6, .3, .06), 'pad', None, .02, 1); x = -sh[0]*.45; pt = lambda z: (lambda p: p+[0, .16, 0] if p is not None else np.array([x, sh[1]+.3, z]))(hit(np.array([x, sh[1]+2.5, z]), np.array([0., -1, 0]), 4)); tube([c+[-.3, 1.0, -.2], c+[-.42, 1.6, -.1], pt(sp[2]-.5)+[0, .1, 0], pt(sp[2])+[0, .14, 0], pt(sp[2]+.5)+[0, .06, .06], fr[7, 1]+[.05, .1, .3], fr[6, 1]+[.1, 0, .32]], .05, 'hard', None, 6)
    on('tools'); box(c+[0, .1, -.14], (1.3, 1.7, .16), 'web', None, .06, 2); t0 = c+[0, 0, -.32]
    h0, h1 = t0+[-.62, -1.25, 0], t0+[.42, 1.75, 0]; tube([h0, h1], .075, 'pad', None, 8); d = (h1-h0)/np.linalg.norm(h1-h0); r = np.array([-d[1], d[0], 0]); box(h1+d*.1, (.95, .4, .4), 'metal', None, .06, 2, rot=(0, 0, math.atan2(d[1], d[0])-math.pi/2))  # a sledgehammer
    for s in (-1, 1): a = t0+[.62-s*.1, -1.3, -.16]; b = t0+[-.42+s*.03, .9, -.16]; tube([a, (a+b)/2+[s*.14, 0, 0], b], [.07, .055, .05], 'red', None, 7)
    p = t0+[-.42, .95, -.16]; e = np.array([-.42, .9, 0]); e /= np.linalg.norm(e); an_ = math.atan2(e[1], e[0])-math.pi/2; box(p+e*.12, (.34, .3, .13), 'metal', None, .04, 2, rot=(0, 0, an_)); [box(p+e*.45+np.array([e[1], -e[0], 0])*s*.09, (.14, .5, .1), 'metal', None, .04, 2, rot=(0, 0, an_+s*.12)) for s in (-1, 1)]  # bolt cutters
    [box(t0+[0, y, -.02], (1.1, .12, .3), 'pad', None, .03, 1) for y in (-.45, .5)]
    # ---- belt, holster, pouches
    on('base'); y = hip[1]+.42; G = round_(-math.pi, math.pi, 27, y-.2, y+.24, 3, .07, hip[2], 2.3, 2); shell(G, 'web', 'Hips', .09)
    for a, s, z in ((.95, (.42, .62, .3), 'web'), (-.75, (.36, .5, .28), 'web'), (-1.15, (.36, .5, .28), 'web'), (2.35, (.8, .85, .34), 'web')):
        d = np.array([math.sin(a), 0, math.cos(a)]); p = hit(np.array([0, y-.1, hip[2]])+d*2.4, -d); p = p if p is not None else np.array([0, y, hip[2]])+d*1.4; box(p+d*(s[2]/2+.1)+[0, -.12, 0], s, z, 'Hips', .07, rot=(0, a, 0))
    ul = j('RightUpLeg'); kn = j('RightLeg'); m = ul+(kn-ul)*.3; p = hit(m+np.array([-3., 0, 0]), np.array([1., 0, 0])); p = p if p is not None else m-[.8, 0, 0]; tilt = math.atan2(kn[0]-ul[0], ul[1]-kn[1]); box(p+[-.2, -.05, .06], (.3, 1.25, .46), 'hard', 'RightUpLeg', .07, rot=(0, 0, tilt)); box(p+[-.22, .72, -.06], (.24, .5, .36), 'hard', 'RightUpLeg', .06, rot=(-.32, 0, tilt)); box(p+[-.03, .1, .06], (.09, 1.0, .85), 'pad', 'RightUpLeg', .03, rot=(0, 0, tilt))
    for s in ('Left', 'Right'):
        k = j(s+'Leg'); up = j(s+'UpLeg'); p = hit(k+np.array([0, 0, 3.]), np.array([0., 0, -1])); p = p if p is not None else k+[0, 0, .6]; w = .5; on('knee'); box(p+[0, -.02, -.02], (.98, 1.2, .3), 'pad', s+'Leg', .14, 3); on('cap'); box(p+[0, .02, .13], (.72, .86, .16), 'hard', s+'Leg', .08, 3); on('quilt'); [box(p+[0, .34-.32*i, .13], (.66, .2, .08), 'pad', s+'Leg', .035, 2) for i in range(3)]; on('knee')
        for dy in (-.36, .4): c = k+np.array([0, dy, 0]); rr = [hit(c+np.array([math.sin(a), 0, math.cos(a)])*2, -np.array([math.sin(a), 0, math.cos(a)])) for a in np.linspace(.75, 2*math.pi-.75, 9)]; rr = [x+(x-c)/np.linalg.norm(x-c)*.03 for x in rr if x is not None and np.linalg.norm(x-c) < 1.1]; len(rr) > 3 and tube(rr, .055, 'web', s+'Leg', 5)
    on('base'); w = j('LeftHand'); e = j('LeftForeArm'); d = (w-e)/np.linalg.norm(w-e); c = w-d*.35; p = hit(c+np.array([0., 2, 0]), np.array([0., -1, 0])); c2 = p if p is not None else c+[0, .3, 0]; box(c2+[0, .05, 0], (.44, .13, .42), 'hard', 'LeftForeArm', .05, rot=(0, 0, math.atan2(d[1], d[0])))
    # ---- what makes them look like people who carry a lot: scarf, sling, shoulder plates, a big radio with its aerials, straps and cans on the thigh
    def band(c, d, r0, y0, y1, mat, bone, o=.05, th=.07, n=16, a0=0, a1=2*math.pi, lim=1.3):
        """A strap around a limb: c a point on its axis, d the axis, y0 and y1 along it."""
        d = d/np.linalg.norm(d); e = np.cross(d, [0, 0, 1.]); e /= np.linalg.norm(e); g = np.cross(e, d); full = a1-a0 > 6; A_ = np.linspace(a0, a1, n, endpoint=not full); R = np.zeros((len(y0) if hasattr(y0, '__len__') else 2, n)); Y = y0 if hasattr(y0, '__len__') else (y0, y1); D = [e*math.sin(a)+g*math.cos(a) for a in A_]
        for i, y in enumerate(Y):
            for k, q_ in enumerate(D): p = hit(c+d*y+q_*lim, -q_, lim); r = np.dot(p-c-d*y, q_) if p is not None else np.nan; R[i, k] = r if r > r0*.5 else np.nan
        R = np.where(np.isnan(R), np.nanmedian(R) if np.isfinite(R).any() else r0, R)
        for _ in range(2): Q = np.roll(R, 1, 1), np.roll(R, -1, 1); R = np.maximum(R, (Q[0]+Q[1])/2) if full else R
        G = np.array([[c+d*y+D[k]*(R[i, k]+o) for k in range(n)] for i, y in enumerate(Y)]); shell(G[::-1] if full else G, mat, bone, th, 50, closed=full); return G
    nk, hd_ = j('Neck'), j('Head'); on('scarf')
    if True:
        n = 30; Y = np.linspace(-.42, 1.0, 13); G = np.zeros((13, n, 3)); ch = joint['chin']; C = np.array([0, 0, nk[2]+.1])
        for i, y in enumerate(Y):
            for k in range(n): a = 2*math.pi*k/n; t = i/12; s_, c_ = math.sin(a), math.cos(a); yy = nk[1]+y*.86-.28*max(c_, 0)*(1-t)**2+(.16*c_ if c_ < 0 else (ch[1]-.12-nk[1]-.86)*c_)*t; d_ = np.array([s_, 0, c_]); hh_ = hit(np.array([0, yy, C[2]])+d_*2.2, -d_, 2.2); base = min(1.12, max(.74+.16*(1-t)**2, (np.dot(hh_-C, d_)+.1) if hh_ is not None and t < .75 else 0)); w_ = noise(np.array([s_*1.3+3, y*1.1, c_*1.3]), 12); f = .1*abs(math.sin((y*3.1+.35*c_+.22*math.sin(a*2)+w_*.5)*3.1)); G[i, k] = C+[s_*(base+f), yy, c_*(base+f)+.1*t]
        shell(G, 'pad', None, .06, 60, closed=True)
    on('arms')
    if True:
        for s, sg in (('Left', 1), ('Right', -1)):
            a_, b_ = j(s+'Arm'), j(s+'ForeArm'); d = (b_-a_)/np.linalg.norm(b_-a_); e = np.cross(d, [0, 0, 1.]); e /= np.linalg.norm(e); mid = math.pi/2 if np.dot(e, [sg, 1, 0]) > 0 else -math.pi/2; G = band(a_, d, .55, (.28, .5, .8, 1.1, 1.32), 0, 'web', s+'Arm', .02, .09, 9, mid-.95, mid+.95); c = G[2, 4]; o = c-a_-d*np.dot(c-a_, d); o /= np.linalg.norm(o); band(a_, d, .5, 1.02, 1.2, 'pad', s+'Arm', .03, .05)
            badge(c+o*.2, o, s+'Arm'); c2 = a_+d*.95; p = hit(c2+o*2, -o, 2); on('flat'); badge((p if p is not None else c2+o*.6)+o*.03, o, s+'Arm'); on('arms')
    on('base')
    on('radio'); c = fr[5, 8]+[.06, .3, .22]; box(c, (.58, 1.28, .42), 'hard', 'Spine2', .07, 2, rot=(0, .3, 0)); box(c+[.04, -.2, .2], (.62, .7, .1), 'web', 'Spine2', .03, 1, rot=(0, .3, 0)); box(c+[.05, .2, .22], (.34, .2, .03), 'lens', 'Spine2', .01, 1, rot=(0, .3, 0))
    for x, l, t in ((-.14, 2.3, .06), (.16, 1.55, .14)): lathe(c+[x, .62, 0], np.array([0., 1, 0]), [(.075, 0), (.075, .22), (.05, .26), (.05, .4)], 'metal', 'Spine2', 8); tube([c+[x, .9, 0], c+[x+t*.3, .9+l*.5, -.02], c+[x+t, .9+l, -.12]], .024, 'hard', 'Spine2', 5)
    m = fr[5, 4]+[-.1, .1, .27]; lathe(m, np.array([0., 0, 1]), [(.0, 0), (.26, 0), (.26, .1), (.2, .15), (0, .15)], 'hard', 'Spine2', 14); lathe(m+[0, 0, .14], np.array([0., 0, 1]), [(.0, 0), (.13, 0), (.12, .05), (0, .06)], 'metal', 'Spine2', 12); tube([m+[.1, .2, .03], (m+c)/2+[0, .45, .06], c+[-.2, .5, .1]], .035, 'hard', 'Spine2', 6)
    for s, sg in (('Left', 1), ('Right', -1)):  # wide straps around both thighs
        u_, k_ = j(s+'UpLeg'), j(s+'Leg'); d = (k_-u_)/np.linalg.norm(k_-u_); l_ = np.linalg.norm(k_-u_)
        on('straps')
        for t in (.34, .5): G = band(u_, d, .75, l_*t-.12, l_*t+.12, 'pad', s+'UpLeg', .03, .06, 18, lim=1.15); p = max((G[0, i]+G[1, i] for i in range(18)), key=lambda v: v[2]+v[0]*sg*.6)/2; box(p+[sg*.04, 0, .06], (.34, .28, .1), 'hard', s+'UpLeg', .03, 1, rot=(0, sg*.5, 0))
        on('cans')
        if s == 'Left':
            c0 = u_+d*l_*.42; p = hit(c0+[3., 0, 0], np.array([-1., 0, 0])); p = p if p is not None else c0+[.85, 0, 0]; tl = math.atan2(d[0], -d[1]); box(p+[.05, .0, .05], (.1, 1.2, 1.0), 'web', s+'UpLeg', .03, rot=(0, 0, tl))
            for z in (-.24, .32): b0 = p+np.array([.32, -.45, z+.03]); lathe(b0, -d, [(0, 0), (.27, 0), (.285, .03), (.285, .88), (.25, .93), (.1, .95), (.1, 1.08), (0, 1.08)], 'hard', s+'UpLeg', 14); band_ = b0-d*.5; lathe(band_, -d, [(.292, 0), (.3, .01), (.3, .1), (.292, .11)], 'metal', s+'UpLeg', 14)
            box(p+[.36, -.12, .05], (.06, .5, 1.25), 'web', s+'UpLeg', .02, 1, rot=(0, 0, tl))
    return A
