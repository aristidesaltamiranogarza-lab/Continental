# blender/colonos_props_t.py — Colonos M3: piezas de los terrenos nuevos (PROPT), mismo trato que colonos_props.py:
# color por vértice ('Col'), un material, origen en el pie, radio de loseta = 1, mirando a -y (la cámara del juego).
# Árbol redondo, molino, paca, horno de botella, ladrillos en tarima, adobes tendidos, cactus, aserradero, tocón, canaleta y pepitas.
import math
import numpy as np
from mathutils import Vector as V, Matrix
import colonos_props as PROP
from colonos_props import Pieza, lin, mezcla, caja, tronco, piedra

I4 = Matrix.Identity(4)
def T(p): return Matrix.Translation(V(p))
def RX(a): return Matrix.Rotation(a, 4, 'X')
def RY(a): return Matrix.Rotation(a, 4, 'Y')
def RZ(a): return Matrix.Rotation(a, 4, 'Z')

def torno(P, M, perfil, seg, colfn, tapa_arriba=True, tapa_abajo=True, liso=True, rib=0.):   # perfil [(r, z)]; colfn(i, z) -> color
    anillos = []
    for i, (r, z) in enumerate(perfil):
        A = []
        for k in range(seg):
            a = k * 2 * math.pi / seg; rr = r * (1 + (rib if k % 2 else -rib)); c = colfn(i, z) * (.82 if (rib and k % 2 == 0) else 1)
            A.append(P.vert(M @ V((rr * math.cos(a), rr * math.sin(a), z)), c))
        anillos.append(A)
    for A, B in zip(anillos, anillos[1:]): P.anillo_a_anillo(A, B, liso)
    if tapa_arriba: P.abanico(P.vert(M @ V((0, 0, perfil[-1][1])), colfn(len(perfil) - 1, perfil[-1][1])), anillos[-1], True, liso)
    if tapa_abajo: P.abanico(P.vert(M @ V((0, 0, perfil[0][1])), colfn(0, perfil[0][1])), anillos[0], False, liso)

def _base(d, p):   # matriz con x local a lo largo de d (en el plano xz), y local = y del mundo, z local = p
    return Matrix(((d.x, 0, p.x, 0), (d.y, 1, p.y, 0), (d.z, 0, p.z, 0), (0, 0, 0, 1)))

# ---------- árbol redondo: copa de grumos sobre una cáscara, tronco corto ----------
def arbol(nom, seed, verde='#3f6b2e', alto=.15, ancho=.06):
    rng = np.random.default_rng(seed); P = Pieza(nom)
    base = lin(verde) * (1 + rng.normal(0, .05, 3)); osc, cla = base * .32, mezcla(base, lin('#a9c46a'), .35)
    cor = lin('#4a3628'); inc = RX(rng.normal(0, .05)) @ RY(rng.normal(0, .05))
    tronco(P, inc, .009, .006, alto * .55, cor, rng=rng)
    for k in range(2):   # dos ramas que salen del tronco
        a = rng.uniform(0, 6.28); tronco(P, inc @ T((0, 0, alto * .38)) @ RZ(a) @ RY(.7), .004, .003, alto * .25, cor, rng=rng)
    cz = alto * .62; n = int(rng.integers(15, 21))
    for k in range(n):   # grumos repartidos en un elipsoide (más arriba y afuera), cada uno con su luz
        u = rng.uniform(-.5, 1); a = rng.uniform(0, 6.28); rr = math.sqrt(max(0, 1 - u * u)) * ancho * .62
        c = (rr * math.cos(a), rr * math.sin(a), cz + u * alto * .26); r = ancho * rng.uniform(.33, .46)
        def cf(nv, d, c=c): return mezcla(osc, cla, min(1, max(0, .42 + .55 * nv.z + (c[2] - cz) / (alto * .5) + 2.5 * d)))
        P.bola(c, r, (1, 1, .88), inc, cf, sub=2, ruido=lambda nv: float(rng.normal(0, .13)))
    return P.malla()

