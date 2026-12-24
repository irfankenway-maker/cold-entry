"""Things in a raid that are neither guns nor what the raid is about: so far the fuse box in the hall (its case, the cover on its hinge and the main switch are apart, so they can move). One picture for all of them.
Each has its front towards -y here (+z in the game). python3 tools/extras.py OUT [size]"""
import sys, os, math, random
sys.path.insert(0, os.path.dirname(__file__))
import carbine as C
from carbine import tube, cut, P, box, lathe, move
C.MATS.update({'paint': ((.40, .41, .39), .5, .1, (.3, .3, .3), .12), 'inner': ((.30, .31, .31), .6, .1, (.25, .25, .25), .08), 'dark': ((.03, .032, .034), .6, .35, (.2, .2, .2), .1), 'cream': ((.50, .47, .38), .45, 0, (.4, .4, .35), .06), 'togg': ((.025, .026, .03), .4, 0, (.1, .1, .1), .04), 'red': ((.45, .015, .012), .36, 0, (.4, .1, .1), .05), 'paper': ((.68, .66, .6), .8, 0, (.6, .6, .5), .05), 'ink': ((.02, .022, .035), .7, 0, (.02, .02, .03), 0), 'yell': ((.60, .40, .02), .4, 0, (.4, .3, .1), .04), 'zinc': ((.36, .37, .38), .42, .4, (.5, .5, .5), .1), 'green': ((.02, .2, .06), .4, 0, (.1, .2, .1), .04)})
C.METAL.update({'zinc': .9}); R = random.Random(7); W, H, D, T = .155, .42, .095, .004
def rod(x, y, z, r, h, mat, ax='Z', n=16): return move(lathe([(0, 0), (r, 0), (r, h*.8), (r*.8, h), (0, h)], n, mat, (0, 0, 0), ax), x, y, z)
def fuse():
    O = []; A = O.append; shell = box(-W, -D, 0, W, 0, H, 'paint', bevel=.006, seg=2); cut(shell, box(-W+T, -D-.02, T, W-T, -T, H-T, 'inner')); A(shell); A(box(-W+T, -.022, T, W-T, -T, H-T, 'inner'))
    A(box(-W+.014, -.066, .022, W-.014, -.062, H-.03, 'cream', bevel=.0015, seg=1))  # the plate in front of the wires, with two rows of switches in it
    for r, z in enumerate((.085, .185)):
        A(box(-.118, -.0675, z-.026, .118, -.0655, z+.026, 'togg'))
        for i in range(8):
            x = -.1015+i*.029; A(box(x-.0135, -.078, z-.024, x+.0135, -.064, z+.024, 'cream', bevel=.0018, seg=1)); up = 1 if (r, i) != (0, 5) else -1; b = box(-.0045, -.0135, -.007, .0045, 0, .007, 'togg', bevel=.0012, seg=1); move(b, x, -.0765, z+up*.006, rx=up*.5); A(b); A(box(x-.009, -.0668, z-.038, x+.009, -.0662, z-.03, 'paper'))
            if R.random() < .8: A(box(x-.006, -.0671, z-.0355, x-.006+R.uniform(.005, .012), -.0667, z-.0335, 'ink'))
    A(box(-.036, -.074, .262, .036, -.064, .355, 'dark', bevel=.003)); [A(box(s*.03-.004, -.082, .275, s*.03+.004, -.072, .342, 'dark', bevel=.0015, seg=1)) for s in (-1, 1)]  # where the main switch turns
    A(box(-.118, -.0668, .285, -.056, -.0662, .345, 'paper')); [A(box(-.112, -.0671, .335-i*.0075, -.112+R.uniform(.025, .05), -.0667, .3372-i*.0075, 'ink')) for i in range(6)]; A(box(.06, -.0668, .3, .112, -.0662, .345, 'yell', bevel=.0004, seg=1))
    z = .323; A(box(.0835, -.0672, z-.004, .0885, -.0667, z+.013, 'ink')); A(box(.0835, -.0672, z-.013, .0885, -.0667, z-.008, 'ink'))
    for x in (-W+.02, W-.02):
        for q in (.03, H-.04): A(rod(x, -.066, q, .004, .002, 'zinc', 'Y', 10))
    for z in (.05, H-.05): A(tube([(-W, -D+.002, z-.016), (-W, -D+.002, z+.016)], .004, 8, 'zinc'))
    A(tube([(.06, -.045, H-.002), (.06, -.045, H+.95)], .0125, 14, 'zinc')); A(move(lathe([(0, 0), (.019, 0), (.019, .012), (.015, .02), (0, .02)], 18, 'zinc', (0, 0, 0), 'Z'), .06, -.045, H-.001)); A(tube([(-.05, -.04, H-.002), (-.05, -.03, H+.95)], .006, 10, 'cream'))
    for q in (.22, .72): A(box(.038, -.03, H+q-.008, .082, 0, H+q+.008, 'zinc', bevel=.002, seg=1)); A(box(.044, -.06, H+q-.008, .076, -.03, H+q+.008, 'zinc', bevel=.004, seg=1))
    return [P(o, 'fuse') for o in O]
def cover():  # turns about its left edge, which is x = 0 here
    O = []; A = O.append; w = 2*W; lid = box(0, -.014, .001, w, 0, H-.001, 'paint', bevel=.004, seg=2); cut(lid, box(T, -.011, T, w-T, .01, H-T, 'inner')); A(lid); A(box(.05, -.0148, .24, .26, -.0138, .36, 'inner', bevel=.0008, seg=1))
    A(box(w-.034, -.022, .19, w-.014, -.012, .23, 'zinc', bevel=.003)); A(box(w-.03, -.028, .2, w-.018, -.02, .222, 'dark', bevel=.002, seg=1)); A(box(.122, -.0152, .10, .188, -.0142, .158, 'yell', bevel=.0004, seg=1)); A(box(.1525, -.0156, .122, .1575, -.0151, .15, 'ink')); A(box(.1525, -.0156, .108, .1575, -.0151, .115, 'ink'))
    A(box(.05, -.0108, .15, .25, -.0102, .37, 'paper')); [A(box(.06, -.0106, .355-i*.013, .06+R.uniform(.06, .17), -.0097, .3585-i*.013, 'ink')) for i in range(15)]
    for z in (.05, H-.05): A(box(-.002, -.006, z-.014, .018, .001, z+.014, 'zinc', bevel=.0015, seg=1))
    return [P(o, 'cover') for o in O]
def lever():  # the main switch: up is on
    O = []; A = O.append; A(move(lathe([(0, -.03), (.0075, -.03), (.0075, .03), (0, .03)], 18, 'zinc', (0, 0, 0), 'X'), 0, 0, 0)); A(box(-.024, -.012, -.004, -.018, .0, .042, 'zinc', bevel=.0015, seg=1)); A(box(.018, -.012, -.004, .024, .0, .042, 'zinc', bevel=.0015, seg=1)); A(box(-.029, -.022, .034, .029, .002, .056, 'red', bevel=.005, seg=2)); return [P(o, 'lever') for o in O]
OFF = {'fuse': 0, 'cover': .6, 'lever': 1.2}
def make(): return [o for f in (fuse, cover, lever) for o in f()]
if __name__ == '__main__': C.main(sys.argv[1], int(sys.argv[2]) if len(sys.argv) > 2 else 1024, 'extra', make, [], OFF)
