# blender/colonos_piezas.py — Colonos 3D: poblado, ciudad y camino de madera pintada mate (vuelta 1: tamaños).
# Cada pieza se arma con cajas y prismas, puertas y ventanas hundidas (booleano que pasa el color oscuro), bisel redondo
# y veta de madera en relieve. Muros del color del jugador, techo del mismo color más oscuro. Frente hacia -y.
# Tamaños: TAM (S, M, L) escalan la pieza; el camino conserva su largo (de plazuela a plazuela).
# Lo usa colonos_gen.py con `-- vista mesa [tam=S,M,L]`.
import bpy, bmesh, math
from mathutils import Matrix, Vector as V
import colonos_relieve as REL
from colonos_kit import lin, PCOL

TAM = {'S': .85, 'M': 1.0, 'L': 1.2}
OSCURO = '#2b211b'

# ---------- material: pintura mate sobre madera (veta en relieve y en el tono) ----------
_M = {}
def madera(nom, hexa, mul=1.0):
    if nom in _M: return _M[nom]
    m = bpy.data.materials.new(nom); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links.new
    b = next(n for n in N if n.type == 'BSDF_PRINCIPLED')
    c = lin(hexa); c = tuple(x * mul for x in c[:3]) + (1,)
    b.inputs['Roughness'].default_value = .74
    for k in ('Specular IOR Level', 'Specular'):
        if k in b.inputs: b.inputs[k].default_value = .2; break
    tc = N.new('ShaderNodeTexCoord')
    w = N.new('ShaderNodeTexWave'); w.wave_type = 'BANDS'; w.bands_direction = 'X'
    w.inputs['Scale'].default_value = 55; w.inputs['Distortion'].default_value = 7; w.inputs['Detail'].default_value = 3
    L(tc.outputs['Object'], w.inputs['Vector'])
    mr = N.new('ShaderNodeMapRange'); mr.inputs['To Min'].default_value = .9; L(w.outputs['Fac'], mr.inputs['Value'])
    mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'
    sk = {s.identifier: s for s in mx.inputs}; sk['Factor_Float'].default_value = 1; sk['A_Color'].default_value = c
    L(mr.outputs['Result'], sk['B_Color'])
    L(next(s for s in mx.outputs if s.identifier == 'Result_Color'), b.inputs['Base Color'])
    bu = N.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = .12; bu.inputs['Distance'].default_value = .0015
    L(w.outputs['Fac'], bu.inputs['Height']); L(bu.outputs['Normal'], b.inputs['Normal'])
    _M[nom] = m; return m

def mats(k): return madera('pz_muro%d' % k, PCOL[k]), madera('pz_techo%d' % k, PCOL[k], .62), madera('pz_osc', OSCURO)

# ---------- primitivas (bmesh) ----------
def caja(bm, c, t):
    bmesh.ops.create_cube(bm, size=1, matrix=Matrix.Translation(V(c)) @ Matrix.Diagonal((t[0], t[1], t[2], 1)))

def dos_aguas(bm, x0, x1, y0, y1, z0, alero, h):   # techo con canto de alero y cumbrera a lo largo de x
    ym = (y0 + y1) / 2; perfil = [(y0, z0), (y1, z0), (y1, z0 + alero), (ym, z0 + alero + h), (y0, z0 + alero)]
    a = [bm.verts.new((x0, y, z)) for y, z in perfil]; b = [bm.verts.new((x1, y, z)) for y, z in perfil]
    bm.faces.new(a[::-1]); bm.faces.new(b)
    for i in range(5): j = (i + 1) % 5; bm.faces.new((a[i], a[j], b[j], b[i]))

def piramide(bm, c, lado, z0, alero, h):
    x, y = c; r = lado / 2
    bas = [(x - r, y - r), (x + r, y - r), (x + r, y + r), (x - r, y + r)]
    a = [bm.verts.new((p, q, z0)) for p, q in bas]; b = [bm.verts.new((p, q, z0 + alero)) for p, q in bas]; t = bm.verts.new((x, y, z0 + alero + h))
    bm.faces.new(a[::-1])
    for i in range(4): j = (i + 1) % 4; bm.faces.new((a[i], a[j], b[j], b[i])); bm.faces.new((b[i], b[j], t))

def _obj(nom, fn, mat):
    me = bpy.data.meshes.new(nom); bm = bmesh.new(); fn(bm)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = True
    me.materials.append(mat); o = bpy.data.objects.new(nom, me); bpy.context.scene.collection.objects.link(o); return o

def _hueco(o, cortes, osc):   # cortes: [(centro, tamaño)] → booleano que deja el fondo oscuro
    for i, (c, t) in enumerate(cortes):
        k = _obj(o.name + '_corte%d' % i, lambda bm: caja(bm, c, t), osc); k.hide_render = True
        m = o.modifiers.new('hueco%d' % i, 'BOOLEAN'); m.operation = 'DIFFERENCE'; m.object = k; m.solver = 'EXACT'
        try: m.material_mode = 'TRANSFER'
        except Exception: pass
    return o

def _bisel(o, w, seg=3):
    b = o.modifiers.new('bisel', 'BEVEL'); b.width = w; b.segments = seg; b.limit_method = 'ANGLE'; b.angle_limit = math.radians(40)
    try: b.harden_normals = True
    except Exception: pass
    return o

