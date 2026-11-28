# blender/colonos_mat.py — Colonos 3D, G2: materiales por regla (COLONOS_3D.md).
# Máscaras por vértice (numpy) en el atributo 'Msk' (R roca, G nieve, B tierra, A sendero; pasto es la base) y un material que mezcla
# 4 texturas CC0 de Poly Haven por esas máscaras, con mezcla por alto (la textura con más relieve "gana" en la frontera).
# Las texturas se bajan solas a blender/tex_colonos/ si faltan (fuera de git).
import os, json, urllib.request
import numpy as np
import colonos_relieve as REL
import colonos_terrenos as TER   # M3

DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TEX = os.path.join(DIR, 'blender', 'tex_colonos')
# capa: (id de Poly Haven, escala por loseta, proyección, tono (hue, sat, val), contraste de la mezcla por alto)
CAPAS = {
    'pasto':  ('aerial_grass_rock', 4.5, 'FLAT', (.615, 1.35, 1.0), 0),
    'tierra': ('aerial_ground_rock', 3.2, 'FLAT', (.515, .75, 1.1), 1.2),
    'roca':   ('aerial_rocks_02', 2.6, 'BOX', (.5, .75, 1.15), 1.1),
    'nieve':  ('snow_field_aerial', 2.0, 'FLAT', (.5, .4, 1.25), .7),
    'sendero': ('gravelly_sand', 5.0, 'FLAT', (.5, .8, 1.0), 1.0),   # M1: tierra apisonada y grava entre losetas
    # M3: capa propia de cada terreno (canal G de Msk; en monte es la nieve)
    'trigo':  ('withered_grass', 6.0, 'FLAT', (.515, 1.5, 1.3), .6),
    'barro':  ('red_laterite_soil_stones', 4.0, 'FLAT', (.49, 1.35, 1.0), .8),
    'hojas':  ('forest_floor', 5.0, 'FLAT', (.585, 1.05, .7), .6),
    'arena':  ('aerial_sand', 1.6, 'FLAT', (.5, 1.3, 1.05), .4),
    'grava':  ('dry_river_pebbles', 7.0, 'FLAT', (.5, .8, 1.05), .9),
}
PROPIO = {'campo': 'trigo', 'cerro': 'barro', 'bosque': 'hojas', 'desierto': 'arena', 'oro': 'grava'}   # el resto: nieve
# (tipo, capa) -> (hue, sat, val, multiplicar RGB): el mismo juego de texturas con el tono de cada terreno
TONO = {('cerro', 'roca'): (.5, 1.0, 1.0, (1.25, .78, .6)), ('cerro', 'tierra'): (.49, 1.3, .95, (1.15, .8, .65)),
        ('desierto', 'roca'): (.5, 1.0, 1.05, (1.55, .78, .5)), ('desierto', 'tierra'): (.5, 1.1, 1.0, (1.4, .86, .58)),
        ('bosque', 'pasto'): (.62, 1.2, .8, None), ('desierto', 'arena'): (.512, 1.25, 1.08, (1.16, 1.0, .66)), ('oro', 'tierra'): (.5, .9, 1.0, (1.08, 1.0, .9))}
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

_EXTRA = {}
def extra(tipo, var, xs, ys, hs):   # M3: (tinte (N, 3), surcos (N, 3) o None) de la última máscara con esos vértices
    k = (tipo, var, len(xs))
    if k not in _EXTRA: mascaras(tipo, var, xs, ys, hs)
    return _EXTRA.get(k, (np.ones((len(xs), 3)), None))

