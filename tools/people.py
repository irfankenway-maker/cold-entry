"""Builds the people: MakeHuman bodies (CC0) shaped, dressed, thinned out and given bones. All of them are grown-ups.
python3 tools/people.py MAKEHUMAN_DATA ASSETS_DATA RIGS CLOTH_SCANS OUT PART PARTS"""
import sys, os, json, glob, re
sys.path.insert(0, os.path.dirname(__file__))
import numpy as np
from PIL import Image
import bl, bpy, kit as K
from mathutils.kdtree import KDTree
BONES = ['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head', 'LeftShoulder', 'LeftArm', 'LeftForeArm', 'LeftHand', 'LeftGrip1', 'LeftGrip2', 'LeftThumb', 'RightShoulder', 'RightArm', 'RightForeArm', 'RightHand', 'RightGrip1', 'RightGrip2', 'RightThumb', 'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'LeftToeBase', 'RightUpLeg', 'RightLeg', 'RightFoot', 'RightToeBase']
PARENT = [-1, 0, 1, 2, 3, 4, 3, 6, 7, 8, 9, 10, 9, 3, 13, 14, 15, 16, 17, 16, 0, 20, 21, 22, 0, 24, 25, 26]
def bone(n):
    n = n.split(':')[1]; m = re.match(r'(Left|Right)Hand(Index|Middle|Ring|Pinky|Thumb)(\d)', n)
    if not m: return BONES.index(n)
    return BONES.index(m[1]+('Thumb' if m[2] == 'Thumb' else 'Grip1' if m[3] == '1' else 'Grip2'))
def L(sex, age, race, muscle, weight, height, skin, suit, shoes, hair, eye, brow, seed, **k): return dict(sex=sex, age=age, race=race, muscle=muscle, weight=weight, height=height, skin=skin, suit=suit, shoes=shoes, hair=hair, eye=eye, brow=brow, seed=seed, **k)
LOOKS = {
 'a1': L('male', .1, dict(caucasian=1), .72, .5, .5, 'young_caucasian_male', 'male_casualsuit04', 'shoes02', 'short02', 'grey', 'eyebrow001', 3, tall=1.79, top=(.13, .135, .14), leg=(.3, .31, .33), hairc=(.5, .45, .4), vest=(.2, .205, .15)),
 'a2': L('male', .45, dict(caucasian=.7, asian=.3), .6, .7, .45, 'middleage_caucasian_male', 'male_casualsuit02', 'shoes05', 'short04', 'brown', 'eyebrow006', 9, tall=1.75, top=(.3, .11, .1), leg=(.33, .4, .52), hairc=(.7, .7, .7)),
 'a3': L('male', .2, dict(african=1), .8, .5, .6, 'young_african_male', 'male_casualsuit06', 'shoes01', 'afro01', 'brown', 'eyebrow009', 21, tall=1.86, top=(.42, .42, .4), leg=(.17, .175, .19), hairc=(.5, .5, .5), vest=(.11, .11, .115)),
 'a4': L('male', .3, dict(caucasian=1), .7, .6, .6, 'middleage_caucasian_male', 'male_casualsuit05', 'shoes06', None, 'blue', 'eyebrow010', 33, tall=1.83, mask=True, top=(.2, .2, .19), leg=(.25, .27, .32), shirt=(.35, .35, .36)),
 'c1': L('female', .4, dict(caucasian=.8, asian=.2), .4, .5, .45, 'middleage_caucasian_female', 'female_casualsuit01', 'shoes04', 'ponytail01', 'green', 'eyebrow002', 5, tall=1.67, top=(.66, .6, .57), leg=(.42, .5, .63), hairc=(.75, .65, .6)),
 'c2': L('male', .8, dict(caucasian=1), .35, .7, .4, 'old_caucasian_male', 'male_casualsuit03', 'shoes03', 'short01', 'blue', 'eyebrow007', 14, tall=1.74, top=(.42, .5, .62), leg=(.42, .39, .33), shirt=(.62, .72, .86), hairc=(1.5, 1.5, 1.55)),
 's1': L('male', .15, dict(african=1), .85, .5, .55, 'young_african_male', 'male_casualsuit02', 'shoes02', None, 'brown', 'eyebrow009', 41, tall=1.82, top=(.2, .195, .13), leg=(.2, .195, .13), kit=1),
 's2': L('male', .3, dict(caucasian=1), .78, .55, .6, 'middleage_caucasian_male', 'male_casualsuit02', 'shoes02', 'short02', 'blue', 'eyebrow010', 52, tall=1.86, top=(.2, .195, .13), leg=(.2, .195, .13), hairc=(.2, .155, .115), beard=(.8, (.2, .14, .09)), kit=1),
 's3': L('male', .42, dict(caucasian=.85, asian=.15), .8, .45, .5, 'middleage_caucasian_male', 'male_casualsuit02', 'shoes02', 'short04', 'green', 'eyebrow008', 63, tall=1.79, top=(.2, .195, .13), leg=(.2, .195, .13), hairc=(.3, .235, .17), beard=(.75, (.13, .1, .08)), kit=1),
 'c3': L('female', .5, dict(african=1), .45, .65, .4, 'middleage_african_female', 'female_casualsuit01', 'shoes04', 'bob02', 'brown', 'eyebrow003', 27, tall=1.65, top=(.36, .3, .16), leg=(.2, .21, .24), hairc=(.3, .27, .27)),
 # Later ones. tone: colour of the skin, beard: how much and its colour, hat: beanie or cap with its colour. shirt under a short top: under. Socks inside the trousers: tuck.
 'a5': L('male', .12, dict(asian=1), .62, .4, .45, 'young_asian_male', 'male_casualsuit06', 'shoes05', None, 'brown', 'eyebrow004', 71, tall=1.74, top=(.05, .052, .06), leg=(.15, .17, .22), hat=('beanie', (.2, .06, .055)), beard=(.8, (.05, .042, .04)), vest=(.13, .125, .1)),
 'a6': L('male', .5, dict(caucasian=1), .62, .95, .55, 'middleage_caucasian_male', 'male_worksuit01', 'shoes02', None, 'blue', 'eyebrow011', 82, tall=1.84, top=(.42, .4, .36), leg=(.17, .2, .27), hat=('beanie', (.09, .095, .1)), beard=(.85, (.16, .11, .075))),
 'a7': L('male', .72, dict(caucasian=.9, asian=.1), .5, .72, .5, 'old_caucasian_male', 'male_elegantsuit01', 'shoes03', 'short04', 'grey', 'eyebrow007', 93, tall=1.79, top=(.2, .2, .22), leg=(.2, .2, .22), hairc=(1.25, 1.25, 1.3)),
 'a8': L('male', .42, dict(african=1), .82, .72, .65, 'middleage_african_male', 'male_casualsuit04', 'shoes01', None, 'brown', 'eyebrow009', 104, tall=1.9, top=(.17, .18, .12), leg=(.33, .3, .22), hat=('cap', (.07, .07, .075)), beard=(.7, (.03, .025, .022)), vest=(.24, .2, .13)),
 'a9': L('male', .5, dict(asian=1), .5, .82, .35, 'middleage_asian_male', 'male_casualsuit03', 'shoes03', 'short01', 'brown', 'eyebrow005', 115, tall=1.7, top=(.42, .5, .62), leg=(.13, .13, .14), shirt=(.5, .16, .13), hairc=(2.6, 2.6, 2.7), beard=(.85, (.2, .19, .185))),
 'a10': L('male', .18, dict(caucasian=.55, asian=.25, african=.2), .68, .42, .5, 'young_caucasian_male2', 'male_casualsuit02', 'shoes01', 'short02', 'brown', 'eyebrow008', 126, tall=1.77, tone=(.68, .56, .48), top=(.16, .2, .27), leg=(.12, .12, .13), hairc=(.2, .17, .16), beard=(.9, (.035, .028, .025))),
 'a11': L('male', .35, dict(caucasian=1), .85, .5, .55, 'young_caucasian_male', 'male_casualsuit05', 'shoes02', None, 'grey', 'eyebrow006', 137, tall=1.82, top=(.24, .2, .13), leg=(.2, .2, .17), shirt=(.1, .1, .1), hat=('cap', (.3, .27, .19)), beard=(.95, (.2, .12, .065)), vest=(.16, .165, .12)),
 'a12': L('female', .25, dict(caucasian=1), .68, .4, .55, 'young_caucasian_female', 'female_sportsuit01', 'shoes02', 'ponytail01', 'green', 'eyebrow001', 148, tuck=1, under=(.1, .105, .1), tall=1.73, top=(.1, .105, .1), leg=(.12, .125, .13), hairc=(.32, .22, .17), vest=(.17, .17, .13)),
 'c4': L('female', .12, dict(asian=1), .42, .4, .45, 'young_asian_female', 'female_sportsuit01', 'shoes05', 'long01', 'brown', 'eyebrow002', 159, tuck=1, under=(.52, .5, .47), tall=1.62, top=(.6, .5, .32), leg=(.2, .21, .25), hairc=(.25, .22, .22)),
 'c5': L('female', .85, dict(asian=1), .3, .55, .3, 'old_asian_female', 'female_casualsuit01', 'shoes04', 'ponytail01', 'brown', 'eyebrow003', 170, tuck=1, tall=1.55, top=(.42, .2, .27), leg=(.17, .17, .2), hairc=(1.3, 1.3, 1.35)),
 'c6': L('male', .4, dict(asian=1), .45, .55, .42, 'middleage_asian_male', 'male_casualsuit04', 'shoes05', 'short02', 'brown', 'eyebrow004', 181, tall=1.71, top=(.62, .62, .6), leg=(.22, .24, .3), hairc=(.24, .22, .22)),
 'c7': L('female', .2, dict(african=1), .5, .5, .55, 'young_african_female', 'female_elegantsuit01', 'shoes04', 'afro01', 'brown', 'eyebrow012', 192, tall=1.7, top=(.75, .4, .14), leg=(.14, .16, .24), hairc=(.22, .19, .19)),
 'c8': L('male', .85, dict(african=1), .38, .6, .45, 'old_african_male', 'male_casualsuit03', 'shoes03', 'short04', 'brown', 'eyebrow007', 203, tall=1.75, top=(.42, .5, .62), leg=(.3, .24, .17), shirt=(.72, .7, .6), hairc=(1.3, 1.3, 1.3), beard=(.6, (.4, .4, .4))),
 'c9': L('male', .4, dict(caucasian=.5, asian=.3, african=.2), .4, .85, .45, 'middleage_caucasian_male', 'male_casualsuit06', 'shoes05', None, 'brown', 'eyebrow011', 214, tall=1.73, tone=(.62, .5, .42), top=(.2, .32, .27), leg=(.32, .28, .22), hairc=(.2, .18, .18), beard=(.55, (.04, .032, .028))),
 'c10': L('female', .8, dict(caucasian=1), .3, .7, .4, 'old_caucasian_female', 'female_elegantsuit01', 'shoes04', 'bob02', 'blue', 'eyebrow002', 225, tall=1.62, top=(.36, .44, .55), leg=(.17, .17, .19), hairc=(1.02, 1, .97)),
 # The player: one of these four faces (src/gear.js).
 's4': L('male', .22, dict(asian=.8, caucasian=.2), .78, .5, .55, 'young_asian_male', 'male_casualsuit02', 'shoes02', 'short02', 'brown', 'eyebrow004', 236, tall=1.8, top=(.2, .195, .13), leg=(.2, .195, .13), hairc=(.085, .08, .08), kit=1),
 's5': L('male', .3, dict(caucasian=1), .8, .5, .6, 'young_caucasian_male', 'male_casualsuit02', 'shoes02', 'short04', 'grey', 'eyebrow006', 247, tall=1.84, top=(.2, .195, .13), leg=(.2, .195, .13), hairc=(.17, .12, .075), beard=(.95, (.17, .11, .065)), kit=1),
 's6': L('male', .4, dict(african=1), .82, .5, .6, 'middleage_african_male', 'male_casualsuit02', 'shoes02', None, 'brown', 'eyebrow009', 258, tall=1.83, top=(.2, .195, .13), leg=(.2, .195, .13), beard=(.8, (.05, .045, .042)), kit=1),
 's7': L('male', .5, dict(caucasian=.5, asian=.3, african=.2), .78, .5, .55, 'young_caucasian_male2', 'male_casualsuit02', 'shoes02', 'short01', 'brown', 'eyebrow008', 269, tall=1.81, tone=(.7, .58, .5), top=(.2, .195, .13), leg=(.2, .195, .13), hairc=(.3, .285, .275), beard=(.75, (.22, .2, .19)), kit=1),
}
def tile(tex, n, k):
    """A cloth scan as a repeating pattern around 1."""
    im = np.asarray(Image.open(f'{tex}/{n}_diff.jpg').convert('L').resize((k, k), Image.LANCZOS)).astype(np.float32); im = im/im.mean(); r = -(-1024//k); return np.tile(im, (r, r))[:1024, :1024, None]
def dress(src, suit, q, tex):
    """Paints a suit: new cloth and colours, no prints. Folds come from the shading and bump pictures."""
    d = np.asarray(Image.open(src).convert('RGB').resize((1024, 1024), Image.LANCZOS)).astype(np.float32)/255; y, x = np.mgrid[0:1024, 0:1024]/1024; l = d.mean(-1, keepdims=True); knit = tile(tex, 'polar_fleece', 192)**.6*tile(tex, 'rough_linen', 128)**.35; weave = tile(tex, 'denim_fabric', 160)**.5; top, leg = np.array(q['top']), np.array(q['leg']); red = (d[..., 0] > d[..., 1]*1.25)[..., None]; stripe = np.array(q.get('shirt', (.5, .5, .5)))*np.clip(.35+l*1.6, 0, 1)
    if suit == 'male_elegantsuit01': return np.where(l > .3, d*np.array([.92, .92, .9]), top*weave*np.clip(.3+l*4.2, .25, 1.5)).clip(0, 1)  # the tie and the cuffs stay
    if suit == 'male_worksuit01': white = d.min(-1, keepdims=True) > .7; return np.where(white, top*knit, np.where(d[..., 2:] > d[..., :1]*1.25, leg*weave*np.clip(.2+l*1.7, .3, 1.6), d*.5)).clip(0, 1)
    if suit == 'female_elegantsuit01': skirt = ((y < .56) & (x < .79) & ((x < .775) | (y < .2)))[..., None]; return np.where(skirt, leg*weave, top*knit*np.clip(.55+l*1.5, .5, 1.3)).clip(0, 1)
    if suit == 'male_casualsuit01': jeans = (x > .34) & (x < .71); shoe = (x < .32) & (y < .28) | (x > .71) & (y < .2); return np.where(shoe[..., None], d*.6, np.where(jeans[..., None], leg*weave*np.clip(.3+l*3, .3, 1.7), top*knit*np.clip(.35+l*2.6, .4, 1.5))).clip(0, 1)
    if suit == 'female_casualsuit02': jeans = (y > .4) & (x < .76)
    if suit == 'male_casualsuit03': jeans = (y < .59) & (x > .06) & (x < .83) & ~red[..., 0] & ((x < .45) | (y < .58)); other = stripe
    elif suit == 'male_casualsuit05': jeans = (y > .55) & (x < .6); other = np.where(red | (d[..., :1] > .3), stripe, top*knit*np.clip(l/.3, .5, 1.5))
    elif suit == 'female_casualsuit02': other = top*knit
    elif suit.startswith('female'): jeans = (y > .425) & (x < .74); other = top*knit
    else: jeans = (y > .41) & (x < .8 if suit != 'male_casualsuit02' else x < .775); other = top*knit
    legs = leg*knit if 'sport' in suit else leg*weave*np.clip(.25+l*1.9, .3, 1.7); return np.where(jeans[..., None], legs, other).clip(0, 1)
def places(P, F, U, N):
    """For every point of a picture, the place on the body it covers."""
    out = np.full((N, N, 3), np.nan, np.float32)
    for f in F:
        for k in range(1, len(f)-1):
            t = [f[0], f[k], f[k+1]]; u = np.array([U[b] for _, b in t])*N; q = np.array([P[a] for a, _ in t]); lo = np.maximum(np.floor(u.min(0)-1), 0).astype(int); hi = np.minimum(np.ceil(u.max(0)+1), N-1).astype(int)
            if (hi < lo).any(): continue
            X, Y = np.meshgrid(np.arange(lo[0], hi[0]+1)+.5, np.arange(lo[1], hi[1]+1)+.5); e, g = u[1]-u[0], u[2]-u[0]; D = e[0]*g[1]-e[1]*g[0]
            if abs(D) < 1e-9: continue
            a = ((X-u[0, 0])*g[1]-(Y-u[0, 1])*g[0])/D; b = (e[0]*(Y-u[0, 1])-e[1]*(X-u[0, 0]))/D; m = (a > -.12) & (b > -.12) & (a+b < 1.12); o = out[lo[1]:hi[1]+1, lo[0]:hi[0]+1]; o[m] = (q[0]+a[..., None]*(q[1]-q[0])+b[..., None]*(q[2]-q[0]))[m]
    return out
def vest(J, meshes):
    """A chest rig with a plate, straps and three magazine pouches, shaped around this person's clothes."""
    from mathutils.bvhtree import BVHTree
    P = []; T = []
    for p, ix in meshes: T += (ix.reshape(-1, 3)+sum(map(len, P))).tolist(); P.append(p)
    P = np.concatenate(P); bv = BVHTree.FromPolygons(P.tolist(), T); c = J[BONES.index('Spine2')]; sh = J[BONES.index('LeftArm')]; lo = J[BONES.index('Spine1')][1]-.55; hi = sh[1]-.5; V = []; F = []; U = []; off = .1
    def hit(o, d, r): h = bv.ray_cast(o, d, r); return np.array(h[0]) if h[0] is not None else None
    def grid(pts, uv):
        n = len(V); h, w = pts.shape[:2]; V.extend(pts.reshape(-1, 3)); U.extend(uv.reshape(-1, 2)); F.extend([[n+i*w+j, n+i*w+j+1, n+i*w+w+j+1, n+i*w+w+j] for i in range(h-1) for j in range(w-1)])
    def wrap(a0, a1, w, y0, y1, h, o):
        G = np.zeros((h, w, 3)); uv = np.zeros((h, w, 2))
        for i in range(h):
            for j in range(w):
                a = a0+(a1-a0)*j/(w-1); y = y0+(y1-y0)*i/(h-1); d = np.array([np.sin(a), 0, np.cos(a)]); far = np.array([0, y, c[2]])+d*(2.05 if abs(d[0]) > .62 else 3); p = hit(far, -d, 5); r = np.dot(p-[0, y, c[2]], d) if p is not None else 1.2; G[i, j] = [d[0], y, r+o]; uv[i, j] = [a/6.283+.5, 1-i/(h-1)]
        r = G[..., 2]
        for _ in range(3): q = np.pad(r, 1, 'edge'); r = np.maximum(r, (q[1:-1, 2:]+q[1:-1, :-2]+q[2:, 1:-1]+q[:-2, 1:-1])/4)
        a = a0+(a1-a0)*np.arange(w)/(w-1); return np.stack([np.sin(a)[None]*r, G[..., 1], c[2]+np.cos(a)[None]*r], -1), uv
    grid(*wrap(-np.pi, np.pi, 29, lo+.35, lo+1.35, 4, off)); fr, u = wrap(-.72, .72, 9, lo, hi, 8, off+.12); grid(fr, u); ba, u = wrap(np.pi-.75, np.pi+.75, 9, lo, hi+.25, 8, off+.1); grid(ba, u % 1)
    for sx in (-1, 1):
        x = sx*sh[0]*.56; pts = []; a = fr[-1, 4+sx*3 if 0 <= 4+sx*3 < 9 else 4]; b = ba[-1, 4-sx*3]
        for t in np.linspace(0, 1, 7):
            z = a[2]+(b[2]-a[2])*t; p = hit(np.array([x, sh[1]+2.5, z]), np.array([0, -1, 0]), 4); y = p[1]+off if p is not None else a[1]; y = max(y, a[1]+(b[1]-a[1])*t) if 0 < t < 1 else (a if t == 0 else b)[1]; pts.append([[x-.27, y, z], [x+.27, y, z]])
        g = np.array(pts); grid(g if sx > 0 else g, np.array([[[t, .02], [t, .1]] for t in np.linspace(.2, .8, 7)]))
    bl.reset(); o = bl.obj('v', V, F); uv = o.data.uv_layers.new(name='uv'); uv.data.foreach_set('uv', np.array([U[i] for f in F for i in f], np.float32).reshape(-1)); bl.mod(o, 'SOLIDIFY', thickness=.1, offset=0); A = [bl.arrays(o, 45)[:3]]
    for i in (-1, 0, 1):
        a = i*.36; j = 4+i*2; m = (fr[1, j]+fr[3, j])/2; R = np.array([[np.cos(a), 0, np.sin(a)], [0, 1, 0], [-np.sin(a), 0, np.cos(a)]])
        bl.reset(); b = bl.box(-.2, -.475, -.15, .2, .475, .15); bl.mod(b, 'BEVEL', width=.05, segments=2); p, n, uu, _ = bl.arrays(b, 45); A.append((p@R.T+m+R@[0, .1, .2], n@R.T, np.column_stack([.4+.2*(p[:, 0]/.4+.5), .2+.6*(p[:, 1]/.95+.5)]).astype(np.float32)))
    return A
def obj(path):
    V = []; U = []; F = []; g = ''
    for s in open(path, errors='ignore'):
        t = s.split()
        if not t: continue
        if t[0] == 'v': V.append([float(x) for x in t[1:4]])
        elif t[0] == 'vt': U.append([float(x) for x in t[1:3]])
        elif t[0] in 'go' and len(t) > 1: g = t[1]
        elif t[0] == 'f': F.append((g, [tuple(int(a or 0)-1 for a in p.split('/')[:2]) for p in t[1:]]))
    return np.array(V), np.array(U), F
def hat(kind, V, F, ey, ez):
    """A knitted cap or a cap with a peak, wrapped around the head it sits on. Gives points, places in the cloth and faces."""
    from mathutils.bvhtree import BVHTree
    use = sorted({a for f in F for a, _ in f}); m = {a: i for i, a in enumerate(use)}; P = V[use]; bv = BVHTree.FromPolygons(P.tolist(), [[m[a] for a, _ in f] for f in F]); up = P[P[:, 1] > ey+.6]; c = np.array([0, ey+.45, (up[:, 2].min()+up[:, 2].max())/2]); A, H = 40, 11; peak = kind == 'cap'; Q = np.zeros((H, A, 3)); T = np.zeros((H, A+1, 2)); an = np.arange(A)/A*2*np.pi-np.pi
    def far(y, t): d = np.array([np.sin(t), 0, np.cos(t)]); h = bv.ray_cast((np.array([0, y, c[2]])+d*4).tolist(), (-d).tolist(), 5)[0]; return np.dot(np.array(h)-[0, y, c[2]], d) if h is not None else 0
    side = np.array([far(ey+.75, t) for t in an]); top = P[:, 1].max(); R = np.zeros((H-1, A)); Y = np.zeros((H-1, A))
    for j, t in enumerate(an):
        y0 = ey+(.5 if peak else .4)-(1-np.cos(t))*(.06 if peak else .1)
        for i in range(H-1): k = i/(H-2); y = y0+(top-.06-y0)*np.sin(k*np.pi/2); Y[i, j] = y; R[i, j] = min(far(y, t), side[j]*(1.03 if np.cos(t) < .45 else 1.4))
    for _ in range(4): R = np.maximum(R, (np.roll(R, 1, 1)+np.roll(R, -1, 1)+2*R)/4)
    k = np.linspace(0, 1, H-1)[:, None]; R = R+(.085 if peak else .07)+(0 if peak else .045*(k < .24)); Y = Y+(.05 if peak else .2)*k**2.2+(.09*k**.5*(1-k)*4*np.clip(np.cos(an), 0, 1) if peak else 0); R = R if peak else R*np.interp(k**.75, [0, .35, .45, .55, .65, .75, .85, .95, 1], [1, 1.02, 1.08, 1.15, 1.2, 1.24, 1.2, 1, .96]); Q = np.stack([np.sin(an)[None]*R, Y, c[2]+np.cos(an)[None]*R], -1).reshape(-1, 3).tolist(); Q.append([0, Y[-1].mean()+(.05 if peak else .07), c[2]]); UV = {}; FF = []; TT = []
    for i in range(H-2):
        for j in range(A): FF.append([i*A+j, i*A+(j+1) % A, (i+1)*A+(j+1) % A, (i+1)*A+j]); TT.append([[j/A, i/H], [(j+1)/A, i/H], [(j+1)/A, (i+1)/H], [j/A, (i+1)/H]])
    for j in range(A): FF.append([(H-2)*A+j, (H-2)*A+(j+1) % A, (H-1)*A]); TT.append([[j/A, (H-2)/H], [(j+1)/A, (H-2)/H], [(j+.5)/A, 1]])
    if peak:
        n = len(Q); a = np.linspace(-.78, .78, 13)
        for r in range(6):
            for t in a: g = max(0, 1-(t/.78)**2)**.5; s = r/5; q = np.interp(t, an, R[0])-.03+s*.78*g; Q.append([np.sin(t)*q, np.interp(t, an, Y[0])+.05-.24*s*g-.45*np.sin(t)**2*(.35+.65*s), c[2]+np.cos(t)*q])
        for r in range(5):
            for j in range(12): FF.append([n+r*13+j, n+r*13+j+1, n+r*13+j+14, n+r*13+j+13]); TT.append([[.4+j/60, r/60], [.4+(j+1)/60, r/60], [.4+(j+1)/60, (r+1)/60], [.4+j/60, (r+1)/60]])
    return np.array(Q), [u for t in TT for u in t], FF
class Human:
    def __init__(s, mh):
        s.mh = mh; s.V, s.U, F = obj(f'{mh}/3dobjs/base.obj'); s.F = [f for g, f in F if g == 'body']; s.cache = {}; s.cube = {}
        for g, f in F:
            if g.startswith('joint'): s.cube.setdefault(g, set()).update(a for a, _ in f)
    def tg(s, n):
        if n not in s.cache:
            p = f'{s.mh}/targets/{n}.target'; a = np.array([[float(x) for x in l.split()] for l in open(p) if l.strip() and l[0] != '#']).reshape(-1, 4) if os.path.exists(p) else np.zeros((0, 4)); s.cache[n] = (a[:, 0].astype(int), a[:, 1:4])
        return s.cache[n]
    def shape(s, q):
        V = s.V.copy(); lerp = lambda v: [('min', max(0, 1-2*v)), ('average', 1-abs(2*v-1)), ('max', max(0, 2*v-1))]; sx = q['sex']
        def add(n, w):
            if w > 1e-4: i, d = s.tg(n); np.add.at(V, i, d*w)
        for age, wa in (('young', 1-q['age']), ('old', q['age'])):
            for r, wr in q['race'].items(): add(f'macrodetails/{r}-{sx}-{age}', wa*wr)
            for m, wm in lerp(q['muscle']):
                for w, ww in lerp(q['weight']):
                    add(f'macrodetails/universal-{sx}-{age}-{m}muscle-{w}weight', wa*wm*ww)
                    for h, wh in (('minheight', max(0, 1-2*q['height'])), ('maxheight', max(0, 2*q['height']-1))): add(f'macrodetails/height/{sx}-{age}-{m}muscle-{w}weight-{h}', wa*wm*ww*wh)
        r = np.random.default_rng(q['seed']); T = [('nose/nose-scale-vert', 'incr', 'decr'), ('nose/nose-hump', 'incr', 'decr'), ('nose/nose-scale-horiz', 'incr', 'decr'), ('nose/nose-width1', 'incr', 'decr'), ('chin/chin-width', 'incr', 'decr'), ('chin/chin-prominent', 'incr', 'decr'), ('chin/chin-height', 'incr', 'decr'), ('mouth/mouth-scale-horiz', 'incr', 'decr'), ('head/head-fat', 'incr', 'decr'), ('head/head-scale-horiz', 'incr', 'decr'), ('forehead/forehead-scale-vert', 'incr', 'decr')]
        if q.get('mask') or q.get('kit'): [add(f'ears/{e}-ear-{t}-decr', 1) for e in 'lr' for t in ('scale', 'wing')]
        for n, a, b in T: v = r.uniform(-.55, .55); add(f'{n}-{a if v > 0 else b}', abs(v))
        for n in ('cheek/%s-cheek-bones', 'cheek/%s-cheek-volume', 'eyes/%s-eye-scale'):
            v = r.uniform(-.4, .5)
            for side in 'lr': add(n % side+('-incr' if v > 0 else '-decr'), abs(v))
        b = V[sorted({a for f in s.F for a, _ in f})][:, 1]; return V*q['tall']*10/(b.max()-b.min())
def fit(path, V):
    """Places clothes, hair or eyes on a body. Also gives the body corners each one follows, for the bone weights."""
    d = os.path.dirname(path); name = None; sc = [None]*3; W = []; dele = set(); mode = ''
    for l in open(path, errors='ignore'):
        t = l.split()
        if not t or t[0] == '#': continue
        if t[0] == 'obj_file': name = t[1]
        elif t[0][1:] == '_scale' and t[0][0] in 'xyz': a, b, r = int(t[1]), int(t[2]), float(t[3]); i = 'xyz'.index(t[0][0]); sc[i] = abs(V[a, i]-V[b, i])/r
        elif t[0] == 'verts': mode = 'v'
        elif t[0] == 'delete_verts': mode = 'd'; t = t[1:]
        elif t[0] == 'weights': mode = ''
        if mode == 'v' and re.match(r'^-?\d', t[0]): W.append(([int(t[0])]*3, [1, 0, 0], [0, 0, 0]) if len(t) == 1 else ([int(x) for x in t[:3]], [float(x) for x in t[3:6]], [float(x) for x in (t[6:9] or (0, 0, 0))]))
        if mode == 'd':
            for a, b, c in re.findall(r'(\d+)(\s*-\s*(\d+))?', ' '.join(t)): dele.update(range(int(a), int(c or a)+1))
    I = np.array([w[0] for w in W]); B = np.array([w[1] for w in W]); O = np.array([w[2] for w in W])*np.array([x or 1 for x in sc]); P = (V[I]*B[..., None]).sum(1)+O; _, U, F = obj(f'{d}/{name}'); return P, U, [f for g, f in F], I, B, dele
def main(mh, data, rigs, tex, out, part, parts):
    os.makedirs(out, exist_ok=True); H = Human(mh); rig = json.load(open(f'{rigs}/rig.mixamo.json'))['bones']; ww = json.load(open(f'{rigs}/weights.mixamo.json'))['weights']; BW = np.zeros((len(H.V), len(BONES)))
    for n, L_ in ww.items():
        for i, w in L_: BW[i, bone(n)] += w
    BW /= np.maximum(BW.sum(1, keepdims=True), 1e-9)
    for key in list(LOOKS)[int(part)::int(parts)]:
        q = LOOKS[key]; V = H.shape(q); at = lambda e: V[e['vertex_indices'] if e['strategy'] == 'MEAN' else list(H.cube[e['cube_name']])].mean(0); J = np.zeros((len(BONES), 3)); cnt = np.zeros(len(BONES))
        for n, b in rig.items():
            k = bone(n); m = re.match(r'.*Hand(Index|Middle|Ring|Pinky)(\d)', n)
            if m and m[2] == '3': continue
            if 'Thumb' in n and not n.endswith('1'): continue
            J[k] += at(b['head']); cnt[k] += 1
        J /= cnt[:, None]; tips = {n.split(':')[1]: at(b['tail']) for n, b in rig.items() if n.split(':')[1] in ('Head', 'LeftToeBase', 'RightToeBase', 'LeftHandMiddle3', 'RightHandMiddle3')}; feet = V[[f[0][0] for f in H.F]][:, 1].min()
        parts_ = [('skin', V, H.U, H.F, None, None, set())]; dele = set()
        def add(kind, path):
            P, U, F, I, B, d = fit(path, V)
            if kind == 'shoe' and q.get('tuck'):
                for s in ('Left', 'Right'): a = J[BONES.index(s+'Foot')]; b = J[BONES.index(s+'Leg')]; near = (P[:, 0]*a[0] > 0) & (P[:, 1] > a[1]); t = ((P[near, 1]-a[1])/(b[1]-a[1]))[:, None]; c = a+(b-a)*t; P[near] = np.where([True, False, True], c+(P[near]-c)*(1-.45*np.clip(t*7, 0, 1)), P[near])
            parts_.append((kind, P, U, F, I, B, d)); dele.update(d); return os.path.dirname(path)
        one = lambda g: sorted(glob.glob(g))[0]
        suit = add('suit', one(f'{data}/clothes/{q["suit"]}/*.mhclo')); shoe = add('shoe', one(f'{data}/clothes/{q["shoes"]}/*.mhclo')) if q['shoes'] else None; add('eye', f'{data}/eyes/low-poly/low-poly.mhclo'); hair = add('hair', one(f'{data}/hair/{q["hair"]}/*.mhclo')) if q['hair'] else None; brow = add('brow', one(f'{data}/eyebrows/{q["brow"]}/*.mhclo')); lash = add('lash', f'{data}/eyelashes/eyelashes01/eyelashes01.mhclo')
        # One 2048 picture holds everything this person wears.
        N = 2048; col = np.full((N, N, 3), .3, np.float32); al = np.full((N, N), .8, np.float32); nor = np.full((N, N, 2), .5, np.float32)
        def paste(src, x, y, s, box=None, tint=None, rough=.8, alpha=False, ao=None, nm=None, y2=None):
            h = y2 or s; im = Image.open(src); im = im.convert('RGBA'); c = box and tuple(int(v*im.size[i % 2]) for i, v in enumerate(box)); im = (im.crop(c) if c else im).resize((s, h), Image.LANCZOS); a = np.asarray(im).astype(np.float32)/255; d = a[..., :3]
            if ao and os.path.exists(ao): m = Image.open(ao).convert('L'); m = (m.crop(c) if c else m).resize((s, h)); d = d*(.35+.65*np.asarray(m).astype(np.float32)[..., None]/255)
            if tint: d = d*np.array(tint)
            col[y:y+h, x:x+s] = d; al[y:y+h, x:x+s] = a[..., 3] if alpha else rough
            if nm and os.path.exists(nm): m = Image.open(nm).convert('RGB'); m = (m.crop(c) if c else m).resize((s, h)); nor[y:y+h, x:x+s] = np.asarray(m).astype(np.float32)[..., :2]/255
        skin = [p for p in sorted(glob.glob(f'{data}/skins/{q["skin"]}/*diffuse*'))][0]; headv = BW[:, BONES.index('Head')]+BW[:, BONES.index('Neck')]*.6 > .5; hf = [f for f in H.F if all(headv[a] for a, _ in f)]; hu = np.array([H.U[b] for f in hf for _, b in f]); lo, hi = hu.min(0)-.004, hu.max(0)+.004; hb = (lo[0], 1-hi[1], hi[0], 1-lo[1])
        paste(skin, 0, 0, 1024, hb, rough=.52, tint=q.get('tone')); paste(skin, 0, 1024, 1024, rough=.58, tint=q.get('tone')); f = lambda d, e: (glob.glob(f'{d}/*_{e}.png') or [''])[0]
        paste(f(suit, 'ao') or f(suit, 'diffuse'), 1024, 0, 1024, rough=.88, nm=f(suit, 'normal')); col[:1024, 1024:] = dress(f(suit, 'diffuse'), q['suit'], q, tex)*(.3+.7*col[:1024, 1024:])
        if shoe: paste(f(shoe, 'diffuse'), 1536, 1024, 512, rough=.6, tint=(.7, .7, .7), nm=f(shoe, 'normal'))
        paste(f'{data}/eyes/materials/{q["eye"]}_eye.png', 1024, 1536, 256, rough=.12)
        ht = 1280 if q.get('kit') else 1024; hh = 256 if q.get('kit') else 512  # your own team has the cloth of the hats in the upper half
        if hair: paste(f(hair, 'diffuse'), 1024, ht, 512, alpha=True, tint=q['hairc'], y2=hh)
        paste(one(f'{brow}/*.png'), 1280, 1536, 256, alpha=True); paste(one(f'{lash}/*.png'), 1536, 1536, 256, alpha=True)
        rect = {'suit': (1024, 0, 1024), 'shoe': (1536, 1024, 512), 'eye': (1024, 1536, 256), 'hair': (1024, ht, 512, hh), 'brow': (1280, 1536, 256), 'lash': (1536, 1536, 256)}
        groups = {0: [], 1: []}; budget = {'skin': 4200, 'suit': 5200, 'shoe': 1300, 'eye': 400, 'hair': 3200, 'brow': 300, 'lash': 300}
        for kind, P, U, F, I, B, d in parts_:
            if kind == 'skin':  # nothing under the clothes, and what is left near them sinks in a little
                from mathutils.bvhtree import BVHTree
                waist = lambda f: q.get('under') and abs(P[f[0][0]][0]) < 2 and -1.6 < P[f[0][0]][1]-J[0][1] < 1; F = [f for f in F if waist(f) or not all(a in dele for a, _ in f)]; QV = []; QF = []; P = P.copy()
                for k2, P2, _, F2, _, _, _ in parts_:
                    if k2 in ('suit', 'shoe'): QF += [[a+len(QV) for a, _ in f] for f in F2]; QV += P2.tolist()
                bv = BVHTree.FromPolygons(QV, QF); nn = np.zeros_like(P)
                for f in H.F: a = [i for i, _ in f]; nn[a] += np.cross(P[a[1]]-P[a[0]], P[a[2]]-P[a[0]])
                nn /= np.maximum(np.linalg.norm(nn, axis=1, keepdims=True), 1e-9); cov = {a: bv.ray_cast((P[a]-nn[a]*.12).tolist(), nn[a].tolist(), .62)[0] is not None for a in {a for f in F for a, _ in f}}; F = [f for f in F if waist(f) or not all(cov[a] and not headv[a] for a, _ in f)]
                for a, c in cov.items():
                    if c and not headv[a]: P[a] = P[a]-nn[a]*.09
            used = sorted({a for f in F for a, _ in f}); m = {a: i for i, a in enumerate(used)}; bl.reset(); o = bl.obj('o', P[used], [[m[a] for a, _ in f] for f in F]); uv = o.data.uv_layers.new(name='uv'); W = BW[used] if I is None else (BW[I[used]]*np.maximum(B[used], 0)[..., None]).sum(1); uu = np.array([U[b] for f in F for _, b in f], np.float32); uv.data.foreach_set('uv', uu.reshape(-1)); me = o.data; hd = np.array([kind == 'skin' and all(headv[a] for a, _ in f) for f in F]); me.materials.append(None); me.materials.append(None); me.polygons.foreach_set('material_index', hd.astype(np.int32))
            t = sum(len(f)-2 for f in F); bpy.context.view_layer.objects.active = o
            if t > budget[kind]*1.1: bl.mod(o, 'DECIMATE', ratio=budget[kind]/t, use_collapse_triangulate=True)
            p, n, u, mi = bl.arrays(o, 180); u = u.copy(); u[:, 1] = 1-u[:, 1]
            if kind == 'skin': u = np.where(mi[:, None] > 0, (u-[hb[0], hb[1]])/[hb[2]-hb[0], hb[3]-hb[1]]*.5, u*.5+[0, .5])
            else: x, y, s, *s2 = rect[kind]; u = (u % 1.0001)*np.array([s, *(s2 or [s])])/N+np.array([x, y])/N
            kd = KDTree(len(used))
            for i, a in enumerate(P[used]): kd.insert(a, i)
            kd.balance(); ix, (p, n, u) = bl.weld(p, n, u); w = np.zeros((len(p), len(BONES)))
            for i, a in enumerate(p):
                r = kd.find_n(a, 3); g = np.array([1/(d_+1e-4) for _, _, d_ in r]); g /= g.sum()
                for (c, j, _), e in zip(r, g): w[i] += W[j]*e
            if kind in ('hair', 'brow', 'lash', 'eye'): w[:] = 0; w[:, BONES.index('Head')] = 1
            if kind == 'hair' and q['hair'] == 'long01': t = np.clip((J[BONES.index('Head')][1]-p[:, 1])/1.3, 0, 1); w[:, BONES.index('Head')] = 1-t; w[:, BONES.index('Spine2')] = t  # what hangs over the shoulders stays there
            groups[1 if kind in ('hair', 'brow', 'lash') else 0].append((p, n, u, w, ix, 'hair' if kind == 'hair' else 'base')); print('  ', key, kind, t, '->', len(ix)//3, flush=True)
        if q.get('kit'):  # one of yours: uniform, gloves and everything that is strapped on
            pic = lambda d, e: (glob.glob(f'{d}/*_{e}.png') or [''])[0]; SP, SU, SF = parts_[1][1:4]; at_ = places(SP, SF, np.column_stack([SU[:, 0], 1-SU[:, 1]]), 1024); bad = np.isnan(at_[..., 0]); cloth = K.GREY*tile(tex, 'denim_fabric', 170)**.6; ao = np.asarray(Image.open(pic(suit, 'ao') or pic(suit, 'diffuse')).convert('L').resize((1024, 1024), Image.LANCZOS)).astype(np.float32)[..., None]/255; col[:1024, 1024:] = np.where(bad[..., None], .1, cloth*(.45+.55*ao)); al[:1024, 1024:] = .92; hh = K.folds(np.nan_to_num(at_), 0); gy, gx = np.gradient(hh*(~bad)); edge = bad | np.roll(bad, 1, 0) | np.roll(bad, 1, 1) | np.roll(bad, -1, 0) | np.roll(bad, -1, 1); k3 = np.stack([gx, -gy], -1)*5.5; k3[edge] = 0; nor[:1024, 1024:] = np.clip(nor[:1024, 1024:]+k3.clip(-.33, .33), .08, .92); col[:1024, 1024:] *= (.72+.42*hh)[..., None]; col[1024:1536, 1536:] = col[1024:1536, 1536:].mean(-1, keepdims=True)/.3*K.GREY
            uf = np.column_stack([H.U[:, 0], 1-H.U[:, 1]]); bf = [g for g in H.F if not all(headv[a] for a, _ in g)]; at_ = places(V, bf, uf, 1024); wr = abs(J[BONES.index('LeftHand')][0]); m = np.clip((np.abs(np.nan_to_num(at_[..., 0]))-wr+.42)*14, 0, 1)*(np.nan_to_num(at_[..., 1], nan=-99) > J[0][1]-2.5); gl = K.GREY*tile(tex, 'polar_fleece', 128); col[1024:, :1024] = col[1024:, :1024]*(1-m[..., None])+gl*m[..., None]; al[1024:, :1024] = al[1024:, :1024]*(1-m)+.84*m
            K.paint(col, al, nor, q, lambda n, k: tile(tex, n, k)); hv = V[[a for g in hf for a, _ in g]]; ej = [V[list(H.cube[n])].mean(0) for n in ('joint-l-eye', 'joint-r-eye')]; hx = hv[np.argmax(hv[:, 0])]; eyl = parts_[3][1]; front = hv[np.abs(hv[:, 0]) < .12]; ey0 = float(np.mean([e[1] for e in ej])); low = front[(front[:, 1] < ey0-.7) & (front[:, 2] > ej[0][2])]; mouth = V[list(H.cube['joint-mouth'])].mean(0) if 'joint-mouth' in H.cube else np.array([0, ey0-.75, ej[0][2]+.2]); jt = {'eye': np.array([0, ey0, eyl[:, 2].max()]), 'ear': np.array([hx[0], hx[1], hx[2]]), 'chin': np.array([0, low[:, 1].min() if len(low) else ey0-1.2, low[:, 2].max() if len(low) else ej[0][2]]), 'mouth': np.array([0, mouth[1], front[np.abs(front[:, 1]-mouth[1]) < .2][:, 2].max()]), 'nose': float(front[np.abs(front[:, 1]-ey0+.02) < .1][:, 2].max())}
            big = [g for g in groups[0] if len(g[0]) > 900]; body = np.concatenate([g[0] for g in groups[0]]); bw = np.concatenate([g[3] for g in groups[0]]); BP = np.concatenate([g[0] for g in big]); bi = np.concatenate([g[4]+o for g, o in zip(big, np.cumsum([0]+[len(g[0]) for g in big])[:-1])]); kd = KDTree(len(body))
            for i, a in enumerate(body): kd.insert(a, i)
            kd.balance(); arm = [i for i, b in enumerate(BONES) if 'Arm' in b or 'Shoulder' in b]; tris = 0
            for p, n, u, b, gname in K.kit(J, BONES, BP, bi, hv, q, jt):
                ix, (p, n, u) = bl.weld(p, n, u); w = np.zeros((len(p), len(BONES)))
                if b: w[:, BONES.index(b)] = 1
                else: w = np.array([bw[kd.find(a)[1]] for a in p]); w[:, BONES.index('Spine2')] += w[:, arm].sum(1); w[:, arm] = 0
                groups[0].append((p, n, u, w, ix, gname)); tris += len(ix)//3
            print('  ', key, 'kit', tris, jt, flush=True)
        if q.get('vest'):  # webbing
            A = vest(J, [(g[0], g[4]) for g in groups[0] if len(g[0]) > 900]); y, x = np.mgrid[0:256, 0:512]; web = tile(tex, 'denim_fabric', 128)[:256, :512]*(1-.28*((y % 26) < 3)-.22*((y % 26) < 13)*((x % 34) < 2))[..., None]; col[1792:, 1024:1536] = np.array(q['vest'])*web; al[1792:, 1024:1536] = .9; body = np.concatenate([g[0] for g in groups[0]]); bw = np.concatenate([g[3] for g in groups[0]]); kd = KDTree(len(body))
            for i, a in enumerate(body): kd.insert(a, i)
            kd.balance()
            for p, n, u in A:
                ix, (p, n, u) = bl.weld(p, n, u); w = np.array([bw[kd.find(a)[1]] for a in p]); arm = [i for i, b in enumerate(BONES) if 'Arm' in b or 'Shoulder' in b]; w[:, BONES.index('Spine2')] += w[:, arm].sum(1); w[:, arm] = 0; groups[0].append((p, n, np.clip(u, .003, .997)*[.25, .125]+[.5, .875], w, ix))
        if q.get('mask'):  # a knitted mask over head and neck, eyes left open
            e = parts_[3][1]; ey = e[:, 1].mean(); ez = e[:, 2].max(); y, x = np.mgrid[0:1024, 0:1024]; knit = .05+.02*np.sin(x*1.05)*np.sin(y*.9+(x//3 % 2)*1.6); knit = np.stack([knit, knit, knit*1.1], -1)**.75; uf = np.column_stack([H.U[:, 0], 1-H.U[:, 1]]); bf = [f for f in H.F if not all(headv[a] for a, _ in f) and V[f[0][0]][1] > J[BONES.index('LeftArm')][1]-1]
            for F_, U_, y0, low in ((hf, (uf-[hb[0], hb[1]])/[hb[2]-hb[0], hb[3]-hb[1]], 0, -99), (bf, uf, 1024, J[BONES.index('Neck')][1]-.25)):
                at_ = places(V, F_, U_, 1024); d = np.hypot(at_[..., 0]/.62, np.maximum(np.abs(at_[..., 1]-ey+.02)-.0, 0)/.2); hole = np.where(at_[..., 2] > ez-.45, np.clip((1-d)*9, 0, 1), 0); m = np.where(np.isnan(at_[..., 0]), 1 if y0 == 0 else 0, (1-hole)*np.clip((at_[..., 1]-low)*12, 0, 1)); m[:120] = m[:120] if y0 == 0 else np.max([np.roll(np.maximum.accumulate(m[:120][::-1], 0)[::-1], a, 1) for a in range(-10, 11, 2)], 0); col[y0:y0+1024, :1024] = col[y0:y0+1024, :1024]*(1-m[..., None])+knit*m[..., None]; al[y0:y0+1024, :1024] = al[y0:y0+1024, :1024]*(1-m)+.95*m
        eyes = parts_[3 if shoe else 2][1]; ey = eyes[:, 1].mean(); ez = eyes[:, 2].max(); head_uv = (np.column_stack([H.U[:, 0], 1-H.U[:, 1]])-[hb[0], hb[1]])/[hb[2]-hb[0], hb[3]-hb[1]]
        if q.get('kit') and hair:  # under a hat the sides and the back of the head are cropped hair, not bare skin
            c = q['beard'][1] if q.get('beard') else (.045, .04, .04); at_ = np.nan_to_num(places(V, hf, head_uv, 1024), nan=-99); X, Y, Z = np.abs(at_[..., 0]), at_[..., 1]-ey, ez-at_[..., 2]; hp = V[[a for f_ in hf for a, _ in f_]]; hp = hp[np.abs(hp[:, 1]-ey) < .5]; E = ez-hp[np.argmax(np.abs(hp[:, 0]))][2]; n = np.random.default_rng(q['seed']+5).normal(size=(1024, 1024)); n = (n+np.roll(n, 1, 1)+np.roll(n, 2, 1)+np.roll(n, 3, 1))/2
            line = np.interp(Z, [0, .35, .52, E-.36, E-.22, E-.12, E, E+.2, E+.36, E+.5, 3], [.66, .62, .45, .36, -.12, .3, .42, .34, -.1, -.55, -.75]); m = (np.clip((Y-line+.03*n)*5, 0, 1)*(.8+.08*n)).clip(0, 1)*(at_[..., 0] > -50); m = m[..., None]; col[:1024, :1024] = col[:1024, :1024]*(1-m)+np.array(c)*(1+.2*n[..., None]).clip(.4, 2)*m; al[:1024, :1024] = al[:1024, :1024]*(1-m[..., 0])+.75*m[..., 0]; print('  ', key, 'cropped, ears', round(float(E), 2), flush=True)
        if q.get('beard'):  # short hair on lip, chin and jaw, painted on the skin
            k, c = q['beard']; at_ = np.nan_to_num(places(V, hf, head_uv, 1024), nan=-99); X, Y, Z = np.abs(at_[..., 0]), at_[..., 1]-ey, at_[..., 2]-ez; hp = V[[a for f_ in hf for a, _ in f_]]; mo = .5*(hp[(np.abs(hp[:, 0]) < .12) & (hp[:, 2] > ez-.45)][:, 1].min()-ey); line = mo+.27-.12*np.clip(X/.3, 0, 1)+np.clip(X-.42, 0, 9)*1.5; edge = np.clip((line-Y)*7, 0, 1)*np.clip((Y-mo+.66+.25*np.clip(X-.3, 0, 1))*3.2, 0, 1)*np.clip((Z+1.3)*3, 0, 1); lip = 1-np.clip(1.25-np.hypot(X/.3, (Y-mo)/.085), 0, 1)*1.6; n = np.random.default_rng(q['seed']).normal(size=(1024, 1024)); n = (n+np.roll(n, 1, 0)+np.roll(n, 2, 0)+np.roll(n, 3, 0)+np.roll(n, 4, 0))/5**.5; m = np.clip(edge*np.clip(lip, 0, 1)*k*(.86+.1*n), 0, 1)[..., None]; col[:1024, :1024] = col[:1024, :1024]*(1-m)+np.array(c)*(1+.16*n[..., None]).clip(.4, 2)*m; print('  ', key, 'mouth', round(float(mo), 2), flush=True); al[:1024, :1024] = al[:1024, :1024]*(1-m[..., 0])+.8*m[..., 0]
        if q.get('under'):  # a longer shirt under the short top, painted on the skin
            at_ = np.nan_to_num(places(V, H.F, np.column_stack([H.U[:, 0], 1-H.U[:, 1]]), 1024), nan=-99); m = ((np.abs(at_[..., 0]) < 2) & (at_[..., 1] > J[0][1]-1.6) & (at_[..., 1] < J[BONES.index('Spine2')][1]+1))[..., None]; col[1024:, :1024] = np.where(m, np.array(q['under'])*tile(tex, 'polar_fleece', 160)**.6, col[1024:, :1024]); al[1024:, :1024] = np.where(m[..., 0], .9, al[1024:, :1024])
        if q.get('hat'):
            kind, c = q['hat']; P, UV, F = hat(kind, V, hf, ey, ez); y, x = np.mgrid[0:256, 0:512]; w = .8+.2*np.sin(x*.785)*(.7+.3*np.sin(y*.9)) if kind == 'beanie' else (tile(tex, 'denim_fabric', 128)[:256, :512, 0]*(1-.3*((x % 85) < 2))); col[1792:, 1536:] = np.clip(np.array(c)*w[..., None], 0, 1); al[1792:, 1536:] = .95; bl.reset(); o = bl.obj('hat', P, F); uv = o.data.uv_layers.new(name='uv'); uv.data.foreach_set('uv', np.array(UV, np.float32).reshape(-1)); bl.mod(o, 'SOLIDIFY', thickness=.05, offset=-1); p, n, u = bl.arrays(o, 60)[:3]; ix, (p, n, u) = bl.weld(p, n, u); w = np.zeros((len(p), len(BONES))); w[:, BONES.index('Head')] = 1; groups[0].append((p, n, np.clip(np.column_stack([u[:, 0], 1-u[:, 1]]), .004, .996)*[.25, .125]+[.75, .875], w, ix)); print('  ', key, kind, len(ix)//3, flush=True)
        res = {}
        for g, G in groups.items():
            p = np.concatenate([a[0] for a in G]); n = np.concatenate([a[1] for a in G]); u = np.concatenate([a[2] for a in G]); w = np.concatenate([a[3] for a in G]); o = 0; ii = []
            for a in G: ii.append(a[4]+o); o += len(a[0])
            res[f'g{g}'] = np.array([a[5] if len(a) > 5 else 'base' for a in G]); res[f'c{g}'] = np.array([len(a[4]) for a in G])  # which group each stretch of triangles belongs to
            top = np.argsort(-w, 1)[:, :4]; tw = np.take_along_axis(w, top, 1); tw /= np.maximum(tw.sum(1, keepdims=True), 1e-9); res.update({f'p{g}': (p*.1-[0, feet*.1, 0]).astype(np.float32), f'n{g}': n.astype(np.float32), f'u{g}': u.astype(np.float32), f'b{g}': top.astype(np.uint8), f'w{g}': np.round(tw*255).astype(np.uint8), f'i{g}': np.concatenate(ii).astype(np.uint32)})
        np.savez(f'{out}/{key}.npz', J=J*.1-[0, feet*.1, 0], tips=np.array([tips[k] for k in ('Head', 'LeftToeBase', 'RightToeBase', 'LeftHandMiddle3', 'RightHandMiddle3')])*.1-[0, feet*.1, 0], **res)
        Image.fromarray((np.dstack([col, al]).clip(0, 1)*255+.5).astype(np.uint8), 'RGBA').save(f'{out}/{key}.col.png', compress_level=1); Image.fromarray((np.dstack([nor[..., 0]]*3+[nor[..., 1]]).clip(0, 1)*255+.5).astype(np.uint8), 'RGBA').resize((1024, 1024), Image.BOX).save(f'{out}/{key}.nor.png', compress_level=1); print('@', key, 'tall', round(float((tips['Head'][1]-feet)*.1), 2), 'verts', len(res['p0']), len(res['p1']), 'tris', len(res['i0'])//3, len(res['i1'])//3, flush=True)
if __name__ == '__main__': main(*sys.argv[1:8])
