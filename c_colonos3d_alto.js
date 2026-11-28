// c_colonos3d_alto.js — CO3A: isla Alta de Colonos (calidad Completo; blender/colonos_g5.py → modelos/colonos/alto/<tipo>.glb).
// Cada tipo: la loseta con textura horneada y sus piezas (pinos, ovejas, rocas...) como InstancedMesh, una malla por tipo para todas sus losetas.
// CO3A.pon(IS,G,cb) cambia las losetas en su lugar (o baja lo que falta y llama cb); CO3A.sync(IS) sigue a las losetas que se levantan.
// ?co=codigo o ?co=kit lo apagan.
(function(){
if(typeof THREE==='undefined')return;
const V='2',KX=.97,OFF=/[?&]co=(codigo|kit)\b/.test(location.search);
const T0={},P={};   // T0['tipo:v'] = [{geo,mat,L:Matrix4}] ; P['tipo:v'] = promesa
// G7: alto/var.json dice cuántas variantes hay (<tipo>.glb es la 1, <tipo>_2.glb la 2...); vecinas del mismo tipo no repiten variante y los tipos sin forma con rumbo giran de 60 en 60
let NV=null;const GIRA={bosque:1,pasto:1,campo:1,desierto:1};
const nv=()=>NV||(NV=fetch('modelos/colonos/alto/var.json?v='+V).then(r=>r.ok?r.json():{}).catch(()=>({})));
function reparte(G,ns){const H=COLD.geo(G.hx).H,v=[],r=[];G.hx.forEach((h,i)=>{const t=COLD.TER[h.t];if(!t)return;const n=Math.max(1,ns[t]|0),q=(h.q*73856093^h.r*19349663)>>>0,usa={};
  H[i].nb.forEach(b=>{if(b>=0&&b<i&&COLD.TER[G.hx[b].t]===t)usa[v[b]]=1});let el=1+q%n;for(let k=0;k<n;k++){const c=1+(q+k)%n;if(!usa[c]){el=c;break}}v[i]=el;r[i]=GIRA[t]?(q>>>4)%6:0});return {v,r}}
const on=()=>!OFF&&window.CALIDAD==='completo'&&!!window.CGLB;
function lee(tipo,gl){gl.scene.updateMatrixWorld(true);let ter=null;const ms=[];gl.scene.traverse(o=>{if(o.isMesh){if(o.name===tipo||(o.parent&&o.parent.name===tipo&&!ter))ter=o;ms.push(o)}});
 if(!ter)return null;
 // altura de la cima: el vértice más cercano al centro (ahí va el número); si no, extras.alto
 const p=ter.geometry.attributes.position,v=new THREE.Vector3();let best=1e9,alto=null;
 for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(ter.matrixWorld);const d=v.x*v.x+v.z*v.z;if(d<best){best=d;alto=v.y}}
 const ex=ter.userData&&ter.userData.alto;if(alto==null||best>.04)alto=typeof ex==='number'?ex:.16;
 const Y=window.CO3K?CO3K.TOP:.29,B=new THREE.Matrix4().makeTranslation(0,Y-alto,0).multiply(new THREE.Matrix4().makeScale(KX,1,KX));
 const por=new Map();ms.forEach(o=>{const k=o.geometry.uuid+'|'+o.material.uuid;let e=por.get(k);if(!e)por.set(k,e={geo:o.geometry,mat:o.material,L:[]});e.L.push(B.clone().multiply(o.matrixWorld))});
 return [...por.values()]}
function baja(key){const [tipo,v]=key.split(':');return P[key]||(P[key]=CGLB.cargador().then(Ld=>Ld.loadAsync('modelos/colonos/alto/'+tipo+(v>1?'_'+v:'')+'.glb?v='+V)).then(gl=>{const r=lee(tipo,gl);if(r)T0[key]=r;return !!r})
 .catch(e=>{console.warn('Colonos alto '+key+':',e);return false}))}
let D0=null;
function disco(){const Y=window.CO3K?CO3K.TOP:.29,g=new THREE.CylinderGeometry(.3,.3,.04,28);g.translate(0,Y+.02,0);const n=g.attributes.position.count,c=new THREE.Color('#E8D9BB'),col=new Float32Array(n*3);
 for(let i=0;i<n;i++){col[i*3]=c.r;col[i*3+1]=c.g;col[i*3+2]=c.b}g.setAttribute('color',new THREE.BufferAttribute(col,3));return g}
const M=new THREE.Matrix4(),M2=new THREE.Matrix4(),C=new THREE.Color();
function pon(IS,G,cb){if(!on()||!IS||!G||IS.alto)return false;const claves=()=>{const {v,r}=reparte(G,NV.j),key=i=>COLD.TER[G.hx[i].t]+':'+v[i];return {v,r,key,falta:[...new Set(G.hx.map((h,i)=>COLD.TER[h.t]&&key(i)).filter(Boolean))].filter(t=>!T0[t])}};
 if(!(NV&&NV.ok)){nv().then(j=>{NV={ok:1,j};return Promise.all(claves().falta.map(baja))}).then(r=>{if(r.every(Boolean)&&cb)cb()});return false}
 const {r,key,falta}=claves();
 if(falta.length){Promise.all(falta.map(baja)).then(r=>{if(r.every(Boolean)&&cb)cb()});return false}
 const lista={},giro=new Map();   // por tipo y variante: losetas; giro de cada loseta
 IS.tierra.forEach((T,i)=>{const h=G.hx[i],k=T&&h&&COLD.TER[h.t]&&key(i);if(k){(lista[k]||(lista[k]=[])).push(T);giro.set(T,new THREE.Matrix4().makeRotationY(r[i]*Math.PI/3))}});
 const im=[];
 Object.keys(lista).forEach(k=>{const Ts=lista[k];T0[k].forEach(e=>{const n=Ts.length*e.L.length,m=new THREE.InstancedMesh(e.geo,e.mat,n);m.castShadow=true;m.receiveShadow=true;m.frustumCulled=false;
  m.userData.e=e;m.userData.Ts=Ts;m.userData.R=Ts.map(T=>giro.get(T));for(let j=0;j<n;j++)m.setColorAt(j,C.setScalar(1));IS.g.add(m);im.push(m)})});
 IS.tierra.forEach(T=>{if(!T)return;const m=T.g.children[0],h=G.hx[IS.tierra.indexOf(T)];m.geometry.dispose();m.geometry=h&&h.n?disco():new THREE.BufferGeometry();if(T.g.children[1])T.g.children[1].scale.setScalar(.82);
  const km=T.mat,ref=[];im.forEach(x=>{const j=x.userData.Ts.indexOf(T);if(j>=0)ref.push([x,j*x.userData.e.L.length,x.userData.e.L.length])});
  T.mat={k:km,color:{setScalar(v){km.color.setScalar(v);C.setScalar(v);ref.forEach(([x,a,n])=>{for(let j=a;j<a+n;j++)x.setColorAt(j,C);x.instanceColor.needsUpdate=true})}}}});
 IS.alto=im;sync(IS);return true}
function sync(IS){if(!IS||!IS.alto)return;IS.alto.forEach(m=>{const {e,Ts,R}=m.userData,n=e.L.length;Ts.forEach((T,t)=>{T.g.updateMatrix();M2.multiplyMatrices(T.g.matrix,R[t]);for(let j=0;j<n;j++)m.setMatrixAt(t*n+j,M.multiplyMatrices(M2,e.L[j]))});m.instanceMatrix.needsUpdate=true})}
window.CO3A={on,pon,sync,baja};
})();
