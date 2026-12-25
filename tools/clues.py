"""What the story before a raid leaves lying about in the house: photos, a map, money, passports, pills, a radio, and on the floor a crate of rifles, a painting, sacks, blankets, a drum.
Two pictures: `clue` for what lies on a table, `store` for what stands on the floor. Each piece stands on z = 0 around the middle, its front towards -y here (+z in the game). python3 tools/clues.py OUT clue|store [size]"""
import sys, os, math, random
sys.path.insert(0, os.path.dirname(__file__))
import goals as G
from goals import C, turn, lines
from carbine import tube, cut, P, box, lathe, extrude, move, side
C.MATS.update({
    'photo': ((.62, .61, .58), .32, 0, (.6, .6, .6), .01), 'pgrey': ((.2, .2, .2), .32, 0, (.2, .2, .2), .02), 'pdark': ((.045, .045, .05), .32, 0, (.05, .05, .05), .02), 'pskin': ((.36, .33, .3), .32, 0, (.3, .3, .3), .02), 'psky': ((.42, .43, .44), .32, 0, (.4, .4, .4), .01),
    'chart': ((.6, .57, .47), .8, .2, (.75, .72, .62), .04), 'green': ((.36, .43, .27), .8, 0, (.4, .45, .3), .04), 'water': ((.3, .42, .47), .8, 0, (.3, .4, .45), .03), 'road': ((.62, .4, .14), .8, 0, (.6, .4, .2), .02), 'street': ((.42, .4, .35), .8, 0, (.4, .4, .4), .02),
    'note': ((.33, .36, .26), .8, .1, (.42, .43, .35), .1), 'noteb': ((.23, .27, .17), .8, 0, (.3, .3, .2), .1), 'strap': ((.62, .58, .5), .75, 0, (.6, .6, .5), .05), 'wine': ((.16, .012, .02), .55, .3, (.25, .08, .07), .1), 'navy': ((.012, .022, .07), .55, .3, (.07, .08, .13), .1), 'gold': ((.55, .36, .1), .3, .1, (.6, .4, .15), .02),
    'pill': ((.62, .62, .6), .5, 0, (.6, .6, .6), .03), 'teal': ((.03, .23, .25), .5, 0, (.05, .3, .3), .02), 'foil': ((.42, .42, .43), .24, .2, (.6, .6, .6), .08), 'pink': ((.5, .13, .15), .5, 0, (.5, .2, .2), .02), 'wood': ((.2, .115, .05), .7, .25, (.33, .22, .12), .3), 'woodd': ((.09, .048, .022), .65, .3, (.2, .12, .07), .3), 'straw': ((.42, .31, .13), .9, 0, (.5, .4, .2), .5), 'stamp': ((.04, .032, .026), .8, 0, (.05, .04, .03), .1),
    'iron': ((.075, .05, .035), .7, .6, (.2, .17, .15), .4), 'sack': ((.33, .31, .26), .9, .1, (.6, .6, .55), .25), 'sackb': ((.05, .13, .27), .8, 0, (.1, .2, .3), .2), 'wool': ((.2, .215, .15), .95, 0, (.27, .28, .21), .22), 'woolb': ((.3, .085, .06), .95, 0, (.38, .14, .1), .2), 'woolc': ((.4, .36, .28), .95, 0, (.47, .43, .35), .22), 'skin': ((.52, .46, .36), .6, .1, (.5, .45, .35), .12), 'drumr': ((.24, .012, .016), .3, .4, (.35, .3, .25), .04), 'drumc': ((.55, .56, .57), .16, .3, (.7, .7, .7), .02),
    'felt': ((.02, .1, .05), .95, 0, (.05, .15, .08), .4), 'sheet': ((.5, .49, .46), .9, 0, (.5, .5, .5), .3), 'oil1': ((.16, .1, .045), .35, 0, (.2, .1, .05), .2), 'oil2': ((.34, .24, .11), .35, 0, (.3, .2, .1), .2), 'oil3': ((.09, .13, .12), .35, 0, (.1, .1, .1), .2), 'oil4': ((.45, .4, .28), .35, 0, (.4, .4, .3), .2), 'oil5': ((.025, .022, .018), .35, 0, (.02, .02, .02), .2), 'screen': ((.012, .03, .035), .08, 0, (.02, .02, .02), 0), 'code': ((.16, .55, .4), .3, 0, (.2, .6, .4), 0), 'key': ((.05, .05, .053), .6, .2, (.1, .1, .1), .05)})
C.METAL.update({'gold': 1, 'foil': .9, 'iron': .7, 'drumc': 1}); R = random.Random(11); pi = math.pi
def disc(x, y, z, r, h, mat, n=24): return lathe([(0, 0), (r, 0), (r, h), (0, h)], n, mat, (x, y, z), 'Z')
def poly(pts, z, h, mat): return extrude(pts, z, z+h, 'xy', mat)
def oval(x, y, a, b, n=16): return [(x+a*math.cos(2*pi*i/n), y+b*math.sin(2*pi*i/n)) for i in range(n)]
def done(O, k): return [P(o, k) for o in O]
# ---- on a table
def prints():
    O = []
    def one(k, x, y, a, z):
        w, h = (.05, .066) if k != 'house' else (.066, .05); Q = [box(-w, -h, 0, w, h, .0007, 'photo'), box(-w+.005, -h+.005, .0007, w-.005, h-.005, .0009, 'psky' if k == 'house' else 'pgrey')]; t = .0009
        if k == 'house':
            Q += [box(-w+.005, -h+.005, t, w-.005, -.022, t+.0001, 'pgrey'), poly([(-.04, -.022), (.03, -.022), (.03, .014), (-.005, .034), (-.04, .014)], t, .0002, 'pdark')]; Q += [box(a_, b_, t+.0002, a_+.01, b_+.011, t+.0003, 'psky') for a_ in (-.03, -.008, .012) for b_ in (-.01, .008) if (a_, b_) != (-.008, -.01)]
        else:
            s = {'man': 0, 'man2': .012, 'pair': -.018}[k]; Q += [poly([(s-.036, -h+.005), (s+.036, -h+.005), (s+.03, -.026), (s+.012, -.016), (s-.012, -.016), (s-.03, -.026)], t, .0002, 'pdark'), poly(oval(s, .006, .0145, .0195), t+.0002, .0001, 'pskin'), poly([(s-.015, .008)]+[(s+.0155*math.cos(q), .011+.0165*math.sin(q)) for q in [pi*(1-i/8) for i in range(9)]]+[(s+.015, .008), (s+.01, .016), (s-.01, .016)], t+.0003, .0001, 'pdark')]
            if k == 'pair': q = .024; Q += [poly([(q-.022, -h+.005), (q+.018, -h+.005), (q+.018, -.03), (q+.004, -.024), (q-.012, -.026)], t, .0002, 'pdark'), poly(oval(q-.002, -.006, .0115, .015), t+.0002, .0001, 'pskin')]
        for o in Q: move(o, x, y, z, rz=a); O.append(o)
        return x, y, z+.0013
    one('house', -.11, .03, .25, 0); one('man', -.03, .05, -.12, .0011); one('pair', .06, .04, .16, .0022); one('man2', .125, -.02, -.3, .0033); x, y, z = one('man', -.07, -.055, -.32, .0033); one('house', .03, -.06, .1, .0044)
    # one face has a ring around it in red
    o = tube([(.0165*math.cos(i*pi/12), .006+.022*math.sin(i*pi/12), 0) for i in range(25)], .0009, 5, 'band'); move(o, -.07, -.055, z+.0002, rz=-.32); O.append(o); return done(O, 'prints')
