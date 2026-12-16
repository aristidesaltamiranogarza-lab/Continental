# blender/colonos_nav_piezas.py — Colonos Navegantes (paso 4): barco, pirata y loseta de niebla -> modelos/colonos/nav.glb
# Madera pintada mate como las piezas (colonos_piezas.py). Unidades de CO3K (loseta de radio .95, cima en Y0=.29); el agua del barco en z=0.
# Barco: casco del color del jugador con borda clara, cubierta pintada del jugador más oscura (se lee desde arriba), mástil, vela cuadrada abombada, foque y gallardete del jugador.
# Pirata: el mismo casco más grande, oscuro, borda roja quemada, velas oscuras y bandera negra. Niebla: la loseta tapada con un banco de nubes.
# Cada pieza sale como <nom>_f (fija) y <nom>_j (gris para el color del jugador) con AO en el vértice; <nom>_l_* es el LOD (calidad Alto).
#   blender.exe -b --factory-startup --python blender/colonos_nav_piezas.py -- vista     -> blender/colonos_vista/nav_piezas.png (para aprobar)
#   blender.exe -b --factory-startup --python blender/colonos_nav_piezas.py -- exportar  -> modelos/colonos/nav.glb
import bpy, bmesh, math, os, sys, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import colonos_piezas_exporta as EX   # anota los materiales (hex, mul) y da partes()
import colonos_piezas as PZ
from colonos_kit import PCOL

DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SAL = os.path.join(DIR, 'modelos', 'colonos', 'nav.glb')
VISTA = os.path.join(DIR, 'blender', 'colonos_vista', 'nav_piezas.png')
TH, Y0 = .26, .29   # alto de la loseta del kit (CO3K)

def M(nom, hexa, mul=1.0): return PZ.madera(nom, hexa, mul)
def obj(nom, bm, mat, liso=False):
    me = bpy.data.meshes.new(nom); bm.to_mesh(me); bm.free(); me.materials.append(mat)
    for p in me.polygons: p.use_smooth = liso
    o = bpy.data.objects.new(nom, me); bpy.context.scene.collection.objects.link(o); return o

def juntar(nom, objs):
    for o in bpy.context.scene.objects: o.select_set(False)
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    for o in objs:
        bpy.context.view_layer.objects.active = o
        for md in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=md.name)
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]; bpy.ops.object.join(); o = bpy.context.active_object; o.name = nom
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); return o

def cil(nom, mat, p0, p1, r, seg=10):   # cilindro de p0 a p1
    from mathutils import Vector as V
    a, b = V(p0), V(p1); d = b - a; bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r * .85, depth=d.length)
    o = obj(nom, bm, mat, True); o.location = (a + b) / 2; o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = V((0, 0, 1)).rotation_difference(d.normalized()); return o

# ---------- casco ----------
def casco(nom, L, B, zk, zg, sube, m_casco, m_borda, m_cub, m_franja, n=18, m=13):
    bm = bmesh.new(); R = []
    for i in range(n):
        u = i / (n - 1); x = -L / 2 + u * L
        hw = B / 2 * max(.02, min(1, ((1 - u) / .42) ** .75)) * (.84 + .16 * min(1, u / .3))   # popa ancha y plana, proa en punta
        g = zg + sube * u ** 3 + sube * .5 * max(0, .2 - u) / .2; k = zk + (zg - zk) * .55 * max(0, u - .7) / .3 + (zg - zk) * .18 * max(0, .12 - u) / .12
        R.append([bm.verts.new((x, -hw * math.cos(math.pi * j / (m - 1)), g - (g - k) * math.sin(math.pi * j / (m - 1)) ** .7)) for j in range(m)])
    for i in range(n - 1):
        for j in range(m - 1):
            f = bm.faces.new((R[i][j], R[i + 1][j], R[i + 1][j + 1], R[i][j + 1]))
            f.material_index = 3 if j in (1, m - 3) else 0   # franja clara bajo la borda, a los dos lados
    bm.faces.new(list(reversed(R[0])))   # espejo de popa
    bm.faces.new(R[-1])
    cub = bm.faces.new([R[i][0] for i in range(n)] + [R[i][m - 1] for i in reversed(range(n))])
    bm.normal_update(); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    r = bmesh.ops.inset_region(bm, faces=[cub], thickness=.01, depth=-.013)
    bmesh.ops.triangulate(bm, faces=[cub])
    for f in r['faces']: f.material_index = 1
    for f in bm.faces:
        if f.normal.z > .9 and f.calc_center_median().z < zg - .005: f.material_index = 2
    me = bpy.data.meshes.new(nom); bm.to_mesh(me); bm.free()
    for mt in (m_casco, m_borda, m_cub, m_franja): me.materials.append(mt)
    for p in me.polygons: p.use_smooth = p.material_index in (0, 3)
    o = bpy.data.objects.new(nom, me); bpy.context.scene.collection.objects.link(o)
    o.modifiers.new('b', 'BEVEL').width = .003
    return o

