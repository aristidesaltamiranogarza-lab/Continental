# blender/colonos_props.py — Colonos G4: pinos y ovejas al nivel del terreno (COLONOS_3D.md).
# Geometría propia con color por vértice ('Col'): tono por pieza, sombra interna (lo de abajo y adentro más oscuro) y luz en
# puntas y lomo. Un solo material para todo (en el juego basta con colores de vértice). Origen en el pie, radio de loseta = 1.
import bpy, bmesh, math
import numpy as np
from mathutils import Vector as V, Matrix

def lin(h):
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return np.array([x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c])

def mezcla(a, b, t): return a * (1 - t) + b * t

_MAT = {}
def material():
    if 'm' in _MAT: return _MAT['m']
    m = bpy.data.materials.new('esp_vcol')
    try: m.use_nodes = True
    except Exception: pass
    N = m.node_tree.nodes; b = next(x for x in N if x.type == 'BSDF_PRINCIPLED')
    Lk = m.node_tree.links.new
    vc = N.new('ShaderNodeVertexColor'); vc.layer_name = 'Col'
    # grano fino (agujas, lana, hojas): ruido en coordenadas del objeto -> relieve y manchas de tono (en el juego: textura de detalle chica)
    tc = N.new('ShaderNodeTexCoord'); nz = N.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 230; nz.inputs['Detail'].default_value = 5
    try: nz.inputs['Roughness'].default_value = .65
    except Exception: pass
    Lk(tc.outputs['Object'], nz.inputs['Vector'])
    bu = N.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = .3; bu.inputs['Distance'].default_value = .004; Lk(nz.outputs['Fac'], bu.inputs['Height'])
    Lk(bu.outputs['Normal'], b.inputs['Normal'])
    mr = N.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = .3; mr.inputs['From Max'].default_value = .7
    mr.inputs['To Min'].default_value = .78; mr.inputs['To Max'].default_value = 1.12; Lk(nz.outputs['Fac'], mr.inputs['Value'])
    mu = N.new('ShaderNodeMix'); mu.data_type = 'RGBA'; mu.blend_type = 'MULTIPLY'
    next(x for x in mu.inputs if x.identifier == 'Factor_Float').default_value = 1
    Lk(vc.outputs[0], next(x for x in mu.inputs if x.identifier == 'A_Color')); Lk(mr.outputs['Result'], next(x for x in mu.inputs if x.identifier == 'B_Color'))
    Lk(next(x for x in mu.outputs if x.identifier == 'Result_Color'), b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = .88
    for k in ('Specular IOR Level', 'Specular'):
        if k in b.inputs: b.inputs[k].default_value = .2; break
    _MAT['m'] = m; return m

class Pieza:   # vértices con color propio; caras por índices
    def __init__(s, nom): s.nom, s.v, s.c, s.f, s.liso = nom, [], [], [], []
    def vert(s, p, col): s.v.append(tuple(p)); s.c.append(tuple(col)); return len(s.v) - 1
    def cara(s, ids, liso=True): s.f.append(tuple(ids)); s.liso.append(liso)
    def anillo_a_anillo(s, A, B, liso=True):   # dos anillos de igual largo, cerrados
        n = len(A)
        for k in range(n): s.cara((A[k], A[(k + 1) % n], B[(k + 1) % n], B[k]), liso)
    def abanico(s, c, A, arriba=True, liso=True):
        n = len(A)
        for k in range(n): s.cara((c, A[k], A[(k + 1) % n]) if arriba else (c, A[(k + 1) % n], A[k]), liso)
    def bola(s, c, r, esc, M, col_fn, sub=2, ruido=None):   # icoesfera transformada; col_fn(normal local, desplaz.) -> color
        bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1)
        base = len(s.v); ids = {}
        for v in bm.verts:
            n = v.co.normalized(); d = ruido(n) if ruido else 0
            p = M @ (V(c) + V((n.x * esc[0], n.y * esc[1], n.z * esc[2])) * r * (1 + d))
            ids[v.index] = s.vert(p, col_fn(n, d))
        for f in bm.faces: s.cara([ids[v.index] for v in f.verts])
        bm.free()
    def malla(s):
        me = bpy.data.meshes.new(s.nom); me.from_pydata(s.v, [], s.f)
        ca = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
        for k, col in enumerate(s.c): ca.data[k].color = (*col[:3], 1)
        for p, l in zip(me.polygons, s.liso): p.use_smooth = l
        me.materials.append(material()); me.validate(); return me

