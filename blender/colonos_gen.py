# blender/colonos_gen.py — Colonos 3D, generador de losetas (COLONOS_3D.md, pasos G0–G8).
# M1: meseta a su alto por terreno, borde de pasto redondeado, franja de sendero común más baja y plazuela en cada esquina.
# G3: esparcido por regla en colonos_esparcir.py (pinos, matas, rocas, ovejas, cerca de piedra, mina con vía); CO_ESP=0 lo apaga.
# G2: materiales por regla en colonos_mat.py (máscaras roca/nieve/tierra sobre pasto, texturas CC0 de Poly Haven); luz cálida baja.
# G1: relieve por tipo en colonos_relieve.py (ruido + erosión); color provisional por alto y pendiente.
# G0: rejilla hexagonal densa (radio 1, punta arriba como COLD.geo), banda de orilla común (pasto plano a ORILLA, último 15% del radio),
#     acantilado de prueba, mar de prueba, cámara del juego + una de cerca. La loseta central lleva el tipo pedido; las 6 vecinas, pasto.
#   blender -b --factory-startup --python blender/colonos_gen.py -- vista [tipo=monte] [var=1] [n=96] [cycles] [solo=juego,cerca]  -> blender/colonos_vista/gen_*.png
#   blender -b --factory-startup --python blender/colonos_gen.py -- vista mesa [tam=S,M,L]   -> gen_piezas.png (fila por tamaño: juego 840x360, poblado, ciudad)
#   blender --factory-startup --python blender/colonos_gen.py -- ver [tipo=monte]
import bpy, math, os, sys

DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) if '__file__' in globals() else os.getcwd()
OUT = os.path.join(DIR, 'blender', 'colonos_vista')
SQ3 = math.sqrt(3)
ORILLA = .16      # alto de referencia (M1: cada terreno tiene el suyo en REL.ALTO; el sendero va a REL.SENDERO)
BANDA = .15       # ancho de la banda, en fracción del radio (distancia hexagonal 0.85–1)
FONDO = -.55      # pie del acantilado (bajo el mar)
TIPOS = ('monte', 'pasto', 'bosque', 'cerro', 'campo', 'desierto', 'oro')
PRUEBA = {'monte': '#8d8a86', 'pasto': '#7fb04a', 'bosque': '#3f7a3a', 'cerro': '#b8653a', 'campo': '#d9b44a', 'desierto': '#d8c48e', 'oro': '#c9a640'}

def lin(h):
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple((x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4) for x in c) + (1,)

# ---------- geometría de la loseta ----------
def dhex(x, y):   # distancia hexagonal: 0 en el centro, 1 en cada lado (punta arriba: normales de lado a 0°, 60°, 120°)
    return max(abs(x), abs(.5 * x + SQ3 / 2 * y), abs(-.5 * x + SQ3 / 2 * y)) / (SQ3 / 2)

def suave(a, b, t): t = min(1, max(0, (t - a) / (b - a))); return t * t * (3 - 2 * t)

sys.path.insert(0, os.path.join(DIR, 'blender'))
import colonos_relieve as REL   # G1: relieve por código (numpy)
import colonos_mat as CMAT      # G2: máscaras y material
import colonos_esparcir as ESP  # G3: esparcido por regla

