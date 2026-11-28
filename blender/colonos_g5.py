# blender/colonos_g5.py — Colonos G5 (COLONOS_3D.md): de la loseta alta (colonos_gen.py, n=128 + esparcido) a una baja para el juego (calidad Alta).
# Baja = la misma loseta a n=26 (~4–5 mil triángulos, mismo relieve), UV propias: cima en planta (u 0–.866, v 0–1) y acantilado en una franja (u .885–.995).
# Se hornea de la alta a la baja (seleccionado→activo, Cycles, GPU si hay): color (DIFFUSE solo COLOR) × AO (con las piezas encima) y normales (tangente).
# Piezas (pinos, ovejas, rocas, mina, cerca…) NO se hornean al color: van al GLB como copias de la misma malla (el juego las hace InstancedMesh en G6).
# Salida por terreno: modelos/colonos/alto/<tipo>.glb (baja con textura WebP + normal, piezas), extras alto=REL.ALTO; vista de la textura en colonos_vista/g5_<tipo>.png.
#   blender -b --factory-startup --python blender/colonos_g5.py -- hornear [tipo=monte,pasto] [var=1,2,3] [res=1024] [m=128]   (PC: GPU)
#   blender -b --factory-startup --python blender/colonos_g5.py -- prueba [tipo=desierto]                          (laptop: res 128, 2 muestras, sale a colonos_vista/)
import bpy, os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import colonos_gen as GEN
REL, ESP = GEN.REL, GEN.ESP

NA, NB = 128, 26               # rejilla alta / baja
SAL = os.path.join(GEN.DIR, 'modelos', 'colonos', 'alto')
AO_DIST, AO_OSC = .2, .45      # alcance del AO y lo más oscuro
U_CIMA, U_ACA = (0, .866), (.885, .995)
TRIGO_K = 5                    # campo: el trigo completo se hornea a la textura; al GLB va 1 de cada TRIGO_K matas, ligeras (solo espigas; el completo pesaba 10 MB)

_trigo = GEN.ESP.PROPT.trigo
def trigo_ligero(nom, P, tono, alto, seed=1):   # guarda los puntos para armar después la versión del GLB
    trigo_ligero.args = (P, tono, alto, seed); return _trigo(nom, P, tono, alto, seed)
GEN.ESP.PROPT.trigo = trigo_ligero

def gpu(sc):
    try:
        pr = bpy.context.preferences.addons['cycles'].preferences
        for t in ('OPTIX', 'CUDA', 'HIP', 'ONEAPI', 'METAL'):
            try: pr.compute_device_type = t; pr.get_devices(); break
            except Exception: pass
        hay = False
        for d in pr.devices: d.use = d.type != 'CPU'; hay = hay or d.use
        sc.cycles.device = 'GPU' if hay else 'CPU'; print('dispositivo', sc.cycles.device, pr.compute_device_type)
    except Exception as e: print('gpu', e)

def uvs(o):
    # cima (triángulos) en planta; acantilado (cuadros, en orden alrededor) en una franja: v = vuelta, u = alto
    me = o.data; uv = me.uv_layers.new(name='UVMap'); zs = [v.co.z for v in me.vertices]; zmax = max(zs)
    quads = [p for p in me.polygons if len(p.vertices) == 4]; m = len(quads)
    for p in me.polygons:
        if len(p.vertices) == 3:
            for li in p.loop_indices:
                co = me.vertices[me.loops[li].vertex_index].co; uv.data[li].uv = ((co.x + .866) * .5, (co.y + 1) * .5)
    for k, p in enumerate(quads):
        for j, li in enumerate(p.loop_indices):   # orden: arriba k, abajo k, abajo k+1, arriba k+1
            co = me.vertices[me.loops[li].vertex_index].co
            u = U_ACA[0] + (U_ACA[1] - U_ACA[0]) * (co.z - GEN.FONDO) / (zmax - GEN.FONDO)
            uv.data[li].uv = (u, (k + (1 if j >= 2 else 0)) / m)