def chart():
    O = []; w, d = .29, .21; t = .0006
    # folded once in four by three: every other fold stands up a little
    def h(x, y): u = (x+w)/(2*w)*4; v = (y+d)/(2*d)*3; return .0045*(1-abs(u % 2-1))+.003*(1-abs(v % 2-1))
    n, m = 32, 24; V = []; F = []
    for s in (0, 1):
        for j in range(m+1):
            for i in range(n+1): x = -w+2*w*i/n; y = -d+2*d*j/m; V.append((x, y, h(x, y)+(t if s else 0)))
    k = (n+1)*(m+1); at = lambda i, j: j*(n+1)+i
    for j in range(m):
        for i in range(n): a, b, c, e = at(i, j), at(i+1, j), at(i+1, j+1), at(i, j+1); F += [(e, c, b, a), (k+a, k+b, k+c, k+e)]
    ring = [at(i, 0) for i in range(n)]+[at(n, j) for j in range(m)]+[at(i, m) for i in range(n, 0, -1)]+[at(0, j) for j in range(m, 0, -1)]
    F += [(a, b, k+b, k+a) for a, b in zip(ring, ring[1:]+ring[:1])]; O.append(C.bl.obj('m', V, F, 'chart'))
    def strip(p, r, mat, up=.0002): # follows the folds
        q = []
        for (x0, y0), (x1, y1) in zip(p, p[1:]):
            c = max(1, int(math.hypot(x1-x0, y1-y0)/.02))
            for i in range(c): a = i/c; q.append((x0+(x1-x0)*a, y0+(y1-y0)*a))
        q.append(p[-1]); v = []; f = []
        for i, (x, y) in enumerate(q):
            a, b = q[max(0, i-1)], q[min(len(q)-1, i+1)]; dx, dy = b[0]-a[0], b[1]-a[1]; l = math.hypot(dx, dy) or 1; nx, ny = -dy/l*r, dx/l*r
            for s in (1, -1): X = max(-w+.012, min(w-.012, x+nx*s)); Y = max(-d+.012, min(d-.012, y+ny*s)); v.append((X, Y, h(X, Y)+t+up))
        for i in range(len(q)-1): f.append((2*i, 2*i+1, 2*i+3, 2*i+2))
        o = C.bl.obj('s', v, f, mat); 
        if o.data.polygons[0].normal.z < 0: o.data.flip_normals()
        return o
    def patch(x, y, a, b, mat): return strip([(x-a, y), (x+a, y)], b, mat, .00012)
    for q in ((-.17, .1, .07, .05), (.13, -.12, .09, .045), (.2, .12, .05, .06), (-.2, -.13, .05, .03)): O.append(patch(*q, 'green'))
    O.append(strip([(-.29, -.05), (-.2, -.03), (-.12, -.06), (-.03, -.02), (.05, -.03), (.12, .03), (.2, .02), (.29, .06)], .013, 'water', .00022))
    for i in range(9): x = -.26+i*.065; O.append(strip([(x+R.uniform(-.01, .01), -.2), (x+R.uniform(-.02, .02), 0), (x+R.uniform(-.01, .01), .2)], .0011, 'street', .0003))
    for i in range(6): y = -.17+i*.068; O.append(strip([(-.28, y+R.uniform(-.01, .01)), (0, y+R.uniform(-.02, .02)), (.28, y+R.uniform(-.01, .01))], .0011, 'street', .00032))
    O += [strip([(-.28, .15), (-.1, .06), (.02, .05), (.12, -.05), (.28, -.09)], .0032, 'road', .0004), strip([(-.06, -.2), (-.02, .05), (.05, .2)], .0032, 'road', .00042)]
    for x, y, r in ((-.02, .05, .019), (.16, -.06, .014), (-.19, .1, .014)): O.append(strip([(x+r*math.cos(i*pi/10), y+r*math.sin(i*pi/10)*.92) for i in range(21)], .0011, 'band', .0006))
    O.append(strip([(-.176, .09), (-.1, .02), (-.034, .044)], .0009, 'band', .0006)); O.append(strip([(-.005, .042), (.08, .0), (.148, -.052)], .0009, 'band', .0006))
    return done(O, 'chart')
def pencil(): return done([move(lathe([(0, 0), (.0005, .0), (.0037, .012), (.0037, .13), (.003, .135), (0, .135)], 6, 'yell', (0, 0, 0), 'X'), .1, .11, .0125, rz=-.5)], 'pencil') # lies on the map, but not when the map hangs
def tack(): return done([lathe([(0, 0), (.0062, 0), (.0066, .0025), (.0052, .006), (.0026, .0072), (0, .0074)], 16, 'red', (0, 0, 0), 'Z')], 'tack') # holds it to the wall
def cash():
    O = []
    for i, (x, y, z, a) in enumerate([(-.085, -.045, 0, .03), (-.08, .03, 0, -.05), (.08, -.04, 0, -.02), (.088, .036, 0, .06), (-.08, -.04, 1, -.06), (-.083, .034, 1, .03), (.082, -.036, 1, .05), (-.02, 0, 2, .7), (.17, .06, 0, 1.2)]):
        w, d, h = .074, .0325, .0165; Q = [box(-w, -d, 0, w, d, h, 'note', bevel=.0009, seg=1)]; Q += [box(-w-.0002, -d-.0002, .002+j*.0026, w+.0002, d+.0002, .0024+j*.0026, 'noteb') for j in range(6)]
        Q += [box(-w+.004, -d+.004, h, w-.004, d-.004, h+.0002, 'noteb'), box(-w+.007, -d+.007, h+.0002, w-.007, d-.007, h+.0003, 'note'), poly(oval(.0, .0, .017, .0215, 20), h+.0003, .0001, 'noteb'), box(.05, .012, h+.0003, .063, .021, h+.0004, 'noteb'), box(-.063, -.021, h+.0003, -.05, -.012, h+.0004, 'noteb'), box(-.034, -d-.0008, -.0002, -.018, d+.0008, h+.0009, 'strap', bevel=.0005, seg=1)]
        for o in Q: move(o, x+R.uniform(-.003, .003), y, z*.0176, rz=a); O.append(o)
    return done(O, 'cash')
