# blender/colonos_piezas.py — Colonos 3D: poblado, ciudad, camino y camino más largo (P2, boceto P1 aprobado).
# Madera pintada mate: muros de madera clara (MADERA, igual para todos), techos y base redonda del color del jugador.
# Poblado: dos casitas y empalizada. Ciudad: casa de dos pisos, casita, torre de piedra con banderita y muralla con puerta.
# Camino: tablas cruzadas pintadas del color del jugador, ancho, de base a base. Más largo: el mismo con barandal.
# Puertas y ventanas hundidas (booleano que pasa el color oscuro), bisel con normales duras, veta en relieve. Frente hacia -y.
# Tamaños: TAM (S, M, L) escalan la pieza; el camino se ensancha con ella y llega a la base de cada pieza (BORDE).
# Lo usa colonos_gen.py con `-- vista mesa [tam=S,M,L]`.
import bpy, bmesh, math, os, random
from mathutils import Matrix, Vector as V
import colonos_relieve as REL
from colonos_kit import lin, PCOL

TAM = {'S': 1.3, 'M': 1.5, 'L': 1.7}   # M = 1.5 (elegido 28 nov: más grandes para distinguirse de lejos)
OSCURO = '#2b211b'
MADERA = '#d8bf96'   # muros: madera natural clara, igual para todos

# ---------- materiales: pintura mate sobre madera (veta en relieve y en el tono) y piedra ----------
_M = {}
def madera(nom, hexa, mul=1.0):
    if nom in _M: return _M[nom]
    m = bpy.data.materials.new(nom); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links.new
    b = next(n for n in N if n.type == 'BSDF_PRINCIPLED')
    c = lin(hexa); c = tuple(x * mul for x in c[:3]) + (1,)
    b.inputs['Roughness'].default_value = .74
    for k in ('Specular IOR Level', 'Specular'):
        if k in b.inputs: b.inputs[k].default_value = .2; break
    tc = N.new('ShaderNodeTexCoord')
    w = N.new('ShaderNodeTexWave'); w.wave_type = 'BANDS'; w.bands_direction = 'X'
    w.inputs['Scale'].default_value = 55; w.inputs['Distortion'].default_value = 7; w.inputs['Detail'].default_value = 3
    L(tc.outputs['Object'], w.inputs['Vector'])
    mr = N.new('ShaderNodeMapRange'); mr.inputs['To Min'].default_value = .9; L(w.outputs['Fac'], mr.inputs['Value'])
    mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'
    sk = {s.identifier: s for s in mx.inputs}; sk['Factor_Float'].default_value = 1; sk['A_Color'].default_value = c
    L(mr.outputs['Result'], sk['B_Color'])
    out = next(s for s in mx.outputs if s.identifier == 'Result_Color')
    if JUEGO:   # el AO horneado en el color de vértice oscurece rincones
        ca = N.new('ShaderNodeVertexColor'); ca.layer_name = 'ao'; m2 = N.new('ShaderNodeMix'); m2.data_type = 'RGBA'; m2.blend_type = 'MULTIPLY'
        s2 = {x.identifier: x for x in m2.inputs}; s2['Factor_Float'].default_value = 1; L(out, s2['A_Color']); L(ca.outputs['Color'], s2['B_Color'])
        out = next(x for x in m2.outputs if x.identifier == 'Result_Color')
    L(out, b.inputs['Base Color'])
    bu = N.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = .12; bu.inputs['Distance'].default_value = .0015
    L(w.outputs['Fac'], bu.inputs['Height']); L(bu.outputs['Normal'], b.inputs['Normal'])
    _M[nom] = m; return m

def mats(k): return madera('pz_muro', MADERA), madera('pz_jug%d' % k, PCOL[k]), madera('pz_osc', OSCURO)

