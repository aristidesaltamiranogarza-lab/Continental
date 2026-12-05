# blender/merida_tablero.py — Mérida en Venta M1 (MERIDA_PRO.md): tablero horneado. Casillas en bajorrelieve (ranuras entre ellas),
# centro hundido con la placa del logotipo y los marcos de los mazos, y el marco de madera alrededor. Nombres, precios y colores
# NO se hornean: el juego los pinta encima (cambian con el mapa y los nombres). Una base por tamaño (32/40/48), no por mapa.
# Unidades del juego: tablero 12×12, cara arriba en y=.101 (Blender z). Blender X = x del juego, Blender Y = -z del juego.
# Salidas en modelos/merida/:
#   marco.glb + marco.webp        (marco de madera, igual para todos los tamaños; color con AO horneado)
#   tablero_<n>_ao.webp           (oclusión de la cara; el juego la multiplica sobre su dibujo)
#   tablero_<n>_nor.webp          (relieve de la cara en normal de tangente; solo en Alto/Ultra)
#   blender -b --factory-startup --python blender/merida_tablero.py -- hornear [n=32,40,48] [res=2048] [m=32]
#   blender -b --factory-startup --python blender/merida_tablero.py -- prueba [n=40]      (res 256, 4 muestras, a la carpeta de vista)
#   blender -b --factory-startup --python blender/merida_tablero.py -- vista [n=40]       (render de revisión → blender/merida_vista/tablero_<n>.png)
import bpy, bmesh, os, sys, math, time
import numpy as np
from mathutils import Vector

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SAL = os.path.join(RAIZ, 'modelos', 'merida'); VISTA = os.path.join(RAIZ, 'blender', 'merida_vista')
ZT = .101                 # cara del tablero (la del plano del juego)
RAN, PRO = .022, .015     # ancho y hondo de las ranuras entre casillas
ZC = ZT - .012           # centro hundido
P3 = 330 / (2048 / 12)    # mazos en (±P3, ±P3) girados 45° (c_merida_mazo.js)
LOGO = (3.14, .59, 38)    # medio ancho, medio alto y giro de la placa del logotipo (boardTex fija el mismo tamaño)
# perfil del marco: (s hacia fuera desde la orilla 6.0, z)
PERFIL = [(0, ZT - .002), (0, .15), (.02, .18), (.07, .2), (.16, .208), (.27, .2), (.34, .182), (.37, .16), (.395, .155), (.42, .17),
          (.47, .17), (.51, .148), (.55, .1), (.58, .03), (.6, -.03), (.6, -.1), (.52, -.1)]
WOOD, WOOD2 = '#8f5e37', '#5e3a20'

def args():
    a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    return a, dict(x.split('=', 1) for x in a if '=' in x)
def hx(h): h = h.lstrip('#'); return tuple((int(h[i:i + 2], 16) / 255) ** 2.2 for i in (0, 2, 4))
def link(o): bpy.context.scene.collection.objects.link(o); return o
def obj_bm(bm, n):
    me = bpy.data.meshes.new(n); bm.to_mesh(me); bm.free(); return link(bpy.data.objects.new(n, me))
def caja_bm(bm, cx, cy, sx, sy, z0, z1, rot=0, bev=0, seg=2):
    r = bmesh.ops.create_cube(bm, size=1); vs = r['verts']
    bmesh.ops.scale(bm, vec=(sx, sy, z1 - z0), verts=vs)
    if rot: bmesh.ops.rotate(bm, verts=vs, cent=(0, 0, 0), matrix=__import__('mathutils').Matrix.Rotation(math.radians(rot), 3, 'Z'))
    bmesh.ops.translate(bm, vec=(cx, cy, (z0 + z1) / 2), verts=vs)
    if bev: bmesh.ops.bevel(bm, geom=list({e for v in vs for e in v.link_edges}), offset=bev, segments=seg, affect='EDGES')