def passports():
    O = []; cols = ('wine', 'navy', 'wine', 'navy')
    for i, m in enumerate(cols):
        w, d, h = .044, .0625, .0045; Q = [box(-w+.0015, -d+.0015, .0006, w-.001, d-.0015, h-.0006, 'page'), box(-w, -d, 0, w, d, .0008, m, bevel=.0004, seg=1), box(-w, -d, h-.0008, w, d, h, m, bevel=.0004, seg=1), box(-w-.0004, -d, 0, -w+.001, d, h, m, bevel=.0004, seg=1)]
        Q += [box(-.022, .038, h, .022, .043, h+.0001, 'gold'), box(-.016, -.045, h, .016, -.04, h+.0001, 'gold')]+[poly(oval(0, .004, r, r, 20), h+j*.0001, .0001, c) for j, (r, c) in enumerate(((.017, 'gold'), (.0145, m), (.008, 'gold')))]
        a = R.uniform(-.35, .35); 
        for o in Q: move(o, -.075+i*.012, .01-i*.006, i*.0046, rz=a); O.append(o)
    w, d = .044, .0625; Q = [box(-2*w, -d, 0, 2*w, d, .0008, 'navy', bevel=.0004, seg=1), box(-2*w+.001, -d+.001, .0008, -.0006, d-.001, .0034, 'page', bevel=.0008, seg=1), box(.0006, -d+.001, .0008, 2*w-.001, d-.001, .0028, 'page', bevel=.0008, seg=1)]
    Q += [box(.006, -.022, .0028, .038, .02, .0029, 'pgrey'), poly([(.009, -.022), (.035, -.022), (.031, -.011), (.013, -.011)], .0029, .0001, 'pdark'), poly(oval(.022, .001, .0065, .0088), .003, .0001, 'pskin'), box(.0158, .0055, .0031, .0282, .0115, .0032, 'pdark')]+lines(.045, .016, .083, 5, .0085, .0028, .8, h=.002)+lines(.006, -.044, .084, 2, .006, .0028, .5, h=.0026)
    Q += [poly(oval(-.055, .02, .015, .015, 20), .0034, .0001, 'mark'), poly(oval(-.055, .02, .0125, .0125, 20), .0035, .0001, 'page'), box(-.066, .017, .0036, -.044, .023, .0037, 'mark'), box(-.034, -.034, .0034, -.01, -.016, .0035, 'band'), box(-.032, -.032, .0035, -.012, -.018, .0036, 'page')]
    for o in Q: move(o, .09, -.02, 0, rz=.16); O.append(o)
    return done(O, 'passports')
def pills():
    O = []
    def pack(x, y, z, a, m): 
        w, d, h = .061, .0225, .036; Q = [box(-w, -d, 0, w, d, h, 'pill', bevel=.0008, seg=1), box(-w-.0002, -d-.0002, .003, -w+.03, d+.0002, h+.0002, m, bevel=.0008, seg=1), box(-.02, -d-.0002, .02, .045, -d, .027, 'pdark'), box(-.02, -d-.0002, .011, .02, -d, .0145, m), box(-.02, -.006, h, .045, .001, h+.0002, 'pdark'), box(-.02, .007, h, .03, .0105, h+.0002, m)]
        for o in Q: move(o, x, y, z, rz=a); O.append(o)
    for x, y, z, a, m in ((-.1, .06, 0, .02, 'teal'), (.03, .062, 0, -.03, 'teal'), (-.1, .06, .0364, -.06, 'teal'), (.028, .058, .0364, .05, 'teal'), (-.04, .062, .0728, .1, 'teal'), (-.12, -.01, 0, .3, 'pink'), (.14, .03, 0, 1.3, 'pink')): pack(x, y, z, a, m)
    for x, y, a in ((.01, -.03, .2), (.05, -.065, -.35), (-.05, -.075, .9)):
        Q = [box(-.05, -.019, 0, .05, .019, .0008, 'foil', bevel=.0003, seg=1)]+[lathe([(0, 0), (.0062, 0), (.006, .003), (.004, .0046), (0, .005)], 14, 'pill', (-.0405+i*.0135, s*.009, .0008), 'Z') for i in range(7) for s in (-1, 1) if R.random() > .16]
        for o in Q: move(o, x, y, 0, rz=a); O.append(o)
    # what was really in them: a heap of white powder and a spoon
    O.append(lathe([(0, 0), (.036, 0), (.03, .004), (.018, .012), (.006, .018), (0, .0185)], 26, 'photo', (.12, -.055, 0), 'Z')); s = [tube([(.13, -.06, .012), (.155, -.07, .012), (.215, -.095, .003)], [.0035, .0018, .003], 8, 'steel')]; O += s; return done(O, 'pills')
def screens():
    O = []; w, d = .165, .115; O += [box(-w, -d, 0, w, d, .016, 'key', bevel=.004, seg=2), box(-.05, -d+.008, .0158, .05, -.035, .0164, 'dark', bevel=.0008, seg=1)]
    for j in range(5):
        for i in range(14): x = -.15+i*.0216; y = -.018+j*.0195; O.append(box(x, y, .0155, x+.0185, y+.0165, .0178, 'dark', bevel=.0012, seg=1))
    L = [box(-w, 0, 0, w, .008, .215, 'key', bevel=.003, seg=2), box(-w+.008, -.0008, .012, w-.008, .001, .207, 'screen')]
    for i in range(15): x = -.145+(i % 4 in (1, 2))*.012+(i % 7 == 3)*.012; y = .192-i*.0115; n = 0; end = R.uniform(-.09, .02)
    
    y = .19
    for i in range(15):
        x = -.148+[0, .012, .012, .024, .024, .012, 0][i % 7]; end = x+R.uniform(.05, .15)
        while x < end: q = R.uniform(.007, .024); L.append(box(x, -.0014, y, min(end, x+q), -.0008, y+.0046, 'code')); x += q+.005
        y -= .0118
    # a floor plan of switches on the right half
    for i in range(4):
        z = .17-i*.04; L.append(box(.03, -.0014, z, .14, -.0008, z+.0012, 'code')); L += [box(x-.006, -.0014, z-.006, x+.006, -.0008, z+.0072, 'code' if (i+j) % 3 else 'red') for j, x in enumerate((.045, .085, .125))]
    for o in L: turn(o, 0, 0, 0, -.24); move(o, 0, d-.002, .012); O.append(o)
    stick = box(-.009, -.03, 0, .009, .03, .008, 'dark', bevel=.0015); O.append(move(stick, .21, -.04, 0, rz=.5)); cup = lathe([(0, .004), (.034, .004), (.036, .09), (.039, .09), (.037, 0), (0, 0)][::-1], 28, 'whiteb', (0, 0, 0), 'Z'); O += [move(cup, -.225, .02, 0), disc(-.225, .02, .07, .0355, .001, 'woodd'), tube([(-.26, .02, .075), (-.283, .02, .068), (-.285, .02, .04), (-.262, .02, .02)], .005, 8, 'whiteb')]; return done(O, 'screens')
