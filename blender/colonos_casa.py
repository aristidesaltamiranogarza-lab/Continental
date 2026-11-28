# blender/colonos_casa.py — Colonos 3D, piezas vuelta 3: casa de miniatura detallada (lo usa colonos_piezas.py).
# Zócalo de piedra, muros de cal con entramado de vigas oscuras, ventanas con marco, cruz, alféizar y postigos del jugador,
# puerta de tablas con marco y escalón, techo de tejas sueltas (3 tonos del color del jugador) con caballete, chimenea con remate.
# Ejes de la casa: cumbrera a lo largo de x, frente (puerta) hacia -y, piso en z 0. Todo en metros de la loseta (radio 1).
import bpy, math, random
from mathutils import Matrix, Vector as V
import colonos_piezas as PZ
from colonos_kit import lin, PCOL

def mate(nom, hexa, mul=1.0, rough=.82, bump=.25, esc=260.0):   # pintura/cal mate con grano fino
    if nom in PZ._M: return PZ._M[nom]
    m = bpy.data.materials.new(nom); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links.new
    b = next(n for n in N if n.type == 'BSDF_PRINCIPLED'); c = lin(hexa)
    b.inputs['Base Color'].default_value = tuple(min(1, x * mul) for x in c[:3]) + (1,); b.inputs['Roughness'].default_value = rough
    for k in ('Specular IOR Level', 'Specular'):
        if k in b.inputs: b.inputs[k].default_value = .15; break
    tc = N.new('ShaderNodeTexCoord'); no = N.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = esc
    L(tc.outputs['Object'], no.inputs['Vector']); bu = N.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = bump
    bu.inputs['Distance'].default_value = .0008; L(no.outputs['Fac'], bu.inputs['Height']); L(bu.outputs['Normal'], b.inputs['Normal'])
    PZ._M[nom] = m; return m

def mats(k):
    return {'cal': mate('pz_cal', '#e6dccb'), 'viga': PZ.madera('pz_viga', '#4f3a2c'), 'piedra': PZ.piedra('pz_piedra'),
            'osc': PZ.madera('pz_osc', PZ.OSCURO), 'puerta': PZ.madera('pz_puerta', '#7a5a3e'),
            'postigo': PZ.madera('pz_postigo%d' % k, PCOL[k], .78), 'techo': mate('pz_techo%d' % k, PCOL[k], .45),
            'teja': [mate('pz_teja%d_%d' % (k, i), PCOL[k], m, .8, .08, 900) for i, m in enumerate((.82, .91, 1.0))]}

# ---------- cajas orientadas ----------
def cajam(bm, M, t):   # caja de tamaño t con la matriz M (centro y giro)
    import bmesh; bmesh.ops.create_cube(bm, size=1, matrix=M @ Matrix.Diagonal((t[0], t[1], t[2], 1)))

def base3(a, u, n): return Matrix(((a[0], u[0], n[0]), (a[1], u[1], n[1]), (a[2], u[2], n[2]))).to_4x4()

class Cara:   # una cara de muro: f (-y), b (+y), l (-x), r (+x); u = a lo largo, t = hacia afuera
    def __init__(s, cual, w, d):
        s.c = cual; s.w, s.d = w, d
        s.a = {'f': V((1, 0, 0)), 'b': V((-1, 0, 0)), 'l': V((0, -1, 0)), 'r': V((0, 1, 0))}[cual]
        s.n = {'f': V((0, -1, 0)), 'b': V((0, 1, 0)), 'l': V((-1, 0, 0)), 'r': V((1, 0, 0))}[cual]
        s.o = s.n * (d / 2 if cual in 'fb' else w / 2); s.largo = w if cual in 'fb' else d
    def M(s, u, z, t=0, ang=0):   # matriz en (u, z) a t afuera; ang gira dentro del plano de la cara
        p = s.o + s.a * u + s.n * t + V((0, 0, z)); R = base3(s.a, s.n, V((0, 0, 1)))
        return Matrix.Translation(p) @ R @ Matrix.Rotation(ang, 4, 'Y')
    def caja(s, bm, u, z, t, su, sz, st, ang=0): cajam(bm, s.M(u, z, t, ang), (su, st, sz))

# ---------- tejas ----------
def cil_entre(bm, p0, p1, r, seg=10):   # cilindro de p0 a p1
    import bmesh; d = V(p1) - V(p0)
    if PZ.JUEGO: seg = max(6, seg // 2)
    M = Matrix.Translation((V(p0) + V(p1)) / 2) @ d.to_track_quat('Z', 'Y').to_matrix().to_4x4()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r, depth=d.length, matrix=M)

