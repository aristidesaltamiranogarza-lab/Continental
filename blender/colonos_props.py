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

# ---------- mata: muchos racimos dentados en cúpula; oscura adentro, clara arriba; mata_s con flores chicas ----------
def mata(nom, seed, verde='#3f6e34', flor=None):
    rng = np.random.default_rng(seed); P = Pieza(nom); I = Matrix.Identity(4)
    base = lin(verde); osc, cla = base * .3, mezcla(base, lin('#9fbe5c'), .3)
    for k in range(int(rng.integers(22, 30))):
        u, a = rng.random(), rng.uniform(0, 6.283); rr = .028 * math.sqrt(u)
        z = .006 + .024 * math.sqrt(max(0, 1 - (rr / .032) ** 2)) * rng.uniform(.65, 1)
        r = rng.uniform(.0075, .0115) * (1 - .25 * rr / .03); t = rng.normal(0, .07)
        def cf(n, d, z=z, t=t): return mezcla(osc, cla, min(1, max(0, -.1 + 22 * z + .35 * n.z + 2.5 * d))) * (1 + t)
        P.bola((rr * math.cos(a), rr * math.sin(a), z), r, (1, 1, .85), I, cf, sub=1, ruido=lambda n: float(rng.normal(0, .2)))
    if flor:
        fc = lin(flor)
        for k in range(int(rng.integers(7, 12))):
            a, rr = rng.uniform(0, 6.283), .024 * math.sqrt(rng.random()); z = .012 + .026 * math.sqrt(max(0, 1 - (rr / .03) ** 2))
            P.bola((rr * math.cos(a), rr * math.sin(a), z), .0028, (1, 1, .7), I, lambda n, d: fc * (.8 + .2 * n.z), sub=1)
    return P.malla()

# ---------- piezas sueltas para armar cosas (cerca, mina): piedra con cortes, caja, tronco ----------
def piedra(P, M, tam, rng, gris='#8f897f', ncortes=6, hondo=(.45, .75), musgo=0., liquen=0.):   # tam = tamaño total (x, y, z)
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=1, radius=1); ids = {}
    cortes = [(V(rng.normal(0, 1, 3)).normalized(), rng.uniform(*hondo)) for _ in range(ncortes)]
    cortes += [(V((0, 0, 1)), rng.uniform(.6, .85)), (V((0, 0, -1)), rng.uniform(.55, .75))]   # asiento y cara de arriba para apilar
    g = lin(gris) * (1 + rng.normal(0, .09)); g = g * (1 + rng.normal(0, .035, 3)); sombra = g * .42
    mus, liq = lin('#5f7340'), lin('#c2bb8c'); m_ = musgo * rng.uniform(.2, 1) if musgo else 0; l_ = liquen and rng.random() < liquen
    for v in bm.verts:
        p = v.co.copy()
        for pn, c in cortes:
            ex = p.dot(pn) - c
            if ex > 0: p = p - pn * ex
        p += V(rng.normal(0, .045, 3)); h = (p.z + 1) / 2
        col = mezcla(sombra, g, min(1, .3 + h))
        if m_ and p.z > .25: col = mezcla(col, mus, m_)
        if l_ and p.z > 0 and rng.random() < .5: col = mezcla(col, liq, .45)
        ids[v.index] = P.vert(M @ V((p.x * tam[0] / 2, p.y * tam[1] / 2, p.z * tam[2] / 2)), col)
    for f in bm.faces: P.cara([ids[v.index] for v in f.verts], False)
    bm.free()

def caja(P, M, tam, col, rng=None, jit=0.):   # centrada; col = color o fn(sz) con sz -1 abajo / 1 arriba
    hx, hy, hz = tam[0] / 2, tam[1] / 2, tam[2] / 2; ids = {}
    for x in (0, 1):
        for y in (0, 1):
            for z in (0, 1):
                j = V(rng.normal(0, jit, 3)) if jit else V((0, 0, 0))
                ids[x, y, z] = P.vert(M @ (V(((2 * x - 1) * hx, (2 * y - 1) * hy, (2 * z - 1) * hz)) + j), col(2 * z - 1) if callable(col) else col)
    for q in (((1, 0, 0), (1, 1, 0), (1, 1, 1), (1, 0, 1)), ((0, 0, 0), (0, 0, 1), (0, 1, 1), (0, 1, 0)), ((0, 1, 0), (0, 1, 1), (1, 1, 1), (1, 1, 0)),
              ((0, 0, 0), (1, 0, 0), (1, 0, 1), (0, 0, 1)), ((0, 0, 1), (1, 0, 1), (1, 1, 1), (0, 1, 1)), ((0, 0, 0), (0, 1, 0), (1, 1, 0), (1, 0, 0))):
        P.cara([ids[k] for k in q], False)

