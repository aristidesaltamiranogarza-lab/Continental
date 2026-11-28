# blender/colonos_terrenos.py — Colonos M3 (COLONOS_3D.md): relieve, máscaras y tinte de campo, cerro, bosque, desierto y oro.
# Versión rápida: relieve con su firma (parcelas con surcos, terrazas de barro, lomas de bosque, dunas con meseta, río) + color.
# colonos_relieve.campo() lo carga solo: PERFIL (antes de la erosión), ERO, INI y POST (después: lo que la erosión borraría).
# Cada POST deja en c rejillas extra (Campo) que leen las máscaras y el esparcido, y c.sitios {pieza: (x, y, giro)} ya aplanados.
import math
import numpy as np
import colonos_relieve as REL
from colonos_relieve import fbm, suave, dhex, Campo

def _claro(X, Y, r=.3): return np.exp(-(np.hypot(X, Y) / r) ** 4)   # claro del centro (ficha de número / ladrón)

# ---------- perfiles ----------
def p_campo(rng, R, X, Y):   # casi plano, sube apenas hacia atrás
    return .014 + .014 * fbm(R, X, Y, 1.2, 3) + .018 * suave(-.3, .9, Y)

CERROS = ((-.3, .3, .25, .2), (.18, .46, .22, .21), (.5, .1, .17, .12), (-.52, -.12, .14, .08), (-.24, -.5, .16, .1), (.12, -.6, .1, .05))   # (x, y, ancho, alto)
def p_cerro(rng, R, X, Y):   # cerros redondos atrás y a los lados; terrazas en POST
    h = .015 + .01 * fbm(R, X, Y, 1.6, 3)
    for x, y, s, a in CERROS:   # cerros lisos y redondos; el detalle lo dan las terrazas
        x, y = x + rng.normal(0, .03), y + rng.normal(0, .03)
        h = h + a * np.exp(-((X - x) ** 2 + (Y - y) ** 2) / s ** 2) * (1 + .08 * fbm(R, X + x, Y + y, 1.8, 2))
    return h * (1 - .85 * _claro(X, Y))

def p_bosque(rng, R, X, Y):   # lomas suaves, más altas atrás
    w = .2 * fbm(R, X + 2, Y - 1, 1.1, 2)
    return (.03 + .06 * fbm(R, X + w, Y - w, 1.6, 4) + .05 * suave(-.1, .7, Y)) * (1 - .6 * _claro(X, Y))

def p_desierto(rng, R, X, Y):   # dunas de cresta filosa (barlovento largo, sotavento corto) que serpentean; meseta en POST
    a = math.radians(rng.uniform(15, 35)); w = .16 * fbm(R, X, Y, 1.1, 3)
    u = (X * math.cos(a) + Y * math.sin(a) + w) / .21
    ph = u - np.floor(u); s = np.where(ph < .7, ph / .7, (1 - ph) / .3); s = s * s * (3 - 2 * s)
    amp = .04 * np.clip(.5 + .6 * fbm(R, X + 5, Y - 3, 1.3, 2), .15, 1)
    return (.012 + amp * s) * (1 - .85 * _claro(X, Y))

def p_oro(rng, R, X, Y):   # tierras altas de roca (crestas como el monte, más bajas); la garganta del río se talla en POST
    w = .15 * fbm(R, X + 1.7, Y - .4, 1.3, 3); Xw, Yw = X + w, Y - w
    cr = REL.crestas(R, Xw, Yw, 2.3, 5); cl = _claro(X, Y, .28)
    mac = np.exp(-((X + .32) ** 2 + (Y - .3) ** 2) / .2) + np.exp(-((X + .02) ** 2 + (Y - .58) ** 2) / .03)   # macizo atrás a la izquierda y repisa de la poza alta
    h = .05 + .03 * fbm(R, X, Y, 3, 3) + .05 * cr + mac * (.06 + .2 * cr)
    return h * (1 - .6 * cl) + .03 * cl

PERFIL = {'campo': p_campo, 'cerro': p_cerro, 'bosque': p_bosque, 'desierto': p_desierto, 'oro': p_oro}
ERO = {'campo': (2500, .12), 'cerro': (6000, .25), 'bosque': (12000, .3), 'desierto': (0, 0), 'oro': (60000, 1.1)}
INI = {'cerro': (.68, .74), 'desierto': (.7, .76), 'oro': (.7, .76), 'bosque': (.64, .7)}

