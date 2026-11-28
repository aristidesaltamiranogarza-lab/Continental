# blender/colonos_kit_exporta.py — Colonos fase B (calidad Media): exporta las 7 losetas del kit (colonos_kit.py) a modelos/colonos/kit.glb.
# Cada loseta en el origen (radio 1, punta arriba), una malla por terreno con un solo material: el color de cada material pasa a color de vértice.
# Nombres: co_bosque, co_cerro, co_pasto, co_campo, co_monte, co_desierto, co_oro. Extra 'alto' = alto de la cima.
#   blender -b --factory-startup --python blender/colonos_kit_exporta.py                       -> sin hornear (colores planos)
#   blender -b --factory-startup --python blender/colonos_kit_exporta.py -- hornear [m=64]     -> AO por rayos (CPU, segundos) multiplicado al color
#   blender -b --factory-startup --python blender/colonos_kit_exporta.py -- prueba [m=8]       -> igual con pocas muestras y SIN escribir el GLB (solo revisa que corre)
# Después de exportar: node glb_cuantizar.js modelos/colonos/kit.glb --normales   y subir V en c_colonos3d_glb.js.
import bpy, os, sys, random, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import colonos_kit as KIT

SAL = os.path.join(KIT.DIR, 'modelos', 'colonos', 'kit.glb')

def a_vertices(o, mu):
    me = o.data; ca = me.color_attributes.new('Col', 'FLOAT_COLOR', 'CORNER')
    cols = [tuple(KIT._bsdf(m).inputs['Base Color'].default_value) for m in me.materials]
    for p in me.polygons:
        c = cols[p.material_index]
        for li in p.loop_indices: ca.data[li].color = c
    me.color_attributes.active_color = ca; me.materials.clear(); me.materials.append(mu)

def material_unico():
    m = bpy.data.materials.new('co_kit'); b = KIT._bsdf(m); nt = m.node_tree
    vc = nt.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'Col'; nt.links.new(vc.outputs[0], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = .9; return m

def hornear_ao(o, muestras, dist=.25, osc=.5):
    # AO propio por esquina con rayos (BVH de mathutils, CPU, sin Cycles: su horneado a vértices se tapaba solo en estas caras planas).
    # Cada loseta sola sobre un piso al ras del agua; oclusión suave (pesa menos lo que está lejos); luego Col *= osc + (1-osc)*ao.
    import numpy as np
    from mathutils import Vector as V
    from mathutils.bvhtree import BVHTree
    me = o.data; vs = [v.co.copy() for v in me.vertices]; n0 = len(vs)
    vs += [V((-3, -3, -.02)), V((3, -3, -.02)), V((3, 3, -.02)), V((-3, 3, -.02))]
    bvh = BVHTree.FromPolygons(vs, [list(p.vertices) for p in me.polygons] + [[n0, n0 + 1, n0 + 2, n0 + 3]])
    rg = random.Random(1); D = []
    while len(D) < muestras:   # hemisferio con peso coseno, siempre las mismas direcciones
        u, w = rg.random(), rg.random(); r = math.sqrt(u); a = 2 * math.pi * w; D.append(V((r * math.cos(a), r * math.sin(a), math.sqrt(max(0, 1 - u)))))
    ao = np.ones(len(me.loops), np.float32)
    for p in me.polygons:
        nz = p.normal; q = nz.to_track_quat('Z', 'Y'); R = [q @ d for d in D]; cen = p.center
        for li in p.loop_indices:
            org = vs[me.loops[li].vertex_index].lerp(cen, .03) + nz * .002; s = 0.0
            for d in R:
                h = bvh.ray_cast(org, d, dist)
                if h[0] is not None: s += 1 - h[3] / dist
            ao[li] = 1 - s / len(R)
    ca = me.color_attributes['Col']; c = np.zeros(len(ca.data) * 4, np.float32); ca.data.foreach_get('color', c); c = c.reshape(-1, 4)
    c[:, :3] *= (osc + (1 - osc) * ao)[:, None]; ca.data.foreach_set('color', c.ravel())
    arr = [li for p in me.polygons if p.normal.z > .9 for li in p.loop_indices]
    print('AO', o.name, 'medio %.2f' % float(ao.mean()), 'arriba %.2f' % float(ao[arr].mean()) if arr else '')

def main():
    arg = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    horno = 'hornear' in arg or 'prueba' in arg; m = next((int(x[2:]) for x in arg if x.startswith('m=')), 48)
    if 'prueba' in arg and not any(x.startswith('m=') for x in arg): m = 1
    for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
    col = bpy.data.collections.new('kit'); bpy.context.scene.collection.children.link(col); mu = material_unico()
    for t in KIT.ALTO:
        M = KIT.Malla('co_' + t); KIT.bloque(M, (0, 0), t, random.Random(7)); KIT.ESCENA[t](M, (0, 0), KIT.ALTO[t], random.Random(sum(map(ord, t))))
        o = M.obj(col); a_vertices(o, mu); o['alto'] = KIT.ALTO[t]
        print('loseta', t, len(o.data.polygons), 'caras')
    if horno:
        for o in list(col.objects): hornear_ao(o, m)
    if 'prueba' in arg: print('prueba OK (no se escribió el GLB)'); return
    os.makedirs(os.path.dirname(SAL), exist_ok=True)
    bpy.ops.object.select_all(action='DESELECT')
    for o in col.objects: o.select_set(True)
    kw = dict(filepath=SAL, export_format='GLB', use_selection=True, export_extras=True, export_apply=True, export_texcoords=False, export_materials='EXPORT')
    for k, v in (('export_vertex_color', 'ACTIVE'), ('export_all_vertex_colors', False), ('export_colors', True)):
        try: bpy.ops.export_scene.gltf.get_rna_type().properties[k]; kw[k] = v
        except KeyError: pass
    bpy.ops.export_scene.gltf(**kw); print('exportado', SAL, os.path.getsize(SAL) // 1024, 'KB')

main()
