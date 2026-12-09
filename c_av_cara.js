// c_av_cara.js — AVCARA: ojos vivos del personaje (AV.cara(p,{mira,emo,cam})).
// En chibi.glb los ojos vienen dentro de Base pesados al hueso cabeza; al crear cada personaje se separan en dos piezas
// colgadas de ese hueso, en un pivote que gira como globo ocular (R detrás de la cara), y se esconden los originales.
// Parpadeo: 0.12 s cada 2–6 s, a veces doble. Mirada: sigue suave lo que mira y salta (sacada) si brinca lejos: mira = Vector3, Object3D o función
// que da un Vector3; sin mira, vistazos cortos al frente. Con cam (o AVCARA.cam) a más de LEJOS no parpadea ni se mueve.
// emo: cejas, párpados y boca por emoción (c_av_emo.js AVEMO).
(function(){
const V=THREE.Vector3,R=.45,LEJOS=12,MY=.07,MP=.05,PAR=.12,SAC=.22,MB=.04,BIAS=.025;
const tv=new V(),tw=new V(),qe=new THREE.Quaternion(),eu=new THREE.Euler(0,0,0,'YXZ');
const moldes=new WeakMap();
// molde(escena): geometría de cada ojo centrada, su centro y el pivote, en el marco del hueso cabeza en reposo
function molde(esc){if(moldes.has(esc))return moldes.get(esc);let m=null;
 try{esc.updateMatrixWorld(true);let ojo=null;
  esc.traverse(o=>{if(!ojo&&o.isSkinnedMesh&&!Array.isArray(o.material)&&o.material.name==='av_ojo')ojo=o});
  const cab=esc.getObjectByName('cabeza');
  if(ojo&&cab){const g=ojo.geometry,P=g.attributes.position,n=P.count,w=new Float32Array(n*3);
   for(let i=0;i<n;i++){tv.fromBufferAttribute(P,i);ojo.applyBoneTransform(i,tv);tv.applyMatrix4(ojo.matrixWorld);tv.toArray(w,i*3)}
   const idx=g.index?g.index.array:[...Array(n).keys()],lado=i=>w[i*3]<0?0:1,geo=[],E=[];
   for(const s of [0,1]){const map=new Map(),pos=[],ix=[],c=new V();
    for(let t=0;t<idx.length;t+=3){const a=idx[t];if(lado(a)!==s)continue;
     for(let k=0;k<3;k++){const v=idx[t+k];if(!map.has(v)){map.set(v,pos.length/3);pos.push(w[v*3],w[v*3+1],w[v*3+2]);c.x+=w[v*3];c.y+=w[v*3+1];c.z+=w[v*3+2]}ix.push(map.get(v))}}
    if(!map.size)throw 'ojo vacío';c.divideScalar(map.size);
    for(let i=0;i<pos.length;i+=3){pos[i]-=c.x;pos[i+1]-=c.y;pos[i+2]-=c.z}
    const b=new THREE.BufferGeometry();b.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));b.setIndex(ix);b.computeVertexNormals();geo.push(b);E.push(c)}
   const fz=E[0].z+E[1].z>0?1:-1,C=E[0].clone().add(E[1]).multiplyScalar(.5),sep=E[0].distanceTo(E[1]);
   const cs=centro(esc,ojo,C,sep,fz);if(cs)C.copy(cs);else C.z-=fz*R;
   for(const e of E)e.sub(C).multiplyScalar(1.006).add(C);   // un pelo fuera de la piel: sin parpadeo de z al girar
   const M=cab.matrixWorld.clone().invert().multiply(new THREE.Matrix4().makeTranslation(C.x,C.y,C.z)),pp=new V(),pq=new THREE.Quaternion(),ps=new V();
   M.decompose(pp,pq,ps);E.forEach(e=>e.sub(C));
   // al parpadear el ojo se aplasta en y: sus orillas (más hundidas en la esfera) quedarían bajo la piel; se adelanta lo que se hunden
   const hu=E.map((e,i)=>{const P=geo[i].attributes.position;let h=0;for(let j=0;j<P.count;j++)h=Math.max(h,Math.abs(P.getY(j)));const r=e.length();return r>h?(r-Math.sqrt(r*r-h*h))/r:0});
   m={geo,E,hu,pp,pq,ps,fz,mat:ojo.material,mo:matOjo(ojo.material),nom:ojo.name}}
 }catch(e){console.warn('[AVCARA] sin ojos vivos',e);m=null}
 moldes.set(esc,m);return m}

