# blender/colonos_pano.py — la cubierta de la mesa de Colonos (lo que antes era el paño liso): tablones de nogal con veta, filete de marquetería
# (ébano, maple, ébano) a lo largo del canto, rosa de los vientos taraceada en cada cabecera y estrellas en las esquinas. Solo numpy (corre en Blender).
# diseno(F, n) → arreglo (n, n, 3) sRGB 0..1, fila 0 abajo, en el UV del paño de colonos_tablero.py (uv = xy/W + .5, W = 2·max(hx,hz) + 2·ORL).
# colonos_tablero.py lo multiplica por el AO horneado. Vista suelta: blender -b --factory-startup --python blender/colonos_pano.py -- [forma=base] [res=1024]
import os, sys, json, math
import numpy as np

ORL, W_PERFIL, D_AGUA, PW = .55 / .62, .45, .85, 1.22          # como colonos_tablero.py; PW: ancho de un tablón
NOG = [np.array(x, np.float32) / 255 for x in ((50, 30, 17), (86, 54, 31), (124, 85, 51))]   # nogal oscuro, medio, veta clara
hexf = lambda h: np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)], np.float32)
MAPLE, ROBLE, EBANO = hexf('#dcc193'), hexf('#a26d3a'), hexf('#22140b')

def ruido(x, y, sem):   # ruido de valor suave (tabla 256x256 que se repite)
    T = np.random.RandomState(sem).rand(257, 257).astype(np.float32); T[256, :] = T[0, :]; T[:, 256] = T[:, 0]
    xi, yi = np.floor(x).astype(np.int64), np.floor(y).astype(np.int64); fx, fy = x - xi, y - yi; xi %= 256; yi %= 256
    sx, sy = fx * fx * (3 - 2 * fx), fy * fy * (3 - 2 * fy)
    a = T[yi, xi] * (1 - sx) + T[yi, xi + 1] * sx; b = T[yi + 1, xi] * (1 - sx) + T[yi + 1, xi + 1] * sx; return a * (1 - sy) + b * sy
def fbm(x, y, sem, oct=4):
    s, a, f, n = 0, .5, 1, 0
    for i in range(oct): s += a * ruido(x * f, y * f, sem + i); n += a; a *= .5; f *= 2.03
    return s / n

def nogal(X, Y, sem=11):
    i = np.floor(X / PW + .5); rnd = (np.sin(i * 12.9898 + sem) * 43758.5453) % 1          # un azar por tablón
    xl = X - i * PW
    largo = fbm(X * 2.6 + rnd * 40, Y * .16 + rnd * 9, sem)                                       # vetas largas a lo largo del tablón
    anillo = .5 + .5 * np.sin(2 * math.pi * (xl * 5.5 + 2.6 * fbm(X * .9 + rnd * 7, Y * .22, sem + 9)))
    fino = fbm(X * 22, Y * 1.6, sem + 21, 2)
    v = np.clip(.62 * largo + .22 * anillo + .16 * fino, 0, 1) ** 1.25
    c = NOG[0] + (NOG[1] - NOG[0]) * np.clip(v * 1.7, 0, 1)[..., None]
    c = c + (NOG[2] - c) * (np.clip((v - .62) * 2.6, 0, 1) * .55)[..., None]
    c *= (.9 + .2 * rnd)[..., None]
    jy = ((np.sin(i * 78.233 + 3) * 12345.678) % 1) * 9 - 4.5                                   # una junta a tope por tablón
    junta = np.minimum(np.abs(np.abs(xl) - PW / 2) / .022, np.abs(Y - jy) / .014)
    return c * (.35 + .65 * np.clip(junta, 0, 1) ** .6)[..., None]

def rrect_sdf(X, Y, bx, by, r):
    qx, qy = np.abs(X) - (bx - r), np.abs(Y) - (by - r)
    return np.hypot(np.maximum(qx, 0), np.maximum(qy, 0)) + np.minimum(np.maximum(qx, qy), 0) - r

