"""The old painting of the story "Under the floor": a still life in the dark, built and lit here, then turned into brush strokes and old varnish. Our own picture. python3 tools/old_master.py OUT.png"""
import sys, math, bpy, random
import numpy as np
from mathutils import Vector
R = random.Random(5); pi = math.pi
def mat(n, c, rough=.5, metal=0., noise=0., scale=6., c2=None):
    m = bpy.data.materials.new(n); m.use_nodes = True; t = m.node_tree; b = t.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal; b.inputs['Base Color'].default_value = (*c, 1)
    if c2: q = t.nodes.new('ShaderNodeTexNoise'); q.inputs['Scale'].default_value = scale; r = t.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .4; r.color_ramp.elements[1].position = .62; r.color_ramp.elements[0].color = (*c, 1); r.color_ramp.elements[1].color = (*c2, 1); t.links.new(q.outputs['Fac'], r.inputs[0]); t.links.new(r.outputs[0], b.inputs['Base Color'])
    if noise: q = t.nodes.new('ShaderNodeTexNoise'); q.inputs['Scale'].default_value = scale*2; u = t.nodes.new('ShaderNodeBump'); u.inputs['Strength'].default_value = noise; t.links.new(q.outputs['Fac'], u.inputs['Height']); t.links.new(u.outputs[0], b.inputs['Normal'])
    return m
def add(n, v, f, m, smooth=True):
    me = bpy.data.meshes.new(n); me.from_pydata(v, [], f); me.materials.append(m); o = bpy.data.objects.new(n, me); bpy.context.scene.collection.objects.link(o)
    if smooth: me.polygons.foreach_set('use_smooth', [True]*len(me.polygons))
    return o
def turned(n, prof, at, m, k=48, s=(1, 1, 1), rot=(0, 0, 0)):
    v = [(r*math.cos(2*pi*i/k)*s[0], r*math.sin(2*pi*i/k)*s[1], z*s[2]) for r, z in prof for i in range(k)]; f = [(j*k+i, j*k+(i+1) % k, (j+1)*k+(i+1) % k, (j+1)*k+i) for j in range(len(prof)-1) for i in range(k)]; o = add(n, v, f, m); o.location = at; o.rotation_euler = rot; return o
