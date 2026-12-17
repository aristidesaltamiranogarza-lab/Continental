# blender/colonos_tablero.py — Colonos 3D, paso 2 (COLONOS_3D.md "Lo que falta"): la mesa completa alrededor de la isla, un solo horneado.
# Marco de madera tallada que sigue la forma de la isla (contorno de la costa corrido D), agua con profundidad (clara en la orilla, espuma,
# oscura al centro), puertos (muelle, barco y tablilla LISA: la tasa y el ícono los pone el juego en el empty tasa_<orilla>, cambian por partida),
# paño y canto de la mesa con el mismo tallado. Las fichas de número no van aquí: son piezas del juego.
# Formas (blender/colonos_tablero/forma.json, de `node blender/colonos_tablero/forma.js`): base (19 losetas), grande (30) e islas, islas6, niebla, niebla6 (Navegantes).
# Unidades de la isla (terreno = radio 1); Blender x = x, y = -(y de COLD - c); el juego lo escala con HS como CO3K.isla. z 0 = paño.
#   blender -b --factory-startup --python blender/colonos_tablero.py -- hornear [forma=base,grande] [res=2048] [m=64]  -> modelos/colonos/tablero_<forma>.glb
#   blender -b --factory-startup --python blender/colonos_tablero.py -- prueba [forma=base]   (res 256, 4 muestras)  + vista: colonos_vista/tablero_<forma>.png
import bpy, os, sys, math, json
import numpy as np
from mathutils import noise, Vector as V, Matrix
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import colonos_kit as KIT
import colonos_pano as CP   # la cubierta de nogal con taracea (antes: paño liso PANO)
from colonos_kit import Malla, mat, lin

DIR = KIT.DIR; SAL = os.path.join(DIR, 'modelos', 'colonos'); OUT = KIT.OUT
FORMA = json.load(open(os.path.join(DIR, 'blender', 'colonos_tablero', 'forma.json')))
D_AGUA = .85            # del acantilado al marco
Z_AGUA = .12            # como CO3K
ORL = .55 / .62         # orilla de la mesa (CO3K.mesa ORL) en unidades de la isla
TILE = 1.0              # largo de un tramo del tallado
# perfil del marco: (s hacia fuera desde la orilla del agua, z). Zonas del tallado por índice de punto: soga arriba, dentellón en el escalón
PERFIL = [(0, .05), (0, .26), (.02, .31), (.06, .34), (.12, .355), (.18, .35), (.22, .335), (.235, .315), (.25, .335), (.30, .33), (.33, .31),
          (.34, .27), (.37, .25), (.40, .24), (.42, .21), (.42, .04), (.45, 0)]
SOGA, DENT = (2, 6), (11, 14)
MADERA, MADERA2, PANO = '#8f5e37', '#704628', '#9a7f56'

def args():
    a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    return a, dict(x.split('=', 1) for x in a if '=' in x)

def gpu(sc):
    try:
        pr = bpy.context.preferences.addons['cycles'].preferences
        for t in ('OPTIX', 'CUDA', 'HIP', 'ONEAPI', 'METAL'):
            try: pr.compute_device_type = t; pr.get_devices(); break
            except Exception: pass
        hay = False
        for d in pr.devices: d.use = d.type != 'CPU'; hay = hay or d.use
        sc.cycles.device = 'GPU' if hay else 'CPU'; print('dispositivo', sc.cycles.device, pr.compute_device_type)
    except Exception as e: print('gpu', e)

# ---------- forma: costa, distancia con signo, contorno del marco ----------
def bl(p, c): return (p[0] - c[0], -(p[1] - c[1]))
def costa(F): return np.array([bl(p, F['c']) for p in F['costa']], np.float64)
def dist(P, C):   # P (n,2): distancia con signo al polígono C (fuera > 0)
    A, B = C, np.roll(C, -1, 0); AB = B - A; L2 = (AB ** 2).sum(1)
    AP = P[:, None, :] - A[None]; t = np.clip((AP * AB[None]).sum(2) / L2[None], 0, 1)
    d = np.sqrt(((AP - t[..., None] * AB[None]) ** 2).sum(2)).min(1)
    x, y = P[:, 0:1], P[:, 1:2]; ya, yb = A[None, :, 1], B[None, :, 1]
    cruza = ((ya > y) != (yb > y)) & (x < (B[None, :, 0] - A[None, :, 0]) * (y - ya) / (yb - ya + 1e-12) + A[None, :, 0])
    dentro = cruza.sum(1) % 2 == 1
    return np.where(dentro, -d, d)