def mascaras(tipo, var, xs, ys, hs):   # (N, 4): roca, nieve, tierra, 1
    c = REL.campo(tipo, var); G = c.G; K = (G - 1) / (2 * REL.EXT)
    L = _lap(c.rel) * K                                  # en unidades de la loseta
    for _ in range(6): L = REL.blur(L, .5)
    va = REL.Campo(L, G)(xs, ys)                       # valle (+) / cresta (-)
    pe = c.pendiente(xs, ys); S = REL.suave
    hmax = max(float(c.H.max()), .05); alt = np.clip(hs / hmax, 0, 1.2)
    valle = S(.0, .6, va); cresta = S(.0, .6, -va)
    if tipo in TER.PERFIL:   # M3: campo, cerro, bosque, desierto, oro
        f = (1 - REL.suave(1 - REL.BANDA - .06, 1 - REL.BANDA, REL.dhex(xs, ys))) * (1 - REL.suave(-1.6, -.4, REL.borde(xs, ys)[2]))
        roca, pr, tierra, tin, sur = TER.mascaras(tipo, c, xs, ys, hs, pe, va, alt, f)
        _EXTRA[tipo, var, len(xs)] = (tin, sur)
        lab = 1 - f   # el borde redondeado lleva el suelo del terreno (los caminos ya separan las losetas); el oro, tierra
        if tipo == 'oro': tierra = tierra + lab * .9
        else: pr = pr + lab
        sen = REL.borde(xs, ys)[1]
        return np.stack([np.clip(roca, 0, 1), np.clip(pr, 0, 1), np.clip(tierra, 0, 1), sen], 1)
    if tipo == 'monte':
        roca = np.maximum(S(.8, 1.4, pe), S(.28, .45, alt) * (1 - .6 * valle)) + .35 * cresta * S(.15, .3, alt)
        tierra = S(.12, .32, alt) * .7 * (1 - .9 * valle * (1 - S(.12, .3, alt))) + .5 * S(.5, .9, pe)
        tierra = np.maximum(tierra, .56)   # suelo de monte: pasto ralo con tierra y piedra a manchas (por el alto de la textura)
        nieve = S(.4, .52, alt + .1 * valle - .05 * cresta) * (1 - S(1.8, 2.6, pe))
    else:   # pasto y, por ahora, los demás: verde con tierra en lo empinado y alguna roca
        roca = S(.55, .95, pe) * .9
        tierra = S(.4, .7, pe) * .6 + .15 * cresta * S(.4, .8, alt)
        nieve = np.zeros_like(hs)
    _, sen, e = REL.borde(xs, ys)
    f = (1 - REL.suave(1 - REL.BANDA - .06, 1 - REL.BANDA, REL.dhex(xs, ys))) * (1 - REL.suave(-1.6, -.4, e))   # el borde redondeado queda pasto
    return np.stack([np.clip(roca, 0, 1) * f, np.clip(nieve, 0, 1) * f, np.clip(tierra, 0, 1) * f + (1 - f) * .9 * (tipo == 'monte'), sen], 1)   # alfa: sendero; M3: el borde del monte, tierra y piedra

# ---------- material ----------
def _sock(socks, ident): return next(s for s in socks if s.identifier == ident)

