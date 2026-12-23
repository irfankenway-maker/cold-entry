"""The flashbang and the door charge, one 1024 picture for both. Upright: z is up here, y up in the game. python3 tools/gear.py OUT [size]"""
import sys, os, math
sys.path.insert(0, os.path.dirname(__file__))
import carbine as C
from carbine import side, cyl, lathe, P, box, tube, cut
C.MATS.update({'can2': ((.075, .08, .078), .42, .6, (.4, .4, .4), .05), 'olive': ((.075, .082, .042), .55, .3, (.2, .2, .14), .05), 'tape': ((.012, .012, .013), .38, 0, (.05, .05, .05), .05), 'cord': ((.2, .19, .05), .6, 0, (.3, .3, .1), .08), 'band': ((.30, .3, .28), .5, .2, (.3, .3, .3), .02), 'red': ((.4, .02, .01), .35, 0, (.4, .1, .1), 0)}); C.METAL['can2'] = .7
def bang():
    O = []; A = O.append; Z = lambda prof, mat, n=20, at=(0, 0, 0): A(lathe(prof, n, mat, at, 'Z')); hx = lambda z0, z1, r, c: A(C.bl.extrude([(r*math.cos(math.pi/6+i*math.pi/3), r*math.sin(math.pi/6+i*math.pi/3)) for i in range(6)], z0, z1, 'xy', 'can2', bevel=c, seg=2))
    Z([(0, -.05), (.0205, -.05), (.0205, .046), (0, .046)], 'can2', 24); hx(-.0605, -.049, .0262, .0022); hx(.0455, .0565, .0262, .0022); Z([(.0209, -.006), (.0213, -.0055), (.0213, .0055), (.0209, .006)], 'band', 24)
    for r in range(2):
        for i in range(6):
            a = i*math.pi/3+(r*.5)*math.pi/3; z = (-.028, .026)[r]; x, y = math.cos(a)*.0198, math.sin(a)*.0198; o = C.bl.lathe([(0, .001), (.0056, .001), (.0056, .00145), (.0068, .00145), (.0068, 0)], 12, 'void', (1, 1, 1), (0, 0, 0), 'z'); q = C.Vector((0, 0, 1)).rotation_difference(C.Vector((math.cos(a), math.sin(a), 0))).to_matrix().to_4x4(); o.data.transform(q); o.data.transform(C.Matrix.Translation((x, y, z))); A(o)
    Z([(0, .056), (.0125, .056), (.0125, .064), (.0098, .066), (.0098, .078), (.0075, .08), (0, .08)], 'steel', 16); A(box(-.006, -.004, .072, .006, .0135, .0815, 'steel', bevel=.001, seg=1)); [P(o, 'bang') for o in O]; n = len(O)
    A(side([(.002, .0828), (.016, .0828), (.0225, .079), (.0285, .066), (.0285, -.022), (.0265, -.034), (.0255, -.033), (.0272, -.022), (.0272, .066), (.0216, .0778), (.0158, .0815), (.002, .0815)], -.0062, .0062, 'olive', .0004, 1)); P(O[-1], 'lever')
    ring = [(math.cos(a)*.0125-.0225, -.001, .0755+math.sin(a)*.0125) for a in [i*2*math.pi/16 for i in range(17)]]; A(tube(ring, .0011, 5, 'steel')); A(tube([(-.0105, -.001, .0755), (.0095, -.001, .0755)], .0011, 5, 'steel')); P(O[-1], 'pin'); P(O[-2], 'pin'); return O
def charge():
    O = []; A = O.append; H = .46
    A(box(-.026, .0, -H, .026, .011, H, 'olive', bevel=.003, seg=2)); A(box(-.031, .0, -H-.012, .031, .006, H+.012, 'tape', bevel=.0015, seg=1))
    for z in (-.4, -.24, .24, .4): A(box(-.034, -.0005, z-.017, .034, .0125, z+.017, 'tape', bevel=.002, seg=1))
    for s in (-1, 1): A(tube([(s*.012+math.sin(i*.8)*.0015, .0135, -H+.03+i*(2*H-.06)/22) for i in range(23)], .0027, 6, 'cord'))
    A(tube([(-.012, .0135, H-.03), (-.011, .0145, H-.008), (0, .015, H), (.011, .0145, H-.008), (.012, .0135, H-.03)], .0027, 6, 'cord')); A(tube([(-.012, .0135, -H+.03), (-.011, .0145, -H+.008), (0, .015, -H), (.011, .0145, -H+.008), (.012, .0135, -H+.03)], .0027, 6, 'cord'))
    A(box(-.036, .008, -.062, .036, .036, .062, 'poly', bevel=.004, seg=2)); A(box(-.027, .0355, -.012, .027, .0378, .046, 'rubber', bevel=.001, seg=1)); A(box(-.022, .0355, -.046, -.004, .0385, -.026, 'band', bevel=.001, seg=1)); A(lathe([(0, 0), (.0042, 0), (.0042, .004), (.003, .0055), (0, .0055)], 12, 'red', (.015, -.0355, -.036), 'Y')); o = O[-1]; C.move(o, y=.071)
    A(tube([(.03, .022, .06), (.031, .021, .1), (.029, .019, .16)], .0016, 5, 'rubber'))
    for s in (-1, 1): A(tube([(s*.02, .03, -.06), (s*.026, .036, -.085), (s*.014, .024, -.12), (s*.012, .0145, -.14)], .0014, 5, 'red' if s > 0 else 'tape'))
    [P(o, 'strip') for o in O]; return O
def make(): a = bang(); b = charge(); [C.move(o, x=.3) for o in b]; return a+b
if __name__ == '__main__':
    import numpy as np
    C.main(sys.argv[1], int(sys.argv[2]) if len(sys.argv) > 2 else 1024, 'gear', make, []); f = sys.argv[1]+'/gear.npz'; z = dict(np.load(f)); z['strip_p'][:, 0] -= .3; np.savez(f, **z)