_TEXROCA = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'tex_colonos', 'aerial_rocks_02_%s_1k.jpg')
def piedra(nom, tinte=None, esc=14.0):   # piedra de las rocas del monte (aerial_rocks_02), mate; tinte = color del jugador
    if nom in _M: return _M[nom]
    m = bpy.data.materials.new(nom); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links.new
    b = next(n for n in N if n.type == 'BSDF_PRINCIPLED'); b.inputs['Roughness'].default_value = .88
    for k in ('Specular IOR Level', 'Specular'):
        if k in b.inputs: b.inputs[k].default_value = .15; break
    tc = N.new('ShaderNodeTexCoord'); mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (esc, esc, esc)
    L(tc.outputs['Object'], mp.inputs['Vector'])
    def img(nm, dato):
        t = N.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(_TEXROCA % nm, check_existing=True)
        if dato: t.image.colorspace_settings.name = 'Non-Color'
        t.projection = 'BOX'; t.projection_blend = .25; L(mp.outputs['Vector'], t.inputs['Vector']); return t
    d = img('diff', False); hs = N.new('ShaderNodeHueSaturation')   # textura calmada: poco color y mezclada con gris liso
    hs.inputs['Saturation'].default_value = .2; hs.inputs['Value'].default_value = 1.25
    L(d.outputs['Color'], hs.inputs['Color'])
    gx = N.new('ShaderNodeMix'); gx.data_type = 'RGBA'; gk = {x.identifier: x for x in gx.inputs}
    gk['Factor_Float'].default_value = .45; gk['A_Color'].default_value = lin('#a8a297'); L(hs.outputs['Color'], gk['B_Color'])
    out = next(x for x in gx.outputs if x.identifier == 'Result_Color')
    if tinte:
        mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; sk = {x.identifier: x for x in mx.inputs}
        sk['Factor_Float'].default_value = 1; c = lin(tinte); sk['B_Color'].default_value = tuple(min(1, .22 + .78 * x * 1.8) for x in c[:3]) + (1,)
        L(out, sk['A_Color']); out = next(x for x in mx.outputs if x.identifier == 'Result_Color')
    L(out, b.inputs['Base Color'])
    nm_ = N.new('ShaderNodeNormalMap'); nm_.inputs['Strength'].default_value = .45
    L(img('nor', True).outputs['Color'], nm_.inputs['Color']); L(nm_.outputs['Normal'], b.inputs['Normal'])
    _M[nom] = m; return m

# ---------- primitivas (bmesh) ----------
def caja(bm, c, t):
    bmesh.ops.create_cube(bm, size=1, matrix=Matrix.Translation(V(c)) @ Matrix.Diagonal((t[0], t[1], t[2], 1)))

def caja_rz(bm, c, t, rz):   # caja girada en z
    bmesh.ops.create_cube(bm, size=1, matrix=Matrix.Translation(V(c)) @ Matrix.Rotation(rz, 4, 'Z') @ Matrix.Diagonal((t[0], t[1], t[2], 1)))

JUEGO = False   # True: versión para el juego (P3): sin biseles diminutos, cilindros de menos lados, planos disueltos
def cilindro(bm, c, r, h, seg=32):
    if JUEGO: seg = max(6, seg // 3)
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=seg, radius1=r, radius2=r, depth=h, matrix=Matrix.Translation(V(c)))

def estaca(bm, x, y, s, h, hp, z0=0):   # poste cuadrado con punta
    r = s / 2; q = [(x - r, y - r), (x + r, y - r), (x + r, y + r), (x - r, y + r)]
    a = [bm.verts.new((p, t, z0)) for p, t in q]; b = [bm.verts.new((p, t, z0 + h)) for p, t in q]; c = bm.verts.new((x, y, z0 + h + hp))
    bm.faces.new(a[::-1])
    for i in range(4): j = (i + 1) % 4; bm.faces.new((a[i], a[j], b[j], b[i])); bm.faces.new((b[i], b[j], c))

def dos_aguas(bm, x0, x1, y0, y1, z0, alero, h):   # techo con canto de alero y cumbrera a lo largo de x
    ym = (y0 + y1) / 2; perfil = [(y0, z0), (y1, z0), (y1, z0 + alero), (ym, z0 + alero + h), (y0, z0 + alero)]
    a = [bm.verts.new((x0, y, z)) for y, z in perfil]; b = [bm.verts.new((x1, y, z)) for y, z in perfil]
    bm.faces.new(a[::-1]); bm.faces.new(b)
    for i in range(5): j = (i + 1) % 5; bm.faces.new((a[i], a[j], b[j], b[i]))

