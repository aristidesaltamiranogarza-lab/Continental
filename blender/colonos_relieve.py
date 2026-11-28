# blender/colonos_relieve.py — Colonos G1: relieve de una loseta por código (numpy, sin bpy).
# campo(tipo, var) -> Campo: rejilla de alto relativo a la banda de orilla (0 en la banda), con ruido en capas,
# erosión hidráulica (gotas en paralelo) y térmica; la orilla se fuerza a 0 con la máscara hexagonal.
# Se prueba solo: python blender/colonos_relieve.py monte 1  (imprime alto máx. y tiempo)
import math, os, time
import numpy as np

SQ3 = math.sqrt(3)
EXT = 1.05          # la rejilla cubre [-EXT, EXT]² (la loseta tiene radio 1)
BANDA = .15         # igual que colonos_gen.py
# M1: cada loseta es una meseta a su alto (ALTO) con borde de pasto redondeado (LABIO, en dhex) que baja a una franja de
# sendero común a SENDERO (de LABIO[1] al filo); plazuela redonda de radio PLAZA en cada esquina (comparten 3 losetas).
ALTO = {'campo': .145, 'desierto': .15, 'oro': .155, 'pasto': .16, 'bosque': .165, 'cerro': .17, 'monte': .19}
SENDERO = .125
LABIO = (.865, .94)
PLAZA = .15
ESQ = [(math.cos(math.radians(30 + 60 * k)), math.sin(math.radians(30 + 60 * k))) for k in range(6)]   # punta arriba, radio 1

def dhex(X, Y):
    return np.maximum(np.abs(X), np.maximum(np.abs(.5 * X + SQ3 / 2 * Y), np.abs(-.5 * X + SQ3 / 2 * Y))) / (SQ3 / 2)

