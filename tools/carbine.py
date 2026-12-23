"""The carbine, made from scratch: shapes, then one 2048 picture with worn edges, dirt and engraving baked in.
Barrel along +y, up is z, right is +x, the bore runs along x = z = 0. python3 tools/carbine.py OUT [size]"""
import sys, os, math, json
sys.path.insert(0, os.path.dirname(__file__))
import bl, bpy, numpy as np
from bl import box, lathe, extrude, tube, cut, move, mod
from mathutils import Matrix, Vector
BLACK = 'anod'; POLY = 'poly'; STEEL = 'steel'; RUBBER = 'rubber'; TAN = 'tan'; BRASS = 'brass'; DARK = 'void'; PAINT = 'white'; GLASS = 'glass'
def P(o, piece='body'): o['piece'] = piece; return o
def oct_(w, h, c): return [(-w, -h+c), (-w+c, -h), (w-c, -h), (w, -h+c), (w, h-c), (w-c, h), (-w+c, h), (-w, h-c)]
def ey(pts, y0, y1, mat, bevel=0., seg=2):
    """Outline in x and z pushed along the barrel."""
    return extrude(pts, y0, y1, 'xz', mat, bevel=bevel, seg=seg)
def side(pts, x0, x1, mat, bevel=0., seg=2):
    """Outline in y and z pushed across."""
    return extrude(pts, x0, x1, 'yz', mat, bevel=bevel, seg=seg)
def cyl(r, y0, y1, mat, x=0, z=0, n=24, ch=.0008): return lathe([(0, y0), (r-ch, y0), (r, y0+ch), (r, y1-ch), (r-ch, y1), (0, y1)], n, mat, at=(x, 0, z), axis='Y')
def lathe(prof, n=24, mat=BLACK, at=(0, 0, 0), axis='Y'):
    o = bl.lathe(prof, n, mat, (1, 1, 1), (0, 0, 0), 'z')
    if axis == 'Y': o.data.transform(Matrix.Rotation(-math.pi/2, 4, 'X'))
    if axis == 'X': o.data.transform(Matrix.Rotation(math.pi/2, 4, 'Y'))
    o.data.transform(Matrix.Translation(at)); return o
def pin(x, y, z, r, d, mat=STEEL, slot=True, piece='body'):
    s = 1 if x > 0 else -1; o = [lathe([(0, -d), (r, -d), (r, d*.55), (r*.82, d), (0, d)] if s > 0 else [(0, -d), (r*.82, -d), (r, -d*.55), (r, d), (0, d)], 14, mat, (x, y, z), 'X')]
    if slot: o.append(box(x-(0 if s > 0 else d*1.06), y-r*.62, z-r*.13, x+(d*1.06 if s > 0 else 0), y+r*.62, z+r*.13, DARK))
    return [P(q, piece) for q in o]
def rail(y0, y1, z, mat=BLACK, w=.0106):
    """Picatinny rail on top, slots every centimetre."""
    o = [ey([(-w*.72, z-.006), (w*.72, z-.006), (w*.72, z+.0004), (-w*.72, z+.0004)], y0, y1, mat)]; n = round((y1-y0)/.01)
    for i in range(n): y = y0+(i+.5)*(y1-y0)/n; o.append(ey([(-w*.72, z), (w*.72, z), (w, z+.0024), (w-.0022, z+.0052), (-w+.0022, z+.0052), (-w, z+.0024)], y-.00235, y+.00235, mat))
    return o
