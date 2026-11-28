# blender/colonos_carta.py — Colonos E: fondo de las cartas de recurso, renderizado desde la loseta detallada (sin hornear).
# Se corre DESPUÉS de colonos_gen.py (que arma la loseta sin '-- vista'):
#   blender -b --factory-startup --python blender/colonos_gen.py --python blender/colonos_carta.py -- tipo=bosque [carta=fondo|objeto] [s=48]
#   -> blender/colonos_vista/carta_<tipo>_<carta>.png (640x960). fondo: desenfocado para un ícono 2D encima; objeto: recurso 3D al frente.
import bpy, math, os, sys
from mathutils import Vector as V

DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(DIR, 'blender', 'colonos_vista')
arg = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
opt = dict(a.split('=', 1) for a in arg if '=' in a)
TIPO, CARTA, S = opt.get('tipo', 'bosque'), opt.get('carta', 'fondo'), int(opt.get('s', 48))
sc = bpy.context.scene

def lin(h):
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return [x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c] + [1]

def suelo(x, y):
    dg = bpy.context.evaluated_depsgraph_get(); ok, p, *_ = sc.ray_cast(dg, V((x, y, 5)), V((0, 0, -1)))
    return p.z if ok else .2

def mat_corteza():
    m = bpy.data.materials.new('carta_corteza'); m.use_nodes = True; N = m.node_tree.nodes; L = m.node_tree.links.new
    b = next(x for x in N if x.type == 'BSDF_PRINCIPLED'); b.inputs['Roughness'].default_value = .85
    nz = N.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 60; nz.inputs['Detail'].default_value = 6
    tc = N.new('ShaderNodeTexCoord'); L(tc.outputs['Object'], nz.inputs['Vector'])
    rp = N.new('ShaderNodeValToRGB'); rp.color_ramp.elements[0].color = lin('#4a2e1a'); rp.color_ramp.elements[1].color = lin('#8a5d38')
    L(nz.outputs['Fac'], rp.inputs['Fac']); L(rp.outputs['Color'], b.inputs['Base Color'])
    bu = N.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = .5; L(nz.outputs['Fac'], bu.inputs['Height']); L(bu.outputs['Normal'], b.inputs['Normal'])
    return m

def mat_corte():   # anillos en la cara del corte (eje x del tronco)
    m = bpy.data.materials.new('carta_corte'); m.use_nodes = True; N = m.node_tree.nodes; L = m.node_tree.links.new
    b = next(x for x in N if x.type == 'BSDF_PRINCIPLED'); b.inputs['Roughness'].default_value = .7
    tc = N.new('ShaderNodeTexCoord'); sp = N.new('ShaderNodeSeparateXYZ'); L(tc.outputs['Object'], sp.inputs[0])
    cb = N.new('ShaderNodeCombineXYZ'); L(sp.outputs[1], cb.inputs[1]); L(sp.outputs[2], cb.inputs[2])
    ln = N.new('ShaderNodeVectorMath'); ln.operation = 'LENGTH'; L(cb.outputs[0], ln.inputs[0])
    mu = N.new('ShaderNodeMath'); mu.operation = 'MULTIPLY'; mu.inputs[1].default_value = 700; L(ln.outputs['Value'], mu.inputs[0])
    si = N.new('ShaderNodeMath'); si.operation = 'SINE'; L(mu.outputs[0], si.inputs[0])
    rp = N.new('ShaderNodeValToRGB'); rp.color_ramp.elements[0].color = lin('#c48a52'); rp.color_ramp.elements[1].color = lin('#ecc48e')
    L(si.outputs[0], rp.inputs['Fac']); L(rp.outputs['Color'], b.inputs['Base Color'])
    return m

def lena(x, y, giro=-.35):   # pila 3-2-1 de troncos acostados
    z0 = suelo(x, y); r, l = .034, .2; mc, mk = mat_corteza(), mat_corte(); col = sc.collection; out = []
    for fila, n in enumerate((3, 2, 1)):
        for k in range(n):
            bpy.ops.mesh.primitive_cylinder_add(vertices=14, radius=r * (1 + .06 * ((k * 7 + fila) % 3 - 1)), depth=l * (1 + .05 * ((k + fila) % 2)))
            o = bpy.context.object; o.rotation_euler = (0, math.pi / 2, 0)
            bpy.ops.object.transform_apply(rotation=True)
            o.data.materials.append(mc); o.data.materials.append(mk)
            for p in o.data.polygons: p.material_index = 1 if abs(p.normal.x) > .9 else 0
            for p in o.data.polygons: p.use_smooth = p.material_index == 0
            yy = (k - (n - 1) / 2) * 2 * r * .98; zz = r + fila * r * 1.72
            o.location = (0, yy, zz); o.rotation_euler = (0, 0, 0); out.append(o)
    piv = bpy.data.objects.new('carta_lena', None); col.objects.link(piv)
    for o in out: o.parent = piv
    piv.location = (x, y, z0 - .004); piv.rotation_euler = (0, 0, giro); return piv

# fuera lo que no va en la carta: ficha y ladrón
for o in list(bpy.data.objects):
    if any(s in o.name.lower() for s in ('ficha', 'ladron', 'numero')): bpy.data.objects.remove(o, do_unlink=True)

sc.render.engine = 'CYCLES'; sc.cycles.samples = S; sc.cycles.use_denoising = True
try:
    pr = bpy.context.preferences.addons['cycles'].preferences
    for t in ('OPTIX', 'CUDA', 'HIP', 'METAL', 'ONEAPI'):
        try: pr.compute_device_type = t; pr.get_devices(); sc.cycles.device = 'GPU'; break
        except Exception: pass
except Exception as e: print('carta gpu', e)
try: sc.view_settings.view_transform = 'Standard'; sc.view_settings.look = 'None'
except Exception: pass

try:   # cielo de carta: azul tibio en vez del gris de la vista
    bg = next(x for x in sc.world.node_tree.nodes if x.type == 'BACKGROUND'); bg.inputs[0].default_value = lin('#9fc3e0'); bg.inputs[1].default_value = .8
except Exception as e: print('carta cielo', e)
# cámara baja, desde el frente, mirando a través de la loseta
zf = suelo(0, -.7)
foco = V((0, -.7, zf + .05))
if CARTA == 'objeto': lena(0, -.7)
cd = bpy.data.cameras.new('carta_cam'); cd.sensor_fit = 'VERTICAL'; cd.angle_y = math.radians(40)
cam = bpy.data.objects.new('carta_cam', cd); sc.collection.objects.link(cam)
cam.location = (.1, -1.3, zf + .8); mira = V((0, -.4, zf))
if TIPO == 'monte': cam.location = (.1, -1.1, zf + .22); mira = V((0, .3, zf + .12))   # los picos llenan el cielo
cam.rotation_euler = (mira - cam.location).to_track_quat('-Z', 'Y').to_euler(); sc.camera = cam
cd.dof.use_dof = True
if CARTA == 'objeto': cd.dof.focus_distance = (foco - cam.location).length; cd.dof.aperture_fstop = 2.8
else: cd.dof.focus_distance = 1.0; cd.dof.aperture_fstop = 1.4
sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = 640, 960, 100
os.makedirs(OUT, exist_ok=True)
sc.render.filepath = os.path.join(OUT, 'carta_%s_%s.png' % (TIPO, CARTA)); bpy.ops.render.render(write_still=True); print('carta', TIPO, CARTA)
