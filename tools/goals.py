"""What a raid can be about: the device, a ledger, papers, a phone, a case, a cold box, a drive and a printing plate. One picture for all of them.
Each stands on z = 0 around the middle, its front towards -y here (+z in the game). python3 tools/goals.py OUT [size]"""
import sys, os, math, random
sys.path.insert(0, os.path.dirname(__file__))
import carbine as C
from carbine import side, tube, cut, P, box, lathe, extrude, move
C.MATS.update({'alu': ((.2, .205, .21), .34, .75, (.55, .55, .56), .04), 'dark': ((.03, .032, .034), .6, .35, (.2, .2, .2), .1), 'foam': ((.02, .02, .022), .95, 0, (.02, .02, .02), .4), 'wrap': ((.34, .24, .13), .72, .15, (.45, .34, .2), .12), 'tapeb': ((.012, .012, .014), .3, 0, (.05, .05, .05), .05), 'red': ((.42, .015, .012), .38, 0, (.4, .1, .1), 0), 'yell': ((.55, .36, .02), .4, 0, (.4, .3, .1), 0), 'blue': ((.02, .07, .36), .4, 0, (.1, .1, .4), 0), 'pcb': ((.012, .1, .045), .45, .1, (.3, .25, .1), .05),
    'cover': ((.018, .085, .045), .6, .55, (.16, .18, .12), .16), 'page': ((.62, .57, .45), .85, 0, (.5, .5, .4), .1), 'paper': ((.68, .66, .6), .8, 0, (.6, .6, .5), .05), 'ink': ((.02, .022, .035), .7, 0, (.02, .02, .03), 0), 'band': ((.4, .06, .03), .6, 0, (.4, .1, .1), .05), 'case': ((.115, .045, .018), .46, .7, (.26, .14, .07), .16), 'seam': ((.05, .02, .009), .55, .3, (.2, .1, .05), .1), 'brass': C.MATS['brass'], 'orange': ((.62, .13, .012), .42, .4, (.72, .4, .2), .08), 'whiteb': ((.6, .6, .58), .42, .3, (.4, .4, .4), .06), 'mark': ((.02, .1, .36), .45, 0, (.1, .1, .3), 0), 'etch': ((.11, .115, .12), .5, .3, (.4, .4, .4), .05), 'plate': ((.34, .345, .35), .2, .5, (.6, .6, .6), .02)})
C.METAL.update({'alu': .8, 'plate': 1, 'etch': .9}); R = random.Random(4)
def turn(o, a, b, c, rx):  # tips something about a line along x
    move(o, 0, -b, -c); move(o, 0, 0, 0, rx=rx); return move(o, 0, b, c)
def lines(x0, y0, x1, n, gap, z, words, mat='ink', h=.0028, t=.0001):
    O = []
    for i in range(n):
        x = x0; y = y0-i*gap; end = x1-(R.random()*.35*(x1-x0) if i % 5 == 4 else R.random()*.02)
        while x < end: w = R.uniform(.006, .02)*words; O.append(box(x, y, z, min(x+w, end), y+h, z+t, mat)); x += w+.004
    return O
