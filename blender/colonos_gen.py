# blender/colonos_gen.py — Colonos 3D, generador de losetas (COLONOS_3D.md, pasos G0–G8).
# G0: rejilla hexagonal densa (radio 1, punta arriba como COLD.geo), banda de orilla común (pasto plano a ORILLA, último 15% del radio),
#     acantilado de prueba, mar de prueba, cámara del juego + una de cerca. La loseta central lleva el tipo pedido; las 6 vecinas, pasto.
#   blender -b --factory-startup --python blender/colonos_gen.py -- vista [tipo=monte] [var=1] [n=96] [cycles] [solo=juego,cerca]  -> blender/colonos_vista/gen_*.png
#   blender --factory-startup --python blender/colonos_gen.py -- ver [tipo=monte]
import bpy, math, os, sys

DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) if '__file__' in globals() else os.getcwd()
OUT = os.path.join(DIR, 'blender', 'colonos_vista')
SQ3 = math.sqrt(3)
ORILLA = .16      # alto común de la banda de orilla (todas las losetas)
BANDA = .15       # ancho de la banda, en fracción del radio (distancia hexagonal 0.85–1)
FONDO = -.55      # pie del acantilado (bajo el mar)
TIPOS = ('monte', 'pasto', 'bosque', 'cerro', 'campo', 'desierto', 'oro')
PRUEBA = {'monte': '#8d8a86', 'pasto': '#7fb04a', 'bosque': '#3f7a3a', 'cerro': '#b8653a', 'campo': '#d9b44a', 'desierto': '#d8c48e', 'oro': '#c9a640'}

def lin(h):
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple((x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4) for x in c) + (1,)