def radio():
    O = []; A = O.append; w, d, h = .2, .13, .17; A(box(-w, -d, .008, w, d, h, 'key', bevel=.005)); A(box(-w+.008, -d-.004, .018, w-.008, -d+.002, h-.01, 'dark', bevel=.002)); A(box(-w+.02, -d-.006, .1, .03, -d-.003, .15, 'glass', bevel=.0015, seg=1)); A(box(-w+.024, -d-.0068, .104, .026, -d-.006, .146, 'chart'))
    for i in range(22): x = -w+.03+i*.0088; A(box(x, -d-.0072, .128, x+.0008, -d-.0068, .128+(.012 if i % 5 == 0 else .006), 'pdark'))
    for i in range(12): x = -w+.03+i*.016; A(box(x, -d-.0072, .11, x+.006, -d-.0068, .1145, 'pdark'))
    A(box(-.077, -d-.0078, .106, -.0755, -d-.0068, .144, 'red'))
    def knob(x, z, r): A(lathe([(0, 0), (r, 0), (r*.94, .014), (r*.86, .017), (0, .017)], 26, 'dark', (0, 0, 0), 'Z')); move(O[-1], rx=pi/2); move(O[-1], x, -d-.003, z); A(box(x-.0008, -d-.0208, z, x+.0008, -d-.0195, z+r*.8, 'whiteb'))
    knob(-.09, .058, .029); knob(-.155, .055, .014); knob(-.03, .055, .014); knob(.02, .055, .014)
    for i in range(9): z = .04+i*.0125; A(box(.055, -d-.0062, z, .175, -d-.0035, z+.0065, 'void'))
    A(box(.1, -d-.006, .152, .108, -d-.0035, .158, 'red'))
    for x in (-.17, .17): A(tube([(x, -d-.002, .012), (x, -d-.03, .012), (x, -d-.036, .02), (x, -d-.036, h-.02), (x, -d-.03, h-.012), (x, -d-.002, h-.012)], .004, 8, 'steel'))
    # hand microphone on its curled wire, and the aerial wire going up
    m = box(-.028, -.041, 0, .028, .041, .026, 'dark', bevel=.007, seg=3); g = [box(-.017, .006+i*.0055, .0255, .017, .0085+i*.0055, .0266, 'steel') for i in range(5)]
    for o in [m]+g: move(o, .27, -.1, 0, rz=.35); A(o)
    q = [(.2, -.07, .05), (.225, -.08, .03)]+[(.225+.0004*i+.007*math.sin(i*1.25), -.08-.0005*i+.0, .012+.007*math.cos(i*1.25)) for i in range(26)]+[(.255, -.064, .01)]; A(tube(q, .0016, 6, 'dark')); A(tube([(.16, .1, h-.002), (.16, .1, h+.02), (.175, .11, h+.17), (.21, .13, h+.34)], .0011, 6, 'steel')); A(lathe([(0, 0), (.007, 0), (.007, .012), (.003, .02), (0, .02)], 14, 'brass', (.16, .1, h), 'Z')); return done(O, 'radio')
def pad():
    O = []; w, d = .105, .148; O += [box(-w-.004, -d-.004, 0, w+.004, d+.004, .002, 'dark', bevel=.0008, seg=1), box(-w, -d, .002, w, d, .008, 'paper', bevel=.0008, seg=1)]
    # rows of numbers in groups of five
    for j in range(17):
        y = .118-j*.0135
        for g in range(5):
            for i in range(5): x = -.088+g*.036+i*.0056; O.append(box(x, y, .008, x+R.uniform(.0018, .0038), y+.0058, .0081, 'ink'))
        if j in (4, 11): g = j % 5; O.append(box(-.091+g*.036, y-.003, .0081, -.058+g*.036, y-.0018, .0083, 'band'))
    O += [tube([(-w+.008+i*.0148, d-.004, .001), (-w+.008+i*.0148, d+.006, .004), (-w+.008+i*.0148, d+.004, .011), (-w+.008+i*.0148, d-.005, .0095)], .0008, 6, 'steel') for i in range(14)]
    p = lathe([(0, 0), (.0005, 0), (.0037, .012), (.0037, .15), (.0033, .15), (.0033, .16), (0, .16)], 6, 'red', (0, 0, 0), 'X'); O.append(move(p, -.03, -.05, .0118, rz=.62)); return done(O, 'pad')
def bolts():
    O = []
    def bolt(x, y, a, tilt=0): # a big rail screw, lying down
        Q = [lathe([(0, 0), (.0115, 0), (.012, .004), (.012, .1), (.021, .104), (.023, .112), (.0135, .116), (.0135, .138), (0, .14)], 18, 'iron', (0, 0, 0), 'X')]; Q += [lathe([(.0118, 0), (.0152, .003), (.0118, .006)], 18, 'iron', (.004+i*.0115, 0, 0), 'X') for i in range(7)]
        Q.append(box(.115, -.011, -.011, .14, .011, .011, 'iron', bevel=.002))
        for o in Q: move(o, x, y, .0228, rz=a); O.append(o)
    bolt(-.14, .05, .15); bolt(-.12, -.01, -.1); bolt(-.03, .09, -.6); bolt(-.06, -.07, .35)
    s = extrude([(-.0, -.013), (.3, -.016), (.33, -.036), (.375, -.036), (.375, -.018), (.345, -.017), (.338, 0), (.345, .017), (.375, .018), (.375, .036), (.33, .036), (.3, .016), (0, .013), (-.012, 0)], 0, .013, 'xy', 'steel', bevel=.0025); O.append(move(s, -.16, -.14, 0, rz=.2)); O.append(move(lathe([(0, 0), (.02, 0), (.02, .004), (.012, .004), (.012, .001), (0, .001)], 6, 'iron', (0, 0, 0), 'Z'), .14, .07, 0)); return done(O, 'bolts')
