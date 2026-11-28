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
import colonos_terrenos as TER
import colonos_props as PROP   # G4: pinos, ovejas, matas, rocas y cerca con color por vértice
import colonos_mina as MINA    # G4: entrada de mina
import colonos_props_t as PROPT   # M3: piezas de campo, cerro, bosque, desierto y oro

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
    # M3
    for k, sd, v, al, an in (('arbol', 61, '#3f6b2e', .15, .06), ('arbol_b', 62, '#4f7a32', .13, .055), ('arbol_c', 63, '#355f2c', .17, .065), ('arbol_s', 64, '#5f7038', .1, .045)):
        BASE[k] = PROPT.arbol('esp_' + k, sd, v, al, an)
    for i in range(3):
        BASE['roca_r%d' % i] = PROP.roca('esp_roca_r%d' % i, 70 + i, '#9a5a40'); BASE['roca_d%d' % i] = PROP.roca('esp_roca_d%d' % i, 80 + i, '#b98f63', hondo=(.5, .75))
        BASE[('cactus', 'cactus_b', 'cactus_c')[i]] = PROPT.cactus('esp_cactus%d' % i, 90 + i)
    BASE['seco'] = PROP.mata('esp_seco', 6, '#8a8048'); BASE['paca'] = PROPT.paca('esp_paca', 1); BASE['tocon'] = PROPT.tocon('esp_tocon', 2)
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
    if tipo == 'campo':   # árboles y matas en los bordos entre parcelas, pacas en la segada
        return [(('arbol', 'arbol_b'), 9, .08, .03, .5, .01, (.7, .95), lambda d: (d['bo'] < .011) & (d['pe'] < .4)),
                (('paca',), 9, .035, .02, .3, .002, (.9, 1.1), lambda d: (d['pid'] == TER.SEGADO) & (d['bo'] > .03)),
                (('mata', 'mata_s'), 7, .05, .02, .5, .006, (.8, 1.1), lambda d: d['bo'] < .011)]
    if tipo == 'cerro':
        return [(('roca_r0', 'roca_r1', 'roca_r2'), 10, .08, .03, 2.2, .45, (.016, .03), lambda d: (d['pe'] > .5) & (d['pit'] < .2)),
                (('arbol_s',), 5, .12, .03, .35, .01, (.75, .95), lambda d: (d['pr'] < .5) & (d['pe'] < .3)),
                (('seco', 'mata_s'), 9, .07, .02, .5, .006, (.8, 1.2), lambda d: (d['pe'] < .45) & (d['pit'] < .2))]
    if tipo == 'bosque':   # hoja ancha abajo y al frente, pinos en todo; denso, que se lea como copa
        return [(('arbol', 'arbol_b', 'arbol_c'), 34, .062, .03, .55, .01, (.95, 1.25), lambda d: (d['pe'] < .5) & (d['cl'] < .2) & (d['al'] < .55)),
                (pinos[0], 110, .048, .02, .65, .012, (.85, 1.3), lambda d: (d['pe'] < .65) & (d['cl'] < .2)),
                (('mata',), 22, .04, .02, .7, .006, (.8, 1.2), lambda d: d['pe'] < .6)]
    if tipo == 'desierto':
        return [(('roca_d0', 'roca_d1', 'roca_d2'), 16, .06, .03, 2.4, .45, (.014, .034), lambda d: ((d['mes'] > .15) & (d['mes'] < .95)) | (d['pe'] > .55)),
                (('cactus', 'cactus_b', 'cactus_c'), 11, .07, .015, .5, .004, (.85, 1.15), lambda d: (d['pe'] < .45) & (d['mes'] < .2)),
                (('seco',), 11, .06, .02, .6, .005, (.8, 1.2), lambda d: (d['pe'] < .5) & (d['mes'] < .4))]
    if tipo == 'oro':   # peñascos en las orillas y laderas, pocos pinos arriba, musgo
        return [(('roca0', 'roca1', 'roca2'), 30, .045, .03, 2.6, .45, (.016, .036), lambda d: ((d['dn'] > 1.1) & (d['dn'] < 2.4)) | (d['pe'] > .6)),
                (pinos[0], 9, .08, .02, .5, .012, (.75, 1.0), lambda d: (d['pe'] < .45) & (d['dn'] > 3)),
                (('mata', 'mata_s'), 14, .05, .02, .6, .006, (.8, 1.2), lambda d: (d['pe'] < .55) & (d['dn'] > 1.8))]
    return [(('roca0', 'roca1', 'roca2'), 12, .09, .03, 1.8, .45, (.02, .04), lambda d: d['pe'] > .4),
            (('mata_s',), 10, .08, .02, .6, .006, (.8, 1.2), lambda d: d['pe'] < .5)]