def piramide(bm, c, lado, z0, alero, h):
    x, y = c; r = lado / 2
    bas = [(x - r, y - r), (x + r, y - r), (x + r, y + r), (x - r, y + r)]
    a = [bm.verts.new((p, q, z0)) for p, q in bas]; b = [bm.verts.new((p, q, z0 + alero)) for p, q in bas]; t = bm.verts.new((x, y, z0 + alero + h))
    bm.faces.new(a[::-1])
    for i in range(4): j = (i + 1) % 4; bm.faces.new((a[i], a[j], b[j], b[i])); bm.faces.new((b[i], b[j], t))

def _obj(nom, fn, mat):
    me = bpy.data.meshes.new(nom); bm = bmesh.new(); fn(bm)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = True
    try: me.set_sharp_from_angle(angle=math.radians(35))   # cajas planas, cilindros suaves (sin tejas abombadas)
    except Exception: pass
    me.materials.append(mat); o = bpy.data.objects.new(nom, me); bpy.context.scene.collection.objects.link(o); return o

def _hueco(o, cortes, osc):   # cortes: [(centro, tamaño)] → booleano que deja el fondo oscuro
    for i, (c, t) in enumerate(cortes):
        k = _obj(o.name + '_corte%d' % i, lambda bm: caja(bm, c, t), osc); k.hide_render = True
        m = o.modifiers.new('hueco%d' % i, 'BOOLEAN'); m.operation = 'DIFFERENCE'; m.object = k; m.solver = 'EXACT'
        try: m.material_mode = 'TRANSFER'
        except Exception: pass
    return o

def _bisel(o, w, seg=3):
    if JUEGO:
        if w < .003: return o
        seg = 1
    b = o.modifiers.new('bisel', 'BEVEL'); b.width = w; b.segments = seg; b.limit_method = 'ANGLE'; b.angle_limit = math.radians(40)
    try: b.harden_normals = True
    except Exception: pass
    return o

def _juntar(nom, objs):   # aplica modificadores (conserva las normales endurecidas del bisel) y junta todo en una malla; objs[0] sin giro
    dg = bpy.context.evaluated_depsgraph_get(); sc = bpy.context.scene.collection; tmp = []
    for o in objs:
        me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); t = bpy.data.objects.new(nom + '_j', me); sc.objects.link(t)
        t.matrix_world = o.matrix_world.copy(); tmp.append(t)
    with bpy.context.temp_override(active_object=tmp[0], object=tmp[0], selected_objects=tmp, selected_editable_objects=tmp):
        bpy.ops.object.join()
    out = tmp[0].data; out.name = nom
    for o in list(bpy.data.objects):
        if o.name.startswith(nom + '_'): bpy.data.objects.remove(o, do_unlink=True)
    return out

# ---------- piezas (escala 1 = tamaño M; base en z 0; frente hacia -y) ----------
BASE_H = .012

def _base(n, r, mat):   # base redonda del color del jugador
    return _bisel(_obj(n + '_base', lambda bm: cilindro(bm, (0, 0, BASE_H / 2), r, BASE_H, 48), mat), .004, 3)

def _al_frente(a, g): return abs(math.atan2(math.sin(a + math.pi / 2), math.cos(a + math.pi / 2))) < g