# ---------- después de la erosión ----------
def aplanar(c, X, Y, x, y, r, sube=0.):   # explanada redonda (r) al alto del centro (+sube), borde suave
    h0 = float(c(x, y)) + sube; w = 1 - suave(r, r * 1.6, np.hypot(X - x, Y - y))
    c.H = c.H * (1 - w) + h0 * w

def _G(c, A): return Campo(A, c.G)

TONO_CAMPO = np.array([(1, .95, .8), (1.12, 1.04, .8), (.9, .8, .55), (.8, .95, .5), (1.18, 1.12, .96), (1.04, .9, .66), (.96, .88, .62), (1.08, .98, .7), (.92, .86, .6)])
SEGADO = 4   # parcela segada: rastrojo claro con pacas

def q_campo(c, rng, R, X, Y, fade):   # parcelas (Voronoi: bordes rectos) con surcos en su propia dirección; molino atrás
    a0 = rng.uniform(0, 2 * math.pi)
    S = [(rng.normal(0, .04), rng.normal(0, .04))]
    while len(S) < 9:
        x, y = rng.uniform(-.85, .85, 2)
        if float(dhex(np.array(x), np.array(y))) < .85 and all(math.hypot(x - p, y - q) > .36 for p, q in S): S.append((x, y))
    S = np.array(S); D2 = (X[None] - S[:, 0, None, None]) ** 2 + (Y[None] - S[:, 1, None, None]) ** 2
    o = np.argsort(D2, 0); i, j = o[0], o[1]
    d2i, d2j = np.take_along_axis(D2, o[:1], 0)[0], np.take_along_axis(D2, o[1:2], 0)[0]
    b = (d2j - d2i) / (2 * np.hypot(S[i, 0] - S[j, 0], S[i, 1] - S[j, 1]))
    ang = np.r_[0, rng.uniform(0, math.pi, len(S) - 1)]; ang[1:] = np.round(ang[1:] / (math.pi / 6)) * (math.pi / 6) + rng.normal(0, .08, len(S) - 1)
    c.parc, c.borde = _G(c, i.astype(float)), _G(c, b)
    c.ang = ang; c.n_parc = len(S)
    c.H = c.H + .0025 * suave(.006, .02, -np.abs(b - .008) + .02) * fade   # bordo de pasto entre parcelas
    # molino: atrás, sobre un montículo, lejos de los bordes de parcela
    best = None
    for _ in range(400):
        a = rng.uniform(math.radians(70), math.radians(150)); r = rng.uniform(.42, .56); x, y = r * math.cos(a), r * math.sin(a)
        if float(dhex(np.array(x), np.array(y))) > .66: continue
        sc = abs(float(c.borde(x, y)) - .0)
        if best is None or sc < best[0]: best = (sc, x, y)
    _, x, y = best; aplanar(c, X, Y, x, y, .05, .012)
    c.sitios = {'molino': (x, y, rng.uniform(-.35, .1))}

def q_cerro(c, rng, R, X, Y, fade):   # terrazas (escalones con contrahuella empinada), cantera al frente, explanada del horno atrás
    paso = .036; H = c.H; k = H / paso; fl = np.floor(k); fr = k - fl   # pocas terrazas anchas, contrahuella suave, solo en parte de los cerros
    T = (fl + suave(.55, 1, fr)) * paso; w = suave(.02, .055, H) * suave(-.35, .15, fbm(R, X - 3, Y + 5, 1.3, 2)) * .92
    c.H = H * (1 - w) + T * w; c.nivel = _G(c, fl * w)
    c.nz = _G(c, fbm(R, X + 7, Y - 2, 2.6, 3))
    # cantera: hoyo de paredes rectas (barro a la vista) al frente a la derecha
    px, py = .36 + rng.normal(0, .03), -.3 + rng.normal(0, .03)
    a = np.arctan2(Y - py, X - px); d = np.hypot(X - px, Y - py) / (1 + .12 * np.sin(3 * a + rng.uniform(0, 6)))
    piso = float(c(px, py)) - .035; r0 = .11
    hoyo = 1 - suave(r0 - .015, r0 + .012, d)
    c.H = c.H * (1 - hoyo) + np.minimum(c.H, piso) * hoyo
    c.pit = _G(c, 1 - suave(r0 - .02, r0 + .02, d))
    # horno: explanada en la falda de atrás a la izquierda
    hx, hy = -.12 + rng.normal(0, .04), .5 + rng.normal(0, .03)
    aplanar(c, X, Y, hx, hy, .065)
    c.sitios = {'cantera': (px, py, 0.), 'horno': (hx, hy, rng.uniform(-.4, .4))}

