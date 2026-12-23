"""Furniture made here from scratch: beds, wardrobes, kitchen, bathroom, lamps, television. Front faces -y in Blender, sizes come from the catalogue.
python3 tools/made.py OUT_DIR"""
import sys, os, json, math
sys.path.insert(0, os.path.dirname(__file__))
import bl, bpy, numpy as np
from bl import box, lathe, extrude, tube, obj, cut, move, mod
from mathutils import Vector
from mathutils.bvhtree import BVHTree
SIZE = json.load(open(os.path.join(os.path.dirname(__file__), 'sizes.json')))
WHITE = (.78, .77, .74); CREAM = (.7, .66, .57); CHROME = (.75, .76, .78); DARK = (.05, .05, .055); OAK = (.42, .27, .15); WALNUT = (.2, .115, .06); PINE = (.58, .4, .22)
def T(o, rough=1., metal=0., glow=0.): o['r'], o['m'], o['g'] = rough, metal, glow; return o
def grid(fn, nu, nv, mat, tint):
    v = [fn(i/nu, j/nv) for i in range(nu+1) for j in range(nv+1)]; f = [(i*(nv+1)+j, (i+1)*(nv+1)+j, (i+1)*(nv+1)+j+1, i*(nv+1)+j+1) for i in range(nu) for j in range(nv)]; return obj('g', v, f, mat, tint)
def wob(x, y, s): return (math.sin(x*7.1+s)*math.sin(y*5.3+s*2.1)+.6*math.sin(x*13.7-y*9.1+s*1.7)+.35*math.sin(x*23+y*19+s*3))/1.95
def pillow(x, y, z, w, d, h, tint, s, tilt=0.):
    def f(sg):
        def g(u, v):
            a, b = u*2-1, v*2-1; e = max(0, (1-abs(a)**2.6)*(1-abs(b)**2.6))**.42; pin = 1-.06*(1-abs(a)**4)*abs(b)**3-.06*(1-abs(b)**4)*abs(a)**3; return (x+a*w/2*pin, y+b*d/2*pin, z+sg*(e*h/2+.012*e*wob(a, b, s)))
        return grid(g, 14, 10, 'linen', tint)
    a, b = f(1), f(-1); b.data.flip_normals()
    for o in (a, b): move(o, x=0); o.data.transform(bl.Matrix.Translation((x, y, z)) @ bl.Matrix.Rotation(tilt, 4, 'X') @ bl.Matrix.Translation((-x, -y, -z)))
    return [a, b]
def bed(w, d, h, seat, tint, sheet, wood, two, s):
    o = [box(-w/2, d/2-.07, .02, w/2, d/2, h, 'cord' if two else 'oak', wood if not two else (.34, .33, .32), .02, 3), box(-w/2+.03, -d/2+.02, .1, w/2-.03, d/2-.06, .3, 'oak' if not two else 'cord', wood if not two else (.34, .33, .32), .012), box(-w/2+.045, -d/2+.04, .3, w/2-.045, d/2-.075, seat-.06, 'linen', sheet, .05, 3)]
    for x in (-1, 1):
        for y in (-1, 1): o.append(box(x*(w/2-.1)-.025, y*(d/2-.12)-.025, 0, x*(w/2-.1)+.025, y*(d/2-.12)+.025, .11, 'oak', wood))
    if two:
        for i in range(1, 6): o.append(box(-w/2+w*i/6-.004, d/2-.074, seat, -w/2+w*i/6+.004, d/2-.068, h-.03, 'cord', (.2, .2, .2)))
    top = seat-.035; hang = .24; W = w/2+.012; y0 = -d/2-.012; y1 = d/2-.62; L = W*2+hang*2
    def f(u, v):
        t = u*L-hang; y = y1+(y0-hang-y1)*v; over = 0; x = -W+min(max(t, 0), 2*W); z = top
        if t < 0: over = -t
        if t > 2*W: over = t-2*W
        yo = max(0, y0-y); n = wob(u*3.1, v*2.6, s)
        if over > 0: a = min(1, over/.05); z -= over*.98-.012*a; x += math.copysign(.02+.03*math.sin(y*11+s+math.sin(y*5)*1.5)*min(1, over/.18), x)
        if yo > 0: a = min(1, yo/.05); z -= yo*.98 if over == 0 else yo*.2; y = y0-(.02+.028*math.sin(x*12+s)*min(1, yo/.18))
        if over == 0 and yo == 0: z += .017*n+.012+.02*math.exp(-((v-.03)/.05)**2)
        return (x, y, z)
    q = grid(f, 44, 40, 'linen', tint); mod(q, 'SOLIDIFY', thickness=.022, offset=1); o.append(q)
    n = 2 if two else 1
    for i in range(n): o += pillow((i-(n-1)/2)*w/2*(.98 if two else 0), d/2-.3, seat+.045, .66 if two else .62, .42, .17, sheet, s+i*3.3, .22)
    return o