def vela(nom, mat, franja, x, ancho, z0, z1, comba):   # vela de tela abombada hacia proa (+x), con franja del jugador en medio
    bm = bmesh.new(); nu, nv = 9, 7; P = []
    for a in range(nv):
        v = a / (nv - 1); fila = []
        for b in range(nu):
            s = b / (nu - 1) - .5; w = ancho * (1 - .12 * v)   # se angosta un poco arriba
            fila.append(bm.verts.new((x + comba * (1 - (2 * s) ** 2) * math.sin(math.pi * (.15 + .7 * v)), s * w, z0 + v * (z1 - z0) - .008 * (2 * s) ** 2 * (1 - v))))
        P.append(fila)
    for a in range(nv - 1):
        for b in range(nu - 1): bm.faces.new((P[a][b], P[a][b + 1], P[a + 1][b + 1], P[a + 1][b])).material_index = 1 if a in (2, 3) else 0
    me = bpy.data.meshes.new(nom); bm.to_mesh(me); bm.free(); me.materials.append(mat); me.materials.append(franja)
    for p in me.polygons: p.use_smooth = True
    o = bpy.data.objects.new(nom, me); bpy.context.scene.collection.objects.link(o); o.modifiers.new('s', 'SOLIDIFY').thickness = .005; return o

def foque(nom, mat, x0, x1, z0, z1):   # vela triangular a lo largo del casco
    bm = bmesh.new(); a, b, c = bm.verts.new((x0, 0, z1)), bm.verts.new((x0, 0, z0)), bm.verts.new((x1, 0, z0)); bm.faces.new((a, b, c))
    o = obj(nom, bm, mat); o.modifiers.new('s', 'SOLIDIFY').thickness = .005; return o

def bandera(nom, mat, x, z, w, h, cola=True):
    bm = bmesh.new(); vs = [bm.verts.new((x, 0, z)), bm.verts.new((x, 0, z - h))]
    if cola: vs.append(bm.verts.new((x - w, 0, z - h / 2)))   # gallardete
    else: vs += [bm.verts.new((x - w, .006, z - h)), bm.verts.new((x - w, .006, z))]
    bm.faces.new(vs if cola else (vs[0], vs[1], vs[2], vs[3]))
    o = obj(nom, bm, mat); o.modifiers.new('s', 'SOLIDIFY').thickness = .004; return o

def caja(nom, mat, c, t, bis=.0015):
    return PZ._bisel(PZ._obj(nom, lambda bm: PZ.caja(bm, c, t), mat), bis, 1)

def castillo(nom, M4, x, z, esc):   # casita de popa del poblado (ventanas hundidas, techo del jugador), ventanas hacia popa
    me = PZ.casa(nom + '_cas', .056, .05, .03, M4, puerta=False, techo_h=.022)
    o = bpy.data.objects.new(nom + '_castillo', me); bpy.context.scene.collection.objects.link(o)
    o.location = (x, 0, z); o.rotation_euler.z = -math.pi / 2; o.scale = (esc,) * 3; return o