# ---------- molino de viento: torre de cal con zócalo de piedra, gorro de madera y cuatro aspas de lona ----------
def molino(nom, seed):
    rng = np.random.default_rng(seed); P = Pieza(nom)
    cal, piedra_, mad, lona, osc = lin('#e4d9c4'), lin('#958c7f'), lin('#5b4232'), lin('#ebe2cc'), lin('#33241a')
    perf = [(.052, 0), (.052, .022), (.048, .026), (.046, .032)] + [(.046 - .012 * t, .032 + .135 * t) for t in np.linspace(.1, 1, 9)] + [(.037, .168)]
    torno(P, I4, perf, 16, lambda i, z: piedra_ * (1 + .05 * (i % 2)) if z < .025 else cal * (.8 + .2 * min(1, z / .08)), liso=False)
    gorro = [(.041, .166), (.043, .176), (.039, .19), (.029, .204), (.014, .214), (.002, .218)]
    torno(P, I4, gorro, 16, lambda i, z: mad * (.75 + .35 * (z - .166) / .052), tapa_abajo=True)
    caja(P, T((0, -.046, .018)), (.019, .012, .034), osc); caja(P, T((0, -.047, .036)), (.025, .01, .004), mad)   # puerta y dintel
    for z, x in ((.075, .0), (.13, .0), (.1, .032)):                                                            # ventanitas
        a = math.atan2(-.046, x) if x else -math.pi / 2; r = .046 - .012 * (z - .032) / .135
        caja(P, T((r * math.cos(a), r * math.sin(a), z)) @ RZ(a), (.008, .01, .012), osc)
    hub = V((0, -.05, .184)); caja(P, T(hub + V((0, .012, 0))), (.008, .03, .008), mad)                       # eje
    t0 = rng.uniform(0, math.pi / 2) + math.radians(20)
    for i in range(4):
        th = t0 + i * math.pi / 2; d = V((math.cos(th), 0, math.sin(th))); p = V((-math.sin(th), 0, math.cos(th))); B = _base(d, p)
        caja(P, T(hub + d * .056) @ B, (.112, .004, .005), mad)                                                # vara
        caja(P, T(hub + d * .066 + p * .012 + V((0, .002, 0))) @ B, (.074, .0016, .02), lona)                  # lona
        for r in np.linspace(.032, .1, 5): caja(P, T(hub + d * r + p * .012 + V((0, -.0006, 0))) @ B, (.0025, .002, .024), mad)
        caja(P, T(hub + d * .066 + p * .0235) @ B, (.074, .002, .002), mad)                                    # orilla
    caja(P, T(hub + V((0, -.004, 0))), (.012, .006, .012), mad)
    return P.malla()

def paca(nom, seed):   # paca redonda acostada
    rng = np.random.default_rng(seed); P = Pieza(nom); r, h = .016, .026; c = lin('#d2ab55') * (1 + rng.normal(0, .05))
    tronco(P, T((-h / 2, 0, r * .92)) @ RY(math.pi / 2), r, r, h, c, punta=c * .78, seg=12, rng=rng)
    return P.malla()

# ---------- horno de ladrillo de botella, con leña al lado ----------
def horno(nom, seed):
    rng = np.random.default_rng(seed); P = Pieza(nom)
    lad, holl, mad = lin('#a84d31'), lin('#3a2b26'), lin('#6a4c34')
    key = [(.06, 0), (.062, .03), (.058, .06), (.048, .088), (.033, .112), (.022, .13), (.019, .158), (.023, .161), (.023, .168)]
    perf = []
    for (r0, z0), (r1, z1) in zip(key, key[1:]):
        for t in np.linspace(0, 1, 3, endpoint=False): perf.append((r0 + (r1 - r0) * t, z0 + (z1 - z0) * t))
    perf.append(key[-1]); perf.append((.017, .168)); perf.append((.017, .162))
    tonos = 1 + rng.normal(0, .05, len(perf))
    torno(P, I4, perf, 18, lambda i, z: mezcla(lad * tonos[i] * (.8 + .25 * min(1, z / .06)), holl, max(0, min(1, (z - .145) / .02))), tapa_arriba=True, liso=False)
    caja(P, T((0, -.058, .021)), (.026, .016, .04), holl); caja(P, T((0, -.061, .044)), (.034, .01, .007), lad * .8)   # boca y arco
    for k in range(3):   # leña apilada a la derecha
        for j in range(3 - k):
            tronco(P, T((.07 + (j - (2 - k) / 2) * .015, -.035, .007 + k * .013)) @ RX(-math.pi / 2), .007, .007, .05, mad * (1 + rng.normal(0, .08)), punta=lin('#c9a170'), rng=rng)
    return P.malla()