def tronco(P, M, r1, r2, h, cor, punta=None, seg=7, rng=None):   # cilindro sobre z local (de 0 a h); corteza con vetas, cortes claros
    A, B = [], []
    for k in range(seg):
        a = k * 2 * math.pi / seg; f = 1 + (rng.normal(0, .06) if rng is not None else 0); c = cor * (1 + (rng.normal(0, .1) if rng is not None else 0))
        A.append(P.vert(M @ V((r1 * f * math.cos(a), r1 * f * math.sin(a), 0)), c * .8))
        B.append(P.vert(M @ V((r2 * f * math.cos(a), r2 * f * math.sin(a), h)), c))
    P.anillo_a_anillo(A, B, False)
    pc = punta if punta is not None else cor * 1.6
    P.abanico(P.vert(M @ V((0, 0, h)), pc), B, True, False); P.abanico(P.vert(M @ V((0, 0, 0)), pc), A, False, False)

# ---------- cerca de piedra seca: hiladas de piedras distintas que siguen el suelo, remate de lajas paradas, piedras caídas ----------
def muro(nom, tramos, rng):   # tramos: listas de (x, y, z suelo) en el mundo, puntos cercanos entre sí
    P = Pieza(nom); grises = ('#8f897f', '#9b9384', '#7d786f', '#a49e91', '#87837a', '#958a7a')
    HIL = ((.017, (.02, .032), .036), (.014, (.016, .027), .032), (.012, (.013, .022), .028))
    for pts in tramos:
        if len(pts) < 4: continue
        L = [0.]
        for i in range(1, len(pts)): L.append(L[-1] + math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]))
        tot = L[-1]
        def en(s):
            s = min(max(s, 0), tot - 1e-6); i = max(0, min(len(L) - 2, int(np.searchsorted(L, s)) - 1)); t = (s - L[i]) / max(L[i + 1] - L[i], 1e-9)
            (x0, y0, z0), (x1, y1, z1) = pts[i], pts[i + 1]
            return x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, z0 + (z1 - z0) * t, math.atan2(y1 - y0, x1 - x0)
        alto = .024; osc = lin('#5a554c'); izq, der = [], []   # núcleo oscuro: los huecos se ven como sombra
        for i, (x, y, z) in enumerate(pts):
            j0, j1 = max(i - 1, 0), min(i + 1, len(pts) - 1); a = math.atan2(pts[j1][1] - pts[j0][1], pts[j1][0] - pts[j0][0]); nx, ny = -math.sin(a) * .008, math.cos(a) * .008
            izq.append((P.vert((x + nx, y + ny, z - .004), osc), P.vert((x + nx, y + ny, z + alto), osc)))
            der.append((P.vert((x - nx, y - ny, z - .004), osc), P.vert((x - nx, y - ny, z + alto), osc)))
        for i in range(6, len(pts) - 7):
            P.cara((izq[i][0], izq[i][1], izq[i + 1][1], izq[i + 1][0]), False); P.cara((der[i][0], der[i + 1][0], der[i + 1][1], der[i][1]), False)
            P.cara((izq[i][1], der[i][1], der[i + 1][1], izq[i + 1][1]), False)
        zb = -.004
        for ci, (hz, (l0, l1), w) in enumerate(HIL):
            s = ci * .014 + (rng.uniform(.004, .012) if ci else 0); fin = tot - ci * .014
            while s < fin:
                l = rng.uniform(l0, l1)
                if not (ci == len(HIL) - 1 and rng.random() < .05):   # algún hueco arriba
                    x, y, zg, a = en(s + l / 2); hh = hz * rng.uniform(.9, 1.25)
                    M = Matrix.Translation((x, y, zg + zb + hh / 2)) @ Matrix.Rotation(a + rng.normal(0, .1), 4, 'Z') @ Matrix.Rotation(rng.normal(0, .06), 4, 'X')
                    piedra(P, M, (l * 1.5, w * rng.uniform(1.05, 1.2), hh * 1.3), rng, grises[int(rng.integers(len(grises)))], 6, (.66, .9), musgo=.35 if ci == 0 else 0, liquen=.25)
                s += l * rng.uniform(.86, .97)
            zb += hz * .95
        s = .028
        while s < tot - .028:   # remate: lajas paradas, un poco ladeadas
            t = rng.uniform(.009, .013); x, y, zg, a = en(s); hh = rng.uniform(.017, .023)
            M = Matrix.Translation((x, y, zg + zb + hh * .4)) @ Matrix.Rotation(a, 4, 'Z') @ Matrix.Rotation(rng.normal(0, .14), 4, 'Y')
            piedra(P, M, (t * 1.4, .036 * rng.uniform(.9, 1.05), hh), rng, grises[int(rng.integers(len(grises)))], 6, (.62, .88), musgo=.5, liquen=.4)
            s += t * rng.uniform(.85, 1.0)
        for _ in range(int(rng.integers(2, 5))):   # piedras caídas al pie
            x, y, zg, a = en(rng.uniform(0, tot)); d = rng.choice((-1, 1)) * rng.uniform(.03, .05)
            M = Matrix.Translation((x - d * math.sin(a), y + d * math.cos(a), zg + .003)) @ Matrix.Rotation(rng.uniform(0, 6.28), 4, 'Z')
            piedra(P, M, (rng.uniform(.016, .026), rng.uniform(.014, .02), rng.uniform(.01, .014)), rng, grises[0], musgo=.6)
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
