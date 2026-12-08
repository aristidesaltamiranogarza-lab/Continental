# blender/merida_piezas.py — casas, hoteles, hacienda/rascacielos (regla hac) y banco de Mérida en Venta (MERIDA_PRO.md M2). Bajo polígono, un solo material
# con color por vértice (el juego usa una malla y un material por tipo: una llamada de dibujo por pieza). Medidas en unidades
# del tablero (casilla ~1). Frente hacia -Y, base en z=0, origen al centro.
#   blender -b --factory-startup --python blender/merida_piezas.py -- vista [png]   (hoja de revisión)
#   blender -b --factory-startup --python blender/merida_piezas.py -- exportar      (modelos/merida/piezas.glb)
import bpy, bmesh, math, os, sys
from mathutils import Vector

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PI = math.pi
def hx(h): h = h.lstrip('#'); return tuple((int(h[i:i + 2], 16) / 255) ** 2.2 for i in (0, 2, 4))
C = {'verde': hx('2e9e57'), 'verde_o': hx('1d6e3c'), 'rojo': hx('c62828'), 'rojo_o': hx('8e1b1b'), 'crema': hx('fff3e0'),
     'piedra': hx('b9ad9a'), 'puerta': hx('5a3a22'), 'oscuro': hx('1c1410'), 'postigo': hx('245b3a'), 'madera': hx('7a4f2e'),
     'b1': hx('f2efe4'), 'b5': hx('f4b6c2'), 'b10': hx('f7dc6f'), 'b20': hx('a8d5a2'), 'b50': hx('9ec9e8'), 'b100': hx('f5b77a'), 'faja': hx('e9e2cf'),
     'ocre': hx('d99a2b'), 'ocre_o': hx('a86f17'), 'ladrillo': hx('9c4a2c'), 'torre': hx('3d5670'), 'torre_o': hx('2a3d52'), 'vidrio': hx('a9d0ea'), 'metal': hx('c9ccd1')}
PARTES = []

def _pon(bm, col):
    me = bpy.data.meshes.new('p'); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new('p', me); bpy.context.scene.collection.objects.link(o); o['col'] = col; PARTES.append(o); return o
def caja(sx, sy, sz, x=0, y=0, z=0, col='crema', bev=0.0):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=(sx, sy, sz), verts=bm.verts); bmesh.ops.translate(bm, vec=(x, y, z + sz / 2), verts=bm.verts)
    if bev > 0: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bev, segments=1, affect='EDGES')
    return _pon(bm, col)
def placa(pts, y, t, col):
    """polígono (x,z) en el plano del frente, en y, con grosor t hacia +y (hacia el muro)"""
    bm = bmesh.new(); vs = [bm.verts.new((p[0], y, p[1])) for p in pts]; f = bm.faces.new(vs)
    r = bmesh.ops.extrude_face_region(bm, geom=[f]); nv = [e for e in r['geom'] if isinstance(e, bmesh.types.BMVert)]
    bmesh.ops.translate(bm, vec=(0, t, 0), verts=nv); bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    return _pon(bm, col)
def arco(x, z0, w, h, n=8):
    """silueta de vano con medio punto: base en z0, alto total h"""
    r = w / 2; zc = z0 + h - r
    return [(x - r, z0), (x + r, z0)] + [(x + r * math.cos(a), zc + r * math.sin(a)) for a in [PI * i / n for i in range(n + 1)]]
def ventana(x, z, w, h, yf, col_p='postigo'):
    placa([(x - w / 2 - .006, z - .006), (x + w / 2 + .006, z - .006), (x + w / 2 + .006, z + h + .006), (x - w / 2 - .006, z + h + .006)], yf - .003, .004, 'crema')
    placa([(x - w / 2, z), (x + w / 2, z), (x + w / 2, z + h), (x - w / 2, z + h)], yf - .005, .003, col_p)
    placa([(x - .0015, z), (x + .0015, z), (x + .0015, z + h), (x - .0015, z + h)], yf - .0062, .002, 'oscuro')