def bomb():
    O = []; A = O.append; w, d, h, t = .23, .16, .12, .006
    shell = box(-w, -d, 0, w, d, h, 'alu', bevel=.012, seg=3); cut(shell, box(-w+t, -d+t, t, w-t, d-t, h+.05, 'dark')); A(shell); A(box(-w+t, -d+t, t, w-t, d-t, .03, 'foam'))
    for x in (-w-.001, w+.001):
        for y in (-d-.001, d+.001): A(box(x-.012, y-.012, .0, x+.012, y+.012, h+.004, 'dark', bevel=.006, seg=2))
    A(box(-w-.002, -d-.002, h-.012, w+.002, -d+.006, h+.002, 'steel', bevel=.002)); A(box(-w-.002, d-.006, h-.012, w+.002, d+.002, h+.002, 'steel', bevel=.002))
    for x in (-.13, .13): A(box(x-.02, -d-.008, h-.05, x+.02, -d, h-.008, 'steel', bevel=.003)); A(box(x-.012, -d-.011, h-.03, x+.012, -d-.006, h-.012, 'steel', bevel=.002))
    A(tube([(-.05, -d-.004, .06), (-.05, -d-.024, .062), (-.044, -d-.03, .064), (.044, -d-.03, .064), (.05, -d-.024, .062), (.05, -d-.004, .06)], .0055, 10, 'dark'))
    # The lid leans back on its hinges, with foam inside
    lid = box(-w, -d, 0, w, d, .045, 'alu', bevel=.012, seg=3); cut(lid, box(-w+t, -d+t, t, w-t, d-t, .2, 'dark')); L = [lid, box(-w+t, -d+t, t, w-t, d-t, .024, 'foam')]
    for i in range(-5, 6): L.append(box(i*.038-.012, -d+.012, .022, i*.038+.012, d-.012, .036, 'foam', bevel=.008, seg=2))
    for o in L: move(o, 0, d+.001, h, rx=0); turn(o, 0, d, h, math.radians(78)); move(o, 0, 0, .002); A(o)
    # Blocks in paper, taped in threes
    for r, y in enumerate((-.088, .062)):
        for i in range(3):
            x = -.165+i*.07; b = move(box(-.031, -.056, 0, .031, .056, .062, 'wrap', bevel=.005, seg=2), x, y, .028+R.random()*.003, rz=R.uniform(-.03, .03)); A(b)
        for dy in (-.03, .03): A(box(-.2, y+dy-.011, .029, .01, y+dy+.011, .0945, 'tapeb', bevel=.002, seg=1))
    # Board, battery and the clock
    A(box(.03, .02, .03, .205, .13, .0335, 'pcb', bevel=.0008, seg=1)); A(box(.04, .085, .033, .115, .12, .058, 'dark', bevel=.003)); A(box(.13, .09, .033, .195, .122, .06, 'yell', bevel=.003)); A(box(.128, .1, .0335, .197, .112, .0608, 'tapeb'))
    for i in range(7): x = .05+R.random()*.14; y = .032+R.random()*.04; A(lathe([(0, 0), (.0045, 0), (.0045, .012), (.003, .013), (0, .013)], 12, R.choice(['blue', 'steel', 'dark']), (0, 0, 0), 'Z')); move(O[-1], x, y, .0335)
    A(side([(-.125, .03), (-.02, .03), (-.02, .118), (-.045, .1185), (-.118, .066), (-.125, .058)], .028, .212, 'dark', .003)); s = .0725/.0897; c = math.atan2(.0525, .073)
    fr = box(-.082, -.036, 0, .082, .036, .0025, 'glass', bevel=.001, seg=1); move(fr, .12, -.0815, .0925, rx=c); A(fr); A(move(lathe([(0, 0), (.004, 0), (.004, .003), (0, .0045)], 12, 'red', (0, 0, 0), 'Z'), .2, -.032, .119))
    # Wires from the blocks to the board
    for i, m in enumerate(('red', 'yell', 'blue', 'red', 'yell', 'blue')):
        x = -.165+(i % 3)*.07; y = -.088 if i < 3 else .062; ex = .05+i*.024; ey_ = .04+(i % 2)*.03; k = .115+R.random()*.02; A(tube([(x, y, .086), (x+.004, y+.004, .098), (x*.6+ex*.1, y*.7+.01, k), (ex*.55, y*.3+ey_*.6, k+.006), (ex*.9, ey_-.004, k-.03), (ex, ey_, .06), (ex, ey_, .034)], .0024, 6, m)); A(move(lathe([(0, 0), (.004, 0), (.004, .012), (.002, .014), (0, .014)], 10, 'steel', (0, 0, 0), 'Z'), x, y, .083))
    A(tube([(.03, .06, .06), (.0, .02, .1), (.03, -.01, .118), (.06, -.025, .115)], .0024, 6, 'red')); A(tube([(.034, .066, .06), (.008, .026, .106), (.04, -.006, .122), (.075, -.025, .116)], .0024, 6, 'blue')); return [P(o, 'bomb') for o in O]
def book():
    O = []; A = O.append; w, d = .09, .125; A(box(-w+.004, -d+.004, .003, w-.005, d-.004, .031, 'page', bevel=.001, seg=1))
    for i in range(9): A(box(-w+.0038, -d+.0038, .005+i*.0029, w-.0048, d-.0038, .0052+i*.0029, 'seam'))
    A(box(-w, -d, 0, w, d, .003, 'cover', bevel=.0012)); A(box(-w, -d, .031, w, d, .034, 'cover', bevel=.0012)); A(extrude([(-w+.004, 0), (-w-.004, .006), (-w-.006, .017), (-w-.004, .028), (-w+.004, .034), (-w+.004, .031), (-w+.004, .003)], -d, d, 'xz', 'cover', bevel=.0006, seg=1))
    for s in (-1, 1): A(extrude([(w-.03, s*d), (w, s*(d-.03)), (w, s*d)] if s < 0 else [(w-.03, d), (w, d), (w, d-.03)], .0338, .0349, 'xy', 'seam'))
    A(box(-.045, .035, .0338, .045, .075, .0347, 'paper')); O += lines(-.036, .062, .036, 2, .012, .0347, 1.4); A(box(.05, -d-.0008, -.0002, .057, d+.0008, .0353, 'band', bevel=.0006, seg=1)); return [P(o, 'book') for o in O]