def build():
    O = []; A = O.append
    # Upper receiver, with a brass deflector, ejection port and forward assist
    up = ey([(-.0125, -.0175), (.0125, -.0175), (.0148, -.013), (.0148, .012), (.0105, .0205), (.0085, .0245), (-.0085, .0245), (-.0105, .0205), (-.0148, .012), (-.0148, -.013)], 0, .2, BLACK, .0009)
    cut(up, box(.008, .088, -.0085, .03, .148, .0085)); A(up); A(P(ey([(.0068, -.0078), (.0118, -.0078), (.0118, .0078), (.0068, .0078)], .086, .15, STEEL, .0006), 'bolt')); O += [P(box(.0112, .1, -.0045, .0121, .118, .0005, DARK), 'bolt'), box(.0138, .0865, -.0135, .0162, .1495, -.0098, BLACK, bevel=.0008), tube([(.0155, .087, -.0098), (.0155, .149, -.0098)], .0014, 8, STEEL)]
    A(side([(.066, -.011), (.084, -.011), (.084, .012), (.078, .013), (.066, .004)], .0135, .0235, BLACK, .0022, 3)); A(move(lathe([(0, 0), (.0062, 0), (.0062, .014), (.0074, .0145), (.0074, .02), (.0062, .0215), (0, .0215)], 18, BLACK, axis='Y'), .0165, .052, .004, rz=math.pi-.5))
    O += rail(0, .2, .0245); A(P(box(-.0065, -.012, .0125, .0065, .02, .0205, BLACK, bevel=.0012), 'charge')); A(P(extrude([(-.021, -.0125), (.021, -.0125), (.019, -.004), (.008, -.0005), (-.008, -.0005), (-.026, .003), (-.027, -.006)], .0135, .0195, 'xy', BLACK, bevel=.0012), 'charge'))
    # Lower receiver, magazine well, trigger guard
    low = side([(-.004, -.0175), (.2, -.0175), (.199, -.028), (.184, -.033), (.184, -.069), (.1795, -.0735), (.1165, -.0715), (.112, -.066), (.1085, -.046), (.02, -.046), (.006, -.04), (-.006, -.024)], -.0128, .0128, BLACK, .0014); cut(low, box(-.0105, .1195, -.09, .0105, .1775, -.02), box(-.0045, .05, -.09, .0045, .1, -.03)); A(low)
    A(side([(.112, -.066), (.1795, -.0735), (.184, -.069), (.1845, -.0625), (.1105, -.0595)], -.0142, .0142, BLACK, .0011)); cut(O[-1], box(-.0105, .1195, -.09, .0105, .1775, -.02))
    for s in (-1, 1):
        for i in range(5): O.append(box(min(s*.0126, s*.0136), .1235+i*.0105, -.055, max(s*.0126, s*.0136), .1275+i*.0105, -.034, BLACK, bevel=.0005, seg=1))
    A(side([(.05, -.046), (.056, -.0465), (.0625, -.0655), (.1, -.0695), (.111, -.0655), (.1135, -.0685), (.102, -.0745), (.0585, -.0705), (.047, -.05)], -.0058, .0058, BLACK, .0011)); A(P(side([(.0785, -.036), (.0855, -.036), (.0865, -.047), (.0835, -.056), (.087, -.0635), (.0835, -.0645), (.0785, -.057), (.0795, -.047)], -.0034, .0034, STEEL, .0009), 'trigger'))
    for x in (-.0134, .0134): O += pin(x, .0665, -.0325, .0031, .0012)+pin(x, .0905, -.0275, .0031, .0012)+pin(x, .012, -.0225, .0041, .0014)+pin(x, .1905, -.0245, .0043, .0014)
    A(lathe([(0, 0), (.0062, 0), (.0062, .0022), (0, .0022)], 18, BLACK, (-.0152, .0445, -.0285), 'X')); A(move(box(-.0022, -.004, -.0035, .0022, .0155, .0035, BLACK, bevel=.0012), -.0158, .0445, -.0285, rx=-.25)); A(lathe([(0, 0), (.0052, 0), (.0052, .0025), (0, .0025)], 16, BLACK, (.0128, .1085, -.0385), 'X')); A(box(-.0165, .101, -.036, -.0128, .1125, -.0195, STEEL, bevel=.0014)); A(box(-.0175, .098, -.0225, -.0128, .1165, -.0135, STEEL, bevel=.0014))
    # Pistol grip with a stippled back and finger swell
    A(side([(.047, -.0455), (.0525, -.052), (.0445, -.075), (.0465, -.09), (.037, -.111), (.031, -.137), (.024, -.1435), (-.0085, -.1355), (-.012, -.129), (.0005, -.092), (.0035, -.066), (-.008, -.047), (-.0035, -.0395), (.012, -.0445)], -.0135, .0135, RUBBER, .0058, 4))
    for s in (-1, 1):
        for i in range(7):
            for j in range(3): O.append(box(min(s*.0131, s*.0141), .012-i*.0019+j*.0094, -.0755-i*.0085, max(s*.0131, s*.0141), .019-i*.0019+j*.0094, -.0705-i*.0085, RUBBER, bevel=.0006, seg=1))
    # Buffer tube and adjustable stock
    A(cyl(.0148, -.19, -.002, BLACK, n=28)); A(cyl(.0185, -.0145, -.004, BLACK, n=24)); [A(move(box(-.0022, -.0125, .0172, .0022, -.0055, .0195, BLACK, bevel=.0004, seg=1), ry=a)) for a in np.arange(0, 6.2, math.pi/6)]
    st = side([(-.0885, .0135), (-.0815, .004), (-.0835, -.022), (-.115, -.031), (-.1615, -.085), (-.1735, -.118), (-.206, -.118), (-.2105, -.1), (-.2105, .013), (-.2045, .0205), (-.0955, .0205)], -.0185, .0185, POLY, .0045, 3); cut(st, side([(-.13, -.0265), (-.169, -.075), (-.187, -.1), (-.191, -.032)], -.03, .03, POLY)); A(st); A(box(-.0185, -.219, -.1175, .0185, -.2085, .0145, RUBBER, bevel=.0035, seg=3))
    for i in range(9): O.append(box(-.0165, -.2205, -.107+i*.0135, .0165, -.2185, -.1005+i*.0135, RUBBER, bevel=.0008, seg=1))
    A(box(-.0208, -.187, -.0085, .0208, -.104, .0065, POLY, bevel=.0028)); A(box(-.0065, -.122, -.0385, .0065, -.0985, -.0285, POLY, bevel=.0018)); A(lathe([(.0035, -.0012), (.0068, -.0012), (.0068, .0022), (.0035, .0022)], 16, STEEL, (-.0198, -.176, -.0165), 'X'))
    # Handguard: eight sides, cut-outs, a rail the whole way
    hg = ey(oct_(.0212, .0228, .0088), .2, .437, BLACK, .0009); T = [cyl(.0166, .19, .45, DARK, n=20)]
    for i in range(6):
        y = .2175+i*.0365
        for q in (0, math.pi/2, -math.pi/2): T.append(move(ey([(-.0035, -.03), (.0035, -.03), (.0035, -.01), (-.0035, -.01)], -.0145, .0145, DARK, .0025, 3), y=y+.007, ry=q))
        for q in (.76, -.76): T.append(move(ey([(-.0033, -.034), (.0033, -.034), (.0033, -.01), (-.0033, -.01)], -.0125, .0125, DARK, .0025, 3), y=y+.007, ry=q))
    cut(hg, *T); A(hg); O += rail(.2, .436, .0245)
    for x in (-.0212, .0212): O += pin(x, .2075, .009, .0034, .0011)+pin(x, .2075, -.009, .0034, .0011)
    # Barrel, gas block, suppressor. From here on, things that can be taken off are pieces of their own.
    A(cyl(.0096, .19, .47, STEEL, n=24)); A(cyl(.0118, .335, .357, STEEL)); A(cyl(.0036, .2, .345, STEEL, z=.0132, n=10)); at = [len(O)]
    def done(name):
        for o in O[at[0]:]:
            if 'piece' not in o: o['piece'] = name
        at[0] = len(O)
    pr = [(0, .4445), (.0125, .4445), (.0142, .446), (.0142, .459), (.0186, .4625)]+[(.0186, .4685), (.0179, .4692), (.0179, .4712), (.0186, .472)]+[(.0186, .497), (.0181, .4976), (.0181, .4984), (.0186, .499)]+[(.0186, .603), (.0181, .6036), (.0181, .605), (.0186, .6056), (.0186, .6215), (.0168, .6245), (.0098, .6248), (.0068, .6225), (.0042, .6225), (.0042, .605), (0, .605)]; A(lathe(pr, 40, 'can'))
    for a in np.arange(0, 6.2, math.pi/8): A(move(box(-.0011, .4465, .0134, .0011, .4585, .0153, 'can', bevel=.0003, seg=1), ry=a))
    for a in np.arange(0, 6.2, math.pi/3): A(move(box(-.0019, .6235, .0112, .0019, .6255, .0162, DARK), ry=a))
    done('can')
    # Flash hider with three prongs, for a bare muzzle
    A(lathe([(0, .452), (.0112, .452), (.0118, .4528), (.0118, .468), (.0104, .4695), (.0104, .474), (.0052, .474), (0, .472)], 24, STEEL)); A(cyl(.0048, .4725, .4745, DARK, n=14))
    for a in (0, 2.094, 4.189): A(move(ey([(-.0052, .0048), (.0052, .0048), (.0064, .0086), (.0048, .0114), (0, .0121), (-.0048, .0114), (-.0064, .0086)], .4725, .509, STEEL, .0008), ry=a+.35))
    for a in np.arange(0, 6.2, math.pi/6): A(move(box(-.0009, .454, .0108, .0009, .466, .0124, STEEL, bevel=.0003, seg=1), ry=a))
    done('hider')
    # Closed red dot sight on a riser
    z0 = .0302; A(ey([(-.0125, z0-.0045), (.0125, z0-.0045), (.0125, z0+.0055), (.0085, z0+.0125), (.0085, z0+.0225), (-.0085, z0+.0225), (-.0085, z0+.0125), (-.0125, z0+.0055)], .0885, .1365, BLACK, .0012)); c = z0+.0445
    body = ey(oct_(.0182, .0192, .0062), .086, .1395, BLACK, .0013, 3); move(body, z=c); inner = ey(oct_(.0136, .0132, .0042), .07, .16, DARK, .0012, 2); move(inner, z=c+.0012); cut(body, inner); A(body); hood = ey(oct_(.0192, .0202, .0066), .1325, .1425, BLACK, .001); move(hood, z=c); i2 = ey(oct_(.0142, .0138, .0044), .12, .16, DARK); move(i2, z=c+.0012); cut(hood, i2); A(hood); h2 = ey(oct_(.0192, .0202, .0066), .083, .092, BLACK, .001); move(h2, z=c); i3 = ey(oct_(.0142, .0138, .0044), .07, .1, DARK); move(i3, z=c+.0012); cut(h2, i3); A(h2)
    A(lathe([(0, 0), (.0068, 0), (.0068, .004), (.0058, .0052), (0, .0052)], 20, BLACK, (.0178, .113, c-.004), 'X')); [A(box(-.0205, .1+i*.013, c-.0085, -.0178, .108+i*.013, c-.0015, RUBBER, bevel=.0012)) for i in range(2)]; A(box(-.0168, .1, z0-.003, -.0118, .127, z0+.0045, BLACK, bevel=.001)); O += pin(.0128, .1055, z0+.001, .0042, .0032)+pin(.0128, .1235, z0+.001, .0042, .0032)
    done('dot')
    # Open sight: one wide window in a thin frame
    A(box(-.0165, .083, z0-.0035, .0165, .143, z0+.0085, BLACK, bevel=.0016)); A(box(-.0185, .088, z0+.004, -.0155, .118, z0+.0145, BLACK, bevel=.0012)); A(box(-.0135, .0865, z0+.0075, .0135, .1395, z0+.0165, BLACK, bevel=.0022)); w = ey([(-.0205, z0+.012), (.0205, z0+.012), (.0205, z0+.052), (.0145, z0+.0605), (-.0145, z0+.0605), (-.0205, z0+.052)], .1175, .1425, BLACK, .0014, 3); cut(w, ey([(-.0172, z0+.0195), (.0172, z0+.0195), (.0172, z0+.0505), (.0128, z0+.0572), (-.0128, z0+.0572), (-.0172, z0+.0505)], .1, .16, DARK, .002, 2)); A(w)
    A(side([(.0945, z0+.0155), (.118, z0+.0155), (.118, z0+.027)], -.0195, -.0165, BLACK, .0008, 1)); A(side([(.0945, z0+.0155), (.118, z0+.0155), (.118, z0+.027)], .0165, .0195, BLACK, .0008, 1)); [A(box(-.0172, .0925+i*.0105, z0+.0052, -.0162+.0-.0025, .0995+i*.0105, z0+.0125, RUBBER, bevel=.0012)) for i in range(2)]; O += pin(.0165, .096, z0+.0025, .0045, .0034, piece='holo')+pin(.0165, .128, z0+.0025, .0045, .0034, piece='holo'); A(cyl(.0052, .0815, .0868, BLACK, 0, z0+.0118, 16)); A(box(-.0088, .101, z0+.0162, .0088, .1125, z0+.0172, RUBBER, bevel=.0004, seg=1))
    done('holo')
    # Laser and infrared lamp box, on the rail at the front
    A(box(-.0292, .332, z0+.0012, .0292, .401, z0+.0225, TAN, bevel=.0026, seg=3)); A(box(-.0115, .336, z0-.0045, .0115, .397, z0+.002, BLACK, bevel=.0008)); A(box(-.0158, .3305, z0+.0222, .0158, .374, z0+.0268, TAN, bevel=.0016)); A(box(-.0135, .34, z0+.0262, .0135, .354, z0+.0282, RUBBER, bevel=.0008))
    for x, r in ((-.0185, .0074), (.0008, .0052), (.0185, .0082)): A(lathe([(0, .3985), (r*.76, .3985), (r*.76, .4065), (r, .4065), (r, .3995), (r*1.12, .398), (r*1.12, .395), (0, .395)][::-1], 22, BLACK, (x, 0, z0+.0118))); A(cyl(r*.76, .3975, .3995, GLASS, x, z0+.0118, 18, .0002))
    A(lathe([(0, -.0055), (.0075, -.0055), (.0075, .0055), (0, .0055)], 18, BLACK, (.0292, .349, z0+.0118), 'X')); A(tube([(-.026, .333, z0+.012), (-.03, .322, z0+.008), (-.0285, .3, z0-.004), (-.0245, .283, z0-.006), (-.0148, .272, z0-.0005)], .0019, 8, RUBBER)); A(box(-.0165, .238, z0+.0002, .0165, .278, z0+.0062, RUBBER, bevel=.0018)); [A(box(-.0118, .243+i*.0058, z0+.0058, .0118, .2458+i*.0058, z0+.0073, RUBBER, bevel=.0005, seg=1)) for i in range(5)]
    done('laser')
    # White light on the right side
    lx, lz = .0375, .0035; A(lathe([(0, .3225), (.0086, .3225), (.0098, .3245), (.0098, .3285), (.0118, .3305), (.0118, .39), (.0129, .394), (.0142, .407), (.0142, .4255), (.0122, .4262), (.0116, .4205), (0, .4205)], 32, BLACK, (lx, 0, lz)))
    for i in range(6): A(lathe([(.0112, .3385+i*.0068), (.0124, .3392+i*.0068), (.0124, .3422+i*.0068), (.0112, .3429+i*.0068)], 28, BLACK, (lx, 0, lz)))
    A(cyl(.0114, .4195, .4222, GLASS, lx, lz, 24, .0004)); A(cyl(.0066, .3165, .3235, RUBBER, lx, lz, 18, .0015)); A(box(.0195, .345, lz-.007, lx-.006, .379, lz+.007, BLACK, bevel=.0014)); A(box(.0205, .35, lz-.0095, .0255, .374, lz+.0095, BLACK, bevel=.001))
    done('lamp')
    # Upright front grip
    A(side([(.268, -.0225), (.3155, -.0225), (.3155, -.0285), (.3065, -.0325), (.3055, -.083), (.3025, -.0885), (.281, -.0885), (.278, -.083), (.277, -.0325), (.268, -.0285)], -.0118, .0118, RUBBER, .0048, 4))
    for i in range(7): A(side([(.2765, -.0395-i*.0066), (.307, -.0395-i*.0066), (.307, -.0425-i*.0066), (.2765, -.0425-i*.0066)], -.0124, .0124, RUBBER, .0012, 1))
    done('grip')
    # Slanted front grip
    A(side([(.212, -.0225), (.312, -.0225), (.312, -.0275), (.3055, -.0315), (.2985, -.0455), (.291, -.0535), (.2835, -.0545), (.2305, -.0335), (.2145, -.0295)], -.0122, .0122, POLY, .0042, 4))
    for i in range(6): A(move(box(-.0126, -.0022, -.0011, .0126, .0022, .0016, RUBBER, bevel=.0007, seg=1), y=.2395+i*.0082, z=-.0376-i*.00325, rx=-.38))
    done('slant')
    # Sights that fold up, for a gun without a red dot: a ring at the back, a post between two ears at the front
    A(box(-.0105, .012, z0-.003, .0105, .045, z0+.0055, BLACK, bevel=.0014)); A(side([(.0245, z0+.004), (.0335, z0+.004), (.0322, z0+.018), (.0305, z0+.0292), (.0275, z0+.0292), (.0258, z0+.018)], -.0036, .0036, BLACK, .0009)); A(lathe([(.0056, .0268), (.0076, .0268), (.0082, .0276), (.0082, .0304), (.0076, .0312), (.0056, .0312), (.0056, .0268)], 40, BLACK, (0, 0, z0+.0357))); A(lathe([(0, -.003), (.0052, -.003), (.0052, .003), (0, .003)], 16, BLACK, (.0036, .029, z0+.0135), 'X')); done('rear')
    A(box(-.0105, .409, z0-.003, .0105, .4335, z0+.0055, BLACK, bevel=.0014)); [A(side([(.414, z0+.004), (.4285, z0+.004), (.4255, z0+.03), (.4225, z0+.0465), (.4185, z0+.0465), (.4165, z0+.03)], x, x+.0026, BLACK, .0008, 1)) for x in (-.0098, .0072)]; A(box(-.0074, .4155, z0+.004, .0074, .427, z0+.0205, BLACK, bevel=.0012)); A(cyl(.00105, 0, .0165, STEEL, n=8, ch=.0002)); move(O[-1], rx=math.pi/2); move(O[-1], y=.421, z=z0+.0194); done('front')
    # Folded back-up sights and a sling loop
    A(box(-.0105, .012, z0-.003, .0105, .045, z0+.0055, BLACK, bevel=.0014)); A(box(-.0075, .015, z0+.0045, .0075, .0385, z0+.0085, BLACK, bevel=.001)); A(box(-.0105, .409, z0-.003, .0105, .4335, z0+.0055, BLACK, bevel=.0014)); A(tube([(-.0212, .409, -.004), (-.0275, .409, -.004), (-.0288, .412, -.004), (-.0288, .421, -.004), (-.0275, .424, -.004), (-.0212, .424, -.004)], .0014, 8, STEEL))
    for o in O[at[0]:-1]: o['piece'] = 'folds'
    at[0] = len(O)
    # Magazine: curved, ribbed, with a round showing at the top
    prof = []; n = 12
    for i in range(n+1): t = i/n; prof.append((.1212+.030*t*t+.0004, -.028-.158*t+.004*t*t))
    back = prof; front = [(y+.0545+.004*t, z-.012*t) for (y, z), t in zip(prof, np.linspace(0, 1, n+1))]; mg = side(back+front[::-1], -.0098, .0098, POLY, .0021, 2); A(P(mg, 'mag'))
    (y0, zb), (y1, zf) = back[-1], front[-1]; A(P(side([(y0-.004, zb+.002), (y0-.003, zb-.0085), (y1+.004, zf-.0095), (y1+.0045, zf+.002)], -.0122, .0122, POLY, .0022), 'mag'))
    for s in (-1, 1):
        for i in range(3, 11): (a, b), (c_, d) = back[i], front[i]; A(P(side([(a+.006, b-.001), (a+.0062, b-.0052), (c_-.006, d-.0052), (c_-.0062, d-.001)], min(s*.0094, s*.0108), max(s*.0094, s*.0108), POLY, .0007, 1), 'mag'))
    for i, x in ((0, .0032),): A(P(lathe([(0, .124), (.0047, .124), (.0047, .125), (.0041, .1256), (.0047, .1262), (.0047, .157), (.0032, .161), (.0032, .1645)], 14, BRASS, (x-.0014, 0, -.0258)), 'mag')); A(P(lathe([(.0031, .1645), (.0026, .1705), (.0012, .1765), (0, .1782)], 14, 'copper', (x-.0014, 0, -.0258)), 'mag'))
    for o in O:
        if 'piece' not in o: o['piece'] = 'body'
    return O