def bench():
    O = []; A = O.append # somebody has been building something: battery, wire, a clock without its back, an iron on its stand
    A(box(-.19, .02, 0, -.1, .085, .092, 'dark', bevel=.004)); A(box(-.188, .018, .018, -.102, .022, .066, 'yell')); [A(disc(x, .052, .092, .007, .011, 'steel', 14)) for x in (-.17, -.12)]
    A(lathe([(0, 0), (.038, 0), (.038, .004), (.018, .004), (.018, .05), (.038, .05), (.038, .054), (0, .054)], 28, 'dark', (-.05, .06, 0), 'Z')); [A(lathe([(.018, 0), (.0305+.001*(i % 2), 0), (.0305+.001*(i % 2), .0044), (.018, .0044)], 24, 'red', (-.05, .06, .0045+i*.0046), 'Z')) for i in range(10)]; A(tube([(-.02, .06, .02), (.01, .03, .003), (.02, -.01, .002), (-.02, -.04, .002), (-.08, -.03, .002), (-.1, -.07, .002)], .0011, 6, 'red'))
    c = [lathe([(0, 0), (.044, 0), (.046, .004), (.046, .03), (.043, .033), (0, .033)], 34, 'brass', (0, 0, 0), 'Z'), lathe([(0, .033), (.04, .033), (.04, .0335), (0, .0335)], 34, 'etch', (0, 0, 0), 'Z')]+[lathe([(0, .0335), (r, .0335), (r, .0355), (r*.3, .0355), (r*.3, .038), (0, .038)], n, m, (x, y, 0), 'Z') for x, y, r, n, m in ((.012, .012, .016, 26, 'brass'), (-.016, .006, .011, 20, 'gold'), (.0, -.02, .013, 22, 'brass'), (.024, -.012, .007, 14, 'steel'))]
    for o in c: move(o, .07, .05, 0); A(o)
    A(box(.02, -.1, 0, .16, -.02, .0018, 'pcb')); 
    for i in range(12): x, y = .03+(i % 4)*.034, -.09+(i//4)*.024; A(box(x, y, .0018, x+R.uniform(.008, .02), y+R.uniform(.006, .012), .004+R.random()*.008, R.choice(('dark', 'blue', 'steel', 'yell')), bevel=.0006, seg=1))
    A(tube([(-.18, -.11, .012), (-.1, -.09, .014)], .0085, 12, 'blue')); A(tube([(-.1, -.09, .014), (-.055, -.079, .014), (-.03, -.073, .011)], [.004, .003, .0008], 10, 'steel')); A(tube([(-.18, -.11, .012), (-.21, -.115, .006), (-.23, -.09, .003), (-.235, -.02, .003), (-.215, .05, .003)], .0026, 8, 'dark')); A(tube([(-.09, -.12, .003), (-.09, -.115, .02), (-.09, -.06, .02), (-.09, -.055, .003)], .0016, 6, 'steel'))
    return done(O, 'bench')
def cards():
    O = []
    def card(x, y, z, a, m=None):
        Q = [box(-.0315, -.044, 0, .0315, .044, .0004, 'photo')]; Q += [box(-.028, -.0405, .0004, .028, .0405, .0005, 'wine')] if not m else []
        if m:
            pip = lambda u, v, s: poly([(u, v-s), (u+s*.78, v), (u, v+s), (u-s*.78, v)], .0004, .0001, m); Q += [pip(-.025, .036, .0036), pip(.025, -.036, .0036)]+[pip(u, v, .007) for u in (-.011, .011) for v in (-.022, 0, .022)]
        for o in Q: move(o, x, y, z, rz=a); O.append(o)
    for i in range(5): card(-.16+i*.017, -.09+abs(i-2)*-.002, .0006*i, .22-i*.11, ('band', 'pdark')[i % 2])
    for i in range(5): card(.13+i*.012, .08, .0006*i, 2.9-i*.09)
    for i in range(26): O.append(box(-.0315, -.044, 0, .0315, .044, .00042, 'photo')); move(O[-1], .0+R.uniform(-.0008, .0008), .1, i*.0005, rz=.05)
    O.append(move(box(-.028, -.0405, 0, .028, .0405, .0002, 'wine'), 0, .1, .0131, rz=.05))
    for x, y, n, m in ((-.03, .0, 7, 'red'), (.012, -.012, 11, 'navy'), (.05, .012, 5, 'whiteb'), (-.005, .032, 4, 'gold')):
        for i in range(n): a = R.random()*6; u, v = x+R.uniform(-.001, .001), y+R.uniform(-.001, .001); O.append(lathe([(0, 0), (.0195, 0), (.02, .0008), (.02, .0026), (.0195, .0033), (0, .0033)], 26, m, (u, v, i*.0034), 'Z')); O += [move(move(box(.0185, -.003, .0004, .0203, .003, .003, 'photo'), rz=a+j*pi/3), u, v, i*.0034) for j in range(6)]
    # the buy-in: an old revolver
    Q = [side([(-.02, .0), (.095, .004), (.095, .021), (-.02, .024)], -.0065, .0065, 'steel', .002), lathe([(.0045, 0), (.0072, 0), (.0072, .092), (.0045, .092)], 18, 'steel', (0, 0, 0), 'Y'), lathe([(0, 0), (.0195, 0), (.0195, .038), (0, .038)], 18, 'can', (0, .012, .009), 'Y'), side([(-.02, .02), (-.025, .002), (-.048, -.045), (-.062, -.078), (-.04, -.086), (-.02, -.05), (-.004, -.012), (.01, .0)], -.0095, .0095, 'woodd', .004), tube([(0, .008, -.006), (0, .012, -.03), (0, .03, -.034), (0, .046, -.022), (0, .048, -.002)], .0022, 8, 'steel'), side([(-.02, .018), (-.034, .032), (-.03, .037), (-.012, .026)], -.003, .003, 'steel', .001)]
    move(Q[1], 0, .092, .014)
    for o in Q: move(o, 0, 0, 0, ry=pi/2); move(o, -.12, .05, .0195, rz=1.15); O.append(o)
    return done(O, 'cards')
TABLE = (prints, chart, cash, passports, pills, screens, radio, pad, bolts, bench, cards, pencil, tack)
# ---- on the floor
def rifles():
    O = []; w, d, h, t = .56, .19, .27, .018
    for z in (0, .092, .184): O += [box(-w, -d, .03+z, w, -d+t, .03+z+.086, 'wood', bevel=.002, seg=1), box(-w, d-t, .03+z, w, d, .03+z+.086, 'wood', bevel=.002, seg=1), box(-w, -d+t, .03+z, -w+t, d-t, .03+z+.086, 'wood', bevel=.002, seg=1), box(w-t, -d+t, .03+z, w, d-t, .03+z+.086, 'wood', bevel=.002, seg=1)]
    O.append(box(-w, -d, .012, w, d, .032, 'wood')); O += [box(x-.03, -d-.014, 0, x+.03, d+.014, .014, 'woodd', bevel=.002, seg=1) for x in (-.4, .4)]
    for x in (-.4, .4): O += [box(x-.028, s*d-(.014 if s < 0 else 0), .014, x+.028, s*d+(0 if s < 0 else .014), h+.03, 'woodd', bevel=.002, seg=1) for s in (-1, 1)]
    O += [tube([(s*(w+.001), -.06, .19), (s*(w+.016), -.055, .165), (s*(w+.02), 0, .15), (s*(w+.016), .055, .165), (s*(w+.001), .06, .19)], .007, 9, 'straw') for s in (-1, 1)]
    O += [box(-.2+i*.055, -d-.0006, .15, -.2+i*.055+.034, -d+.001, .2, 'stamp') for i in range(7) if i != 3]+[box(-.2, -d-.0006, .125, .08, -d+.001, .132, 'stamp')]
    O.append(box(-w+t, -d+t, .03, w-t, d-t, .17, 'straw'))
    for i in range(420): x, y = R.uniform(-w+.04, w-.04), R.uniform(-d+.03, d-.03); a = R.random()*pi; l = R.uniform(.02, .05); z = .17+R.random()*.014; u, v = l*math.cos(a), l*math.sin(a); f = lambda q, m: max(-m, min(m, q)); O.append(tube([(f(x-u, w-.022), f(y-v, d-.022), z), (x, y, z+R.uniform(.002, .02)), (f(x+u, w-.022), f(y+v, d-.022), z)], .0012, 3, 'straw'))
    def gun(y, z, flip, tilt): # an old rifle in its grease, on its side
        Q = [extrude([(-.47, -.075), (-.44, -.085), (-.2, -.03), (-.13, -.028), (-.05, -.022), (.2, -.016), (.24, -.008), (.24, .006), (-.12, .012), (-.17, .004), (-.23, .006), (-.45, -.0)], -.017, .017, 'xz', 'woodd', bevel=.006, seg=2), lathe([(0, 0), (.0105, 0), (.0085, .3), (.0075, .58), (0, .58)], 14, 'can', (-.1, 0, .016), 'X'), extrude([(-.17, .003), (.0, .003), (.0, .03), (-.15, .032), (-.17, .02)], -.012, .012, 'xz', 'can', bevel=.003), extrude([(-.06, -.025), (.01, -.022), (.014, -.09), (-.03, -.1)], -.01, .01, 'xz', 'can', bevel=.002), tube([(-.12, 0, -.026), (-.115, 0, -.05), (-.08, 0, -.052), (-.066, 0, -.024)], .0025, 7, 'can'), box(.44, -.003, .02, .452, .003, .042, 'can', bevel=.001), box(.23, -.011, -.012, .25, .011, .028, 'can', bevel=.002), tube([(-.08, .012, .022), (-.08, .03, .02), (-.075, .042, .005)], .0035, 8, 'can'), box(-.475, -.018, -.076, -.466, .018, -.001, 'can', bevel=.002)]
        for o in Q: move(o, 0, 0, 0, rx=pi/2+tilt); move(o, .0, y, z, rz=pi if flip else 0); O.append(o)
    gun(-.045, .205, False, .1); gun(.075, .212, True, -.12); gun(-.09, .238, True, .22)
    # the lid leans against the back
    L = [box(-w, -.0, i*.127, w, .016, i*.127+.122, 'wood', bevel=.002, seg=1) for i in range(3)]+[box(x-.03, -.013, 0, x+.03, 0, .376, 'woodd', bevel=.002, seg=1) for x in (-.36, .36)]
    for o in L: turn(o, 0, 0, 0, -.3); move(o, .05, d+.028, 0, rz=.03); O.append(o)
    return done(O, 'rifles')
def painting():
    O = []; w, h = .38, .3; F = []
    prof = [(0, 0), (.012, .004), (.02, .018), (.034, .022), (.044, .034), (.06, .036), (.07, .022), (.074, 0)]
    for s in (-1, 1): # mitred frame out of four pieces
        for ax in 'xz':
            a = (w if ax == 'x' else h); b = (h if ax == 'x' else w); v = []; f = []; n = len(prof)
            for e in (-1, 1):
                for u, q in prof: c = e*(a+u); v.append((c, -q, s*(b+u)) if ax == 'x' else (s*(b+u), -q, c))
            f = [(i, i+1, n+i+1, n+i) for i in range(n-1)]+[tuple(range(n)), tuple(range(2*n-1, n-1, -1)), (0, n, 2*n-1, n-1)]; o = C.bl.obj('f', v, f, 'gold'); import bmesh; bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free(); F.append(o)
    for i in range(20): a = i/20*2*pi; F.append(lathe([(0, 0), (.009, 0), (.006, .007), (0, .009)], 10, 'gold', (0, 0, 0), 'Z')); move(F[-1], rx=pi/2); c, s = math.cos(a), math.sin(a); k = min((w+.047)/max(1e-6, abs(c)), (h+.047)/max(1e-6, abs(s))); move(F[-1], c*k, -.034, s*k)
    F.append(box(-w-.004, -.003, -h-.004, w+.004, .004, h+.004, 'oil5')) # the picture itself is put on it at the end (old_master.py)
    for o in F: move(o, 0, 0, h+.074); turn(o, 0, 0, 0, -.2); move(o, 0, .0, .004); O.append(o)
    # the sheet it came in lies in front, half off a corner
    n, m = 26, 14; V = []; Q = []
    for j in range(m+1):
        for i in range(n+1): x = -.42+.62*i/n; yy = -.3+.29*j/m; V.append((x+.02*math.sin(j*.9), yy+.012*math.sin(i*.8), .004+.013*(1+math.sin(i*.9+j*.5))*math.sin(pi*j/m)*math.sin(pi*i/n)+.008*(1+math.sin(i*2.1-j*.8))*math.sin(pi*i/n)))
    Q = [(j*(n+1)+i, j*(n+1)+i+1, (j+1)*(n+1)+i+1, (j+1)*(n+1)+i) for j in range(m) for i in range(n)]; O.append(C.bl.obj('c', V, Q, 'sheet')); return done(O, 'painting')
def sacks():
    O = []
    def sack(x, y, z, a, m='sackb'):
        w, d, h = .29, .18, .055; V = []; F = []; n, k = 24, 16
        for s in (-1, 1):
            for j in range(k+1):
                for i in range(n+1): u, v = -1+2*i/n, -1+2*j/k; e = max(0, 1-abs(u)**4.5)**.55*max(0, 1-abs(v)**3.4)**.55; V.append((u*w*(1-.03*abs(v)**3), v*d*(1-.05*abs(u)**3), h+s*h*e*(1+.07*math.sin(u*9+x*30)*math.sin(v*7+y*20))*(.9 if s < 0 else 1)))
        t = (n+1)*(k+1); at = lambda i, j: j*(n+1)+i
        for j in range(k):
            for i in range(n): q = (at(i, j), at(i+1, j), at(i+1, j+1), at(i, j+1)); F += [q[::-1], tuple(t+c for c in q)]
        Q = [C.bl.obj('s', V, F, 'sack')]
        # printed band and warning square, following the top
        top = lambda u, v: h+h*(max(0, 1-abs(u)**4.5)**.55*max(0, 1-abs(v)**3.4)**.55)*(1+.07*math.sin(u*9+x*30)*math.sin(v*7+y*20))+.0012
        def print_(u0, u1, v0, v1, mt, up=0): V = []; c = 10; [V.append(((u0+(u1-u0)*i/c)*w, (v0+(v1-v0)*j/c)*d, top(u0+(u1-u0)*i/c, v0+(v1-v0)*j/c)+up)) for j in range(c+1) for i in range(c+1)]; Q.append(C.bl.obj('p', V, [(j*(c+1)+i, j*(c+1)+i+1, (j+1)*(c+1)+i+1, (j+1)*(c+1)+i) for j in range(c) for i in range(c)], mt))
        print_(-.72, -.5, -.8, .8, m); print_(-.3, .55, .2, .52, m); print_(-.3, .3, -.05, .06, 'pdark'); print_(-.3, .42, -.25, -.16, 'pdark'); print_(.45, .72, -.62, -.05, 'orange'); print_(.5, .67, -.53, -.14, 'pdark', .0006); Q += [tube([(-w*.99, yy*d, h) for yy in (-.8, -.3, .3, .8)], .004, 6, 'straw')]
        for o in Q: move(o, x, y, z, rz=a); O.append(o)
    sack(-.16, .08, 0, .04); sack(-.12, -.06, .1, -.09); sack(-.18, .06, .2, .12); sack(.3, -.02, 0, 1.45, 'sackb')
    # a white bucket with its lid half on
    O.append(lathe([(0, 0), (.115, 0), (.118, .004), (.135, .25), (.14, .25), (.14, .262), (.131, .262), (.112, .01), (0, .01)], 34, 'whiteb', (.3, -.36, 0), 'Z')); O.append(disc(.3, -.36, .2, .127, .004, 'photo', 30)); l = lathe([(0, 0), (.142, 0), (.145, .004), (.145, .014), (.138, .016), (.134, .01), (0, .01)], 34, 'whiteb', (0, 0, 0), 'Z'); O.append(move(l, .335, -.345, .268, ry=.08)); O.append(tube([(.3+.143*math.cos(a), -.36+.0-.16*math.sin(a), .235-.13*math.sin(a)) for a in [pi*i/10 for i in range(11)]], .0024, 7, 'steel')); return done(O, 'sacks')
def blankets():
    O = []
    def fold(x, y, z, a, m, w, d, t, s, m2=None): # one blanket, folded twice: soft, with two loops at the front, and a stripe near each end
        N = 26; X = [-w+2*w*i/N for i in range(N+1)]; rings = []
        for i, u in enumerate(X):
            e = min(i, N-i); q = (.72, .93, 1)[min(e, 2)]; p = []; T = t*(q*.3+.7)*(1+.07*math.sin(i*.5+s)); D = d-(.016, .004, 0)[min(e, 2)]+.005*math.sin(i*.63+s*2); r = T/4
            for j in range(9): v = D-2*D*j/8; p.append((v, .002*math.sin(v*30+s)))
            for c in (r, 3*r): p += [(-D-r*1.15*math.sin(pi*j/6), c-r*math.cos(pi*j/6)) for j in range(1, 6)]+([(-D+.004, 2*r)] if c == r else [])
            for j in range(9): v = -D+2*D*j/8; p.append((v, T+.0045*math.sin(v*17+i*.45+s)+.003*math.sin(i*1.1+v*9)))
            p += [(D+2*r*.8*math.sin(pi*j/6), T/2+T/2*math.cos(pi*j/6)) for j in range(1, 6)]; rings.append([(u, b, c) for b, c in p])
        k = len(rings[0]); bands = [(0, 3, m), (3, 5, m2 or m), (5, N-5, m), (N-5, N-3, m2 or m), (N-3, N, m)]
        for g0, g1, mm in bands:
            V = [q for g in rings[g0:g1+1] for q in g]; F = [(g*k+j, g*k+(j+1) % k, (g+1)*k+(j+1) % k, (g+1)*k+j) for g in range(g1-g0) for j in range(k)]
            if g0 == 0: F.append(tuple(range(k))[::-1])
            if g1 == N: F.append(tuple((g1-g0)*k+j for j in range(k)))
            o = C.bl.obj('w', V, [f[::-1] for f in F], mm); import bmesh; bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4]); bm.to_mesh(o.data); bm.free(); o.data.polygons.foreach_set('use_smooth', [True]*len(o.data.polygons)); O.append(move(o, x, y, z, rz=a))
        return z+t*.95
    z = fold(-.03, .05, 0, .05, 'wool', .25, .17, .086, 0, 'woolb'); z = fold(-.02, .05, z, -.06, 'woolb', .24, .165, .064, 2); z = fold(-.035, .045, z, .08, 'woolc', .238, .165, .078, 4, 'wool'); fold(-.02, .05, z, -.04, 'wool', .23, .155, .062, 7, 'woolb')
    # a rolled mat beside it, and tin plates with spoons
    sp = [(.075*(1-i/70)*math.cos(i*.42), .075*(1-i/70)*math.sin(i*.42)) for i in range(58)]; o = extrude(sp+[(a*.93, b*.93) for a, b in reversed(sp)], -.24, .24, 'xz', 'woolc'); O.append(move(o, .34, .04, .076, rz=.12)); O += [tube([(.34+.0775*math.cos(a)+.12*-s*.1, .04+s*.12, .076+.0775*math.sin(a)) for a in [2*pi*i/20 for i in range(21)]], .004, 6, 'dark') for s in (-1, 1)]
    for i in range(5): O.append(lathe([(0, .001), (.062, .001), (.082, .013), (.088, .0135), (.088, .015), (.081, .015), (.06, .003), (0, .003)], 30, 'steel', (.1+R.uniform(-.003, .003), -.24, i*.0052), 'Z'))
    O.append(lathe([(0, .002), (.036, .002), (.036, .075), (.038, .075), (.038, 0), (0, 0)][::-1], 24, 'steel', (-.08, -.25, 0), 'Z')); O.append(tube([(.06, -.27, .035), (.12, -.235, .032), (.19, -.2, .02)], [.008, .002, .004], 8, 'steel')); return done(O, 'blankets')
