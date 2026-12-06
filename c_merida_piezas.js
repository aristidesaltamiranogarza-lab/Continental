// Mérida en Venta: piezas hechas en Blender (MPZ; blender/merida_piezas.py → modelos/merida/piezas.glb). Casa verde con remate
// yucateco, hotel colonial de arcos y el banco con sus pilas de billetes en el centro del tablero. Cada tipo es una malla con color
// por vértice y un solo material compartido (una llamada de dibujo por pieza). Mientras carga, c_merida3d.js usa sus primitivas.
// MPZ.m3(THREE,SC,R,CA,listo) · MPZ.casa(hotel) → Group|null · MPZ.hac() → Hacienda/Rascacielos|null · MPZ.cambia(grupo) · MPZ.at() → [x,y] del banco en pantalla · MPZ.pulso()
(function(){
let T=null,GEO=null,MAT=null,BK=null,SC=null,R=null,CA=null,pT=-1e9;
const BX=-.95,BZ=-.95,BY=.101,BS=1.45;
// sombra de contacto: mancha suave bajo cada pieza (en todas las calidades; asienta la pieza aunque la sombra real sea tenue)
let BT=null;const BG={};
function blob(sx,sz,op){if(!BT){const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);
  r.addColorStop(0,'rgba(0,0,0,1)');r.addColorStop(.45,'rgba(0,0,0,.6)');r.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=r;g.fillRect(0,0,64,64);BT=new T.CanvasTexture(c)}
 const m=new T.Mesh(BG.p||(BG.p=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2)),new T.MeshBasicMaterial({map:BT,color:0x1a0e05,transparent:true,opacity:op,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));
 m.scale.set(sx,1,sz);m.renderOrder=1;return m}
function malla(k){const m=new T.Mesh(GEO[k],MAT);m.castShadow=true;m.receiveShadow=k=='banco';return m}
const clasica=()=>{const G=typeof V!='undefined'&&V&&V.G;return !!(G&&G.o&&G.o.ed==='clasica')};   // Clásica: las primitivas de house() (c_merida3d.js)
function casa(hotel){if(!GEO||clasica())return null;const g=new T.Group();g.add(malla(hotel?'hotel':'casa'));const b=hotel?blob(.56,.34,.78):blob(.3,.3,.78);b.position.y=-.008;g.add(b);g.userData.hz=!!hotel;g.userData.glb=1;return g}
// nivel arriba del hotel (regla hac): Hacienda en Mérida, Rascacielos en la Clásica; en las dos ediciones
function hac(){if(!GEO||!GEO.hacienda)return null;const k=clasica()?'rascacielos':'hacienda',g=new T.Group();g.add(malla(k));const b=k=='hacienda'?blob(.64,.36,.78):blob(.4,.34,.78);b.position.y=-.008;g.add(b);g.userData.hz=true;g.userData.glb=1;g.userData.hac=1;return g}
// cambia en su lugar las casas de primitivas que ya estaban en el tablero
function cambia(dyn){if(!GEO||!dyn)return;dyn.children.forEach(o=>{if(o.userData.hac0){const q=hac();if(!q)return;o.userData.hac0=0;o.scale.setScalar(1);while(o.children.length)o.remove(o.children[0]);while(q.children.length)o.add(q.children[0]);o.userData.glb=1;return}if(clasica()||o.userData.hz==null||o.userData.glb)return;while(o.children.length)o.remove(o.children[0]);o.add(malla(o.userData.hz?'hotel':'casa'));const b=o.userData.hz?blob(.56,.34,.78):blob(.3,.3,.78);b.position.y=-.008;o.add(b);o.userData.glb=1})}
function banco(){if(BK||!GEO||!SC)return;BK=malla('banco');BK.position.set(BX,BY,BZ);BK.rotation.y=Math.PI/4;BK.scale.setScalar(BS);const b=blob(.85,.6,.7);b.position.y=.001;BK.add(b);SC.add(BK)}
function m3(THREE,sc,r,ca,listo){T=THREE;SC=sc;R=r;CA=ca;if(GEO){banco();return}if(!window.CGLB||m3.p)return;
 if(!BT)blob(1,1,0);m3.p=CGLB.cargador().then(L=>L.loadAsync('modelos/merida/piezas.glb?v=2')).then(gl=>{GEO={};gl.scene.traverse(o=>{if(o.isMesh){const k=o.name.replace(/\d+$/,'');o.geometry.clearGroups();GEO[k]=o.geometry}});
  MAT=new T.MeshStandardMaterial({vertexColors:true,roughness:.7});banco();if(listo)listo()}).catch(e=>console.warn('Mérida: piezas',e))}
function at(){if(!BK||!CA||!R)return null;const p=new T.Vector3(BX,BY+.05,BZ).project(CA),b=R.domElement.getBoundingClientRect();if(p.z>=1||!b.width)return null;
 return [b.left+(p.x+1)/2*b.width,b.top+(1-p.y)/2*b.height]}
// el banco brinca un poco cuando entra o sale un billete
function pulso(){pT=performance.now()}
function paso(now){if(!BK)return false;const u=(now-pT)/380;if(u>1){BK.scale.setScalar(BS);return false}const s=1+.08*Math.sin(u*Math.PI)*(1-u);BK.scale.set(s*BS,(1+(s-1)*1.6)*BS,s*BS);return true}
// fichas y dados: la mancha se queda en el tablero y se aclara y achica cuando la pieza brinca
const PIE=new Map();
function pie(list,y0,alto,tam){if(!T||!SC)return;list.forEach(o=>{if(!o)return;let b=PIE.get(o);if(!b){b=blob(tam,tam,.75);SC.add(b);PIE.set(o,b)}
 const h=Math.max(0,o.position.y-y0),u=Math.min(1,h/alto);b.visible=o.visible&&!!o.parent;b.position.set(o.position.x,.103,o.position.z);b.material.opacity=.75*(1-u)*(1-u);b.scale.set(tam*(1+.6*u),1,tam*(1+.6*u))})}
function quita(){PIE.forEach(b=>b.parent&&b.parent.remove(b));PIE.clear()}
window.MPZ={m3,casa,hac,cambia,at,pulso,paso,pie,quita};
})();