def casa():
    W, D, H = .15, .15, .115; yf = -D / 2
    caja(W + .008, D + .008, .018, col='piedra', bev=.002)
    caja(W, D, H, col='verde')
    caja(W + .014, D + .014, .01, z=H, col='crema', bev=.002)
    caja(W, D, .02, z=H + .01, col='verde_o')
    # remate yucateco al frente: base recta y copete curvo con dos escalones
    z0 = H + .01; pts = [(-.06, z0), (.06, z0), (.06, z0 + .03), (.04, z0 + .03)]
    pts += [(.04 * math.cos(a), z0 + .03 + .022 * math.sin(a)) for a in [PI * i / 8 for i in range(1, 8)]]
    pts += [(-.04, z0 + .03), (-.06, z0 + .03)]
    placa(pts, yf - .006, .012, 'crema')
    placa([(-.026, z0 + .03), (.026, z0 + .03)] + [(.018 * math.cos(a), z0 + .03 + .012 * math.sin(a)) for a in [PI * i / 6 for i in range(1, 6)]], yf - .008, .004, 'verde')
    # puerta de medio punto con marco y dos ventanas con postigos
    placa(arco(0, .018, .05, .082), yf - .003, .004, 'crema')
    placa(arco(0, .018, .038, .074), yf - .005, .003, 'puerta')
    for s in (-1, 1): ventana(s * .049, .045, .024, .042, yf)

def hotel():
    W, D, H = .36, .17, .18; yf = -D / 2
    caja(W + .01, D + .01, .02, col='piedra', bev=.002)
    caja(W, D, H, col='rojo')
    caja(W + .01, D + .01, .008, z=.09, col='crema', bev=.0015)
    caja(W + .016, D + .016, .012, z=H, col='crema', bev=.002)
    caja(W, D, .024, z=H + .012, col='rojo_o')
    # portal de tres arcos abajo (fondo crema y vanos oscuros)
    placa([(-W / 2 + .01, .02), (W / 2 - .01, .02), (W / 2 - .01, .088), (-W / 2 + .01, .088)], yf - .004, .005, 'crema')
    for x in (-.11, 0, .11):
        placa(arco(x, .02, .07, .062), yf - .006, .003, 'oscuro')
    # arriba: ventanas con balcón
    for x in (-.11, 0, .11):
        ventana(x, .11, .036, .05, yf)
        caja(.05, .016, .005, x=x, y=yf - .008, z=.105, col='oscuro')
    # remate central y pináculos en las esquinas
    z0 = H + .012
    placa([(-.07, z0), (.07, z0), (.07, z0 + .03), (.05, z0 + .03)] + [(.05 * math.cos(a), z0 + .03 + .026 * math.sin(a)) for a in [PI * i / 8 for i in range(1, 8)]] + [(-.05, z0 + .03), (-.07, z0 + .03)], yf - .007, .012, 'crema')
    for sx in (-1, 1):
        for sy in (-1, 1): caja(.02, .02, .03, x=sx * (W / 2 - .002), y=sy * (D / 2 - .002), z=z0, col='crema', bev=.003)

def hacienda():
    """Mérida (regla hac): casa principal de hacienda henequenera, ocre con portal de cinco arcos, espadaña y chimenea de la casa de máquinas"""
    W, D, H = .42, .2, .19; yf = -D / 2
    caja(W + .014, D + .014, .022, col='piedra', bev=.003)
    caja(W, D, H, col='ocre')
    caja(W + .012, D + .012, .012, z=H, col='crema', bev=.002)
    caja(W, D, .02, z=H + .012, col='ocre_o')
    # portal: cinco arcos altos sobre pilares (vano oscuro, marco crema)
    placa([(-W / 2 + .012, .022), (W / 2 - .012, .022), (W / 2 - .012, .15), (-W / 2 + .012, .15)], yf - .004, .005, 'crema')
    for x in (-.152, -.076, 0, .076, .152):
        placa(arco(x, .022, .058, .118), yf - .006, .003, 'oscuro')
    # espadaña al centro: frente con escalones curvos y hueco de campana
    z0 = H + .012
    pts = [(-.1, z0), (.1, z0), (.1, z0 + .02), (.07, z0 + .02)] + [(.07 * math.cos(a), z0 + .02 + .05 * math.sin(a)) for a in [PI * i / 10 for i in range(1, 10)]] + [(-.07, z0 + .02), (-.1, z0 + .02)]
    placa(pts, yf - .007, .014, 'crema')
    placa(arco(0, z0 + .022, .026, .04, 6), yf - .009, .004, 'oscuro')
    caja(.012, .012, .014, x=0, y=yf + .001, z=z0 + .07, col='crema', bev=.003)
    # chimenea de ladrillo atrás a un lado, con remate claro
    caja(.05, .05, .4, x=W / 2 - .05, y=D / 2 - .01, col='ladrillo', bev=.003)
    caja(.062, .062, .016, x=W / 2 - .05, y=D / 2 - .01, z=.4, col='crema', bev=.002)