def distm(P, C):   # varias islas (Navegantes): lista de polígonos, la más cercana
    return np.min([dist(P, c) for c in C], axis=0) if isinstance(C, list) else dist(P, C)

def contorno(C, D, n=720, suave=7):   # radio por ángulo donde la distancia a la costa = D, suavizado
    th = np.linspace(0, 2 * math.pi, n, endpoint=False); u = np.stack([np.cos(th), np.sin(th)], 1)
    lo, hi = np.zeros(n), np.full(n, 30.0)
    for _ in range(40):
        mid = (lo + hi) / 2; d = dist(u * mid[:, None], C); lo = np.where(d < D, mid, lo); hi = np.where(d < D, hi, mid)
    r = (lo + hi) / 2; k = np.ones(suave) / suave; r = np.convolve(np.concatenate([r[-suave:], r, r[:suave]]), k, 'same')[suave:-suave]
    return u * r[:, None]

def rrect(hx, hy, rc, n=24):   # rectángulo redondo (sentido antihorario)
    P = []
    for cx, cy, a0 in ((hx - rc, hy - rc, 0), (-hx + rc, hy - rc, 90), (-hx + rc, -hy + rc, 180), (hx - rc, -hy + rc, 270)):
        for j in range(n + 1): a = math.radians(a0 + 90 * j / n); P.append((cx + rc * math.cos(a), cy + rc * math.sin(a)))
    return np.array(P)

def bandeja(R, rc=1.6, n=720):   # rectángulo redondo del mismo largo y ancho que R, con puntos parejos (el agua interpola por ángulo)
    P = rrect(np.abs(R[:, 0]).max(), np.abs(R[:, 1]).max(), rc); P = np.vstack([P, P[:1]])
    s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]); t = np.linspace(0, s[-1], n, endpoint=False)
    return np.stack([np.interp(t, s, P[:, 0]), np.interp(t, s, P[:, 1])], 1)

# ---------- barrido del perfil (marco y canto) con UV: u = largo / TILE (entero de tramos), v = largo del perfil ----------
def barrido(nom, P, perfil, m, col, zbase=0):
    P = np.asarray(P); n = len(P); T = np.roll(P, -1, 0) - np.roll(P, 1, 0); T /= np.linalg.norm(T, axis=1)[:, None]
    area = (P[:, 0] * np.roll(P[:, 1], -1) - np.roll(P[:, 0], -1) * P[:, 1]).sum(); sg = 1 if area > 0 else -1
    N = np.stack([T[:, 1], -T[:, 0]], 1) * sg                       # hacia fuera
    seg = np.linalg.norm(np.roll(P, -1, 0) - P, axis=1); tot = seg.sum(); k = max(1, round(tot / TILE)); U = np.concatenate([[0], np.cumsum(seg)]) / tot * k
    pl = [0]
    for a, b in zip(perfil, perfil[1:]): pl.append(pl[-1] + math.hypot(b[0] - a[0], b[1] - a[1]))
    Vv = [x / pl[-1] for x in pl]; me = bpy.data.meshes.new(nom); vs, fs, uv = [], [], []; np_ = len(perfil)
    for i in range(n + 1):
        j = i % n
        for s, z in perfil: vs.append((P[j, 0] + N[j, 0] * s, P[j, 1] + N[j, 1] * s, z + zbase))
    for i in range(n):
        for q in range(np_ - 1):
            a = i * np_ + q; b = (i + 1) * np_ + q; fs.append((a, a + 1, b + 1, b)); uv.append(((U[i], Vv[q]), (U[i], Vv[q + 1]), (U[i + 1], Vv[q + 1]), (U[i + 1], Vv[q])))
    me.from_pydata(vs, [], fs); L = me.uv_layers.new(name='UVMap')
    for f, quad in zip(me.polygons, uv):
        for li, c in zip(f.loop_indices, quad): L.data[li].uv = c
    me.materials.append(m); o = bpy.data.objects.new(nom, me); col.objects.link(o)
    for p in me.polygons: p.use_smooth = True
    print(nom, 'tramos', k, 'largo %.1f' % tot); return o, Vv

