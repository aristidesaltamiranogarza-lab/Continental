# blender/colonos_kit_exporta.py — Colonos fase B (calidad Media): exporta las 7 losetas del kit (colonos_kit.py) a modelos/colonos/kit.glb.
# Cada loseta en el origen (radio 1, punta arriba), una malla por terreno con un solo material: el color de cada material pasa a color de vértice.
# Sin hornear (ni AO). Nombres: co_bosque, co_cerro, co_pasto, co_campo, co_monte, co_desierto, co_oro. Extra 'alto' = alto de la cima.
#   blender -b --factory-startup --python blender/colonos_kit_exporta.py
import bpy, os, sys, random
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

def main():
    for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
    col = bpy.data.collections.new('kit'); bpy.context.scene.collection.children.link(col); mu = material_unico()
    for t in KIT.ALTO:
        M = KIT.Malla('co_' + t); KIT.bloque(M, (0, 0), t, random.Random(7)); KIT.ESCENA[t](M, (0, 0), KIT.ALTO[t], random.Random(sum(map(ord, t))))
        o = M.obj(col); a_vertices(o, mu); o['alto'] = KIT.ALTO[t]
        print('loseta', t, len(o.data.polygons), 'caras')
    os.makedirs(os.path.dirname(SAL), exist_ok=True)
    bpy.ops.object.select_all(action='DESELECT')
    for o in col.objects: o.select_set(True)
    kw = dict(filepath=SAL, export_format='GLB', use_selection=True, export_extras=True, export_apply=True, export_texcoords=False, export_materials='EXPORT')
    for k, v in (('export_vertex_color', 'ACTIVE'), ('export_all_vertex_colors', False), ('export_colors', True)):
        try: bpy.ops.export_scene.gltf.get_rna_type().properties[k]; kw[k] = v
        except KeyError: pass
    bpy.ops.export_scene.gltf(**kw); print('exportado', SAL, os.path.getsize(SAL) // 1024, 'KB')

main()