def fruit(at, r, m, dent=.18, rot=(0, 0, 0), s=(1, 1, 1), tip=0): return turned('fruit', [(max(1e-4, r*math.sin(a)*(1+tip*max(0, math.cos(a))**3*-.5)), -r*math.cos(a)*(1-dent*math.exp(-(math.sin(a)/.28)**2))) for a in [pi*i/28 for i in range(29)]], at, m, 40, s, rot)
def scene():
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
    wood = mat('wood', (.075, .034, .014), .55, 0, .15, 3, (.035, .015, .007)); wall = mat('wall', (.045, .034, .02), .95, 0, .1, 1.2, (.026, .021, .014)); cloth = mat('cloth', (.62, .55, .42), .9); red = mat('red', (.33, .018, .01), .32, 0, 0, 5, (.42, .16, .03)); gold = mat('lemon', (.72, .42, .035), .45, 0, .25, 26); pear = mat('pear', (.34, .27, .05), .5, 0, .08, 9, (.36, .16, .04)); pewter = mat('pewter', (.33, .31, .27), .3, 1); grape = mat('grape', (.05, .012, .035), .22); bread = mat('bread', (.42, .19, .055), .8, 0, .5, 7, (.27, .1, .028)); wax = mat('wax', (.75, .62, .38), .5); brass = mat('brass', (.62, .36, .09), .3, 1); leaf = mat('leaf', (.05, .075, .015), .6)
    add('table', [(-3, -1.1, 0), (3, -1.1, 0), (3, 1.6, 0), (-3, 1.6, 0), (-3, -1.1, -1), (3, -1.1, -1)], [(0, 1, 2, 3), (4, 5, 1, 0)], wood, False); add('wall', [(-6, 2.3, -2), (6, 2.3, -2), (6, 2.3, 5), (-6, 2.3, 5)], [(0, 1, 2, 3)], wall, False)
    n, h = 70, 46; V = []; # a cloth, pushed together, hanging over the front edge
    for j in range(h+1):
        for i in range(n+1): u = i/n; w = j/h; x = -.35+1.75*u+.12*math.sin(w*5); fold = .05*(1+math.sin(u*19+math.sin(w*4)*1.6))*(.35+w*.9)+.022*math.sin(u*41-w*7); y = .55-2.15*w; V.append((x, max(y, -1.13-fold*.8), .012+fold*(.55 if y > -1.05 else .2)) if y > -1.13 else (x, -1.14-fold*.9, (y+1.13)*1.0))
    add('cloth', V, [(j*(n+1)+i, j*(n+1)+i+1, (j+1)*(n+1)+i+1, (j+1)*(n+1)+i) for j in range(h) for i in range(n)], cloth)
    turned('jug', [(0, 0), (.3, 0), (.32, .03), (.27, .08), (.36, .24), (.43, .46), (.41, .66), (.29, .88), (.2, 1.02), (.19, 1.2), (.235, 1.34), (.22, 1.345), (.17, 1.2), (0, 1.1)], (-.78, .55, 0), pewter); H = [(-.78+.2+.36*math.sin(a), .55-.02, .83-.4*math.cos(a)) for a in [pi*i/20 for i in range(21)]]
    c = bpy.data.curves.new('h', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = .034; s = c.splines.new('NURBS'); s.points.add(len(H)-1); [setattr(p, 'co', (*q, 1)) for p, q in zip(s.points, H)]; s.use_endpoint_u = True; o = bpy.data.objects.new('h', c); o.data.materials.append(pewter); sc.collection.objects.link(o)
    turned('plate', [(0, .03), (.46, .03), (.62, .1), (.72, .115), (.725, .1), (.6, .06), (.45, 0), (0, 0)], (.42, -.1, .06), pewter, 64)
    for at, r, m, d, a, s, t in (((.2, -.2, .32), .235, red, .2, (.3, .2, 0), (1, 1, .93), 0), ((.62, .0, .32), .225, red, .2, (-.4, .5, 1), (1, 1, .94), 0), ((.4, .2, .56), .215, pear, .05, (.2, -.3, 0), (.94, .94, 1.3), 1), ((-.42, -.62, .2), .185, gold, -.22, (1.35, .3, .7), (1, 1, 1.12), 0), ((.98, -.55, .2), .2, red, .2, (1.1, .4, 0), (1, 1, .93), 0)): fruit(at, r, m, d, a, s, t)
    for i in range(34): a = R.uniform(0, 2*pi); q = R.random(); fruit((-.02+q*.34*math.cos(a)-.1, -.52+q*.2*math.sin(a)-.1*q, .1+.2*(1-q)*R.random()+.02), R.uniform(.058, .072), grape, 0, (0, 0, 0), (1, 1, 1))
    for x, y, z, a in ((.33, .1, .86, .5), (.47, .18, .84, -.7)): add('leaf', [(x+.17*t*math.cos(a)-w*.055*math.sin(pi*t)*math.sin(a), y+.17*t*math.sin(a)+w*.055*math.sin(pi*t)*math.cos(a), z+.07*math.sin(t*2.5)+abs(w)*.012) for t in [i/8 for i in range(9)] for w in (-1, 0, 1)], [(i*3+j, i*3+j+1, i*3+j+4, i*3+j+3) for i in range(8) for j in range(2)], leaf)
    fruit((1.28, .35, .27), .33, bread, 0, (0, pi/2, .5), (.8, .86, 1.45)); turned('stick', [(0, 0), (.24, 0), (.25, .03), (.1, .07), (.055, .13), (.075, .2), (.045, .28), (.06, .5), (.12, .55), (.12, .58), (0, .58)], (-1.5, .35, 0), brass); turned('wax', [(0, .55), (.062, .55), (.06, 1.02), (.05, 1.04), (0, 1.02)], (-1.5, .35, 0), wax)
    fl = bpy.data.materials.new('flame'); fl.use_nodes = True; b = fl.node_tree.nodes['Principled BSDF']; b.inputs['Emission Color'].default_value = (1, .56, .16, 1); b.inputs['Emission Strength'].default_value = 9; turned('flame', [(0, 1.05), (.022, 1.08), (.03, 1.13), (.018, 1.2), (0, 1.27)], (-1.5, .35, 0), fl)
    def lamp(at, to, e, size, c): l = bpy.data.lights.new('l', 'AREA'); l.energy = e; l.size = size; l.color = c; o = bpy.data.objects.new('l', l); o.location = at; o.rotation_euler = (Vector(to)-Vector(at)).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(o)
    lamp((-2.6, -2.2, 3.1), (.1, 0, .3), 150, .7, (1, .84, .6)); l = bpy.data.lights.new('p', 'POINT'); l.energy = 9; l.color = (1, .55, .2); l.shadow_soft_size = .06; o = bpy.data.objects.new('p', l); o.location = (-1.5, .1, 1.2); sc.collection.objects.link(o)
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.02, .016, .01, 1); cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera = cam; cam.location = (0, -5.6, 1.75); cam.data.lens = 54; cam.rotation_euler = (Vector((-.05, .1, .42))-cam.location).to_track_quat('-Z', 'Y').to_euler(); return sc
def brush(im, r=4): # Kuwahara: every point takes the calmest of the four squares around it, and so small things become strokes
    H, W, _ = im.shape; p = np.pad(im, ((r, r), (r, r), (0, 0)), 'edge'); g = p.mean(2); box = lambda a: (lambda c: (c[r+1:, r+1:]-c[:-r-1, r+1:]-c[r+1:, :-r-1]+c[:-r-1, :-r-1])/(r+1)**2)(np.pad(a.cumsum(0).cumsum(1), ((1, 0), (1, 0)))); m = box(g); v = box(g*g)-m*m; C = [box(p[..., k]) for k in range(3)]; best = None; out = np.zeros_like(im)
    for dy in (0, r):
        for dx in (0, r): q = v[dy:dy+H, dx:dx+W]; k = np.ones((H, W), bool) if best is None else q < best; best = q.copy() if best is None else np.where(k, q, best); out[k] = np.dstack([c[dy:dy+H, dx:dx+W] for c in C])[k]
    return out
