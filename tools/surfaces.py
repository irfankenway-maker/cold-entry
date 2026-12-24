"""Builds the shared surface textures (walls, floors, cloth, metal) as layers: colour + roughness, and normals.
python3 tools/surfaces.py RAW_DIR OUT_DIR   (RAW_DIR from tools/fetch.py)"""
import sys, os, json
import numpy as np
from PIL import Image
N = 1024
# name: (source, metres a tile covers, brightness when it should take a tint or None, roughness scale)
S = {
 'plaster': ('painted_plaster_wall', 2.4, .8, 1), 'paper_a': ('floral_jacquard', .9, .74, 1.1), 'paper_b': ('quatrefoil_jacquard_fabric', .5, .74, 1.1), 'tile_w': ('long_white_tiles', 1.3, None, 1),
 'tile_a': ('interior_tiles', 1.7, None, .8), 'tile_b': ('checkered_pavement_tiles', 1.7, None, .6), 'tile_c': ('floor_tiles_06', 1.5, None, .8), 'terrazzo': ('terrazzo_tiles', 1.8, None, .8), 'lino': ('linoleum_brown', 1.6, None, .8),
 'planks': ('wood_floor', 2.0, None, .9), 'parquet': ('herringbone_parquet', 1.5, None, .85), 'laminate': ('laminate_floor_02', 2.2, None, .8), 'carpet': ('poly_wool_herringbone', .55, .75, 1.2), 'ceiling': ('ceiling_interior', 1.6, .82, 1),
 'brick_a': ('red_brick_03', 1.5, None, 1), 'brick_b': ('brick_wall_10', 2.0, None, 1), 'brick_c': ('yellow_brick', 2.0, None, 1), 'stucco': ('white_stucco', 1.6, .8, 1), 'pavement': ('concrete_pavement', 2.4, None, 1), 'asphalt': ('clean_asphalt', 2.5, None, 1), 'roof': ('grey_roof_tiles_02', 2.0, None, 1),
 'stairs': ('stair_planks', 1.4, None, 1), 'linen': ('rough_linen', .45, .82, 1), 'wool': ('wool_boucle', .5, None, 1), 'cord': ('ribbed_corduroy', .5, .75, 1), 'plate': ('metal_plate_02', 1.2, None, 1), 'leather': ('brown_leather', .5, .7, 1),
}
# For homes in America, Britain and the slums. They come after everything else, so numbers already in the models stay right.
MORE = {
 'siding': ('exterior_wall_cladding_03', 1.96, .84, 1), 'shingle': ('roof_slates_02', 2.4, .62, 1.1), 'zinc': ('worn_corrugated_iron', 1.9, None, 1), 'rust': ('rusty_corrugated_iron', 1.9, None, 1), 'block': ('concrete_block_wall_03', 1.25, .66, 1.1), 'dirt': ('dirt', 2.0, None, 1),
 'grass': ('grass_ground', 2.6, None, 1.1), 'ply': ('plywood', 1.6, None, 1), 'panel': ('white_planks_clean', 1.8, .82, 1), 'boards': ('worn_planks', 1.8, None, 1),
}
def load(raw, n, kind, size=N): return np.asarray(Image.open(f'{raw}/{n}_{kind}.jpg').convert('RGB').resize((size, size), Image.LANCZOS)).astype(np.float32)/255
def noise(shape, sx, sy, seed):
    r = np.random.default_rng(seed); f = np.fft.rfft2(r.normal(size=shape)); y = np.fft.fftfreq(shape[0])[:, None]*shape[0]; x = np.fft.rfftfreq(shape[1])[None]*shape[1]; o = np.fft.irfft2(f*np.exp(-(x/sx)**2-(y/sy)**2), shape); return (o-o.mean())/o.std()
def normal(h, k):
    dx = np.roll(h, -1, 1)-np.roll(h, 1, 1); dy = np.roll(h, 1, 0)-np.roll(h, -1, 0); n = np.stack([-dx*k, dy*k*-1, np.ones_like(h)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True); return n*.5+.5
def save(out, name, col, rough, nor):
    c = np.concatenate([np.clip(col, 0, 1), np.clip(rough, .03, 1)[..., None]], -1); Image.fromarray((c*255+.5).astype(np.uint8), 'RGBA').save(f'{out}/{name}.col.png', compress_level=1)
    n = nor[..., :2]; Image.fromarray((np.stack([n[..., 0]]*3+[n[..., 1]], -1).clip(0, 1)*255+.5).astype(np.uint8), 'RGBA').save(f'{out}/{name}.nor.png', compress_level=1)
def main(raw, out, more=''):
    os.makedirs(out, exist_ok=True); info = json.load(open(f'{out}/surfaces.json')) if more else {}
    for k, (src, size, lvl, rs) in (MORE if more else {**S, **MORE}).items():
        d = load(raw, src, 'diff'); arm = load(raw, src, 'arm'); n = load(raw, src, 'nor')
        if lvl:
            g = d.mean(-1); g = g/g.mean(); c = 1.6 if k.startswith('paper') else 1; g = np.clip(1+(g-1)*c, .2, 1.6)*lvl; d = np.repeat(g[..., None], 3, -1)
        d = d*(.55+.45*arm[..., :1]); save(out, k, d, arm[..., 1]*rs, n); info[k] = size
    if more: json.dump(info, open(f'{out}/surfaces.json', 'w')); return # only the later ones
    # Made here: brushed paint, plain smooth, brushed metal and a wood grain cut from one board.
    h = noise((N, N), 260, 9, 1)*.5+noise((N, N), 60, 60, 2)*.5; save(out, 'paint', np.repeat((.86+.012*h)[..., None], 3, -1), .42+.05*noise((N, N), 24, 24, 3), normal(h, .10)); info['paint'] = .8
    h = noise((N, N), 30, 30, 4); save(out, 'smooth', np.repeat((.88+.004*h)[..., None], 3, -1), .5+.05*h, normal(h, .01)); info['smooth'] = 1
    h = noise((N, N), 6, 420, 5); w = noise((N, N), 12, 12, 6); save(out, 'metal', np.repeat((.8+.03*h)[..., None], 3, -1), .5+.05*h+.06*w, normal(h, .05)); info['metal'] = .5
    d = Image.open(f'{raw}/stair_planks_diff.jpg').convert('RGB'); a = np.asarray(d).astype(np.float32)/255; g = a.mean(-1); m = np.convolve(g.mean(0), np.ones(5)/5, 'same'); cols = np.where(m < m.mean()*.86)[0]; e = [0, *cols.tolist(), a.shape[1]]; L = max(zip(e, e[1:]), key=lambda p: p[1]-p[0])
    def board(kind, mirror=False):
        im = Image.open(f'{raw}/stair_planks_{kind}.jpg').convert('RGB').crop((L[0]+12, 0, L[1]-12, a.shape[0])).resize((N//2, N), Image.LANCZOS); q = np.asarray(im).astype(np.float32)/255; f = q[:, ::-1].copy()
        if mirror: f[..., 0] = 1-f[..., 0]
        return np.concatenate([q, f], 1)
    c = board('diff'); g = c.mean(-1); g = g/g.mean()*.78; save(out, 'oak', np.repeat(np.clip(g, 0, 1)[..., None], 3, -1), .4+.25*board('arm')[..., 1], board('nor', True)); info['oak'] = .6
    json.dump(info, open(f'{out}/surfaces.json', 'w')); print(len(info), 'surfaces, board', L)
if __name__ == '__main__': main(*sys.argv[1:4])