// centro(esc,ojo,C,sep,fz): centro de la esfera de la cara (mínimos cuadrados sobre la piel cerca de los ojos,
// pasadas que quitan lo que sobresale, como la nariz). Así los ojos giran pegados a la piel, sin hundirse ni flotar.
function centro(esc,ojo,C,sep,fz){const P=[],D=sep*1.6;
 esc.traverse(o=>{if(!o.isSkinnedMesh||o===ojo||o.material===ojo.material)return;const A=o.geometry.attributes.position;
  for(let i=0;i<A.count;i++){tv.fromBufferAttribute(A,i).applyMatrix4(o.matrixWorld);if(tv.distanceTo(C)>D*1.5)continue;
   tv.fromBufferAttribute(A,i);o.applyBoneTransform(i,tv);tv.applyMatrix4(o.matrixWorld);if(tv.distanceTo(C)<D)P.push(tv.clone())}});
 let s=null;for(let it=0;it<3&&P.length>=12;it++){s=esfera(P);if(!s)return null;
  const r=P.map(p=>Math.abs(p.distanceTo(s.c)-s.r)),md=[...r].sort((a,b)=>a-b)[r.length>>1]||0;
  const Q=P.filter((p,i)=>r[i]<=md*2.5+1e-6);if(Q.length===P.length)break;P.length=0;P.push(...Q)}
 if(!s||s.r<sep*.6||s.r>sep*12||(C.z-s.c.z)*fz<sep*.3){console.warn('[AVCARA] centro de la cara por defecto',s&&s.r);return null}return s.c}
function esfera(P){const A=[[0,0,0,0,0],[0,0,0,0,0],[0,0,0,0,0],[0,0,0,0,0]];
 for(const p of P){const v=[2*p.x,2*p.y,2*p.z,1],b=p.lengthSq();for(let i=0;i<4;i++){for(let j=0;j<4;j++)A[i][j]+=v[i]*v[j];A[i][4]+=v[i]*b}}
 for(let i=0;i<4;i++){let m=i;for(let k=i+1;k<4;k++)if(Math.abs(A[k][i])>Math.abs(A[m][i]))m=k;[A[i],A[m]]=[A[m],A[i]];if(Math.abs(A[i][i])<1e-12)return null;
  for(let k=0;k<4;k++)if(k!==i){const f=A[k][i]/A[i][i];for(let j=i;j<5;j++)A[k][j]-=f*A[i][j]}}
 const x=A.map((r,i)=>r[4]/r[i]),c=new V(x[0],x[1],x[2]),q=x[3]+c.lengthSq();return q>0?{c,r:Math.sqrt(q)}:null}

