"""Quick clay picture of a gun's shapes, before the slow baking. python3 tools/view_shape.py module:function OUT.png [ax ay az tx ty tz lens] [hide,pieces]"""
import sys, os, math, importlib
sys.path.insert(0, os.path.dirname(__file__))
import bl, bpy
from mathutils import Vector
m, f = sys.argv[1].split(':'); out = sys.argv[2]; V = [float(x) for x in sys.argv[3:10]] if len(sys.argv) > 9 else [-.9, .2, .15, 0, .15, -.03, 60]; hide = sys.argv[10].split(',') if len(sys.argv) > 10 else []
bl.reset(); mod = importlib.import_module(m); O = getattr(mod, f)(); C = importlib.import_module('carbine'); sc = bpy.context.scene; mats = {}
for o in O:
    if o.get('piece', 'body') in hide: o.hide_render = True
    n = o['mat']
    if n not in mats:
        q = bpy.data.materials.new(n); q.use_nodes = True; b = q.node_tree.nodes['Principled BSDF']; c = C.MATS[n]; b.inputs['Base Color'].default_value = (*[min(1, x*2.2+.01) for x in c[0]], 1); b.inputs['Roughness'].default_value = c[1]; b.inputs['Metallic'].default_value = C.METAL.get(n, 0)*.6; mats[n] = q
    o.data.materials.clear(); o.data.materials.append(mats[n])
    for p in o.data.polygons: p.use_smooth = True
    o.data.set_sharp_from_angle(angle=math.radians(32))
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.4, .43, .47, 1)
for p, e, s in (((.6, -.5, .9), 22, .5), ((-.9, .1, .6), 20, .6), ((.2, 1.2, .3), 14, .3)): l = bpy.data.lights.new('l', 'AREA'); l.energy = e; l.size = s; o = bpy.data.objects.new('l', l); o.location = p; sc.collection.objects.link(o); o.rotation_euler = (Vector((0, .15, 0))-o.location).to_track_quat('-Z', 'Y').to_euler()
cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera = cam; cam.location = V[:3]; cam.rotation_euler = (Vector(V[3:6])-Vector(V[:3])).to_track_quat('-Z', 'Y').to_euler(); cam.data.lens = V[6]; cam.data.clip_start = .01; sc.render.engine = 'CYCLES'; sc.cycles.samples = 12; sc.cycles.use_denoising = False; sc.render.resolution_x = 1300; sc.render.resolution_y = 620; sc.render.filepath = out; bpy.ops.render.render(write_still=True); print(sum(len(o.data.polygons) for o in O), 'faces', sorted({o.get('piece', 'body') for o in O}))