def tejas(bms, E, a, u, n, L, ancho, rng, paso=.0046, tw=.006):
    """Llena una cara de techo: E = centro del alero, a = a lo largo del alero, u = cuesta arriba, n = normal; ancho(s) en s."""
    tl = paso * 1.55; tt = .0011; inc = -.13; i = 0; s = tl / 2 - .001   # hiladas parejas: poco azar, sin huecos
    while s < L - paso * .3:
        W = ancho(s); m = int(W / tw) + 1; off = (tw / 2 if i % 2 else 0)
        if PZ.JUEGO:   # juego: cada hilada en 3 tramos (pocos triángulos; de lejos se ven igual)
            lift = tt / 2 + tl / 2 * math.sin(-inc) * .6; R = base3(a, u, n) @ Matrix.Rotation(inc, 4, 'X')
            nq = 1 if W < .03 else 3
            for q in range(nq):
                x0 = -W / 2 + q * W / nq; b = bms[rng.randrange(3)]
                if b is not None: cajam(b, Matrix.Translation(E + a * (x0 + W / nq / 2) + u * s + n * lift) @ R, (W / nq - .00035, tl, tt))
            s += paso; i += 1; continue
        for j in range(-1, m + 1):
            x0 = -W / 2 + j * tw - off; x1 = x0 + tw; x0, x1 = max(x0, -W / 2), min(x1, W / 2)
            if x1 - x0 < tw * .3: continue
            xc = (x0 + x1) / 2; lift = tt / 2 + tl / 2 * math.sin(-inc) * .6 + rng.uniform(0, .00012)
            p = E + a * xc + u * s + n * lift
            R = base3(a, u, n) @ Matrix.Rotation(inc + rng.uniform(-.012, .012), 4, 'X') @ Matrix.Rotation(rng.uniform(-.015, .015), 4, 'Z')
            b = bms[rng.randrange(3)]
            if b is not None: cajam(b, Matrix.Translation(p) @ R, (x1 - x0 - .00035, tl, tt))
        s += paso; i += 1

def techo_dos_aguas(n, w, d, h, th, mt, rng, alero=.0045, vuelo=.005):
    """Hastiales de cal, losa oscura y tejas en dos aguas; devuelve objetos."""
    D = d / 2; Y0 = D + alero; tg = th / D; ze = h - alero * tg; zr = h + th; L = math.hypot(Y0, zr - ze)
    ang = math.atan2(zr - ze, Y0); x0, x1 = -w / 2 - vuelo, w / 2 + vuelo; out = []
    def hast(bm):   # hastiales (triángulo de cal sobre el muro)
        a = [bm.verts.new((-w / 2, -D, h)), bm.verts.new((-w / 2, D, h)), bm.verts.new((-w / 2, 0, zr))]
        b = [bm.verts.new((w / 2, -D, h)), bm.verts.new((w / 2, D, h)), bm.verts.new((w / 2, 0, zr))]
        bm.faces.new(a[::-1]); bm.faces.new(b); bm.faces.new((a[0], a[1], b[1], b[0]))
        bm.faces.new((a[1], a[2], b[2], b[1])); bm.faces.new((a[2], a[0], b[0], b[2]))
    out.append(PZ._obj(n + '_hast', hast, mt['cal']))
    bms = [[], [], []]; caras = []
    for sg in (1, -1):
        u = V((0, -sg * math.cos(ang), math.sin(ang))); nn = V((0, sg * math.sin(ang), math.cos(ang))); E = V((0, sg * Y0, ze))
        caras.append((E, V((-sg, 0, 0)), u, nn))   # a × u = n (giro sin espejo)
    def losa(bm):
        for E, a, u, nn in caras:
            c = E + u * (L / 2 + .001) - nn * .0016; cajam(bm, Matrix.Translation(c) @ base3(a, u, nn), (x1 - x0, L + .004, .0032))
    out.append(PZ._bisel(PZ._obj(n + '_losa', losa, mt['techo']), .0008, 1))
    semilla = rng.random()
    def capa(i):   # misma semilla en las 3 capas: misma colocación, cada capa pone solo las tejas de su tono
        def f(bm):
            r = random.Random(semilla)
            for E, a, u, nn in caras: tejas([bm if q == i else None for q in range(3)], E, a, u, nn, L, lambda s: x1 - x0, r)
        return f
    for i in range(3): out.append(PZ._obj(n + '_teja%d' % i, capa(i), mt['teja'][i]))
    def cumbre(bm):   # caballete de tejas curvas que se enciman
        x = x0 + .0002
        if PZ.JUEGO: cil_entre(bm, (x, 0, zr + .0009), (x1 - .0002, 0, zr + .0009), .0026, 12); return
        while x < x1 - .002:
            x2 = min(x + .0074, x1 - .0002); cil_entre(bm, (x, 0, zr + .0009), (x2, 0, zr + .0009), .0026, 12); x += .0066
    out.append(PZ._obj(n + '_cumbre', cumbre, mt['teja'][1]))
    def canto(bm):   # tablas de canto en los hastiales: rematan las puntas de las tejas
        for E, a, u, nn in caras:
            for sx in (-1, 1):
                c = E + a * sx * ((x1 - x0) / 2 + .0011) + u * (L / 2) - nn * .0001
                cajam(bm, Matrix.Translation(c) @ base3(a, u, nn), (.0022, L + .002, .0062))
    out.append(PZ._bisel(PZ._obj(n + '_canto', canto, mt['viga']), .0005, 1))
    return out, zr