def casa(n, w, d, h, M4, puerta=True, pisos=1, chim=None, techo_h=.03):   # casita de madera con techo de dos aguas del jugador
    mu, jug, osc, pie = M4; D = d / 2; cortes = []
    if puerta: cortes.append(((-w * .18, -D, .011), (.011, .01, .022)))
    for p in range(pisos):
        zv = .025 + p * .03 if pisos > 1 else .026
        if pisos > 1 or not puerta: cortes.append(((-w * .18, -D, zv), (.009, .01, .009)))
        cortes.append(((w * .22, -D, zv), (.009, .01, .009)))
    cortes.append(((w / 2, d * .1, .024 + (pisos - 1) * .015), (.01, .009, .009)))
    ps = [_bisel(_hueco(_obj(n + '_m', lambda bm: caja(bm, (0, 0, h / 2), (w, d, h)), mu), cortes, osc), .0025, 2)]
    if pisos > 1:   # faja entre pisos
        ps.append(_bisel(_obj(n + '_f', lambda bm: caja(bm, (0, 0, h * .52), (w + .003, d + .003, .004)), mu), .001, 1))
    ps.append(_bisel(_obj(n + '_t', lambda bm: dos_aguas(bm, -w / 2 - .007, w / 2 + .007, -D - .008, D + .008, h - .002, .006, techo_h), jug), .0025, 2))
    if chim:
        cx, cy = chim
        ps.append(_bisel(_obj(n + '_c', lambda bm: caja(bm, (cx, cy, h + techo_h * .8), (.011, .011, techo_h * 1.7)), pie), .0015, 1))
    return _juntar(n, ps)

def _colocar(n, me, x, y, rz):
    o = bpy.data.objects.new(n, me); bpy.context.scene.collection.objects.link(o)
    o.location = (x, y, BASE_H); o.rotation_euler = (0, 0, rz); return o

def m_poblado(k):
    import colonos_casa as CASA; n = 'pzm_poblado%d' % k
    ps = [_base(n, .088, madera('pz_base%d' % k, PCOL[k], .8))]
    ps.append(_colocar(n + '_cA', CASA.casa(n + '_A', .056, .044, .052, k, chim=(.016, .011), seed=k), -.018, -.012, .1))
    ps.append(_colocar(n + '_cB', CASA.casa(n + '_B', .042, .034, .043, k, th=.025, seed=k + 9), .03, .028, -.45))
    rp = random.Random(3 + k); vm = madera('pz_puerta', '#7a5a3e'); vi = madera('pz_viga', '#4f3a2c')
    ps.append(_obj(n + '_barril', lambda bm: (CASA.barril(bm, .022, -.036, BASE_H), CASA.barril(bm, .033, -.03, BASE_H, .0048, .01)), vm))
    ps.append(_obj(n + '_aros', lambda bm: (CASA.aros(bm, .022, -.036, BASE_H), CASA.aros(bm, .033, -.03, BASE_H, .0048, .01)), vi))
    ps.append(_bisel(_obj(n + '_lena', lambda bm: CASA.lena(bm, -.052, .03, BASE_H, .9, rp), vm), .0006, 1))
    rng = random.Random(7 + k); R = .077; NE = 36; est = madera('pz_estaca', MADERA, .82)
    def empalizada(bm):   # estacas con punta, entrada al frente
        for i in range(NE):
            a = 2 * math.pi * i / NE
            if not _al_frente(a, .3): estaca(bm, R * math.cos(a), R * math.sin(a), .0058, .016 + rng.uniform(-.002, .002), .006, BASE_H)
    def travesano(bm):
        for i in range(NE):
            am = 2 * math.pi * (i + .5) / NE
            if not _al_frente(am, .36):
                caja_rz(bm, (R * .99 * math.cos(am), R * .99 * math.sin(am), BASE_H + .011), (2 * R * math.sin(math.pi / NE) + .001, .003, .003), am + math.pi / 2)
    ps.append(_bisel(_obj(n + '_emp', empalizada, est), .0012, 1)); ps.append(_obj(n + '_trav', travesano, est))
    return _juntar(n, ps)