def ladrillos(nom, seed):   # tarima con ladrillos apilados, la capa de arriba suelta
    rng = np.random.default_rng(seed); P = Pieza(nom); a, b = lin('#b0553b'), lin('#97452f')
    caja(P, T((0, 0, .0035)), (.07, .046, .007), lin('#8a6a48'))
    for k in range(4): caja(P, T((0, 0, .011 + k * .0078)), (.066, .042, .0074), (a if k % 2 else b) * (1 + rng.normal(0, .04)))
    for i in range(6):
        for j in range(2):
            if rng.random() < .2: continue
            caja(P, T(((i - 2.5) * .011, (j - .5) * .021, .0425)), (.0102, .0198, .0072), a * (1 + rng.normal(0, .07)))
    return P.malla()

def tendido(nom, seed, filas=5, cols=9):   # adobes secándose en filas, en el piso de la cantera
    rng = np.random.default_rng(seed); P = Pieza(nom); c = lin('#c08257')
    for i in range(filas):
        for j in range(cols):
            if rng.random() < .1: continue
            caja(P, T(((j - (cols - 1) / 2) * .015, (i - (filas - 1) / 2) * .019, .002)) @ RZ(rng.normal(0, .06)), (.011, .0065, .004), c * (1 + rng.normal(0, .06)))
    return P.malla()

def monton(nom, seed, col='#9c4a30', r=.03):   # montón de barro
    rng = np.random.default_rng(seed); P = Pieza(nom); c = lin(col)
    P.bola((0, 0, -r * .35), r, (1, 1, .55), I4, lambda n, d: c * (.7 + .35 * n.z + 2 * d), sub=2, ruido=lambda n: float(rng.normal(0, .1)))
    return P.malla()

# ---------- cactus de columna con costillas y 1–2 brazos ----------
def cactus(nom, seed):
    rng = np.random.default_rng(seed); P = Pieza(nom); v, cla = lin('#557447'), lin('#8aa064')
    h = rng.uniform(.07, .1); r = .0105
    def cf(i, z, h=h): return mezcla(v * .7, cla, min(1, z / h) * .7)
    perf = [(r * .9, 0)] + [(r, h * t) for t in np.linspace(.1, .85, 6)] + [(r * .8, h * .94), (r * .45, h * .99), (.001, h)]
    torno(P, I4, perf, 12, cf, tapa_arriba=False, rib=.09)
    for k in range(int(rng.integers(1, 3))):
        a = rng.uniform(0, 6.28) if k == 0 else a + math.pi + rng.normal(0, .4); z0 = h * rng.uniform(.35, .55); ra = r * .7; L = rng.uniform(.012, .02)
        M = T((0, 0, z0)) @ RZ(a)
        tronco(P, M @ RY(math.pi / 2), ra, ra, r + L, v * .85, punta=v * .85, seg=10, rng=rng)
        h2 = rng.uniform(.022, .038)
        torno(P, M @ T((r + L, 0, -ra * .2)), [(ra, 0)] + [(ra, h2 * t) for t in (.5, .85)] + [(ra * .5, h2 * .98), (.001, h2)], 10, lambda i, z: cf(0, z0 + z), tapa_arriba=False, tapa_abajo=False, rib=.09)
    return P.malla()

