// c_casa_mesacol.js — CMCOL: en la casa, la mesa de Colonos es la misma mesa rectangular de la partida (CO3K.mesa), a escala de la casa
// y girada como la pone FONDO (faDe), con la isla en miniatura encima (MINI). CMCOL.pon(t,G,TH,hit,a) → {chairs} o null.
// Cada silla trae userData.off (lugar respecto al centro de la mesa) y userData.ry (hacia dónde mira) para que el Mii se siente derecho.
(function(){
// tamaño del fieltro de la partida de 4 (c_colonos3d.js: hx, hz)
const HX=4.222,HZ=5.222;
function pon(t,G,TH,hit,a){if(!window.CO3K||!CO3K.mesa||!window.THREE)return null;
 const S=(window.MESA&&MESA.CASA_S)||2.74,M=CO3K.mesa(HX,HZ,4);M.escala(S);
 const W=new THREE.Group();W.scale.setScalar(1/S);W.rotation.y=a||0;W.position.y=TH+.07;W.add(M.g);G.add(W);
 M.g.traverse(o=>{if(o.isMesh)o.userData.hit=hit});
 W.updateMatrixWorld(true);G.updateMatrixWorld(true);const inv=new THREE.Matrix4().copy(G.matrixWorld).invert(),v=new THREE.Vector3();
 const chairs=M.sillas.slice(1).map(s=>{v.setFromMatrixPosition(s.matrixWorld).applyMatrix4(inv);s.userData.off=new THREE.Vector3(v.x,0,v.z);s.userData.ry=(a||0)+s.rotation.y;return s});
 return {chairs}}
window.CMCOL={pon};
})();
