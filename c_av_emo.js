// c_av_emo.js — AVEMO: cara viva II. Cejas, párpados y boca por emoción, en 3D y en los retratos 2D (mismas formas).
// Cada emoción es una forma (morph target) que se arma al cargar sobre la geometría que ya trae chibi.glb: sin Blender ni reexportar.
//  - Boca_* y Cejas_* (coordenadas cuantizadas: el par de cejas y la boca van de x=-1 a 1).
//  - Ojos de AVCARA (centrados, en metros): el párpado de piel es el borde de arriba que baja recto o ladeado (aburrido, sospecha, enojo, triste);
//    cada punto se reproyecta sobre la esfera de la cara para no hundirse bajo la piel.
// AV.cara(p,{emo:'feliz',ms,fuerza}): llega suave (~0.2 s) y, con ms, vuelve sola a la normal. AVEMO.fija(p,k): de golpe (retratos 2D).
// Revisar: AVEMO.hoja(cod,'3d'|'2d') (o ?caras, ?caras=3d) arma la hoja de expresiones 3D con su retrato 2D debajo.
(function(){
const EMO=['feliz','sorpresa','enojo','triste','aburrido','sospecha'],IDX={};EMO.forEach((k,i)=>IDX[k]=i);
const cl=(v,a,b)=>Math.max(a,Math.min(b,v));
// boca: (x,y,b) → [x,y]; b={hx,hy} medio ancho y medio alto de esa boca
const BOCA={
 feliz:(x,y)=>[x*1.15,y*1.3+.46*(x*x-.35)],
 sorpresa:(x,y,b)=>{const k=cl(.5/b.hy,1.2,4.2);return [x*.6,y*k+.06]},
 enojo:(x,y)=>[x*.85,y*.9-.3*(x*x-.35)],
 triste:(x,y)=>[x*.78,y*.9-.32*(x*x-.35)-.04],
 aburrido:(x,y)=>[x*.8,y*.45-.03],
 sospecha:(x,y)=>[x*.8,y*.7+.14*x-.02]};
// cejas: a=|x| (0 al centro de la cara, 1 a la orilla); 1-a sube o baja la punta de adentro (ladea)
const CEJA={
 feliz:(x,y)=>[x,y+.14],
 sorpresa:(x,y)=>[x,y+.1+.05*(1-x*x)],
 enojo:(x,y)=>[x,y-.55*(1-Math.abs(x))+.18],
 triste:(x,y)=>[x,y+.5*(1-Math.abs(x))-.12],
 aburrido:(x,y)=>[x,y-.1],
 sospecha:(x,y)=>x<0?[x,y-.18-.22*(1-Math.abs(x))]:[x,y+.2]};
// ojos: u en [-1,1] a lo ancho, k>0 hacia la nariz, s lado (-1/1), h medio alto. tapa(y,top): el párpado no deja nada arriba de top
const tapa=(y,t)=>Math.min(y,t);
const OJO={
 feliz:(x,y,u,k,s,h)=>[x,y*.38+h*(.32*(1-u*u)-.12)],
 sorpresa:(x,y)=>[x*1.12,y*1.2],
 enojo:(x,y,u,k,s,h)=>[x,cl(y*.85,-h*.7,h*(.32-.22*k))],
 triste:(x,y,u,k,s,h)=>[x,tapa(y*.9,h*(.45+.35*k))],
 aburrido:(x,y,u,k,s,h)=>[x,tapa(y,h*.05)],
 sospecha:(x,y,u,k,s,h)=>[x,cl(y,-h*.55,s<0?-h*.05:h*.3)]};

const hechas=new WeakSet();
// caja: medio ancho y alto; fz, hacia dónde es el frente en z (el centro de una pieza curva sale más que sus orillas)
function caja(a){let hx=0,hy=0,zc=0,nc=0,zo=0,no=0;for(let i=0;i<a.count;i++){const x=Math.abs(a.getX(i));hx=Math.max(hx,x);hy=Math.max(hy,Math.abs(a.getY(i)))}
 for(let i=0;i<a.count;i++){const x=Math.abs(a.getX(i))/(hx||1);if(x<.25){zc+=a.getZ(i);nc++}else if(x>.75){zo+=a.getZ(i);no++}}
 return {hx:hx||1,hy:hy||1,fz:nc&&no&&zc/nc<zo/no?-1:1}}
// formas sobre una geometría (una vez por geometría: la comparten todos los personajes)
function formas(g,f){if(hechas.has(g))return;hechas.add(g);const a=g.attributes.position,n=a.count,b=caja(a);
 g.morphAttributes.position=EMO.map(k=>{const d=new Float32Array(n*3);for(let i=0;i<n;i++){const x=a.getX(i),y=a.getY(i),z=a.getZ(i),r=f(k,x,y,z,b,i);d[i*3]=r[0]-x;d[i*3+1]=r[1]-y;d[i*3+2]=(r.length>2?r[2]:z)-z}
  const at=new THREE.Float32BufferAttribute(d,3);at.name=k;return at});
 g.morphTargetsRelative=true}
function formasOjo(o){const g=o.geometry,e=o.userData.e0;if(!e)return;
 formas(g,(k,x,y,z,b)=>{const s=e.x<0?-1:1,u=x/b.hx,r=OJO[k](x,y,u,-u*s,s,b.hy);
  // reproyección: mismo radio desde el centro de la cara (e es el ojo visto desde ese centro)
  const P=new THREE.Vector3(e.x+x,e.y+y,e.z+z),Q=new THREE.Vector3(e.x+r[0],e.y+r[1],e.z+z),L=Q.length();if(L>1e-6)Q.multiplyScalar(P.length()/L);
  return [Q.x-e.x,Q.y-e.y,Q.z-e.z]})}

// la boca está pegada a la piel: al doblarse se hundía a pedazos. Su copia del material adelanta la profundidad un poco (como los ojos de AVCARA)
const sesgadas=new WeakMap(),BB=.012,BC=.006;
function sesgo(m0,cu){cu=cu||BB;if(Array.isArray(m0))return m0;let m=cu===BB&&sesgadas.get(m0);if(m)return m;m=m0.clone();m.name=m0.name;
 m.onBeforeCompile=sh=>{sh.vertexShader=sh.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n{vec4 bq=projectionMatrix*(mvPosition+vec4(0.,0.,'+cu.toFixed(4)+',0.));gl_Position.z=bq.z/bq.w*gl_Position.w;}')};
 m.customProgramCacheKey=()=>'av_rasgo_'+cu;if(cu===BB){sesgadas.set(m0,m);sesgadas.set(m,m)}return m}
// pon(p,c): al crear el personaje (AVCARA.pon)
// pegado(o,C): las formas de una pieza de la cara (boca, cejas) se calculan en el mundo y cada punto se regresa a la esfera
// de la cara (centro C, el mismo pivote de los ojos) a la distancia que tenía: al subir o bajar sigue la curva y no se hunde ni flota.
// Es lo mismo que hacen los ojos; la profundidad adelantada (sesgo) cubre lo que la cara no es esfera exacta.
function pegado(o,C,F){const V=THREE.Vector3,e=[new V(),new V(1,0,0),new V(0,1,0),new V(0,0,1)],w=e.map(()=>new V()),M=new THREE.Matrix4(),Mi=new THREE.Matrix4(),P=new V(),Q=new V();
 const mundo=(i,v,out)=>{out.copy(v);o.applyBoneTransform(i,out);return out.applyMatrix4(o.matrixWorld)};
 return (k,x,y,z,b,i)=>{const r=F[k](x,y,b);
  e.forEach((v,j)=>mundo(i,v,w[j]));M.set(w[1].x-w[0].x,w[2].x-w[0].x,w[3].x-w[0].x,w[0].x, w[1].y-w[0].y,w[2].y-w[0].y,w[3].y-w[0].y,w[0].y, w[1].z-w[0].z,w[2].z-w[0].z,w[3].z-w[0].z,w[0].z, 0,0,0,1);
  P.set(x,y,z).applyMatrix4(M).sub(C);Q.set(r[0],r[1],r.length>2?r[2]:z).applyMatrix4(M).sub(C);const L=Q.length();if(L>1e-6)Q.multiplyScalar(P.length()/L);
  Q.add(C).applyMatrix4(Mi.copy(M).invert());return [Q.x,Q.y,Q.z]}}
// las cejas usan el material de pelo de cada personaje: su copia con sesgo comparte el mismo color (lo cambia AV.aplica)
function sesgoPelo(u,m0){if(!u.matCeja){const m=sesgo(m0,BC);m.color=m0.color;u.matCeja=m}return u.matCeja}
function pon(p,c){const ms=[];p.updateMatrixWorld(true);const C=c.piv.getWorldPosition(new THREE.Vector3());
 p.traverse(o=>{if(!o.isSkinnedMesh)return;const B=/^Boca_/.test(o.name),J=/^Cejas_/.test(o.name);if(!B&&!J)return;
  o.skeleton.update();formas(o.geometry,pegado(o,C,B?BOCA:CEJA));o.material=B?sesgo(o.material):sesgoPelo(p.userData.av,o.material);o.updateMorphTargets();ms.push(o)});
 for(const o of c.ojos){formasOjo(o);o.updateMorphTargets();ms.push(o)}
 c.em={ms,w:new Float32Array(EMO.length),sucio:false};c.emo=null;c.emoF=1;c.emoH=0}
function aplica(E){for(const o of E.ms){const t=o.morphTargetInfluences;if(t)for(let i=0;i<E.w.length;i++)t[i]=E.w[i]}}
// upd(c,dt): cada cuadro desde AVCARA.upd (también lejos: es barato)
function upd(c,dt){const E=c.em;if(!E)return;if(c.emoH&&performance.now()>c.emoH){c.emo=null;c.emoH=0}
 const ti=c.emo in IDX?IDX[c.emo]:-1,f=c.emoF==null?1:c.emoF,a=1-Math.exp(-dt*12);let mov=false;
 for(let i=0;i<E.w.length;i++){const m=i===ti?f:0,v=E.w[i];if(v===m)continue;let nv=v+(m-v)*a;if(Math.abs(m-nv)<.004)nv=m;E.w[i]=nv;mov=true}
 if(mov)aplica(E)}
// cara(c,o): AV.cara con emo
function cara(c,o){c.emo=o.emo in IDX?o.emo:null;c.emoF=o.fuerza==null?1:cl(o.fuerza,0,1.2);c.emoH=c.emo&&o.ms?performance.now()+o.ms:0}
// fija(p,k,f): de golpe, sin transición (retratos 2D, hoja)
function fija(p,k,f){const c=p&&p.userData.av&&p.userData.av.cara;if(!c||!c.em)return;c.emo=k in IDX?k:null;c.emoF=f==null?1:f;c.emoH=0;
 c.em.w.fill(0);if(c.emo)c.em.w[IDX[c.emo]]=c.emoF;aplica(c.em)}

// hoja(cod,ver): las expresiones en 4 columnas; ver '3d', '2d' o los dos (cada expresión con su retrato 2D debajo). Para aprobar
async function hoja(cod,ver){cod=cod||(()=>{try{return localStorage.cont_av}catch(e){}})()||AV.azar();const T=THREE,S=240,ks=['',...EMO],N=4,L=26;
 const capas=ver==='3d'?['3d']:ver==='2d'?['2d']:['3d','2d'],F=Math.ceil(ks.length/N),alto=S*capas.length+L;
 const ren=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});ren.setPixelRatio(1);ren.setSize(S,S,false);ren.outputColorSpace=T.SRGBColorSpace;
 const esc=new T.Scene();esc.background=new T.Color('#e9dcc4');esc.add(new T.HemisphereLight(0xfff4e6,0x8a7560,2.2));const dl=new T.DirectionalLight(0xffffff,1.6);dl.position.set(1,2,3);esc.add(dl);
 const p=await AV.crear(cod);esc.add(p);AV.pose(p,'Reposo',0);const u=p.userData.av;if(u.mixer)u.mixer.update(0);p.updateMatrixWorld(true);
 const c=u.cara,O=c.ojos.map(o=>o.getWorldPosition(new T.Vector3())),M=O[0].clone().add(O[1]).multiplyScalar(.5),d=O[0].distanceTo(O[1]);
 const cam=new T.PerspectiveCamera(22,1,.01,100),fw=new T.Vector3(0,0,1).applyQuaternion(c.piv.getWorldQuaternion(new T.Quaternion())).multiplyScalar(c.fz);
 cam.position.copy(M).addScaledVector(fw,d*7.5);cam.position.y+=d*.4;cam.lookAt(M.x,M.y-d*.15,M.z);
 const H=document.createElement('canvas');H.width=S*N;H.height=alto*F;const g=H.getContext('2d');g.fillStyle='#2a211b';g.fillRect(0,0,H.width,H.height);
 g.font='600 17px system-ui';g.textAlign='center';
 for(let i=0;i<ks.length;i++){const x=i%N*S,y=(i/N|0)*alto;fija(p,ks[i]);
  for(let j=0;j<capas.length;j++){if(capas[j]==='3d'){ren.render(esc,cam);g.drawImage(ren.domElement,x,y+j*S)}
   else if(window.AV2D&&AV2D.CARAS){const r=await AV2D.retrato(cod,{tam:S,plano:'cara',giro:0,fondo:'#e9dcc4',...(ks[i]?AV2D.CARAS[ks[i]]:{})});g.drawImage(r,x,y+j*S,S,S)}}
  g.fillStyle='#f3e7d3';g.fillText(ks[i]||'normal',x+S/2,y+S*capas.length+19)}
 esc.remove(p);AV.quita&&AV.quita(p);ren.dispose();ren.forceContextLoss();
 const v=document.createElement('div');v.style.cssText='position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.6)';
 H.style.cssText='max-width:100vw;max-height:100vh;border-radius:12px';v.appendChild(H);v.onclick=()=>v.remove();document.body.appendChild(v);return H}

window.AVEMO={EMO,pon,ojo:o=>{formasOjo(o);o.updateMorphTargets()},upd,cara,fija,hoja,BOCA,CEJA,OJO};
if(/[?&]caras\b/.test(location.search))addEventListener('load',()=>{const q=(location.search.match(/[?&]caras=(\w+)/)||[])[1],go=()=>window.AV&&AV.crear?hoja(null,q):setTimeout(go,300);setTimeout(go,800)});
})();