# ---------- casillas (la misma cuenta que c_merida_geo.js) ----------
def casillas(n):
    L = n // 4; w = 9 / (L - 1); C = []
    for s in range(4):
        for j in range(L):
            if j == 0: cx, cz, a, b = (5.25, 5.25, 1.5, 1.5) if s == 0 else (-5.25, 5.25, 1.5, 1.5) if s == 1 else (-5.25, -5.25, 1.5, 1.5) if s == 2 else (5.25, -5.25, 1.5, 1.5)
            else:
                t = 4.5 - (j - .5) * w
                cx, cz, a, b = ((t, 5.25, w, 1.5) if s == 0 else (-5.25, t, 1.5, w) if s == 1 else (-t, -5.25, w, 1.5) if s == 2 else (5.25, -t, 1.5, w))
            C.append((cx, -cz, a, b))          # a: ancho en X, b: en Y de Blender
    return C

def colonias(n):
    """casillas de colonia (donde van casas) del mapa de ese tamaño, leídas de merida_data.js (hoy hay un mapa por tamaño)"""
    import re
    t = open(os.path.join(RAIZ, 'merida_data.js'), encoding='utf8').read()
    for m in re.finditer(r"t:'([^']+)'", t):
        tk = m.group(1).split()
        if len(tk) == n and all(re.fullmatch(r'go|jail|free|gtj|c|s|r|u|p\d+|tax\d+', x) for x in tk): return {i for i, x in enumerate(tk) if x.startswith('p')}
    return set()

def casilla_con_hendidura(bm, n, i, cx, cy, a, b):
    """la franja de color (lado de adentro, .3 de hondo) queda hundida: ahí se paran las casas (c_merida3d.js las pone a .6 del centro)"""
    L = n // 4; sd = (i // L) % 4; aw = a if sd in (0, 2) else b       # largo a lo largo del lado
    ex, ey = (0, -math.copysign(1, cy)) if sd in (0, 2) else (-math.copysign(1, cx), 0)   # hacia el centro
    tx, ty = abs(ey), abs(ex)                                           # a lo largo del lado
    def caja_l(u0, u1, v0, v1, z0, z1, bev):                            # u: a lo largo (centro 0), v: desde la orilla de adentro hacia fuera
        cu, cv = (u0 + u1) / 2, (v0 + v1) / 2; px, py = cx + tx * cu + (-ex) * (cv - .75), cy + ty * cu + (-ey) * (cv - .75)
        sx, sy = (u1 - u0, v1 - v0) if sd in (0, 2) else (v1 - v0, u1 - u0)
        caja_bm(bm, px, py, sx, sy, z0, z1, bev=bev, seg=2)
    h = (aw - RAN) / 2; v0, v1 = RAN / 2, 1.5 - RAN / 2; m0, m1, mu = .05, .33, .07   # hendidura de v=.05 a .33, deja .07 a los lados
    caja_l(-h, h, v0, v1, ZT - .09, ZT - .016, .01)                      # fondo de la hendidura
    caja_l(-h, h, m1, v1, ZT - .09, ZT, .01)                             # lo de fuera (nombre y precio)
    caja_l(-h, h, v0, m0, ZT - .09, ZT, .006)                            # borde de adentro
    caja_l(-h, -h + mu, m0 - .01, m1 + .01, ZT - .09, ZT, .006); caja_l(h - mu, h, m0 - .01, m1 + .01, ZT - .09, ZT, .006)   # bordes de los lados

