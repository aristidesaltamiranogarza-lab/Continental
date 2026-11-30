// c_lod.js — LOD: versión simple de una malla para verla de lejos (como en los motores de juegos).
// Colapsa aristas por cuádricas de error (Garland-Heckbert) hacia un vértice que ya existe: no crea vértices ni promedia colores,
// solo da otro índice que comparte los mismos atributos (posición, normal, color, aH del viento...). Las puntas (pinos) cuestan
// error y se quedan; las caras planas o diminutas se van primero. Se calcula en un Worker: nunca traba el cuadro.
// LOD.pide(g,{r,e}) → promesa del índice simple (BufferAttribute) o null; se guarda por la posición de g (otras geometrías que la
// comparten reciben el mismo). r: fracción de triángulos buscada; e: error máximo (fracción del tamaño de la malla).
(function(){
if(typeof THREE==='undefined')return;
// P posiciones (N*3), Nn normales o null, I índice o null → triángulos que quedan (índices de vértices originales)
function simplifica(P,Nn,I,r,eps){
 const N=P.length/3,T=I?I.length/3:N/3,F=new Int32Array(T*3);for(let i=0;i<T*3;i++)F[i]=I?I[i]:i;
 let x0=1e30,y0=1e30,z0=1e30,x1=-1e30,y1=-1e30,z1=-1e30;for(let i=0;i<N;i++){const x=P[i*3],y=P[i*3+1],z=P[i*3+2];if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;if(z<z0)z0=z;if(z>z1)z1=z}
 const dg=Math.hypot(x1-x0,y1-y0,z1-z0)||1,q=dg*1e-5;
 // soldar por posición: la topología es de las posiciones; los vértices originales de cada una (costuras de normal o color) van en G
 const W=new Int32Array(N),K=new Map(),G=[];let nW=0;
 for(let i=0;i<N;i++){const k=Math.round(P[i*3]/q)+','+Math.round(P[i*3+1]/q)+','+Math.round(P[i*3+2]/q);let w=K.get(k);if(w===undefined){w=nW++;K.set(k,w);G.push([])}W[i]=w;G[w].push(i)}
 const X=new Float64Array(nW*3);for(let w=0;w<nW;w++){const i=G[w][0];X[w*3]=P[i*3];X[w*3+1]=P[i*3+1];X[w*3+2]=P[i*3+2]}
 const Q=new Float64Array(nW*10),vivo=new Uint8Array(T),VF=Array.from({length:nW},()=>[]),E=new Map();let vivos=0;
 const addQ=(w,a,b,c,d,s)=>{const o=w*10;Q[o]+=s*a*a;Q[o+1]+=s*a*b;Q[o+2]+=s*a*c;Q[o+3]+=s*a*d;Q[o+4]+=s*b*b;Q[o+5]+=s*b*c;Q[o+6]+=s*b*d;Q[o+7]+=s*c*c;Q[o+8]+=s*c*d;Q[o+9]+=s*d*d};
 const nor=(a,b,c,o)=>{const ux=X[b*3]-X[a*3],uy=X[b*3+1]-X[a*3+1],uz=X[b*3+2]-X[a*3+2],vx=X[c*3]-X[a*3],vy=X[c*3+1]-X[a*3+1],vz=X[c*3+2]-X[a*3+2];o[0]=uy*vz-uz*vy;o[1]=uz*vx-ux*vz;o[2]=ux*vy-uy*vx;return o};
 const n3=[0,0,0];
 for(let t=0;t<T;t++){const a=W[F[t*3]],b=W[F[t*3+1]],c=W[F[t*3+2]];if(a===b||b===c||a===c)continue;nor(a,b,c,n3);const l=Math.hypot(n3[0],n3[1],n3[2]);if(l<1e-20)continue;
  const nx=n3[0]/l,ny=n3[1]/l,nz=n3[2]/l,d=-(nx*X[a*3]+ny*X[a*3+1]+nz*X[a*3+2]);addQ(a,nx,ny,nz,d,1);addQ(b,nx,ny,nz,d,1);addQ(c,nx,ny,nz,d,1);
  vivo[t]=1;vivos++;VF[a].push(t);VF[b].push(t);VF[c].push(t);
  for(const [u,v] of [[a,b],[b,c],[c,a]]){const k=u<v?u*nW+v:v*nW+u,e=E.get(k);if(e)e.n++;else E.set(k,{u,v,n:1,t})}}
 // orillas (hojas, tallos abiertos): un plano perpendicular a la cara las sujeta para que no se encojan
 E.forEach(e=>{if(e.n!==1)return;const t=e.t,a=W[F[t*3]],b=W[F[t*3+1]],c=W[F[t*3+2]];nor(a,b,c,n3);const ex=X[e.v*3]-X[e.u*3],ey=X[e.v*3+1]-X[e.u*3+1],ez=X[e.v*3+2]-X[e.u*3+2];
  let mx=ey*n3[2]-ez*n3[1],my=ez*n3[0]-ex*n3[2],mz=ex*n3[1]-ey*n3[0];const l=Math.hypot(mx,my,mz);if(l<1e-20)return;mx/=l;my/=l;mz/=l;const d=-(mx*X[e.u*3]+my*X[e.u*3+1]+mz*X[e.u*3+2]);addQ(e.u,mx,my,mz,d,4);addQ(e.v,mx,my,mz,d,4)});
 const err=(a,b)=>{const o=a*10,p=b*10,x=X[b*3],y=X[b*3+1],z=X[b*3+2];
  return (Q[o]+Q[p])*x*x+2*(Q[o+1]+Q[p+1])*x*y+2*(Q[o+2]+Q[p+2])*x*z+2*(Q[o+3]+Q[p+3])*x+(Q[o+4]+Q[p+4])*y*y+2*(Q[o+5]+Q[p+5])*y*z+2*(Q[o+6]+Q[p+6])*y+(Q[o+7]+Q[p+7])*z*z+2*(Q[o+8]+Q[p+8])*z+(Q[o+9]+Q[p+9])};
 // montículo de colapsos: [costo, de, a, versión de, versión a]
 const H=[],ver=new Int32Array(nW),muerto=new Uint8Array(nW);
 const sube=e=>{let i=H.length;H.push(e);while(i){const j=(i-1)>>1;if(H[j][0]<=e[0])break;H[i]=H[j];i=j}H[i]=e};
 const saca=()=>{const top=H[0],e=H.pop();if(H.length){let i=0;const n=H.length;for(;;){let j=i*2+1;if(j>=n)break;if(j+1<n&&H[j+1][0]<H[j][0])j++;if(H[j][0]>=e[0])break;H[i]=H[j];i=j}H[i]=e}return top};
 const mejor=(a,b)=>{const ab=err(a,b),ba=err(b,a);sube(ab<=ba?[ab,a,b,ver[a],ver[b]]:[ba,b,a,ver[b],ver[a]])};
 E.forEach(e=>mejor(e.u,e.v));
 const meta=Math.max(8,Math.floor(vivos*r)),lim=6*(eps*dg)*(eps*dg),na=[0,0,0],nb=[0,0,0];
 // el vértice original de la posición b que mejor sigue al original o (misma normal, si hay costura)
 const pareja=(o,b)=>{const g=G[b];if(g.length===1||!Nn)return g[0];let m=g[0],md=-9;for(const j of g){const d=Nn[o*3]*Nn[j*3]+Nn[o*3+1]*Nn[j*3+1]+Nn[o*3+2]*Nn[j*3+2];if(d>md){md=d;m=j}}return m};
 while(vivos>meta&&H.length){const [c,u,v,su,sv]=saca();if(muerto[u]||muerto[v]||ver[u]!==su||ver[v]!==sv)continue;if(c>lim)break;
  // que ninguna cara se voltee ni se vuelva aguja
  let ok=true;for(const t of VF[u]){if(!vivo[t])continue;const a=W[F[t*3]],b=W[F[t*3+1]],cc=W[F[t*3+2]];if(a===v||b===v||cc===v)continue;nor(a,b,cc,nb);
   const A=a===u?v:a,B=b===u?v:b,C=cc===u?v:cc;nor(A,B,C,na);const la=Math.hypot(na[0],na[1],na[2]),lb=Math.hypot(nb[0],nb[1],nb[2]);if(na[0]*nb[0]+na[1]*nb[1]+na[2]*nb[2]<.3*la*lb||la<lb*.05){ok=false;break}}
  if(!ok)continue;
  for(const t of VF[u]){if(!vivo[t])continue;let tiene=false;for(let k=0;k<3;k++)if(W[F[t*3+k]]===v)tiene=true;if(tiene){vivo[t]=0;vivos--;continue}
   for(let k=0;k<3;k++){const o=F[t*3+k];if(W[o]===u){const j=pareja(o,v);F[t*3+k]=j}}VF[v].push(t)}
  // los vértices originales de u ya no se usan: W de los nuevos apunta a v
  muerto[u]=1;VF[u]=[];for(let k=0;k<10;k++)Q[v*10+k]+=Q[u*10+k];ver[v]++;
  const fs=VF[v].filter(t=>vivo[t]);VF[v]=fs;const vec=new Set();for(const t of fs)for(let k=0;k<3;k++){const w=W[F[t*3+k]];if(w!==v)vec.add(w)}
  vec.forEach(n=>mejor(n,v))}
 const out=new Uint32Array(vivos*3);let j=0;for(let t=0;t<T;t++)if(vivo[t]){out[j++]=F[t*3];out[j++]=F[t*3+1];out[j++]=F[t*3+2]}return out}
// Worker con la misma función; si no hay, se calcula en ratos libres del hilo principal
let wk=null,sig=1;const esp=new Map();
try{const src='const simplifica='+simplifica.toString()+';onmessage=e=>{const d=e.data;let o=null;try{o=simplifica(d.P,d.N,d.I,d.r,d.e)}catch(x){}postMessage({id:d.id,o},o?[o.buffer]:[])}';
 wk=new Worker(URL.createObjectURL(new Blob([src],{type:'text/javascript'})));wk.onmessage=e=>{const f=esp.get(e.data.id);esp.delete(e.data.id);if(f)f(e.data.o)};wk.onerror=()=>{wk=null;esp.forEach(f=>f(null));esp.clear()}}catch(e){wk=null}
const C=new WeakMap();
function pide(g,o){o=o||{};const p=g&&g.attributes.position;if(!p)return Promise.resolve(null);const r=o.r||.3,e=o.e||.012,ck=r+'|'+e;
 let c=C.get(p);if(!c)C.set(p,c={});if(c[ck])return c[ck];
 const N=p.count,P=new Float32Array(N*3),n=g.attributes.normal,Nn=n?new Float32Array(N*3):null;for(let i=0;i<N;i++){P[i*3]=p.getX(i);P[i*3+1]=p.getY(i);P[i*3+2]=p.getZ(i);if(Nn){Nn[i*3]=n.getX(i);Nn[i*3+1]=n.getY(i);Nn[i*3+2]=n.getZ(i)}}
 const I=g.index?Uint32Array.from(g.index.array.subarray?g.index.array.subarray(0,g.index.count):g.index.array):null,T=I?I.length/3:N/3;
 const fin=o=>!o||o.length/3>T*.85?null:new THREE.BufferAttribute(N>65535?o:new Uint16Array(o),1);   // si casi no baja, no vale la pena
 return c[ck]=(T<40?Promise.resolve(null):wk?new Promise(ok=>{const id=sig++;esp.set(id,o=>ok(fin(o)));wk.postMessage({id,P,N:Nn,I,r,e},[P.buffer].concat(Nn?[Nn.buffer]:[],I?[I.buffer]:[]))})
  :new Promise(ok=>setTimeout(()=>{let x=null;try{x=simplifica(P,Nn,I,r,e)}catch(_){}ok(fin(x))},60)))}
window.LOD={pide,simplifica};
})();
