# blender/colonos_mat.py — Colonos 3D, G2: materiales por regla (COLONOS_3D.md).
# Máscaras por vértice (numpy) en el atributo 'Msk' (R roca, G nieve, B tierra; pasto es la base) y un material que mezcla
# 4 texturas CC0 de Poly Haven por esas máscaras, con mezcla por alto (la textura con más relieve "gana" en la frontera).
# Las texturas se bajan solas a blender/tex_colonos/ si faltan (fuera de git).
import os, json, urllib.request
import numpy as np
import colonos_relieve as REL

DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TEX = os.path.join(DIR, 'blender', 'tex_colonos')
# capa: (id de Poly Haven, escala por loseta, proyección, tono (hue, sat, val), contraste de la mezcla por alto)
CAPAS = {
    'pasto':  ('aerial_grass_rock', 4.5, 'FLAT', (.615, 1.35, 1.0), 0),
    'tierra': ('aerial_ground_rock', 3.2, 'FLAT', (.515, .75, 1.1), 1.2),
    'roca':   ('aerial_rocks_02', 2.6, 'BOX', (.5, .75, 1.15), 1.1),
    'nieve':  ('snow_field_aerial', 2.0, 'FLAT', (.5, .4, 1.25), .7),
}
MAPAS = (('Diffuse', 'diff'), ('nor_gl', 'nor'), ('Rough', 'rough'), ('Displacement', 'disp'))

def texturas(res='1k'):   # {capa: {mapa: ruta}}; baja lo que falte
    os.makedirs(TEX, exist_ok=True); out = {}
    for capa, (pid, *_r) in CAPAS.items():
        out[capa] = {}; info = None
        for k, nm in MAPAS:
            ruta = os.path.join(TEX, '%s_%s_%s.jpg' % (pid, nm, res))
            if not os.path.exists(ruta):
                if info is None:
                    rq = urllib.request.Request('https://api.polyhaven.com/files/' + pid, headers={'User-Agent': 'colonos-gen'})
                    info = json.load(urllib.request.urlopen(rq, timeout=30))
                url = info[k][res]['jpg']['url']; print('bajando', url)
                rq = urllib.request.Request(url, headers={'User-Agent': 'colonos-gen'})
                with urllib.request.urlopen(rq, timeout=60) as r, open(ruta, 'wb') as f: f.write(r.read())
            out[capa][nm] = ruta
    return out

# ---------- máscaras ----------
def _lap(H):   # curvatura: >0 en valles/hondonadas, <0 en crestas (alto por celda²)
    return (np.roll(H, 1, 0) + np.roll(H, -1, 0) + np.roll(H, 1, 1) + np.roll(H, -1, 1)) - 4 * H

def mascaras(tipo, var, xs, ys, hs):   # (N, 4): roca, nieve, tierra, 1
    c = REL.campo(tipo, var); G = c.G; K = (G - 1) / (2 * REL.EXT)
    L = _lap(c.H) * K                                  # en unidades de la loseta
    for _ in range(6): L = REL.blur(L, .5)
    va = REL.Campo(L, G)(xs, ys)                       # valle (+) / cresta (-)
    pe = c.pendiente(xs, ys); S = REL.suave
    hmax = max(float(c.H.max()), .05); alt = np.clip(hs / hmax, 0, 1.2)
    valle = S(.0, .6, va); cresta = S(.0, .6, -va)
    if tipo == 'monte':
        roca = np.maximum(S(.8, 1.4, pe), S(.28, .45, alt) * (1 - .6 * valle)) + .35 * cresta * S(.15, .3, alt)
        tierra = S(.12, .32, alt) * .7 * (1 - .9 * valle * (1 - S(.12, .3, alt))) + .5 * S(.5, .9, pe)
        tierra = np.maximum(tierra, .44)   # suelo de monte: pasto ralo con tierra y piedra a manchas (por el alto de la textura)
        nieve = S(.4, .52, alt + .1 * valle - .05 * cresta) * (1 - S(1.8, 2.6, pe))
    else:   # pasto y, por ahora, los demás: verde con tierra en lo empinado y alguna roca
        roca = S(.55, .95, pe) * .9
        tierra = S(.4, .7, pe) * .6 + .15 * cresta * S(.4, .8, alt)
        nieve = np.zeros_like(hs)
    m = REL.suave(1 - REL.BANDA - .06, 1 - REL.BANDA, REL.dhex(xs, ys))   # la banda de orilla queda pasto
    f = 1 - m
    borde = 1 - REL.suave(.965, 1, REL.dhex(xs, ys))   # alfa: 0 en el filo de la loseta (línea suave entre vecinas)
    return np.stack([np.clip(roca, 0, 1) * f, np.clip(nieve, 0, 1) * f, np.clip(tierra, 0, 1) * f, borde], 1)

