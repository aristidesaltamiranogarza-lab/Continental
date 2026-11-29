# blender/colonos_cartas_dev.py — cartas de desarrollo de Colonos con el mismo marco que las de recurso (crema, filete tostado, sello redondo arriba a la izquierda).
# Arte: blender/colonos_vista/dev_<k|v|c|a|m>.png (1024x1536). Sale: modelos/colonos/cartas/dev_<c>.webp (640x960), dev_dorso.webp y chica/<nombre>.webp (192x288)
# para la mano y las cartas que vuelan (también hace chica/ de las cinco de recurso). Correr: python -I blender/colonos_cartas_dev.py
import os, math
from PIL import Image, ImageDraw, ImageFilter

DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(DIR, 'blender', 'colonos_vista'); OUT = os.path.join(DIR, 'modelos', 'colonos', 'cartas'); CH = os.path.join(OUT, 'chica')
W, H, SS = 640, 960, 4                                   # tamaño y supermuestreo de lo que se dibuja encima
CREMA, FILETE, LINEA, SELLO = (251, 242, 227), (203, 182, 146), (171, 160, 130), (247, 233, 208)
DEVC = {'k': '#8C3B2E', 'v': '#B07F1E', 'c': '#2E6E73', 'a': '#3D7A47', 'm': '#5E4A8C'}
hexc = lambda h: tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))

def mascara_rr(w, h, r):
    m = Image.new('L', (w * SS, h * SS), 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, w * SS - 1, h * SS - 1), r * SS, fill=255)
    return m.resize((w, h), Image.LANCZOS)

def marco(arte):
    """arte (W x H) dentro del marco de las cartas de recurso: filete 0-3, crema 3-17, línea 17-19, arte desde 19 con esquina 27; afuera negro como ellas."""
    c = Image.new('RGB', (W, H), (0, 0, 0)); c.paste(Image.new('RGB', (W, H), FILETE), (0, 0), mascara_rr(W, H, 35))
    c.paste(Image.new('RGB', (W - 6, H - 6), CREMA), (3, 3), mascara_rr(W - 6, H - 6, 32))
    c.paste(Image.new('RGB', (W - 34, H - 34), LINEA), (17, 17), mascara_rr(W - 34, H - 34, 29))
    a = arte.resize((W - 38, H - 38), Image.LANCZOS); c.paste(a, (19, 19), mascara_rr(W - 38, H - 38, 27)); return c

# ---------- sellos: un dibujo sencillo por carta en el color de la carta ----------
def sello(c, k):
    R, cx, cy = 29, 62, 65; S = 256; g = Image.new('RGBA', (S, S), (0, 0, 0, 0)); d = ImageDraw.Draw(g); col = hexc(DEVC[k]) + (255,); cr = CREMA + (255,)
    if k == 'k':     # escudo con cruz
        P = [(128, 46), (196, 70), (190, 140), (128, 212), (66, 140), (60, 70)]; d.polygon(P, fill=col)
        d.rectangle((120, 82, 136, 176), fill=cr); d.rectangle((92, 110, 164, 126), fill=cr)
    elif k == 'v':   # estrella
        P = [(128 + (78 if i % 2 == 0 else 32) * math.sin(i * math.pi / 5), 136 - (78 if i % 2 == 0 else 32) * math.cos(i * math.pi / 5)) for i in range(10)]; d.polygon(P, fill=col)
    elif k == 'c':   # camino que se aleja con raya al centro
        d.polygon([(104, 52), (152, 52), (206, 206), (50, 206)], fill=col)
        for y0, y1 in ((66, 92), (112, 144), (164, 200)): w0, w1 = 4 + (y0 - 52) * .05, 4 + (y1 - 52) * .05; d.polygon([(128 - w0, y0), (128 + w0, y0), (128 + w1, y1), (128 - w1, y1)], fill=cr)
    elif k == 'a':   # canasta con tres frutos
        for x, y, r in ((92, 104, 26), (128, 88, 28), (164, 104, 26)): d.ellipse((x - r, y - r, x + r, y + r), fill=col, outline=cr, width=8)
        d.pieslice((52, 60, 204, 208), 0, 180, fill=col); d.rectangle((52, 128, 204, 140), fill=col)
        for x in (96, 128, 160): d.line((x, 146, x - (x - 128) * .25, 196), fill=cr, width=7)
    elif k == 'm':   # balanza
        d.rectangle((122, 56, 134, 196), fill=col); d.rounded_rectangle((84, 192, 172, 208), 6, fill=col); d.rounded_rectangle((48, 70, 208, 82), 6, fill=col)
        d.ellipse((116, 44, 140, 68), fill=col)
        for x in (64, 192): d.line((x, 80, x - 22, 140), fill=col, width=6); d.line((x, 80, x + 22, 140), fill=col, width=6); d.pieslice((x - 34, 112, x + 34, 168), 0, 180, fill=col)
    g = g.resize((2 * R - 14, 2 * R - 14), Image.LANCZOS)
    D = Image.new('RGBA', (W * SS, H * SS), (0, 0, 0, 0)); dd = ImageDraw.Draw(D)
    dd.ellipse(((cx - R) * SS, (cy - R) * SS, (cx + R) * SS, (cy + R) * SS), fill=(176, 162, 135, 255))
    dd.ellipse(((cx - R + 2) * SS, (cy - R + 2) * SS, (cx + R - 2) * SS, (cy + R - 2) * SS), fill=SELLO + (255,))
    D = D.resize((W, H), Image.LANCZOS); D.alpha_composite(g, (cx - R + 7, cy - R + 7))
    sh = Image.new('RGBA', (W, H), (0, 0, 0, 0)); ImageDraw.Draw(sh).ellipse((cx - R, cy - R + 3, cx + R, cy + R + 3), fill=(0, 0, 0, 70)); sh = sh.filter(ImageFilter.GaussianBlur(4))
    c = c.convert('RGBA'); c.alpha_composite(sh); c.alpha_composite(D); return c.convert('RGB')