# ---------- madera tallada (procedural; se hornea a un tramo) ----------
def madera(Vv):
    m = bpy.data.materials.new('tb_madera'); m.use_nodes = True; nt = m.node_tree; N = nt.nodes; Lk = nt.links.new
    b = next(x for x in N if x.type == 'BSDF_PRINCIPLED'); b.inputs['Roughness'].default_value = .55
    tc = N.new('ShaderNodeTexCoord'); sp = N.new('ShaderNodeSeparateXYZ'); Lk(tc.outputs['UV'], sp.inputs[0]); u, v = sp.outputs[0], sp.outputs[1]
    def op(a, o, b=None, c=None):
        n = N.new('ShaderNodeMath'); n.operation = o
        for i, x in enumerate((a, b, c)):
            if x is None: continue
            if isinstance(x, (int, float)): n.inputs[i].default_value = x
            else: Lk(x, n.inputs[i])
        return n.outputs[0]
    def banda(v0, v1):   # 1 dentro de [v0, v1] del perfil, con borde suave
        return op(op(v, 'GREATER_THAN', v0), 'MULTIPLY', op(v, 'LESS_THAN', v1))
    s0, s1 = Vv[SOGA[0]], Vv[SOGA[1]]; d0, d1 = Vv[DENT[0]], Vv[DENT[1]]
    vs = op(op(v, 'SUBTRACT', s0), 'DIVIDE', s1 - s0)                      # soga: crestas a 45°, 5 vueltas por tramo
    soga = op(op(op(op(op(u, 'MULTIPLY', 5), 'ADD', op(vs, 'MULTIPLY', 1.0)), 'MULTIPLY', 2 * math.pi), 'SINE'), 'MULTIPLY', .5)
    soga = op(op(op(soga, 'ADD', .5), 'POWER', .45), 'MULTIPLY', banda(s0, s1))
    dent = op(op(op(op(u, 'MULTIPLY', 16), 'FRACT'), 'LESS_THAN', .62), 'MULTIPLY', banda(d0, d1))   # dentellones
    h = op(soga, 'ADD', dent); hueco = op(op(banda(s0, s1), 'ADD', banda(d0, d1)), 'SUBTRACT', h)       # 1 en el fondo del tallado
    bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .8; bp.inputs['Distance'].default_value = .012; Lk(h, bp.inputs['Height']); Lk(bp.outputs['Normal'], b.inputs['Normal'])
    wv = N.new('ShaderNodeTexWave'); wv.wave_type = 'BANDS'; wv.bands_direction = 'Z'   # veta a lo largo; u entra en un círculo: el tramo repite sin costura
    wv.inputs['Scale'].default_value = 1; wv.inputs['Distortion'].default_value = 5; wv.inputs['Detail'].default_value = 3
    au = op(u, 'MULTIPLY', 2 * math.pi); cb = N.new('ShaderNodeCombineXYZ')
    Lk(op(op(au, 'COSINE'), 'MULTIPLY', .5), cb.inputs[0]); Lk(op(op(au, 'SINE'), 'MULTIPLY', .5), cb.inputs[1]); Lk(op(v, 'MULTIPLY', 7), cb.inputs[2]); Lk(cb.outputs[0], wv.inputs['Vector'])
    ramp = N.new('ShaderNodeValToRGB'); ramp.color_ramp.elements[0].color = lin(MADERA2); ramp.color_ramp.elements[1].color = lin(MADERA)
    ramp.color_ramp.elements[0].position = .15; Lk(wv.outputs['Fac'], ramp.inputs[0])
    osc = N.new('ShaderNodeMix'); osc.data_type = 'RGBA'; osc.blend_type = 'MULTIPLY'; Lk(op(hueco, 'MULTIPLY', .4), osc.inputs['Factor'])
    Lk(ramp.outputs[0], osc.inputs[6]); osc.inputs[7].default_value = lin('#3a2210'); Lk(osc.outputs[2], b.inputs['Base Color'])
    return m