def imagen(nom, res, dato=False):
    im = bpy.data.images.get(nom) or bpy.data.images.new(nom, res, res, alpha=False, float_buffer=False)
    if dato: im.colorspace_settings.name = 'Non-Color'
    return im

def material_baja(tipo, col, nor):
    m = bpy.data.materials.new('g5_' + tipo); m.use_nodes = True; N = m.node_tree.nodes; Lk = m.node_tree.links.new
    b = next(x for x in N if x.type == 'BSDF_PRINCIPLED'); b.inputs['Roughness'].default_value = .95
    tc = N.new('ShaderNodeTexImage'); tc.image = col; Lk(tc.outputs['Color'], b.inputs['Base Color'])
    tn = N.new('ShaderNodeTexImage'); tn.image = nor; nm = N.new('ShaderNodeNormalMap'); Lk(tn.outputs['Color'], nm.inputs['Color']); Lk(nm.outputs['Normal'], b.inputs['Normal'])
    for k in ('Specular IOR Level', 'Specular'):
        if k in b.inputs: b.inputs[k].default_value = .2; break
    blanco = N.new('ShaderNodeTexImage'); blanco.name = 'g5_destino'   # el horneado escribe en el nodo activo
    N.active = blanco; return m, blanco

def hornear(alta, baja, destino, im, tipo_b, m, extra=(), **kw):
    sc = bpy.context.scene; sc.cycles.samples = m; destino.image = im
    for o in sc.objects: o.select_set(o in (alta, baja) or o in extra)
    bpy.context.view_layer.objects.active = baja
    bk = sc.render.bake; bk.use_selected_to_active = True; bk.cage_extrusion = .06; bk.max_ray_distance = .25; bk.margin = 6; bk.target = 'IMAGE_TEXTURES'
    bpy.ops.object.bake(type=tipo_b, use_selected_to_active=True, cage_extrusion=.06, max_ray_distance=.25, margin=6, **kw)

