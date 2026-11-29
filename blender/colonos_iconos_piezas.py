# Íconos 2D de poblado, ciudad y camino sacados de las piezas reales del juego (modelos/colonos/piezas.glb), uno por color de jugador.
#   blender.exe -b --factory-startup --python blender/colonos_iconos_piezas.py
# -> modelos/colonos/iconos/pz_<p|u|c>_<0-5>.webp (160 px, fondo transparente, vista 3/4 como en la mesa). Segundos.
import bpy, os, math
from mathutils import Vector
R = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
GLB = os.path.join(R, 'modelos', 'colonos', 'piezas.glb')
OUT = os.path.join(R, 'modelos', 'colonos', 'iconos')
PCOL = ['#2F6DB5', '#C8382E', '#EFE6D2', '#E07B22', '#7D52B8', '#E8C12E']   # colonos_data.js PCOL
NOM = {'p': 'poblado', 'u': 'ciudad', 'c': 'camino'}
PX = 160

def lin(h):
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return [x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c] + [1]

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=GLB)
sc = bpy.context.scene
try: sc.render.engine = 'BLENDER_EEVEE_NEXT'
except TypeError:
    try: sc.render.engine = 'BLENDER_EEVEE'
    except TypeError: pass
sc.render.film_transparent = True
sc.render.resolution_x = sc.render.resolution_y = PX
sc.view_settings.view_transform = 'Standard'
fm = [i.identifier for i in bpy.types.ImageFormatSettings.bl_rna.properties['file_format'].enum_items]
sc.render.image_settings.file_format = 'WEBP' if 'WEBP' in fm else 'PNG'
sc.render.image_settings.color_mode = 'RGBA'
try: sc.render.image_settings.quality = 90
except Exception: pass
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
bg = next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND'); bg.inputs[0].default_value = (1, .93, .82, 1); bg.inputs[1].default_value = .9
sun = bpy.data.objects.new('sol', bpy.data.lights.new('sol', 'SUN')); sun.data.energy = 3.2; sun.data.color = (1, .9, .78)
sun.rotation_euler = (math.radians(50), 0, math.radians(-40)); sc.collection.objects.link(sun)

def mat(nombre, col):
    m = bpy.data.materials.new(nombre); m.use_nodes = True; t = m.node_tree
    b = next(n for n in t.nodes if n.type == 'BSDF_PRINCIPLED'); b.inputs['Roughness'].default_value = .8
    a = t.nodes.new('ShaderNodeVertexColor'); mx = t.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'
    mx.inputs[0].default_value = 1; mx.inputs[7].default_value = col
    t.links.new(a.outputs[0], mx.inputs[6]); t.links.new(mx.outputs[2], b.inputs['Base Color']); return m

mallas = {o.name: o for o in sc.objects if o.type == 'MESH'}
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); cam.data.type = 'ORTHO'; sc.collection.objects.link(cam); sc.camera = cam
MF = mat('fijo', (1, 1, 1, 1))
for w_, n in NOM.items():
    ps = [o for k, o in mallas.items() if k.startswith(n + '_')]
    for o in mallas.values(): o.hide_render = o not in ps
    for o in ps:
        if o.name.endswith('_f'): o.data.materials.clear(); o.data.materials.append(MF)
    pts = [o.matrix_world @ Vector(c) for o in ps for c in o.bound_box]
    lo = Vector([min(p[i] for p in pts) for i in range(3)]); hi = Vector([max(p[i] for p in pts) for i in range(3)]); ce = (lo + hi) / 2; r = (hi - lo).length / 2
    el, az = math.radians(34 if w_ != 'c' else 48), math.radians(-38 if w_ != 'c' else -58)
    d = Vector((math.sin(az) * math.cos(el), -math.cos(az) * math.cos(el), math.sin(el)))
    cam.location = ce + d * r * 6; cam.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler(); cam.data.ortho_scale = r * (1.72 if w_ != 'c' else 1.5)
    for i, c in enumerate(PCOL):
        mj = mat('j%d' % i, lin(c))
        for o in ps:
            if o.name.endswith('_j'): o.data.materials.clear(); o.data.materials.append(mj)
        sc.render.filepath = os.path.join(OUT, 'pz_%s_%d' % (w_, i))
        bpy.ops.render.render(write_still=True)
print('listo', sc.render.image_settings.file_format)