def cupboard_doors(x0, x1, z0, z1, y, n, mat, tint, knob, gap=.004):
    o = []; w = (x1-x0)/n
    for i in range(n):
        a, b = x0+i*w+gap, x0+(i+1)*w-gap; o.append(box(a, y-.02, z0, b, y, z1, mat, tint, .002, 1)); m = min(.075, (b-a)*.18); fr = .008
        for c in [(a, z0, b, z0+m), (a, z1-m, b, z1), (a, z0+m, a+m, z1-m), (b-m, z0+m, b, z1-m)]: o.append(box(c[0], y-.02-fr, c[1], c[2], y-.019, c[3], mat, tint, .003, 1))
        if knob: kx = (b-m*.5 if i % 2 == 0 and n > 1 else a+m*.5); zc = knob; o.append(T(tube([(kx, y-.028, zc-.07), (kx, y-.052, zc-.06), (kx, y-.052, zc+.06), (kx, y-.028, zc+.07)], .005, 8, 'metal', CHROME), .7, 1))
    return o
def wardrobe(w, d, h, n, mat, tint):
    return [box(-w/2+.02, -d/2+.03, .07, w/2-.02, d/2, h-.05, mat, tint), box(-w/2+.03, -d/2+.05, 0, w/2-.03, d/2, .08, mat, tuple(c*.7 for c in tint)), box(-w/2, -d/2, h-.06, w/2, d/2, h, mat, tint, .012), box(-w/2+.01, -d/2+.012, h-.09, w/2-.01, d/2, h-.055, mat, tint, .008)]+cupboard_doors(-w/2+.024, w/2-.024, .1, h-.1, -d/2+.032, n, mat, tint, 1.0)
CAB = (.64, .66, .62); WORK = (.12, .115, .11)
def unit(w, d, kind='door'):
    t = .038; o = [box(-w/2+.001, -d/2+.03, .1, w/2-.001, d/2, .9-t, 'paint', CAB), box(-w/2, -d/2+.075, 0, w/2, -d/2+.09, .1, 'paint', DARK)]
    if kind != 'sink': o.append(T(box(-w/2, -d/2, .9-t, w/2, d/2, .9, 'terrazzo', (.3, .29, .28), .004), .5))
    if kind == 'door': o += [box(-w/2+.004, -d/2+.01, .705, w/2-.004, -d/2+.03, .9-t-.006, 'paint', CAB, .002, 1)]+cupboard_doors(-w/2, w/2, .106, .698, -d/2+.03, 1, 'paint', CAB, .62)+[T(tube([(-.07, -d/2+.01, .78), (-.06, -d/2-.018, .78), (.06, -d/2-.018, .78), (.07, -d/2+.01, .78)], .005, 8, 'metal', CHROME), .7, 1)]
    return o
def ell(rx, ry, cx, cy, z, n=28, sq=2.0): return [(cx+rx*math.copysign(abs(math.cos(a))**(2/sq), math.cos(a)), cy+ry*math.copysign(abs(math.sin(a))**(2/sq), math.sin(a)), z) for a in [2*math.pi*i/n for i in range(n)]]
def loft(rings, mat, tint, caps=(True, True)):
    n = len(rings[0]); v = [p for r in rings for p in r]; f = [(i*n+k, i*n+(k+1) % n, (i+1)*n+(k+1) % n, (i+1)*n+k) for i in range(len(rings)-1) for k in range(n)]
    if caps[0]: f.append(tuple(range(n))[::-1])
    if caps[1]: f.append(tuple((len(rings)-1)*n+k for k in range(n)))
    return obj('loft', v, f, mat, tint)