def material(nom='gen_terreno', tipo='pasto'):   # M3: un material por tipo (capa propia en G, tonos de TONO, tinte 'Tin')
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
    canal = {'roca': sep.outputs[0], 'nieve': sep.outputs[1], 'tierra': sep.outputs[2], 'sendero': msk.outputs['Alpha']}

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
        pid, esc, proy, (hu, sa, va), _c = CAPAS[nm]; mul = None
        if (tipo, nm) in TONO: hu, sa, va, mul = TONO[tipo, nm]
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
        if mul:
            x = N.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = 'MULTIPLY'; _sock(x.inputs, 'Factor_Float').default_value = 1
            Lk(o['diff'], _sock(x.inputs, 'A_Color')); _sock(x.inputs, 'B_Color').default_value = (*mul, 1); o['diff'] = _sock(x.outputs, 'Result_Color')
        if nm == 'trigo':   # surcos: seno de (posición · dirección de la parcela), dirección e intensidad por vértice en 'Sur'
            sa_ = N.new('ShaderNodeVertexColor'); sa_.layer_name = 'Sur'; sp = N.new('ShaderNodeSeparateColor'); Lk(sa_.outputs[0], sp.inputs[0])
            dot = N.new('ShaderNodeVectorMath'); dot.operation = 'DOT_PRODUCT'; Lk(tc.outputs['Object'], dot.inputs[0])
            cv = N.new('ShaderNodeCombineXYZ'); Lk(sp.outputs[0], cv.inputs[0]); Lk(sp.outputs[1], cv.inputs[1]); Lk(cv.outputs[0], dot.inputs[1])
            sn = N.new('ShaderNodeMath'); sn.operation = 'SINE'; Lk(_sock(dot.outputs, 'Value'), sn.inputs[0])
            si = N.new('ShaderNodeMath'); si.operation = 'MULTIPLY'; Lk(sn.outputs[0], si.inputs[0]); Lk(sp.outputs[2], si.inputs[1])
            fm = N.new('ShaderNodeMath'); fm.operation = 'MULTIPLY_ADD'; Lk(si.outputs[0], fm.inputs[0]); fm.inputs[1].default_value = .17; fm.inputs[2].default_value = 1
            x = N.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = 'MULTIPLY'; _sock(x.inputs, 'Factor_Float').default_value = 1
            Lk(o['diff'], _sock(x.inputs, 'A_Color')); cc = N.new('ShaderNodeCombineColor')
            for k_ in range(3): Lk(fm.outputs[0], cc.inputs[k_])
            Lk(cc.outputs[0], _sock(x.inputs, 'B_Color')); o['diff'] = _sock(x.outputs, 'Result_Color'); SURCO.append(si.outputs[0])
        return o

    SURCO = []; prop = PROPIO.get(tipo, 'nieve'); canal[prop] = sep.outputs[1]
    cur = capa('pasto')
    for nm in ('tierra', 'roca', prop, 'sendero'):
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
    verde = tipo in ('pasto', 'monte', 'bosque', 'oro')   # en los secos la mancha no tira a verde
    _sock(ti.inputs, 'A_Color').default_value = (.8, .92, .8, 1) if verde else (.9, .88, .86, 1); _sock(ti.inputs, 'B_Color').default_value = (1.06, 1.05, .9, 1) if verde else (1.06, 1.04, .98, 1)
    mu = N.new('ShaderNodeMix'); mu.data_type = 'RGBA'; mu.blend_type = 'MULTIPLY'; _sock(mu.inputs, 'Factor_Float').default_value = 1
    Lk(cur['diff'], _sock(mu.inputs, 'A_Color')); Lk(_sock(ti.outputs, 'Result_Color'), _sock(mu.inputs, 'B_Color'))
    tn = N.new('ShaderNodeVertexColor'); tn.layer_name = 'Tin'   # M3: tinte por vértice (parcelas, capas de la meseta)
    mt = N.new('ShaderNodeMix'); mt.data_type = 'RGBA'; mt.blend_type = 'MULTIPLY'; _sock(mt.inputs, 'Factor_Float').default_value = 1
    Lk(_sock(mu.outputs, 'Result_Color'), _sock(mt.inputs, 'A_Color')); Lk(tn.outputs[0], _sock(mt.inputs, 'B_Color'))
    Lk(_sock(mt.outputs, 'Result_Color'), b.inputs['Base Color'])
    nm_ = N.new('ShaderNodeNormalMap'); nm_.inputs['Strength'].default_value = .8; Lk(cur['nor'], nm_.inputs['Color']); Lk(nm_.outputs[0], b.inputs['Normal'])
    if SURCO:
        bu = N.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = .5; bu.inputs['Distance'].default_value = .003
        Lk(SURCO[0], bu.inputs['Height']); Lk(nm_.outputs[0], bu.inputs['Normal']); Lk(bu.outputs['Normal'], b.inputs['Normal'])
    Lk(cur['rough'], b.inputs['Roughness'])
    return m