def drum():
    O = []; r, h = .26, .4; O.append(lathe([(0, .012), (r, .012), (r, h-.012), (0, h-.012)], 56, 'drumr', (0, 0, 0), 'Z')); O.append(lathe([(0, h-.012), (r-.004, h-.012), (r-.006, h+.004), (0, h+.004)], 56, 'skin', (0, 0, 0), 'Z'))
    for z in (0, h-.034): O.append(lathe([(r-.012, 0), (r+.013, 0), (r+.015, .004), (r+.015, .034), (r+.013, .04), (r-.006, .04), (r-.006, .036), (r-.012, .036)], 56, 'drumc', (0, 0, z), 'Z'))
    n = 10
    for i in range(n): a, b, c = 2*pi*i/n, 2*pi*(i+.5)/n, 2*pi*(i+1)/n; q = r+.019; O.append(tube([(q*math.cos(a), q*math.sin(a), h-.02), (q*math.cos(b), q*math.sin(b), .02), (q*math.cos(c), q*math.sin(c), h-.02)], .0038, 7, 'whiteb')); m = (a+b)/2; O.append(move(move(box(-.004, -.012, -.035, .006, .012, .035, 'woodd', bevel=.003), q+.001), rz=0)); o = O[-1]; move(o, 0, 0, h*.5, rz=0); move(o, -(q+.001)); move(o, q*.988*1, 0, 0); move(o, rz=m)
    # the badge on its front, a strap, and the patch where somebody opened the skin and closed it again
    for k, (s, m) in enumerate(((.085, 'gold'), (.07, 'navy'), (.035, 'gold'))): pts = [(s*math.sin(t)*(1 if k < 2 else 1), h*.5+s*math.cos(t)*1.1) for t in [2*pi*i/22 for i in range(22)]]; V = [(x, -math.sqrt((r+.0012+k*.0008)**2-x*x), z) for x, z in pts]+[(0, -(r+.0012+k*.0008), h*.5)]; O.append(C.bl.obj('b', V, [(22, (i+1) % 22, i) for i in range(22)], m)); o = O[-1]; [o.data.flip_normals() if o.data.polygons[0].normal.y > 0 else None]
    O += [box(-.09, .02, h+.0042, .1, .03, h+.0052, 'tapeb'), move(box(-.05, -.004, h+.0042, .05, .006, h+.0053, 'tapeb'), .1, .07, 0, rz=1.3), move(box(-.05, -.004, h+.0042, .05, .006, h+.0053, 'tapeb'), -.09, .07, 0, rz=1.7)]
    for s in (0, 1): p = tube([(-.19, 0, 0), (.17, 0, 0)], [.0075, .005], 12, 'wood'); e = lathe([(0, 0), (.012, .004), (.017, .02), (.014, .036), (0, .044)], 18, 'sheet', (.165, 0, 0), 'X'); [O.append(move(o, .02, -.09-s*.035, h+.013, rz=.35+s*.12)) for o in (p, e)]
    return done(O, 'drum')
