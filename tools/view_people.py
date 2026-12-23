"""Pictures of the built people. python3 tools/view_people.py DIR OUT.png [face]"""
import sys, glob, os, math
sys.path.insert(0, os.path.dirname(__file__))
import bpy, numpy as np
from PIL import Image
d, out = sys.argv[1:3]; face = len(sys.argv) > 3
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; F = sorted(glob.glob(d+'/*.npz'))
for k, f in enumerate(F):
    z = np.load(f); img = bpy.data.images.load(f[:-4]+'.col.png'); img.alpha_mode = 'CHANNEL_PACKED'
    for g in '01':
        p = z['p'+g]; me = bpy.data.meshes.new('m'); me.from_pydata([(x+k*(.5 if face else 1.05), -zz, y) for x, y, zz in p], [], z['i'+g].reshape(-1, 3).tolist()); uv = me.uv_layers.new(); u = z['u'+g][z['i'+g]].copy(); u[:, 1] = 1-u[:, 1]; uv.data.foreach_set('uv', u.reshape(-1)); me.polygons.foreach_set('use_smooth', [True]*len(me.polygons)); o = bpy.data.objects.new('o', me); sc.collection.objects.link(o)
        m = bpy.data.materials.new('m'); m.use_nodes = True; n = m.node_tree.nodes; t = n.new('ShaderNodeTexImage'); t.image = img; b = n['Principled BSDF']; m.node_tree.links.new(t.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = .6
        if g == '1': m.node_tree.links.new(t.outputs[1], b.inputs['Alpha'])
        me.materials.append(m)
n = len(F); w = .5 if face else 1.05; cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.type = 'ORTHO'; cam.data.ortho_scale = n*w; cam.location = ((n-1)*w/2, -5, 1.62 if face else .95); cam.rotation_euler = (math.pi/2, 0, 0)
for p, e in (((3, -4, 4), 400), ((-4, -3, 2), 120), ((3, 4, 3), 300)): l = bpy.data.lights.new('l', 'AREA'); l.energy = e; l.size = 2; o = bpy.data.objects.new('l', l); o.location = p; sc.collection.objects.link(o); o.rotation_euler = (__import__('mathutils').Vector(((n-1)*w/2, 0, 1))-o.location).to_track_quat('-Z', 'Y').to_euler()
sc.render.engine = 'CYCLES'; sc.cycles.samples = 24; sc.cycles.device = 'CPU'; sc.render.resolution_x = 1600; sc.render.resolution_y = int(1600/(n*w)*(.5 if face else 2)); sc.render.filepath = out; bpy.ops.render.render(write_still=True)
