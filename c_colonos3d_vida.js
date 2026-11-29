// c_colonos3d_vida.js — CO3L: vida en las losetas (U3 de COLONOS_ULTRA.md), solo Ultra. Ovejas de CO3A que pastan (matrices a 15 Hz),
// humo de ciudades, hornos y minas (Points, máx. 60, el viento de CO3V los inclina), 2 bandadas que rodean un bosque y cambian cada 20–30 s
// y calor del desierto (UV del material de la loseta). Todo en el espacio de IS.g (loseta de radio 1). ?u=novida lo apaga.
// CO3A.pon llama CO3L.pon(IS,G); el cuadro, CO3L.paso(now).
(function(){
if(typeof THREE==='undefined')return;
const OFF=/[?&]u=[^&]*novida/.test(location.search),RMo=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const UT={value:0},UH={value:0},rnd=(a,b)=>a+Math.random()*(b-a),M=new THREE.Matrix4(),M2=new THREE.Matrix4(),R=new THREE.Matrix4(),V=new THREE.Vector3(),Q=new THREE.Quaternion(),Y=new THREE.Vector3(0,1,0),SC=new THREE.Vector3(1,1,1);
let S=null;const vivo=()=>!OFF&&!RMo()&&!!(window.coUltra&&coUltra());
// ---- desierto: la textura ondula un poco (desplazar UV, no un efecto de pantalla)
const MD=new Map();
function calor(m){const e=m.userData.e;let k=MD.get(e.mat);if(!k){k=e.mat.clone();k.onBeforeCompile=sh=>{sh.uniforms.uT=UT;sh.uniforms.uH=UH;
  sh.fragmentShader='uniform float uT,uH;\n'+sh.fragmentShader.replace('#include <map_fragment>',`#ifdef USE_MAP
 vec2 hU=vMapUv+uH*vec2(sin(vMapUv.y*95.+uT*2.6)+.5*sin(vMapUv.x*41.-uT*1.7),cos(vMapUv.x*80.+uT*2.1))*.0011;diffuseColor*=texture2D(map,hU);
#endif`)};k.customProgramCacheKey=()=>'coCalor';MD.set(e.mat,k)}m.material=k}
// ---- ovejas
function ovejas(IS){const L=[];IS.alto.forEach(m=>{const e=m.userData.e;if(!/oveja/.test(e.nm||''))return;const n=e.L.length;
 m.userData.Ts.forEach((T,t)=>{for(let j=0;j<n;j++){const l=e.L[j].elements;L.push({m,t,j,T,b0:Math.atan2(-l[2],l[0]),x:0,z:0,tx:0,tz:0,y:0,ty:0,c:0,tc:0,esp:rnd(0,4)})}})});return L}
function oveja(o){const {m,t,j}=o,{e,R:Rs}=m.userData;o.T.g.updateMatrix();M2.multiplyMatrices(o.T.g.matrix,Rs[t]).multiply(M.makeTranslation(o.x,0,o.z)).multiply(e.L[j]);
 M2.multiply(M.makeRotationY(o.y)).multiply(M.makeRotationZ(-o.c));m.setMatrixAt(t*e.L.length+j,M2);m.instanceMatrix.needsUpdate=true}
function pasta(dt){S.ov.forEach(o=>{const dx=o.tx-o.x,dz=o.tz-o.z,d=Math.hypot(dx,dz);
 if(d>.004){let a=Math.atan2(-dz,dx)-o.b0-o.y;a=Math.atan2(Math.sin(a),Math.cos(a));o.y+=Math.sign(a)*Math.min(Math.abs(a),dt*2.2);o.tc=0;
  if(Math.abs(a)<.35){const v=Math.min(d,dt*.035);o.x+=dx/d*v;o.z+=dz/d*v}}
 else if((o.esp-=dt)<0){const r=rnd(.03,.1),a=rnd(0,6.28);o.tx=Math.cos(a)*r;o.tz=Math.sin(a)*r;o.esp=rnd(4,8)}else o.tc=o.esp>1?.28:0;
 o.c+=(o.tc-o.c)*Math.min(1,dt*3);oveja(o)})}
// ---- humo
const N=60,VSH=`uniform float uP;attribute float aS,aA;varying float vA;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;gl_PointSize=aS*uP/-mv.z;vA=aA;}`,
 FSH=`varying float vA;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(.86,.83,.78,(1.-smoothstep(.15,1.,d))*vA);}`;
function humo(IS){const g=new THREE.BufferGeometry(),P=new Float32Array(N*3),A=new Float32Array(N),Sz=new Float32Array(N);g.setAttribute('position',new THREE.BufferAttribute(P,3));
 g.setAttribute('aA',new THREE.BufferAttribute(A,1));g.setAttribute('aS',new THREE.BufferAttribute(Sz,1));
 const uP={value:600},mt=new THREE.ShaderMaterial({uniforms:{uP},vertexShader:VSH,fragmentShader:FSH,transparent:true,depthWrite:false}),p=new THREE.Points(g,mt);
 p.frustumCulled=false;p.renderOrder=3;p.onBeforeRender=(r,s,c)=>{IS.g.getWorldScale(V);uP.value=r.getDrawingBufferSize(new THREE.Vector2()).y/(2*Math.tan((c.fov||50)*Math.PI/360))*V.x};
 IS.g.add(p);return {p,P,A,Sz,q:[...Array(N)].map(()=>({v:0})),em:[],te:0}}
function fuentes(IS){const em=[],bb=new THREE.Box3();
 IS.alto.forEach(m=>{const e=m.userData.e;if(!/horno|mina/.test(e.nm||''))return;e.geo.computeBoundingBox();const b=e.geo.boundingBox,top=new THREE.Vector3((b.min.x+b.max.x)/2,b.max.y,(b.min.z+b.max.z)/2);
  for(let i=0;i<m.count;i++){m.getMatrixAt(i,M);em.push({p:top.clone().applyMatrix4(M),k:/mina/.test(e.nm)?.7:1})}});
 IS.g.updateMatrixWorld();(IS.g.parent?IS.g.parent.children:[]).forEach(o=>{if(o.userData&&o.userData.t==='u'&&o.visible){bb.setFromObject(o);const c=bb.getCenter(new THREE.Vector3());c.y=bb.max.y;c.x+=(bb.max.x-c.x)*.4;em.push({p:IS.g.worldToLocal(c),k:1.2})}});
 return em}
function sube(H,dt,t){if((H.te-=dt)<0){H.em=fuentes(S.IS);H.te=1}const em=H.em;if(em.length){const per=Math.max(.3,em.length*3.2/N);em.forEach(f=>{if((f.c=(f.c||rnd(0,per))-dt)<0){f.c=per*rnd(.8,1.2);const q=H.q.find(x=>x.v<=0);if(q)Object.assign(q,{v:1,x:f.p.x,y:f.p.y,z:f.p.z,s:.05*f.k,e:0,vy:rnd(.1,.14)})}})}
 const D=window.CO3V?CO3V.U.uD.value:{x:.8,y:.6};
 H.q.forEach((q,i)=>{if(q.v<=0){H.A[i]=0;return}q.e+=dt;const u=q.e/3.2;if(u>=1){q.v=0;H.A[i]=0;return}
  q.y+=q.vy*dt*(1-u*.5);q.x+=D.x*dt*.06*u+Math.sin(t*1.3+i)*dt*.01;q.z+=D.y*dt*.06*u;
  H.P[i*3]=q.x;H.P[i*3+1]=q.y;H.P[i*3+2]=q.z;H.Sz[i]=q.s*(1+u*2.6);H.A[i]=.5*Math.min(1,u*6)*(1-u)});
 ['position','aA','aS'].forEach(k=>H.p.geometry.attributes[k].needsUpdate=true)}
// ---- aves
const AV=`uniform float uT;\n`,AB=`#include <begin_vertex>
#ifdef USE_INSTANCING
transformed.y+=sin(uT*13.+instanceMatrix[3].x*17.+instanceMatrix[3].z*11.)*abs(position.z)*.8;
#endif`;
function aves(IS,G){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([.022,0,0,-.012,0,0,-.006,.004,.045, .022,0,0,-.006,.004,-.045,-.012,0,0],3));g.computeVertexNormals();
 const mt=new THREE.MeshBasicMaterial({color:'#3b3631',side:THREE.DoubleSide});mt.onBeforeCompile=sh=>{sh.uniforms.uT=UT;sh.vertexShader=AV+sh.vertexShader.replace('#include <begin_vertex>',AB)};mt.customProgramCacheKey=()=>'coAves';
 const b=[...Array(2)].map((_,k)=>({n:4+k,a:rnd(0,6.28),w:(k?-1:1)*rnd(.5,.65),r:rnd(.45,.6),h:rnd(1.1,1.35),c:null,d:null,u:1,te:rnd(5,10)})),n=b.reduce((s,x)=>s+x.n,0);
 const m=new THREE.InstancedMesh(g,mt,n);m.frustumCulled=false;m.castShadow=false;m.receiveShadow=false;IS.g.add(m);
 const bos=IS.tierra.map((T,i)=>T&&G.hx[i]&&COLD.TER[G.hx[i].t]==='bosque'?T:null).filter(Boolean),todos=IS.tierra.filter(Boolean),L=bos.length?bos:todos;
 const cen=T=>new THREE.Vector3(T.g.position.x,0,T.g.position.z);b.forEach((x,k)=>{x.c=cen(L[k%L.length]);x.d=x.c.clone()});
 m.userData.off=[...Array(n)].map((_,i)=>({da:i*.16+rnd(-.05,.05),dr:rnd(-.08,.08),dh:rnd(-.05,.05)}));return {m,b,L,cen}}
function vuela(A,dt,t){let i=0;A.b.forEach(x=>{if((x.te-=dt)<0){x.te=rnd(20,30);x.d=A.cen(A.L[Math.floor(Math.random()*A.L.length)]);x.u=0}
 if(x.u<1){x.u=Math.min(1,x.u+dt/5);x.c.lerp(x.d,Math.min(1,dt*.8))}x.a+=x.w*dt;
 for(let k=0;k<x.n;k++,i++){const o=A.m.userData.off[i],a=x.a-o.da*Math.sign(x.w),r=x.r+o.dr;V.set(x.c.x+Math.cos(a)*r,x.h+o.dh+Math.sin(t*.7+i)*.02,x.c.z+Math.sin(a)*r);
  Q.setFromAxisAngle(Y,-a-Math.sign(x.w)*Math.PI/2);A.m.setMatrixAt(i,M.compose(V,Q,SC))}});A.m.instanceMatrix.needsUpdate=true}
// ----
function pon(IS,G){if(OFF||!IS||!IS.alto||!G)return;quita();
 IS.alto.forEach(m=>{if(/^desierto/.test(m.userData.e.nm||''))calor(m)});
 S={IS,ov:ovejas(IS),H:humo(IS),A:aves(IS,G),t15:0,t:0};nivel()}
function quita(){if(!S)return;[S.H.p,S.A.m].forEach(o=>{o.parent&&o.parent.remove(o);o.geometry.dispose();o.material.dispose()});S=null}
function nivel(){const v=vivo();UH.value=v?1:0;if(!S)return;S.H.p.visible=S.A.m.visible=v;if(!v){S.ov.forEach(o=>{o.x=o.z=o.tx=o.tz=o.y=o.c=0;oveja(o)})}}
addEventListener('co-cal',nivel);
// CO3A.sync rehace las matrices de las losetas que se levantan: volver a poner las ovejas donde van
if(window.CO3A){const s0=CO3A.sync;CO3A.sync=IS=>{s0(IS);if(S&&S.IS===IS&&UH.value)S.ov.forEach(oveja)}}
function paso(now){if(!S||!UH.value)return;const t=now/1000,dt=Math.min(.1,t-(S.t||t));S.t=t;UT.value=t;
 if((S.t15+=dt)>=1/15){pasta(S.t15);S.t15=0}sube(S.H,dt,t);vuela(S.A,dt,t)}
window.CO3L={pon,paso,nivel,quita,s:()=>S};
})();