def _juntar(nom, objs):   # aplica modificadores (conserva las normales endurecidas del bisel) y junta todo en una malla
    dg = bpy.context.evaluated_depsgraph_get(); sc = bpy.context.scene.collection; tmp = []
    for o in objs:
        me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); t = bpy.data.objects.new(nom + '_j', me); sc.objects.link(t); tmp.append(t)
    with bpy.context.temp_override(active_object=tmp[0], object=tmp[0], selected_objects=tmp, selected_editable_objects=tmp):
        bpy.ops.object.join()
    out = tmp[0].data; out.name = nom
    for o in list(bpy.data.objects):
        if o.name.startswith(nom + '_'): bpy.data.objects.remove(o, do_unlink=True)
    return out

# ---------- piezas (escala 1 = tamaño M; base en z 0) ----------
def m_poblado(k):
    mu, te, osc = mats(k); n = 'pzm_poblado%d' % k; w, d, h = .13, .105, .075; D = d / 2
    muro = _bisel(_hueco(_obj(n + '_muro', lambda bm: caja(bm, (0, 0, h / 2), (w, d, h)), mu),
                         [((-.027, -D, .026), (.026, .014, .052)), ((.03, -D, .046), (.022, .014, .022))], osc), .006)
    techo = _bisel(_obj(n + '_techo', lambda bm: dos_aguas(bm, -w / 2 - .012, w / 2 + .012, -D - .014, D + .014, h - .004, .011, .058), te), .004)
    chim = _bisel(_obj(n + '_chim', lambda bm: caja(bm, (.035, .022, h + .05), (.022, .022, .05)), mu), .003, 2)
    return _juntar(n, [muro, techo, chim])

def m_ciudad(k):
    mu, te, osc = mats(k); n = 'pzm_ciudad%d' % k
    w, d, h = .15, .11, .082; cx = .035; D = d / 2                       # cuerpo de dos aguas
    tl, th, tx = .086, .165, -.068                                       # torre
    cuerpo = _bisel(_hueco(_obj(n + '_cuerpo', lambda bm: caja(bm, (cx, 0, h / 2), (w, d, h)), mu),
                           [((cx + .012, -D, .028), (.028, .014, .056)), ((cx + .052, -D, .05), (.022, .014, .022))], osc), .006)
    techo = _bisel(_obj(n + '_techo', lambda bm: dos_aguas(bm, cx - w / 2 + .01, cx + w / 2 + .012, -D - .014, D + .014, h - .004, .011, .056), te), .004)
    torre = _bisel(_hueco(_obj(n + '_torre', lambda bm: caja(bm, (tx, 0, th / 2), (tl, tl, th)), mu),
                          [((tx, -tl / 2, .06), (.022, .014, .03)), ((tx, -tl / 2, .118), (.022, .014, .03))], osc), .006)
    punta = _bisel(_obj(n + '_punta', lambda bm: piramide(bm, (tx, 0), tl + .022, th - .004, .011, .075), te), .004)
    return _juntar(n, [cuerpo, techo, torre, punta])

def m_camino(k, s):   # largo fijo entre plazuelas; ancho y alto con el tamaño
    mu = mats(k)[0]; n = 'pzm_camino%d_%s' % (k, s); L = 1 - 2 * (REL.PLAZA - .025); e = TAM[s]
    o = _bisel(_obj(n + '_b', lambda bm: caja(bm, (0, 0, .016 * e), (L, .05 * e, .032 * e)), mu), .011 * e, 4)
    return _juntar(n, [o])

_CACHE = {}
def malla(tipo, k, s='M'):
    key = (tipo, k, s if tipo == 'camino' else '')
    if key not in _CACHE: _CACHE[key] = m_camino(k, s) if tipo == 'camino' else (m_poblado if tipo == 'poblado' else m_ciudad)(k)
    return _CACHE[key]

# ---------- en la mesa ----------
def esquina(c, k): a, b = REL.ESQ[k % 6]; return (c[0] + a, c[1] + b)

def pieza(col, tipo, k, p, rz, s):
    e = TAM[s]; o = bpy.data.objects.new('pz_%s%d' % (tipo, k), malla(tipo, k, s)); col.objects.link(o)
    o.location = (p[0], p[1], REL.SENDERO - .002); o.rotation_euler = (0, 0, rz)
    if tipo != 'camino': o.scale = (e, e, e)
    return o

def camino(col, k, p0, p1, s):
    c = ((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2)
    return pieza(col, 'camino', k, c, math.atan2(p1[1] - p0[1], p1[0] - p0[0]), s)

def limpiar():
    for o in list(bpy.data.objects):
        if o.name.startswith('pz_'): bpy.data.objects.remove(o, do_unlink=True)

def poner(col, centros, s='M'):   # 4 jugadores: azul, rojo (ciudad), naranja, blanco
    C = centros[0]; I = centros[4]   # loseta de la izquierda (180°)
    pieza(col, 'poblado', 0, esquina(C, 4), .12, s); camino(col, 0, esquina(C, 4), esquina(C, 5), s); camino(col, 0, esquina(C, 4), esquina(C, 3), s)
    pieza(col, 'ciudad', 1, esquina(C, 0), -.15, s); camino(col, 1, esquina(C, 0), esquina(C, 5), s)
    pieza(col, 'poblado', 3, esquina(C, 2), -.2, s); camino(col, 3, esquina(C, 2), esquina(C, 3), s)
    pieza(col, 'poblado', 2, esquina(I, 4), .25, s); camino(col, 2, esquina(I, 4), esquina(I, 5), s)
