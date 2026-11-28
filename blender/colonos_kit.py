# blender/colonos_kit.py — Colonos 3D, fase A (COLONOS_3D.md): vista previa del kit de la isla.
# 7 terrenos (uno de cada tipo) como bloques altos que salen del mar, mar con espuma, un puerto, poblado, ciudad, caminos, ladrón y fichas.
# Unidades del juego: un terreno = radio 1, hexágonos con punta arriba (COLD.geo); Blender x = x, y = -y de COLD (la cámara del juego mira desde +z).
#   blender -b --factory-startup --python blender/colonos_kit.py -- vista [eevee|cycles] [solo=juego,cerca_bosque,...]   -> blender/colonos_vista/*.png
#   blender --factory-startup --python blender/colonos_kit.py -- ver                                                    (abre la escena armada)
import bpy, bmesh, math, os, sys, random
from mathutils import Matrix, Vector as V

DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) if '__file__' in globals() else os.getcwd()
OUT = os.path.join(DIR, 'blender', 'colonos_vista')
SQ3 = math.sqrt(3)
PCOL = ['#2F6DB5', '#C8382E', '#EFE6D2', '#E07B22', '#7D52B8', '#3B2F2A']   # colonos_data.js

# ---------- materiales ----------
def lin(h):
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple((x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4) for x in c) + (1,)