def m_ciudad(k):
    import colonos_casa as CASA; jug = mats(k)[1]; osc = mats(k)[2]; pie = piedra('pz_piedra'); n = 'pzm_ciudad%d' % k
    ps = [_base(n, .106, madera('pz_base%d' % k, PCOL[k], .8))]
    ps.append(_colocar(n + '_cA', CASA.casa(n + '_A', .062, .048, .082, k, pisos=2, chim=(-.018, .012), th=.032, seed=k + 3), .014, .022, -.08))
    ps.append(_colocar(n + '_cB', CASA.casa(n + '_B', .04, .034, .046, k, puerta=False, th=.024, seed=k + 5), .04, -.024, .3))
    tl, th, tx, ty = .036, .12, -.038, -.008   # torre de piedra con punta del jugador y banderita
    to = _bisel(_hueco(_obj(n + '_torre', lambda bm: caja(bm, (tx, ty, BASE_H + th / 2), (tl, tl, th)), pie),
                       [((tx, ty - tl / 2, BASE_H + .06), (.006, .01, .014)), ((tx, ty - tl / 2, BASE_H + .095), (.006, .01, .014)),
                        ((tx + tl / 2, ty, BASE_H + .08), (.01, .006, .014))], osc), .0018, 2)
    ztp = BASE_H + th - .002; hp = .048
    cor = _bisel(_obj(n + '_cornisa', lambda bm: caja(bm, (tx, ty, ztp - .002), (tl + .005, tl + .005, .005)), pie), .001, 1)
    pu = CASA.techo_piramide(n + '_tp', tx, ty, tl + .012, ztp + .001, hp, CASA.mats(k), random.Random(k))
    za = ztp + hp
    asta = _obj(n + '_asta', lambda bm: cilindro(bm, (tx, ty, za + .014), .0012, .032, 8), madera('pz_asta', OSCURO, 1.6))
    ban = _bisel(_obj(n + '_ban', lambda bm: caja(bm, (tx + .012, ty, za + .022), (.022, .0018, .014)), jug), .0006, 1)
    ps += [to, cor] + pu + [asta, ban]
    rng = random.Random(11 + k); R = .093; NS = 44; G = .26   # muralla baja de dos hiladas, almenas y puerta al frente
    def muro(bm):
        lg = 2 * R * math.sin(math.pi / NS)
        for f in range(2):
            for i in range(NS):
                a = 2 * math.pi * (i + .5 * f) / NS
                if _al_frente(a, G): continue
                caja_rz(bm, (R * math.cos(a), R * math.sin(a), BASE_H + .0055 + f * .011),
                        (lg * rng.uniform(.96, 1.04), .012 * rng.uniform(.94, 1.06), .011 * rng.uniform(.96, 1.0)), a + math.pi / 2)
        for i in range(0, NS, 2):   # almenas
            a = 2 * math.pi * (i + .5) / NS
            if not _al_frente(a, G): caja_rz(bm, (R * math.cos(a), R * math.sin(a), BASE_H + .025), (lg * .8, .01, .007), a + math.pi / 2)
        for s in (-1, 1):   # jambas y dintel de la puerta
            a = -math.pi / 2 + s * G; caja_rz(bm, (R * math.cos(a), R * math.sin(a), BASE_H + .014), (.009, .015, .028), a + math.pi / 2)
        caja(bm, (0, -R * math.cos(G), BASE_H + .024), (2 * R * math.sin(G) + .009, .014, .008))
    ps.append(_bisel(_obj(n + '_muro', muro, pie), .0016, 2))
    return _juntar(n, ps)

# El camino llega a la pieza de cada punta y se sube un poco a su base (MONTA); sin pieza se queda cerca de la esquina.
BORDE = {'poblado': .088, 'ciudad': .106, None: .05}; MONTA = .006
def borde(tipo, e): return (BORDE[tipo] - (MONTA if tipo else 0)) * e

def _vigas(bm, L, W, h, w):   # dos vigas a lo largo, en los bordes
    for sy in (-1, 1): caja(bm, (0, sy * (W / 2 - w / 2), h / 2), (L, w, h))

def _postes(bm, L, W, h, s):   # poste en cada punta de cada borde
    for sx in (-1, 1):
        for sy in (-1, 1): estaca(bm, sx * (L / 2 - s / 2), sy * (W / 2 - s / 2), s, h, s * .5)