def papers():
    O = []; z = 0
    for i in range(5):
        a = R.uniform(-.13, .13) if i < 4 else .04; q = [box(-.105, -.1485, 0, .105, .1485, .0011, 'paper')]
        if i == 4: q += lines(-.085, .125, .02, 1, .01, .0011, 1.6, h=.006)+lines(-.085, .1, .085, 17, .0115, .0011, 1)+[box(-.085, -.125, .0011, -.01, -.1235, .0012, 'ink'), box(.02, -.128, .0011, .085, -.098, .0012, 'mark')]
        else: q += lines(-.085, .125, .085, 21, .0118, .0011, 1)
        dx, dy = R.uniform(-.012, .012), R.uniform(-.01, .01)
        for o in q: move(o, dx, dy, z, rz=a); O.append(o)
        z += .0016
    clip = tube([(-.07, .13, z+.0008), (-.07, .152, z+.0008), (-.066, .156, z+.0008), (-.062, .152, z+.0008), (-.062, .122, z+.0008), (-.065, .119, z+.0008), (-.068, .122, z+.0008), (-.068, .146, z+.0008)], .0006, 5, 'steel'); O.append(clip); 
    for o in O: move(o, rz=math.pi/2)
    return [P(o, 'papers') for o in O]
def phone():
    O = []; A = O.append; A(box(-.037, -.077, 0, .037, .077, .0095, 'dark', bevel=.0036, seg=3)); A(box(-.0345, -.0745, .0088, .0345, .0745, .0099, 'glass', bevel=.0008, seg=1)); A(box(-.008, .068, .0098, .008, .0692, .01005, 'dark')); A(box(.0366, .02, .0035, .038, .036, .0065, 'steel', bevel=.0005)); A(box(-.038, .012, .0035, -.0366, .04, .0065, 'steel', bevel=.0005)); return [P(o, 'phone') for o in O]
def case():
    O = []; A = O.append; w, d, h = .215, .15, .105
    A(box(-w, -d, 0, w, d, h*.5-.001, 'case', bevel=.011, seg=3)); A(box(-w, -d, h*.5+.001, w, d, h, 'case', bevel=.011, seg=3)); A(box(-w+.004, -d+.004, h*.5-.004, w-.004, d-.004, h*.5+.004, 'brass', bevel=.001, seg=1))
    for z in (.0, h):  # a stitched edge all round
        s = 1 if z else -1; A(tube([(-w+.018, -d+.018, z+s*.0002), (w-.018, -d+.018, z+s*.0002), (w-.018, d-.018, z+s*.0002), (-w+.018, d-.018, z+s*.0002), (-w+.018, -d+.018, z+s*.0002)], .0011, 5, 'seam'))
    for x in (-w+.012, w-.012):
        for y in (-d+.012, d-.012): A(box(x-.02, y-.02, -.0008, x+.02, y+.02, h+.0012, 'seam', bevel=.009, seg=2))
    for x in (-.13, .13): A(box(x-.021, -d-.005, h*.5-.02, x+.021, -d+.002, h*.5+.019, 'brass', bevel=.002)); A(box(x-.013, -d-.009, h*.5-.012, x+.013, -d-.003, h*.5+.008, 'brass', bevel=.002)); A(lathe([(0, 0), (.0035, 0), (.0035, .003), (0, .003)], 10, 'dark', (0, 0, 0), 'Y')); move(O[-1], x, -d-.0118, h*.5+.001)
    A(tube([(-.06, -d-.002, h*.5-.006), (-.06, -d-.02, h*.5-.006), (-.052, -d-.032, h*.5-.006), (.052, -d-.032, h*.5-.006), (.06, -d-.02, h*.5-.006), (.06, -d-.002, h*.5-.006)], .0075, 12, 'seam')); [A(box(x-.012, -d-.006, h*.5-.018, x+.012, -d+.001, h*.5+.006, 'brass', bevel=.002)) for x in (-.06, .06)]; return [P(o, 'case') for o in O]