def rascacielos():
    """Clásica (regla hac): torre escalonada de vidrio sobre base roja de hotel"""
    caja(.27, .21, .022, col='piedra', bev=.003)
    caja(.25, .19, .1, col='rojo')
    caja(.26, .2, .01, z=.1, col='crema', bev=.002)
    def cuerpo(w, d, z, h, n):
        caja(w, d, h, z=z, col='torre')
        for i in range(n): caja(w + .004, d + .004, .014, z=z + .012 + i * (h - .02) / n, col='vidrio')
        caja(w + .01, d + .01, .008, z=z + h, col='torre_o', bev=.0015)
    cuerpo(.2, .16, .11, .2, 6)
    cuerpo(.15, .12, .318, .13, 4)
    cuerpo(.1, .08, .456, .08, 2)
    caja(.012, .012, .1, z=.544, col='metal', bev=.003)
    # entrada al frente
    placa([(-.04, .022), (.04, .022), (.04, .085), (-.04, .085)], -.095 - .004, .004, 'oscuro')

def banco():
    caja(.64, .38, .022, col='madera', bev=.006)
    caja(.6, .34, .006, z=.022, col='verde_o')
    ks = ['b1', 'b5', 'b10', 'b20', 'b50', 'b100']
    for i, k in enumerate(ks):
        x = -.25 + i * .1
        h = .022 + (i * 7 % 5) * .006
        caja(.088, .3, h, x=x, z=.028, col=k, bev=.002)
        caja(.09, .03, h + .002, x=x, z=.027, col='faja')

def unir(nombre):
    bpy.ops.object.select_all(action='DESELECT')
    for o in PARTES: o.select_set(True)
    bpy.context.view_layer.objects.active = PARTES[0]
    cols = [o['col'] for o in PARTES]
    for o, c in zip(PARTES, cols):
        me = o.data; at = me.color_attributes.new('Col', 'FLOAT_COLOR', 'CORNER')
        for d in at.data: d.color = (*C[c], 1)
    bpy.ops.object.join(); o = bpy.context.view_layer.objects.active; o.name = nombre; o.data.name = nombre
    me = o.data; bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bm.to_mesh(me); bm.free()
    me.color_attributes.active_color = me.color_attributes['Col']
    for p in me.polygons: p.use_smooth = False
    m = bpy.data.materials.get('P') or bpy.data.materials.new('P'); m.use_nodes = True
    nt = m.node_tree; b = next(x for x in nt.nodes if x.type == 'BSDF_PRINCIPLED'); b.inputs['Roughness'].default_value = .7
    if not any(n.type == 'VERTEX_COLOR' for n in nt.nodes):
        vc = nt.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'Col'; nt.links.new(vc.outputs[0], b.inputs['Base Color'])
    me.materials.clear(); me.materials.append(m)
    PARTES.clear(); return o

def armar():
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    out = []
    for f, n in ((casa, 'casa'), (hotel, 'hotel'), (hacienda, 'hacienda'), (rascacielos, 'rascacielos'), (banco, 'banco')): f(); out.append(unir(n))
    for o in out: print(n, o.name, 'tris', sum(len(p.vertices) - 2 for p in o.data.polygons))
    return out

def exportar():
    armar(); p = os.path.join(RAIZ, 'modelos', 'merida', 'piezas.glb')
    kw = dict(filepath=p, export_format='GLB', use_selection=False, export_apply=True, export_normals=True, export_materials='EXPORT', export_yup=True)
    for extra in ({'export_vertex_color': 'ACTIVE'}, {'export_colors': True}, {}):
        try: bpy.ops.export_scene.gltf(**kw, **extra); break
        except TypeError: continue
    print('exportado', p, os.path.getsize(p))