def paint(im, seed=3):
    r = np.random.default_rng(seed); H, W, _ = im.shape; a = brush(brush(im, 3), 2); g = r.normal(0, 1, (H, W)); g = (g+np.roll(g, 1, 1)+np.roll(g, 2, 1)+np.roll(g, 1, 0))/4; a = a*(1+.05*g[..., None])
    y, x = np.mgrid[0:H, 0:W]; P = r.uniform(0, 1, (520, 2))*[H, W]; d = np.full((2, H, W), 1e9) # the cracks of four hundred years
    for q in P: e = np.hypot(y-q[0]+3*np.sin(x*.13), x-q[1]+3*np.sin(y*.11)); d[1] = np.where(e < d[0], d[0], np.minimum(d[1], e)); d[0] = np.minimum(d[0], e)
    k = np.clip(1-(d[1]-d[0])/1.1, 0, 1)*.17; a = a*(1-k[..., None]); u = np.hypot((x/W-.5)*1.7, (y/H-.5)*1.7); a = a*(1-.4*np.clip(u-.35, 0, 1))[..., None]; return np.clip(a*[1.02, .95, .74]+[.012, .008, .002], 0, 1)**.78 # yellow varnish
if __name__ == '__main__':
    out = sys.argv[1]; sc = scene(); sc.render.engine = 'CYCLES'; sc.cycles.samples = 90; sc.cycles.use_denoising = False; sc.render.resolution_x = 760; sc.render.resolution_y = 600; sc.view_settings.view_transform = 'Standard'; sc.render.image_settings.file_format = 'PNG'; sc.render.filepath = out; bpy.ops.render.render(write_still=True)
    from PIL import Image
    a = np.asarray(Image.open(out).convert('RGB'))/255.; Image.fromarray((paint(a)*255+.5).astype(np.uint8)).save(out)