def tap(x, y, z, r=.011, reach=.13, up=.19): return [T(tube([(x, y, z), (x, y, z+up*.75), (x, y-reach*.18, z+up*.95), (x, y-reach*.5, z+up), (x, y-reach*.85, z+up*.94), (x, y-reach, z+up*.75)], r, 10, 'metal', CHROME), .35, 1), T(lathe([(.024, 0), (.024, .012), (.014, .016), (.014, .02)], 16, 'metal', CHROME, (x, y, z)), .35, 1), T(tube([(x+.012, y, z+.05), (x+.06, y-.01, z+.062)], .006, 8, 'metal', CHROME), .35, 1)]
def M(k):
    w, d, h = SIZE[k]
    if k == 'bed_double': return bed(w, d, h, .58, (.62, .6, .56), (.8, .79, .76), WALNUT, True, 1.3)
    if k == 'bed_single': return bed(w, d, h, .55, (.3, .37, .46), (.76, .76, .74), PINE, False, 4.1)
    if k == 'wardrobe': return wardrobe(w, d, h, 2, 'oak', OAK)
    if k == 'wardrobe_s': return wardrobe(w, d, h, 2, 'paint', CREAM)
    if k == 'tv': return [T(box(-w/2, -.03, .075, w/2, .015, h, 'smooth', DARK, .004), .6), T(obj('scr', [(-w/2+.012, -.0305, .097), (w/2-.012, -.0305, .097), (w/2-.012, -.0305, h-.012), (-w/2+.012, -.0305, h-.012)], [(0, 1, 2, 3)], 'smooth', (.02, .022, .026)), .12, 0, 1), box(-.3, .015, .2, .3, .05, .6, 'smooth', DARK, .01), T(box(-.05, -.005, .015, .05, .02, .1, 'smooth', DARK), .6), T(extrude([(-.26, -d/2), (.26, -d/2), (.22, d/2-.04), (-.22, d/2-.04)], 0, .014, 'xy', 'smooth', DARK, .004), .5)]
    if k == 'counter': return unit(w, d)
    if k == 'sink':
        a = unit(w, d, 'sink')+cupboard_doors(-w/2, w/2, .106, .84, -d/2+.03, 2, 'paint', CAB, .74); t = .038; x0, x1, y0, y1 = -.36, .12, -d/2+.1, d/2-.12
        for c in [(-w/2, -d/2, w/2, y0), (-w/2, y1, w/2, d/2), (-w/2, y0, x0, y1), (x1, y0, w/2, y1)]: a.append(T(box(c[0], c[1], .9-t, c[2], c[3], .9, 'terrazzo', (.3, .29, .28)), .5))
        rim = [ell((x1-x0)/2+e, (y1-y0)/2+e, (x0+x1)/2, (y0+y1)/2, z, 32, s) for e, z, s in [(.02, .902, 12), (.012, .908, 12), (-.004, .905, 12), (-.012, .88, 10), (-.02, .76, 8), (-.05, .735, 6), (-.16, .73, 3)]]
        b = T(loft(rim, 'metal', CHROME, (False, True)), .8, 1); a += [b]; a += [T(box(.17, y0+.01+i*.055, .9, .46, y0+.025+i*.055, .905, 'metal', CHROME, .002, 1), .8, 1) for i in range(7)]; return a+tap((x0+x1)/2, d/2-.07, .9, .011, .2, .24)
    if k == 'wallunit': return [box(-w/2+.001, -d/2+.022, 0, w/2-.001, d/2, h, 'paint', CAB)]+cupboard_doors(-w/2, w/2, .004, h-.004, -d/2+.022, 1, 'paint', CAB, .14)
    if k == 'fridge': return [box(-w/2, -d/2+.06, .03, w/2, d/2, h, 'paint', WHITE, .012, 3), box(-w/2+.02, -d/2+.08, 0, w/2-.02, d/2-.03, .04, 'smooth', DARK)]+[T(box(-w/2, -d/2, a, w/2, -d/2+.055, b, 'paint', WHITE, .018, 4), .7) for a, b in [(.06, .66), (.668, h)]]+[T(tube([(w/2-.06, -d/2, a), (w/2-.06, -d/2-.0, a+.01), (w/2-.06, -d/2-.03, a+.03), (w/2-.06, -d/2-.03, b-.03), (w/2-.06, -d/2, b)], .009, 8, 'metal', CHROME), .7, 1) for a, b in [(.4, .62), (.72, 1.12)]]+[T(box(-.2, -d/2-.002, 1.55, -.08, -d/2+.01, 1.572, 'metal', CHROME), .6, 1)]
    if k == 'washer':
        y = -d/2+.035; o = [box(-w/2, y, .02, w/2, d/2, h, 'paint', WHITE, .008), box(-w/2+.02, y+.03, 0, w/2-.02, d/2-.03, .03, 'smooth', DARK), T(box(-w/2+.015, y-.004, h-.13, w/2-.015, y+.002, h-.02, 'smooth', (.6, .6, .59), .002, 1), .8), box(-w/2+.03, y-.008, h-.12, -w/2+.2, y, h-.03, 'smooth', (.66, .66, .65), .004)]
        o += [T(move(lathe([(.215, 0), (.215, .02), (.2, .032), (.165, .034), (.155, .02)], 40, 'smooth', (.55, .55, .55)), 0, y, .4, rx=math.pi/2), .7), T(move(lathe([(0, .045), (.08, .04), (.13, .028), (.157, .012)], 32, 'smooth', (.03, .035, .04)), 0, y, .4, rx=math.pi/2), .12), T(move(lathe([(.034, 0), (.03, .022), (0, .024)], 24, 'metal', CHROME), .05, y, h-.075, rx=math.pi/2), .8, 1)]
        return o+[T(box(.12, y-.006, h-.095, .23, y, h-.055, 'smooth', (.02, .03, .03)), .2), box(.19, y-.03, .36, .225, y-.005, .44, 'smooth', (.4, .4, .4), .006)]
    if k == 'toilet':
        C = (.8, .8, .79); f = -d/2; o = [T(loft([ell(.1, .15, 0, .02, 0, 30, 2.6), ell(.095, .145, 0, .02, .1, 30, 2.6), ell(.11, .19, 0, -.03, .22, 30, 2.3), ell(.17, .235, 0, -.08, .33, 30, 2.2), ell(.183, .245, 0, -.085, .385, 30, 2.2)], 'smooth', C, (True, True)), .25)]
        o += [T(loft([ell(.187, .235, 0, -.095, .387, 30, 2.2), ell(.19, .238, 0, -.095, .395, 30, 2.2), ell(.187, .235, 0, -.095, .418, 30, 2.2), ell(.12, .16, 0, -.095, .424, 30, 2.2)], 'smooth', (.84, .84, .83)), .3)]; b = d/2
        return o+[T(box(-w/2+.005, b-.18, .385, w/2-.005, b-.005, h-.03, 'smooth', C, .025, 4), .25), T(box(-w/2, b-.19, h-.032, w/2, b, h, 'smooth', C, .012, 3), .25), T(lathe([(.022, 0), (.022, .008), (0, .01)], 18, 'metal', CHROME, (0, b-.09, h)), .4, 1), box(-.09, b-.22, .1, .09, b-.02, .39, 'smooth', C, .03, 3)]
    if k == 'basin':
        C = (.8, .8, .79); y = -.02; o = [T(loft([ell(.11, .1, 0, .06, 0, 28, 3), ell(.08, .075, 0, .06, .1, 28, 3), ell(.07, .07, 0, .06, .5, 28, 3), ell(.12, .1, 0, .03, .68, 28, 3)], 'smooth', C), .25)]
        r = [(.13, .11, .66, 3), (.23, .18, .74, 3), (w/2-.005, d/2-.005, .84, 4), (w/2, d/2, .865, 4.5), (w/2-.006, d/2-.006, .876, 4.5), (w/2-.04, d/2-.07, .874, 3.4), (w/2-.06, d/2-.085, .85, 3), (.15, .1, .75, 2.4), (.03, .03, .735, 2)]
        return o+[T(loft([ell(a, b, 0, 0 if i < 5 else -.03, z, 36, s) for i, (a, b, z, s) in enumerate(r)], 'smooth', C, (True, True)), .25)]+tap(0, .155, .87, .011, .12, .12)+[T(tube([(0, .1, .66), (0, .17, .6), (0, d/2, .6)], .016, 8, 'metal', CHROME), .5, 1)]
    if k == 'bath':
        C = (.8, .8, .79); r = [(w/2, d/2, h-.045, 14), (w/2, d/2, h-.008, 14), (w/2-.008, d/2-.008, h, 13), (w/2-.055, d/2-.055, h, 8), (w/2-.07, d/2-.07, h-.012, 7), (w/2-.11, d/2-.1, h-.2, 6), (w/2-.17, d/2-.13, .16, 5), (w/2-.26, d/2-.18, .13, 4)]
        return [T(loft([ell(a, b, 0, 0, z, 56, s) for a, b, z, s in r], 'smooth', C, (False, True)), .22), box(-w/2+.01, -d/2+.015, .0, w/2-.01, -d/2+.03, h-.04, 'paint', WHITE, .004), box(-w/2+.01, -d/2+.02, 0, -w/2+.03, d/2-.01, h-.04, 'paint', WHITE), box(w/2-.03, -d/2+.02, 0, w/2-.01, d/2-.01, h-.04, 'paint', WHITE)]+[p for x in (-.07, .07) for p in tap(w/2-.2+x*.0, .06*(1 if x > 0 else -1)*2, h, .01, .1, .1)]
    if k == 'radiator':
        o = [T(box(-w/2, -.012, .02, w/2, .018, h-.01, 'paint', WHITE, .004), .8), T(box(-w/2, -d/2, h-.02, w/2, d/2-.005, h, 'paint', WHITE, .004), .8)]; n = 24
        for i in range(n): x = -w/2+.03+(w-.06)*i/(n-1); o.append(T(extrude([(x-.013, -.012), (x-.007, -.032), (x+.007, -.032), (x+.013, -.012)][::1], .045, h-.045, 'xy', 'paint', WHITE), .8))
        return o+[T(tube([(w/2-.03, 0, .04), (w/2+.03, 0, .04), (w/2+.03, 0, -.1)], .008, 8, 'metal', CHROME), .6, 1), T(lathe([(.017, 0), (.02, .05), (0, .055)], 14, 'smooth', WHITE, (w/2+.03, 0, .05)), .6)]
    if k == 'lamp_table': return [T(lathe([(.0, 0), (.062, 0), (.066, .012), (.05, .03), (.075, .09), (.08, .14), (.055, .21), (.02, .25), (.014, .29)], 28, 'smooth', (.32, .42, .4)), .3), T(lathe([(.006, .29), (.006, .34)], 8, 'metal', CHROME), .5, 1)]+shade(.1, .155, .3, .5)
    if k == 'lamp_floor': return [T(lathe([(0, 0), (.14, 0), (.145, .012), (.13, .022), (.02, .028), (.011, .04), (.011, 1.36), (0, 1.36)], 28, 'metal', (.25, .22, .18)), .8, 1)]+shade(.13, .205, 1.3, 1.6)
    if k == 'lamp_flush': return [T(lathe([(.17, h), (.17, h-.02), (.155, h-.028)], 36, 'metal', CHROME), .7, 1), T(lathe([(0, 0), (.06, .003), (.11, .016), (.145, .042), (.156, .075), (.156, h-.02)], 36, 'smooth', (.85, .83, .78)), .3, 0, 1)]
    if k == 'lamp_ceiling': return [T(lathe([(0, h), (.05, h), (.05, h-.02), (.012, h-.03)], 24, 'smooth', WHITE), .6), tube([(0, 0, h-.02), (0, 0, .24)], .0035, 6, 'smooth', DARK), T(lathe([(.02, .16), (.02, .24), (.008, .25)], 16, 'smooth', WHITE), .6)]+shade(.17, .18, 0, .24)
    if k == 'console': return [T(box(-w/2, -d/2, .008, w/2, d/2, .058, 'smooth', (.03, .03, .035), .008, 3), .55), T(box(-w/2+.02, -d/2-.001, .03, w/2-.05, -d/2+.004, .034, 'smooth', (.01, .01, .01)), .3), T(box(-.06, -d/2+.03, .058, .09, -d/2+.13, .075, 'smooth', (.05, .05, .055), .012, 3), .6)]+[T(lathe([(0, .03), (.011, .03), (.013, .016), (.006, 0)], 14, 'smooth', DARK, (x, -d/2+.08, .066)), .7) for x in (-.02, .05)]
