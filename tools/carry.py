"""What you carry besides guns, flashbangs and charges: a smoke can (its lever and pin apart), a door wedge and a shield with a window. One picture for all of them.
The can stands around its middle. The wedge lies on z = 0 with its thin end at y = 0, pointing to +y (-z in the game). The shield is drawn around the middle of its window, its outside towards +y.
python3 tools/carry.py OUT [size]"""
import sys, os, math, random
sys.path.insert(0, os.path.dirname(__file__))
import carbine as C
from carbine import side, tube, cut, P, box, lathe, extrude, move
C.MATS.update({'smoke': ((.075, .085, .078), .5, .75, (.4, .4, .38), .08), 'grey': ((.42, .43, .42), .5, .2, (.3, .3, .3), .08), 'void2': ((.005, .005, .005), .8, 0, (.1, .1, .1), 0), 'olive': ((.052, .058, .03), .55, .7, (.35, .35, .33), .07), 'ink': ((.6, .6, .56), .6, 0, (.4, .4, .4), 0), 'rub': ((.02, .02, .021), .85, .1, (.05, .05, .05), .25), 'yell': ((.5, .3, .015), .6, .25, (.2, .13, .02), .14), 'cord': ((.13, .11, .07), .9, 0, (.1, .1, .1), .3),
    'plate': ((.0165, .0175, .0185), .58, .55, (.12, .12, .125), .16), 'frame': ((.033, .034, .036), .42, .85, (.42, .42, .43), .06), 'pad': ((.02, .021, .021), .95, 0, (.03, .03, .03), .5), 'web': ((.028, .03, .026), .9, .1, (.06, .06, .05), .4), 'label': ((.45, .44, .4), .6, .1, (.3, .3, .3), .06), 'dirt': ((.01, .01, .01), .7, 0, (0, 0, 0), 0)})
C.METAL.update({'frame': .7}); R = random.Random(11)
def rod(x, y, z, r, h, mat, ax='Y', n=16): return move(lathe([(0, 0), (r, 0), (r, h*.75), (r*.78, h), (0, h)], n, mat, (0, 0, 0), ax), x, y, z)
def can():
    O = []; A = O.append; Z = lambda prof, mat, n=28: A(lathe(prof, n, mat, (0, 0, 0), 'Z')); r = .0275
    Z([(0, -.0575), (r-.003, -.0575), (r-.0012, -.0605), (r+.0006, -.0605), (r+.001, -.058), (r, -.0555), (r, .0535), (r+.001, .056), (r+.0006, .0585), (r-.0012, .0585), (r-.003, .0555), (0, .0555)], 'smoke')
    for z in (-.034, .036): Z([(r-.0002, z-.0022), (r+.0007, z-.001), (r+.0007, z+.001), (r-.0002, z+.0022)], 'smoke')
    Z([(r+.0001, -.012), (r+.0004, -.0115), (r+.0004, .0225), (r+.0001, .023)], 'grey')
    for i in range(4): a = math.pi/4+i*math.pi/2; A(move(lathe([(0, 0), (.0042, 0), (.0042, .0006), (0, .0006)], 12, 'void2', (0, 0, 0), 'Z'), math.cos(a)*.0165, math.sin(a)*.0165, .0555))
    Z([(0, .055), (.0115, .055), (.0115, .0625), (.0092, .0645), (.0092, .0765), (.007, .0785), (0, .0785)], 'steel', 18); A(box(-.006, -.004, .0705, .006, .0135, .08, 'steel', bevel=.001, seg=1)); return [P(o, 'smokecan') for o in O]
def lever(): return [P(side([(.002, .0813), (.016, .0813), (.0235, .0775), (.0305, .0645), (.0305, -.026), (.0285, -.038), (.0275, -.037), (.0292, -.026), (.0292, .0645), (.0226, .0763), (.0158, .08), (.002, .08)], -.0068, .0068, 'smoke', .0004, 1), 'smokelever')]
def pull():
    ring = [(math.cos(i*math.pi/9)*.014-.024, -.001, .074+math.sin(i*math.pi/9)*.014) for i in range(19)]; return [P(o, 'smokepin') for o in (tube(ring, .0012, 6, 'steel'), tube([(-.0105, -.001, .074), (.0095, -.001, .074)], .0012, 6, 'steel'))]
def wedge():
    O = []; A = O.append; L, w, h = .125, .026, .034; A(side([(0, 0), (0, .0025), (-L*.86, h-.001), (-L*.97, h), (-L, h-.004), (-L, 0)], -w, w, 'yell', .0022, 2)); A(box(-w-.0006, -L-.0006, -.0002, w+.0006, -.012, .0045, 'rub', bevel=.0012, seg=1))
    for i in range(7): t = .2+i*.09; y = -L*t; z = .0025+(h-.0035)*t/.86; o = box(-w+.004, -.003, -.0004, w-.004, .003, .0016, 'rub', bevel=.0007, seg=1); move(o, rx=-math.atan2(h, L)); A(move(o, 0, y, z))
    A(rod(0, -L+.012, h-.002, .0052, .0022, 'steel', 'Z')); A(tube([(0, -L+.004, h*.55), (0, -L-.012, h*.62), (.007, -L-.03, h*.5), (.009, -L-.046, .012), (0, -L-.054, .004), (-.009, -L-.046, .012), (-.007, -L-.03, h*.5), (0, -L-.012, h*.62)], .0021, 7, 'cord')); return [P(o, 'wedge') for o in O]
