// c_colonos3d_tablero.js — CO3T: la mesa completa de Colonos horneada en Blender (blender/colonos_tablero.py → modelos/colonos/tablero_<forma>.glb):
// marco tallado que sigue la isla, agua con profundidad y espuma, puertos con muelle y barco, paño y canto. Cambia en su lugar el mar, el marco,
// los puertos y el paño de CO3K. La tasa y el ícono de cada puerto cambian por partida: van en una placa sobre la tablilla lisa (empty tasa_<orilla>).
// Formas: base (19 losetas) y grande (30). ?co=codigo lo apaga.
(function(){
if(typeof THREE==='undefined')return;
const V='2',OFF=/[?&]co=codigo\b/.test(location.search),P={};
// Navegantes: una por escenario (islas, islas6, niebla, niebla6) cuando esté horneada (NAV); si no, se queda el mar de código de CO3K
const NAV={islas:1,islas6:1,niebla:1,niebla6:1},forma=G=>(G.ex||[]).includes('nav')?(NAV[G.esc]?G.esc:null):G.hx.length>19?'grande':'base';
function baja(f){return P[f]||(P[f]=CGLB.cargador().then(Ld=>Ld.loadAsync('modelos/colonos/tablero_'+f+'.glb?v='+V)).then(gl=>gl.scene).catch(e=>{console.warn('Colonos tablero '+f+':',e);delete P[f];return null}))}
// IS: CO3K.isla (escalada por HS); M: CO3K.mesa; cb: cuando ya cambió (para redibujar)
function pon(IS,M,G,cb){if(OFF||!window.CGLB||!IS||!G||IS.tablero||!forma(G))return;IS.tablero=1;
 baja(forma(G)).then(sc=>{if(!IS.g.parent)return;if(!sc){IS.tbR=(IS.tbR||0)+1;if(IS.tbR<6)setTimeout(()=>{IS.tablero=0;pon(IS,M,G,cb)},2500*IS.tbR);return}   // no bajó: otra vez en un rato
 const g=sc.clone(true);
  g.traverse(o=>{if(!o.isMesh)return;o.receiveShadow=true;o.castShadow=/puertos|marco|canto/.test(o.name)});
  const pt={};(G.ports||[]).forEach(p=>pt[p.e]=p);
  g.traverse(o=>{const m=/^tasa_(\d+)/.exec(o.name);if(!m||!pt[m[1]]||window.CO3PU)return;
   const t=new THREE.Mesh(CO3T.GP||(CO3T.GP=new THREE.PlaneGeometry(.29,.121)),new THREE.MeshStandardMaterial({map:CO3K.tasa(pt[m[1]].r),roughness:.85}));t.position.z=.004;o.add(t)});
  meces(g);if(window.CO3W)CO3W.pon(g,G);IS.g.add(g);IS.tablero=g;[IS.agua,IS.marco,IS.det].forEach(o=>{if(o)o.visible=false});(IS.tasas||[]).forEach(s=>s.visible=false);
  if(M){if(M.canto)M.canto.visible=false;if(M.felt)M.felt.visible=false;if(M.tab)M.tab.material.color.set('#7A4B2A')}
  if(cb)cb()})}
// cada barco (casco, cubierta, vela y mástil) se balancea ±2° y sube/baja ±0.01 con su propia fase; el muelle no se mueve
const UT={value:0},BM=/^(co_)?tb_(casco|cubierta|vela|poste)$/;
function meces(g){g.updateMatrixWorld(true);const ms=[],W=new THREE.Vector3();g.traverse(o=>{if(o.isMesh&&o.material&&BM.test(o.material.name))ms.push(o)});
 const ca=ms.filter(o=>/tb_casco$/.test(o.material.name));if(!ca.length)return;const C=[];
 ca.forEach(o=>{const p=o.geometry.attributes.position;for(let i=0;i<p.count;i++){W.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);let c=C.find(c=>Math.hypot(c.x/c.n-W.x,c.z/c.n-W.z)<.45);if(!c)C.push(c={x:0,y:0,z:0,n:0});c.x+=W.x;c.y+=W.y;c.z+=W.z;c.n++}});
 C.forEach(c=>{c.x/=c.n;c.y/=c.n;c.z/=c.n});const Gi=g.matrixWorld.clone().invert(),gs=new THREE.Vector3().setFromMatrixScale(g.matrixWorld).y||1;g.userData.bc=C.map(c=>new THREE.Vector3(c.x,c.y,c.z).applyMatrix4(Gi));
 ms.forEach(o=>{const p=o.geometry.attributes.position,a=new Float32Array(p.count*4),I=o.matrixWorld.clone().invert(),L=new THREE.Vector3(),r=/tb_poste$/.test(o.material.name)?.035:.34;let n=0;
  for(let i=0;i<p.count;i++){W.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);let b=-1,dm=r;C.forEach((c,j)=>{const d=Math.hypot(c.x-W.x,c.z-W.z);if(d<dm){dm=d;b=j}});if(b<0)continue;
   L.set(C[b].x,C[b].y,C[b].z).applyMatrix4(I);a.set([L.x,L.y,L.z,1+b],i*4);n++}
  if(!n)return;o.geometry=o.geometry.clone();o.geometry.setAttribute('aBc',new THREE.BufferAttribute(a,4));
  const sc=new THREE.Vector3().setFromMatrixScale(o.matrixWorld).y||1,m=o.material.clone();m.onBeforeCompile=sh=>{sh.uniforms.uT=UT;sh.uniforms.uA={value:.01/sc};sh.uniforms.uOla=window.CO3W?CO3W.UO:{value:[...Array(12)].map(()=>new THREE.Vector3())};sh.uniforms.uK={value:gs/sc};
   sh.vertexShader='attribute vec4 aBc;uniform float uT,uA,uK;uniform vec3 uOla[12];\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nif(aBc.w>.5){float f=aBc.w*2.17,r=.035*sin(uT*1.3+f),q=.02*sin(uT*.9+f*1.7);vec3 d=transformed-aBc.xyz;d.yz=mat2(cos(r),sin(r),-sin(r),cos(r))*d.yz;d.xy=mat2(cos(q),sin(q),-sin(q),cos(q))*d.xy;vec3 wo=uOla[int(aBc.w+.5)-1];d.y+=wo.y*d.x+wo.z*d.z;transformed=aBc.xyz+d;transformed.y+=wo.x*uK;transformed.y+=uA*sin(uT*1.1+f*.8);}')};
  m.customProgramCacheKey=()=>'coBarco';o.material=m})}
const RMo=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
function paso(now){if(!RMo())UT.value=now/1000;if(window.CO3W)CO3W.paso(now);if(window.CO3V)CO3V.paso(now);if(window.CO3L)CO3L.paso(now)}
window.CO3T={pon,baja,paso};
})();
