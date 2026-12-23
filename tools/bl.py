"""Small helpers for making models with Blender's Python module (pip install bpy)."""
import bpy, bmesh, math, os, struct, json
import numpy as np
from mathutils import Vector, Matrix
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
def obj(name, verts, faces, mat='paint', tint=(1,1,1)):
    me = bpy.data.meshes.new(name); me.from_pydata([Vector(v) for v in verts], [], faces); me.update(); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); return tag(o, mat, tint)
def tag(o, mat, tint=(1,1,1)): o['mat'] = mat; o['tint'] = list(tint); return o
def mod(o, kind, **k):
    m = o.modifiers.new(kind, kind)
    for a, b in k.items(): setattr(m, a, b)
    bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.modifier_apply(modifier=m.name); o.select_set(False); return o
def box(x0, y0, z0, x1, y1, z1, mat='paint', tint=(1,1,1), bevel=0.0, seg=2):
    o = obj('b', [(x0,y0,z0),(x1,y0,z0),(x1,y1,z0),(x0,y1,z0),(x0,y0,z1),(x1,y0,z1),(x1,y1,z1),(x0,y1,z1)], [(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)], mat, tint)
    if bevel: mod(o, 'BEVEL', width=bevel, segments=seg, limit_method='ANGLE', harden_normals=False)
    return o
def lathe(prof, n=24, mat='paint', tint=(1,1,1), at=(0,0,0), axis='z'):
    v = []; f = []; k = len(prof)
    for i in range(n):
        a = 2*math.pi*i/n
        for r, h in prof: v.append((r*math.cos(a), r*math.sin(a), h))
    for i in range(n):
        j = (i+1) % n
        for q in range(k-1): f.append((i*k+q, j*k+q, j*k+q+1, i*k+q+1))
    shut = prof[0] == prof[-1]  # a ring has no ends to close
    if prof[0][0] > 1e-5 and not shut: f.append(tuple(i*k for i in range(n))[::-1])
    if prof[-1][0] > 1e-5 and not shut: f.append(tuple(i*k+k-1 for i in range(n)))
    if axis == 'x': v = [(z, y, -x) for x, y, z in v]
    if axis == 'y': v = [(x, z, -y) for x, y, z in v]
    o = obj('l', [(x+at[0], y+at[1], z+at[2]) for x, y, z in v], f, mat, tint)
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free(); return o
def extrude(pts, h0, h1, plane='xz', mat='paint', tint=(1,1,1), bevel=0.0, seg=2):
    """A flat outline (list of 2D points, counter-clockwise) pushed from h0 to h1."""
    n = len(pts); P = (lambda a, b, h: (a, h, b)) if plane == 'xz' else (lambda a, b, h: (a, b, h)) if plane == 'xy' else (lambda a, b, h: (h, a, b))
    v = [P(a, b, h0) for a, b in pts] + [P(a, b, h1) for a, b in pts]; f = [tuple(range(n)), tuple(range(2*n-1, n-1, -1))] + [(i, i+n, (i+1) % n + n, (i+1) % n) for i in range(n)]
    o = obj('e', v, f, mat, tint); bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free()
    if bevel: mod(o, 'BEVEL', width=bevel, segments=seg, limit_method='ANGLE', angle_limit=math.radians(35))
    return o
def tube(path, r, n=10, mat='paint', tint=(1,1,1)):
    v = []; f = []; P = [Vector(p) for p in path]
    for i, p in enumerate(P):
        d = (P[min(i+1, len(P)-1)] - P[max(i-1, 0)]).normalized(); u = d.orthogonal().normalized() if i == 0 else (u - d*u.dot(d)).normalized(); w = d.cross(u); q = r[i] if isinstance(r, (list, tuple)) else r
        for k in range(n): a = 2*math.pi*k/n; v.append(p + (u*math.cos(a) + w*math.sin(a))*q)
    for i in range(len(P)-1):
        for k in range(n): j = (k+1) % n; f.append((i*n+k, i*n+j, (i+1)*n+j, (i+1)*n+k))
    f += [tuple(range(n))[::-1], tuple((len(P)-1)*n+k for k in range(n))]; return obj('t', v, f, mat, tint)
def cut(o, *tools):
    for t in tools:
        m = o.modifiers.new('c', 'BOOLEAN'); m.operation = 'DIFFERENCE'; m.object = t; m.solver = 'EXACT'; bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.modifier_apply(modifier='c'); o.select_set(False); bpy.data.objects.remove(t)
    return o
def move(o, x=0, y=0, z=0, rx=0, ry=0, rz=0, s=1):
    o.data.transform(Matrix.Translation((x,y,z)) @ Matrix.Rotation(rz,4,'Z') @ Matrix.Rotation(ry,4,'Y') @ Matrix.Rotation(rx,4,'X') @ Matrix.Diagonal((s,s,s,1) if not isinstance(s, tuple) else (*s,1))); o.data.update(); return o
def arrays(o, angle=35):
    """Triangles with corner normals and uvs: P, N, UV, material index."""
    me = o.data; bpy.context.view_layer.objects.active = o
    for p in me.polygons: p.use_smooth = True
    if not me.has_custom_normals: me.set_sharp_from_angle(angle=math.radians(angle))
    me.calc_loop_triangles(); T = me.loop_triangles; n = len(T); li = np.zeros(n*3, np.int32); T.foreach_get('loops', li); vi = np.zeros(n*3, np.int32); T.foreach_get('vertices', vi); mi = np.zeros(n, np.int32); T.foreach_get('material_index', mi)
    P = np.zeros(len(me.vertices)*3, np.float32); me.vertices.foreach_get('co', P); P = P.reshape(-1,3)[vi]; N = np.zeros(len(me.loops)*3, np.float32); me.corner_normals.foreach_get('vector', N); N = N.reshape(-1,3)[li]
    if me.uv_layers.active: U = np.zeros(len(me.loops)*2, np.float32); me.uv_layers.active.data.foreach_get('uv', U); U = U.reshape(-1,2)[li]
    else: U = None
    return P, N, U, np.repeat(mi, 3)
def boxuv(P, scale=1.0):
    """Tiles a surface in metres by the main direction of each triangle."""
    T = P.reshape(-1,3,3); n = np.abs(np.cross(T[:,1]-T[:,0], T[:,2]-T[:,0])); a = np.repeat(n.argmax(1), 3); U = np.where((a == 0)[:,None], P[:,[1,2]], np.where((a == 1)[:,None], P[:,[0,2]], P[:,[0,1]])); return U/scale
def yup(V): return np.stack([V[:,0], V[:,2], -V[:,1]], 1)
def weld(*cols):
    """Joins equal corners. Returns the index and the unique columns."""
    key = np.concatenate([np.round(c.astype(np.float64)*10000).astype(np.int64).reshape(len(c), -1) for c in cols], 1); _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); return inv.reshape(-1).astype(np.uint32), [c[first] for c in cols]