LIBRE_C, LIBRE_O = .3, .8   # centro (ficha de número) y banda de orilla (poblados y caminos) quedan sin nada

def candidatos(tipo, var, rng, n=5000):
    x = rng.uniform(-1, 1, n); y = rng.uniform(-1, 1, n)
    dh = REL.dhex(x, y); ok = (dh < LIBRE_O) & (np.hypot(x, y) > LIBRE_C) & (REL.desq(x, y) > REL.PLAZA + .16); x, y, dh = x[ok], y[ok], dh[ok]
    f = REL.campo(tipo, var); hs = f(x, y); m = CMAT.mascaras(tipo, var, x, y, hs)
    hmax = max(float(f.H.max()), .05)
    d = dict(x=x, y=y, dh=dh, pe=f.pendiente(x, y), ro=m[:, 0], ni=m[:, 1], ve=1 - np.max(m[:, :3], 1), al=hs / hmax, pr=m[:, 1])
    for k, g in (('bo', 'borde'), ('pit', 'pit'), ('cl', 'claro2'), ('mes', 'mes'), ('dn', 'rio')):   # M3: rejillas extra del terreno
        if hasattr(f, g): d[k] = getattr(f, g)(x, y)
    if hasattr(f, 'parc'): d['pid'] = np.rint(f.parc(x, y)).astype(int)
    return d

def poblar(col, tipo, var, c, orilla, rng=None):
    base(); rng = rng or np.random.default_rng(sum(map(ord, tipo)) * 31 + var * 977)
    su = Suelo(tipo, var, c, orilla); d = candidatos(tipo, var, rng)
    puestos, cuenta = [], {}   # (x, y, radio) ya ocupados
    def libre(x, y, r, sep): return all((x - a) ** 2 + (y - b) ** 2 > max(sep, r + q) ** 2 for a, b, q in puestos)
    extra = mina(col, su, rng, puestos) if tipo == 'monte' else cerca(col, su, rng, puestos) if tipo == 'pasto' else FIJAS[tipo](col, su, rng, puestos) if tipo in FIJAS else 0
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

# ---------- M3: piezas fijas de cada terreno, en los sitios ya aplanados por colonos_terrenos.py ----------
def _pon(col, su, me, x, y, giro, nom, r=.03):
    z = su.huella(x, y, r)[0]; o = bpy.data.objects.new(nom, me); o.matrix_world = T((su.c[0] + x, su.c[1] + y, z)) @ RZ(giro); col.objects.link(o); return o

def f_campo(col, su, rng, puestos):
    x, y, g = su.f.sitios['molino']; o = _pon(col, su, PROPT.molino('esp_molino', 5), x, y, g, 'esp_molino', .04); o.scale = (1.35,) * 3; puestos.append((x, y, .09))
    return 1 + trigo(col, su, rng, x, y)