# ---------- agua: color por distancia a la costa (orilla clara, espuma, hondo al centro) ----------
def agua_col(d, x, y):
    if d < .015: return lin('#f0f8f4') if d > -.04 else lin('#6fd3c4')
    n1 = noise.noise(V((x * 3.1, y * 3.1, .3))); n2 = noise.noise(V((x * 9, y * 9, 1.7)))
    t = min(1, max(0, (d - .02) / .62)) ** .85
    a, b, f = ((lin('#6fd3c4'), lin('#2f9fb3'), t / .4) if t < .4 else (lin('#2f9fb3'), lin('#195f86'), (t - .4) / .6))
    c = [a[k] + (b[k] - a[k]) * f for k in range(3)]
    esp = max(0, 1 - (d - .015) / (.06 + .03 * n1))                              # espuma pegada al acantilado
    l2 = .17 + .04 * n1; esp = max(esp, (1 - abs(d - l2) / .018) * (n2 > -.05) if abs(d - l2) < .018 else 0)   # segunda línea suelta
    esp = max(0, min(1, esp)) ** .7; rz = .035 * noise.noise(V((x * 14, y * 2.5, 4))) * (1 - t * .5)          # rizos
    return tuple(min(1, c[k] + rz + (lin('#eef7f3')[k] - c[k]) * esp) for k in range(3)) + (1,)

def agua(nom, R, C, col, nr, ns, colores):
    """polar: anillos del centro al marco (R: contorno por ángulo, +.04 bajo la madera)."""
    th0 = np.arctan2(R[:, 1], R[:, 0]); r0 = np.linalg.norm(R, axis=1); o_ = np.argsort(th0); th = np.linspace(-math.pi, math.pi, ns, endpoint=False)
    r = np.interp(th, th0[o_], r0[o_], period=2 * math.pi) + .04; Rr = np.stack([np.cos(th) * r, np.sin(th) * r], 1)
    vs = [(0, 0, Z_AGUA)]; fs = []
    for i in range(1, nr + 1):
        f = (i / nr) ** .6
        for j in range(ns): vs.append((Rr[j, 0] * f, Rr[j, 1] * f, Z_AGUA))
    for j in range(ns): fs.append((0, 1 + j, 1 + (j + 1) % ns))
    for i in range(1, nr):
        a0, a1 = 1 + (i - 1) * ns, 1 + i * ns
        for j in range(ns): fs.append((a0 + j, a1 + j, a1 + (j + 1) % ns, a0 + (j + 1) % ns))
    me = bpy.data.meshes.new(nom); me.from_pydata(vs, [], fs); o = bpy.data.objects.new(nom, me); col.objects.link(o)
    P = np.array(vs)[:, :2]; mn = P.min(0); W = (P.max(0) - mn).max(); L = me.uv_layers.new(name='UVMap')
    for p in me.polygons:
        for li in p.loop_indices: q = P[me.loops[li].vertex_index]; L.data[li].uv = ((q[0] - mn[0]) / W, (q[1] - mn[1]) / W)
    if colores:
        d = distm(P, C); ca = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
        for i, (x, y) in enumerate(P): ca.data[i].color = agua_col(d[i], x, y)
        m = bpy.data.materials.new(nom + '_m'); m.use_nodes = True; b = next(x for x in m.node_tree.nodes if x.type == 'BSDF_PRINCIPLED')
        vc = m.node_tree.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'Col'; m.node_tree.links.new(vc.outputs[0], b.inputs['Base Color']); me.materials.append(m)
    return o

