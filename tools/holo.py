"""The holographic sight: a thick hood over a wide window, the plate with its four screws you look at while you aim, two dials on the right, a battery cap on its cord at the front.
It stands on the rail like the other sights in carbine.py, so every rifle can carry it. python3 tools/holo.py OUT [size], then tools/guns.sh and python3 tools/holo.py pack OUT PUBLIC"""
import sys, os, math, json
sys.path.insert(0, os.path.dirname(__file__))
import numpy as np
Z0 = .0302; MID = Z0+.0467  # top of the rail, and the middle of the window
def corner(pts, n=6):
    """An outline of (x, z, radius) with round corners."""
    q = []; m = len(pts)
    for i in range(m):
        a, b, c = np.array(pts[i-1][:2]), np.array(pts[i][:2]), np.array(pts[(i+1) % m][:2]); r = pts[i][2]
        if not r: q.append(tuple(b)); continue
        u = (a-b)/np.linalg.norm(a-b); v = (c-b)/np.linalg.norm(c-b); h = math.acos(np.clip(u@v, -1, 1))/2; d = r/math.tan(h); o = b+(u+v)/np.linalg.norm(u+v)*r/math.sin(h); s, e = b+u*d-o, b+v*d-o; t = math.atan2(s[1], s[0]); w = (math.atan2(e[1], e[0])-t+math.pi) % (2*math.pi)-math.pi
        q += [(o[0]+r*math.cos(t+w*k/n), o[1]+r*math.sin(t+w*k/n)) for k in range(n+1)]
    return q