def suave(a, b, t): t = np.clip((t - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

def desq(X, Y):   # distancia a la esquina más cercana
    return np.min([np.hypot(X - a, Y - b) for a, b in ESQ], 0)

def borde(X, Y):   # (labio 1 adentro → 0 en el sendero, sendero 0/1, e) con e<0 adentro y e≥1 en el sendero/plazuela
    w = LABIO[1] - LABIO[0]
    e = np.maximum((dhex(X, Y) - LABIO[0]) / w, (PLAZA + w * .87 - desq(X, Y)) / (w * .87))
    return 1 - suave(0, 1, e), suave(.92, 1.05, e), e

def mascara(X, Y, ini=.6):   # 1 en el interior, 0 desde el borde interno de la banda
    return 1 - suave(ini, 1 - BANDA, dhex(X, Y))

# ---------- ruido ----------
class Ruido:   # ruido de gradiente (tipo Perlin): sin los anillos que deja el de valor en las crestas
    def __init__(s, rng, L=64):
        a = rng.random((L, L)) * 6.2832; s.L = L; s.gx, s.gy = np.cos(a), np.sin(a); s.o = rng.random(2) * L
    def __call__(s, X, Y, f):   # ~[-1, 1]
        u, v = X * f + s.o[0], Y * f + s.o[1]
        i, j = np.floor(u).astype(int), np.floor(v).astype(int); fu, fv = u - i, v - j
        L = s.L; i0, i1, j0, j1 = i % L, (i + 1) % L, j % L, (j + 1) % L
        def g(jj, ii, dx, dy): return s.gx[jj, ii] * dx + s.gy[jj, ii] * dy
        n00, n10 = g(j0, i0, fu, fv), g(j0, i1, fu - 1, fv); n01, n11 = g(j1, i0, fu, fv - 1), g(j1, i1, fu - 1, fv - 1)
        su, sv = fu * fu * fu * (fu * (fu * 6 - 15) + 10), fv * fv * fv * (fv * (fv * 6 - 15) + 10)
        return ((n00 * (1 - su) + n10 * su) * (1 - sv) + (n01 * (1 - su) + n11 * su) * sv) * 1.6

def fbm(R, X, Y, f, oct=5, gan=.5):
    t, a, n = 0, 1, 0
    for k in range(oct): t += a * R(X, Y, f * 2 ** k); n += a; a *= gan
    return t / n

def crestas(R, X, Y, f, oct=5):   # ruido de crestas (1 en la cresta), cada octava pesada por la anterior
    t, a, w, n = 0, 1, 1, 0
    for k in range(oct):
        r = 1 - np.abs(R(X, Y, f * 2.03 ** k)); r = r * r * w
        t += a * r; n += a; w = np.clip(r * 1.6, 0, 1); a *= .5
    return t / n

# ---------- perfiles por tipo (alto en unidades del mundo, radio = 1) ----------
def p_monte(rng, R, X, Y):   # media luna de crestas atrás (+y, lejos de la cámara) que llena la loseta; claro al centro para la ficha
    ph = rng.random() * 6.28; ab = rng.uniform(-.25, .25)                        # giro leve de la media luna por variante
    wx, wy = .2 * fbm(R, X + 3.1, Y, 1.4, 3), .2 * fbm(R, X, Y - 2.7, 1.4, 3)   # deformación del dominio
    Xw, Yw = X + wx, Y + wy
    r = np.hypot(Xw, Yw); a = np.arctan2(Yw, Xw) - ab
    atras = np.clip(.62 + .42 * np.sin(a), 0, 1)                                 # 1 atrás, ~.2 hacia la cámara
    r0 = .5 + .07 * np.sin(3 * a + ph)
    env = np.exp(-((r - r0) / (.2 + .12 * atras)) ** 2) * (.06 + .94 * atras ** 1.6)
    env = np.maximum(env, .3 * np.exp(-((r - .76) / .14) ** 2) * (.12 + .88 * atras))   # estribaciones hasta la banda
    env *= 1 - suave(.84, .9, dhex(X, Y))
    cr = crestas(R, Xw, Yw, 2.0, 6)
    pa = math.pi / 2 + ab + (rng.random() - .5) * .9                            # cumbre principal, atrás
    px, py = r0.mean() * math.cos(pa), r0.mean() * math.sin(pa)
    pico = np.exp(-((Xw - px) ** 2 + (Yw - py) ** 2) / .03)
    claro = np.exp(-(np.hypot(X, Y) / .3) ** 4)                                  # claro alpino al centro
    base = .05 + .03 * fbm(R, X, Y, 2.4, 4)
    return (base + env ** 1.2 * (.12 + .74 * cr) + .24 * pico * env) * (1 - .8 * claro) + .04 * claro

def p_pasto(rng, R, X, Y):
    wx = .25 * fbm(R, X - 1.3, Y + 4.2, 1.2, 2)
    lomas = fbm(R, X + wx, Y - wx, 1.7, 4, .45)
    return .02 + .085 * lomas + .006 * fbm(R, X, Y, 7, 2)

def p_suave(rng, R, X, Y): return .04 + .05 * fbm(R, X, Y, 2, 4)

PERFIL = {'monte': p_monte, 'pasto': p_pasto}
ERO = {'monte': (120000, 1.6), 'pasto': (12000, .25)}   # gotas, fuerza
_INI = {'monte': (.74, .8)}   # máscara del relieve (inicio, fin) por tipo
POST = {}                     # M3: retoques después de la erosión (colonos_terrenos.py)

# ---------- erosión ----------
def bil(H, x, y):
    i, j = x.astype(int), y.astype(int); fx, fy = x - i, y - j
    h00, h10, h01, h11 = H[j, i], H[j, i + 1], H[j + 1, i], H[j + 1, i + 1]
    return h00, h10, h01, h11, fx, fy

def hidraulica(H, rng, n, fuerza, lote=2500, pasos=34, msk=None):
    G = H.shape[0]; ine, cap, mins, ero, dep, eva, grav = .05, 4., .01, .15 * fuerza, .3, .02, 4.
    hecho = 0
    while hecho < n:
        m = min(lote, n - hecho); hecho += m
        x = rng.random(m) * (G - 3) + 1; y = rng.random(m) * (G - 3) + 1
        if msk is not None:   # nacen solo donde hay relieve
            ok = msk[y.astype(int), x.astype(int)] > .05; x, y = x[ok], y[ok]; m = len(x)
        dx, dy = np.zeros(m), np.zeros(m); vel, agua, sed = np.ones(m), np.ones(m), np.zeros(m); viva = np.ones(m, bool)
        for _ in range(pasos):
            h00, h10, h01, h11, fx, fy = bil(H, x, y)
            gx = (h10 - h00) * (1 - fy) + (h11 - h01) * fy; gy = (h01 - h00) * (1 - fx) + (h11 - h10) * fx
            h = (h00 * (1 - fx) + h10 * fx) * (1 - fy) + (h01 * (1 - fx) + h11 * fx) * fy
            dx = dx * ine - gx * (1 - ine); dy = dy * ine - gy * (1 - ine)
            ln = np.hypot(dx, dy); z = ln < 1e-9
            if z.any(): a = rng.random(z.sum()) * 6.2832; dx[z], dy[z], ln[z] = np.cos(a), np.sin(a), 1
            dx, dy = dx / ln, dy / ln
            nx, ny = x + dx, y + dy
            viva &= (nx >= 1) & (nx < G - 2) & (ny >= 1) & (ny < G - 2)
            nx, ny = np.where(viva, nx, x), np.where(viva, ny, y)
            a00, a10, a01, a11, fx2, fy2 = bil(H, nx, ny)
            nh = (a00 * (1 - fx2) + a10 * fx2) * (1 - fy2) + (a01 * (1 - fx2) + a11 * fx2) * fy2
            dh = nh - h
            c = np.maximum(-dh, mins) * vel * agua * cap
            depo = (sed > c) | (dh > 0)
            amt = np.where(depo, np.where(dh > 0, np.minimum(dh, sed), (sed - c) * dep), -np.minimum((c - sed) * ero, -dh))
            amt = np.where(viva, amt, 0)
            sed -= amt                                   # amt > 0 deja, < 0 levanta
            i, j = x.astype(int), y.astype(int)
            for di, dj, w in ((0, 0, (1 - fx) * (1 - fy)), (1, 0, fx * (1 - fy)), (0, 1, (1 - fx) * fy), (1, 1, fx * fy)):
                np.add.at(H, (j + dj, i + di), amt * w)
            vel = np.minimum(np.sqrt(np.maximum(vel * vel - dh * grav, 0)), 8); agua *= 1 - eva
            x, y = nx, ny
            if not viva.any(): break
    return H

def termica(H, talud=1.0, it=25, k=.45):
    for _ in range(it):
        mov = np.zeros_like(H)
        for sh in ((0, 1), (0, -1), (1, 0), (-1, 0)):
            V = np.roll(H, sh, (0, 1)); d = H - V; ex = np.maximum(d - talud, 0) * k * .25
            mov -= ex; mov += np.roll(ex, (-sh[0], -sh[1]), (0, 1))
        H += mov
    return H

def blur(H, a=.5):
    B = (np.roll(H, 1, 0) + np.roll(H, -1, 0) + np.roll(H, 1, 1) + np.roll(H, -1, 1)) * .25
    return H * (1 - a) + B * a

# ---------- campo ----------
class Campo:
    def __init__(s, H, G): s.H, s.G = H, G; s.d = 2 * EXT / (G - 1)
    def __call__(s, x, y):   # alto relativo en (x, y) local, bilineal
        u = (np.asarray(x) + EXT) / s.d; v = (np.asarray(y) + EXT) / s.d
        u, v = np.clip(u, 0, s.G - 1.001), np.clip(v, 0, s.G - 1.001)
        h00, h10, h01, h11, fx, fy = bil(s.H, u, v)
        return (h00 * (1 - fx) + h10 * fx) * (1 - fy) + (h01 * (1 - fx) + h11 * fx) * fy
    def pendiente(s, x, y, e=.012):   # |gradiente| (alto/distancia)
        return np.hypot(s(x + e, y) - s(x - e, y), s(x, y + e) - s(x, y - e)) / (2 * e)

_CACHE = {}
def campo(tipo, var=1, G=256):
    k = (tipo, var, G)
    if k in _CACHE: return _CACHE[k]
    if 'campo' not in PERFIL:   # M3: los demás terrenos (colonos_terrenos.py)
        import colonos_terrenos as TER; PERFIL.update(TER.PERFIL); ERO.update(TER.ERO); _INI.update(TER.INI); POST.update(TER.POST)
    rng = np.random.default_rng(sum(map(ord, tipo)) * 7919 + var * 104729)
    R = Ruido(rng)
    a = np.linspace(-EXT, EXT, G); X, Y = np.meshgrid(a, a)
    INI = _INI.get(tipo, (.6, .66))
    M = mascara(X, Y, INI[0])
    H = PERFIL.get(tipo, p_suave)(rng, R, X, Y) * M
    K = (G - 1) / (2 * EXT)                       # alto en unidades de celda para erosionar
    H = H * K
    n, f = ERO.get(tipo, (10000, .3)); n = int(n * (G / 256) ** 2 * float(os.environ.get('CO_ERO', 1)))
    if n: H0 = H.copy(); H = hidraulica(H, rng, n, f, msk=M); H = H0 + blur(H - H0, .6)   # el cambio se reparte (sin hoyos)
    H = termica(H, talud=1.1 if tipo == 'monte' else .6)
    H = blur(H, .35) / K
    H = np.maximum(H, -.015); H = blur(H, .5 * np.clip(1 - H / .12, 0, 1))   # faldas sin picos de depósito
    H *= mascara(X, Y, INI[1])   # la banda queda exacta en 0
    _, _, e = borde(X, Y); H *= 1 - suave(-1.6, -.1, e)   # nada de relieve junto a las plazuelas
    c = _CACHE[k] = Campo(H, G); c.sitios = {}
    if tipo == 'monte': tallar_mina(c, var)
    if tipo in POST: POST[tipo](c, np.random.default_rng(rng.integers(1 << 30)), R, X, Y, mascara(X, Y, INI[1]) * (1 - suave(-1.6, -.1, e)))
    c.rel = c.H.copy()                                     # solo el relieve (máscaras de material)
    lab, _, _ = borde(X, Y); c.H = c.H - (1 - lab) * (ALTO.get(tipo, .16) - SENDERO)   # borde redondeado que baja al sendero
    return c

# ---------- mina: sitio en una ladera mirando a la cámara y tajo en el terreno (explanada al frente, pared de roca arriba de la boca) ----------
def _huella(f, x, y, r, n=8):
    a = np.linspace(0, 2 * math.pi, n, endpoint=False); hs = f(np.r_[x, x + r * np.cos(a)], np.r_[y, y + r * np.sin(a)])
    return float(hs.max() - hs.min()) / (2 * r)

def sitio_mina(c, var):
    rng = np.random.default_rng(4242 + var); best = None
    for _ in range(2500):
        x, y = rng.uniform(-.75, .75, 2); dh = float(dhex(np.array(x), np.array(y)))
        if not (.4 < dh < .7): continue
        e = .015; gx = float(c(x + e, y) - c(x - e, y)) / (2 * e); gy = float(c(x, y + e) - c(x, y - e)) / (2 * e); pe = math.hypot(gx, gy)
        if not (.55 < pe < 1.3): continue
        ux, uy = -gx / pe, -gy / pe; fx, fy = x + ux * .2, y + uy * .2
        if float(dhex(np.array(fx), np.array(fy))) > .77: continue
        pv = _huella(c, fx, fy, .06)
        if pv > .45: continue
        sc = pv + .3 * abs(pe - .9) - .3 * max(0, -uy)     # vía tendida y boca hacia la cámara (-y)
        if best is None or sc < best[0]: best = (sc, x, y, ux, uy)
    return best and best[1:]

def tallar_mina(c, var, alto=.09, zanja=.04, largo=.15):
    """Pared de roca arriba de la boca, zanja bajo el túnel (la malla del túnel la tapa: así el terreno no cruza la boca) y explanada al frente."""
    s = sitio_mina(c, var); c.mina = None
    if not s: return
    x, y, ux, uy = s; h0 = float(c(x + ux * .02, y + uy * .02))
    a = np.linspace(-EXT, EXT, c.G); X, Y = np.meshgrid(a, a)
    lx = (X - x) * ux + (Y - y) * uy; ay = np.abs(-(X - x) * uy + (Y - y) * ux)
    fr = (1 - suave(.05, .085, ay)) * (1 - suave(.07, .12, lx)) * suave(-.006, 0, lx)          # explanada
    c.H = c.H - fr * np.maximum(c.H - h0, 0)
    pa = (1 - suave(.065, .105, ay)) * suave(0, -.006, lx) * (1 - suave(-.08, -.17, lx))       # pared
    c.H = c.H + pa * np.maximum(h0 + alto - c.H, 0)
    z = (ay < zanja) & (lx < .002) & (lx > -largo)                                             # zanja (bajo el piso del túnel)
    c.H = np.where(z, np.minimum(c.H, h0 - .014), c.H)
    c.mina = (x, y, ux, uy, h0)

if __name__ == '__main__':
    import sys
    t = sys.argv[1] if len(sys.argv) > 1 else 'monte'; v = int(sys.argv[2]) if len(sys.argv) > 2 else 1
    t0 = time.time(); c = campo(t, v); print(t, v, 'max %.3f min %.3f  %.1fs' % (c.H.max(), c.H.min(), time.time() - t0))
