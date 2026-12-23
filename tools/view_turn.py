"""Turns people round for a look. python3 tools/view_turn.py OUT.png FACE(0/1) ANGLES FILES.npz..."""
import sys, math
import bpy, numpy as np
out, face, ang, F = sys.argv[1], sys.argv[2] == '1', [float(a) for a in sys.argv[3].split(',')], sys.argv[4:]
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; k = 0; w = .62 if face else 1.15
for f in F:
    z = np.load(f); img = bpy.data.images.load(f[:-4]+'.col.png'); img.alpha_mode = 'CHANNEL_PACKED'
    for a in ang:
        c, s = math.cos(math.radians(a)), math.sin(math.radians(a)); dy = z['tips'][0][1]-1.79 if face else 0
        for g in '01':
            p = z['p'+g]; me = bpy.data.meshes.new('m'); me.from_pydata([(x*c+zz*s+k*w, -(zz*c-x*s), y-dy) for x, y, zz in p], [], z['i'+g].reshape(-1, 3).tolist()); uv = me.uv_layers.new(); u = z['u'+g][z['i'+g]].copy(); u[:, 1] = 1-u[:, 1]; uv.data.foreach_set('uv', u.reshape(-1)); me.polygons.foreach_set('use_smooth', [True]*len(me.polygons)); n0 = z['n'+g]; me.normals_split_custom_set_from_vertices([(x*c+zz*s, -(zz*c-x*s), y) for x, y, zz in n0]); o = bpy.data.objects.new('o', me); sc.collection.objects.link(o)
            m = bpy.data.materials.new('m'); m.use_nodes = True; n = m.node_tree.nodes; t = n.new('ShaderNodeTexImage'); t.image = img; b = n['Principled BSDF']; m.node_tree.links.new(t.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = .6
            if g == '1': m.node_tree.links.new(t.outputs[1], b.inputs['Alpha'])
            else: m.node_tree.links.new(t.outputs[1], b.inputs['Roughness'])
            me.materials.append(m)
        k += 1
cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.type = 'ORTHO'; h = .5 if face else 2; cam.data.ortho_scale = k*w; cam.location = ((k-1)*w/2, -5, 1.62 if face else .95); cam.rotation_euler = (math.pi/2, 0, 0)
for p, e in (((3, -4, 4), 500), ((-4, -3, 2), 160), ((3, 4, 3), 300)): l = bpy.data.lights.new('l', 'AREA'); l.energy = e; l.size = 2; o = bpy.data.objects.new('l', l); o.location = p; sc.collection.objects.link(o); o.rotation_euler = (__import__('mathutils').Vector(((k-1)*w/2, 0, 1))-o.location).to_track_quat('-Z', 'Y').to_euler()
W = bpy.data.worlds.new('w'); sc.world = W; W.use_nodes = True; W.node_tree.nodes['Background'].inputs[0].default_value = (.05, .055, .065, 1); sc.view_settings.exposure = .8
sc.render.engine = 'CYCLES'; sc.cycles.samples = 20; sc.cycles.device = 'CPU'; sc.render.resolution_x = 1600; sc.render.resolution_y = min(1600, int(1600/(k*w)*h)); sc.render.filepath = out; bpy.ops.render.render(write_still=True)
