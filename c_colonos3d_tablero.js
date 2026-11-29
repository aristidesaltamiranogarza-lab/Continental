// c_colonos3d_tablero.js — CO3T: la mesa completa de Colonos horneada en Blender (blender/colonos_tablero.py → modelos/colonos/tablero_<forma>.glb):
// marco tallado que sigue la isla, agua con profundidad y espuma, puertos con muelle y barco, paño y canto. Cambia en su lugar el mar, el marco,
// los puertos y el paño de CO3K. La tasa y el ícono de cada puerto cambian por partida: van en una placa sobre la tablilla lisa (empty tasa_<orilla>).
// Formas: base (19 losetas) y grande (30). ?co=codigo lo apaga.
(function(){
if(typeof THREE==='undefined')return;
const V='2',OFF=/[?&]co=codigo\b/.test(location.search),P={};
const forma=G=>G.hx.length>19?'grande':'base';
function baja(f){return P[f]||(P[f]=CGLB.cargador().then(Ld=>Ld.loadAsync('modelos/colonos/tablero_'+f+'.glb?v='+V)).then(gl=>gl.scene).catch(e=>{console.warn('Colonos tablero '+f+':',e);return null}))}
// IS: CO3K.isla (escalada por HS); M: CO3K.mesa; cb: cuando ya cambió (para redibujar)
function pon(IS,M,G,cb){if(OFF||!window.CGLB||!IS||!G||IS.tablero)return;IS.tablero=1;
 baja(forma(G)).then(sc=>{if(!sc||!IS.g.parent)return;const g=sc.clone(true);
  g.traverse(o=>{if(!o.isMesh)return;o.receiveShadow=true;o.castShadow=/puertos|marco|canto/.test(o.name)});
  const pt={};(G.ports||[]).forEach(p=>pt[p.e]=p);
  g.traverse(o=>{const m=/^tasa_(\d+)/.exec(o.name);if(!m||!pt[m[1]]||window.CO3PU)return;
   const t=new THREE.Mesh(CO3T.GP||(CO3T.GP=new THREE.PlaneGeometry(.29,.121)),new THREE.MeshStandardMaterial({map:CO3K.tasa(pt[m[1]].r),roughness:.85}));t.position.z=.004;o.add(t)});
  IS.g.add(g);IS.tablero=g;[IS.agua,IS.marco,IS.det].forEach(o=>{if(o)o.visible=false});(IS.tasas||[]).forEach(s=>s.visible=false);
  if(M){if(M.canto)M.canto.visible=false;if(M.felt)M.felt.visible=false;if(M.tab)M.tab.material.color.set('#7A4B2A')}
  if(cb)cb()})}
window.CO3T={pon,baja};
})();