def cara_alta(n):
    """la cara con relieve (lo que se hornea): fondo de ranura, casillas, centro, placa del logo y marcos de los mazos"""
    bm = bmesh.new()
    caja_bm(bm, 0, 0, 12, 12, -.05, ZT - PRO)                                   # fondo de las ranuras
    col = colonias(n)
    for i, (cx, cy, a, b) in enumerate(casillas(n)):
        if i in col: casilla_con_hendidura(bm, n, i, cx, cy, a, b)
        else: caja_bm(bm, cx, cy, a - RAN, b - RAN, ZT - .09, ZT, bev=.01, seg=2)   # ranura del ancho de la línea negra de boardTex (5 px): la sombra queda debajo
    caja_bm(bm, 0, 0, 9 - RAN, 9 - RAN, ZT - .09, ZC, bev=.01, seg=2)                     # centro hundido
    for q, wl in ((4.2, .03), (4.08, .012)):                               # filete doble alrededor del centro
        for (x, y, sx, sy) in ((0, q, 2 * q + wl, wl), (0, -q, 2 * q + wl, wl), (q, 0, wl, 2 * q), (-q, 0, wl, 2 * q)): caja_bm(bm, x, y, sx, sy, ZC - .02, ZC + .007, bev=.005, seg=2)
    hw, hh, g = LOGO; caja_bm(bm, 0, 0, 2 * hw, 2 * hh, ZT - .09, ZC + .02, rot=g, bev=.03, seg=3)   # placa del logotipo
    for s in (-1, 1):                                                           # marcos de los mazos (y su ventana)
        x, y = s * P3, -s * P3; W, H, t = 1.55 + .16, 1.0 + .16, .05     # carta 1.55×1 (CW×CD de c_merida_mazo.js)
        for (ox, oy, sx, sy) in ((0, H / 2 - t / 2, W, t), (0, -H / 2 + t / 2, W, t), (W / 2 - t / 2, 0, t, H), (-W / 2 + t / 2, 0, t, H)):
            c, sn = math.cos(math.radians(45)), math.sin(math.radians(45))
            rx, ry = ox * c - oy * sn, ox * sn + oy * c
            caja_bm(bm, x + rx, y + ry, sx, sy, ZC - .03, ZC + .015, rot=45, bev=.018, seg=2)
    o = obj_bm(bm, 'cara_alta')   # plano: el sombreado suave tuerce las normales que se hornean
    return o

def cara_baja(res):
    me = bpy.data.meshes.new('cara'); bm = bmesh.new()
    vs = [bm.verts.new((x, y, ZT)) for x, y in ((-6, -6), (6, -6), (6, 6), (-6, 6))]; f = bm.faces.new(vs)
    uv = bm.loops.layers.uv.new('UVMap')
    for l in f.loops: l[uv].uv = ((l.vert.co.x + 6) / 12, (l.vert.co.y + 6) / 12)
    bm.to_mesh(me); bm.free(); o = link(bpy.data.objects.new('cara', me))
    for k in ('visible_diffuse', 'visible_glossy', 'visible_shadow', 'visible_transmission', 'visible_volume_scatter'): setattr(o, k, False)
    return o

# ---------- marco de madera: el perfil corrido alrededor, cada lado con su tira de UV (4 filas) ----------
def marco():
    bm = bmesh.new(); uv = bm.loops.layers.uv.new('UVMap'); A = 6.0
    plen = [0]
    for i in range(1, len(PERFIL)): plen.append(plen[-1] + math.dist(PERFIL[i - 1], PERFIL[i]))
    T = plen[-1]
    for lado in range(4):
        ang = lado * math.pi / 2; c, s_ = math.cos(ang), math.sin(ang)
        R = lambda x, y: (x * c - y * s_, x * s_ + y * c)
        filas = []
        for (s, z) in PERFIL:
            a = A + s   # lado de abajo (Y = -a), de x=-a a x=a (inglete a 45°)
            filas.append([bm.verts.new((*R(-a, -a), z)), bm.verts.new((*R(a, -a), z))])
        for i in range(len(PERFIL) - 1):
            v0, v1 = filas[i], filas[i + 1]
            f = bm.faces.new((v0[0], v0[1], v1[1], v1[0]))
            for l, (u, k) in zip(f.loops, ((0, i), (1, i), (1, i + 1), (0, i + 1))):
                a = A + PERFIL[k][0]; x = -a if u == 0 else a
                l[uv].uv = ((x + 6.5) / 13, (lado + .04 + .92 * plen[k] / T) / 4)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6); bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    o = obj_bm(bm, 'marco')
    for p in o.data.polygons: p.use_smooth = True
    o.data.set_sharp_from_angle(angle=math.radians(40)) if hasattr(o.data, 'set_sharp_from_angle') else None
    return o