def loseta(tipo, var, n, c, nom):
    import numpy as np
    A, B = (SQ3 / 2 / n, .5 / n), (0, 1 / n)   # pasos hacia las esquinas de 30° y 90°
    idx, xy = {}, []
    for i in range(-n, n + 1):
        for j in range(-n, n + 1):
            if abs(i + j) > n: continue
            idx[i, j] = len(xy); xy.append((i * A[0] + j * B[0], i * A[1] + j * B[1]))
    xs, ys = np.array(xy).T
    hs = REL.campo(tipo, var)(xs, ys); cols = [tuple(v) for v in CMAT.mascaras(tipo, var, xs, ys, hs).tolist()]
    tin, sur = CMAT.extra(tipo, var, xs, ys, hs); nt = len(xs)   # M3: tinte y surcos por vértice
    z0 = REL.ALTO.get(tipo, ORILLA); vs = [(c[0] + x, c[1] + y, z0 + h) for x, y, h in zip(xs.tolist(), ys.tolist(), hs.tolist())]
    fs = []
    for i in range(-n - 1, n + 1):
        for j in range(-n - 1, n + 1):
            k, a, b, d = idx.get((i, j)), idx.get((i + 1, j)), idx.get((i, j + 1)), idx.get((i + 1, j + 1))
            if a is None or b is None: continue
            if k is not None: fs.append((k, a, b))
            if d is not None: fs.append((a, d, b))
    borde = [(i, j) for (i, j) in idx if max(abs(i), abs(j), abs(i + j)) == n]   # anillo exterior → acantilado
    borde.sort(key=lambda p: math.atan2(vs[idx[p]][1] - c[1], vs[idx[p]][0] - c[0]))
    roca = (1, 0, 0, 0); base = len(vs)
    m = len(borde)
    for p in borde: vs.append(vs[idx[p]]); cols.append(roca)   # anillo de arriba propio: el acantilado es todo roca
    for p in borde: x, y, _ = vs[idx[p]]; vs.append((x, y, FONDO)); cols.append(roca)
    for k in range(m):
        k1 = (k + 1) % m
        fs.append((base + k, base + m + k, base + m + k1, base + k1))
    me = bpy.data.meshes.new(nom); me.from_pydata(vs, [], fs)
    ca = me.color_attributes.new('Msk', 'FLOAT_COLOR', 'POINT')
    for k, col in enumerate(cols): ca.data[k].color = col
    nv = len(vs); T_ = np.ones((nv, 4)); T_[:nt, :3] = tin; U_ = np.zeros((nv, 4))
    if sur is not None: U_[:nt, :3] = sur
    me.color_attributes.new('Tin', 'FLOAT_COLOR', 'POINT').data.foreach_set('color', T_.ravel())
    me.color_attributes.new('Sur', 'FLOAT_COLOR', 'POINT').data.foreach_set('color', U_.ravel())
    for p in me.polygons: p.use_smooth = len(p.vertices) == 3   # arriba suave, acantilado plano
    me.materials.append(mat_tipo(tipo)); me.validate()
    o = bpy.data.objects.new(nom, me); return o

def mat_tipo(tipo):   # M3: un material por terreno
    if tipo not in MAT: MAT[tipo] = CMAT.material('gen_terreno_' + tipo, tipo)
    return MAT[tipo]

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
    grado(sc)

def grado(sc):
    # tono cálido y con contraste: AgX (o Filmic) con look de contraste medio-alto, exposición un poco abajo, blancos tibios
    vs = sc.view_settings
    for vt, looks in (('AgX', ('AgX - Base Contrast', 'Base Contrast', 'AgX - Medium High Contrast')), ('Filmic', ('Filmic - Base Contrast', 'Base Contrast', 'Filmic - Medium High Contrast'))):
        try: vs.view_transform = vt
        except TypeError: continue
        for lk in looks:
            try: vs.look = lk; break
            except TypeError: pass
        break
    vs.exposure = 0
    try: vs.use_curve_mapping = True; c = vs.curve_mapping; c.white_level = (.97, .99, 1.03); c.update()
    except Exception as e: print('curva', e)

def luces(sc, col):
    from mathutils import Vector as V
    w = bpy.data.worlds.new('gen_cielo'); sc.world = w
    try: w.use_nodes = True
    except Exception: pass
    bg = next(x for x in w.node_tree.nodes if x.type == 'BACKGROUND'); bg.inputs[0].default_value = lin('#dcd6cc'); bg.inputs[1].default_value = .42
    for nm, pos, f, colr, sombra in (('gen_sol', (-9, -4, 3.4), 3.2, '#ffd8a6', True), ('gen_relleno', (7, 5, 6), .45, '#c4d4ee', False)):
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
            ('arriba', (0, -.01, 4.2), (0, 0, 0), (720, 720)),
            ('junta', (.3 + 2.0 * math.cos(math.radians(-150)), -.9 + 2.0 * math.sin(math.radians(-150)), .95), (.15, -.75, ORILLA), (960, 540)),
            ('cerca', (dist * math.cos(el) * math.cos(yaw), dist * math.cos(el) * math.sin(yaw), m[2] + dist * math.sin(el)), m, (960, 540))]