def _pintado(k, s, n, barandal, L):   # tablas cruzadas pintadas del color del jugador (3 tonos) entre vigas del mismo color más oscuro
    e = TAM[s]; osc = madera('pz_osc', OSCURO); c = PCOL[k]
    W, vw, vh, th, pw = .062 * e, .009 * e, .016 * e, .013 * e, .011 * e
    rng = random.Random(7 + k); tonos = [madera('pz_jugT%d_%d' % (k, i), c, m) for i, m in enumerate((.86, .97, 1.06))]
    viga = madera('pz_jugV%d' % k, c, .66)
    grupos = [[], [], []]; x = -L / 2 + .004
    while x + pw < L / 2 - .004:
        grupos[rng.randrange(3)].append((x + pw / 2, rng.uniform(-.05, .05), th * rng.uniform(.9, 1.05))); x += pw + .0022 * e
    def vigas(bm):
        _vigas(bm, L, W, vh, vw); _postes(bm, L, W, .026 * e, .011 * e)
        if barandal:
            m = 4
            for sy in (-1, 1):
                for i in range(m + 1): caja(bm, (-L / 2 + .008 + i * (L - .016) / m, sy * (W / 2 - vw / 2), vh + .009 * e), (.007 * e, .007 * e, .018 * e))
                caja(bm, (0, sy * (W / 2 - vw / 2), vh + .017 * e), (L - .01, .0075 * e, .0055 * e))
    objs = [_bisel(_obj(n + '_v', vigas, viga), .0025 * e, 2)]
    for i, g in enumerate(grupos):
        def tablas(bm, g=g):
            for cx, rz, h in g: caja_rz(bm, (cx, 0, h / 2), (pw, W - 2 * vw + .002, h), rz * .3)
        if g: objs.append(_bisel(_obj(n + '_t%d' % i, tablas, tonos[i]), .0018 * e, 2))
    def clavos(bm):
        for sy in (-1, 1):
            xx = -L / 2 + .03
            while xx < L / 2 - .02: caja(bm, (xx, sy * (W / 2 - vw / 2), vh + .0003), (.0035 * e, .0035 * e, .001)); xx += .07
    objs.append(_obj(n + '_c', clavos, osc))
    return _juntar(n, objs)

def m_camino(k, s, L): return _pintado(k, s, 'pzm_camino%d_%s_%d' % (k, s, round(L * 1000)), False, L)
def m_largo(k, s, L): return _pintado(k, s, 'pzm_largo%d_%s_%d' % (k, s, round(L * 1000)), True, L)   # camino más largo: el mismo con barandal

_CACHE = {}
def malla(tipo, k, s='M', L=None):   # caminos: una malla por largo (pocas: depende de qué hay en cada punta)
    key = (tipo, k, s, round(L, 3)) if L else (tipo, k)
    if key not in _CACHE:
        _CACHE[key] = m_camino(k, s, L) if tipo == 'camino' else m_largo(k, s, L) if tipo == 'largo' else (m_poblado if tipo == 'poblado' else m_ciudad)(k)
        if JUEGO: hornear_ao(_CACHE[key])
    return _CACHE[key]

# ---------- en la mesa ----------
def esquina(c, k): a, b = REL.ESQ[k % 6]; return (c[0] + a, c[1] + b)

OCUP = {}   # esquina → 'poblado' | 'ciudad' (lo llena pieza; poner las piezas antes que sus caminos)
def _ek(p): return (round(p[0], 3), round(p[1], 3))

def _objeto(col, nom, me, p, rz):
    o = bpy.data.objects.new(nom, me); col.objects.link(o)
    o.location = (p[0], p[1], REL.SENDERO - .002); o.rotation_euler = (0, 0, rz); return o

def pieza(col, tipo, k, p, rz, s):
    e = TAM[s]; OCUP[_ek(p)] = tipo; o = _objeto(col, 'pz_%s%d' % (tipo, k), malla(tipo, k), p, rz); o.scale = (e, e, e)
    return o

def camino(col, k, p0, p1, s, largo=False):   # de orilla a orilla de lo que haya en cada punta
    e = TAM[s]; dx, dy = p1[0] - p0[0], p1[1] - p0[1]; d = math.hypot(dx, dy); ux, uy = dx / d, dy / d
    a, b = borde(OCUP.get(_ek(p0)), e), borde(OCUP.get(_ek(p1)), e); L = d - a - b; m = a + L / 2
    tipo = 'largo' if largo else 'camino'
    return _objeto(col, 'pz_%s%d' % (tipo, k), malla(tipo, k, s, L), (p0[0] + ux * m, p0[1] + uy * m), math.atan2(dy, dx))