def cold():
    O = []; A = O.append; w, d, h = .16, .12, .17; A(box(-w, -d, 0, w, d, h, 'orange', bevel=.014, seg=3)); A(box(-w-.006, -d-.006, h-.002, w+.006, d+.006, h+.05, 'whiteb', bevel=.013, seg=3)); A(box(-w-.002, -d-.002, h-.008, w+.002, d+.002, h, 'dark', bevel=.002))
    for i in range(3): A(box(-w-.0015, -d-.0015, .03+i*.012, w+.0015, d+.0015, .034+i*.012, 'orange', bevel=.0015, seg=1))
    A(tube([(-w-.006, 0, h+.012), (-w-.012, 0, h+.05), (-w+.02, 0, h+.07), (w-.02, 0, h+.07), (w+.012, 0, h+.05), (w+.006, 0, h+.012)], .008, 12, 'dark')); [A(lathe([(0, -.012), (.015, -.012), (.015, .012), (0, .012)], 16, 'dark', (s*(w+.004), 0, h+.012), 'X')) for s in (-1, 1)]
    for x in (-.09, .09): A(box(x-.016, -d-.014, h-.03, x+.016, -d-.003, h+.022, 'dark', bevel=.003))
    A(box(-.062, -d-.0012, .062, .062, -d+.002, .148, 'whiteb', bevel=.001, seg=1))
    for a in range(3): o = box(-.028, -.0002, -.0025, .028, .0004, .0025, 'mark'); move(o, ry=a*math.pi/3); move(o, -.028, -d-.0016, .105); A(o)
    for a in range(6): o = box(.012, -.0002, -.0016, .023, .0004, .0016, 'mark'); move(o, -.0075, 0, .0, ry=0); move(o, .012, 0, .0, ry=.8); move(o, ry=a*math.pi/3); move(o, -.028, -d-.0016, .105); A(o)
    for i in range(5): A(box(.012, -d-.0016, .125-i*.012, .05-(i % 3)*.008, -d-.001, .129-i*.012, 'ink'))
    A(box(.02, -d-.004, .068, .052, -d-.001, .078, 'glass', bevel=.001, seg=1)); return [P(o, 'cold') for o in O]
def drive():
    O = []; A = O.append; A(box(-.057, -.039, 0, .057, .039, .013, 'dark', bevel=.0035, seg=3)); A(box(-.04, -.022, .0128, .026, .022, .0134, 'paper')); O += lines(-.035, .012, .02, 3, .011, .0134, .8); A(box(.056, -.008, .004, .0578, .008, .009, 'steel')); A(lathe([(0, 0), (.0016, 0), (.0016, .0006), (0, .0006)], 8, 'blue', (0, 0, 0), 'Z')); move(O[-1], .044, .026, .0129); return [P(o, 'drive') for o in O]
def plate():
    O = []; A = O.append; w, d = .092, .046; A(box(-w-.008, -d-.008, 0, w+.008, d+.008, .008, 'plate', bevel=.0012)); z = .0078; t = .0007
    for k in (0, .004): [A(b) for b in (box(-w+k, -d+k, z, w-k, -d+k+.0012, z+t, 'etch'), box(-w+k, d-k-.0012, z, w-k, d-k, z+t, 'etch'), box(-w+k, -d+k, z, -w+k+.0012, d-k, z+t, 'etch'), box(w-k-.0012, -d+k, z, w-k, d-k, z+t, 'etch'))]
    for r in (.03, .0275, .021): o = lathe([(r-.0009, 0), (r, 0), (r, t), (r-.0009, t), (r-.0009, 0)], 40, 'etch', (0, 0, 0), 'Z'); o.data.transform(C.Matrix.Diagonal((.8, 1, 1, 1))); A(move(o, 0, 0, z))
    for i in range(14): a = i*math.pi/7; o = box(.02, -.0004, 0, .027, .0004, t, 'etch'); move(o, rz=a); o.data.transform(C.Matrix.Diagonal((.8, 1, 1, 1))); A(move(o, 0, 0, z))
    for s in (-1, 1):
        for i in range(9): A(box(s*.058-.022, -.026+i*.0062, z, s*.058+.022, -.0252+i*.0062, z+t, 'etch'))
        A(box(s*.07-.012, s*.031-.006, z, s*.07+.012, s*.031+.006, z+t, 'etch'))
    return [P(o, 'plate') for o in O]
OFF = {'bomb': 0, 'book': .6, 'papers': 1.1, 'phone': 1.6, 'case': 2.2, 'cold': 2.9, 'drive': 3.4, 'plate': 3.8}
def make(): return [o for f in (bomb, book, papers, phone, case, cold, drive, plate) for o in f()]
if __name__ == '__main__': C.main(sys.argv[1], int(sys.argv[2]) if len(sys.argv) > 2 else 2048, 'goal', make, [], OFF)