MAT = {}
# M2: mesa de prueba. Monte y pasto reales (con esparcido); los demás rápidos (relieve suave, sin piezas) hasta M3.
MESA = [('monte', 1, 5), ('cerro', 1, 6), ('bosque', 1, 11), ('desierto', 1, None), ('pasto', 4, 9), ('campo', 1, 8), ('pasto', 1, 4)]
REALES = TIPOS   # M3: todos con su relieve, color y piezas
# M3: paleta, los 7 terrenos juntos (el desierto al centro, con el ladrón)
PALETA = [('desierto', 1, None), ('cerro', 1, 6), ('monte', 1, 5), ('bosque', 1, 11), ('oro', 1, 10), ('pasto', 1, 9), ('campo', 1, 8)]

def armar(tipo, var, n, mesa=False, paleta=False):
    for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
    sc = bpy.context.scene; col = bpy.data.collections.new('colonos_gen'); sc.collection.children.link(col)
    MAT.clear()
    vec = [(0, 0)] + [(SQ3 * math.cos(math.radians(60 * k)), SQ3 * math.sin(math.radians(60 * k))) for k in range(6)]
    fichas, zc = {}, {}
    for k, c in enumerate(vec):
        if paleta: t, v, num = PALETA[k]
        elif mesa: t, v, num = MESA[k]
        else: (t, v), num = ((tipo, var) if k == 0 else ('pasto', k)), None
        col.objects.link(loseta(t, v, n if paleta or k in (0, 5, 6) else max(32, n // 2), c, 'gen_%s_%d' % (t, k)))   # 5 y 6: las del frente, a resolución completa
        if os.environ.get('CO_ESP', '1') != '0' and (not mesa or t in REALES): ESP.poblar(col, t, v, c, REL.ALTO.get(t, ORILLA))
        zc[k] = REL.ALTO.get(t, ORILLA) + float(REL.campo(t, v)(0, 0))
        if num: fichas[k] = num
    if mesa or paleta:
        import colonos_mesa as MESAP; MESAP.poner(col, vec, fichas, zc, 0 if paleta else 1)
    mar(col); luces(sc, col)
    return sc

def vista_mesa(sc, juego, tams):   # por tamaño: juego 840x360 + poblado y ciudad de cerca; lámina gen_piezas.png (una fila por tamaño)
    import colonos_piezas as PZ, numpy as np
    col = bpy.data.collections['colonos_gen']; S = REL.SENDERO
    P, C = (0, -1), PZ.esquina((0, 0), 0)
    vv = [('juego', juego[1], juego[2], (840, 360)),
          ('poblado', (P[0] + .16, P[1] - .4, S + .17), (P[0], P[1], S + .05), (480, 360)),
          ('ciudad', (C[0] + .1, C[1] - .42, S + .18), (C[0] - .01, C[1], S + .07), (480, 360))]
    filas = []
    for t in tams:
        PZ.limpiar(); PZ.poner(col, [(0, 0)] + [(SQ3 * math.cos(math.radians(60 * k)), SQ3 * math.sin(math.radians(60 * k))) for k in range(6)], t); fila = []
        for nm, pos, mira, res in vv:
            co = camara(sc, pos, mira); sc.render.resolution_x, sc.render.resolution_y = res; sc.render.resolution_percentage = 100
            f = os.path.join(OUT, 'gen_%s_mesa%s.png' % (nm, t)); sc.render.filepath = f; bpy.ops.render.render(write_still=True); print('vista', nm, t)
            bpy.data.objects.remove(co, do_unlink=True); fila.append(f)
        filas.append(fila)
    W, H = 1800, 360 * len(filas); A = np.zeros((H, W, 4), np.float32); A[..., 3] = 1
    for i, fila in enumerate(filas):
        x = 0
        for f in fila:
            im = bpy.data.images.load(f); w, h = im.size; px = np.array(im.pixels[:], np.float32).reshape(h, w, 4)
            y0 = H - (i + 1) * 360; A[y0:y0 + h, x:x + w] = px; x += w; bpy.data.images.remove(im)
    im = bpy.data.images.new('lamina', W, H); im.pixels.foreach_set(A.ravel()); im.filepath_raw = os.path.join(OUT, 'gen_piezas.png'); im.file_format = 'PNG'; im.save()
    print('lamina', im.filepath_raw)

def vista_paleta(sc, solo=None):
    vec = [(0, 0)] + [(SQ3 * math.cos(math.radians(60 * k)), SQ3 * math.sin(math.radians(60 * k))) for k in range(6)]
    j = vistas()[0]; vv = [('juego', j[1], j[2], (840, 360)), ('juegoG', j[1], j[2], (1344, 576))]
    for k, (t, _v, _n) in enumerate(PALETA):   # de cerca: desde el frente, un poco de lado, como 'cerca'
        c = vec[k]; z = REL.ALTO[t] + .05
        vv.append(('cerca_' + t, (c[0] + .55, c[1] - 1.75, z + 1.25), (c[0], c[1] + .05, z), (960, 540)))
    co = vec[[t for t, _v, _n in PALETA].index('oro')]   # cascada del oro, de frente y de cerca
    vv.append(('cascada', (co[0] + .45, co[1] - .55, 1.0), (co[0] + .15, co[1] + .3, .16), (960, 540)))
    for nm, pos, mira, res in vv:
        if solo and nm not in solo.split(','): continue
        co = camara(sc, pos, mira); sc.render.resolution_x, sc.render.resolution_y = res; sc.render.resolution_percentage = 100
        sc.render.filepath = os.path.join(OUT, 'pal_%s.png' % nm); bpy.ops.render.render(write_still=True); print('vista', nm)
        bpy.data.objects.remove(co, do_unlink=True)

def main():
    arg = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    opt = dict(a.split('=', 1) for a in arg if '=' in a)
    tipo = opt.get('tipo', 'monte'); var = int(opt.get('var', 1)); n = int(opt.get('n', 128))
    mesa = 'mesa' in arg; paleta = 'paleta' in arg; sc = armar(tipo, var, n, mesa, paleta)
    if paleta and arg[0] == 'vista':   # M3: juego (840x360 y 1344x576) y cerca de cada terreno
        motor(sc, 'cycles' if 'cycles' in arg else 'eevee'); os.makedirs(OUT, exist_ok=True); return vista_paleta(sc, opt.get('solo'))
    if not arg or arg[0] != 'vista':
        camara(sc, *vistas()[1][1:3]); return
    motor(sc, 'cycles' if 'cycles' in arg else 'eevee'); os.makedirs(OUT, exist_ok=True)
    solo = opt['solo'].split(',') if 'solo' in opt else None
    vv = vistas()
    if mesa and 'juego' in arg: import colonos_piezas as PZ; PZ.para_juego()   # P3: piezas del juego (pocos triángulos y AO)
    if mesa: return vista_mesa(sc, vv[0], opt.get('tam', 'S,M,L').split(','))
    ov = [o for o in bpy.data.objects if o.name.startswith('esp_pasto_oveja')] if not mesa else []
    if ov:   # detalle: de muy cerca al rebaño más cercano a la junta del frente (calidad de pinos, ovejas, matas y rocas)
        o = min(ov, key=lambda o: (o.location.x - .5) ** 2 + (o.location.y + 1.25) ** 2); L = o.location
        vv.append(('detalle', (L.x - .28, L.y - .36, L.z + .2), (L.x + .04, L.y + .05, L.z + .02), (960, 540)))
    mi = None if mesa else bpy.data.objects.get('esp_mina')
    if mi:   # mina: de cerca, desde el lado de la cámara del juego
        from mathutils import Vector as V
        bb = [mi.matrix_world @ V(c) for c in mi.bound_box]; C = sum(bb, V()) / 8
        vv.append(('mina', (C.x + .12, C.y - .34, C.z + .2), (C.x, C.y, C.z - .01), (960, 540)))
    ce = [] if mesa else [o for o in bpy.data.objects if o.name.startswith('esp_cerca') and len(o.data.vertices)]
    if ce:   # muro: de cerca a la cerca de piedra más cercana al frente
        from mathutils import Vector as V
        mid = [(o, o.matrix_world @ o.data.vertices[len(o.data.vertices) // 2].co) for o in ce]
        o, Cm = min(mid, key=lambda t: (t[1].x - .5) ** 2 + (t[1].y + 1.25) ** 2)
        vv.append(('muro', (Cm.x + .05, Cm.y - .26, Cm.z + .13), (Cm.x, Cm.y, Cm.z + .02), (960, 540)))
    for nm, pos, mira, res in vv:
        if solo and nm not in solo: continue
        co = camara(sc, pos, mira); sc.render.resolution_x, sc.render.resolution_y = res; sc.render.resolution_percentage = 100
        sc.render.filepath = os.path.join(OUT, 'gen_%s_%s%s.png' % (nm, tipo, var)); bpy.ops.render.render(write_still=True); print('vista', nm)
        bpy.data.objects.remove(co, do_unlink=True)

if __name__ == '__main__': main()   # colonos_g5.py lo importa como biblioteca
