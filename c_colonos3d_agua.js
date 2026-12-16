// c_colonos3d_agua.js — CO3W: agua viva sobre el mar horneado de CO3T (U1 de COLONOS_ULTRA.md). Sin texturas nuevas: la distancia a la costa
// sale de COLD.geo (mismo contorno que blender/colonos_tablero/forma.js) en una textura chica. Alto: ondas finas (solo luz). Ultra: además espuma
// que rompe en la orilla, oleaje (malla subdividida al entrar), barcos que siguen la ola (uOla en el shader de CO3T) y anillos en los muelles.
// ?u=noagua lo apaga. CO3W.pon(g,G) lo llama CO3T al poner el tablero; CO3W.paso(now) en cada cuadro.
(function(){
if(typeof THREE==='undefined')return;
const OFF=/[?&]u=[^&]*noagua/.test(location.search),RMo=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const U={uT:{value:0},uR:{value:0},uE:{value:0},uW:{value:0},uD:{value:null},uB:{value:new THREE.Vector3()}},UO={value:[...Array(12)].map(()=>new THREE.Vector3())};
// ondas (unidades del tablero: loseta de radio 1). Las mismas en GLSL y en JS (barcos)
const OD=[[.8,.6],[-.42,.91],[.97,-.24]],OL=[1.3,.85,.55],OA=[.009,.006,.004],OS=[1.5,1.9,2.4],OQ=.5;
const GL=`uniform float uT,uR,uE,uW;uniform sampler2D uD;uniform vec3 uB;
float wDA(vec2 p){return texture2D(uD,(p-uB.xy)*uB.z).r*1.25-.25;}
float wEn(float d){return smoothstep(.03,.22,d)*(1.-smoothstep(.6,.78,d));}
vec4 wOl(vec2 p,float t){vec4 r=vec4(0);${OD.map((d,i)=>{const k=(2*Math.PI/OL[i]).toFixed(4);return `{vec2 D=vec2(${d[0]},${d[1]});float f=${k}*dot(D,p)-${OS[i].toFixed(3)}*t;r.x+=${OA[i]}*sin(f);r.yz+=${OA[i]}*${k}*D*cos(f);r.w+=${(OQ*OA[i]).toFixed(5)}*cos(f);}`}).join('')}return r;}
float wH(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float wN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(wH(i),wH(i+vec2(1,0)),f.x),mix(wH(i+vec2(0,1)),wH(i+1.),f.x),f.y);}
vec2 wG(vec2 p){float h=wN(p);return vec2(wN(p+vec2(.06,0))-h,wN(p+vec2(0,.06))-h)/.06;}
varying vec2 vWP;varying vec3 vWX,vWZ;
`;
function ola(x,z,t,e){let h=0,sx=0,sz=0;for(let i=0;i<3;i++){const k=2*Math.PI/OL[i],f=k*(OD[i][0]*x+OD[i][1]*z)-OS[i]*t;h+=OA[i]*Math.sin(f);const c=OA[i]*k*Math.cos(f);sx+=c*OD[i][0];sz+=c*OD[i][1]}return[h*e,sx*e,sz*e]}
const en=d=>{const s=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};return s(.03,.22,d)*(1-s(.6,.78,d))};
// costa como forma.js: orillas de g.coast encadenadas, centradas en la caja de la isla → (x,z) del tablero
function costa(G){if((G.ex||[]).includes('nav')&&COLD.costas){const g=COLD.geo(G.hx),xs=g.V.map(v=>v.x),ys=g.V.map(v=>v.y),c=[(Math.min(...xs)+Math.max(...xs))/2,(Math.min(...ys)+Math.max(...ys))/2];
  return COLD.costas(G.hx).map(L=>L.map(v=>[g.V[v].x-c[0],g.V[v].y-c[1]]))}   // Navegantes: un lazo por isla
 const g=COLD.geo(G.hx),xs=g.V.map(v=>v.x),ys=g.V.map(v=>v.y),c=[(Math.min(...xs)+Math.max(...xs))/2,(Math.min(...ys)+Math.max(...ys))/2];
 const ce=g.coast.map(x=>g.E[x.e].v.slice()),L=[ce[0][0],ce[0][1]],us=new Set([0]);
 while(us.size<ce.length){const l=L[L.length-1],i=ce.findIndex((v,j)=>!us.has(j)&&v.includes(l));if(i<0)break;us.add(i);const n=ce[i][0]==l?ce[i][1]:ce[i][0];if(n===L[0])break;L.push(n)}
 return L.map(v=>[g.V[v].x-c[0],g.V[v].y-c[1]])}
const dist=(C,x,z)=>Array.isArray(C[0][0])?C.reduce((m,L)=>Math.min(m,dist1(L,x,z)),1e9):dist1(C,x,z);   // varias islas: la más cercana
function dist1(C,x,z){let m=1e9,dn=false;for(let i=0,n=C.length;i<n;i++){const a=C[i],b=C[(i+1)%n],ex=b[0]-a[0],ez=b[1]-a[1],px=x-a[0],pz=z-a[1];
  const t=Math.min(1,Math.max(0,(px*ex+pz*ez)/(ex*ex+ez*ez))),dx=px-t*ex,dz=pz-t*ez;m=Math.min(m,dx*dx+dz*dz);
  if((a[1]>z)!==(b[1]>z)&&x<ex*(z-a[1])/(ez||1e-12)+a[0])dn=!dn}return dn?-Math.sqrt(m):Math.sqrt(m)}
function textura(C,mn,W){const N=256,a=new Uint8Array(N*N*4);for(let j=0;j<N;j++)for(let i=0;i<N;i++){const d=dist(C,mn.x+(i+.5)/N*W,mn.z+(j+.5)/N*W),o=(j*N+i)*4;
  a[o]=Math.round(Math.min(1,Math.max(0,(d+.25)/1.25))*255);a[o+3]=255}
 const t=new THREE.DataTexture(a,N,N);t.magFilter=t.minFilter=THREE.LinearFilter;t.needsUpdate=true;return t}
// partir cada triángulo en 4 (solo al entrar a Ultra)
function parte(ge){const ix=ge.index?ge.index.array:[...Array(ge.attributes.position.count).keys()],at=ge.attributes,ks=Object.keys(at),M=new Map(),V={},out=[];
 ks.forEach(k=>V[k]=Array.from(at[k].array));let n=at.position.count;
 const mid=(a,b)=>{const key=a<b?a+'_'+b:b+'_'+a;let m=M.get(key);if(m!==undefined)return m;m=n++;ks.forEach(k=>{const s=at[k].itemSize;for(let c=0;c<s;c++)V[k].push((V[k][a*s+c]+V[k][b*s+c])/2)});M.set(key,m);return m};
 for(let i=0;i<ix.length;i+=3){const a=ix[i],b=ix[i+1],c=ix[i+2],ab=mid(a,b),bc=mid(b,c),ca=mid(c,a);out.push(a,ab,ca,ab,b,bc,ca,bc,c,ab,bc,ca)}
 const g=new THREE.BufferGeometry();ks.forEach(k=>g.setAttribute(k,new THREE.Float32BufferAttribute(V[k],at[k].itemSize)));g.setIndex(out);g.computeBoundingSphere();return g}
let S=null;
function pon(g,G){if(OFF||!window.COLD||!G||!G.hx)return;let ag=null;g.traverse(o=>{if(o.isMesh&&o.material&&/tb_agua/.test(o.material.name+o.name))ag=ag||o});if(!ag)return;
 const bb=new THREE.Box3().setFromBufferAttribute(ag.geometry.attributes.position),W=Math.max(bb.max.x-bb.min.x,bb.max.z-bb.min.z),C=costa(G);
 U.uD.value=textura(C,bb.min,W);U.uB.value.set(bb.min.x,bb.min.z,1/W);
 const m=ag.material.clone();m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,U);
  sh.vertexShader=GL+sh.vertexShader.replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nvWP=position.xz;vec4 wO=wOl(position.xz,uT)*(uW*wEn(wDA(position.xz)));objectNormal=normalize(vec3(-wO.y,1.,-wO.z));')
   .replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.y+=wO.x;\nvWX=normalize((modelViewMatrix*vec4(1,0,0,0)).xyz);vWZ=normalize((modelViewMatrix*vec4(0,0,1,0)).xyz);');
  sh.fragmentShader=GL+sh.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
if(uE>0.){float d=wDA(vWP),n=wN(vWP*7.+vec2(uT*.05,0.)),n2=wN(vWP*2.3-uT*.03),s=d+sin(uT*.8-d*14.+n2*4.)*.05;
 float es=(1.-smoothstep(.07,.2,s))*smoothstep(-.03,.02,d)*(.55+.45*n);
 float u=fract(uT*.2+n2*.8),dl=.06+.34*(1.-u),li=max(0.,1.-abs(d-dl)/.03)*smoothstep(0.,.25,u)*(1.-smoothstep(.7,1.,u))*smoothstep(.35,.65,n);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.84,.92,.9),uE*min(1.,max(es,li*.75))*.85);}`)
   .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
if(uR>0.){vec2 q=wG(vWP*9.+vec2(uT*.11,uT*.07))*.6+wG(vWP*15.-vec2(uT*.09,-uT*.05))*.4;normal=normalize(normal-(vWX*q.x+vWZ*q.y)*uR*.22*smoothstep(-.02,.05,wDA(vWP)));}`)};
 m.customProgramCacheKey=()=>'coAgua';ag.material=m;
 const bc=(g.userData.bc||[]).map(c=>({x:c.x,z:c.z,y:c.y,e:Math.max(.35,en(dist(C,c.x,c.z)))}));
 const RG=new THREE.RingGeometry(.88,1,40).rotateX(-Math.PI/2),an=bc.map((c,i)=>{const r=new THREE.Mesh(RG,new THREE.MeshBasicMaterial({color:'#e8f4f0',transparent:true,opacity:0,depthWrite:false}));
  r.position.set(c.x,bb.max.y+.003,c.z);r.visible=false;r.renderOrder=2;g.add(r);return{r,f:i*.37}});
 S={ag,m,g0:ag.geometry,g1:null,bc,an,rough:m.roughness};nivel()}
function nivel(){if(!S)return;const c=window.coCal?coCal():'alto',ul=!!(window.coUltra&&coUltra()),al=c!=='medio'&&c!=='2d';
 U.uR.value=al?1:0;U.uE.value=ul?1:0;U.uW.value=ul?1:0;S.m.roughness=al?Math.max(S.rough,.5):S.rough;
 if(ul&&!S.g1)S.g1=parte(S.g0);S.ag.geometry=ul?S.g1:S.g0;S.an.forEach(a=>a.r.visible=ul);if(!ul)UO.value.forEach(v=>v.set(0,0,0))}
addEventListener('co-cal',nivel);
function paso(now){if(!S||RMo())return;const t=now/1000;U.uT.value=t;if(!U.uW.value)return;
 S.bc.forEach((c,i)=>{if(i<12){const o=ola(c.x,c.z,t,c.e);UO.value[i].set(o[0],o[1],o[2])}});
 S.an.forEach(a=>{const u=((t/3.1+a.f)%1);a.r.scale.setScalar(.14+.26*u);a.r.material.opacity=.32*Math.sin(Math.PI*u)*(1-u)})}
window.CO3W={pon,paso,nivel,UO,U,s:()=>S};
})();
