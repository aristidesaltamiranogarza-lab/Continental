// Mérida en Venta: piezas hechas en Blender (MPZ; blender/merida_piezas.py → modelos/merida/piezas.glb). Casa verde con remate
// yucateco, hotel colonial de arcos y el banco con sus pilas de billetes en el centro del tablero. Cada tipo es una malla con color
// por vértice y un solo material compartido (una llamada de dibujo por pieza). Mientras carga, c_merida3d.js usa sus primitivas.
// MPZ.m3(THREE,SC,R,CA,listo) · MPZ.casa(hotel) → Group|null · MPZ.cambia(grupo) · MPZ.at() → [x,y] del banco en pantalla · MPZ.pulso()
(function(){
let T=null,GEO=null,MAT=null,BK=null,SC=null,R=null,CA=null,pT=-1e9;
const BX=-.95,BZ=-.95,BY=.101,BS=1.45;
function malla(k){const m=new T.Mesh(GEO[k],MAT);m.castShadow=true;m.receiveShadow=k=='banco';return m}
function casa(hotel){if(!GEO)return null;const g=new T.Group();g.add(malla(hotel?'hotel':'casa'));g.userData.hz=!!hotel;g.userData.glb=1;return g}
// cambia en su lugar las casas de primitivas que ya estaban en el tablero
function cambia(dyn){if(!GEO||!dyn)return;dyn.children.forEach(o=>{if(o.userData.hz==null||o.userData.glb)return;while(o.children.length)o.remove(o.children[0]);o.add(malla(o.userData.hz?'hotel':'casa'));o.userData.glb=1})}
function banco(){if(BK||!GEO||!SC)return;BK=malla('banco');BK.position.set(BX,BY,BZ);BK.rotation.y=Math.PI/4;BK.scale.setScalar(BS);SC.add(BK)}
function m3(THREE,sc,r,ca,listo){T=THREE;SC=sc;R=r;CA=ca;if(GEO){banco();return}if(!window.CGLB||m3.p)return;
 m3.p=CGLB.cargador().then(L=>L.loadAsync('modelos/merida/piezas.glb?v=1')).then(gl=>{GEO={};gl.scene.traverse(o=>{if(o.isMesh){const k=o.name.replace(/\d+$/,'');o.geometry.clearGroups();GEO[k]=o.geometry}});
  MAT=new T.MeshStandardMaterial({vertexColors:true,roughness:.7});banco();if(listo)listo()}).catch(e=>console.warn('Mérida: piezas',e))}
function at(){if(!BK||!CA||!R)return null;const p=new T.Vector3(BX,BY+.05,BZ).project(CA),b=R.domElement.getBoundingClientRect();if(p.z>=1||!b.width)return null;
 return [b.left+(p.x+1)/2*b.width,b.top+(1-p.y)/2*b.height]}
// el banco brinca un poco cuando entra o sale un billete
function pulso(){pT=performance.now()}
function paso(now){if(!BK)return false;const u=(now-pT)/380;if(u>1){BK.scale.setScalar(BS);return false}const s=1+.08*Math.sin(u*Math.PI)*(1-u);BK.scale.set(s*BS,(1+(s-1)*1.6)*BS,s*BS);return true}
window.MPZ={m3,casa,cambia,at,pulso,paso};
})();
