# Exporta las piezas nuevas (P3: poblado, ciudad y camino) al juego -> modelos/colonos/piezas.glb
#   blender.exe -b --factory-startup --python blender/colonos_piezas_exporta.py
# Cada pieza sale en dos mallas con color de vértice (color x AO horneado):
#   <tipo>_f: lo fijo (madera, cal, piedra, tejas oscuras) con su color;  <tipo>_j: lo del color del jugador en gris (AO x tono),
#   el juego (CO3P, c_colonos3d_piezas.js) le pone el color del jugador al material. Unidades: loseta de radio 1; poblado y ciudad ya en TAM['M'].
import bpy, os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import colonos_piezas as PZ
import colonos_casa as CASA
from colonos_kit import lin, PCOL

PIEDRA = '#8f8679'   # la piedra lleva textura en Blender; al juego va de un tono (el AO le da el relieve)
SAL = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'modelos', 'colonos', 'piezas.glb')

def _anota(f):   # cada material recuerda su color y tono para pasarlo al vértice
    def g(nom, hexa, mul=1.0, *a, **k):
        m = f(nom, hexa, mul, *a, **k); m['hex'] = hexa; m['mul'] = mul; return m
    return g
PZ.madera = _anota(PZ.madera); CASA.mate = _anota(CASA.mate)

def partes(nom, me, e):
    V = np.zeros(len(me.vertices) * 3); me.vertices.foreach_get('co', V); V = V.reshape(-1, 3) * e
    ca = me.color_attributes['ao']; A = np.zeros(len(ca.data) * 4); ca.data.foreach_get('color', A); A = A.reshape(-1, 4)[:, 0]
    out = []
    for jug in (False, True):
        vs, P, C, S = {}, [], [], []
        for p in me.polygons:
            m = me.materials[p.material_index] if me.materials else None
            hx = m.get('hex', PIEDRA) if m else PIEDRA; mul = m.get('mul', 1.0) if m else 1.0
            if (hx == PCOL[0]) != jug: continue
            base = np.ones(3) * mul if jug else np.array(lin(hx)[:3]) * mul
            idx = []
            for vi in p.vertices:
                if vi not in vs: vs[vi] = len(vs)
                idx.append(vs[vi]); C.append(np.minimum(1, base * A[vi]))
            P.append(idx); S.append(p.use_smooth)
        if not P: continue
        inv = sorted(vs, key=vs.get); m2 = bpy.data.meshes.new(nom + ('_j' if jug else '_f'))
        m2.from_pydata([tuple(V[i]) for i in inv], [], P); m2.polygons.foreach_set('use_smooth', S)
        col = m2.color_attributes.new('col', 'FLOAT_COLOR', 'CORNER')
        col.data.foreach_set('color', np.c_[np.array(C), np.ones(len(C))].ravel()); m2.color_attributes.active_color = col
        out.append(m2)
    return out

def main():
    for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
    sc = bpy.context.scene; PZ.JUEGO = True; e = PZ.TAM['M']
    pz = PZ.para_juego([0])
    b = (PZ.BORDE['poblado'] - PZ.MONTA) * e; L = 1 - 2 * b   # camino entre dos poblados (orilla a orilla); sin pieza en la punta queda un hueco chico
    mallas = [('poblado', pz[('poblado', 0)], e), ('ciudad', pz[('ciudad', 0)], e), ('camino', PZ.malla('camino', 0, 'M', L), 1)]
    for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
    mt = bpy.data.materials.new('pz'); mt.use_nodes = True
    bs = next(n for n in mt.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); bs.inputs['Roughness'].default_value = .78
    objs = []
    for nom, me, k in mallas:
        for m2 in partes(nom, me, k):
            m2.materials.append(mt); o = bpy.data.objects.new(m2.name, m2); sc.collection.objects.link(o); objs.append(o)
            print(m2.name, len(m2.polygons), 'caras')
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    kw = dict(filepath=SAL, export_format='GLB', use_selection=True, export_apply=True, export_materials='EXPORT')
    props = bpy.ops.export_scene.gltf.get_rna_type().properties
    for k, v in (('export_vertex_color', 'ACTIVE'), ('export_all_vertex_colors', False)):
        if k in props: kw[k] = v
    bpy.ops.export_scene.gltf(**kw); print('exportado', SAL, os.path.getsize(SAL) // 1024, 'KB')

if __name__ == '__main__': main()