# ---------- puertos: muelle, barco y tablilla lisa con el empty de la tasa ----------
def puertos(F, col):
    M = Malla('tb_puertos'); tab, tab2, pos = mat('tb_tabla', '#b0845a'), mat('tb_tabla2', '#93693f'), mat('tb_poste', '#5e4029')
    casco, cub, vela, letr = mat('tb_casco', '#7a4a2c'), mat('tb_cubierta', '#c09a6a'), mat('tb_vela', '#efe6d2'), mat('tb_letrero', '#e8d6ae')
    for p in F['puertos']:
        m = bl(p['m'], F['c']); h = bl(p['h'], F['c']); n = V((m[0] - h[0], m[1] - h[1], 0)).normalized(); t = V((-n.y, n.x, 0)); a = math.atan2(n.y, n.x)
        for i in range(8):                                  # tablas de la orilla hacia fuera
            r = -.04 + i * .075; c = V((m[0], m[1], .2)) + n * r
            M.caja(tab if i % 2 else tab2, c, (.068, .24, .024), rz=a)
        for r in (.05, .3, .5):
            for s in (-1, 1): c = V((m[0], m[1], 0)) + n * r + t * (.1 * s); M.cil(pos, c, .02, .02, .23, seg=8)
        b = V((m[0], m[1], 0)) + n * .4 + t * .26                   # barco amarrado al costado
        M.bola(casco, (b.x, b.y, Z_AGUA + .02), .11, (2.1, .85, .6), rz=a, sub=2)
        M.caja(cub, (b.x, b.y, Z_AGUA + .06), (.32, .1, .015), rz=a); M.cil(pos, (b.x, b.y, Z_AGUA + .06), .01, .008, .3, seg=6)
        vz = [M.v((b.x, b.y, Z_AGUA + z)) for z in (.11, .35)]; tip = M.v(tuple(V((b.x, b.y, Z_AGUA + .12)) + n * .16)); M.cara((vz[0], vz[1], tip), vela)
        s = V((m[0], m[1], 0)) + n * .48 - t * .08                  # tablilla en la punta del muelle, de frente a la cámara (−y) e inclinada
        M.cil(pos, (s.x, s.y, .18), .016, .016, .2, seg=8)
        rot = Matrix.Rotation(math.radians(-35), 4, 'X'); M.caja(letr, (s.x, s.y, .44), (.3, .035, .17), rot=rot)
        M.caja(pos, (s.x, s.y, .44), (.32, .03, .19), rot=rot)       # marco de la tablilla (queda detrás de la cara clara)
        e = bpy.data.objects.new('tasa_%d' % p['e'], None); e.empty_display_size = .1; col.objects.link(e)
        e.matrix_world = Matrix.Translation((s.x, s.y, .44)) @ rot @ Matrix.Translation((0, -.0185, 0)); e['e'] = p['e']
    return M.obj(col)

# ---------- armar una forma ----------
def armar(k, colores=True):
    for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
    KIT.MATS.clear(); sc = bpy.context.scene; col = bpy.data.collections.new('tb_' + k); sc.collection.children.link(col)
    F = FORMA[k]; C = costa(F); R = contorno(C, D_AGUA)
    if 'islas' in F: R = bandeja(R)   # Navegantes: el borde del tablero es casi un rectángulo; el contorno dentado se veía ondulado
    CI = [np.array([bl(p, F['c']) for p in L], np.float64) for L in F['islas']] if 'islas' in F else None   # Navegantes: el agua mira a cada isla; C es el borde del tablero
    marco, Vv = barrido('tb_marco', R[::2], PERFIL, None, col); mw = madera(Vv); marco.data.materials.clear(); marco.data.materials.append(mw)
    hx, hy = F['hx'], F['hz']; w = PERFIL[-1][0]
    canto, _ = barrido('tb_canto', rrect(hx + ORL - w, hy + ORL - w, .5), PERFIL + [(w, -.42)], mw, col)
    pano = bpy.data.meshes.new('tb_pano'); P = rrect(hx + ORL - w + .03, hy + ORL - w + .03, .52)
    pano.from_pydata([(x, y, 0) for x, y in P], [], [list(range(len(P)))]); po = bpy.data.objects.new('tb_pano', pano); col.objects.link(po)
    L = pano.uv_layers.new(name='UVMap'); W = 2 * max(hx, hy) + 2 * ORL
    for p in pano.polygons:
        for li in p.loop_indices: q = pano.vertices[pano.loops[li].vertex_index].co; L.data[li].uv = (q.x / W + .5, q.y / W + .5)
    pt = puertos(F, col)
    isla = Malla('tb_isla_oculta'); roca = mat('tb_roca', '#777777')   # el acantilado: pared por la costa que oscurece el agua al pie (no se exporta)
    for Cc in (CI or [C]):
        n_ = len(Cc); W_ = [[isla.v((Cc[i, 0], Cc[i, 1], z)) for z in (0, .25)] for i in range(n_)]
        for i in range(n_): j = (i + 1) % n_; isla.cara((W_[i][0], W_[j][0], W_[j][1], W_[i][1]), roca)
    io = isla.obj(col)
    ag = agua('tb_agua', R, CI or C, col, 26, 240, False); fuente = agua('tb_agua_alta', R, CI or C, col, 150, 900, colores) if colores else None
    return sc, col, dict(marco=marco, canto=canto, pano=po, puertos=pt, isla=io, agua=ag, fuente=fuente, mw=mw, R=R)