def shade(r0, r1, z0, z1):
    a = T(lathe([(r1, z0), (r0, z1)], 32, 'linen', (.8, .72, .58)), 1, 0, 1); b = T(lathe([(r1-.003, z0), (r0-.003, z1)], 32, 'linen', (.85, .78, .64)), 1, 0, 1)
    for o in (a, b):
        import bmesh; bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.delete(bm, geom=[f for f in bm.faces if len(f.verts) > 4], context='FACES_ONLY'); bm.to_mesh(o.data); bm.free()
    b.data.flip_normals(); zb = z0+(z1-z0)*.42; return [a, b, T(lathe([(0, zb-.03), (.022, zb-.02), (.03, zb), (.022, zb+.025), (.012, zb+.05), (.012, zb+.07), (0, zb+.07)], 14, 'smooth', (.95, .9, .8)), .3, 0, 1)]
KEYS = ['bed_double', 'bed_single', 'wardrobe', 'wardrobe_s', 'tv', 'counter', 'sink', 'wallunit', 'fridge', 'washer', 'toilet', 'basin', 'bath', 'radiator', 'lamp_table', 'lamp_floor', 'lamp_flush', 'lamp_ceiling', 'console']
def bake(p, i, n, floor):
    """How open each corner is to its surroundings, by 40 short rays."""
    V = [Vector(q) for q in p]; tr = i.reshape(-1, 3); T_ = BVHTree.FromPolygons(V, [tuple(int(x) for x in t) for t in tr]); r = np.random.default_rng(5); ray = r.normal(size=(40, 3)); ray /= np.linalg.norm(ray, axis=1, keepdims=True); ao = np.ones(len(p), np.float32); cen = p[tr].mean(1); near = np.zeros((len(p), 3)); cnt = np.zeros(len(p))
    for a in range(3): np.add.at(near, tr[:, a], cen); np.add.at(cnt, tr[:, a], 1)
    near /= np.maximum(cnt, 1)[:, None]
    for q in range(len(p)):
        o = Vector(p[q]*.96+near[q]*.04+n[q]*.003); s = 0
        for d in ray:
            if d@n[q] < 0: d = -d
            v = Vector(d); hit = T_.ray_cast(o, v, .45); D = hit[3] if hit[0] is not None else 9
            if floor and v.z < 0: D = min(D, -o.z/v.z if o.z > 0 else 0)
            s += min(1, D/.45)**.6
        ao[q] = s/40
    return ao