def una(tipo, var, res, m, salida, prueba):
    for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
    sc = bpy.context.scene; col = bpy.data.collections.new('g5_' + tipo); sc.collection.children.link(col); GEN.MAT.clear()
    alto = REL.ALTO.get(tipo, GEN.ORILLA)
    alta = GEN.loseta(tipo, var, NA, (0, 0), 'g5_alta_' + tipo); col.objects.link(alta)
    antes = set(bpy.data.objects); ESP.poblar(col, tipo, var, (0, 0), alto); piezas = [o for o in bpy.data.objects if o not in antes]
    baja = GEN.loseta(tipo, var, NB, (0, 0), tipo); col.objects.link(baja)
    for nm in ('Msk', 'Tin', 'Sur'):
        if nm in baja.data.color_attributes: baja.data.color_attributes.remove(baja.data.color_attributes[nm])
    uvs(baja); print(tipo, 'alta', len(alta.data.polygons), 'baja', sum(len(p.vertices) - 2 for p in baja.data.polygons), 'triángulos', 'piezas', len(piezas))
    for a in ('visible_camera', 'visible_diffuse', 'visible_glossy', 'visible_transmission', 'visible_volume_scatter', 'visible_shadow'):
        try: setattr(baja, a, False)   # la baja no tapa el AO de la alta
        except Exception: pass
    sc.render.engine = 'CYCLES'; gpu(sc); sc.world = sc.world or bpy.data.worlds.new('w'); sc.world.light_settings.distance = AO_DIST
    ic, ia, inn = imagen('g5c_' + tipo, res), imagen('g5a_' + tipo, res), imagen('g5n_' + tipo, res, True)
    mb, destino = material_baja(tipo, ic, inn); baja.data.materials.clear(); baja.data.materials.append(mb)
    tri = [o for o in piezas if o.name.startswith('esp_trigo')]   # el trigo también entra a color y normales (debajo de la versión rala)
    hornear(alta, baja, destino, ic, 'DIFFUSE', 1, tri, pass_filter={'COLOR'})
    hornear(alta, baja, destino, ia, 'AO', m)
    hornear(alta, baja, destino, inn, 'NORMAL', 1, tri, normal_space='TANGENT')
    for o in tri:   # al GLB, una de cada TRIGO_K matas
        P, tono, alto, seed = trigo_ligero.args; k = slice(None, None, TRIGO_K); viejo = o.data
        o.data = _trigo(o.name + '_l', P[k], tono[k], alto[k] * 1.15, seed, True); bpy.data.meshes.remove(viejo)
        print('trigo al GLB', len(P[k]), 'matas de', len(P))
    import numpy as np
    c = np.array(ic.pixels[:], np.float32).reshape(-1, 4); a = np.array(ia.pixels[:], np.float32).reshape(-1, 4)
    c[:, :3] *= AO_OSC + (1 - AO_OSC) * a[:, :1]; ic.pixels[:] = c.ravel(); ic.update()
    print(tipo, 'AO medio %.2f' % float(a[:, 0].mean()))
    mb.node_tree.nodes.remove(destino)
    for a_ in ('visible_camera', 'visible_diffuse', 'visible_glossy', 'visible_transmission', 'visible_volume_scatter', 'visible_shadow'):
        try: setattr(baja, a_, True)
        except Exception: pass
    nom = tipo + ('_%d' % var if var > 1 else '')   # G7: la variante 1 conserva el nombre de antes
    vista = os.path.join(GEN.OUT, 'g5_%s%s.png' % (nom, '_prueba' if prueba else '')); os.makedirs(GEN.OUT, exist_ok=True)
    ic.filepath_raw = vista; ic.file_format = 'PNG'; ic.save()
    baja['alto'] = alto; baja.location = (0, 0, 0)
    os.makedirs(salida, exist_ok=True); f = os.path.join(salida, nom + ('_prueba' if prueba else '') + '.glb')
    bpy.ops.object.select_all(action='DESELECT')
    for o in [baja] + piezas: o.select_set(True)
    kw = dict(filepath=f, export_format='GLB', use_selection=True, export_extras=True, export_apply=True, export_materials='EXPORT')
    props = bpy.ops.export_scene.gltf.get_rna_type().properties
    for k, v in (('export_image_format', 'WEBP'), ('export_vertex_color', 'ACTIVE'), ('export_gpu_instances', False)):
        if k in props: kw[k] = v
    bpy.ops.export_scene.gltf(**kw); print('exportado', f, os.path.getsize(f) // 1024, 'KB')

def main():
    arg = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    opt = dict(a.split('=', 1) for a in arg if '=' in a); prueba = 'prueba' in arg
    if not prueba and 'hornear' not in arg: print('uso: -- hornear|prueba [tipo=a,b] [var=1,2] [res=1024] [m=128]'); return
    tipos = opt['tipo'].split(',') if 'tipo' in opt else [t for t, v, n in GEN.PALETA]
    var = {t: v for t, v, n in GEN.PALETA}
    res = int(opt.get('res', 128 if prueba else 1024)); m = int(opt.get('m', 2 if prueba else 128))
    vs = [int(v) for v in opt['var'].split(',')] if 'var' in opt else None   # G7: var=1,2,3
    for t in tipos:
        for v in (vs or [var.get(t, 1)]):
            una(t, v, res, m, GEN.OUT if prueba else SAL, prueba)
            if not prueba: anota_var(t, v)

def anota_var(tipo, v):   # modelos/colonos/alto/var.json: cuántas variantes hay de cada tipo (CO3A la lee)
    import json
    f = os.path.join(SAL, 'var.json'); d = json.load(open(f)) if os.path.exists(f) else {}
    d[tipo] = max(d.get(tipo, 1), v); json.dump(d, open(f, 'w'), sort_keys=True)

if __name__ == '__main__': main()