TEXT = [('KR-4', -.0149, .183, -.0095, .0085, -1), ('CAL 5.56  SAFE  SEMI', -.0129, .108, -.0415, .0036, -1), ('SN 0417-22', .0129, .032, -.0405, .0038, 1), ('HOLLOWAY ARMS', .0149, .006, -.0105, .0046, 1)]
MATS = {  # colour, metal look, roughness, how strongly edges wear, colour of the metal below, grain
    'anod': ((.028, .029, .031), .5, .8, (.36, .36, .37), .05), 'poly': ((.022, .0225, .023), .62, .3, (.07, .07, .07), .14), 'rubber': ((.0155, .0155, .016), .82, .15, (.05, .05, .05), .22), 'steel': ((.05, .05, .052), .38, .9, (.42, .42, .43), .03), 'can': ((.034, .031, .029), .46, .7, (.3, .27, .25), .06), 'tan': ((.155, .112, .068), .58, .45, (.33, .3, .27), .05), 'brass': ((.55, .36, .12), .3, .2, (.75, .55, .25), .01), 'copper': ((.42, .19, .09), .32, .2, (.7, .4, .22), .01), 'void': ((.004, .004, .004), .8, 0, (.1, .1, .1), .0), 'glass': ((.012, .01, .02), .05, 0, (.1, .1, .1), .0), 'white': ((.5, .5, .5), .5, 0, (.5, .5, .5), 0.)}
