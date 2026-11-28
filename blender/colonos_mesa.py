# blender/colonos_mesa.py — Colonos 3D, M2 (COLONOS_3D.md): ficha de número, ladrón y piezas sobre las losetas del generador.
# Ficha: disco grueso de madera clara sobre pie corto, en el claro del centro. Caminos en la franja de sendero, poblados y ciudades
# en las plazuelas (REL.SENDERO, REL.PLAZA). Las piezas son las de colonos_kit.py (CO3K), puestas a la altura del sendero.
# Lo usa colonos_gen.py con `-- vista mesa`.
import math
import colonos_kit as KIT
import colonos_relieve as REL
from colonos_kit import Malla, mat, texto, PCOL

def ficha(col, c, z, n):   # c: centro de la loseta (mundo), z: suelo en el centro
    M = Malla('co_ficha_%d' % n); mad = mat('ficha', '#e6d3a8', rough=.8); pie = mat('ficha_pie', '#b89a6a', rough=.85)
    M.cil(pie, (c[0], c[1], z - .02), .075, .065, .075, seg=24)                    # pie corto (entra un poco al suelo)
    M.cil(mad, (c[0], c[1], z + .05), .2, .2, .055, seg=48)                         # disco grueso
    rojo = n in (6, 8); tinta = mat('rojo', '#b5322a') if rojo else mat('tinta', '#3b2a1e'); pips = 6 - abs(7 - n); zt = z + .105
    for i in range(pips):
        x = c[0] + (i - (pips - 1) / 2) * .03; M.cil(tinta, (x, c[1] - .135, zt), .011, .011, .004, seg=10)
    M.obj(col, bisel=.016); t = texto(str(n), (c[0], c[1] + .025, zt + .003), .3, tinta, col=col); t.data.extrude = .004; t.data.space_character = .9

def ladron(col, p, z):
    M = Malla('co_ladron'); m = mat('ladron', '#3a3436', rough=.7)
    M.cil(m, (p[0], p[1], z - .01), .075, .075, .03, seg=24, suave=True); M.cil(m, (p[0], p[1], z + .02), .065, .04, .13, seg=24, suave=True)
    M.bola(m, (p[0], p[1], z + .18), .048, sub=3); M.obj(col)

def esquina(c, k): a, b = REL.ESQ[k % 6]; return (c[0] + a, c[1] + b)

E = .72   # escala de las piezas de CO3K para que quepan en la plazuela sin tapar el terreno

def poblado(col, p, k, rz=0):
    z = REL.SENDERO; M = Malla('co_poblado'); m = mat('jug%d' % k, PCOL[k], rough=.6)
    M.caja(m, (p[0], p[1], z + .055 * E), (.16 * E, .13 * E, .11 * E), rz=rz); M.techo(m, (p[0], p[1], z + .11 * E), .185 * E, .155 * E, .09 * E, rz=rz); M.obj(col, bisel=.01)

def ciudad(col, p, k, rz=0):
    z = REL.SENDERO; M = Malla('co_ciudad'); m = mat('jug%d' % k, PCOL[k], rough=.6)
    ca, sa = math.cos(rz), math.sin(rz)
    def L(x, y): return (p[0] + x * ca - y * sa, p[1] + x * sa + y * ca)
    a, b = L(.065 * E, 0), L(-.075 * E, 0)
    M.caja(m, (a[0], a[1], z + .055 * E), (.16 * E, .15 * E, .11 * E), rz=rz); M.techo(m, (a[0], a[1], z + .11 * E), .185 * E, .17 * E, .08 * E, rz=rz)
    M.caja(m, (b[0], b[1], z + .105 * E), (.13 * E, .15 * E, .21 * E), rz=rz); M.techo(m, (b[0], b[1], z + .21 * E), .155 * E, .17 * E, .085 * E, rz=rz + math.pi / 2)
    M.obj(col, bisel=.01)

def camino(col, p0, p1, k):   # sobre la franja, de plazuela a plazuela
    m = mat('jug%d' % k, PCOL[k], rough=.6); c = ((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2)
    L = math.hypot(p1[0] - p0[0], p1[1] - p0[1]) - 2 * (REL.PLAZA - .02)
    M = Malla('co_camino'); M.caja(m, (c[0], c[1], REL.SENDERO + .018), (L, .055, .036), rz=math.atan2(p1[1] - p0[1], p1[0] - p0[0])); M.obj(col, bisel=.01)

def poner(col, centros, fichas, zc):   # centros: [(x, y)] (0 = centro), fichas: {índice: número}, zc: {índice: suelo en el centro}
    for i, n in fichas.items(): ficha(col, centros[i], zc[i], n)
    C = centros[0]
    poblado(col, esquina(C, 4), 0, .3); camino(col, esquina(C, 4), esquina(C, 5), 0); camino(col, esquina(C, 4), esquina(C, 3), 0)
    ciudad(col, esquina(C, 0), 1, -.4); camino(col, esquina(C, 0), esquina(C, 5), 1)
    poblado(col, esquina(C, 2), 3, .9); camino(col, esquina(C, 2), esquina(C, 3), 3)
    r = centros[1]; ladron(col, (r[0] + .27, r[1] - .12), zc[1])