def rounded(x0, z0, x1, z1, r, n=5):
    q = []
    for cx, cz, a in ((x1-r, z1-r, 0), (x0+r, z1-r, 90), (x0+r, z0+r, 180), (x1-r, z0+r, 270)): q += [(cx+r*math.cos(math.radians(a+90*i/n)), cz+r*math.sin(math.radians(a+90*i/n))) for i in range(n+1)]
    return q
def shield():
    O = []; A = O.append; X, T, B, w, h = .25, .165, -.72, .197, .108
    pl = extrude(rounded(-X, B, X, T, .05), 0, .011, 'xz', 'plate', bevel=.0025, seg=2); cut(pl, box(-w, -.05, -h, w, .05, h, 'frame')); A(pl)
    rim = rounded(-X, B, X, T, .05, 6); A(tube([(x, .0055, z) for x, z in rim]+[(rim[0][0], .0055, rim[0][1])], .0085, 10, 'rub'))
    for y0, y1 in ((-.013, .001), (.0105, .02)):  # the window is held between two frames
        fr = extrude(rounded(-w-.026, -h-.026, w+.026, h+.026, .02, 4), y0, y1, 'xz', 'frame', bevel=.0022, seg=2); cut(fr, extrude(rounded(-w+.004, -h+.004, w-.004, h-.004, .014, 4), y0-.02, y1+.02, 'xz', 'frame')); A(fr)
    for i in range(6):
        x = -w-.013+i*(2*w+.026)/5
        for z in (-h-.013, h+.013): A(rod(x, -.0125, z, .0062, -.0045, 'steel')); A(box(x-.0042, -.0178, z-.0009, x+.0042, -.0166, z+.0009, 'void2'))
    for z in (-.036, .036):
        for x in (-w-.013, w+.013): A(rod(x, -.0125, z, .0062, -.0045, 'steel')); A(box(x-.0009, -.0178, z-.0042, x+.0009, -.0166, z+.0042, 'void2'))
    # Inside: a pad for the arm, the grip on its bracket, a strap for the forearm and a carrying strap
    A(box(-.115, -.017, -.53, .115, .0, -.262, 'pad', bevel=.009, seg=3)); [A(box(-.11, -.0186, -.5+i*.045, .11, -.0165, -.4975+i*.045, 'web')) for i in range(6)]
    for x in (-.085, .085): A(box(x-.017, -.008, -.232, x+.017, .001, -.158, 'frame', bevel=.002)); A(side([(-.002, -.226), (-.05, -.21), (-.056, -.196), (-.05, -.182), (-.002, -.166)], x-.006, x+.006, 'frame', .002, 2)); [A(rod(x, -.0075, z, .0045, -.003, 'steel', n=10)) for z in (-.224, -.166)]
    A(lathe([(0, -.08), (.0142, -.08), (.0155, -.074), (.0155, .074), (.0142, .08), (0, .08)], 22, 'rub', (0, 0, 0), 'X')); move(O[-1], 0, -.045, -.196); [A(move(lathe([(.0152, -.0035), (.0167, -.0025), (.0167, .0025), (.0152, .0035)], 22, 'rub', (0, 0, 0), 'X'), -.06+i*.015, -.045, -.196)) for i in range(9)]
    A(extrude([(-.13, 0), (-.105, -.052), (-.05, -.075), (.05, -.075), (.105, -.052), (.13, 0), (.124, 0), (.101, -.047), (.049, -.07), (-.049, -.07), (-.101, -.047), (-.124, 0)], -.445, -.385, 'xy', 'web', bevel=.0008, seg=1)); A(box(.02, -.079, -.45, .06, -.0735, -.38, 'frame', bevel=.0015)); [A(box(x-.016, -.006, -.45, x+.016, .001, -.38, 'frame', bevel=.0015)) for x in (-.13, .13)]
    A(box(.142, -.0012, -.31, .232, .0, -.255, 'label', bevel=.0004, seg=1)); A(box(.148, -.0016, -.268, .226, -.001, -.261, 'dirt')); [A(box(.148, -.0016, -.281-i*.0075, .148+R.uniform(.045, .078), -.001, -.2785-i*.0075, 'dirt')) for i in range(4)]
    A(box(-.12, .011, -.36, .12, .0118, -.285, 'plate', bevel=.0004, seg=1)); return [P(o, 'shield') for o in O]
OFF = {'smokecan': 0, 'smokelever': .3, 'smokepin': .45, 'wedge': .7, 'shield': 1.6}
def make(): return [o for f in (can, lever, pull, wedge, shield) for o in f()]
if __name__ == '__main__': C.main(sys.argv[1], int(sys.argv[2]) if len(sys.argv) > 2 else 1024, 'carry', make, [], OFF)
