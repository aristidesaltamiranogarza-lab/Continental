# blender/colonos_plano.py — el tablero 2D de Colonos sale del mismo 3D: marco tallado, mar con espuma y puertos (modelos/colonos/tablero_<forma>.glb)
# vistos desde arriba, con su sombra sobre la mesa (alfa). Las losetas, fichas y piezas las pone c_colonos2d.js encima.
#   blender -b --factory-startup --python blender/colonos_plano.py -- [forma=base,grande] [ppu=150] [m=48]
# Sale: modelos/colonos/plano_<forma>.png (luego webp con PIL) y plano.json: rectángulo en unidades de COLD (x,y,w,h) y dónde va cada tasa.
import bpy, os, sys, math, json
from mathutils import Vector as V

DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); SAL = os.path.join(DIR, 'modelos', 'colonos')
FORMA = json.load(open(os.path.join(DIR, 'blender', 'colonos_tablero', 'forma.json')))
a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []; opt = dict(x.split('=', 1) for x in a if '=' in x)
PPU, MU = float(opt.get('ppu', 150)), int(opt.get('m', 48))

def gpu(sc):
    try:
        pr = bpy.context.preferences.addons['cycles'].preferences
        for t in ('OPTIX', 'CUDA', 'HIP', 'ONEAPI', 'METAL'):
            try: pr.compute_device_type = t; pr.get_devices(); break
            except Exception: pass
        hay = False
        for d in pr.devices: d.use = d.type != 'CPU'; hay = hay or d.use
        sc.cycles.device = 'GPU' if hay else 'CPU'
    except Exception as e: print('gpu', e)

def plano(k):
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
    bpy.ops.import_scene.gltf(filepath=os.path.join(SAL, 'tablero_%s.glb' % k))
    tasas = {}
    for o in list(sc.objects):
        if o.type == 'EMPTY' and o.name.startswith('tasa_'): p = o.matrix_world.translation; tasas[o.name.split('_')[1].split('.')[0]] = (p.x, p.y)
        if o.type == 'MESH' and ('pano' in o.name or 'canto' in o.name): bpy.data.objects.remove(o, do_unlink=True)
    ms = [o for o in sc.objects if o.type == 'MESH']; P = [o.matrix_world @ V(c) for o in ms for c in o.bound_box]
    x0, x1 = min(p.x for p in P), max(p.x for p in P); y0, y1 = min(p.y for p in P), max(p.y for p in P); mg = .35
    x0, x1, y0, y1 = x0 - mg, x1 + mg, y0 - mg, y1 + mg; w, h = x1 - x0, y1 - y0
    # mesa invisible que solo recibe la sombra
    bpy.ops.mesh.primitive_plane_add(size=1, location=((x0 + x1) / 2, (y0 + y1) / 2, 0)); pl = bpy.context.object; pl.scale = (w * 1.2, h * 1.2, 1); pl.is_shadow_catcher = True
    cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = max(w, h); co = bpy.data.objects.new('c', cam); sc.collection.objects.link(co)
    co.location = ((x0 + x1) / 2, (y0 + y1) / 2, 30); sc.camera = co
    sc.render.resolution_x, sc.render.resolution_y = round(w * PPU), round(h * PPU); sc.render.film_transparent = True
    # luz como las losetas: sol alto desde arriba a la izquierda, cielo cálido suave
    sl = bpy.data.lights.new('sol', 'SUN'); sl.energy = 2.3; sl.angle = math.radians(9); sl.color = (1, .96, .9); so = bpy.data.objects.new('sol', sl); sc.collection.objects.link(so)
    so.rotation_euler = (math.radians(38), 0, math.radians(-135));
    wd = bpy.data.worlds.new('w'); sc.world = wd; wd.use_nodes = True; bg = next(n for n in wd.node_tree.nodes if n.type == 'BACKGROUND'); bg.inputs[0].default_value = (.85, .88, .95, 1); bg.inputs[1].default_value = .62
    sc.render.engine = 'CYCLES'; gpu(sc); sc.cycles.samples = MU; sc.cycles.use_denoising = True
    try: sc.view_settings.view_transform = 'Standard'
    except TypeError: pass
    f = os.path.join(SAL, 'plano_%s.png' % k); sc.render.filepath = f; sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'
    bpy.ops.render.render(write_still=True); c = FORMA[k]['c']
    # Blender (x, y) = (x - cx, -(y - cy)) de COLD
    return dict(x=x0 + c[0], y=c[1] - y1, w=w, h=h, tasas={e: [p[0] + c[0], c[1] - p[1]] for e, p in tasas.items()})

J = os.path.join(SAL, 'plano.json'); out = json.load(open(J)) if os.path.exists(J) else {}
for k in opt.get('forma', 'base,grande').split(','): out[k] = plano(k); print('plano', k, out[k])
json.dump(out, open(J, 'w'), indent=1)