# ---------- pino: pisos de ramas caídas con orilla dentada, tronco a la vista abajo ----------
def pino(nom, seed, alto=.27, ancho=.088, pisos=6, ramas=11):
    rng = np.random.default_rng(seed); P = Pieza(nom)
    tono = rng.normal(0, .06, 3)   # cada árbol un poco distinto
    osc, med, pun, bajo = lin('#1b3626') + tono * .02, lin('#2c5535') + tono * .03, lin('#5a8a48') + tono * .04, lin('#0f2219')
    cor, cor2 = lin('#4a3326'), lin('#6b4c36')
    inc = Matrix.Rotation(rng.normal(0, .04), 4, 'X') @ Matrix.Rotation(rng.normal(0, .04), 4, 'Y')
    # tronco
    A, B = [], []
    for k in range(7):
        a = k * 2 * math.pi / 7
        A.append(P.vert(inc @ V((.013 * math.cos(a), .013 * math.sin(a), -.03)), cor))
        B.append(P.vert(inc @ V((.009 * math.cos(a), .009 * math.sin(a), .09)), cor2))
    P.anillo_a_anillo(A, B, False)
    z0, paso = .045, (alto - .06) / pisos
    for t in range(pisos):
        u = t / (pisos - 1); rad = ancho * (1 - .78 * u) * (1 + rng.normal(0, .07)); h = paso * 2.1
        zb = z0 + paso * t; top = zb + h; zp = zb + h * .1 - rad * (.22 - .1 * u)   # las puntas caen más abajo en los pisos bajos
        nr = max(6, int(round(ramas * (1 - .45 * u)))); rot = rng.uniform(0, 2 * math.pi)
        luz = .25 + .75 * u   # arriba recibe más sol
        punta, medio, debajo = [], [], []
        for k in range(2 * nr):
            a = rot + k * math.pi / nr + rng.normal(0, .06)
            if k % 2 == 0:   # punta de rama: larga, irregular, cae
                r = rad * (1 + rng.normal(0, .17)) * (.7 if rng.random() < .15 else 1); z = zp - rad * rng.uniform(.03, .2)
                cp = mezcla(med, pun, .55 + .35 * luz)
            else:            # entre ramas: adentro y más arriba
                r = rad * rng.uniform(.5, .64); z = zp + h * .12; cp = mezcla(osc, med, .4 * luz)
            punta.append(P.vert(inc @ V((r * math.cos(a), r * math.sin(a), z)), cp))
            rm = r * .5; zm = zb + h * .55 + (z - zp) * .3
            medio.append(P.vert(inc @ V((rm * math.cos(a), rm * math.sin(a), zm)), mezcla(osc, med, .55 + .4 * luz)))
            ru = r * .42; zu = zp + h * .02
            debajo.append(P.vert(inc @ V((ru * math.cos(a), ru * math.sin(a), zu)), mezcla(bajo, osc, .5)))
        c_top = P.vert(inc @ V((0, 0, top)), mezcla(med, pun, .35 + .4 * luz))
        c_bajo = P.vert(inc @ V((0, 0, zp + h * .08)), bajo)
        P.abanico(c_top, medio, True); P.anillo_a_anillo(medio, punta); P.anillo_a_anillo(punta, debajo); P.abanico(c_bajo, debajo, False)
    # punta del árbol
    A = [P.vert(inc @ V((.01 * math.cos(k * 1.257), .01 * math.sin(k * 1.257), alto - .03)), med) for k in range(5)]
    P.abanico(P.vert(inc @ V((rng.normal(0, .003), rng.normal(0, .003), alto + .025)), pun), A, True)
    return P.malla()