def barco(nom, k=0, pirata=False):
    e = 1.3 if pirata else 1.0; L, B = .31 * e, .12 * e
    if pirata:
        mc, mb, md, mv, mf = M('nv_pcasco', '#2a221e'), M('nv_pborda', '#6b2a22'), M('nv_pcub', '#5a4632'), M('nv_pvela', '#3a302a'), M('nv_pband', '#151210')
        mfr, mvf = M('nv_pfranja', '#6b2a22'), M('nv_pvfr', '#7a2a22'); M4 = (M('nv_pmuro', '#4a3a2c'), M('nv_ptecho', '#6b2a22'), PZ.madera('pz_osc', PZ.OSCURO), None)
    else:
        mc, mb, md, mv, mf = M('nv_jug%d' % k, PCOL[k]), M('pz_muro', PZ.MADERA), M('nv_cub', '#b48a5c'), M('nv_vela', '#f1e7d4'), M('nv_jug%d' % k, PCOL[k])
        mfr, mvf = M('pz_muro', PZ.MADERA), M('nv_jug%d' % k, PCOL[k]); M4 = PZ.mats(k) + (None,)
    palo = M('nv_palo', '#5a3519'); zg = .045 * e; zd = zg - .013 + .011 * e
    P = [casco(nom + '_casco', L, B, -.032 * e, zg, .022 * e, mc, mb, md, mfr)]
    xc = -L / 2 + .05 * e
    P.append(castillo(nom, M4, xc, zd, 1.12 * e))
    P.append(caja(nom + '_timon', palo, (-L / 2 - .004 * e, 0, .004 * e), (.02 * e, .006 * e, .06 * e)))
    P.append(cil(nom + '_poste', palo, (-L / 2 + .012 * e, 0, zd), (-L / 2 + .012 * e, 0, zd + .045 * e), .0035 * e, 6))
    P.append(caja(nom + '_farol', M('nv_farol', '#f2c24c'), (-L / 2 + .012 * e, 0, zd + .052 * e), (.012 * e, .012 * e, .016 * e), .002))
    xm = .015 * e
    P.append(cil(nom + '_mastil', palo, (xm, 0, zd - .01), (xm, 0, .29 * e), .0085 * e))
    P.append(cil(nom + '_cofa', palo, (xm, 0, .232 * e), (xm, 0, .244 * e), .019 * e, 12))
    P.append(cil(nom + '_verga', palo, (xm + .012 * e, -.1 * e, .215 * e), (xm + .012 * e, .1 * e, .215 * e), .005 * e, 8))
    P.append(cil(nom + '_verga2', palo, (xm + .012 * e, -.085 * e, .09 * e), (xm + .012 * e, .085 * e, .09 * e), .004 * e, 8))
    P.append(cil(nom + '_botalon', palo, (L / 2 - .02 * e, 0, .075 * e), (L / 2 + .05 * e, 0, .095 * e), .005 * e, 8))
    P.append(vela(nom + '_vela', mv, mvf, xm + .014 * e, .18 * e, .093 * e, .21 * e, .03 * e))
    P.append(foque(nom + '_foque', mv, xm + .025 * e, L / 2 + .045 * e, .08 * e, .2 * e))
    P.append(bandera(nom + '_band', mf, xm, .29 * e, (.07 if pirata else .06) * e, (.045 if pirata else .03) * e, cola=not pirata))
    if pirata:   # mesana sobre el castillo
        xz = xc - .005 * e
        P.append(cil(nom + '_mesana', palo, (xz, 0, zd + .03 * e), (xz, 0, .21 * e), .0065 * e))
        P.append(cil(nom + '_verga3', palo, (xz + .01 * e, -.06 * e, .19 * e), (xz + .01 * e, .06 * e, .19 * e), .004 * e, 8))
        P.append(vela(nom + '_vela2', mv, mvf, xz + .011 * e, .11 * e, .11 * e, .19 * e, .02 * e))
    return juntar(nom, P)

# ---------- niebla ----------
def hexa(nom, mat, r, z0, z1):
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=6, radius1=r, radius2=r, depth=z1 - z0)
    for v in bm.verts: v.co.z += (z0 + z1) / 2
    bmesh.ops.rotate(bm, verts=bm.verts, cent=(0, 0, 0), matrix=__import__('mathutils').Matrix.Rotation(math.pi / 2, 3, 'Z'))   # punta hacia ±y (como CO3K)
    o = obj(nom, bm, mat); o.modifiers.new('b', 'BEVEL').width = .012; return o

def nubes(nom, mat, rng, voxel=.022, deci=1.0):
    # manto continuo: una almohada baja que tapa toda la cima (rejilla densa de bolas aplastadas) y lomas suaves encima
    bm = bmesh.new(); pts = []
    for q in range(-3, 4):
        for r_ in range(-3, 4):
            x, y = .24 * (q + r_ / 2), .24 * r_ * math.sqrt(3) / 2
            if math.hypot(x, y) < .74: pts.append((x + rng.uniform(-.04, .04), y + rng.uniform(-.04, .04), .19 + rng.random() * .05, .035 + rng.random() * .03))
    for _ in range(7):   # lomas
        a, d = rng.random() * 6.283, rng.random() * .5
        pts.append((d * math.cos(a), d * math.sin(a), .2 + rng.random() * .07, .08 + rng.random() * .05))
    for x, y, r, h in pts:
        lim = .86 - r; dd = math.hypot(x, y)
        if dd > lim: x, y = x * lim / dd, y * lim / dd
        g = bmesh.ops.create_uvsphere(bm, u_segments=14, v_segments=8, radius=r)
        for v in g['verts']: v.co.z *= .42; v.co.x += x; v.co.y += y; v.co.z += Y0 + h * .5
    o = obj(nom, bm, mat, True)
    rm = o.modifiers.new('r', 'REMESH'); rm.mode = 'VOXEL'; rm.voxel_size = voxel; rm.use_smooth_shade = True
    d = o.modifiers.new('d', 'DECIMATE'); d.ratio = deci
    return o