def vista(png):
    obs = armar(); xs = 0
    for o in obs: o.location.x = xs; xs += o.dimensions.x / 2 + .25 + (obs[obs.index(o) + 1].dimensions.x / 2 if o != obs[-1] else 0)
    sc = bpy.context.scene
    try: sc.render.engine = 'BLENDER_EEVEE_NEXT'
    except TypeError:
        try: sc.render.engine = 'BLENDER_EEVEE'
        except TypeError: pass
    sc.render.resolution_x, sc.render.resolution_y = 1400, 600
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
    bg = next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND'); bg.inputs[0].default_value = (.6, .62, .6, 1); bg.inputs[1].default_value = .8
    sun = bpy.data.objects.new('sol', bpy.data.lights.new('sol', 'SUN')); sun.data.energy = 3; sun.rotation_euler = (.9, 0, .6); sc.collection.objects.link(sun)
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
    cx = (obs[0].location.x + obs[-1].location.x) / 2; cam.data.type = 'ORTHO'; cam.data.ortho_scale = xs + .1
    cam.location = (cx + .0, -1.6, 1.0); d = Vector((cx, 0, .06)) - cam.location; cam.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    sc.render.filepath = png; bpy.ops.render.render(write_still=True); print('vista', png)

def iconos():
    # íconos 2D = las mismas piezas 3D vistas de frente (un poco desde arriba), fondo transparente → modelos/merida/ico_<pieza>.webp
    obs = {o.name: o for o in armar()}
    sc = bpy.context.scene
    for e in ('BLENDER_EEVEE_NEXT', 'BLENDER_EEVEE'):
        try: sc.render.engine = e; break
        except TypeError: pass
    sc.render.film_transparent = True
    try: sc.view_settings.view_transform = 'Standard'
    except TypeError: pass
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
    bg = next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND'); bg.inputs[0].default_value = (1, 1, 1, 1); bg.inputs[1].default_value = .9
    sun = bpy.data.objects.new('sol', bpy.data.lights.new('sol', 'SUN')); sun.data.energy = 2.6; sun.rotation_euler = (.85, 0, -.5); sc.collection.objects.link(sun)
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.type = 'ORTHO'
    fmts = [i.identifier for i in bpy.types.ImageFormatSettings.bl_rna.properties['file_format'].enum_items]
    sc.render.image_settings.file_format = 'WEBP' if 'WEBP' in fmts else 'PNG'; sc.render.image_settings.color_mode = 'RGBA'
    el = math.radians(12)
    for n in ('casa', 'hotel', 'hacienda', 'rascacielos'):
        for o in obs.values(): o.hide_render = o.name != n
        o = obs[n]; o.location = (0, 0, 0); bpy.context.view_layer.update()
        xs = [ (o.matrix_world @ Vector(c)) for c in o.bound_box ]
        x0, x1 = min(v.x for v in xs), max(v.x for v in xs); y0, y1 = min(v.y for v in xs), max(v.y for v in xs); z0, z1 = min(v.z for v in xs), max(v.z for v in xs)
        up = Vector((0, math.sin(el), math.cos(el))); us = [v.dot(up) for v in xs]; u0, u1 = min(us), max(us)
        wd = (x1 - x0) * 1.04; hp = (u1 - u0) * 1.04
        sc.render.resolution_x = 512; sc.render.resolution_y = max(64, round(512 * hp / wd)); cam.data.ortho_scale = max(wd, hp)
        d = Vector((0, -math.cos(el), math.sin(el))); c = Vector(((x0 + x1) / 2, 0, 0)) + up * ((u0 + u1) / 2)
        cam.location = c + d * 10; cam.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()
        p = os.path.join(RAIZ, 'modelos', 'merida', 'ico_' + n + ('.webp' if 'WEBP' in fmts else '.png'))
        sc.render.filepath = p; bpy.ops.render.render(write_still=True); print('icono', p, sc.render.resolution_y)

a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
if a and a[0] == 'exportar': exportar()
elif a and a[0] == 'iconos': iconos()
elif a and a[0] == 'vista': vista(a[1] if len(a) > 1 else os.path.join(RAIZ, 'blender', 'merida_piezas.png'))