def techo_piramide(n, cx, cy, lado, z0, h, mt, rng):
    """Techo de cuatro aguas en punta (torre), con tejas que se angostan."""
    r = lado / 2; L = math.hypot(r, h); ang = math.atan2(h, r); caras = []
    for q in range(4):
        R = Matrix.Rotation(q * math.pi / 2, 3, 'Z')
        caras.append((V((cx, cy, z0)) + R @ V((0, -r, 0)), R @ V((1, 0, 0)), R @ V((0, math.cos(ang), math.sin(ang))), R @ V((0, -math.sin(ang), math.cos(ang)))))
    out = [PZ._bisel(PZ._obj(n + '_pir', lambda bm: PZ.piramide(bm, (cx, cy), lado - .002, z0 - .004, .004, h - .002), mt['techo']), .0008, 1)]
    def limas(bm):   # limatesas: tejas curvas en las cuatro aristas
        for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1)): cil_entre(bm, (cx + sx * r, cy + sy * r, z0 + .0012), (cx, cy, z0 + h + .0012), .0024, 10)
    out.append(PZ._obj(n + '_limas', limas, mt['teja'][1]))
    for i in range(3):
        def f(bm, i=i):
            r_ = random.Random(91)
            for E, a, u, nn in caras: tejas([bm if k == i else None for k in range(3)], E, a, u, nn, L, lambda s: 2 * r * (1 - s / L) + .002, r_, .0048, .0058)
        out.append(PZ._obj(n + '_tp%d' % i, f, mt['teja'][i]))
    return out