def limpiar():
    for o in list(bpy.data.objects):
        if o.name.startswith('pz_'): bpy.data.objects.remove(o, do_unlink=True)
    OCUP.clear()

def poner(col, centros, s='M'):   # 6 jugadores: azul (camino más largo), rojo (ciudad), blanco, naranja, morado (ciudad), amarillo
    C = centros[0]; I = centros[4]; D = centros[1]   # loseta de la izquierda (180°) y de la derecha (0°)
    pieza(col, 'poblado', 0, esquina(C, 4), .12, s); camino(col, 0, esquina(C, 4), esquina(C, 5), s, True); camino(col, 0, esquina(C, 4), esquina(C, 3), s, True)
    pieza(col, 'ciudad', 1, esquina(C, 0), -.15, s); camino(col, 1, esquina(C, 0), esquina(C, 5), s)
    pieza(col, 'poblado', 3, esquina(C, 2), -.2, s); camino(col, 3, esquina(C, 2), esquina(C, 3), s)
    pieza(col, 'poblado', 2, esquina(I, 4), .25, s); camino(col, 2, esquina(I, 4), esquina(I, 5), s)
    pieza(col, 'ciudad', 4, esquina(D, 4), .1, s); camino(col, 4, esquina(D, 4), esquina(D, 5), s)
    pieza(col, 'poblado', 5, esquina(D, 0), -.3, s); camino(col, 5, esquina(D, 0), esquina(D, 1), s)

# ---------- P3: listo para exportar (JUEGO = True antes de armar las mallas) ----------
def hornear_ao(me, muestras=64, dist=.015, osc=.55):   # osc: lo más oscuro (vértices enterrados entre piezas quedan en 0)   # AO a color de vértice 'ao' (el juego lo multiplica); misma forma en los 6 colores
    sc = bpy.context.scene; o = bpy.data.objects.new('ao_tmp', me); sc.collection.objects.link(o)
    if 'ao' not in me.color_attributes: me.color_attributes.new('ao', 'BYTE_COLOR', 'POINT')
    me.color_attributes.active_color = me.color_attributes['ao']
    piso = bpy.data.meshes.new('ao_piso'); piso.from_pydata([(-1, -1, 0), (1, -1, 0), (1, 1, 0), (-1, 1, 0)], [], [(0, 1, 2, 3)])
    po = bpy.data.objects.new('ao_piso', piso); sc.collection.objects.link(po)   # la mesa oscurece la base
    ocultos = [x for x in sc.objects if x not in (o, po) and not x.hide_render]
    for x in ocultos: x.hide_render = True
    eng = sc.render.engine; sc.render.engine = 'CYCLES'; sc.cycles.samples = muestras; sc.world = sc.world or bpy.data.worlds.new('w')
    sc.world.light_settings.distance = dist
    for x in sc.objects: x.select_set(x is o)
    bpy.context.view_layer.objects.active = o
    sc.render.bake.target = 'VERTEX_COLORS'; bpy.ops.object.bake(type='AO')
    for x in ocultos: x.hide_render = False
    import numpy as np; ca = me.color_attributes['ao']; c = np.zeros(len(ca.data) * 4, np.float32); ca.data.foreach_get('color', c)
    c = c.reshape(-1, 4); c[:, :3] = osc + (1 - osc) * c[:, :3]; c[:, 3] = 1; ca.data.foreach_set('color', c.ravel())
    sc.render.engine = eng; bpy.data.objects.remove(o, do_unlink=True); bpy.data.objects.remove(po, do_unlink=True); bpy.data.meshes.remove(piso)
    return me

def para_juego(ks=range(6)):   # mallas del juego con AO: poblado y ciudad por color; caminos se arman por largo en la fase B
    global JUEGO; JUEGO = True; out = {}
    for k in ks:
        for t in ('poblado', 'ciudad'): out[(t, k)] = malla(t, k)
    return out