def q_bosque(c, rng, R, X, Y, fade):   # claro del aserradero al frente a la derecha
    x, y = .4 + rng.normal(0, .03), -.28 + rng.normal(0, .03)
    aplanar(c, X, Y, x, y, .085)
    c.claro2 = _G(c, 1 - suave(.1, .16, np.hypot(X - x, Y - y)))
    c.nz = _G(c, fbm(R, X - 4, Y + 1, 3, 3))
    c.sitios = {'aserradero': (x, y, rng.uniform(-.5, -.1))}

def q_desierto(c, rng, R, X, Y, fade):   # meseta de capas atrás a la derecha y un pináculo a la izquierda
    mes = np.zeros_like(c.H); top = np.zeros_like(c.H)
    for x, y, r0, hm in ((.24, .36, .18, .21), (-.42, .3, .065, .16)):
        a = np.arctan2(Y - y, X - x); ph = rng.uniform(0, 6.28)
        rr = np.hypot(X - x, Y - y) / (1 + .14 * np.sin(3 * a + ph) + .07 * fbm(R, X * 3, Y * 3, 2, 2))
        z = hm * (.5 * suave(r0 + .05, r0 + .015, rr) + .5 * suave(r0 - .005, r0 - .03, rr)) + .006 * fbm(R, X, Y, 9, 2) * suave(r0, r0 - .03, rr)
        z = np.maximum(z, .045 * suave(r0 + .16, r0 + .02, rr))   # talud de arena al pie
        c.H = np.maximum(c.H, z * fade + c.H * 0)
        mes = np.maximum(mes, suave(r0 + .07, r0 + .02, rr)); top = np.maximum(top, suave(r0 - .01, r0 - .04, rr))
    c.mes, c.top = _G(c, mes), _G(c, top); c.sitios = {}

def _ruta(pts, n=260):   # Catmull-Rom por los puntos; devuelve (n, 2)
    P = np.array([pts[0]] + list(pts) + [pts[-1]], float); out = []
    for k in range(1, len(P) - 2):
        p0, p1, p2, p3 = P[k - 1], P[k], P[k + 1], P[k + 2]
        for t in np.linspace(0, 1, n // (len(P) - 3), endpoint=False):
            out.append(.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t ** 3))
    out.append(P[-2]); return np.array(out)

OROP = [(-.06, .6), (.1, .55), (.27, .44), (.37, .24), (.37, .0), (.3, -.26), (.15, -.47), (.0, -.56)]   # nace en una grieta del macizo (atrás) y baja por la derecha
def _nivel(t):   # alto del agua: manantial en la grieta, primera caída, tramo alto, cascada de tres saltos, bajada suave
    return .29 - .075 * suave(.08, .12, t) - .055 * suave(.3, .32, t) - .055 * suave(.35, .37, t) - .045 * suave(.4, .42, t) - .025 * suave(.45, .97, t)

def q_oro(c, rng, R, X, Y, fade):   # garganta de roca: poza arriba, cascada, río que baja al frente rodeando el claro y otra poza
    ru = _ruta([(x + rng.normal(0, .012), y + rng.normal(0, .012)) for x, y in OROP], 320)
    t = np.linspace(0, 1, len(ru))
    an = (.042 + .008 * np.sin(t * 11 + 1)) * (.3 + .7 * suave(0, .1, t)) * (1 - .6 * suave(.85, 1, t)) - .01 * suave(.27, .3, t) * suave(.45, .42, t)   # sin pozas: angosto al nacer y al perderse
    dn = np.full(c.H.shape, 9.); ti = np.zeros(c.H.shape)
    for k in range(0, len(ru), 40):
        q, w = ru[k:k + 40], an[k:k + 40]
        D = np.hypot(X[None] - q[:, 0, None, None], Y[None] - q[:, 1, None, None]) / w[:, None, None]
        a = D.argmin(0); m = np.take_along_axis(D, a[None], 0)[0]; b = m < dn
        dn = np.where(b, m, dn); ti = np.where(b, t[k:k + 40][a], ti)
    L = _nivel(ti); H0 = c.H; H = H0.copy()
    cerca = suave(5, 1.4, dn); H = H + np.maximum(0, L + .04 - H) * cerca                          # orillas siempre arriba del agua
    H = np.minimum(H, L + .012 + .13 * suave(1, 4.8, dn))                                           # paredes de la garganta, abiertas
    lecho = L - .024 * (1 - suave(0, 1, dn)); wl = 1 - suave(.85, 1.08, dn); H = H * (1 - wl) + lecho * wl
    c.H = H0 * (1 - fade) + H * fade
    c.rio = _G(c, dn); c.wnivel = _G(c, L - .007); c.cae = _G(c, np.maximum(1 - suave(.12, .15, ti), suave(.28, .3, ti) * suave(.45, .43, ti)))
    c.t = _G(c, ti); c.fin = (ru[-1], ru[-1] - ru[-8]); c.nz = _G(c, fbm(R, X + 9, Y - 4, 2.4, 3)); c.sitios = {}