# ---------- horneado ----------
def imagen(nom, w, h=None, dato=False):
    im = bpy.data.images.new(nom, w, h or w, alpha=False); im.colorspace_settings.name = 'Non-Color' if dato else 'sRGB'; return im
def destino(o, im):   # nodo de imagen activo en el material del objeto (ahí escribe el horneado)
    m = o.data.materials[0] if o.data.materials and o.data.materials[0] else None
    if m is None: m = bpy.data.materials.new(o.name + '_m'); m.use_nodes = True; o.data.materials.clear(); o.data.materials.append(m)
    N = m.node_tree.nodes; n = N.get('tb_dest') or N.new('ShaderNodeTexImage'); n.name = 'tb_dest'; n.image = im; N.active = n; return m
def solo(sel, act):
    for o in bpy.context.scene.objects: o.select_set(o in sel)
    bpy.context.view_layer.objects.active = act
def px(im): return np.array(im.pixels[:], np.float32).reshape(-1, 4)

def hornear(k, res, mu, prueba):
    sc, col, O = armar(k); sc.render.engine = 'CYCLES'; gpu(sc); sc.world = sc.world or bpy.data.worlds.new('w'); sc.world.light_settings.distance = .6
    bk = sc.render.bake; bk.margin = 8; bk.target = 'IMAGE_TEXTURES'
    # 1) tramo de madera: un tramo recto del perfil, color y normales (el tallado) -> repite a lo largo del marco y del canto
    rw = max(256, res // 2); ic, inn = imagen('tb_mad_c', rw, rw // 2), imagen('tb_mad_n', rw, rw // 2, True)
    for im, tipo, kw in ((ic, 'DIFFUSE', dict(pass_filter={'COLOR'})), (inn, 'NORMAL', dict(normal_space='TANGENT'))):
        destino(O['marco'], im); sc.cycles.samples = 1; solo([O['marco']], O['marco'])
        bpy.ops.object.bake(type=tipo, use_selected_to_active=False, margin=8, uv_layer='UVMap', **kw); print('madera', tipo)
    # 2) agua: color de la alta a la baja y AO (marco, muelles, isla); 3) paño: AO (marco no lo toca; canto sí)
    ca, aa = imagen('tb_agua_c', res), imagen('tb_agua_ao', res)
    destino(O['agua'], ca); sc.cycles.samples = 1; solo([O['fuente'], O['agua']], O['agua'])
    bpy.ops.object.bake(type='DIFFUSE', pass_filter={'COLOR'}, use_selected_to_active=True, cage_extrusion=.05, max_ray_distance=.1, margin=8)
    O['fuente'].hide_render = True
    for o in (O['fuente'],): o.select_set(False)
    destino(O['agua'], aa); sc.cycles.samples = mu; solo([O['agua']], O['agua']); bpy.ops.object.bake(type='AO', margin=8); print('agua AO')
    c, a = px(ca), px(aa); c[:, :3] *= .5 + .5 * a[:, :1]; ca.pixels[:] = c.ravel(); ca.update()
    rp = res; pc_, pa = imagen('tb_pano_c', rp), imagen('tb_pano_ao', rp)
    destino(O['pano'], pa); sc.world.light_settings.distance = 1.2; solo([O['pano']], O['pano']); bpy.ops.object.bake(type='AO', margin=8); print('paño AO')
    a = px(pa); dis, _ = CP.diseno(FORMA[k], rp)
    c = np.ones((rp * rp, 4), np.float32); c[:, :3] = dis.reshape(-1, 3) * (.4 + .6 * a[:, :1]); pc_.pixels[:] = c.ravel(); pc_.update()
    # materiales finales (lo que lee el juego): imagen al color, normal a la madera
    def final(o, cim, nim=None, rough=.9):
        m = bpy.data.materials.new(o.name + '_f'); m.use_nodes = True; N = m.node_tree.nodes; Lk = m.node_tree.links.new
        b = next(x for x in N if x.type == 'BSDF_PRINCIPLED'); b.inputs['Roughness'].default_value = rough
        t = N.new('ShaderNodeTexImage'); t.image = cim; Lk(t.outputs['Color'], b.inputs['Base Color'])
        if nim:
            tn = N.new('ShaderNodeTexImage'); tn.image = nim; nm = N.new('ShaderNodeNormalMap'); Lk(tn.outputs['Color'], nm.inputs['Color']); Lk(nm.outputs['Normal'], b.inputs['Normal'])
        o.data.materials.clear(); o.data.materials.append(m); return m
    mm = final(O['marco'], ic, inn, .55); O['canto'].data.materials.clear(); O['canto'].data.materials.append(mm)
    final(O['agua'], ca, None, .3); final(O['pano'], pc_, None, .8)
    for im, n in ((ic, 'mad'), (ca, 'agua'), (pc_, 'pano')):
        im.filepath_raw = os.path.join(OUT, 'tablero_%s_%s%s.png' % (k, n, '_prueba' if prueba else '')); im.file_format = 'PNG'; im.save()
    for o in (O['isla'], O['fuente']): bpy.data.objects.remove(o, do_unlink=True)
    f = os.path.join(SAL, 'tablero_%s%s.glb' % (k, '_prueba' if prueba else ''))
    bpy.ops.object.select_all(action='DESELECT')
    for o in col.objects: o.select_set(True)
    kw = dict(filepath=f, export_format='GLB', use_selection=True, export_extras=True, export_apply=True, export_materials='EXPORT')
    props = bpy.ops.export_scene.gltf.get_rna_type().properties
    for a_, v in (('export_image_format', 'WEBP'), ('export_vertex_color', 'ACTIVE'), ('export_gpu_instances', False)):
        if a_ in props: kw[a_] = v
    bpy.ops.export_scene.gltf(**kw); print('exportado', f, os.path.getsize(f) // 1024, 'KB')
    return sc, col

def vista(sc, col, k):
    KIT.motor(sc, 'eevee'); KIT.luces(sc, col); e, d = 1.02, 17 if k == 'base' else 19
    co = KIT.camara(sc, (0, -d * math.cos(e), d * math.sin(e)), (0, -.3, 0)); sc.render.resolution_x, sc.render.resolution_y = 1344, 760
    sc.render.filepath = os.path.join(OUT, 'tablero_%s.png' % k); bpy.ops.render.render(write_still=True); print('vista', sc.render.filepath)
    co2 = KIT.camara(sc, (3.2, -6.2, 2.0), (2.2, -3.2, .2)); sc.render.filepath = os.path.join(OUT, 'tablero_%s_cerca.png' % k); bpy.ops.render.render(write_still=True)

def main():
    a, opt = args(); prueba = 'prueba' in a
    if not prueba and 'hornear' not in a: print('uso: -- hornear|prueba [forma=base,grande] [res=2048] [m=64]'); return
    res = int(opt.get('res', 256 if prueba else 2048)); mu = int(opt.get('m', 4 if prueba else 64))
    for k in opt.get('forma', 'base' if prueba else 'base,grande').split(','):
        sc, col = hornear(k, res, mu, prueba)
        if prueba or 'vista' in a: vista(sc, col, k)

if __name__ == '__main__': main()
