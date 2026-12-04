// Mérida en Venta: tablero horneado en Blender (MTAB; blender/merida_tablero.py). Marco de madera alrededor (marco.glb + marco.webp, igual
// para todos los tamaños), la oclusión de las ranuras entre casillas multiplicada sobre el dibujo del tablero (tablero_<n>_ao.webp: todas
// las calidades, no cuesta nada) y el relieve en normal (tablero_<n>_nor.webp: solo Alto y Ultra). Nombres, precios y colores los sigue
// pintando boardTex (cambian con el mapa). ?mtab=no lo apaga.
// MTAB.pon(THREE,SC,R,topMat,listo) · MTAB.ao(g,n) (dentro de boardTex) · MTAB.n(n) (cambio de mapa)
(function(){
const V='2',DIR='modelos/merida/',OFF=/[?&]mtab=no\b/.test(location.search),AO={},NOR={};
let T=null,SC=null,R=null,TM=null,LISTO=null,marco=null,nAct=0;
const alto=()=>!window.coCal||coCal()!=='medio';
function img(u){return new Promise((ok,no)=>{const i=new Image();i.decoding='async';i.onload=()=>ok(i);i.onerror=no;i.src=u})}
function pon(THREE,sc,r,topMat,listo){if(OFF||!window.CGLB||marco)return;T=THREE;SC=sc;R=r;TM=topMat;LISTO=listo;marco=1;
 Promise.all([CGLB.cargador().then(L=>L.loadAsync(DIR+'marco.glb?v='+V)),new T.TextureLoader().loadAsync(DIR+'marco.webp?v='+V)]).then(([gl,tx])=>{
  tx.colorSpace=T.SRGBColorSpace;tx.flipY=false;tx.anisotropy=Math.min(8,R.capabilities.getMaxAnisotropy());
  const m=new T.MeshStandardMaterial({map:tx,roughness:.55});marco=new T.Group();
  gl.scene.traverse(o=>{if(o.isMesh){const k=new T.Mesh(o.geometry,m);k.castShadow=k.receiveShadow=true;marco.add(k)}});SC.add(marco);if(LISTO)LISTO()})
  .catch(e=>{console.warn('Mérida: marco',e);marco=null})}
// oclusión: se carga una vez por tamaño; cuando llega, boardTex se vuelve a dibujar (LISTO)
function ao(g,n){if(OFF)return;nAct=n;const a=AO[n];if(a&&a.im){g.save();g.globalCompositeOperation='multiply';g.drawImage(a.im,0,0,g.canvas.width,g.canvas.height);g.restore();return}
 if(!a){AO[n]={};img(DIR+'tablero_'+n+'_ao.webp?v='+V).then(i=>{AO[n].im=i;if(LISTO&&nAct==n)LISTO(1)}).catch(e=>console.warn('Mérida: oclusión',e))}}
// relieve en normal (Alto y Ultra)
function n(N){if(OFF||!TM||!T)return;nAct=N;if(!alto()){if(TM.normalMap){TM.normalMap=null;TM.needsUpdate=true}return}
 const t=NOR[N];if(t&&t.isTexture){if(TM.normalMap!==t){TM.normalMap=t;TM.normalScale.set(1.4,1.4);TM.needsUpdate=true}return}
 if(!t){NOR[N]=1;new T.TextureLoader().loadAsync(DIR+'tablero_'+N+'_nor.webp?v='+V).then(x=>{x.anisotropy=Math.min(8,R.capabilities.getMaxAnisotropy());NOR[N]=x;if(nAct==N)n(N);if(LISTO)LISTO()}).catch(e=>console.warn('Mérida: relieve',e))}}
window.MTAB={pon,ao,n};
})();
