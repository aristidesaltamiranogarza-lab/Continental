# blender/colonos_mina.py — Colonos G4: entrada de mina al nivel del monte (COLONOS_3D.md).
# Boca con túnel que se mete en la ladera (adentro oscurece y se ve otro marco), marco de troncos con techito de tablas,
# rocas que la encajan en la montaña, vía sobre balasto con durmientes, tope al final, carrito de lámina con mineral,
# montón de escombro y troncos apilados. Una sola malla con color por vértice (material de colonos_props).
import math
import numpy as np
from mathutils import Matrix, Vector as V
from colonos_props import Pieza, lin, mezcla, piedra, caja, tronco

def T(p): return Matrix.Translation(V(p))
def RZ(a): return Matrix.Rotation(a, 4, 'Z')
def RY(a): return Matrix.Rotation(a, 4, 'Y')
def RX(a): return Matrix.Rotation(a, 4, 'X')

def armar(su, rng):
    """su: Suelo del monte; el sitio y el tajo del terreno vienen de REL.tallar_mina (su.f.mina). Devuelve (malla, puestos) o None."""
    if not getattr(su.f, 'mina', None): return None
    x, y, ux, uy, h0 = su.f.mina
    cx, cy = su.c; rz = math.atan2(uy, ux); P = Pieza('esp_mina'); puestos = []
    cor, cor2, tabla = lin('#5a3f2b'), lin('#7a5a3e'), lin('#8a7258')
    fierro, oxido, mineral = lin('#3e3c3a'), lin('#6a4a34'), lin('#6c7480')
    hb = su.o + h0 - .004
    B = T((cx + x, cy + y, hb)) @ RZ(rz)                       # x local = afuera (cuesta abajo)
    def suelo(lx, ly):                                          # z del suelo bajo un punto local, relativo a hb
        wx = x + lx * math.cos(rz) - ly * math.sin(rz); wy = y + lx * math.sin(rz) + ly * math.cos(rz)
        return float(su.h(wx, wy)) - hb
    # túnel: caras de adentro (oscurece hacia el fondo) y una piel de roca por fuera
    W, H, D = .03, .074, .14
    def tunel(w, h, d0, c_boca, c_fondo, dentro):
        q = [(0, -w, -.006), (0, w, -.006), (0, w, h), (0, -w, h)]
        A = [P.vert(B @ V(p), c_boca) for p in q]; Z = [P.vert(B @ V((-d0, p[1], p[2])), c_fondo) for p in q]
        for k in range(4):
            f = (A[k], A[(k + 1) % 4], Z[(k + 1) % 4], Z[k]); P.cara(f if dentro else f[::-1], False)
        P.cara((Z[0], Z[1], Z[2], Z[3]) if dentro else (Z[3], Z[2], Z[1], Z[0]), False)
        return A
    Ai = tunel(W, H, D, lin('#15110e'), lin('#020202'), True)
    Ae = tunel(W + .02, H + .012, D, lin('#77706a'), lin('#5a5550'), False)
    for k in range(4): P.cara((Ai[k], Ae[k], Ae[(k + 1) % 4], Ai[(k + 1) % 4]), False)   # canto de la boca
    # marco de troncos (afuera) y otro adentro, más oscuro
    for dx, c in ((.006, 1.), (-.05, .35)):
        for s in (-1, 1):
            tronco(P, B @ T((dx, s * (W + .004), -.008)) @ RX(s * .06), .0068, .006, H + .016, cor * c, cor2 * c, rng=rng)
        tronco(P, B @ T((dx + .001, -(W + .022), H + .012)) @ RX(-math.pi / 2), .0075, .0075, 2 * (W + .022), cor * c, cor2 * c * 1.2, rng=rng)
    for i in range(6):   # techito de tablas que se mete en la ladera
        ly = -.042 + i * .0168
        caja(P, B @ T((-.006, ly, H + .024)) @ RY(-.38) @ RZ(rng.normal(0, .04)), (.05, .0155, .004), tabla * (1 + rng.normal(0, .12)), rng, .0006)
    # rocas que encajan la boca en la montaña: a los lados y arriba
    for k in range(14):   # sobre la cara de la pared, alrededor de la boca, y encima
        a = math.pi * (k / 13); r = rng.uniform(.058, .07)
        ly, lz = -math.cos(a) * r * 1.1, math.sin(a) * r * .9 + .018 + .03 * math.sin(a) ** 4
        tam = (rng.uniform(.026, .04), rng.uniform(.026, .042), rng.uniform(.022, .034))
        piedra(P, B @ T((-.004 - .012 * math.sin(a) ** 2 + rng.normal(0, .003), ly, lz)) @ RZ(rng.uniform(0, 6.28)), tam, rng, '#8a8278', 7, (.4, .7), musgo=.35)
    for k in range(5):    # algunas más arriba, sobre la pared
        piedra(P, B @ T((rng.uniform(-.07, -.02), rng.uniform(-.06, .06), .085 + rng.uniform(0, .01))) @ RZ(rng.uniform(0, 6.28)),
               (rng.uniform(.03, .045), rng.uniform(.03, .045), rng.uniform(.02, .03)), rng, '#8a8278', 7, (.4, .7), musgo=.6)
    # vía: puntos que siguen el suelo y se doblan un poco
    pts, px, py, a = [], .025, 0., 0.
    for i in range(10):
        pts.append((px, py, suelo(px, py))); a = .14 * math.sin(i * .8); px += math.cos(a) * .03; py += math.sin(a) * .03
    def dir_(i): j0, j1 = max(i - 1, 0), min(i + 1, len(pts) - 1); return math.atan2(pts[j1][1] - pts[j0][1], pts[j1][0] - pts[j0][0])
    # balasto: franja de grava, más ancha abajo
    I_, D_ = [], []
    for i, (lx, ly, lz) in enumerate(pts):
        d = dir_(i); nx, ny = -math.sin(d), math.cos(d); fila = []
        for o, dz in ((-.036, -.004), (-.026, .003), (.026, .003), (.036, -.004)):
            fila.append(P.vert(B @ V((lx + nx * o, ly + ny * o, lz + dz)), lin('#7e766b') * (1 + rng.normal(0, .08))))
        I_.append(fila)
    for i in range(len(pts) - 1):
        for k in range(3): P.cara((I_[i][k], I_[i + 1][k], I_[i + 1][k + 1], I_[i][k + 1]), False)
    # durmientes y rieles
    s = 0.
    for i in range(len(pts) - 1):
        (x0, y0, z0), (x1, y1, z1) = pts[i], pts[i + 1]; L = math.hypot(x1 - x0, y1 - y0); d = math.atan2(y1 - y0, x1 - x0); p = math.atan2(z1 - z0, L)
        while s < L:
            t = s / L; caja(P, B @ T((x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, z0 + (z1 - z0) * t + .0055)) @ RZ(d + rng.normal(0, .05)) @ RY(-p),
                            (.011, .05, .005), tabla * (.75 + rng.normal(0, .1)), rng, .0005)
            s += .017
        s -= L
        for o in (-.015, .015):
            caja(P, B @ T(((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2 + .0105)) @ RZ(d) @ RY(-p) @ T((0, o, 0)), (math.hypot(L, z1 - z0) + .002, .0036, .0055),
                 lambda sz: fierro * (2.1 if sz > 0 else 1))
    (xe, ye, ze), d = pts[-1], dir_(len(pts) - 1)   # tope al final
    for o in (-.022, .022): tronco(P, B @ T((xe - math.sin(d) * o, ye + math.cos(d) * o, ze - .004)), .005, .0045, .03, cor, cor2, rng=rng)
    tronco(P, B @ T((xe + math.sin(d) * .03, ye - math.cos(d) * .03, ze + .022)) @ RZ(d) @ RX(-math.pi / 2), .006, .006, .06, cor, cor2, rng=rng)
    # carrito: tolva de lámina más ancha arriba, flejes, ruedas y mineral
    i0 = 5; (x0, y0, z0), (x1, y1, z1) = pts[i0], pts[i0 + 1]; d = math.atan2(y1 - y0, x1 - x0); p = math.atan2(z1 - z0, math.hypot(x1 - x0, y1 - y0))
    C = B @ T(((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2 + .02)) @ RZ(d) @ RY(-p)
    lb, wb, lt, wt, hc = .021, .014, .026, .018, .026
    q = [V((sx * l, sy * w, z)) for z, l, w in ((0, lb, wb), (hc, lt, wt)) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    ids = [P.vert(C @ v, mezcla(fierro, oxido, .55 + .35 * (v.z / hc)) * (1.25 + rng.normal(0, .08))) for v in q]
    for f in ((0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (3, 2, 1, 0)): P.cara([ids[k] for k in f], False)
    for zf in (.004, hc - .002):   # flejes
        f = zf / hc; caja(P, C @ T((0, 0, zf)), (2 * (lb + (lt - lb) * f) + .003, 2 * (wb + (wt - wb) * f) + .003, .0035), fierro * .8)
    for sx in (-1, 1):
        for sy in (-1, 1): tronco(P, C @ T((sx * .013, sy * .0165, -.008)) @ RX(-math.pi / 2 * sy), .0075, .0075, .004, fierro, fierro * 1.6, seg=10)
    for k in range(22):   # mineral hasta el borde, en montón
        u = rng.uniform(-1, 1, 2); piedra(P, C @ T((u[0] * .021, u[1] * .013, hc - .005 + .013 * (1 - abs(u[0]) * .6) * rng.uniform(.3, 1))) @ RZ(rng.uniform(0, 6.28)),
               (rng.uniform(.011, .017), rng.uniform(.01, .015), rng.uniform(.008, .012)), rng, '#7a8290')
    # escombrera junto al final de la vía y troncos apilados junto a la boca
    ex, ey = pts[-3][0] + .01, pts[-3][1] + (.06 if rng.random() < .5 else -.06)
    ez = suelo(ex, ey); G = [V(rng.normal(0, 1, 3)).normalized() for _ in range(30)]
    P.bola((ex, ey, ez - .012), .055, (1, .8, .42), B, lambda n, dd: mezcla(lin('#5c5650'), lin('#9a9288'), min(1, max(0, .5 + .5 * n.z + 4 * dd))),
           sub=3, ruido=lambda n: .09 * sum(math.exp(-((n - g).length_squared) / .05) for g in G) - .05)
    for k in range(6):
        piedra(P, B @ T((ex + rng.normal(0, .025), ey + rng.normal(0, .02), ez + .006 + rng.uniform(0, .008))), (.012, .01, .008), rng, '#857e74')
    lx, ly = .045, (-1 if ey > 0 else 1) * .065; lz = suelo(lx, ly)
    for fila, n in ((0, 3), (1, 2)):
        for k in range(n):
            tronco(P, B @ T((lx - .022, ly + (k - (n - 1) / 2) * .0135, lz + .006 + fila * .0115)) @ RY(math.pi / 2) @ RZ(rng.uniform(0, 6)), .0066, .0066, .046, cor, lin('#b08f68'), rng=rng)
    for lxp, lyp, _ in pts: puestos.append((x + lxp * math.cos(rz) - lyp * math.sin(rz), y + lxp * math.sin(rz) + lyp * math.cos(rz), .045))
    puestos += [(x, y, .09), (x + ex * math.cos(rz) - ey * math.sin(rz), y + ex * math.sin(rz) + ey * math.cos(rz), .06)]
    return P.malla(), puestos