def trigo(col, su, rng, mx, my):   # M3: matas de trigo en hileras sobre la cresta de cada surco (misma fase que el shader)
    f = su.f; lam = .04; paso = .0095; P, PID = [], []
    for pid, th in enumerate(f.ang):
        if pid == TER.SEGADO: continue
        d, e = np.array([math.cos(th), math.sin(th)]), np.array([-math.sin(th), math.cos(th)])
        u = lam * (.25 + np.arange(-30, 31)); v = np.arange(-1.1, 1.1, paso)
        U, Vv = np.meshgrid(u, v); U = U + rng.normal(0, .0045, U.shape); Vv = Vv + rng.normal(0, .003, Vv.shape)
        X, Y = U * d[0] + Vv * e[0], U * d[1] + Vv * e[1]; X, Y = X.ravel(), Y.ravel()
        ok = (np.abs(X) < 1) & (np.abs(Y) < 1); X, Y = X[ok], Y[ok]
        ok = (np.rint(f.parc(X, Y)).astype(int) == pid) & (f.borde(X, Y) > .021) & (REL.dhex(X, Y) < .82) & (REL.desq(X, Y) > REL.PLAZA + .07)              & (np.hypot(X, Y) > .215) & (np.hypot(X - mx, Y - my) > .085)
        P.append(np.stack([X[ok], Y[ok]], 1)); PID.append(np.full(ok.sum(), pid))
    P, PID = np.concatenate(P), np.concatenate(PID)
    z = su.h(P[:, 0], P[:, 1]) - .002
    tono = TER.TONO_CAMPO[PID % len(TER.TONO_CAMPO)]; tono = tono / tono.max(1, keepdims=True) * np.clip(tono.mean(1, keepdims=True) * 1.15, .8, 1.1)
    verde = tono[:, 1] > tono[:, 0]; tono[verde] = tono[verde] * np.array([.62, .95, .45])     # parcela tierna: más verde
    alto = np.where(verde, .026, .034) * (1 + rng.normal(0, .07, len(P)))
    W = np.stack([su.c[0] + P[:, 0], su.c[1] + P[:, 1], z], 1)
    o = bpy.data.objects.new('esp_trigo', PROPT.trigo('esp_trigo', W, tono, alto)); col.objects.link(o)
    print('trigo', len(P), 'matas'); return len(P)

def f_cerro(col, su, rng, puestos):
    x, y, g = su.f.sitios['horno']; _pon(col, su, PROPT.horno('esp_horno', 7), x, y, g, 'esp_horno', .05); puestos.append((x, y, .09))
    me = PROPT.ladrillos('esp_ladrillos', 8)
    for dx, dy in ((-.085, -.02), (.0, -.085)):
        _pon(col, su, me, x + dx, y + dy, g + rng.normal(0, .3), 'esp_ladrillos', .03); puestos.append((x + dx, y + dy, .04))
    px, py, _ = su.f.sitios['cantera']
    _pon(col, su, PROPT.tendido('esp_tendido', 9), px + .01, py - .01, rng.uniform(-.3, .3), 'esp_tendido', .01)
    for k in range(2):
        a = rng.uniform(0, 6.28); _pon(col, su, PROPT.monton('esp_monton%d' % k, 10 + k), px + .075 * math.cos(a), py + .075 * math.sin(a), 0, 'esp_monton', .01)
    puestos.append((px, py, .13)); return 4

def f_bosque(col, su, rng, puestos):
    x, y, g = su.f.sitios['aserradero']; _pon(col, su, PROPT.aserradero('esp_aserradero', 11), x, y, g, 'esp_aserradero', .05); puestos.append((x, y, .1))
    n = 0
    for _ in range(40):
        if n >= 8: break
        a, r = rng.uniform(0, 6.28), rng.uniform(.08, .14); px, py = x + r * math.cos(a), y + r * math.sin(a)
        if REL.dhex(np.array(px), np.array(py)) > LIBRE_O or any((px - p) ** 2 + (py - q) ** 2 < (w + .012) ** 2 for p, q, w in puestos): continue
        e = float(rng.uniform(.8, 1.2)); inst(col, 'tocon', T((su.c[0] + px, su.c[1] + py, su.huella(px, py, .01)[0])) @ RZ(rng.uniform(0, 6.28)) @ S(e, e, e), 'esp_bosque_tocon')
        puestos.append((px, py, .012)); n += 1
    return 1 + n