# What can be taken off is baked well away from the gun, so it leaves no shadow behind.
AWAY = {'can': .3, 'hider': .45, 'dot': .6, 'holo': .75, 'laser': .9, 'lamp': 1.05, 'grip': 1.2, 'slant': 1.35, 'rear': 1.5, 'front': 1.5, 'folds': 1.65}
METAL = {'anod': .55, 'steel': .8, 'can': .6, 'brass': 1, 'copper': 1}
def shader(name, mode):
    c, ro, wear, under, grain = MATS[name]; m = bpy.data.materials.new(name+mode); m.use_nodes = True; t = m.node_tree; N = t.nodes; L = t.links; N.clear(); new = N.new; out = new('ShaderNodeOutputMaterial'); geo = new('ShaderNodeNewGeometry'); obj = new('ShaderNodeTexCoord')
    def math_(op, a, b=None, clamp=False):
        q = new('ShaderNodeMath'); q.operation = op; q.use_clamp = clamp
        for i, v in enumerate((a, b)):
            if v is None: continue
            if isinstance(v, (int, float)): q.inputs[i].default_value = v
            else: L.new(v, q.inputs[i])
        return q.outputs[0]
    def noise(sc, det=4): q = new('ShaderNodeTexNoise'); q.inputs['Scale'].default_value = sc; q.inputs['Detail'].default_value = det; L.new(obj.outputs['Object'], q.inputs['Vector']); return q.outputs[0]
    def ramp(v, a, b): q = new('ShaderNodeMapRange'); q.inputs[1].default_value = a; q.inputs[2].default_value = b; L.new(v, q.inputs[0]); return q.outputs[0]
    bev = new('ShaderNodeBevel'); bev.samples = 6; bev.inputs[0].default_value = .0007
    if mode == 'n':
        bsdf = new('ShaderNodeBsdfDiffuse'); bump = new('ShaderNodeBump'); bump.inputs['Strength'].default_value = min(1, grain*3.2); bump.inputs['Distance'].default_value = .00025; L.new(math_('ADD', noise(2600, 2), math_('MULTIPLY', noise(420, 3), .8)), bump.inputs['Height']); L.new(bev.outputs[0], bump.inputs['Normal']); L.new(bump.outputs[0], bsdf.inputs['Normal']); L.new(bsdf.outputs[0], out.inputs[0]); return m
    dot = new('ShaderNodeVectorMath'); dot.operation = 'DOT_PRODUCT'; bev2 = new('ShaderNodeBevel'); bev2.samples = 6; bev2.inputs[0].default_value = .0011; L.new(bev2.outputs[0], dot.inputs[0]); L.new(geo.outputs['True Normal'], dot.inputs[1]); edge = ramp(dot.outputs['Value'], .992, .9); ao = new('ShaderNodeAmbientOcclusion'); ao.samples = 8; ao.inputs['Distance'].default_value = .018; near = new('ShaderNodeAmbientOcclusion'); near.samples = 6; near.inputs['Distance'].default_value = .0035
    convex = ramp(near.outputs[1], .72, .95); patchy = ramp(noise(75, 5), .42, .62); fine = ramp(noise(900, 3), .35, .6); W = math_('MULTIPLY', math_('MULTIPLY', math_('MULTIPLY', edge, convex), math_('MULTIPLY', patchy, fine)), wear, True); scratch = new('ShaderNodeTexNoise'); scratch.inputs['Scale'].default_value = 1; sm = new('ShaderNodeMapping'); sm.inputs['Scale'].default_value = (900, 60, 420); sm.inputs['Rotation'].default_value = (.5, .2, .3); L.new(obj.outputs['Object'], sm.inputs[0]); L.new(sm.outputs[0], scratch.inputs['Vector']); sc = math_('MULTIPLY', math_('MULTIPLY', ramp(scratch.outputs[0], .69, .74), patchy), wear*.35, True); W = math_('MAXIMUM', W, sc); dust = math_('MULTIPLY', ramp(ao.outputs[1], .75, .25), ramp(noise(140, 4), .35, .7))
    em = new('ShaderNodeEmission')
    if mode == 'c':
        a = new('ShaderNodeMix'); a.data_type = 'RGBA'; a.inputs[6].default_value = (*c, 1); a.inputs[7].default_value = (*under, 1); L.new(W, a.inputs[0]); d = new('ShaderNodeMix'); d.data_type = 'RGBA'; d.inputs[7].default_value = (.06, .052, .042, 1); L.new(a.outputs[2], d.inputs[6]); L.new(math_('MULTIPLY', dust, .3 if name not in ('glass', 'void') else 0), d.inputs[0]); v = new('ShaderNodeMix'); v.data_type = 'RGBA'; v.blend_type = 'MULTIPLY'; v.inputs[0].default_value = 1; g = math_('MULTIPLY', math_('ADD', math_('MULTIPLY', noise(38, 6), .36), .82), math_('ADD', math_('MULTIPLY', ao.outputs[1], .75), .25)); cc = new('ShaderNodeCombineColor'); [L.new(g, cc.inputs[i]) for i in range(3)]; L.new(d.outputs[2], v.inputs[6]); L.new(cc.outputs[0], v.inputs[7]); L.new(v.outputs[2], em.inputs[0])
    else:
        r = math_('ADD', ro, math_('MULTIPLY', math_('SUBTRACT', noise(55, 6), .5), .34 if name != 'glass' else 0)); r = math_('ADD', r, math_('MULTIPLY', dust, .22 if name != 'glass' else 0)); r = math_('SUBTRACT', r, math_('MULTIPLY', W, .16), True); L.new(r, em.inputs[0])
    L.new(em.outputs[0], out.inputs[0]); return m