# ---------- aserradero: cobertizo de dos aguas, banco con tronco, troncos apilados y tablas ----------
def aserradero(nom, seed):
    rng = np.random.default_rng(seed); P = Pieza(nom)
    mad, tech, cor, cort = lin('#7c5c40'), lin('#5c4433'), lin('#4c3727'), lin('#d2ab76')
    for x in (-.045, .045):
        for y in (-.03, .03): caja(P, T((x, y, .028)), (.006, .006, .056), mad, rng, .0006)
    caja(P, T((0, 0, .057)), (.1, .006, .006), mad)
    for s in (-1, 1):
        caja(P, T((0, s * .019, .064)) @ RX(-s * math.radians(28)), (.112, .044, .004), tech)
        for k in range(7): caja(P, T(((k - 3) * .016, s * .019, .0665)) @ RX(-s * math.radians(28)), (.002, .044, .0015), tech * .7)
    caja(P, T((0, 0, .009)), (.07, .016, .018), mad * .9)                                         # banco
    tronco(P, T((-.033, 0, .026)) @ RY(math.pi / 2), .008, .008, .066, cor, punta=cort, rng=rng)  # tronco en el banco
    for k in range(3):                                                                           # troncos apilados a la derecha
        for j in range(3 - k):
            tronco(P, T((.08 + (j - (2 - k) / 2) * .017, -.036, .008 + k * .014)) @ RX(-math.pi / 2), .008, .008, .072, cor * (1 + rng.normal(0, .08)), punta=cort, rng=rng)
    for k in range(4): caja(P, T((-.075, .0, .002 + k * .0035)) @ RZ(rng.normal(0, .05)), (.016, .07, .003), cort * .85 * (1 + rng.normal(0, .05)))   # tablas
    return P.malla()

def tocon(nom, seed):
    rng = np.random.default_rng(seed); P = Pieza(nom)
    tronco(P, T((0, 0, -.004)), .009, .008, .013, lin('#4c3727'), punta=lin('#cfa472'), seg=8, rng=rng); return P.malla()

# ---------- oro: canaleta de madera sobre patas (las alturas del suelo las da el esparcido) y pepitas ----------
def canaleta(nom, p0, p1, zs, seed=3):   # p0 -> p1 en el mundo (x, y, z del fondo), zs: suelo bajo cada par de patas
    rng = np.random.default_rng(seed); P = Pieza(nom); mad = lin('#7a5a3e')
    a, b = V(p0), V(p1); d = (b - a); L = d.length; u = d.normalized()
    ang = math.atan2(u.y, u.x); inc = math.asin(max(-1, min(1, u.z)))
    M = T(a) @ RZ(ang) @ RY(-inc)
    caja(P, M @ T((L / 2, 0, 0)), (L, .022, .003), mad)
    for s in (-1, 1): caja(P, M @ T((L / 2, s * .0115, .006)), (L, .003, .014), mad * .9)
    for k in range(6): caja(P, M @ T((L * (k + 1) / 7, 0, .0025)), (.003, .02, .003), mad * .75)
    for k, zg in enumerate(zs):
        t = (k + .5) / len(zs); p = a + d * t
        for s in (-1, 1):
            q = p + V((-u.y, u.x, 0)).normalized() * s * .012; h = p.z - zg
            if h > .002: caja(P, T((q.x, q.y, zg + h / 2 - .003)), (.004, .004, h + .006), mad * .8)
    return P.malla()

def pepitas(nom, seed, n=5):
    rng = np.random.default_rng(seed); P = Pieza(nom)
    for k in range(n):
        a, r = rng.uniform(0, 6.28), rng.uniform(0, .014); s = rng.uniform(.006, .011)
        piedra(P, T((r * math.cos(a), r * math.sin(a), s * .25)), (s, s * .8, s * .6), rng, '#d8ac34', ncortes=5, hondo=(.55, .8))
    return P.malla()