# ---------- casa ----------
def casa(n, w, d, h, k, pisos=1, puerta=True, chim=None, th=.03, seed=1):
    mt = mats(k); rng = random.Random(seed); zh = .011; fh = (h - zh) / pisos; D = d / 2
    F = {c: Cara(c, w, d) for c in 'fblr'}
    # aberturas: (cara, u, z centro, ancho, alto, tipo)
    ab = []
    for p in range(pisos):
        z = zh + p * fh
        if p == 0 and puerta: ab.append(('f', -w * .2, z + .0115, .011, .021, 'puerta'))
        elif p == 0 or pisos > 1: ab.append(('f', -w * .2, z + fh * .55, .0095, .0095, 'ven'))
        ab.append(('f', w * .22, z + fh * .55, .0095, .0095, 'ven'))
        ab.append(('r', 0, z + fh * .55, .009, .009, 'ven'))
        if pisos > 1 and p == 1: ab.append(('l', 0, z + fh * .55, .009, .009, 'ven'))
    cortes = []
    for c, u, z, aw, ah, tp in ab:
        f = F[c]; p = f.o + f.a * u + V((0, 0, z)); t = (aw, .008, ah) if c in 'fb' else (.008, aw, ah); cortes.append((tuple(p), t))
    ps = [PZ._bisel(PZ._obj(n + '_zoc', lambda bm: PZ.caja(bm, (0, 0, zh / 2), (w + .003, d + .003, zh)), mt['piedra']), .0012, 2)]
    ps.append(PZ._bisel(PZ._hueco(PZ._obj(n + '_cal', lambda bm: PZ.caja(bm, (0, 0, zh + (h - zh) / 2), (w, d, h - zh)), mt['cal']), cortes, mt['osc']), .0008, 1))
    def vigas(bm):
        e = .0032
        for c in 'fblr':   # soleras en cada piso y arriba, pies derechos en las esquinas
            f = F[c]; ln = f.largo
            for p in range(pisos + 1): f.caja(bm, 0, min(zh + p * fh, h - e / 2) + (e / 2 if p == 0 else 0), .0007, ln + .002, e, .0022)
            for s in (-1, 1): f.caja(bm, s * (ln / 2 - e / 2 + .0006), zh + (h - zh) / 2, .0007, e, h - zh, .0024)
        for c, u, z, aw, ah, tp in ab:   # pies junto a cada abertura
            f = F[c]
            for s in (-1, 1): f.caja(bm, u + s * (aw / 2 + .0026), zh + (int((z - zh) / fh)) * fh + fh / 2, .0006, .0024, fh, .002)
        for p in range(pisos):   # tornapuntas en los muros sin puerta
            z0 = zh + p * fh
            for c in 'lr':
                f = F[c]; ln = f.largo; usados = any(cc == c and z0 <= z < z0 + fh for cc, u, z, *_r in ab)
                for s in (-1, 1):
                    if usados: uc = s * (ln / 4 + .0035); pw = ln / 2 - .009
                    else: uc = s * ln / 4; pw = ln / 2 - .004
                    ang = math.atan2(fh - .004, pw) * s; f.caja(bm, uc, z0 + fh / 2, .0005, math.hypot(pw, fh - .004), .0024, .002, ang)
            f = F['b']; ln = f.largo
            for s in (-1, 1):
                f.caja(bm, s * ln / 4, z0 + fh / 2, .0005, math.hypot(ln / 2 - .004, fh - .004), .0024, .002, math.atan2(fh - .004, ln / 2 - .004) * s)
        for c in 'lr':   # pendolón del hastial
            f = F[c]; f.caja(bm, 0, h + th * .42, .0005, .0024, th * .84, .002)
    ps.append(PZ._bisel(PZ._obj(n + '_vigas', vigas, mt['viga']), .0005, 1))
    def marcos(bm):
        for c, u, z, aw, ah, tp in ab:
            f = F[c]; m = .0016
            f.caja(bm, u, z + ah / 2 + m / 2, .0009, aw + 2 * m, m, .0024)   # dintel
            for s in (-1, 1): f.caja(bm, u + s * (aw / 2 + m / 2), z, .0009, m, ah, .0022)
            if tp == 'ven':
                f.caja(bm, u, z - ah / 2 - m / 2, .0012, aw + 2 * m + .0015, m, .003)   # alféizar
                f.caja(bm, u, z, -.0012, .0008, ah, .0008); f.caja(bm, u, z, -.0012, aw, .0008, .0008)   # cruz
    ps.append(PZ._bisel(PZ._obj(n + '_marcos', marcos, mt['viga']), .0004, 1))
    def postigos(bm):
        for c, u, z, aw, ah, tp in ab:
            if tp != 'ven': continue
            f = F[c]
            for s in (-1, 1): f.caja(bm, u + s * (aw / 2 + .0016 + aw * .27), z, .0007, aw * .5, ah + .001, .0011)
    ps.append(PZ._bisel(PZ._obj(n + '_post', postigos, mt['postigo']), .0003, 1))
    def puertas(bm):
        for c, u, z, aw, ah, tp in ab:
            if tp != 'puerta': continue
            f = F[c]; tb = aw / 3
            for i in range(3): f.caja(bm, u - aw / 2 + tb * (i + .5), z, -.0018, tb - .0005, ah - .0004, .0012)
    ps.append(PZ._obj(n + '_puerta', puertas, mt['puerta']))
    def escalon(bm):
        for c, u, z, aw, ah, tp in ab:
            if tp == 'puerta': F[c].caja(bm, u, .0025, .004, aw + .006, .005, .007)
    if puerta: ps.append(PZ._bisel(PZ._obj(n + '_esc', escalon, mt['piedra']), .001, 1))
    tt, zr = techo_dos_aguas(n, w, d, h, th, mt, rng); ps += tt
    if chim:
        cx, cy = chim; zt = zr + .01
        ps.append(PZ._bisel(PZ._obj(n + '_chim', lambda bm: PZ.caja(bm, (cx, cy, (h + zt) / 2), (.011, .011, zt - h)), mt['piedra']), .001, 1))
        ps.append(PZ._bisel(PZ._obj(n + '_chimr', lambda bm: PZ.caja(bm, (cx, cy, zt + .0012), (.014, .014, .0024)), mt['piedra']), .0006, 1))
    return PZ._juntar(n, ps)

# ---------- objetos de patio ----------
def barril(bm, x, y, z0, r=.0055, h=.012):
    PZ.cilindro(bm, (x, y, z0 + h / 2), r, h, 14)
def aros(bm, x, y, z0, r=.0055, h=.012):
    for zz in (.25, .75): PZ.cilindro(bm, (x, y, z0 + h * zz), r + .0004, .0012, 14)
def lena(bm, x, y, z0, rz, rng):   # pila de leños acostados
    R = Matrix.Rotation(rz, 4, 'Z')
    for fila, cnt in ((0, 4), (1, 3), (2, 2)):
        for i in range(cnt):
            px = (i - (cnt - 1) / 2) * .0052; pz = z0 + .0025 + fila * .0044
            M = Matrix.Translation(V((x, y, 0)) + R.to_3x3() @ V((px, 0, 0)) + V((0, 0, pz))) @ R @ Matrix.Rotation(math.pi / 2, 4, 'X')
            import bmesh; bmesh.ops.create_cone(bm, cap_ends=True, segments=8, radius1=.0025, radius2=.0025, depth=.018 + rng.uniform(-.002, .002), matrix=M)
