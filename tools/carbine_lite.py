"""The carbine again with far fewer triangles, for the hands of your team. It uses the same picture. python3 tools/carbine_lite.py GUN_DIR [triangles]"""
import sys, os, math
sys.path.insert(0, os.path.dirname(__file__))
import numpy as np, bpy, bl
d = sys.argv[1]; want = int(sys.argv[2]) if len(sys.argv) > 2 else 4200; z = np.load(d+'/carbine.npz'); bl.reset(); P, U, F, M = [], [], [], []; o = 0
for k in ('body', 'charge', 'mag', 'can', 'dot', 'laser', 'lamp', 'grip', 'folds'):
    p, i = z[k+'_p'], z[k+'_i'].reshape(-1, 3); v, w = np.unique(np.round(p, 5), axis=0, return_inverse=True); f = w.reshape(-1)[i]; ok = (f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 0] != f[:, 2]); P.append(v); F.append(f[ok]+o); U.append(z[k+'_u'][i[ok]].reshape(-1, 2)); M.append(z[k+'_m'][i[ok][:, 0]]); o += len(v)
P, F, U, M = map(np.concatenate, (P, F, U, M)); me = bpy.data.meshes.new('g'); me.from_pydata(P.tolist(), [], F.tolist()); uv = me.uv_layers.new(); uv.data.foreach_set('uv', U.astype(np.float32).reshape(-1)); q = bpy.data.objects.new('g', me); bpy.context.scene.collection.objects.link(q); bpy.context.view_layer.objects.active = q; q.select_set(True)
# Loose bits smaller than 6 mm go first: nobody sees them from across a room.
import bmesh
b = bmesh.new(); b.from_mesh(me); seen = set(); gone = []
for f in b.faces:
    if f in seen: continue
    st, part = [f], []; seen.add(f)
    while st:
        x = st.pop(); part.append(x)
        for e in x.edges:
            for g in e.link_faces:
                if g not in seen: seen.add(g); st.append(g)
    c = np.array([v.co[:] for x in part for v in x.verts]); s = np.sort(c.max(0)-c.min(0)); s[2] < .0085 and gone.extend(part)
bmesh.ops.delete(b, geom=gone, context='FACES'); print('left out', len(gone)); b.to_mesh(me); b.free()
m = q.modifiers.new('d', 'DECIMATE'); m.ratio = want/len(me.polygons); m.use_collapse_triangulate = True; e = q.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); e.calc_loop_triangles(); n = len(e.loops); L = np.array([t.loops[:] for t in e.loop_triangles]).reshape(-1); vi = np.zeros(n, np.int32); e.loops.foreach_get('vertex_index', vi); co = np.zeros(len(e.vertices)*3, np.float32); e.vertices.foreach_get('co', co); co = co.reshape(-1, 3); u = np.zeros(n*2, np.float32); e.uv_layers[0].data.foreach_get('uv', u); u = u.reshape(-1, 2)
p = co[vi[L]]; T = p.reshape(-1, 3, 3); fn = np.cross(T[:, 1]-T[:, 0], T[:, 2]-T[:, 0]); ar = np.linalg.norm(fn, axis=1, keepdims=True); ok = ar[:, 0] > 1e-11; fn = fn/np.maximum(ar, 1e-12); by = {}
for t, x in enumerate(vi[L]): by.setdefault(int(x), []).append(t//3)
N = np.zeros_like(p); cs = math.cos(math.radians(40))
for t, x in enumerate(vi[L]): g = np.array(by[int(x)]); g = g[(fn[g] @ fn[t//3]) > cs]; s = (fn[g]*ar[g]).sum(0) if len(g) else fn[t//3]; N[t] = s/max(np.linalg.norm(s), 1e-9)
keep = np.repeat(ok, 3); ix, (a, nn, uu) = bl.weld(p[keep], N[keep], u[L][keep]); print(len(ix)//3, 'tris', len(a), 'verts'); np.savez(d+'/lite.npz', carb_p=a.astype(np.float32), carb_n=nn.astype(np.float32), carb_u=uu.astype(np.float32), carb_m=np.full((len(a), 1), .5, np.float32), carb_i=ix)