POST = {'campo': q_campo, 'cerro': q_cerro, 'bosque': q_bosque, 'desierto': q_desierto, 'oro': q_oro}

# ---------- máscaras (roca, propio, tierra) y tinte por vértice ----------
def mascaras(tipo, c, xs, ys, hs, pe, va, alt, f):
    """-> roca, propio (canal G: la capa propia del terreno), tierra, tinte (N, 3), surco (N, 3: dir·k, intensidad) o None."""
    S = suave; N = len(xs); tin = np.ones((N, 3)); sur = None; z = np.zeros(N)
    if tipo == 'campo':
        b = c.borde(xs, ys); pid = np.clip(np.rint(c.parc(xs, ys)).astype(int), 0, c.n_parc - 1)
        mx, my, _ = c.sitios['molino']; dm = np.hypot(xs - mx, ys - my)
        pr = S(.011, .02, b) * S(.055, .075, dm)
        tin = 1 + (TONO_CAMPO[pid % len(TONO_CAMPO)] - 1) * pr[:, None]
        k = 2 * math.pi / .04; seg = pid == SEGADO
        sur = np.stack([np.cos(c.ang[pid]) * k, np.sin(c.ang[pid]) * k, pr * f * np.where(seg, .45, 1)], 1)
        roca = S(.9, 1.4, pe) * .8; tierra = .55 * (1 - S(.004, .012, b)) * S(.06, .09, dm) + .5 * (1 - S(.03, .06, dm))
        return roca * f, pr * f, tierra * f, tin, sur
    if tipo == 'cerro':
        nv = c.nivel(xs, ys); par = np.floor(nv + .5) % 2; nz = c.nz(xs, ys); pit = c.pit(xs, ys)
        verde = S(.5, .75, nz) * (1 - S(.08, .3, alt)) * (1 - pit) * .8                     # pocas manchas de pasto en lo bajo
        pr = np.clip(1 - verde, 0, 1)
        roca = S(.75, 1.25, pe) * .95                                                       # contrahuellas y paredes de la cantera
        tierra = pit * .9
        tin = tin * (1 + .04 * (2 * par - 1) + .04 * np.clip(nz, -1, 1))[:, None] * (1 - .18 * pit)[:, None]
        return roca * f, pr * f, tierra * f, tin, None
    if tipo == 'bosque':
        cl = c.claro2(xs, ys); nz = c.nz(xs, ys)
        pr = (.62 - .5 * S(.2, .55, nz)) * (1 - cl);   # más pasto oscuro entre los árboles
        tierra = cl * .75 * (1 - S(.6, .9, np.hypot(xs - c.sitios['aserradero'][0], ys - c.sitios['aserradero'][1]) / .16))
        roca = S(.7, 1.1, pe) * .8
        return roca * f, pr * f, tierra * f, tin, None
    if tipo == 'desierto':
        mes, top = c.mes(xs, ys), c.top(xs, ys)
        roca = S(.6, 1.0, pe) * mes
        tierra = top * .85
        pr = np.ones(N)                                                                     # arena hasta el borde (también el redondeado)
        capa = .5 + .5 * np.sin(hs * 2 * math.pi / .03)
        tin = tin * (1 + mes * (.22 * capa - .06))[:, None] * np.array([1.04, .9, .78])[None] ** mes[:, None]
        return roca * f, pr, tierra * f, tin, None
    if tipo == 'oro':   # roca en lo empinado, piedra suelta en lo plano con manchas de musgo, grava en el lecho y las orillas
        dn = c.rio(xs, ys); nz = c.nz(xs, ys)
        pr = 1 - S(.95, 1.25, dn)   # grava solo en el lecho; las orillas son roca
        roca = np.maximum(np.maximum(S(.45, .9, pe), .3 * S(.3, .6, alt)), .85 * (1 - S(1.3, 2.6, dn))) * (1 - pr)
        tierra = (.75 - .6 * S(.1, .45, nz)) * (1 - pr)
        return roca * f, pr * f, tierra * f, tin, None
    return z, z, z, tin, None