def dorso():
    """el dorso del mazo (como CO3K.dorso): verde azulado con luz al centro, hexágono crema y seis puntas que salen de él"""
    w, h = W - 38, H - 38; a = Image.new('RGB', (w, h)); px = a.load(); base, luz = hexc('#24585C'), hexc('#3A8287')
    for y in range(h):
        for x in range(w):
            t = min(1, math.hypot((x - w / 2) / w, (y - h / 2) / h) * 1.9); px[x, y] = tuple(round(luz[i] + (base[i] - luz[i]) * t) for i in range(3))
    o = Image.new('RGBA', (w * SS, h * SS), (0, 0, 0, 0)); d = ImageDraw.Draw(o); cx, cy = w * SS / 2, h * SS / 2; cr = (241, 228, 204)
    def hexa(r, wd, al):
        P = [(cx + r * math.cos(math.radians(60 * i - 30)), cy + r * math.sin(math.radians(60 * i - 30))) for i in range(6)]; d.line(P + [P[0]], fill=cr + (al,), width=wd, joint='curve')
    hexa(150 * SS, 14 * SS, 235); hexa(118 * SS, 4 * SS, 150)
    for i in range(6):
        t = math.radians(60 * i - 30); d.line((cx + 165 * SS * math.cos(t), cy + 165 * SS * math.sin(t), cx + 250 * SS * math.cos(t), cy + 250 * SS * math.sin(t)), fill=cr + (90,), width=5 * SS)
    d.rounded_rectangle((24 * SS, 24 * SS, (w - 24) * SS, (h - 24) * SS), 18 * SS, outline=cr + (110,), width=4 * SS)
    o = o.resize((w, h), Image.LANCZOS); a = a.convert('RGBA'); a.alpha_composite(o); return marco(a.convert('RGB'))

def guarda(im, nom):
    im.save(os.path.join(OUT, nom + '.webp'), 'WEBP', quality=82, method=6)
    im.resize((192, 288), Image.LANCZOS).save(os.path.join(CH, nom + '.webp'), 'WEBP', quality=80, method=6)

os.makedirs(CH, exist_ok=True)
for k in 'kvcam':
    src = Image.open(os.path.join(SRC, 'dev_%s.png' % k)).convert('RGB'); guarda(sello(marco(src), k), 'dev_' + k)
guarda(dorso(), 'dev_dorso')
for r in ('madera', 'ladrillo', 'lana', 'trigo', 'mineral'):
    Image.open(os.path.join(OUT, r + '.webp')).convert('RGB').resize((192, 288), Image.LANCZOS).save(os.path.join(CH, r + '.webp'), 'WEBP', quality=80, method=6)
print('listo', sorted(os.listdir(CH)))
