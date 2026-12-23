"""Turns scanned furniture (Poly Haven, CC0) into light meshes sized to the catalogue. python3 tools/props.py RAW OUT PART PARTS"""
import sys, os, glob, json
sys.path.insert(0, os.path.dirname(__file__))
import bl, bpy, numpy as np
from PIL import Image
# key: (model, triangles, big texture, turn in degrees, parts to keep or None, size w d h)
P = {
 'sofa_a': ('sofa_02', 5200, 1, 0), 'sofa_b': ('sofa_03', 7000, 1, 0), 'sofa_c': ('Sofa_01', 5200, 1, 0), 'armchair_a': ('modern_arm_chair_01', 4200, 1, 0), 'armchair_b': ('mid_century_lounge_chair', 4200, 1, 0), 'armchair_c': ('ArmChair_01', 4600, 1, 0),
 'coffee_a': ('modern_coffee_table_01', 1600, 1, 90), 'coffee_b': ('CoffeeTable_01', 3600, 1, 0), 'ottoman': ('Ottoman_01', 2400, 0, 0), 'dining_chair': ('dining_chair_02', 2600, 1, 0), 'wood_chair': ('painted_wooden_chair_01', 1400, 0, 0), 'stool': ('wooden_stool_01', 1800, 0, 0),
 'dining_table': ('dining_table', 2000, 1, 0), 'round_table': ('round_wooden_table_01', 3000, 1, 0), 'desk': ('metal_office_desk', 3600, 1, 180), 'nightstand_a': ('ClassicNightstand_01', 2400, 0, 0), 'nightstand_b': ('painted_wooden_nightstand', 600, 0, 0), 'side_table': ('side_table_01', 1200, 0, 0),
 'sideboard': ('modern_wooden_cabinet', 4200, 1, 0), 'drawers': ('drawer_cabinet', 4200, 1, 0), 'commode': ('GothicCommode_01', 3200, 1, 0), 'cupboard': ('painted_wooden_cabinet', 2600, 1, 0), 'dresser': ('vintage_cabinet_01', 6500, 1, 0), 'bookshelf': ('wooden_bookshelf_worn', 2400, 1, 0), 'shelf': ('Shelf_01', 400, 1, 0), 'clock': ('vintage_grandfather_clock_01', 4200, 1, 0),
 'daybed': ('vintage_day_bed', 3000, 1, 0), 'tv_old': ('Television_01', 1900, 0, 0), 'boombox': ('boombox', 2600, 0, 0), 'laptop': ('classic_laptop', 3000, 0, 0), 'stove': ('electric_stove', 3600, 1, 0), 'microwave': ('vintage_microwave', 2200, 0, 0), 'kettle': ('vintage_electric_kettle', 2600, 0, 0), 'pot': ('brass_pot_01', 1400, 0, 0), 'board': ('wooden_cutting_board', 500, 0, 0), 'bottles': ('wine_bottles_01', 3000, 0, 0), 'cans': ('russian_food_cans_01', 800, 0, 0), 'bowl': ('wooden_bowl_01', 1200, 0, 0), 'teaset': ('tea_set_01', 4600, 0, 0),
 'plant_a': ('potted_plant_01', 12000, 0, 0), 'plant_b': ('potted_plant_02', 7000, 0, 0), 'plant_c': ('potted_plant_04', 3000, 0, 0), 'vase': ('ceramic_vase_01', 1200, 0, 0), 'lamp_desk': ('desk_lamp_arm_01', 3600, 0, 0), 'books': ('book_encyclopedia_set_01', 4000, 0, 0), 'alarm': ('alarm_clock_01', 2000, 0, 0), 'basket': ('wicker_basket_01', 4000, 0, 0), 'pillows': ('throw_pillows_01', 1800, 0, 0),
 'suitcase': ('vintage_suitcase', 2600, 0, 0), 'box': ('cardboard_box_01', 1600, 0, 0), 'trash': ('trashbag', 2400, 0, 0), 'ladder': ('ladder_sectioned_01', 4200, 0, 0), 'frame_a': ('fancy_picture_frame_01', 500, 1, 0), 'frame_b': ('fancy_picture_frame_02', 3500, 1, 0), 'frame_c': ('hanging_picture_frame_01', 700, 0, 0), 'frame_d': ('hanging_picture_frame_02', 900, 0, 0), 'frame_e': ('hanging_picture_frame_03', 2200, 0, 0), 'mirror': ('ornate_mirror_01', 2600, 0, 0),
}
SIZE = json.load(open(os.path.join(os.path.dirname(__file__), 'sizes.json')))
def images(mat):
    """Colour, roughness, metal, normal, ao pictures of a glTF material, or plain values."""
    o = {'col': None, 'nor': None, 'arm': None, 'val': (.8, .8, .8), 'r': .5, 'm': 0., 'mode': 'orm'}
    b = next((n for n in mat.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None) if mat and mat.node_tree else None
    if not b: return o
    def img(sock):
        L = [l.from_node for l in sock.links]; seen = 0
        while L and seen < 40:
            n = L.pop(); seen += 1
            if n.type == 'TEX_IMAGE' and n.image: return n.image
            for i in n.inputs: L += [l.from_node for l in i.links]
    o['col'] = img(b.inputs['Base Color']); o['nor'] = img(b.inputs['Normal']); o['arm'] = img(b.inputs['Roughness']); o['val'] = tuple(b.inputs['Base Color'].default_value)[:3]; o['r'] = b.inputs['Roughness'].default_value; o['m'] = b.inputs['Metallic'].default_value; o['mi'] = img(b.inputs['Metallic']); o['tr'] = b.inputs['Transmission Weight'].default_value; o['al'] = img(b.inputs['Alpha']) is not None or b.inputs['Alpha'].default_value < 1
    return o
def pic(im, s):
    p = bpy.path.abspath(im.filepath_raw); return np.asarray(Image.open(p).convert('RGB').resize((s[0], s[1]), Image.LANCZOS)).astype(np.float32)/255
def art(w, h, seed):
    """A small printed landscape: sky, a pale sun and layers of hills, with a paper edge."""
    r = np.random.default_rng(seed); y, x = np.mgrid[0:h, 0:w]; x = x/w; y = y/h; P = np.array([[.80, .74, .62], [.62, .60, .52], [.36, .44, .42], [.22, .32, .33], [.62, .36, .22], [.14, .20, .22]]); c = P[0]*(1-y[..., None]*.35)+P[4]*(y[..., None]*.35)
    d = np.hypot((x-.62)*w/h, y-.30); c = np.where((d < .09)[..., None], [.86, .52, .30], c)
    for i, q in enumerate([1, 2, 3, 5]): e = .42+i*.13+.05*np.sin(x*(3+i*2)+r.random()*6)+.025*np.sin(x*(9+i*4)+r.random()*6); c = np.where((y > e)[..., None], P[q]*(1-.15*(y-e))[..., None], c)
    c = c*(1+.03*r.normal(size=(h, w, 1))); m = (x < .09) | (x > .91) | (y < .08) | (y > .92); return np.where(m[..., None], [.84, .82, .76], c).astype(np.float32)
def main(raw, out, part, parts):
    os.makedirs(out, exist_ok=True)
    for k in list(P)[int(part)::int(parts)]:
        model, tris, big, turn = P[k]; f = glob.glob(f'{raw}/{model}/*.gltf')[0]; bl.reset(); bpy.ops.import_scene.gltf(filepath=f); obs = [o for o in bpy.data.objects if o.type == 'MESH']
        if k == 'tv_old': obs = obs[:1]
        if k == 'suitcase': obs = [o for o in obs if '_01_' in o.name]
        for o in obs: o.data = o.data.copy(); o.data.transform(o.matrix_world); o.matrix_world.identity(); o.parent = None
        mats = []; [mats.append(m) for o in obs for m in o.data.materials if m and m not in mats]
        info = [images(m) for m in mats]; keep = [i for i, q in enumerate(info) if not (k not in ('bottles',) and (q.get('tr', 0) > .5 or 'glass' in mats[i].name.lower()))]; print('#', k, [m.name for m in mats], keep)
        # Distinct pictures share the texture: one fills it, two take halves, more take quarters.
        keys = []; slot = {}
        for i in keep: key = info[i]['col'].name if info[i]['col'] else str(np.round(info[i]['val'], 2)); slot[i] = keys.index(key) if key in keys else (keys.append(key) or len(keys)-1)
        n = len(keys); N = 1024 if big else 512; cols = int(np.ceil(np.sqrt(n))); grid = (cols, int(np.ceil(n/cols)))
        weight = [sum(sum(1 for p in o.data.polygons if o.data.materials[p.material_index] is mats[i]) for o in obs for i in slot if slot[i] == s) for s in range(n)]
        col = np.zeros((N, N, 3), np.float32); rough = np.full((N, N), .5, np.float32); nor = np.full((N, N, 3), .5, np.float32); nor[..., 2] = 1; metal = np.zeros((N, N), np.float32); rects = {}
        for s in range(n):
            w, h = N//grid[0], N//grid[1]; x, y = (s % grid[0])*w, (s//grid[0])*h; pad = 3 if n > 1 else 0; rects[s] = ((x+pad)/N, (y+pad)/N, (w-2*pad)/N, (h-2*pad)/N); i = next(j for j in slot if slot[j] == s); q = info[i]
            c = pic(q['col'], (w, h)) if q['col'] else np.broadcast_to(np.array(q['val'], np.float32)**(1/2.2), (h, w, 3)).copy()
            if k == 'frame_c' and s == 0: c = art(w, h, 7)
            if q['arm']: a = pic(q['arm'], (w, h)); r = a[..., 1]; m = a[..., 2] if '_arm_' in q['arm'].filepath_raw else np.zeros_like(r); ao = a[..., 0] if '_arm_' in q['arm'].filepath_raw else np.ones_like(r)
            else: r = np.full((h, w), q['r'], np.float32); m = np.full((h, w), q['m'] if q['m'] < 1 else 0, np.float32); ao = np.ones((h, w), np.float32)
            col[y:y+h, x:x+w] = c*(.5+.5*ao[..., None]); rough[y:y+h, x:x+w] = r; metal[y:y+h, x:x+w] = m
            if q['nor']: nor[y:y+h, x:x+w] = pic(q['nor'], (w, h))
        PP = []; NN = []; UU = []; total = sum(sum(len(p.vertices)-2 for p in o.data.polygons) for o in obs)
        for o in obs:
            t = sum(len(p.vertices)-2 for p in o.data.polygons); want = max(24, tris*t/total)
            if t > want*1.05: bl.mod(o, 'DECIMATE', ratio=want/t, use_collapse_triangulate=True)
            p, nn, u, mi = bl.arrays(o, 45)
            if u is None or not len(p): continue
            idx = np.array([mats.index(m) if m in mats else 0 for m in o.data.materials] or [0])[mi]; good = np.isin(idx, keep); tri = good.reshape(-1, 3).all(1).repeat(3); p, nn, u, idx = p[tri], nn[tri], u[tri], idx[tri]; u = u.copy(); u[:, 1] = 1-u[:, 1]
            if n > 1: R = np.array([rects[slot.get(i, 0)] for i in range(len(mats))]); u = np.clip(u, 0, 1)*R[idx][:, 2:]+R[idx][:, :2]
            PP.append(p); NN.append(nn); UU.append(u)
        p = bl.yup(np.concatenate(PP)); nn = bl.yup(np.concatenate(NN)); u = np.concatenate(UU)
        if turn: a = np.radians(turn); R = np.array([[np.cos(a), 0, np.sin(a)], [0, 1, 0], [-np.sin(a), 0, np.cos(a)]]); p = p@R.T; nn = nn@R.T
        lo, hi = p.min(0), p.max(0); size = np.array([SIZE[k][0], SIZE[k][2], SIZE[k][1]]); sc = size/(hi-lo); was = (hi-lo).copy()
        if k == 'lamp_desk': sc[:] = sc.min()
        p = (p-[(lo[0]+hi[0])/2, lo[1], (lo[2]+hi[2])/2])*sc; nn = nn/sc; nn /= np.maximum(np.linalg.norm(nn, axis=1, keepdims=True), 1e-9)
        ix, (p, nn, u) = bl.weld(p, nn, u); me = metal[np.clip((u[:, 1]*N).astype(int), 0, N-1), np.clip((u[:, 0]*N).astype(int), 0, N-1)]; np.savez(f'{out}/{k}.npz', p=p.astype(np.float32), n=nn.astype(np.float32), u=u.astype(np.float32), i=ix, m=me.astype(np.float32), big=big)
        rm = np.concatenate([col, rough[..., None]], -1); Image.fromarray((rm.clip(0, 1)*255+.5).astype(np.uint8), 'RGBA').save(f'{out}/{k}.col.png', compress_level=1)
        q = np.stack([nor[..., 0]]*3+[nor[..., 1]], -1); Image.fromarray((q.clip(0, 1)*255+.5).astype(np.uint8), 'RGBA').save(f'{out}/{k}.nor.png', compress_level=1)
        print('@', k, 'tris', len(ix)//3, 'verts', len(p), 'mats', len(mats), 'pics', n, 'uv', np.round([u.min(), u.max()], 2).tolist(), 'scale', np.round(sc, 2).tolist(), 'metal', round(float(metal.mean()), 2), flush=True)
if __name__ == '__main__': main(*sys.argv[1:5])