# ---------- oveja: lana en grumos, cara oscura, orejas de lado, patas delgadas ----------
def oveja(nom, seed, pastando=False):
    rng = np.random.default_rng(seed); P = Pieza(nom); I = Matrix.Identity(4)
    lana, lana_o, lana_s = lin('#efe9da'), lin('#a49d8d'), lin('#fffaf0')
    cara, cara2, pata = lin('#2a2421'), lin('#463c36'), lin('#231e1b')
    G = [V(rng.normal(0, 1, 3)).normalized() for _ in range(110)]   # centros de los grumos
    def grumos(n): return .13 * sum(math.exp(-((n - g).length_squared) / .03) for g in G) - .09
    def col_lana(n, d):
        t = min(1, max(0, (n.z + .7) / 1.4)); c = mezcla(lana_o, lana, t ** .6)   # vientre en sombra
        return mezcla(c * .68, mezcla(c, lana_s, .35), min(1, max(0, (d + .05) / .1)))   # surcos entre grumos más oscuros
    P.bola((0, 0, .05), .038, (1.38, 1, .92), I, col_lana, sub=3, ruido=grumos)
    P.bola((-.05, 0, .055), .011, (1, 1, 1), I, col_lana, sub=1)   # cola
    for dx, dy in ((.026, .017), (.026, -.017), (-.028, .016), (-.028, -.016)):   # patas
        A, B = [], []
        for k in range(6):
            a = k * math.pi / 3
            A.append(P.vert((dx + .0045 * math.cos(a), dy + .0045 * math.sin(a), .03), pata))
            B.append(P.vert((dx + .0032 * math.cos(a), dy + .0032 * math.sin(a), -.004), pata * .7))
        P.anillo_a_anillo(A, B, False); P.abanico(P.vert((dx, dy, -.008), pata * .6), B, False, False)
    # cabeza: alargada hacia +x, gacha si pasta
    ang = math.radians(62 if pastando else 18)
    M = Matrix.Translation((.052, 0, .064 if not pastando else .045)) @ Matrix.Rotation(ang, 4, 'Y')
    def col_cara(n, d): return mezcla(cara, cara2, min(1, max(0, n.z * .6 + .3))) * (.75 if n.x > .6 else 1)
    P.bola((.018, 0, 0), .017, (1.45, .8, .9), M, col_cara, sub=2)
    P.bola((.006, 0, .011), .013, (1.05, 1, .7), M, col_lana, sub=2, ruido=lambda n: .12 * math.sin(9 * n.x) * math.sin(9 * n.y))   # copete
    for s in (1, -1):   # orejas de lado
        Mo = M @ Matrix.Translation((.002, .017 * s, .007)) @ Matrix.Rotation(-.35 * s, 4, 'X')
        P.bola((0, .006 * s, 0), .011, (.55, 1.5, .28), Mo, lambda n, d: cara2, sub=1)
    return P.malla()

# ---------- mata: racimo de bultos de hojas, oscuro adentro y abajo ----------
def mata(nom, seed, verde='#3f6e34'):
    rng = np.random.default_rng(seed); P = Pieza(nom); I = Matrix.Identity(4)
    base = lin(verde); osc, cla = base * .45, mezcla(base, lin('#a9c46a'), .35)
    G = [V(rng.normal(0, 1, 3)).normalized() for _ in range(26)]
    def hojas(n): return .16 * sum(math.exp(-((n - g).length_squared) / .08) for g in G) - .12
    for k in range(int(rng.integers(3, 6))):
        a = rng.uniform(0, 6.283); d = 0 if k == 0 else rng.uniform(.012, .024); r = (.026 if k == 0 else rng.uniform(.014, .021))
        c = (d * math.cos(a), d * math.sin(a), r * .55); t = rng.normal(0, .05)
        P.bola(c, r, (1.15, 1.05, .82), I, lambda n, dd, t=t: mezcla(osc, cla, min(1, max(0, .55 + .45 * n.z + 3 * dd))) * (1 + t), sub=2, ruido=hojas)
    return P.malla()

# ---------- roca: bloque con caras planas (cortes), musgo arriba, oscura abajo; radio 1, centro a .25 (se hunde al poner) ----------
def roca(nom, seed, gris='#8a847b', cz=.25, esc=None, ncortes=9, hondo=(.62, .85)):
    rng = np.random.default_rng(seed); P = Pieza(nom)
    esc = esc or (rng.uniform(1, 1.4), rng.uniform(.8, 1.1), rng.uniform(.55, .8))
    g, musgo, sombra = lin(gris) * (1 + rng.normal(0, .06)), lin('#5c7340'), lin('#3d3a36')
    cortes = [(V(rng.normal(0, 1, 3)).normalized(), rng.uniform(*hondo)) for _ in range(ncortes)]
    G = [V(rng.normal(0, 1, 3)).normalized() for _ in range(12)]
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=3, radius=1); ids = {}
    for v in bm.verts:
        n = v.co.normalized(); p = n * (1 + .1 * sum(math.exp(-((n - q).length_squared) / .3) for q in G))
        for pn, c in cortes:
            ex = p.dot(pn) - c
            if ex > 0: p = p - pn * ex
        h = (p.z + 1) / 2; col = mezcla(sombra, g, min(1, h * 1.6))
        if n.z > .45: col = mezcla(col, musgo, min(.75, (n.z - .45) * 2.2 * rng.uniform(.6, 1)))
        ids[v.index] = P.vert((p.x * esc[0], p.y * esc[1], cz + p.z * esc[2]), col)
    for f in bm.faces: P.cara([ids[v.index] for v in f.verts])
    bm.free(); return P.malla()