def agua_mat():   # M3: agua con color por vértice (espuma blanca en la cascada y su poza)
    if 'agua' in MATS: return MATS['agua']
    m = bpy.data.materials.new('esp_agua'); m.use_nodes = True; N = m.node_tree.nodes
    b = next(x for x in N if x.type == 'BSDF_PRINCIPLED'); vc = N.new('ShaderNodeVertexColor'); vc.layer_name = 'Col'
    m.node_tree.links.new(vc.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = .2
    MATS['agua'] = m; return m

def f_oro(col, su, rng, puestos):   # agua que sigue el nivel del río (poza, cascada, bajada) y pepitas en las orillas
    f = su.f; G = 260; a = np.linspace(-1, 1, G); X, Y = np.meshgrid(a, a); D = f.rio(X, Y) < 1.2
    idx = -np.ones((G, G), int); idx[D] = np.arange(D.sum())
    x, y = X[D], Y[D]; dn = f.rio(x, y); z = su.o + f.wnivel(x, y); cae = f.cae(x, y); t = f.t(x, y)
    z = np.where((dn < .7) & (cae > .2), np.maximum(z, su.h(x, y) + .004), z)   # en los saltos el agua cubre la roca (la malla del terreno es más gruesa)
    abajo = np.exp(-((t - .45) / .04) ** 2) + np.exp(-((t - .14) / .03) ** 2)                                  # espuma al pie de la cascada
    esp = np.clip(np.maximum(cae * (1.05 + .2 * np.sin(t * 260)), abajo * .75) + .35 * REL.suave(.7, 1.15, dn), 0, 1)
    hondo = 1 - REL.suave(0, 1, dn)
    base = np.array(PROP.lin('#3f9aa3'))[None] * (1 - .35 * hondo)[:, None]
    colr = base * (1 - esp[:, None]) + np.array(PROP.lin('#e9f2f0'))[None] * esp[:, None]
    vs = np.stack([su.c[0] + x, su.c[1] + y, z], 1)
    fs = [(idx[j, i], idx[j, i + 1], idx[j + 1, i + 1], idx[j + 1, i]) for j in range(G - 1) for i in range(G - 1)
          if D[j, i] and D[j, i + 1] and D[j + 1, i] and D[j + 1, i + 1]]
    me = bpy.data.meshes.new('esp_agua'); me.from_pydata(vs.tolist(), [], fs)
    ca = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); ca.data.foreach_set('color', np.c_[colr, np.ones(len(colr))].ravel())
    for p_ in me.polygons: p_.use_smooth = True
    me.materials.append(agua_mat()); col.objects.link(bpy.data.objects.new('esp_agua', me))
    n = 0   # peñascos dentro de los rápidos (el agua blanca se lee alrededor)
    for _ in range(300):
        if n >= 9: break
        px, py = rng.uniform(-.8, .8, 2)
        if float(f.rio(px, py)) > .85 or not (.27 < float(f.t(px, py)) < .5): continue
        k = 'roca%d' % rng.integers(3); e = float(rng.uniform(.014, .022))
        inst(col, k, T((su.c[0] + px, su.c[1] + py, z_ := su.o + float(f.wnivel(px, py)) - e * .5)) @ RZ(rng.uniform(0, 6.28)) @ S(e, e, e), 'esp_oro_rapido'); n += 1
    (fx, fy), dv = f.fin; dv = dv / (np.hypot(*dv) or 1)   # el río se pierde entre peñascos grandes
    for k in range(6):
        a = rng.uniform(-1.3, 1.3); r = rng.uniform(.0, .045); px = fx + dv[0] * .015 + r * math.cos(a) * dv[0] - r * math.sin(a) * dv[1]
        py = fy + dv[1] * .015 + r * math.sin(a) * dv[0] + r * math.cos(a) * dv[1]; e = float(rng.uniform(.04, .06)) * (1 - .3 * (r / .045))
        inst(col, 'roca%d' % rng.integers(3), T((su.c[0] + px, su.c[1] + py, su.huella(px, py, e)[0] - e * .2)) @ RZ(rng.uniform(0, 6.28)) @ S(e, e, e), 'esp_oro_fin')
        puestos.append((px, py, e))
    me = PROPT.pepitas('esp_pepitas', 12, 7); n = 0
    for _ in range(400):
        if n >= 5: break
        px, py = rng.uniform(-.8, .8, 2); d = float(f.rio(px, py))
        if not (1.05 < d < 1.35) or float(f.t(px, py)) < .48 or math.hypot(px, py) < LIBRE_C or any((px - p) ** 2 + (py - q) ** 2 < (w + .03) ** 2 for p, q, w in puestos): continue
        o = _pon(col, su, me, px, py, rng.uniform(0, 6.28), 'esp_pepitas', .012); o.scale = (1.4,) * 3; puestos.append((px, py, .025)); n += 1
    return 1 + n

FIJAS = {'campo': f_campo, 'cerro': f_cerro, 'bosque': f_bosque, 'oro': f_oro}