class Lienzo:
    """pinta formas con borde suave (distancia con signo / tamaño de pixel) sobre col; recuerda la cobertura para la sombra de la taracea"""
    def __init__(s, col, X, Y, px): s.col, s.X, s.Y, s.px = col, X, Y, px; s.cub = np.zeros(X.shape, np.float32)
    def pinta(s, d, c, sl=None):
        m = np.clip(.5 - d / s.px, 0, 1);
        if sl is None: sl = (slice(None), slice(None))
        s.col[sl] = s.col[sl] * (1 - m[..., None]) + c * m[..., None]; s.cub[sl] = np.maximum(s.cub[sl], m)
    def zona(s, cx, cy, R):   # recorte de las filas/columnas que tocan el círculo (para no calcular toda la imagen)
        xs, ys = s.X[0], s.Y[:, 0]; ix = np.where(np.abs(xs - cx) <= R + 3 * s.px)[0]; iy = np.where(np.abs(ys - cy) <= R + 3 * s.px)[0]
        sl = (slice(iy[0], iy[-1] + 1), slice(ix[0], ix[-1] + 1)); return sl, s.X[sl] - cx, s.Y[sl] - cy
    def tri(s, sl, x, y, P, c):   # triángulo convexo: máximo de las distancias a sus lados
        A = (P[1][0] - P[0][0]) * (P[2][1] - P[0][1]) - (P[1][1] - P[0][1]) * (P[2][0] - P[0][0]); sg = 1 if A > 0 else -1; d = None
        for (ax, ay), (bx, by) in ((P[0], P[1]), (P[1], P[2]), (P[2], P[0])):
            nx, ny = (by - ay) * sg, -(bx - ax) * sg; l = math.hypot(nx, ny) or 1; e = ((x - ax) * nx + (y - ay) * ny) / l
            d = e if d is None else np.maximum(d, e)
        s.pinta(d, c, sl)
    def estrella(s, cx, cy, R, cA, cB, n=8):   # puntas largas y cortas, cada una partida en mitad clara y mitad oscura
        sl, x, y = s.zona(cx, cy, R)
        for k in range(n):
            a = math.radians(90 - 360 * k / n); L = R if k % 2 == 0 else R * .6; w = R * (.17 if k % 2 == 0 else .12)
            tip = (L * math.cos(a), L * math.sin(a)); l = (w * math.cos(a + math.pi / 2), w * math.sin(a + math.pi / 2)); r = (w * math.cos(a - math.pi / 2), w * math.sin(a - math.pi / 2))
            s.tri(sl, x, y, ((0, 0), l, tip), cA); s.tri(sl, x, y, ((0, 0), tip, r), cB)
        return sl, x, y
    def rosa(s, cx, cy, R):   # aros de ébano y maple, 32 marcas, puntas finas entre los rumbos, estrella de 8 en dos tonos, botón al centro
        sl, x, y = s.zona(cx, cy, R); rr = np.hypot(x, y)
        s.pinta(rr - R, EBANO, sl); s.pinta(rr - R * .93, MAPLE, sl); s.pinta(rr - R * .86, EBANO, sl); s.pinta(rr - R * .84, s.col[sl] * .5, sl)
        th = np.arctan2(y, x)
        for k in range(32):
            a = 2 * math.pi * k / 32; r0 = R * (.72 if k % 2 == 0 else .77); ca, sa = math.cos(a), math.sin(a)
            t = x * ca + y * sa; q = np.abs(-x * sa + y * ca); d = np.maximum(q - R * .011, np.maximum(r0 - t, t - R * .84)); s.pinta(d, MAPLE, sl)
        for k in range(8):
            a = math.radians(45 * k + 22.5); w = R * .07; L = R * .5
            s.tri(sl, x, y, ((w * math.cos(a + 1.6), w * math.sin(a + 1.6)), (L * math.cos(a), L * math.sin(a)), (w * math.cos(a - 1.6), w * math.sin(a - 1.6))), EBANO)
        s.estrella(cx, cy, R * .8, MAPLE, ROBLE); s.pinta(rr - R * .1, EBANO, sl); s.pinta(rr - R * .06, MAPLE, sl)

def diseno(F, n):
    hx, hy = F['hx'], F['hz']; W = 2 * max(hx, hy) + 2 * ORL; px = W / n
    u = (np.arange(n, dtype=np.float32) + .5) / n; X, Y = np.meshgrid((u - .5) * W, (u - .5) * W)   # fila 0 = abajo, como los pixeles de Blender
    col = nogal(X, Y)
    bx, by = hx + ORL - W_PERFIL + .03, hy + ORL - W_PERFIL + .03; e = -rrect_sdf(X, Y, bx, by, .52)      # e: distancia hacia dentro desde la orilla del paño
    L = Lienzo(col, X, Y, px); veta = (.93 + .1 * fbm(X * 30, Y * 2, 5, 2))[..., None]
    for a, b, c in ((.36, .38, EBANO), (.38, .44, MAPLE), (.44, .46, EBANO), (.53, .545, MAPLE)):   # filete a lo largo del canto
        m = np.clip(np.minimum(e - a, b - e) / px + .5, 0, 1)[..., None]; L.col = L.col * (1 - m) + (c * veta if c is MAPLE else c) * m; L.cub = np.maximum(L.cub, m[..., 0])
    ymar = max(abs(p[1] - F['c'][1]) for p in F['costa']) + D_AGUA + .45; yb = by - .58; R = min(1.25, (yb - ymar) / 2 - .1)
    if R > .4:
        for sy in (1, -1): L.rosa(0, sy * (ymar + yb) / 2, R)
    for sx in (1, -1):
        for sy in (1, -1):
            sl, x, y = L.estrella(sx * (bx - .95), sy * (by - .95), .42, MAPLE, ROBLE); L.pinta(np.hypot(x, y) - .05, EBANO, sl)
    # orilla oscura alrededor de cada pieza de taracea: la cobertura desenfocada un poco hacia fuera
    k = max(1, int(.02 / px)); c = L.cub.copy()
    for _ in range(2): c = (np.roll(c, k, 0) + np.roll(c, -k, 0) + np.roll(c, k, 1) + np.roll(c, -k, 1) + c) / 5
    sombra = np.clip(c - L.cub, 0, 1) * .9
    return np.clip(L.col * (1 - .5 * sombra[..., None]), 0, 1), R

if __name__ == '__main__':
    import bpy
    DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); FORMA = json.load(open(os.path.join(DIR, 'blender', 'colonos_tablero', 'forma.json')))
    a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []; opt = dict(x.split('=', 1) for x in a if '=' in x)
    k, n = opt.get('forma', 'base'), int(opt.get('res', 1024)); d, R = diseno(FORMA[k], n)
    im = bpy.data.images.new('pano', n, n, alpha=False); p = np.ones((n, n, 4), np.float32); p[..., :3] = d; im.pixels[:] = p.ravel()
    im.filepath_raw = os.path.join(DIR, 'blender', 'colonos_vista', 'pano_%s.png' % k); im.file_format = 'PNG'; im.save(); print('paño', k, im.filepath_raw, 'R=%.2f' % R)