def main(out):
    os.makedirs(out, exist_ok=True); layers = json.load(open(f'{out}/../surf/surfaces.json')); names = json.load(open(f'{out}/../layers.json'))
    for k in KEYS:
        bl.reset(); parts = M(k); L = dict(p=[], n=[], u=[], l=[], t=[], x=[])
        for o in parts:
            m = o['mat']; p, n, u, mi = bl.arrays(o, 32); c = len(p); L['p'].append(p); L['n'].append(n); L['u'].append(bl.boxuv(p, layers[m])); L['l'].append(np.full(c, names[m])); L['t'].append(np.tile(np.array(list(o['tint'])), (c, 1))); L['x'].append(np.tile([o.get('r', 1.), o.get('m', 0.), o.get('g', 0.)], (c, 1)))
        p, n, u, l, t, x = [np.concatenate(L[a]) for a in ('p', 'n', 'u', 'l', 't', 'x')]
        if k in ('wardrobe', 'wardrobe_s'): u = u[:, ::1]
        i, (p, n, u, l, t, x) = bl.weld(p, n, u, l, t, x); ao = bake(p, i, n, k not in ('wallunit', 'radiator', 'lamp_flush', 'lamp_ceiling'))
        np.savez(f'{out}/{k}.npz', p=bl.yup(p).astype(np.float32), n=bl.yup(n).astype(np.float32), u=u.astype(np.float32), i=i, l=l, t=t.astype(np.float32), x=x.astype(np.float32), ao=ao); lo, hi = p.min(0), p.max(0); print('@', k, 'tris', len(i)//3, 'verts', len(p), 'size', np.round(hi-lo, 2).tolist(), 'want', SIZE[k], 'ao', round(float(ao.min()), 2), round(float(ao.mean()), 2), flush=True)
if __name__ == '__main__': main(sys.argv[1])