// matOjo: copia del material con la profundidad adelantada BIAS en el espacio de la cámara. La piel cerca de los ojos
// no es una esfera exacta (hasta 2 cm más afuera), y al girar se los comía a pedazos; así gana a la piel pero no al pelo ni a las manos.
function matOjo(m0){const m=m0.clone();m.name='av_ojo';   // mismo nombre: el creador y AV2D reconocen los ojos por él
 m.onBeforeCompile=sh=>{sh.vertexShader=sh.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n{vec4 bq=projectionMatrix*(mvPosition+vec4(0.,0.,'+BIAS.toFixed(4)+',0.));gl_Position.z=bq.z/bq.w*gl_Position.w;}')};
 m.customProgramCacheKey=()=>'av_ojo_vivo';return m}

// FORMAS de ojo (letra o del código): u,v en [-1,1] a lo ancho y alto, s lado (-1/1; u*s>0 es la orilla de afuera), hx/hy medio ancho/alto
// del ojo base, W el mayor. Todos negros sólidos, sin brillo; se reproyectan sobre la esfera de la cara como los párpados.
const FORMAS=[null,null,
 (u,v,s,hx,hy,W)=>[u*W*.9,v*W*.9],                                         // 2 redondos
 (u,v,s,hx,hy,W)=>[u*W*1.12,v*W*.5*(1-.3*u*u)+W*.2*u*s],                    // 3 rasgados (orilla de afuera arriba)
 (u,v,s,hx,hy,W)=>[u*hx*1.06,Math.min(v*hy*.9,hy*.12)],                     // 4 entrecerrados (párpado recto)
 (u,v,s,hx,hy,W)=>[u*hx*.66,v*hy*.66]];                                    // 5 pequeños
function hund(g,e){const P=g.attributes.position;let h=0;for(let j=0;j<P.count;j++)h=Math.max(h,Math.abs(P.getY(j)));const r=e.length();return r>h?(r-Math.sqrt(r*r-h*h))/r:0}
// geoForma(m,k,i): geometría del ojo i con la forma k (una por molde, la comparten todos)
function geoForma(m,k,i){const f=FORMAS[k];if(!f)return m.geo[i];m.fg=m.fg||{};const K=k+'_'+i;if(m.fg[K])return m.fg[K];
 const g=m.geo[i].clone(),P=g.attributes.position,e=m.E[i],s=e.x<0?-1:1;let hx=0,hy=0;
 for(let j=0;j<P.count;j++){hx=Math.max(hx,Math.abs(P.getX(j)));hy=Math.max(hy,Math.abs(P.getY(j)))}
 const W=Math.max(hx,hy),A=new V(),B=new V();
 for(let j=0;j<P.count;j++){const x=P.getX(j),y=P.getY(j),z=P.getZ(j),r=f(x/hx,y/hy,s,hx,hy,W);
  A.set(e.x+x,e.y+y,e.z+z);B.set(e.x+r[0],e.y+r[1],e.z+z);B.multiplyScalar(A.length()/B.length()).sub(e);P.setXYZ(j,B.x,B.y,B.z)}
 g.computeVertexNormals();g.morphAttributes={};return m.fg[K]=g}
// forma(p): pone a los ojos la forma del código (AV.aplica la llama al cambiar)
function forma(p){const u=p.userData.av,c=u&&u.cara;if(!c||!c.m)return;const k=(u.o&&u.o.o)||1;if(c.k===k)return;c.k=k;
 c.ojos.forEach((o,i)=>{o.geometry=geoForma(c.m,k,i);o.userData.hu=hund(o.geometry,o.userData.e0);
  if(c.em&&window.AVEMO&&AVEMO.ojo){AVEMO.ojo(o);const t=o.morphTargetInfluences;if(t)for(let j=0;j<t.length;j++)t[j]=c.em.w[j]||0}});
 if(c.b>=0){c.b=-1;for(const o of c.ojos)abre(o,1)}}

// pon(p,esc): al crear el personaje (AV.crearYa)
function pon(p,esc){const m=molde(esc),u=p.userData.av;if(!m||!u)return;const cab=p.getObjectByName('cabeza');if(!cab)return;
 p.traverse(o=>{if(o.isSkinnedMesh&&o.material===m.mat){o.visible=false;o.userData.avOculto=1}});   // avOculto: nadie lo vuelve a prender
 const piv=new THREE.Object3D();piv.name='OjosPiv';piv.position.copy(m.pp);piv.quaternion.copy(m.pq);piv.scale.copy(m.ps);cab.add(piv);
 const ojos=m.geo.map((g,i)=>{const o=new THREE.Mesh(g,m.mo);o.name='Ojo_'+(i?'I':'D');o.position.copy(m.E[i]);o.userData.e0=m.E[i];o.userData.hu=m.hu[i];o.frustumCulled=false;piv.add(o);return o});
 u.cara={piv,ojos,q0:piv.quaternion.clone(),q0i:piv.quaternion.clone().invert(),fz:m.fz,mira:null,T:new V(),emo:null,cam:null,vivo:true,
  m,k:1,t:0,tb:.5+Math.random()*3,b:-1,dob:0,dx:0,dy:0,cx:0,cy:0,vx:0,vy:0,w:22,jx:0,jy:0,ts:0,tu:-1};
 if(window.AVEMO)AVEMO.pon(p,u.cara);forma(p)}

function cara(p,o){const c=p&&p.userData.av&&p.userData.av.cara;if(!c||!o)return;
 if('mira' in o){const m=o.mira;if(m&&m.isVector3){c.T.copy(m);c.mira=c.T}else c.mira=m||null}
 if('emo' in o){if(c.em)AVEMO.cara(c,o);else c.emo=o.emo||null}if('cam' in o)c.cam=o.cam||null}

// la cámara de la casa, si el personaje está en su escena
function camCasa(p){const H=window.CASA3D;if(!H||!H.sc)return null;let r=p;while(r.parent)r=r.parent;return r===H.sc()?H.cam():null}
const abre=(o,s)=>{o.scale.y=s;o.position.copy(o.userData.e0).multiplyScalar(1+o.userData.hu*(1-s))};
const rnd=(a,b)=>a+Math.random()*(b-a),cl=(v,m)=>Math.max(-m,Math.min(m,v));
// upd(p,u,dt): cada cuadro (también con el personaje dormido)
function upd(p,u,dt){const c=u.cara;if(!c||!dt)return;if(c.em)AVEMO.upd(c,dt);const cam=c.cam||AVCARA.cam||camCasa(p);
 if(cam){p.getWorldPosition(tv);if(tv.distanceTo(cam.position)>LEJOS){if(c.b>=0){c.b=-1;for(const o of c.ojos)abre(o,1)}return}}
 c.t+=dt;
 // parpadeo
 if(c.b<0&&c.t>=c.tb)c.b=0;
 if(c.b>=0){c.b+=dt/PAR;let s=1;
  if(c.b>=1){c.b=-1;if(!c.dob&&Math.random()<.2){c.dob=1;c.tb=c.t+.08}else{c.dob=0;c.tb=c.t+rnd(2,6)}}
  else s=1-.93*Math.sin(Math.PI*c.b);
  for(const o of c.ojos)abre(o,s)}
 // mirada: a dónde quiere ver (rad), en el marco de la cara
 let wy=0,wp=0,tg=null;const m=c.mira;
 if(m){tg=typeof m==='function'?m():m.isObject3D?m.getWorldPosition(tw):m}
 // en el marco del pivote SIN su giro actual (si no, al voltear ve el blanco al frente, regresa, y así en bucle)
 if(tg){tv.copy(tg);c.piv.parent.worldToLocal(tv).sub(c.piv.position).applyQuaternion(c.q0i).divide(c.piv.scale);tv.z*=c.fz;tv.x*=c.fz;
  if(tv.z<tv.length()*.35)tg=null;   // detrás o muy de lado: no lo sigue (antes saltaba de un lado a otro sin parar)
  else{wy=cl(Math.atan2(tv.x,tv.z),MY);wp=Math.max(-MB,Math.min(MP,Math.atan2(tv.y,Math.hypot(tv.x,tv.z))))}}   // hacia abajo menos (MB)
 // Con blanco: lo sigue suave (persecución) con un desvío chico que cambia cada tanto; si el blanco brinca lejos, sacada rápida.
 // Sin blanco: vistazos cortos al frente. Todo con un resorte amortiguado: arranca y frena suave, nunca de golpe.
 if(tg){if(c.t>c.ts){c.jx=rnd(-.01,.01);c.jy=rnd(-.006,.006);c.ts=c.t+rnd(.6,2.4)}
  const nx=wy+c.jx,ny=wp+c.jy;if(c.t-c.tu>SAC&&Math.hypot(nx-c.cx,ny-c.cy)>.05){c.tu=c.t;c.w=30}else if(c.t-c.tu>.25)c.w=11;c.dx=nx;c.dy=ny}
 else if(c.t>c.ts&&c.t-c.tu>SAC){c.tu=c.t;c.w=22;const v=Math.random()<.6;c.dx=v?0:rnd(-.06,.06);c.dy=v?0:rnd(-.02,.025);c.ts=c.t+rnd(1,3.2)}
 for(let h=dt;h>1e-6;h-=1/120){const e=Math.min(h,1/120),w=c.w;   // pasos chicos: estable aunque el cuadro tarde
  c.vx+=(w*w*(c.dx-c.cx)-2*w*c.vx)*e;c.vy+=(w*w*(c.dy-c.cy)-2*w*c.vy)*e;c.cx+=c.vx*e;c.cy+=c.vy*e}
 eu.set(-c.cy*c.fz,c.cx,0);c.piv.quaternion.copy(c.q0).multiply(qe.setFromEuler(eu))}

window.AVCARA={pon,cara,upd,forma,FORMAS,cam:null,R,LEJOS};
})();
