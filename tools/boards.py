"""The boards of the shooting house: puts the cut-out people from scripts/prints.mjs on one picture, on paper with a white edge, and writes their outlines.
python3 tools/boards.py PRINTS_DIR WORK_DIR src/sim/boards.js   (numpy and opencv), then tools/guns.sh BASISU WORK_DIR public boards"""
import sys, json, numpy as np, cv2
src, work, js = sys.argv[1:4]; R = np.random.default_rng(3); meta = json.load(open(f'{src}/meta.json')); W, H, PX = 2048, 1200, 500
def outline(m):
    c, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE); return cv2.approxPolyDP(max(c, key=cv2.contourArea), 3.2, True)[:, 0]
L = []
for k, q in meta.items():
    a = cv2.imread(f'{src}/{k}.png', cv2.IMREAD_UNCHANGED); m = (a[..., 3] > 40).astype(np.uint8)*255; d = cv2.dilate(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (23, 23)))
    d = cv2.morphologyEx(d, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (45, 45))); ys, xs = np.nonzero(m); low = ys.max(); x0, x1 = [f(xs[ys > low-60]) for f in (np.min, np.max)]
    d[low-120:low+8, x0-6:x1+6] = 255; d[low+8:] = 0; c, _ = cv2.findContours(d, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE); d[:] = 0; cv2.drawContours(d, [max(c, key=cv2.contourArea)], -1, 255, -1); d = cv2.threshold(cv2.GaussianBlur(d, (21, 21), 0), 127, 255, cv2.THRESH_BINARY)[1]
    P = outline(d); b = [P[:, 0].min(), P[:, 1].min(), P[:, 0].max()+1, P[:, 1].max()+1]; L.append((k, q, a, P, b, low))
# Two rows, as large as fits
def rows(s):
    r, out = [], []; x = 0; y = 0; hh = 0
    for i, q in enumerate(L):
        w, h = [int(np.ceil((q[4][2+j]-q[4][j])*s))+12 for j in (0, 1)]
        if x+w > W: x = 0; y += hh; hh = 0
        out.append((x+6, y+6)); x += w; hh = max(hh, h)
    return out, y+hh
s = 1.0
while rows(s)[1] > H: s -= .005
at, _ = rows(s); img = np.zeros((H, W, 3), np.float32); img[:] = (.80, .84, .86); print('scale', s)
n = cv2.resize(R.random((H//5, W//5), np.float32), (W, H), interpolation=cv2.INTER_CUBIC); fine = R.random((H, W), np.float32); img *= (.955+.05*n+.03*fine)[..., None]; out = []
for (k, q, a, P, b, low), (ax, ay) in zip(L, at):
    c = a[b[1]:b[3], b[0]:b[2]].astype(np.float32)/255; w, h = int(round(c.shape[1]*s)), int(round(c.shape[0]*s)); c = cv2.resize(c, (w, h), interpolation=cv2.INTER_AREA); al = c[..., 3:]; col = c[..., :3]/np.maximum(al, .01)*1.0 if False else c[..., :3]
    g = col.mean(2, keepdims=True); col = np.clip((g+(col-g)*.86)*.93+.035, 0, 1); v = img[ay:ay+h, ax:ax+w]; yy, xx = np.mgrid[0:h, 0:w]; dots = .5+.5*np.sin(xx*2.2+yy*.9)*np.sin(yy*2.2-xx*.9); col = col*(.965+.05*dots[..., None]); col = col*(1-.05)+.05*v; v[:] = v*(1-al)+col*al
    X = lambda x: round((x-a.shape[1]/2)/PX, 4); Y = lambda y: round((low+8-y)/PX, 4); base = Y(low+8); mx = lambda p: [round(p[0], 3), round(p[1]+(low-1025)/PX+.016, 3)]
    out.append(dict(k=k, foe=k[0] == 'a', box=[X(b[0]), Y(b[3]), X(b[2]), Y(b[1])], uv=[round(ax/W, 5), round((ay+h)/H, 5), round((ax+w)/W, 5), round(ay/H, 5)], head=mx([q['head'][0], q['head'][1]+.09]), neck=mx(q['neck'])[1], hips=mx(q['hips'])[1], chest=mx(q['chest'])[0], P=[[X(p[0]), Y(p[1])] for p in P]))
u8 = (np.clip(img, 0, 1)*255).astype(np.uint8); cv2.imwrite(f'{work}/boards.col.png', np.dstack([u8, np.full((H, W), 205, np.uint8)]))
nz = cv2.GaussianBlur(R.random((H//2, W//2), np.float32), (0, 0), 1.2); nz = (nz-nz.mean())*14+cv2.resize(cv2.GaussianBlur(R.random((H//8, W//8), np.float32), (0, 0), 5), (W//2, H//2))*60; gx, gy = np.gradient(nz, axis=1), np.gradient(nz, axis=0); N = np.dstack([np.ones_like(nz)*2, -gy*.16, -gx*.16]); N /= np.linalg.norm(N, axis=2, keepdims=True); cv2.imwrite(f'{work}/boards.nor.png', ((N*.5+.5)*255).astype(np.uint8))
open(js, 'w').write('// Made by tools/boards.py: the printed people, in metres from the middle of their feet, and where each one is on the picture. head, neck, hips: how high.\nexport const BOARDS = [\n'+''.join('  '+json.dumps(o, separators=(', ', ': ')).replace('"foe"', 'foe').replace('"', "'").replace("'k':", 'k:').replace("'box':", 'box:').replace("'uv':", 'uv:').replace("'head':", 'head:').replace("'neck':", 'neck:').replace("'hips':", 'hips:').replace("'chest':", 'chest:').replace("'P':", 'P:').replace("'foe':", 'foe:')+',\n' for o in out)+'];\n'); print([len(o['P']) for o in out])
