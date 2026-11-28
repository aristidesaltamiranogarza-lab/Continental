# blender/colonos_mesa.py — Colonos 3D, M2 (COLONOS_3D.md): ficha de número, ladrón y piezas sobre las losetas del generador.
# Ficha: disco grueso de madera clara sobre pie corto, en el claro del centro. Poblados, ciudades y caminos: colonos_piezas.py.
# Lo usa colonos_gen.py con `-- vista mesa`.
import math
import colonos_kit as KIT
import colonos_relieve as REL
from colonos_kit import Malla, mat, texto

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

def poner(col, centros, fichas, zc, ladron_en=1):   # fichas y ladrón. centros: [(x, y)] (0 = centro), fichas: {índice: número}, zc: {índice: suelo en el centro}
    for i, n in fichas.items(): ficha(col, centros[i], zc[i], n)
    r = centros[ladron_en]; ladron(col, (r[0] + .27, r[1] - .12) if fichas.get(ladron_en) else (r[0] + .05, r[1] - .05), zc[ladron_en])