FLOOR = (rifles, painting, sacks, blankets, drum)
def hang(out): # puts the old picture on the canvas: the two largest triangles that look forward
    import subprocess, numpy as np; from PIL import Image
    z = np.load(f'{out}/store.npz'); p, n, u, i = z['painting_p'], z['painting_n'], z['painting_u'], z['painting_i'].reshape(-1, 3); a = np.cross(p[i[:, 1]]-p[i[:, 0]], p[i[:, 2]]-p[i[:, 0]]); s = np.linalg.norm(a, axis=1); L = [t for t in np.argsort(-s)[:12] if n[i[t]][:, 2].mean() > .5][:2]; v = np.unique(i[L]); q = p[v]; x0, x1 = q[:, 0].min(), q[:, 0].max(); y0, y1 = q[:, 1].min(), q[:, 1].max()
    f = f'{out}/old.png'; subprocess.run([sys.executable, f'{os.path.dirname(os.path.abspath(__file__))}/old_master.py', f], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); M = Image.open(f).convert('RGB'); T = Image.open(f'{out}/store.col.png'); S = T.size[0]
    A = np.c_[u[v]*S, np.ones(len(v))]; B = np.c_[(q[:, 0]-x0)/(x1-x0)*M.size[0], (y1-q[:, 1])/(y1-y0)*M.size[1]]; K = np.linalg.lstsq(A, B, rcond=None)[0].T; x, y = u[v][:, 0]*S, u[v][:, 1]*S; r = (int(x.min())-4, int(y.min())-4, int(x.max())+5, int(y.max())+5); print('canvas', r[2]-r[0], 'x', r[3]-r[1], 'left over', np.abs(A@K.T-B).max().round(3))
    k = K.copy(); k[:, 2] += K[:, 0]*r[0]+K[:, 1]*r[1]; big = Image.new('RGB', (M.size[0]+80, M.size[1]+80)); big.paste(M.resize(big.size), (0, 0)); big.paste(M, (40, 40)); k[:, 2] += 40; w = big.transform((r[2]-r[0], r[3]-r[1]), Image.AFFINE, k.reshape(-1).tolist(), Image.BICUBIC); w.putalpha(Image.new('L', w.size, 92)); T.paste(w, r[:2]); T.save(f'{out}/store.col.png', compress_level=1)
if __name__ == '__main__':
    k = sys.argv[2]; L = TABLE if k == 'clue' else FLOOR; C.main(sys.argv[1], int(sys.argv[3]) if len(sys.argv) > 3 else 2048, k, lambda: [o for f in L for o in f()], [], {f.__name__: i*1.7 for i, f in enumerate(L)})
    if k == 'store': hang(sys.argv[1])
