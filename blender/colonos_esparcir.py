# blender/colonos_esparcir.py — Colonos 3D, G3 (COLONOS_3D.md): esparcido por regla sobre el relieve de G1 y las máscaras de G2.
# Pinos y matas donde es plano y verde, rocas en pendiente, ovejas y cerca de piedra en pasto, entrada de mina con vía en monte.
# Pocos modelos base (una malla cada uno) y el resto instancias que comparten malla. Cada cosa mide el terreno bajo su huella:
# se apoya en el punto más bajo (nunca flota) y se descarta si la huella es más empinada que su tope (nunca en pendientes imposibles).
# Lo usa colonos_gen.armar(); CO_ESP=0 lo apaga.
import bpy, bmesh, math
import numpy as np
from mathutils import Matrix, Vector as V
import colonos_relieve as REL
import colonos_mat as CMAT

MATS, BASE = {}, {}
def lin(h):
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c) + (1,)
def mat(n, h, rough=.9):
    if n in MATS: return MATS[n]
    m = bpy.data.materials.new('esp_' + n); m.use_nodes = True
    b = next(x for x in m.node_tree.nodes if x.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = lin(h); b.inputs['Roughness'].default_value = rough
    m.diffuse_color = lin(h); MATS[n] = m; return m

def T(p): return Matrix.Translation(V(p))
def RZ(a): return Matrix.Rotation(a, 4, 'Z')
def RY(a): return Matrix.Rotation(a, 4, 'Y')
def S(x, y, z): return Matrix.Diagonal((x, y, z, 1))

class Malla:   # varias primitivas en una malla (mismo trato que colonos_kit.py)
    def __init__(s, n): s.n = n; s.bm = bmesh.new(); s.mats = []
    def _tag(s, vs, m, suave):
        if m not in s.mats: s.mats.append(m)
        i = s.mats.index(m)
        for f in {f for v in vs for f in v.link_faces}: f.material_index = i; f.smooth = suave
    def cil(s, m, base, r1, r2, h, seg=8, suave=False):
        r = bmesh.ops.create_cone(s.bm, cap_ends=True, cap_tris=False, segments=seg, radius1=r1, radius2=r2, depth=h, matrix=T(base) @ T((0, 0, h / 2)))
        s._tag(r['verts'], m, suave)
    def bola(s, m, c, r, esc=(1, 1, 1), sub=2, rz=0, suave=True, ruido=0, rng=None):
        r_ = bmesh.ops.create_icosphere(s.bm, subdivisions=sub, radius=r, matrix=T(c) @ RZ(rz) @ S(*esc))
        if ruido:
            for v in r_['verts']: v.co += (v.co - V(c)).normalized() * r * ruido * rng.uniform(-1, 1)
        s._tag(r_['verts'], m, suave)
    def caja(s, m, M, tam):
        r = bmesh.ops.create_cube(s.bm, size=1, matrix=M @ S(*tam)); s._tag(r['verts'], m, False)
    def malla(s):
        bmesh.ops.recalc_face_normals(s.bm, faces=s.bm.faces[:])
        me = bpy.data.meshes.new(s.n); s.bm.to_mesh(me); s.bm.free()
        for m in s.mats: me.materials.append(m)
        return me
    def obj(s, col):
        o = bpy.data.objects.new(s.n, s.malla()); col.objects.link(o); return o

# ---------- modelos base (origen en el pie, alto real en unidades de loseta) ----------
def base():
    if BASE: return BASE
    tr, p1, p2 = mat('tronco', '#5e4330'), mat('pino', '#2c5733'), mat('pino2', '#376a3c')
    for k, cap in (('pino', ((.075, .1), (.058, .09), (.04, .08))), ('pino_b', ((.06, .085), (.044, .075)))):
        M = Malla('esp_' + k); M.cil(tr, (0, 0, -.03), .014, .012, .08, seg=6)
        for i, (r, hh) in enumerate(cap): M.cil(p1 if i % 2 == 0 else p2, (0, 0, .035 + .05 * i), r, .004, hh, seg=8)
        BASE[k] = M.malla()
    rng = np.random.default_rng(7)
    for k, col in (('mata', '#4c7f3a'), ('mata_s', '#6b7a3e')):
        M = Malla('esp_' + k); M.bola(mat(k, col), (0, 0, .01), .03, (1.25, 1, .75), sub=1, ruido=.25, rng=rng)
        M.bola(mat(k, col), (.022, .012, .006), .02, (1.1, 1, .8), sub=1, ruido=.25, rng=rng); BASE[k] = M.malla()
    for i in range(3):   # tres rocas distintas; tamaño y giro por instancia
        M = Malla('esp_roca%d' % i)
        M.bola(mat('roca', '#857f76'), (0, 0, .25), 1, (rng.uniform(1, 1.4), rng.uniform(.8, 1.1), rng.uniform(.55, .8)), sub=1, suave=False, ruido=.18, rng=rng)
        BASE['roca%d' % i] = M.malla()
    M = Malla('esp_piedra'); M.bola(mat('piedra', '#a29b8e'), (0, 0, .5), 1, (1.3, .9, .7), sub=1, suave=False, ruido=.15, rng=rng); BASE['piedra'] = M.malla()
    la, ne = mat('lana', '#eeeae0'), mat('cara_oveja', '#352f2c')
    M = Malla('esp_oveja'); M.bola(la, (0, 0, .05), .038, (1.35, 1, .92), sub=2)
    M.bola(ne, (.052, 0, .06), .018, (1.2, .85, 1), sub=1)
    for dx, dy in ((.024, .016), (.024, -.016), (-.024, .016), (-.024, -.016)): M.cil(ne, (dx, dy, -.01), .006, .006, .04, seg=5)
    BASE['oveja'] = M.malla()
    return BASE

# ---------- terreno bajo una huella ----------
class Suelo:
    def __init__(s, tipo, var, c, orilla):
        s.f = REL.campo(tipo, var); s.c = c; s.o = orilla
    def h(s, x, y): return s.o + s.f(np.asarray(x, float), np.asarray(y, float))
    def huella(s, x, y, r, n=8):   # (mín, máx, pendiente media) del suelo en un disco de radio r
        a = np.linspace(0, 2 * math.pi, n, endpoint=False)
        hs = s.h(np.r_[x, x + r * np.cos(a)], np.r_[y, y + r * np.sin(a)])
        return float(hs.min()), float(hs.max()), float(hs.max() - hs.min()) / (2 * r)

def inst(col, k, M, nom):
    o = bpy.data.objects.new(nom, BASE[k]); o.matrix_world = M; col.objects.link(o); return o

# Reglas por tipo: (modelo(s), cuántos, sep mínima, radio de huella, pendiente máx. de la huella, hundido, escala, condición)
#  la condición recibe arrays de los candidatos: pe pendiente, ve verde, ro roca, ni nieve, al alto relativo, dh distancia hexagonal
def reglas(tipo):
    pinos = (('pino', 'pino_b'), 'pinos')
    if tipo == 'monte':
        return [(('roca0', 'roca1', 'roca2'), 34, .07, .035, 2.2, .45, (.025, .05), lambda d: (d['pe'] > .55) & (d['ro'] > .35) & (d['ni'] < .2)),
                (pinos[0], 36, .055, .02, .55, .012, (.8, 1.15), lambda d: (d['pe'] < .5) & (d['ro'] < .4) & (d['al'] < .3)),
                (('mata', 'mata_s'), 26, .05, .02, .7, .006, (.8, 1.3), lambda d: (d['pe'] < .6) & (d['ni'] < .05) & (d['al'] < .35) & (d['ro'] < .5))]
    if tipo == 'pasto':
        return [(('oveja',), 3, .3, .035, .22, .0, (.62, .72), lambda d: (d['pe'] < .2) & (d['ve'] > .7)),   # 3 rebaños (ver poblar)
                (('mata', 'mata_s'), 9, .09, .02, .5, .006, (.9, 1.4), lambda d: (d['pe'] < .45) & (d['ve'] > .5)),
                (pinos[0], 3, .2, .02, .4, .012, (.85, 1.1), lambda d: (d['pe'] < .3) & (d['ve'] > .6)),
                (('roca0', 'roca1', 'roca2'), 6, .1, .03, 1.5, .5, (.018, .03), lambda d: (d['pe'] > .35))]
    if tipo == 'bosque':
        return [(pinos[0], 70, .06, .02, .6, .012, (.85, 1.25), lambda d: (d['pe'] < .55) & (d['ro'] < .4)),
                (('mata',), 20, .05, .02, .7, .006, (.8, 1.2), lambda d: d['pe'] < .6)]
    return [(('roca0', 'roca1', 'roca2'), 12, .09, .03, 1.8, .45, (.02, .04), lambda d: d['pe'] > .4),
            (('mata_s',), 10, .08, .02, .6, .006, (.8, 1.2), lambda d: d['pe'] < .5)]

LIBRE_C, LIBRE_O = .3, .8   # centro (ficha de número) y banda de orilla (poblados y caminos) quedan sin nada

def candidatos(tipo, var, rng, n=5000):
    x = rng.uniform(-1, 1, n); y = rng.uniform(-1, 1, n)
    dh = REL.dhex(x, y); ok = (dh < LIBRE_O) & (np.hypot(x, y) > LIBRE_C); x, y, dh = x[ok], y[ok], dh[ok]
    f = REL.campo(tipo, var); hs = f(x, y); m = CMAT.mascaras(tipo, var, x, y, hs)
    hmax = max(float(f.H.max()), .05)
    d = dict(x=x, y=y, dh=dh, pe=f.pendiente(x, y), ro=m[:, 0], ni=m[:, 1], ve=1 - np.max(m[:, :3], 1), al=hs / hmax)
    return d

def poblar(col, tipo, var, c, orilla, rng=None):
    base(); rng = rng or np.random.default_rng(sum(map(ord, tipo)) * 31 + var * 977)
    su = Suelo(tipo, var, c, orilla); d = candidatos(tipo, var, rng)
    puestos, cuenta = [], {}   # (x, y, radio) ya ocupados
    def libre(x, y, r, sep): return all((x - a) ** 2 + (y - b) ** 2 > max(sep, r + q) ** 2 for a, b, q in puestos)
    extra = mina(col, su, rng, puestos) if tipo == 'monte' else cerca(col, su, rng, puestos) if tipo == 'pasto' else 0
    for ks, cuantos, sep, rh, pmax, hund, esc, cond in reglas(tipo):
        idx = np.flatnonzero(cond(d)); rng.shuffle(idx); n = 0
        for i in idx:
            if n >= cuantos: break
            x, y = float(d['x'][i]), float(d['y'][i])
            k = ks[int(rng.integers(len(ks)))]; e = float(rng.uniform(*esc)); roca = k.startswith('roca'); r = e * 1.1 if roca else rh * e
            if not libre(x, y, r, sep): continue
            hmin, hmax, pe = su.huella(x, y, r)
            if pe > pmax: continue
            z = hmin - hund * (r if roca else 1)
            inst(col, k, T((c[0] + x, c[1] + y, z)) @ RZ(float(rng.uniform(0, 6.283))) @ S(e, e, e), 'esp_%s_%s' % (tipo, k))
            puestos.append((x, y, r)); n += 1; cuenta[k] = cuenta.get(k, 0) + 1
            if k == 'oveja': cuenta[k] += rebano(col, su, rng, puestos, tipo, c, x, y, rh, pmax, esc)
    print('esparcido', tipo, var, cuenta, '+', extra)
    return cuenta

def rebano(col, su, rng, puestos, tipo, c, x0, y0, rh, pmax, esc):   # 2–5 ovejas juntas alrededor de la primera, mirando parecido
    n, rz = 0, float(rng.uniform(0, 6.283))
    for _ in range(int(rng.integers(2, 6)) * 3):
        if n >= 5: break
        a, d = float(rng.uniform(0, 6.283)), float(rng.uniform(.05, .11)); x, y = x0 + d * math.cos(a), y0 + d * math.sin(a)
        e = float(rng.uniform(*esc)); r = rh * e
        if REL.dhex(np.array(x), np.array(y)) > LIBRE_O or math.hypot(x, y) < LIBRE_C: continue
        if any((x - p) ** 2 + (y - q) ** 2 < (r + w + .006) ** 2 for p, q, w in puestos): continue
        hmin, hmax, pe = su.huella(x, y, r)
        if pe > pmax: continue
        inst(col, 'oveja', T((c[0] + x, c[1] + y, hmin)) @ RZ(rz + float(rng.normal(0, .5))) @ S(e, e, e), 'esp_%s_oveja' % tipo)
        puestos.append((x, y, r)); n += 1
    return n

# ---------- cerca de piedra (pasto): arco de piedras apiladas que sigue el suelo ----------
def cerca(col, su, rng, puestos):
    a0 = float(rng.uniform(0, 6.283)); cx, cy = .2 * math.cos(a0), .2 * math.sin(a0); R = .42
    n = 0; tramo = 0
    for k in range(80):
        a = a0 + math.pi * .55 + k * .028
        x, y = cx + R * math.cos(a), cy + R * math.sin(a)
        if REL.dhex(x, y) > LIBRE_O - .02 or math.hypot(x, y) < LIBRE_C: continue
        hmin, hmax, pe = su.huella(x, y, .02, 6)
        if pe > .6: tramo = 0; continue   # se corta en lo empinado, como una cerca vieja
        tramo += 1
        for capa, (r, dz) in enumerate(((.026, -.01), (.02, .02))):
            if capa and rng.random() < .3: continue
            e = r * float(rng.uniform(.85, 1.15))
            inst(col, 'piedra', T((su.c[0] + x, su.c[1] + y, hmin + dz)) @ RZ(a + float(rng.uniform(-.4, .4))) @ S(e, e, e), 'esp_cerca')
            n += 1
        puestos.append((x, y, .03))
    return n

# ---------- mina (monte): boca en una ladera mirando cuesta abajo, vía que baja siguiendo el suelo, carrito ----------
def mina(col, su, rng, puestos):
    f = su.f; best = None
    for _ in range(2500):
        x, y = rng.uniform(-.75, .75, 2)
        dh = REL.dhex(x, y)
        if not (.4 < dh < .7): continue
        e = .015; gx = (f(x + e, y) - f(x - e, y)) / (2 * e); gy = (f(x, y + e) - f(x, y - e)) / (2 * e); pe = math.hypot(gx, gy)
        if not (.55 < pe < 1.3): continue
        ux, uy = -gx / pe, -gy / pe                      # cuesta abajo
        fx, fy = x + ux * .2, y + uy * .2
        if REL.dhex(fx, fy) > LIBRE_O - .03: continue
        _, _, pv = su.huella(fx, fy, .06)
        if pv > .45: continue
        sc = pv + .3 * abs(pe - .9) - .3 * max(0, -uy)     # prefiere vía tendida y boca hacia la cámara (-y)
        if best is None or sc < best[0]: best = (sc, x, y, ux, uy)
    if not best: print('mina: sin ladera'); return 0
    _, x, y, ux, uy = best; rz = math.atan2(uy, ux); cx, cy = su.c
    M = Malla('esp_mina'); osc, mad, ri, fe = mat('boca', '#15120f'), mat('madera', '#6e4b2e'), mat('riel', '#4b4a4a', .5), mat('mineral', '#59606b')
    hb = float(su.h(x + ux * .03, y + uy * .03))          # pie de la boca, un poco fuera de la ladera
    B = T((cx + x, cy + y, hb)) @ RZ(rz)                  # x local = cuesta abajo
    M.caja(osc, B @ T((-.01, 0, .035)), (.06, .05, .075))
    for s in (-1, 1): M.caja(mad, B @ T((.02, s * .03, .03)), (.012, .012, .085))
    M.caja(mad, B @ T((.02, 0, .074)), (.016, .085, .014))
    pts = []; px, py = x + ux * .03, y + uy * .03
    for i in range(7):                                    # la vía sigue el suelo y se dobla un poco
        pts.append((px, py, float(su.h(px, py))))
        a = rz + .12 * math.sin(i * .9); px += math.cos(a) * .035; py += math.sin(a) * .035
    for i, (px, py, pz) in enumerate(pts):
        a = math.atan2(pts[min(i + 1, 6)][1] - pts[max(i - 1, 0)][1], pts[min(i + 1, 6)][0] - pts[max(i - 1, 0)][0])
        M.caja(mad, T((cx + px, cy + py, pz + .003)) @ RZ(a) @ T((0, 0, 0)), (.01, .05, .006))
    for i in range(6):
        (x0, y0, z0), (x1, y1, z1) = pts[i], pts[i + 1]
        L = math.hypot(x1 - x0, y1 - y0); a = math.atan2(y1 - y0, x1 - x0); p = math.atan2(z1 - z0, L)
        for s in (-1, 1):
            M.caja(ri, T((cx + (x0 + x1) / 2, cy + (y0 + y1) / 2, (z0 + z1) / 2 + .009)) @ RZ(a) @ RY(-p) @ T((0, s * .016, 0)), (math.hypot(L, z1 - z0) + .004, .005, .005))
    (x4, y4, z4), (x5, y5, z5) = pts[4], pts[5]; a = math.atan2(y5 - y4, x5 - x4); p = math.atan2(z5 - z4, math.hypot(x5 - x4, y5 - y4))
    C = T((cx + (x4 + x5) / 2, cy + (y4 + y5) / 2, (z4 + z5) / 2 + .012)) @ RZ(a) @ RY(-p)
    M.caja(mad, C @ T((0, 0, .02)), (.05, .036, .03))
    M.bola(fe, (C @ V((0, 0, .037)))[:], .017, (1.3, 1, .6), sub=1, suave=False, ruido=.2, rng=rng)
    M.obj(col)
    for px, py, _ in pts: puestos.append((px, py, .04))
    puestos.append((x, y, .06))
    return 1