def niebla(nom, lod=False):
    rng = random.Random(8)
    P = [hexa(nom + '_base', M('nv_nb0', '#5f717b'), .95, 0, TH), hexa(nom + '_cima', M('nv_nb1', '#7b8e98'), .9, TH, Y0)]
    P.append(nubes(nom + '_nubes', M('nv_nube', '#e3eaee'), rng, .036 if lod else .03, .25 if lod else .3))
    return juntar(nom, P)

# ---------- armar y exportar ----------
def limpiar():
    for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)

def lod(o, r):
    d = o.modifiers.new('d', 'DECIMATE'); d.ratio = r; bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier='d'); return o

def exportar():
    limpiar(); PZ.JUEGO = True; sc = bpy.context.scene
    piezas = [('barco', barco('barco', 0)), ('pirata', barco('pirata', pirata=True)), ('niebla', niebla('niebla'))]
    piezas += [('barco_l', lod(barco('barco_l', 0), .45)), ('pirata_l', lod(barco('pirata_l', pirata=True), .45)), ('niebla_l', niebla('niebla_l', True))]
    mallas = []
    for nom, o in piezas:
        me = o.data.copy(); PZ.hornear_ao(me, 48, dist=.03 if nom.startswith('niebla') else .015); mallas.append((nom, me))
    limpiar()
    mt = bpy.data.materials.new('nav'); mt.use_nodes = True
    next(n for n in mt.node_tree.nodes if n.type == 'BSDF_PRINCIPLED').inputs['Roughness'].default_value = .78
    objs = []
    for nom, me in mallas:
        for m2 in EX.partes(nom, me, 1):
            m2.materials.append(mt); o = bpy.data.objects.new(m2.name, m2); sc.collection.objects.link(o); objs.append(o)
            print(m2.name, len(m2.polygons), 'caras')
    for o in sc.objects: o.select_set(o in objs)
    kw = dict(filepath=SAL, export_format='GLB', use_selection=True, export_apply=True, export_materials='EXPORT')
    props = bpy.ops.export_scene.gltf.get_rna_type().properties
    for k, v in (('export_vertex_color', 'ACTIVE'), ('export_all_vertex_colors', False)):
        if k in props: kw[k] = v
    bpy.ops.export_scene.gltf(**kw); print('exportado', SAL, os.path.getsize(SAL) // 1024, 'KB')

def vista():
    limpiar(); sc = bpy.context.scene
    for k in range(6):
        o = barco('b%d' % k, k); o.location = (-.9 + k * .34, -.2 + (k % 2) * .12, 0); o.rotation_euler.z = .5
    o = barco('pir', pirata=True); o.location = (1.25, .15, 0); o.rotation_euler.z = .5
    n = niebla('nb'); n.location = (.1, 1.15, -Y0 * .5)
    bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=3)
    agua = obj('agua', bm, M('nv_agua', '#3f7f95')); agua.location.z = -.012
    try: sc.render.engine = 'BLENDER_EEVEE_NEXT'
    except TypeError:
        try: sc.render.engine = 'BLENDER_EEVEE'
        except TypeError: pass
    sc.world = bpy.data.worlds.new('w')
    try: sc.world.use_nodes = True
    except Exception: pass
    bg = next(n for n in sc.world.node_tree.nodes if n.type == 'BACKGROUND'); bg.inputs[0].default_value = (.55, .5, .45, 1); bg.inputs[1].default_value = .7
    sol = bpy.data.objects.new('sol', bpy.data.lights.new('sol', 'SUN')); sol.data.energy = 3.2; sol.rotation_euler = (.75, .2, .9); sc.collection.objects.link(sol)
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
    cam.data.lens = 42; cam.location = (.15, -2.3, 2.0)
    t = bpy.data.objects.new('mira', None); t.location = (.15, .45, 0); sc.collection.objects.link(t); c = cam.constraints.new('TRACK_TO'); c.target = t
    sc.render.resolution_x, sc.render.resolution_y = 1600, 900; sc.render.filepath = VISTA
    bpy.ops.render.render(write_still=True); print('vista', VISTA)
    t.location = (-.22, -.2, .1); cam.location = (.33, -.95, .5); cam.data.lens = 55   # de cerca: el barco blanco
    sc.render.filepath = VISTA.replace('.png', '_cerca.png'); bpy.ops.render.render(write_still=True); print('vista', sc.render.filepath)

if __name__ == '__main__':
    a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    (exportar if 'exportar' in a else vista)()