# ---------- trigo en 3D: matas de 4 tallos con espiga, en hileras sobre los surcos (una malla por loseta, armada con numpy) ----------
def _mata_trigo(rng, tallos=6, ligero=False):   # ligero: sin tallos (para el GLB del juego)
    V, W, F = [], [], []
    for k in range(tallos):
        b = np.array([rng.normal(0, .003), rng.normal(0, .003), 0.]); a = rng.uniform(0, 6.28); inc = rng.uniform(.1, .38)
        dr = np.array([math.sin(inc) * math.cos(a), math.sin(inc) * math.sin(a), math.cos(inc)]); h = rng.uniform(.8, 1.05)
        h *= .03; top = b + dr * h * .72   # medidas reales a un alto de referencia de .03 (trigo() escala por alto/.03)
        n = len(V)
        for j in range(0 if ligero else 3):   # tallo: prisma triangular delgado
            aa = j * 2.094; o = np.array([math.cos(aa), math.sin(aa), 0])
            V.append(b + o * .0013); W.append(0.); V.append(top + o * .0008); W.append(.55)
        for j in range(0 if ligero else 3):
            j1 = (j + 1) % 3; F += [(n + 2 * j, n + 2 * j1, n + 2 * j1 + 1), (n + 2 * j, n + 2 * j1 + 1, n + 2 * j + 1)]
        m = len(V); mid = top + dr * h * .15; tip = top + dr * h * .36   # espiga: rombo alargado
        V.append(top); W.append(.7)
        for j in range(4):
            aa = j * 1.571 + a; o = np.array([math.cos(aa), math.sin(aa), 0]) * .0033; V.append(mid + o); W.append(1.)
        V.append(tip); W.append(.95)
        for j in range(4):
            j1 = (j + 1) % 4; F += [(m, m + 1 + j1, m + 1 + j), (m + 5, m + 1 + j, m + 1 + j1)]
    return np.array(V), np.array(W), np.array(F)

def trigo(nom, P, tono, alto, seed=1, ligero=False):   # P (N, 3) puntos en el mundo, tono (N, 3) multiplicador, alto (N,)
    import bpy
    rng = np.random.default_rng(seed); vari = [_mata_trigo(rng, 4, True) if ligero else _mata_trigo(rng) for _ in range(5)]
    oscS, claS = np.array(lin('#7a5a22')), np.array(lin('#f0cf6a'))
    VV, CC, FF, n0 = [], [], [], 0
    elige = rng.integers(0, len(vari), len(P)); giro = rng.uniform(0, 6.28, len(P)); jit = 1 + rng.normal(0, .06, len(P))
    for vi, (V, W, F) in enumerate(vari):
        sel = np.flatnonzero(elige == vi)
        if not len(sel): continue
        c, s = np.cos(giro[sel]), np.sin(giro[sel])
        X = V[None, :, 0] * c[:, None] - V[None, :, 1] * s[:, None]; Y = V[None, :, 0] * s[:, None] + V[None, :, 1] * c[:, None]
        A = alto[sel][:, None] / .03
        pts = np.stack([X * A + P[sel, 0, None], Y * A + P[sel, 1, None], V[None, :, 2] * A + P[sel, 2, None]], -1).reshape(-1, 3)
        col = (oscS[None, None] * (1 - W[None, :, None]) + claS[None, None] * W[None, :, None]) * (tono[sel] * jit[sel, None])[:, None, :]
        VV.append(pts); CC.append(col.reshape(-1, 3))
        FF.append((F[None] + (np.arange(len(sel)) * len(V))[:, None, None] + n0).reshape(-1, 3)); n0 += len(sel) * len(V)
    V, C, F = np.concatenate(VV), np.concatenate(CC), np.concatenate(FF)
    me = bpy.data.meshes.new(nom); me.vertices.add(len(V)); me.vertices.foreach_set('co', V.ravel())
    me.loops.add(len(F) * 3); me.loops.foreach_set('vertex_index', F.ravel())
    me.polygons.add(len(F)); me.polygons.foreach_set('loop_start', np.arange(0, len(F) * 3, 3)); me.polygons.foreach_set('loop_total', np.full(len(F), 3))
    me.update(); me.validate()
    ca = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); ca.data.foreach_set('color', np.c_[C, np.ones(len(C))].ravel())
    me.materials.append(PROP.material()); return me
