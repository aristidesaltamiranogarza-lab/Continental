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
import colonos_props as PROP   # G4: pinos, ovejas, matas, rocas y cerca con color por vértice
import colonos_mina as MINA    # G4: entrada de mina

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
    for k, sd, al, an, pi in (('pino', 11, .25, .098, 8), ('pino_b', 23, .2, .085, 7), ('pino_c', 37, .29, .092, 10)):
        BASE[k] = PROP.pino('esp_' + k, sd, al, an, pi)
    rng = np.random.default_rng(7)
    BASE['mata'] = PROP.mata('esp_mata', 3, '#3f6e34'); BASE['mata_s'] = PROP.mata('esp_mata_s', 4, '#56683a', '#e0c44a')
    for i in range(3): BASE['roca%d' % i] = PROP.roca('esp_roca%d' % i, 40 + i)   # tres rocas distintas; tamaño y giro por instancia
    BASE['piedra'] = PROP.roca('esp_piedra', 50, '#a29b8e', .5, (1.2, .9, .75), 14, (.5, .72))
    BASE['oveja'] = PROP.oveja('esp_oveja', 5); BASE['oveja_p'] = PROP.oveja('esp_oveja_p', 9, pastando=True)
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
    pinos = (('pino', 'pino_b', 'pino_c'), 'pinos')
    if tipo == 'monte':
        return [(('roca0', 'roca1', 'roca2'), 34, .07, .035, 2.2, .45, (.025, .05), lambda d: (d['pe'] > .55) & (d['ro'] > .35) & (d['ni'] < .2)),
                (pinos[0], 8, .09, .02, .5, .012, (.6, .9), lambda d: (d['pe'] < .45) & (d['ro'] < .3) & (d['al'] < .25)),   # pocos: el bosque es otra loseta
                (('mata', 'mata_s'), 12, .07, .02, .7, .006, (.8, 1.3), lambda d: (d['pe'] < .6) & (d['ni'] < .05) & (d['al'] < .35) & (d['ro'] < .5))]
    if tipo == 'pasto':
        return [(('oveja', 'oveja_p'), 3, .3, .035, .22, .0, (.62, .72), lambda d: (d['pe'] < .2) & (d['ve'] > .7)),   # 3 rebaños (ver poblar)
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
    dh = REL.dhex(x, y); ok = (dh < LIBRE_O) & (np.hypot(x, y) > LIBRE_C) & (REL.desq(x, y) > REL.PLAZA + .16); x, y, dh = x[ok], y[ok], dh[ok]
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
            if k.startswith('oveja'): cuenta[k] += rebano(col, su, rng, puestos, tipo, c, x, y, rh, pmax, esc)
    print('esparcido', tipo, var, cuenta, '+', extra)
    return cuenta

def rebano(col, su, rng, puestos, tipo, c, x0, y0, rh, pmax, esc):   # 2–5 ovejas juntas alrededor de la primera, mirando parecido
    n, rz = 0, float(rng.uniform(0, 6.283))
    for _ in range(int(rng.integers(2, 6)) * 3):
        if n >= 5: break
        a, d = float(rng.uniform(0, 6.283)), float(rng.uniform(.05, .11)); x, y = x0 + d * math.cos(a), y0 + d * math.sin(a)
        e = float(rng.uniform(*esc)); r = rh * e
        if REL.dhex(np.array(x), np.array(y)) > LIBRE_O or math.hypot(x, y) < LIBRE_C or REL.desq(np.array(x), np.array(y)) < REL.PLAZA + .16: continue
        if any((x - p) ** 2 + (y - q) ** 2 < (r + w + .006) ** 2 for p, q, w in puestos): continue
        hmin, hmax, pe = su.huella(x, y, r)
        if pe > pmax: continue
        inst(col, ('oveja', 'oveja_p')[int(rng.integers(2))], T((c[0] + x, c[1] + y, hmin)) @ RZ(rz + float(rng.normal(0, .5))) @ S(e, e, e), 'esp_%s_oveja' % tipo)
        puestos.append((x, y, r)); n += 1
    return n

# ---------- cerca de piedra (pasto): arco de piedras apiladas que sigue el suelo ----------
def cerca(col, su, rng, puestos):   # piedra seca (PROP.muro): se corta en lo empinado, como una cerca vieja
    a0 = float(rng.uniform(0, 6.283)); cx, cy = .2 * math.cos(a0), .2 * math.sin(a0); R = .42
    tramos, cur = [], []
    for k in range(160):
        a = a0 + math.pi * .55 + k * .014
        x, y = cx + R * math.cos(a), cy + R * math.sin(a)
        _, _, pe = su.huella(x, y, .02, 6)
        if REL.dhex(x, y) > LIBRE_O - .02 or math.hypot(x, y) < LIBRE_C or REL.desq(np.array(x), np.array(y)) < REL.PLAZA + .16 or pe > .6:
            if cur: tramos.append(cur); cur = []
            continue
        cur.append((su.c[0] + x, su.c[1] + y, float(su.h(x, y)))); puestos.append((x, y, .03))
    if cur: tramos.append(cur)
    o = bpy.data.objects.new('esp_cerca', PROP.muro('esp_cerca', tramos, rng)); col.objects.link(o)
    return sum(len(t) for t in tramos)

# ---------- mina (monte): boca en una ladera mirando cuesta abajo, vía que baja siguiendo el suelo, carrito ----------
def mina(col, su, rng, puestos):   # sitio y tajo del terreno en REL.tallar_mina; la pieza en colonos_mina.py
    r = MINA.armar(su, rng)
    if not r: print('mina: sin ladera'); return 0
    me, ps = r
    o = bpy.data.objects.new('esp_mina', me); col.objects.link(o); puestos += ps
    return 1