# ---------- material ----------
def _sock(socks, ident): return next(s for s in socks if s.identifier == ident)

def material(nom='gen_terreno'):
    import bpy
    rutas = texturas()
    m = bpy.data.materials.new(nom)
    try: m.use_nodes = True
    except Exception: pass
    nt = m.node_tree; N, Lk = nt.nodes, nt.links.new
    b = next(x for x in N if x.type == 'BSDF_PRINCIPLED')
    for k in ('Specular IOR Level', 'Specular'):
        if k in b.inputs: b.inputs[k].default_value = .15; break
    tc = N.new('ShaderNodeTexCoord')   # 'Object' = mundo: las losetas tienen el origen en 0, así las texturas siguen entre vecinas
    msk = N.new('ShaderNodeVertexColor'); msk.layer_name = 'Msk'
    sep = N.new('ShaderNodeSeparateColor'); Lk(msk.outputs[0], sep.inputs[0])
    canal = {'roca': sep.outputs[0], 'nieve': sep.outputs[1], 'tierra': sep.outputs[2]}

    def mezcla(tipo, f, a, bb):
        x = N.new('ShaderNodeMix'); x.data_type = tipo; suf = {'RGBA': 'Color', 'FLOAT': 'Float'}[tipo]
        Lk(f, _sock(x.inputs, 'Factor_Float')); Lk(a, _sock(x.inputs, 'A_' + suf)); Lk(bb, _sock(x.inputs, 'B_' + suf))
        return _sock(x.outputs, 'Result_' + suf)

    # coordenadas del pasto deformadas por ruido: la repetición deja de formar rejilla
    nw = N.new('ShaderNodeTexNoise'); nw.inputs['Scale'].default_value = 2.2; nw.inputs['Detail'].default_value = 2; Lk(tc.outputs['Object'], nw.inputs['Vector'])
    vs_ = N.new('ShaderNodeVectorMath'); vs_.operation = 'SUBTRACT'; Lk(nw.outputs['Color'], vs_.inputs[0]); vs_.inputs[1].default_value = (.5, .5, .5)
    vk = N.new('ShaderNodeVectorMath'); vk.operation = 'SCALE'; Lk(vs_.outputs[0], vk.inputs[0]); _sock(vk.inputs, 'Scale').default_value = .16
    va_ = N.new('ShaderNodeVectorMath'); va_.operation = 'ADD'; Lk(tc.outputs['Object'], va_.inputs[0]); Lk(vk.outputs[0], va_.inputs[1])
    warp = va_.outputs[0]

    def capa(nm):
        pid, esc, proy, (hu, sa, va), _c = CAPAS[nm]
        co = warp if nm == 'pasto' else tc.outputs['Object']
        mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (esc, esc, esc); Lk(co, mp.inputs['Vector'])
        o = {}
        for k in ('diff', 'nor', 'rough', 'disp'):
            t = N.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(rutas[nm][k], check_existing=True)
            if k != 'diff': t.image.colorspace_settings.name = 'Non-Color'
            t.projection = proy
            if proy == 'BOX': t.projection_blend = .3
            Lk(mp.outputs[0], t.inputs[0]); o[k] = t.outputs[0]
        if nm == 'pasto':   # contra la repetición: segunda muestra girada y a otra escala, mezclada por ruido
            m2 = N.new('ShaderNodeMapping'); m2.inputs['Scale'].default_value = (esc * .63,) * 3; m2.inputs['Rotation'].default_value = (0, 0, .7)
            Lk(co, m2.inputs['Vector'])
            t2 = N.new('ShaderNodeTexImage'); t2.image = bpy.data.images.load(rutas[nm]['diff'], check_existing=True); Lk(m2.outputs[0], t2.inputs[0])
            nz = N.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 3.5; Lk(tc.outputs['Object'], nz.inputs['Vector'])
            fr = N.new('ShaderNodeMapRange'); fr.inputs['From Min'].default_value = .4; fr.inputs['From Max'].default_value = .6; Lk(nz.outputs['Fac'], fr.inputs['Value'])
            o['diff'] = mezcla('RGBA', fr.outputs['Result'], o['diff'], t2.outputs[0])
        hs = N.new('ShaderNodeHueSaturation'); hs.inputs['Hue'].default_value = hu; hs.inputs['Saturation'].default_value = sa
        hs.inputs['Value'].default_value = va; Lk(o['diff'], hs.inputs['Color']); o['diff'] = hs.outputs[0]
        return o

    cur = capa('pasto')
    for nm in ('tierra', 'roca', 'nieve'):
        o = capa(nm); con = CAPAS[nm][4]
        # factor = máscara + (alto de la textura - .5)·contraste, cortado suave alrededor de .5
        ad = N.new('ShaderNodeMath'); ad.operation = 'MULTIPLY_ADD'; Lk(o['disp'], ad.inputs[0]); ad.inputs[1].default_value = con
        ad.inputs[2].default_value = -.5 * con
        su = N.new('ShaderNodeMath'); su.operation = 'ADD'; Lk(canal[nm], su.inputs[0]); Lk(ad.outputs[0], su.inputs[1])
        mr = N.new('ShaderNodeMapRange'); mr.interpolation_type = 'SMOOTHSTEP'; mr.inputs['From Min'].default_value = .42
        mr.inputs['From Max'].default_value = .58; Lk(su.outputs[0], mr.inputs['Value']); f = mr.outputs['Result']
        cur = {'diff': mezcla('RGBA', f, cur['diff'], o['diff']), 'nor': mezcla('RGBA', f, cur['nor'], o['nor']),
               'rough': mezcla('FLOAT', f, cur['rough'], o['rough'])}
    # variación grande (manchas suaves) para que no se note la repetición
    nz = N.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 1.6; nz.inputs['Detail'].default_value = 3
    Lk(tc.outputs['Object'], nz.inputs['Vector'])
    vr = N.new('ShaderNodeMapRange'); vr.interpolation_type = 'SMOOTHSTEP'; vr.inputs['From Min'].default_value = .36; vr.inputs['From Max'].default_value = .64
    Lk(nz.outputs['Fac'], vr.inputs['Value'])
    ti = N.new('ShaderNodeMix'); ti.data_type = 'RGBA'; Lk(vr.outputs['Result'], _sock(ti.inputs, 'Factor_Float'))
    _sock(ti.inputs, 'A_Color').default_value = (.8, .92, .8, 1); _sock(ti.inputs, 'B_Color').default_value = (1.06, 1.05, .9, 1)
    mu = N.new('ShaderNodeMix'); mu.data_type = 'RGBA'; mu.blend_type = 'MULTIPLY'; _sock(mu.inputs, 'Factor_Float').default_value = 1
    Lk(cur['diff'], _sock(mu.inputs, 'A_Color')); Lk(_sock(ti.outputs, 'Result_Color'), _sock(mu.inputs, 'B_Color'))
    bl = N.new('ShaderNodeMapRange'); Lk(msk.outputs['Alpha'], bl.inputs['Value']); bl.inputs['To Min'].default_value = .68
    mb = N.new('ShaderNodeMix'); mb.data_type = 'RGBA'; mb.blend_type = 'MULTIPLY'; _sock(mb.inputs, 'Factor_Float').default_value = 1
    Lk(_sock(mu.outputs, 'Result_Color'), _sock(mb.inputs, 'A_Color')); Lk(bl.outputs['Result'], _sock(mb.inputs, 'B_Color'))
    Lk(_sock(mb.outputs, 'Result_Color'), b.inputs['Base Color'])
    nm_ = N.new('ShaderNodeNormalMap'); nm_.inputs['Strength'].default_value = .8; Lk(cur['nor'], nm_.inputs['Color']); Lk(nm_.outputs[0], b.inputs['Normal'])
    Lk(cur['rough'], b.inputs['Roughness'])
    return m