MATS = {}
def _bsdf(m):
    try: m.use_nodes = True
    except Exception: pass
    nt = m.node_tree; b = next((n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'), None)
    if not b:
        b = nt.nodes.new('ShaderNodeBsdfPrincipled'); out = next(n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL')
        nt.links.new(b.outputs[0], out.inputs[0])
    return b
def mat(n, h, rough=.92, spec=.15):
    if n in MATS: return MATS[n]
    m = bpy.data.materials.new('co_' + n); b = _bsdf(m)
    b.inputs['Base Color'].default_value = lin(h); b.inputs['Roughness'].default_value = rough
    for k in ('Specular IOR Level', 'Specular'):
        if k in b.inputs: b.inputs[k].default_value = spec; break
    m.diffuse_color = lin(h); MATS[n] = m; return m

# ---------- mallas: varias primitivas juntas en un objeto ----------
def T(p): return Matrix.Translation(V(p))
def RZ(a): return Matrix.Rotation(a, 4, 'Z')
def RX(a): return Matrix.Rotation(a, 4, 'X')
def RY(a): return Matrix.Rotation(a, 4, 'Y')
def S(x, y, z): return Matrix.Diagonal((x, y, z, 1))

class Malla:
    def __init__(s, n): s.n = n; s.bm = bmesh.new(); s.mats = []
    def mi(s, m):
        if m not in s.mats: s.mats.append(m)
        return s.mats.index(m)
    def _tag(s, vs, m, suave):
        i = s.mi(m)
        for f in {f for v in vs for f in v.link_faces}: f.material_index = i; f.smooth = suave
    def v(s, p): return s.bm.verts.new(p)
    def cara(s, vs, m, suave=False):
        f = s.bm.faces.new(vs); f.material_index = s.mi(m); f.smooth = suave; return f
    def cil(s, m, base, r1, r2, h, seg=10, rot=None, suave=False):
        M = T(base) @ (rot or Matrix.Identity(4)) @ T((0, 0, h / 2))
        r = bmesh.ops.create_cone(s.bm, cap_ends=True, cap_tris=False, segments=seg, radius1=r1, radius2=r2, depth=h, matrix=M)
        s._tag(r['verts'], m, suave)
    def bola(s, m, c, r, esc=(1, 1, 1), sub=2, rz=0, suave=True):
        res = bmesh.ops.create_icosphere(s.bm, subdivisions=sub, radius=r, matrix=T(c) @ RZ(rz) @ S(*esc))
        s._tag(res['verts'], m, suave)
    def caja(s, m, c, tam, rz=0, rot=None):
        res = bmesh.ops.create_cube(s.bm, size=1, matrix=T(c) @ RZ(rz) @ (rot or Matrix.Identity(4)) @ S(*tam))
        s._tag(res['verts'], m, False)
    def techo(s, m, c, w, d, h, rz=0):   # prisma de dos aguas, base en c, cumbrera a lo largo de x local
        M = T(c) @ RZ(rz); P = [M @ V(p) for p in ((-w/2, -d/2, 0), (w/2, -d/2, 0), (w/2, d/2, 0), (-w/2, d/2, 0), (-w/2, 0, h), (w/2, 0, h))]
        a, b, cc, dd, e, f = [s.v(p) for p in P]
        for q in ((a, b, f, e), (cc, dd, e, f), (b, cc, f), (dd, a, e), (dd, cc, b, a)): s.cara(q, m)
    def obj(s, col, bisel=0):
        bmesh.ops.recalc_face_normals(s.bm, faces=s.bm.faces[:])
        me = bpy.data.meshes.new(s.n); s.bm.to_mesh(me); s.bm.free()
        for m in s.mats: me.materials.append(m)
        o = bpy.data.objects.new(s.n, me); col.objects.link(o)
        if bisel:
            b = o.modifiers.new('bisel', 'BEVEL'); b.width = bisel; b.segments = 3; b.limit_method = 'ANGLE'
        return o

# ---------- isla de prueba: centro + 6 vecinos, uno de cada terreno ----------
# axial (q, r) como COLD.geo; centro de datos x = √3(q + r/2), y = 1.5 r  ->  Blender (x, -y)
ISLA = [((0, 0), 'desierto'), ((1, 0), 'campo'), ((1, -1), 'bosque'), ((0, -1), 'monte'),
        ((-1, 0), 'cerro'), ((-1, 1), 'oro'), ((0, 1), 'pasto')]
ALTO = {'campo': .42, 'desierto': .44, 'oro': .46, 'pasto': .46, 'bosque': .5, 'cerro': .54, 'monte': .6}   # alto del pasto sobre el mar
CIMA = {'bosque': '#4f8a3c', 'cerro': '#8f9a4a', 'pasto': '#86c255', 'campo': '#d8b24c', 'monte': '#8d9488', 'desierto': '#e3c98c', 'oro': '#6fa64c'}
ORILLA = {'bosque': '#3e6e30', 'cerro': '#6f7a38', 'pasto': '#69a043', 'campo': '#b8923a', 'monte': '#6f766b', 'desierto': '#c9ab6c', 'oro': '#558a3c'}
ROCA = {'bosque': ('#8a7866', '#a18c74', '#76665a', '#b09a80'), 'cerro': ('#9a6a4c', '#b07c58', '#87573e', '#bf8d66'),
        'pasto': ('#8a7f70', '#a3957f', '#776d61', '#b3a58c'), 'campo': ('#9c8468', '#b39a78', '#86705a', '#c2a985'),
        'monte': ('#7c7c78', '#959490', '#6a6a67', '#a6a5a0'), 'desierto': ('#b9946a', '#cda77a', '#a5825c', '#d9b98b'),
        'oro': ('#8a7a62', '#a28f72', '#776955', '#b5a07e')}
FICHA = {'campo': 8, 'bosque': 11, 'monte': 5, 'cerro': 6, 'oro': 10, 'pasto': 4}

def centro(q, r): return (SQ3 * (q + r / 2), -1.5 * r)
HEX = {t: centro(*qr) for qr, t in ISLA}
def unit(a): return (math.cos(a), math.sin(a))
def esquina(c, k, r=1.0): a = math.radians(60 * k - 30); return (c[0] + r * math.cos(a), c[1] + r * math.sin(a))
def en_isla(p): return any(math.hypot(p[0] - c[0], p[1] - c[1]) < .1 for c in HEX.values())
def alto_en(p):   # alto de un vértice u orilla: el terreno más alto que lo toca
    return max([ALTO[t] for t, c in HEX.items() if math.hypot(p[0] - c[0], p[1] - c[1]) < 1.01] or [.3])

def perim(k):   # perímetro del hexágono unitario, 6k puntos
    P = []
    for c in range(6):
        a, b = unit(math.radians(60 * c - 30)), unit(math.radians(60 * c + 30))
        for i in range(k): t = i / k; P.append((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t))
    return P

def bloque(M, c, t, rng):
    """Bloque de tierra: acantilado en 4 capas de roca (cada una se mete un poco, deja repisa) y borde de pasto que sobresale."""
    top = ALTO[t]; U = perim(8); N = len(U); roca = [mat('roca_%s_%d' % (t, i), h) for i, h in enumerate(ROCA[t])]
    mtop = mat('cima_' + t, CIMA[t]); mlado = mat('orilla_' + t, ORILLA[t])
    def ruido(A):
        ph = [rng.uniform(0, 6.3) for _ in range(3)]
        return [A * (.5 * math.sin(6.283 * 3 * i / N + ph[0]) + .3 * math.sin(6.283 * 7 * i / N + ph[1]) + .2 * math.sin(6.283 * 13 * i / N + ph[2])) for i in range(N)]
    def anillo(r, z, J): return [M.v((c[0] + U[i][0] * r * (1 + J[i]), c[1] + U[i][1] * r * (1 + J[i]), z)) for i in range(N)]
    def unir(A, B, m):
        for i in range(N): M.cara((A[i], A[(i + 1) % N], B[(i + 1) % N], B[i]), m)
    z0, zt, nb = -.38, top - .075, 4; h = (zt - z0) / nb; prev = None
    for b in range(nb):
        J = ruido(.03); r = .875 + .006 * b
        Bo = anillo(r, z0 + b * h, J); To = anillo(r + .02, z0 + (b + 1) * h, J); m = roca[b % 4]
        if prev: unir(prev, Bo, m)        # repisa entre capas
        unir(Bo, To, m); prev = To
    Jl = ruido(.008); L0 = anillo(.985, zt, Jl); L1 = anillo(.985, top, Jl)
    unir(prev, L0, mlado); unir(L0, L1, mlado)
    cen = M.v((c[0], c[1], top + .012))
    for i in range(N): M.cara((cen, L1[i], L1[(i + 1) % N]), mtop)
    # zócalo de roca mojada al ras del agua: une los bloques por abajo y hace la playa de piedra
    mz = mat('zocalo', '#5f5850'); Z0 = [M.v((c[0] + U[i][0], c[1] + U[i][1], -.4)) for i in range(N)]
    Z1 = [M.v((c[0] + U[i][0], c[1] + U[i][1], -.02)) for i in range(N)]; unir(Z0, Z1, mz)
    cz = M.v((c[0], c[1], -.02))
    for i in range(N): M.cara((cz, Z1[i], Z1[(i + 1) % N]), mz)

# ---------- escenas por terreno (dejan libre el centro para la ficha y la orilla para piezas) ----------
def sitio(c, ang, rad): a = math.radians(ang); return (c[0] + rad * math.cos(a), c[1] + rad * math.sin(a))
def lugares(rng, n, rmin=.4, rmax=.72, evita=(), sep=.13):
    P = []; k = 0
    while len(P) < n and k < 900:
        k += 1; a = rng.uniform(0, 360); r = math.sqrt(rng.uniform(rmin * rmin, rmax * rmax))
        if any(abs((a - e0 + 180) % 360 - 180) < e1 for e0, e1 in evita): continue
        p = (r * math.cos(math.radians(a)), r * math.sin(math.radians(a)))
        if all(math.hypot(p[0] - q[0], p[1] - q[1]) > sep for q in P): P.append(p)
    return P

def pino(M, p, z, k=1.0):
    tr, ho = mat('tronco', '#6b4a32'), mat('pino', '#2f5e36'); ho2 = mat('pino2', '#3b7040')
    M.cil(tr, (p[0], p[1], z), .022 * k, .02 * k, .07 * k, seg=6)
    for i, (r, hh) in enumerate(((.105, .13), (.082, .12), (.056, .11))):
        M.cil(ho if i % 2 == 0 else ho2, (p[0], p[1], z + (.05 + .065 * i) * k), r * k, .006 * k, hh * k, seg=8)
def arbol(M, p, z, k=1.0):
    M.cil(mat('tronco', '#6b4a32'), (p[0], p[1], z), .022 * k, .018 * k, .09 * k, seg=6)
    M.bola(mat('copa', '#5a9640'), (p[0], p[1], z + .14 * k), .085 * k, (1, 1, .95), sub=2)
def mata(M, p, z, k=1.0, col='#4f8a3c'): M.bola(mat('mata' + col, col), (p[0], p[1], z + .025 * k), .045 * k, (1.2, 1, .7), sub=1)
def piedra(M, p, z, r, rng, col='#8f8a80'):
    M.bola(mat('piedra' + col, col), (p[0], p[1], z + r * .35), r, (rng.uniform(.9, 1.4), rng.uniform(.8, 1.1), rng.uniform(.6, .9)), sub=1, rz=rng.uniform(0, 6), suave=False)

def t_bosque(M, c, z, rng):
    for i, p in enumerate(lugares(rng, 15, evita=((230, 38),), sep=.12)):
        q = (c[0] + p[0], c[1] + p[1]); k = rng.uniform(.8, 1.2)
        (arbol if i % 4 == 3 else pino)(M, q, z, k)
    s = sitio(c, 230, .56); mad = mat('madera', '#9a6a3f'); tj = mat('teja', '#7d4630')   # aserradero y troncos cortados
    M.caja(mad, (s[0], s[1], z + .05), (.2, .13, .1), rz=.5); M.techo(tj, (s[0], s[1], z + .1), .23, .16, .07, rz=.5)
    for i in range(3):
        b = sitio(c, 252 + i * 2, .48 + .03 * (i % 2))
        M.cil(mat('tronco_c', '#b07a4a'), (b[0] + .07, b[1] - .02, z + .025 + .04 * (i == 2)), .022, .022, .16, seg=8, rot=RZ(.3) @ RY(math.pi / 2))

def t_cerro(M, c, z, rng):
    barros = [mat('barro%d' % i, h) for i, h in enumerate(('#a86a45', '#b97d55', '#9c5d3d'))]
    s = sitio(c, 120, .5)
    for i, r in enumerate((.27, .2, .13)):     # terrazas de barro
        M.cil(barros[i], (s[0] + .02 * i, s[1] + .02 * i, z + .06 * i), r, r - .015, .065, seg=12)
    h = sitio(c, -40, .52); lad = mat('ladrillo', '#a9452c')       # horno de ladrillo con chimenea
    M.bola(lad, (h[0], h[1], z), .11, (1, 1, .85), sub=2)
    M.cil(mat('chimenea', '#5a3a2c'), (h[0] + .05, h[1] + .04, z + .05), .022, .02, .12, seg=8)
    M.caja(mat('boca', '#2a1a14'), (h[0], h[1] - .1, z + .035), (.06, .03, .05))
    for i in range(6):                      # ladrillos apilados
        b = sitio(c, -100, .5); M.caja(mat('ladrillo2', '#c45a3a'), (b[0] + (i % 3) * .045 - .045, b[1], z + .015 + .03 * (i // 3)), (.04, .07, .028))
    for p in lugares(rng, 4, evita=((120, 45), (-40, 35), (-100, 25))): mata(M, (c[0] + p[0], c[1] + p[1]), z, rng.uniform(.8, 1.2), '#6f8a3a')

def oveja(M, p, z, ang):
    lana, neg = mat('lana', '#f2efe6'), mat('cara_oveja', '#3a3330'); f = unit(ang)
    M.bola(lana, (p[0], p[1], z + .07), .055, (1.35, 1, .95), rz=ang, sub=2)
    M.bola(neg, (p[0] + f[0] * .075, p[1] + f[1] * .075, z + .085), .027, (1.2, .9, 1), rz=ang, sub=1)
    for dx, dy in ((.035, .025), (.035, -.025), (-.035, .025), (-.035, -.025)):
        x = p[0] + f[0] * dx - f[1] * dy; y = p[1] + f[1] * dx + f[0] * dy; M.cil(neg, (x, y, z), .01, .01, .04, seg=5)

def t_pasto(M, c, z, rng):
    for p in lugares(rng, 5, evita=((200, 45),), sep=.17): oveja(M, (c[0] + p[0], c[1] + p[1]), z, rng.uniform(0, 6.28))
    for i in range(16):                     # cerca de piedra en arco
        a = 160 + i * 5.5; q = sitio(c, a, .7); piedra(M, q, z, .028, rng, '#a29c90')
    for p in lugares(rng, 3, rmin=.45, evita=((200, 45),), sep=.2): mata(M, (c[0] + p[0], c[1] + p[1]), z, 1.1, '#5a9a42')

def t_campo(M, c, z, rng):
    sur, sur2 = mat('surco', '#e6c35a'), mat('surco2', '#b8913a'); a = math.radians(25); d, n = unit(a), unit(a + math.pi / 2)
    for j in range(-7, 8):                   # surcos: tiras que esquivan la ficha y la orilla
        o = j * .095; xs = [x / 50 for x in range(-40, 41)]; seg = []
        for x in xs + [9]:
            p = (d[0] * x + n[0] * o, d[1] * x + n[1] * o); r = math.hypot(*p); ok = x != 9 and .34 < r < .72
            if ok: seg.append(p)
            elif len(seg) > 2:
                p0, p1 = seg[0], seg[-1]; L = math.hypot(p1[0] - p0[0], p1[1] - p0[1])
                M.caja(sur if j % 2 else sur2, (c[0] + (p0[0] + p1[0]) / 2, c[1] + (p0[1] + p1[1]) / 2, z + .012), (L, .045, .024), rz=a); seg = []
            else: seg = []
    m = sitio(c, 110, .56); bl, tj = mat('molino', '#efe6d2'), mat('teja', '#7d4630')   # molino
    M.cil(bl, (m[0], m[1], z), .075, .052, .26, seg=12); M.cil(tj, (m[0], m[1], z + .26), .065, .005, .08, seg=12)
    hub = (m[0], m[1] - .065, z + .25)
    for k in range(4):
        M.caja(mat('aspa', '#d9cbb0'), hub, (.024, .006, .22), rot=RY(math.radians(20 + 90 * k)) @ T((0, 0, .11)))
    for i in range(3):                       # pacas
        b = sitio(c, -60 + i * 14, .55); M.cil(mat('paca', '#e0bb5c'), (b[0], b[1], z + .04), .04, .04, .07, seg=12, rot=RZ(i) @ RX(math.pi / 2) @ T((0, 0, -.035)))

def t_monte(M, c, z, rng):
    gr, nv = mat('pena', '#7d8079'), mat('nieve', '#f3f5f6')
    for ang, rad, r, h in ((95, .52, .3, .72), (150, .56, .24, .5), (35, .56, .22, .42)):   # picos con nieve
        p = sitio(c, ang, rad); M.cil(gr, (p[0], p[1], z - .02), r, .01, h, seg=7)
        M.cil(nv, (p[0], p[1], z - .02 + h * .6), r * .43, .008, h * .41, seg=7)
    s = sitio(c, -30, .55); M.bola(gr, (s[0], s[1], z), .15, (1.25, 1, .9), sub=1, suave=False)     # mina: boca hacia la cámara, vía hacia la izquierda
    bo = (s[0], s[1] - .125); M.caja(mat('mina', '#1d1a18'), (bo[0], bo[1], z + .05), (.09, .03, .1))
    M.caja(mat('marco', '#7a5434'), (bo[0], bo[1] - .012, z + .102), (.12, .03, .018))
    for i in range(5): M.caja(mat('durmiente', '#6b4a32'), (bo[0] - .05 * i, bo[1] - .05, z + .006), (.018, .07, .012))
    for sg in (-1, 1): M.caja(mat('riel', '#4a4a4c'), (bo[0] - .1, bo[1] - .05 + .022 * sg, z + .016), (.24, .008, .008))
    M.caja(mat('carrito', '#7a4b2a'), (bo[0] - .16, bo[1] - .05, z + .045), (.08, .055, .04))
    M.bola(mat('mineral', '#5f6672'), (bo[0] - .16, bo[1] - .05, z + .07), .03, (1.3, 1, .7), sub=1, suave=False)
    for p in lugares(rng, 4, evita=((95, 30), (150, 25), (35, 25), (-30, 35), (-70, 25))): piedra(M, (c[0] + p[0], c[1] + p[1]), z, .035, rng, '#8f928a')

def t_desierto(M, c, z, rng):
    for ang, rad in ((60, .55), (190, .55), (-70, .52)):
        p = sitio(c, ang, rad); M.bola(mat('duna', '#e6cc90'), (p[0], p[1], z - .01), .2, (1.6, 1, .55), rz=math.radians(ang + 90), sub=2)
    for p in lugares(rng, 3, evita=((60, 30), (190, 30), (-70, 30))): piedra(M, (c[0] + p[0], c[1] + p[1]), z, .04, rng, '#b88a5a')
    cv = mat('cactus', '#5f8a4a')
    for ang in (130, 0, -130):
        p = sitio(c, ang, .62); M.cil(cv, (p[0], p[1], z), .024, .02, .17, seg=8, suave=True)
        M.cil(cv, (p[0], p[1], z + .08), .014, .014, .05, seg=6, rot=RY(math.pi / 2), suave=True)
        M.cil(cv, (p[0] + .05, p[1], z + .075), .013, .011, .06, seg=6, suave=True)

def t_oro(M, c, z, rng):
    rio, pep = mat('rio', '#5ec4d6', rough=.5), mat('pepita', '#e3b43a', rough=.6)
    pts = [sitio(c, a, .5 + .06 * math.sin(math.radians(a * 3))) for a in range(-150, 31, 6)]   # río en arco que rodea la ficha
    orl = []
    for i, p in enumerate(pts):        # una sola tira continua, más ancha a la mitad
        q = pts[min(i + 1, len(pts) - 1)]; o = pts[max(i - 1, 0)]; d = (q[0] - o[0], q[1] - o[1]); L = math.hypot(*d) or 1
        w = .035 + .02 * math.sin(math.pi * i / (len(pts) - 1)); n = (-d[1] / L * w, d[0] / L * w)
        orl.append((M.v((p[0] + n[0], p[1] + n[1], z + .006)), M.v((p[0] - n[0], p[1] - n[1], z + .006))))
    for (a, b), (cc, dd) in zip(orl, orl[1:]): M.cara((a, b, dd, cc), rio)
    for i in range(9):
        a = rng.uniform(-150, 30); q = sitio(c, a, .5 + rng.choice((-.07, .07))); M.bola(pep, (q[0], q[1], z + .012), .022, (1.2, 1, .8), sub=1, suave=False)
    s = sitio(c, -60, .5); M.caja(mat('madera', '#9a6a3f'), (s[0], s[1], z + .03), (.16, .05, .03), rz=math.radians(30))   # canaleta
    for p in lugares(rng, 5, rmin=.45, evita=((-60, 100),), sep=.17): (arbol if rng.random() < .6 else mata)(M, (c[0] + p[0], c[1] + p[1]), z, rng.uniform(.8, 1.1))

ESCENA = {'bosque': t_bosque, 'cerro': t_cerro, 'pasto': t_pasto, 'campo': t_campo, 'monte': t_monte, 'desierto': t_desierto, 'oro': t_oro}

# ---------- mar, espuma, puerto ----------
def mar(col):
    me = bpy.data.meshes.new('co_mar'); vs = [(0, 0, 0)]; fs = []; R, nr, ns = 4.3, 70, 160
    for i in range(1, nr + 1):
        r = R * i / nr
        for j in range(ns): a = 6.2832 * j / ns; vs.append((r * math.cos(a), r * math.sin(a), 0))
    for j in range(ns): fs.append((0, 1 + j, 1 + (j + 1) % ns))
    for i in range(1, nr):
        b0, b1 = 1 + (i - 1) * ns, 1 + i * ns
        for j in range(ns): fs.append((b0 + j, b0 + (j + 1) % ns, b1 + (j + 1) % ns, b1 + j))
    me.from_pydata(vs, [], fs)
    ca = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); bajo, hondo, med = lin('#45bdb3'), lin('#145a7c'), lin('#1f8ea6')
    for i, (x, y, z) in enumerate(vs):
        d = max(0, min(math.hypot(x - c[0], y - c[1]) for c in HEX.values()) - .95)
        t = min(1, d / 1.7) ** .8; a, b, u = (bajo, med, t * 2) if t < .5 else (med, hondo, t * 2 - 1)
        ca.data[i].color = tuple(a[k] + (b[k] - a[k]) * u for k in range(3)) + (1,)
    m = bpy.data.materials.new('co_agua'); b = _bsdf(m); nt = m.node_tree
    vc = nt.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'Col'; nt.links.new(vc.outputs[0], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = .35
    me.materials.append(m); o = bpy.data.objects.new('co_mar', me); col.objects.link(o)
    M = Malla('co_marco'); U = [unit(6.2832 * j / 96) for j in range(96)]; mw = mat('marco_mesa', '#6e4a2e')   # orilla de madera del mar
    A = [M.v((4.3 * x, 4.3 * y, .03)) for x, y in U]; B = [M.v((4.55 * x, 4.55 * y, .03)) for x, y in U]
    C = [M.v((4.55 * x, 4.55 * y, -.12)) for x, y in U]; D = [M.v((4.3 * x, 4.3 * y, -.12)) for x, y in U]
    for j in range(96):
        k = (j + 1) % 96
        for P, Q in ((A, B), (B, C), (D, A)): M.cara((P[j], P[k], Q[k], Q[j]), mw)
    M.obj(col)
    ms = Malla('co_mesa'); ms.caja(mat('mesa', '#3f5a3a'), (0, 0, -.16), (30, 30, .08)); ms.obj(col)   # fieltro de la mesa

def espuma(M, rng):
    fm = mat('espuma', '#e4f6f2', rough=.95)
    for t, c in HEX.items():
        for k in range(6):
            a = math.radians(60 * k); nb = (c[0] + SQ3 * math.cos(a), c[1] + SQ3 * math.sin(a))
            if en_isla(nb): continue
            e0, e1 = esquina((0, 0), k), esquina((0, 0), k + 1); n = 14
            def onda(p, f, A): g = math.atan2(c[1] + p[1], c[0] + p[0]); return A * math.sin(g * f + k)
            P = [(e0[0] + (e1[0] - e0[0]) * i / n, e0[1] + (e1[1] - e0[1]) * i / n) for i in range(n + 1)]
            for i in range(n):           # espuma pegada al acantilado, orilla de afuera ondulada
                q = [M.v((c[0] + p[0] * rr, c[1] + p[1] * rr, .006)) for p, rr in ((P[i], .86), (P[i + 1], .86), (P[i + 1], .985 + onda(P[i + 1], 9, .03)), (P[i], .985 + onda(P[i], 9, .03)))]
                M.cara(q, fm)
                if rng.random() < .22:    # segunda línea suelta, delgada
                    r = 1.08 + rng.uniform(0, .1)
                    q = [M.v((c[0] + p[0] * rr, c[1] + p[1] * rr, .004)) for p, rr in ((P[i], r), (P[i + 1], r), (P[i + 1], r + .025), (P[i], r + .025))]
                    M.cara(q, fm)

def puerto(col, t='pasto', k=-1, tasa='2:1'):
    c = HEX[t]; a = math.radians(60 * k); u = unit(a); tg = (-u[1], u[0]); M = Malla('co_puerto')
    mad, mo, pos = mat('muelle', '#a87a4e'), mat('muelle2', '#8c6340'), mat('poste', '#5e4029')
    for i in range(9):                       # muelle de tablas sobre postes
        r = .9 + i * .075; p = (c[0] + u[0] * r, c[1] + u[1] * r)
        M.caja(mad if i % 2 else mo, (p[0], p[1], .085), (.07, .2, .022), rz=a)
    for i in (2, 5, 8):
        for s in (-1, 1):
            r = .9 + i * .075; p = (c[0] + u[0] * r + tg[0] * .09 * s, c[1] + u[1] * r + tg[1] * .09 * s); M.cil(pos, (p[0], p[1], -.1), .018, .018, .21, seg=8)
    b = (c[0] + u[0] * 1.32 + tg[0] * .3, c[1] + u[1] * 1.32 + tg[1] * .3)    # barco
    M.bola(mat('casco', '#7a4a2c'), (b[0], b[1], .02), .1, (2.1, .85, .6), rz=a + math.pi / 2, sub=2)
    M.caja(mat('cubierta', '#c09a6a'), (b[0], b[1], .055), (.3, .1, .015), rz=a + math.pi / 2)
    M.cil(pos, (b[0], b[1], .06), .01, .008, .3, seg=6)
    ve = mat('vela', '#efe6d2'); vz = [M.v((b[0] + u[0] * .005, b[1] + u[1] * .005, z)) for z in (.11, .34)]
    tip = M.v((b[0] + tg[0] * .15, b[1] + tg[1] * .15, .12)); M.cara((vz[0], vz[1], tip), ve)
    s = (c[0] + u[0] * .99 - tg[0] * .2, c[1] + u[1] * .99 - tg[1] * .2)      # letrero con la tasa, de frente a la cámara
    M.cil(pos, (s[0], s[1], .03), .012, .012, .2, seg=6); M.caja(mat('letrero', '#e6d2a8'), (s[0], s[1], .22), (.2, .02, .11))
    M.bola(mat('lana', '#f2efe6'), (s[0] - .055, s[1] - .015, .22), .028, (1.2, .5, 1), sub=1)
    M.obj(col)
    texto(tasa, (s[0] + .03, s[1] - .012, .22), .07, mat('tinta', '#3b2a1e'), rot=(math.pi / 2, 0, 0), col=col)

# ---------- fichas y piezas ----------
FONT = [None]
def texto(s, p, tam, m, rot=(0, 0, 0), col=None):
    if FONT[0] is None:
        FONT[0] = False
        for f in ('C:/Windows/Fonts/segoeuib.ttf', 'C:/Windows/Fonts/arialbd.ttf'):
            if os.path.isfile(f):
                try: FONT[0] = bpy.data.fonts.load(f); break
                except Exception: pass
    cu = bpy.data.curves.new('co_txt', 'FONT'); cu.body = s; cu.align_x = 'CENTER'; cu.align_y = 'CENTER'; cu.size = tam; cu.extrude = .003
    if FONT[0]: cu.font = FONT[0]
    cu.materials.append(m); o = bpy.data.objects.new('co_txt_' + s, cu); o.location = p; o.rotation_euler = rot; col.objects.link(o); return o

def ficha(col, t, n):
    c = HEX[t]; z = ALTO[t] + .012; M = Malla('co_ficha_' + t)
    M.cil(mat('ficha', '#e8d5ab', rough=.85), (c[0], c[1], z), .25, .25, .05, seg=40)
    rojo = n in (6, 8); tinta = mat('rojo', '#b5322a') if rojo else mat('tinta', '#3b2a1e'); pips = 6 - abs(7 - n)
    for i in range(pips):
        x = c[0] + (i - (pips - 1) / 2) * .04; M.cil(tinta, (x, c[1] - .13, z + .05), .012, .012, .004, seg=10)
    M.obj(col, bisel=.012); texto(str(n), (c[0], c[1] + .025, z + .052), .3, tinta, col=col)

def poblado(col, p, k, rz=0):
    z = alto_en(p); M = Malla('co_poblado'); m = mat('jug%d' % k, PCOL[k], rough=.6)
    M.caja(m, (p[0], p[1], z + .07), (.21, .17, .14), rz=rz); M.techo(m, (p[0], p[1], z + .14), .24, .2, .12, rz=rz); M.obj(col, bisel=.014)
def ciudad(col, p, k, rz=0):
    z = alto_en(p); M = Malla('co_ciudad'); m = mat('jug%d' % k, PCOL[k], rough=.6); R = RZ(rz)
    def L(x, y): q = R @ V((x, y, 0)); return (p[0] + q.x, p[1] + q.y)
    a, b = L(.085, 0), L(-.1, 0)
    M.caja(m, (a[0], a[1], z + .07), (.21, .2, .14), rz=rz); M.techo(m, (a[0], a[1], z + .14), .24, .22, .1, rz=rz)
    M.caja(m, (b[0], b[1], z + .14), (.17, .2, .28), rz=rz); M.techo(m, (b[0], b[1], z + .28), .2, .22, .11, rz=rz + math.pi / 2)
    M.obj(col, bisel=.014)
def camino(col, p0, p1, k):
    m = mat('jug%d' % k, PCOL[k], rough=.6); c = ((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2); z = alto_en(c)
    M = Malla('co_camino'); M.caja(m, (c[0], c[1], z + .04), (.56, .11, .08), rz=math.atan2(p1[1] - p0[1], p1[0] - p0[0])); M.obj(col, bisel=.016)
def ladron(col, t='desierto'):
    c = HEX[t]; z = ALTO[t] + .01; M = Malla('co_ladron'); m = mat('ladron', '#3a3436', rough=.7)
    M.cil(m, (c[0], c[1], z), .1, .1, .03, seg=24, suave=True); M.cil(m, (c[0], c[1], z + .03), .085, .05, .17, seg=24, suave=True)
    M.bola(m, (c[0], c[1], z + .24), .062, sub=3); M.obj(col)

# ---------- escena, luz y cámaras ----------
def motor(sc, cual):
    if cual == 'cycles':
        sc.render.engine = 'CYCLES'; sc.cycles.samples = 64; sc.cycles.use_denoising = True
    else:
        for e in ('BLENDER_EEVEE', 'BLENDER_EEVEE_NEXT'):
            try: sc.render.engine = e; break
            except TypeError: pass
        ee = sc.eevee
        for k, v in (('taa_render_samples', 48), ('use_gtao', True), ('gtao_distance', .4), ('use_shadows', True), ('shadow_ray_count', 2), ('shadow_step_count', 8)):
            try: setattr(ee, k, v)
            except Exception: pass
    try: sc.view_settings.view_transform = 'Standard'; sc.view_settings.look = 'None'
    except Exception as e: print('vista', e)

def luces(sc, col):
    w = bpy.data.worlds.new('co_cielo'); sc.world = w
    try: w.use_nodes = True
    except Exception: pass
    bg = next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND'); bg.inputs[0].default_value = lin('#cfe2ee'); bg.inputs[1].default_value = .55
    def sol(n, pos, fuerza, colr, sombra, ang):
        ld = bpy.data.lights.new(n, 'SUN'); ld.energy = fuerza; ld.color = lin(colr)[:3]; ld.angle = math.radians(ang)
        try: ld.use_shadow = sombra
        except Exception: pass
        o = bpy.data.objects.new(n, ld); col.objects.link(o); o.rotation_euler = (-V(pos)).to_track_quat('-Z', 'Y').to_euler()
    sol('co_sol', (-7, -8, 11), 2.3, '#fff0d8', True, 3)     # mismo lado que el sol de CO3 (-5,16,7)
    sol('co_relleno', (7, 5, 6), .7, '#cfe0ff', False, 10)

def camara(sc, pos, mira, fov=34):
    cd = bpy.data.cameras.new('co_cam'); cd.sensor_fit = 'VERTICAL'; cd.angle_y = math.radians(fov)
    o = bpy.data.objects.new('co_cam', cd); sc.collection.objects.link(o); o.location = pos
    o.rotation_euler = (V(mira) - V(pos)).to_track_quat('-Z', 'Y').to_euler(); sc.camera = o; return o

def armar():
    for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
    sc = bpy.context.scene; col = bpy.data.collections.new('colonos'); sc.collection.children.link(col)
    rng = random.Random(7)
    for t, c in HEX.items():
        M = Malla('co_' + t); bloque(M, c, t, rng); ESCENA[t](M, c, ALTO[t], random.Random(sum(map(ord, t)))); M.obj(col)
    E = Malla('co_espuma'); espuma(E, rng); E.obj(col)
    mar(col); puerto(col)
    for t, n in FICHA.items(): ficha(col, t, n)
    ladron(col)
    pa, pc = HEX['pasto'], HEX['cerro']
    s = esquina(pa, 2); poblado(col, s, 0, .3); camino(col, s, esquina(pa, 1), 0)          # vértice pasto/campo/desierto
    cc = esquina(HEX['desierto'], 4); ciudad(col, cc, 1, -.2); camino(col, cc, esquina(pc, 5), 1)   # vértice desierto/cerro/oro
    luces(sc, col)
    return sc

def vistas(sc):
    V0 = []
    e, d = 1.02, 10.5     # cámara del juego: CO3 EL=1.02, fov 34, mira al centro desde +z (aquí -y)
    V0.append(('juego', (0, -d * math.cos(e), d * math.sin(e)), (0, -.15, 0), (1344, 576)))
    d2 = 19.5; V0.append(('juego_vertical', (0, -d2 * math.cos(e), d2 * math.sin(e)), (0, -.15, 0), (576, 1152)))
    for t, c in HEX.items():
        yaw, el, dist = math.radians(-90 + 22), math.radians(38), 2.35; m = (c[0], c[1], ALTO[t] + .12)
        V0.append(('cerca_' + t, (m[0] + dist * math.cos(el) * math.cos(yaw), m[1] + dist * math.cos(el) * math.sin(yaw), m[2] + dist * math.sin(el)), m, (960, 540)))
    pa = HEX['pasto']; m = (pa[0] + .3, pa[1] - .7, .15)
    V0.append(('cerca_puerto', (m[0] + .9, m[1] - 1.7, 1.2), m, (960, 540)))
    m = (0, -.55, .35); V0.append(('cerca_piezas', (m[0] + .3, m[1] - 2.2, 1.7), m, (960, 540)))
    return V0

def main():
    arg = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    acc = arg[0] if arg else 'ver'; sc = armar()
    if acc != 'vista':
        camara(sc, *vistas(sc)[0][1:3]); return
    motor(sc, 'cycles' if 'cycles' in arg else 'eevee')
    solo = next((a[5:].split(',') for a in arg if a.startswith('solo=')), None); os.makedirs(OUT, exist_ok=True)
    for n, pos, mira, res in vistas(sc):
        if solo and n not in solo: continue
        co = camara(sc, pos, mira); sc.render.resolution_x, sc.render.resolution_y = res; sc.render.resolution_percentage = 100
        sc.render.filepath = os.path.join(OUT, n + '.png'); bpy.ops.render.render(write_still=True); print('vista', n)
        bpy.data.objects.remove(co, do_unlink=True)

if __name__ == '__main__': main()   # colonos_mesa.py lo importa como biblioteca