def mat_vc(n, rough=.95):   # material que pinta con el atributo de color 'Col'
    m = bpy.data.materials.new('gen_' + n)
    try: m.use_nodes = True
    except Exception: pass
    nt = m.node_tree; b = next(x for x in nt.nodes if x.type == 'BSDF_PRINCIPLED')
    a = nt.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'Col'; nt.links.new(a.outputs[0], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = rough
    for k in ('Specular IOR Level', 'Specular'):
        if k in b.inputs: b.inputs[k].default_value = .1; break
    return m

# ---------- geometría de la loseta ----------
def dhex(x, y):   # distancia hexagonal: 0 en el centro, 1 en cada lado (punta arriba: normales de lado a 0°, 60°, 120°)
    return max(abs(x), abs(.5 * x + SQ3 / 2 * y), abs(-.5 * x + SQ3 / 2 * y)) / (SQ3 / 2)

def suave(a, b, t): t = min(1, max(0, (t - a) / (b - a))); return t * t * (3 - 2 * t)

def relieve(tipo, var, x, y):   # alto del interior sobre ORILLA; G0 = plano (G1 lo llena por tipo)
    return 0.0

def alto(tipo, var, x, y):   # mezcla: interior con relieve, banda de orilla forzada a ORILLA
    w = 1 - suave(1 - BANDA - .1, 1 - BANDA, dhex(x, y))
    return ORILLA + w * relieve(tipo, var, x, y)

def loseta(tipo, var, n, c, nom):
    A, B = (SQ3 / 2 / n, .5 / n), (0, 1 / n)   # pasos hacia las esquinas de 30° y 90°
    idx, vs, cols = {}, [], []
    ct, cb = lin(PRUEBA[tipo]), lin('#7fb04a')
    for i in range(-n, n + 1):
        for j in range(-n, n + 1):
            if abs(i + j) > n: continue
            x, y = i * A[0] + j * B[0], i * A[1] + j * B[1]
            idx[i, j] = len(vs); vs.append((c[0] + x, c[1] + y, alto(tipo, var, x, y)))
            cols.append(cb if dhex(x, y) > 1 - BANDA else ct)
    fs = []
    for i in range(-n - 1, n + 1):
        for j in range(-n - 1, n + 1):
            k, a, b, d = idx.get((i, j)), idx.get((i + 1, j)), idx.get((i, j + 1)), idx.get((i + 1, j + 1))
            if a is None or b is None: continue
            if k is not None: fs.append((k, a, b))
            if d is not None: fs.append((a, d, b))
    borde = [(i, j) for (i, j) in idx if max(abs(i), abs(j), abs(i + j)) == n]   # anillo exterior → acantilado
    borde.sort(key=lambda p: math.atan2(vs[idx[p]][1] - c[1], vs[idx[p]][0] - c[0]))
    roca = lin('#7a6a58'); base = len(vs)
    for p in borde: x, y, _ = vs[idx[p]]; vs.append((x, y, FONDO)); cols.append(roca)
    m = len(borde)
    for k in range(m):
        a0, a1 = idx[borde[k]], idx[borde[(k + 1) % m]]
        fs.append((a0, base + k, base + (k + 1) % m, a1))
    me = bpy.data.meshes.new(nom); me.from_pydata(vs, [], fs)
    ca = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    for k, col in enumerate(cols): ca.data[k].color = col
    for p in me.polygons: p.use_smooth = len(p.vertices) == 3   # arriba suave, acantilado plano
    me.materials.append(MAT['tierra']); me.validate()
    o = bpy.data.objects.new(nom, me); return o

def mar(col):
    me = bpy.data.meshes.new('gen_mar'); R = 16
    me.from_pydata([(-R, -R, 0), (R, -R, 0), (R, R, 0), (-R, R, 0)], [], [(0, 1, 2, 3)])
    m = bpy.data.materials.new('gen_mar'); m.use_nodes = True
    b = next(x for x in m.node_tree.nodes if x.type == 'BSDF_PRINCIPLED'); b.inputs['Base Color'].default_value = lin('#1f8ea6'); b.inputs['Roughness'].default_value = .35
    me.materials.append(m); o = bpy.data.objects.new('gen_mar', me); col.objects.link(o)

# ---------- escena, luz y cámaras (mismos valores que colonos_kit.py) ----------
def motor(sc, cual):
    if cual == 'cycles':
        sc.render.engine = 'CYCLES'; sc.cycles.samples = 48; sc.cycles.use_denoising = True
    else:
        for e in ('BLENDER_EEVEE', 'BLENDER_EEVEE_NEXT'):
            try: sc.render.engine = e; break
            except TypeError: pass
        for k, v in (('taa_render_samples', 32), ('use_gtao', True), ('gtao_distance', .4), ('use_shadows', True)):
            try: setattr(sc.eevee, k, v)
            except Exception: pass
    try: sc.view_settings.view_transform = 'Standard'; sc.view_settings.look = 'None'
    except Exception as e: print('vista', e)

def luces(sc, col):
    from mathutils import Vector as V
    w = bpy.data.worlds.new('gen_cielo'); sc.world = w
    try: w.use_nodes = True
    except Exception: pass
    bg = next(x for x in w.node_tree.nodes if x.type == 'BACKGROUND'); bg.inputs[0].default_value = lin('#cfe2ee'); bg.inputs[1].default_value = .55
    for nm, pos, f, colr, sombra in (('gen_sol', (-7, -8, 11), 2.3, '#fff0d8', True), ('gen_relleno', (7, 5, 6), .7, '#cfe0ff', False)):
        ld = bpy.data.lights.new(nm, 'SUN'); ld.energy = f; ld.color = lin(colr)[:3]; ld.angle = math.radians(3)
        try: ld.use_shadow = sombra
        except Exception: pass
        o = bpy.data.objects.new(nm, ld); col.objects.link(o); o.rotation_euler = (-V(pos)).to_track_quat('-Z', 'Y').to_euler()

def camara(sc, pos, mira, fov=34):
    from mathutils import Vector as V
    cd = bpy.data.cameras.new('gen_cam'); cd.sensor_fit = 'VERTICAL'; cd.angle_y = math.radians(fov)
    o = bpy.data.objects.new('gen_cam', cd); sc.collection.objects.link(o); o.location = pos
    o.rotation_euler = (V(mira) - V(pos)).to_track_quat('-Z', 'Y').to_euler(); sc.camera = o; return o

def vistas():
    e, d = 1.02, 10.5     # cámara del juego: CO3 EL=1.02, fov 34, mira al centro desde +z (aquí -y)
    yaw, el, dist = math.radians(-90 + 22), math.radians(38), 2.6; m = (0, 0, ORILLA + .1)
    return [('juego', (0, -d * math.cos(e), d * math.sin(e)), (0, -.15, 0), (1344, 576)),
            ('cerca', (dist * math.cos(el) * math.cos(yaw), dist * math.cos(el) * math.sin(yaw), m[2] + dist * math.sin(el)), m, (960, 540))]

MAT = {}
def armar(tipo, var, n):
    for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
    sc = bpy.context.scene; col = bpy.data.collections.new('colonos_gen'); sc.collection.children.link(col)
    MAT['tierra'] = mat_vc('tierra')
    vec = [(0, 0)] + [(SQ3 * math.cos(math.radians(60 * k)), SQ3 * math.sin(math.radians(60 * k))) for k in range(6)]
    for k, c in enumerate(vec):
        col.objects.link(loseta(tipo if k == 0 else 'pasto', var, n if k == 0 else max(24, n // 3), c, 'gen_%s_%d' % (tipo if k == 0 else 'pasto', k)))
    mar(col); luces(sc, col)
    return sc

def main():
    arg = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    opt = dict(a.split('=', 1) for a in arg if '=' in a)
    tipo = opt.get('tipo', 'monte'); var = int(opt.get('var', 1)); n = int(opt.get('n', 96))
    sc = armar(tipo, var, n)
    if not arg or arg[0] != 'vista':
        camara(sc, *vistas()[1][1:3]); return
    motor(sc, 'cycles' if 'cycles' in arg else 'eevee'); os.makedirs(OUT, exist_ok=True)
    solo = opt['solo'].split(',') if 'solo' in opt else None
    for nm, pos, mira, res in vistas():
        if solo and nm not in solo: continue
        co = camara(sc, pos, mira); sc.render.resolution_x, sc.render.resolution_y = res; sc.render.resolution_percentage = 100
        sc.render.filepath = os.path.join(OUT, 'gen_%s_%s.png' % (nm, tipo)); bpy.ops.render.render(write_still=True); print('vista', nm)
        bpy.data.objects.remove(co, do_unlink=True)

main()