def make():
    import carbine as C, bpy
    from carbine import ey, side, cyl, lathe, cut, box, move, tube, pin
    from bl import mod
    C.MATS.update({'shell': ((.021, .0215, .0225), .47, .6, (.3, .3, .31), .035), 'plate': ((.026, .0265, .027), .56, .75, (.33, .33, .34), .04), 'mark': ((.42, .42, .41), .6, 0, (.3, .3, .3), .02), 'raise': ((.04, .0405, .041), .5, .9, (.36, .36, .36), .03), 'dial': ((.03, .03, .031), .4, 1, (.4, .4, .4), .03)}); C.METAL.update({'shell': .5, 'plate': .4, 'dial': .8, 'raise': .4})
    O = []; A = O.append; z = Z0; Y0, Y1 = .0815, .1475
    def word(s, h, d, mat):  # letters that stand up from a plate, lying in x and y until they are turned
        cu = bpy.data.curves.new('w', 'FONT'); cu.body = s; cu.size = h*1.4; cu.space_character = 1.14; cu.extrude = d; cu.align_x = 'CENTER'; cu.align_y = 'CENTER'; cu.resolution_u = 2; t = bpy.data.objects.new('w', cu); bpy.context.scene.collection.objects.link(t); bpy.context.view_layer.update(); me = bpy.data.meshes.new_from_object(t.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(t); o = bpy.data.objects.new('w', me); bpy.context.scene.collection.objects.link(o); o['mat'] = mat; o['tint'] = [1, 1, 1]; return o
    # The hood: straight on the right, a shoulder on the left, long, and cut back at the front
    out = [(.0232, z+.0045, .002), (.0232, z+.0672, .0085), (-.0205, z+.0672, .0085), (-.0205, z+.0385, .006), (-.0258, z+.0305, .004), (-.0258, z+.0045, .002)]; hood = ey(corner(out), Y0, Y1, 'shell', .0009, 2)
    ins = [(.0204, z-.01, 0), (.0204, z+.0644, .0066), (-.0177, z+.0644, .0066), (-.0177, z+.0372, .005), (-.0228, z+.029, .003), (-.0228, z-.01, 0)]; cut(hood, ey(corner(ins), Y0-.01, Y1+.01, 'shell'))
    cut(hood, side([(Y1-.0165, z+.08), (Y1+.0005, z+.035), (Y1+.0005, z+.026), (Y1+.02, z+.026), (Y1+.02, z+.08)], -.05, .05, 'shell')); cut(hood, side([(Y0-.01, z-.01), (Y0-.01, z+.0055), (Y0+.012, z+.0055), (Y0+.02, z+.002), (Y0+.02, z-.01)], -.05, .05, 'shell'))
    for y in (.1035, .1265): cut(hood, cyl_x(C, .0074, .0190, .03, y, z+.0222 if y < .11 else z+.0195))
    A(hood)
    # Inside it, the body: the window with its own thick rim, twice, because light goes in at the front and out at the back
    for y0, y1, g in ((Y0+.0045, Y0+.019, .0), (Y1-.034, Y1-.021, .0008)):
        rim = ey(corner([(.0201, z+.028, .001), (.0201, z+.0641, .0063), (-.0174, z+.0641, .0063), (-.0174, z+.028, .001)]), y0, y1, 'shell', .0006, 1)
        cut(rim, ey(corner([(.0154-g, z+.0325+g, .0048), (.0154-g, z+.0608-g, .0062), (-.0154+g, z+.0608-g, .0062), (-.0154+g, z+.0325+g, .0048)]), y0-.01, y1+.01, 'void')); A(rim)
    A(box(-.0222, Y0+.0045, z+.0045, .0199, Y1-.0145, z+.0296, 'shell', bevel=.0008)); A(box(-.0168, Y0+.018, z+.029, .0202, Y1-.033, z+.0318, 'void'))
    # The plate that faces you: four screws in deep holes, a raised mark and the maker's name
    pl = ey(corner([(.0192, z+.0052, .0022), (.0192, z+.0302, .0016), (-.0216, z+.0302, .0016), (-.0216, z+.0052, .0022)]), Y0+.0012, Y0+.0055, 'plate', .0007, 2); S = [(-.0172, .0262), (.0152, .0262), (-.0172, .0092), (.0152, .0092)]
    for x, h in S: cut(pl, move(cyl(.0031, -.004, .0036, 'plate', n=20, ch=.0001), x, Y0, z+h))
    A(pl)
    for x, h in S:
        A(move(cyl(.0026, Y0+.0022, Y0+.0046, 'dial', n=16, ch=.0004), x, 0, z+h)); A(move(lathe([(0, 0), (.0012, 0), (.0012, .0004), (0, .0004)], 6, 'void', (0, 0, 0), 'Y'), x, Y0+.002, z+h))
    A(box(-.0055, Y0+.0006, z+.0176, .0035, Y0+.0018, z+.0262, 'raise', bevel=.0005, seg=1)); [A(box(-.0042+q, Y0+.0002, z+.0188, -.0042+q+.0011, Y0+.0012, z+.025-(q > .003)*.0022, 'plate', bevel=.0002, seg=1)) for q in (0, .0026, .0052)]
    A(move(word('LUMAREK', .0032, .0004, 'raise'), -.001, Y0+.0011, z+.0136, rx=math.pi/2))
    # Right wall: two dials in deep round wells, with a ring of dots, and the mark in white
    for y, h in ((.1035, z+.0222), (.1265, z+.0195)):
        w = lathe([(.0064, -.0036), (.0074, -.0036), (.0074, .0002), (.0068, .0002), (.0064, -.0004), (.0064, -.0036)], 32, 'shell', (0, 0, 0), 'X'); A(move(w, .0232, y, h)); A(move(lathe([(0, -.0002), (.0065, -.0002), (.0065, .0004), (0, .0004)], 24, 'void', (0, 0, 0), 'X'), .0199, y, h)); A(move(lathe([(0, 0), (.0042, 0), (.0042, .0016), (.0037, .0021), (0, .0021)], 20, 'dial', (0, 0, 0), 'X'), .0202, y, h)); A(move(box(-.0002, -.004, -.0005, .0003, .004, .0005, 'void'), .0223, y, h, rx=-.5))
        [A(move(lathe([(0, 0), (.00028, 0), (.00028, .00012), (0, .00012)], 6, 'mark', (0, 0, 0), 'X'), .0232, y+math.cos(a)*.0084, h+math.sin(a)*.0084)) for a in np.arange(.35, 5.9, .42)]
    A(box(.0231, .1035, z+.0452, .02335, .1125, z+.0542, 'mark', bevel=.0001, seg=1)); [A(box(.0232, .105+q, z+.0466, .0235, .1062+q, z+.0528-(q > .003)*.0022, 'shell')) for q in (0, .0026, .0052)]
    O.append(move(word('LUMAREK', .0026, .00008, 'mark'), .0233, .108, z+.0425, rx=math.pi/2, rz=math.pi/2)); O.extend(pin(.0232, .0905, z+.0135, .0031, .0008, 'dial', piece='body'))
    # The mount: a foot on the rail, a cross bolt, and the battery across the front with its cap on a cord
    A(box(-.0148, Y0+.0045, z-.0035, .0148, Y1-.006, z+.0062, 'shell', bevel=.0012)); A(side([(.107, z-.004), (.139, z-.004), (.139, z+.004), (.135, z+.0062), (.111, z+.0062), (.107, z+.004)], .0125, .0198, 'shell', .001)); A(lathe([(0, 0), (.0043, 0), (.0043, .0028), (.0036, .0034), (0, .0034)], 6, 'dial', (.0196, .1225, z+.0004), 'X')); A(lathe([(0, 0), (.0021, 0), (.0021, .0003), (0, .0003)], 6, 'void', (.0229, .1225, z+.0004), 'X'))
    A(lathe([(0, -.0245), (.0085, -.0245), (.0092, -.0238), (.0092, .0215), (0, .0215)], 28, 'shell', (0, .1495, z+.0128), 'X')); A(lathe([(0, .021), (.0092, .021), (.0098, .0216), (.0098, .0292), (.0089, .0302), (0, .0302)], 30, 'dial', (0, .1495, z+.0128), 'X')); A(move(box(-.0004, -.0092, -.0011, .0004, .0092, .0011, 'void'), .0301, .1495, z+.0128, rx=.35))
    for a in np.arange(0, 6.28, math.pi/12): A(move(box(.0226, -.0006, .0096, .0286, .0006, .0102, 'dial'), 0, .1495, z+.0128, rx=a))
    A(tube([(.0222, .1395, z+.034), (.0245, .1435, z+.0375), (.0262, .1485, z+.0365), (.0272, .1525, z+.031), (.0268, .1515, z+.0235)], .0005, 6, 'steel')); A(cyl(.0011, .1505, .1535, 'steel', .0268, z+.0245, 8, .0002))
    for i in range(2): A(box(-.0262, .0995+i*.0125, z+.0135, -.0252, .1085+i*.0125, z+.0215, 'rubber', bevel=.0005))
    for o in O: o['piece'] = 'body'
    return O
def cyl_x(C, r, x0, x1, y, z): return C.lathe([(0, x0), (r, x0), (r, x1), (0, x1)], 32, 'shell', (0, y, z), 'X')
def pack(W, OUT):
    """A file of its own, so nothing that is already packed has to change (the shading in people.bin is worked out later, by tools/shade.py)."""
    B = bytearray()
    def put(a): B.extend(bytes(-len(B) % 4)); o = len(B); B.extend(a.tobytes()); return o
    z = np.load(f'{W}/holo.npz'); J = json.load(open(f'{OUT}/data/people.json')); p, n, u, m = (z['body_'+k] for k in 'pnum'); ix = z['body_i']; e = {'f': 'holo', 'n': int(len(p)), 'i': [put(ix.astype('<u2')), int(len(ix))]}; s = 32000/np.abs(p).max(); e['p'] = [put(np.round(p*s).astype('<i2')), float(1/s)]; e['nrm'] = put(np.column_stack([np.round(n*127).astype('i1'), np.zeros(len(n), 'i1')])); e['u'] = [put(np.round(u.clip(0, 1)*65535).astype('<u2')), 0]; e['m'] = put(np.column_stack([m[:, 0]*0, m[:, 0]*0+127, m[:, 0]*255, m[:, 0]*0]).astype('u1')); J['mesh']['holo.body'] = e
    open(f'{OUT}/data/people/holo.bin', 'wb').write(B); json.dump(J, open(f'{OUT}/data/people.json', 'w'), separators=(',', ':')); print(e['n'], 'points', e['i'][1]//3, 'triangles', len(B))
if __name__ == '__main__':
    if sys.argv[1] == 'pack': pack(*sys.argv[2:4])
    else: import carbine as C; C.main(sys.argv[1], int(sys.argv[2]) if len(sys.argv) > 2 else 1024, 'holo', make, [], {})
