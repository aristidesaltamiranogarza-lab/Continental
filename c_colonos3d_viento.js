// c_colonos3d_viento.js — CO3V: viento en la isla Alta (U2 de COLONOS_ULTRA.md). onBeforeCompile en una copia del material de las
// InstancedMesh de CO3A con pinos, árboles, trigo y matas: se dobla según la altura del vértice (aH, la base quieta), una ráfaga cruza
// la isla (fase = dot(posición de la instancia, dirección) − t) y aViento (por instancia) lo apaga en la loseta del ladrón.
// Solo Ultra; ?u=viento lo prende en Alto (para medir), ?u=noviento lo apaga. CO3A.pon llama CO3V.pon(IS); el cuadro, CO3V.paso(now).
(function(){
if(typeof THREE==='undefined')return;
const Q=location.search,OFF=/[?&]u=[^&]*noviento/.test(Q),ALTO=/[?&]u=([^&]*,)?viento\b/.test(Q),RMo=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const TIPO=[[/trigo/,.016],[/pino/,.009],[/arbol/,.007],[/mata|seco/,.004]];   // amplitud (unidades de loseta) por tipo: trigo más, pinos menos
const U={uT:{value:0},uV:{value:0},uD:{value:new THREE.Vector2(.8,.6)}};
const VS=`uniform float uT,uV,uA;uniform vec2 uD;attribute float aH,aViento;varying float vVG;
`,BV=`#include <begin_vertex>
vVG=0.;
#ifdef USE_INSTANCING
if(uV>0.){vec2 p=(instanceMatrix*vec4(0,0,0,1)).xz;float f=dot(p,uD)*2.1-uT*1.6,g=.5+.5*sin(f);g=g*g*g;
 float s=.3*sin(uT*2.3+p.x*4.1+p.y*3.3)+.08*sin(uT*7.+p.x*9.)+1.2*g;vec3 dl=transpose(mat3(instanceMatrix))*vec3(uD.x,0.,uD.y);
 transformed.xz+=normalize(dl.xz)*(uV*uA*aH*aH*aViento*s);vVG=g*aViento*(.4+.6*aH);}
#endif`;
const MAT=new Map();
function mat(m0,a){const k=m0.uuid+'|'+a;let m=MAT.get(k);if(m)return m;m=m0.clone();const uA={value:a},uC={value:a>=.012?1:0};   // uC: ola de color más claro con la ráfaga (trigo, U3.5)
 m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,U,{uA,uC});sh.vertexShader=VS+sh.vertexShader.replace('#include <begin_vertex>',BV);
  sh.fragmentShader='uniform float uC,uV;varying float vVG;\n'+sh.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb*=1.+uC*uV*vVG*.3;')};
 m.customProgramCacheKey=()=>'coViento';MAT.set(k,m);return m}
function alto(g){if(g.attributes.aH)return;g.computeBoundingBox();const p=g.attributes.position,y0=Math.max(0,g.boundingBox.min.y),dy=Math.max(1e-4,g.boundingBox.max.y-y0),h=new Float32Array(p.count);
 for(let i=0;i<p.count;i++)h[i]=Math.min(1,Math.max(0,(p.getY(i)-y0)/dy));g.setAttribute('aH',new THREE.BufferAttribute(h,1))}
let S=null;
function pon(IS){if(OFF||!IS||!IS.alto)return;const ms=[];
 IS.alto.forEach(m=>{const e=m.userData.e,nm=e.nm||'',t=TIPO.find(x=>x[0].test(nm));if(!t)return;alto(e.geo);m.material=mat(e.mat,t[1]);
  const a=new THREE.InstancedBufferAttribute(new Float32Array(m.count).fill(1),1);const g=new THREE.BufferGeometry();Object.keys(e.geo.attributes).forEach(k=>g.setAttribute(k,e.geo.attributes[k]));g.setIndex(e.geo.index);g.boundingSphere=e.geo.boundingSphere;m.geometry=g;m.geometry.setAttribute('aViento',a);ms.push(m)});
 S={IS,ms,rob:null,v:new Map()};nivel()}
function nivel(){U.uV.value=S&&!RMo()&&(window.coUltra&&coUltra()||ALTO&&window.coCal&&coCal()!=='medio')?1:0}
addEventListener('co-cal',nivel);
function paso(now){if(!S||!U.uV.value)return;const t=now/1000,dt=Math.min(.1,t-(S.t||t));S.t=t;U.uT.value=t;
 const T=S.IS.tierra;let mv=false;T.forEach(x=>{if(!x)return;const o=x.base<1?0:1,v=S.v.has(x)?S.v.get(x):o;if(v!==o){S.v.set(x,o>v?Math.min(o,v+dt*1.5):Math.max(o,v-dt*1.5));mv=true}else S.v.set(x,v)});
 if(!mv&&S.ok)return;S.ok=1;
 S.ms.forEach(m=>{const {e,Ts}=m.userData,n=e.L.length,a=m.geometry.attributes.aViento;Ts.forEach((x,i)=>{const v=S.v.get(x);for(let j=0;j<n;j++)a.array[i*n+j]=v});a.needsUpdate=true})}
window.CO3V={pon,paso,nivel,U,s:()=>S};
})();