def main(out, N=2048, name='carbine', make=None, text=TEXT, away=AWAY):
    os.makedirs(out, exist_ok=True); bl.reset(); O = (make or build)();
    for o in O:
        if 'piece' not in o: o['piece'] = 'body'
        if o['piece'] in away: move(o, x=away[o['piece']])
    pieces = sorted({o['piece'] for o in O}); names = sorted({o['mat'] for o in O}); sc = bpy.context.scene
    for o in O:
        me = o.data; a = me.attributes.new('piece', 'INT', 'FACE'); a.data.foreach_set('value', [pieces.index(o['piece'])]*len(me.polygons)); me.materials.clear(); a = me.attributes.new('stuff', 'INT', 'FACE'); a.data.foreach_set('value', [names.index(o['mat'])]*len(me.polygons))
    with bpy.context.temp_override(active_object=O[0], selected_editable_objects=O, selected_objects=O): bpy.ops.object.join()
    o = O[0]; bpy.context.view_layer.objects.active = o; o.select_set(True); mod(o, 'TRIANGULATE'); bpy.context.view_layer.objects.active = o; o.select_set(True)
    for p in o.data.polygons: p.use_smooth = True
    o.data.materials.clear(); [o.data.materials.append(bpy.data.materials.new(n)) for n in names]; k = np.zeros(len(o.data.polygons), np.int32); o.data.attributes['stuff'].data.foreach_get('value', k); o.data.polygons.foreach_set('material_index', k)
    o.data.set_sharp_from_angle(angle=math.radians(32)); print('tris', len(o.data.polygons), 'verts', len(o.data.vertices), flush=True)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=.0016, area_weight=.2); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(margin=.0016, rotate=True); bpy.ops.object.mode_set(mode='OBJECT')
    sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.use_denoising = False; sc.render.bake.margin = 6; imgs = {}
    def bake(key, mats, kind, samples, **k):
        im = bpy.data.images.new(key, N, N, alpha=False, float_buffer=True); im.colorspace_settings.name = 'Non-Color'; sc.cycles.samples = samples
        for i, m in enumerate(mats): o.data.materials[i] = m; n = m.node_tree.nodes.new('ShaderNodeTexImage'); n.image = im; m.node_tree.nodes.active = n
        bpy.ops.object.bake(type=kind, **k); a = np.zeros(N*N*4, np.float32); im.pixels.foreach_get(a); imgs[key] = a.reshape(N, N, 4)[::-1, :, :3]; print('baked', key, flush=True)
    bake('c', [shader(n, 'c') for n in names], 'EMIT', 10); bake('r', [shader(n, 'r') for n in names], 'EMIT', 6); bake('n', [shader(n, 'n') for n in names], 'NORMAL', 6)
    # Engraving: letters float just above the surface and are caught from it
    txt = []; imgs['t'] = np.zeros((N, N, 3), np.float32)
    for s, x, y, z, h, sd in text:
        cu = bpy.data.curves.new('t', 'FONT'); cu.body = s; cu.size = h*1.4; cu.space_character = 1.12; t = bpy.data.objects.new('t', cu); sc.collection.objects.link(t); bpy.context.view_layer.update(); me = bpy.data.meshes.new_from_object(t.evaluated_get(bpy.context.evaluated_depsgraph_get())); q = bpy.data.objects.new('tm', me); sc.collection.objects.link(q); bpy.data.objects.remove(t); me.transform(Matrix(((0, 0, sd, x+sd*.0003), (sd, 0, 0, y), (0, 1, 0, z), (0, 0, 0, 1)))); txt.append(q)
    wm = bpy.data.materials.new('w'); wm.use_nodes = True; wn = wm.node_tree.nodes; wn.clear(); e = wn.new('ShaderNodeEmission'); wm.node_tree.links.new(e.outputs[0], wn.new('ShaderNodeOutputMaterial').inputs[0])
    for q in txt: q.data.materials.clear(); q.data.materials.append(wm); q.select_set(True)
    bpy.context.view_layer.objects.active = o; mm = []
    for n in names: m = bpy.data.materials.new('k'+n); m.use_nodes = True; mm.append(m)
    if txt: sc.render.bake.margin = 0; bake('t', mm, 'EMIT', 8, use_selected_to_active=True, cage_extrusion=.0008, max_ray_distance=.0012)
    ink = imgs['t'][..., :1].clip(0, 1)
    for q in txt: bpy.data.objects.remove(q)
    srgb = lambda v: np.where(v <= .0031308, v*12.92, 1.055*np.maximum(v, 1e-9)**(1/2.4)-.055); c = imgs['c']*(1-ink*.85)+ink*.85*np.array([.33, .33, .32]); from PIL import Image
    Image.fromarray((np.dstack([srgb(c), imgs['r'][..., :1]]).clip(0, 1)*255+.5).astype(np.uint8), 'RGBA').save(f'{out}/{name}.col.png', compress_level=1); n = imgs['n']; Image.fromarray((np.dstack([n[..., 0]]*3+[n[..., 1]]).clip(0, 1)*255+.5).astype(np.uint8), 'RGBA').save(f'{out}/{name}.nor.png', compress_level=1)
    p, n, u, mi = bl.arrays(o, 32); u = u.copy(); u[:, 1] = 1-u[:, 1]; pc = np.zeros(len(o.data.polygons), np.int32); o.data.attributes['piece'].data.foreach_get('value', pc); pc = np.repeat(pc, 3); res = {}; o.data.calc_loop_triangles()
    for k, piece in enumerate(pieces):
        s = pc == k; p[s, 0] -= away.get(piece, 0); mt = np.array([METAL.get(names[i], 0) for i in mi[s]]); ix, (a, b, c_, d) = bl.weld(p[s], n[s], u[s], mt[:, None]); res.update({piece+'_p': bl.yup(a).astype(np.float32), piece+'_n': bl.yup(b).astype(np.float32), piece+'_u': c_.astype(np.float32), piece+'_m': d.astype(np.float32), piece+'_i': ix}); print(piece, len(ix)//3, 'tris', len(a), 'verts', np.round(a.min(0), 3), np.round(a.max(0), 3))
    np.savez(f'{out}/{name}.npz', **res)
if __name__ == '__main__': main(sys.argv[1], int(sys.argv[2]) if len(sys.argv) > 2 else 2048)