# ---------- materiales ----------
def nodos(m):
    m.use_nodes = True; nt = m.node_tree; return nt, next(x for x in nt.nodes if x.type == 'BSDF_PRINCIPLED')
def mat_madera():
    m = bpy.data.materials.new('madera'); nt, b = nodos(m); N = nt.nodes.new; L = nt.links.new
    tc = N('ShaderNodeTexCoord'); mp = N('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (.35, 6, 6)
    L(tc.outputs['Object'], mp.inputs['Vector'])
    wv = N('ShaderNodeTexWave'); wv.inputs['Scale'].default_value = 3; wv.inputs['Distortion'].default_value = 6; wv.inputs['Detail'].default_value = 3
    L(mp.outputs[0], wv.inputs['Vector'])
    nz = N('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 40; L(mp.outputs[0], nz.inputs['Vector'])
    mx = N('ShaderNodeMix'); mx.data_type = 'FLOAT'; mx.inputs[0].default_value = .35
    L(wv.outputs['Fac'], mx.inputs[2]); L(nz.outputs['Fac'], mx.inputs[3])
    cr = N('ShaderNodeValToRGB'); cr.color_ramp.elements[0].color = (*hx(WOOD2), 1); cr.color_ramp.elements[1].color = (*hx(WOOD), 1)
    L(mx.outputs[0], cr.inputs[0]); L(cr.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = .55
    return m
def mat_lino():
    """cartón con acabado de lino (tramado fino en relieve), como los tableros de verdad"""
    m = mat_liso('lino', '#ffffff'); nt = m.node_tree; b = next(x for x in nt.nodes if x.type == 'BSDF_PRINCIPLED'); N = nt.nodes.new; L = nt.links.new
    tc = N('ShaderNodeTexCoord'); suma = None
    for eje in ('X', 'Y'):
        w = N('ShaderNodeTexWave'); w.bands_direction = eje; w.inputs['Scale'].default_value = 16; w.inputs['Distortion'].default_value = 1.5
        w.inputs['Detail'].default_value = 1; L(tc.outputs['Object'], w.inputs['Vector'])
        if suma is None: suma = w
        else:
            mx = N('ShaderNodeMath'); mx.operation = 'ADD'; L(suma.outputs['Fac'], mx.inputs[0]); L(w.outputs['Fac'], mx.inputs[1]); suma = mx
    nz = N('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 90; L(tc.outputs['Object'], nz.inputs['Vector'])
    mx2 = N('ShaderNodeMath'); mx2.operation = 'ADD'; L(suma.outputs[0], mx2.inputs[0]); L(nz.outputs['Fac'], mx2.inputs[1])
    bp = N('ShaderNodeBump'); bp.inputs['Strength'].default_value = .35; bp.inputs['Distance'].default_value = .0015
    L(mx2.outputs[0], bp.inputs['Height']); L(bp.outputs['Normal'], b.inputs['Normal']); return m
def mat_liso(n, col):
    m = bpy.data.materials.new(n); nt, b = nodos(m); b.inputs['Base Color'].default_value = (*hx(col), 1); b.inputs['Roughness'].default_value = .8; return m
def imagen(nt, n, w, h, dato=False):
    im = bpy.data.images.new(n, w, h, alpha=False, float_buffer=True)
    if dato: im.colorspace_settings.name = 'Non-Color'
    nd = nt.nodes.new('ShaderNodeTexImage'); nd.image = im; nt.nodes.active = nd; return im

def guarda(arr, w, h, ruta, srgb, q=90):
    """arr: (h,w,4) lineal → webp; srgb aplica la curva"""
    a = np.clip(arr[..., :3], 0, 1)
    if srgb: a = np.where(a <= .0031308, a * 12.92, 1.055 * np.power(a, 1 / 2.4) - .055)
    im = bpy.data.images.new('out', w, h, alpha=False); im.colorspace_settings.name = 'Non-Color'
    px = np.ones((h, w, 4), np.float32); px[..., :3] = a; im.pixels.foreach_set(px.ravel())
    sc = bpy.context.scene; st = sc.render.image_settings
    try: st.file_format = 'WEBP'; st.quality = q
    except TypeError: st.file_format = 'PNG'; ruta = ruta.rsplit('.', 1)[0] + '.png'
    st.color_mode = 'RGB'
    try: st.color_management = 'OVERRIDE'; st.view_settings.view_transform = 'Standard'
    except Exception: pass
    im.save_render(ruta, scene=sc); bpy.data.images.remove(im); print('guardado', ruta)

def px(im): a = np.empty(im.size[0] * im.size[1] * 4, np.float32); im.pixels.foreach_get(a); return a.reshape(im.size[1], im.size[0], 4)

# ---------- escena y horneado ----------
def limpia():
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
def gpu(sc):
    try:
        pr = bpy.context.preferences.addons['cycles'].preferences
        for t in ('OPTIX', 'CUDA', 'HIP', 'ONEAPI', 'METAL'):
            try: pr.compute_device_type = t; pr.get_devices(); break
            except Exception: pass
        hay = False
        for d in pr.devices: d.use = d.type != 'CPU'; hay = hay or d.use
        sc.cycles.device = 'GPU' if hay else 'CPU'; print('dispositivo', sc.cycles.device)
    except Exception as e: print('gpu', e)
def ciclos(m):
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; gpu(sc); sc.cycles.samples = m
    try: sc.cycles.use_denoising = True
    except Exception: pass
    sc.world = sc.world or bpy.data.worlds.new('w'); sc.world.use_nodes = True
    return sc
def sel(activo, otros=()):
    bpy.ops.object.select_all(action='DESELECT')
    for o in otros: o.select_set(True)
    activo.select_set(True); bpy.context.view_layer.objects.active = activo

def hornea_cara(n, res, m, carpeta):
    limpia(); sc = ciclos(m); t0 = time.time()
    alta = cara_alta(n); alta.data.materials.append(mat_lino())
    mo = marco(); mo.data.materials.append(mat_madera())
    baja = cara_baja(res); mb = mat_liso('baja', '#ffffff'); baja.data.materials.append(mb); nt = mb.node_tree
    bk = sc.render.bake; bk.use_selected_to_active = True; bk.cage_extrusion = .04; bk.max_ray_distance = .08; bk.margin = 4
    sc.world.light_settings.distance = .6 if hasattr(sc.world, 'light_settings') else None
    # normal
    im = imagen(nt, 'nor', res, res, dato=True); sel(baja, [alta]); bk.normal_space = 'TANGENT'
    bpy.ops.object.bake(type='NORMAL'); nor = px(im)
    # oclusión (más chica: es suave)
    ra = max(256, res // 2); im2 = imagen(nt, 'ao', ra, ra, dato=True); sel(baja, [alta]); bpy.ops.object.bake(type='AO'); ao = px(im2)
    ao[..., :3] = .5 + .5 * ao[..., :3]                         # suave: sin halos grises junto a las líneas
    guarda(nor, res, res, os.path.join(carpeta, f'tablero_{n}_nor.webp'), False, q=85)
    guarda(ao, ra, ra, os.path.join(carpeta, f'tablero_{n}_ao.webp'), False)
    print(f'cara {n}: {time.time() - t0:.1f} s')

def nogal_marco(W, H):
    """textura del marco en su UV (4 filas, una por lado): el nogal de la mesa de Colonos (colonos_pano.py) con la veta a lo largo
    de cada lado, un tablón por lado (azar propio) y sin juntas; las esquinas quedan a inglete. sRGB 0..1, fila 0 abajo"""
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import colonos_pano as CP
    plen = sum(math.dist(PERFIL[i - 1], PERFIL[i]) for i in range(1, len(PERFIL)))
    u = (np.arange(W, dtype=np.float32) + .5) / W; v = (np.arange(H, dtype=np.float32) + .5) / H
    U, Vv = np.meshgrid(u, v); lado = np.clip(np.floor(Vv * 4), 0, 3)
    Y = U * 13 + lado * 37.0                                  # a lo largo del lado (unidades), otro tramo de veta por lado
    X = ((Vv * 4 - lado - .04) / .92) * plen + lado * 3.1     # a través del perfil
    sem = 11; rnd = (np.sin(lado * 12.9898 + sem) * 43758.5453) % 1
    largo = CP.fbm(X * 2.6 + rnd * 40, Y * .16 + rnd * 9, sem)
    anillo = .5 + .5 * np.sin(2 * math.pi * (X * 5.5 + 2.6 * CP.fbm(X * .9 + rnd * 7, Y * .22, sem + 9)))
    fino = CP.fbm(X * 22, Y * 1.6, sem + 21, 2)
    q = np.clip(.62 * largo + .22 * anillo + .16 * fino, 0, 1) ** 1.25; N = CP.NOG
    c = N[0] + (N[1] - N[0]) * np.clip(q * 1.7, 0, 1)[..., None]
    c = c + (N[2] - c) * (np.clip((q - .62) * 2.6, 0, 1) * .55)[..., None]
    c = c * (.92 + .16 * rnd)[..., None]
    cum = [0]
    for i in range(1, len(PERFIL)): cum.append(cum[-1] + math.dist(PERFIL[i - 1], PERFIL[i]))
    f0 = (cum[3] + cum[5]) / 2; dx = np.abs(X - lado * 3.1 - f0)
    MAPLE, EBANO = CP.MAPLE, CP.EBANO
    vet = (.92 + .1 * CP.fbm(X * 30, Y * 2, 5, 2))[..., None]
    c = np.where((dx < .022)[..., None], MAPLE * vet, c)
    c = np.where(((dx >= .022) & (dx < .034))[..., None], EBANO * vet, c)
    return c

def hornea_marco(res, m, carpeta, exporta=True):
    limpia(); sc = ciclos(m); t0 = time.time()
    alta = cara_alta(40); alta.data.materials.append(mat_liso('carton', '#d8d2c0'))
    mo = marco(); mo.data.materials.append(mat_madera()); nt = mo.data.materials[0].node_tree
    bk = sc.render.bake; bk.use_selected_to_active = False; bk.margin = 8
    W, H = res, res // 2
    sel(mo); im2 = imagen(nt, 'ao2', W, H, dato=True); bpy.ops.object.bake(type='AO'); ao = px(im2)
    col = np.ones((H, W, 4), np.float32); col[..., :3] = nogal_marco(W, H) * (.5 + .5 * ao[..., :3])
    guarda(col, W, H, os.path.join(carpeta, 'marco.webp'), False, q=92)
    print(f'marco: {time.time() - t0:.1f} s')
    if exporta:
        bpy.data.objects.remove(alta)
        for x in list(mo.data.materials): pass
        mo.data.materials.clear(); mo.data.materials.append(mat_liso('marco', '#ffffff'))
        sel(mo); p = os.path.join(carpeta, 'marco.glb')
        bpy.ops.export_scene.gltf(filepath=p, export_format='GLB', use_selection=True, export_apply=True, export_normals=True, export_materials='EXPORT', export_yup=True)
        print('exportado', p, os.path.getsize(p))

def vista(n):
    """render rápido de revisión con EEVEE"""
    limpia(); os.makedirs(VISTA, exist_ok=True)
    alta = cara_alta(n); alta.data.materials.append(mat_liso('carton', '#cde6d0'))
    mo = marco(); mo.data.materials.append(mat_madera())
    sc = bpy.context.scene
    for e in ('BLENDER_EEVEE_NEXT', 'BLENDER_EEVEE'):
        try: sc.render.engine = e; break
        except TypeError: pass
    sc.render.resolution_x, sc.render.resolution_y = 1400, 1000
    sc.world = bpy.data.worlds.new('w'); sc.world.use_nodes = True
    bg = next(x for x in sc.world.node_tree.nodes if x.type == 'BACKGROUND'); bg.inputs[1].default_value = .6
    sun = link(bpy.data.objects.new('sol', bpy.data.lights.new('sol', 'SUN'))); sun.data.energy = 3.5; sun.rotation_euler = (.75, .15, .9)
    cam = link(bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))); sc.camera = cam; cam.data.lens = 40
    cam.location = (0, -15, 13); cam.rotation_euler = (Vector((0, -1, 0)) - cam.location).to_track_quat('-Z', 'Y').to_euler()
    sc.render.filepath = os.path.join(VISTA, f'tablero_{n}.png'); bpy.ops.render.render(write_still=True); print('vista', sc.render.filepath)

def plano():
    """M6: el marco visto desde arriba (cámara ortográfica, fondo transparente) → plano_marco.webp para el tablero 2D.
    Cubre de -E a E (E = 6 + ancho del perfil); el 2D lo pone detrás del tablero con el mismo margen."""
    limpia(); E = 6 + max(p[0] for p in PERFIL)
    mo = marco(); m = bpy.data.materials.new('marco_tx'); nt, bs = nodos(m); bs.inputs['Roughness'].default_value = .55   # la misma textura horneada que usa el 3D
    tx = nt.nodes.new('ShaderNodeTexImage'); tx.image = bpy.data.images.load(os.path.join(SAL, 'marco.webp')); nt.links.new(tx.outputs[0], bs.inputs['Base Color'])
    mo.data.materials.append(m)
    sc = bpy.context.scene
    for e in ('BLENDER_EEVEE_NEXT', 'BLENDER_EEVEE'):
        try: sc.render.engine = e; break
        except TypeError: pass
    sc.render.resolution_x = sc.render.resolution_y = 1600; sc.render.film_transparent = True
    sc.render.image_settings.file_format = 'WEBP'; sc.render.image_settings.color_mode = 'RGBA'; sc.render.image_settings.quality = 88
    sc.world = bpy.data.worlds.new('w'); sc.world.use_nodes = True
    bg = next(x for x in sc.world.node_tree.nodes if x.type == 'BACKGROUND'); bg.inputs[1].default_value = .7
    sun = link(bpy.data.objects.new('sol', bpy.data.lights.new('sol', 'SUN'))); sun.data.energy = 3.2; sun.rotation_euler = (.55, -.35, .6)
    cam = link(bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))); sc.camera = cam
    cam.data.type = 'ORTHO'; cam.data.ortho_scale = 2 * E; cam.location = (0, 0, 10); cam.rotation_euler = (0, 0, 0)
    sc.render.filepath = os.path.join(SAL, 'plano_marco.webp'); bpy.ops.render.render(write_still=True)
    print('plano', sc.render.filepath, 'E =', E)

a, kv = args()
if a and a[0] in ('hornear', 'prueba'):
    pr = a[0] == 'prueba'; ns = [int(x) for x in kv.get('n', '40' if pr else '32,40,48').split(',')]
    res = 256 if pr else int(kv.get('res', 2048)); m = 4 if pr else int(kv.get('m', 32))
    carpeta = VISTA if pr else SAL; os.makedirs(carpeta, exist_ok=True); T0 = time.time()
    for n in ns: hornea_cara(n, res, m, carpeta)
    if kv.get('marco', '1') == '1': hornea_marco(256 if pr else 2048, m, carpeta)
    print(f'total {time.time() - T0:.1f} s')
elif a and a[0] == 'vista': vista(int(kv.get('n', 40)))
elif a and a[0] == 'plano': plano()
