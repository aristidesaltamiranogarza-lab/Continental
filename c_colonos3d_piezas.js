// c_colonos3d_piezas.js — CO3P: poblado, ciudad y camino nuevos de Colonos (calidad Completo; blender/colonos_piezas_exporta.py → modelos/colonos/piezas.glb).
// Cada pieza son dos mallas con color de vértice (color x AO): <tipo>_f fija y <tipo>_j que toma el color del jugador.
// CO3P.pieza(w,col) da un grupo listo ('p' poblado, 'u' ciudad, 'c' camino) o null si no hay (entonces CO3 usa CO3K.pieza). ?co=codigo o ?co=kit lo apagan.
(function(){
if(typeof THREE==='undefined')return;
const V='3',OFF=/[?&]co=(codigo|kit)\b/.test(location.search),NOM={p:'poblado',u:'ciudad',c:'camino',b:'barco'},VN='1';   // VN: versión de nav.glb (Navegantes: barco, pirata, niebla; blender/colonos_nav_piezas.py)
const on=()=>!OFF&&window.coCal&&coCal()!=='medio'&&!!window.CGLB;
let G=null,P=null;const MJ={};   // G[nombre] = {geo, M: matriz del nodo}; MJ[color] = material del jugador
const std=c=>new THREE.MeshStandardMaterial({color:c,roughness:.78,metalness:0,vertexColors:true});
let MF=null;
function baja(){if(P||!on())return P;return P=CGLB.cargador().then(Ld=>Promise.all(['piezas.glb?v='+V,'nav.glb?v='+VN].map(u=>Ld.loadAsync('modelos/colonos/'+u).catch(()=>null)))).then(L=>{const g={};L.forEach(gl=>{if(!gl)return;gl.scene.updateMatrixWorld(true);gl.scene.traverse(o=>{if(o.isMesh)g[o.name]={geo:o.geometry,M:o.matrixWorld.clone()}})});G=g;CO3P.ok=true;return true})
 .catch(e=>{console.warn('Colonos piezas:',e);return false})}
function pieza(w,col){if(!on())return null;if(!G){baja();return null}const n0=NOM[w];if(!n0)return null;const n=lodN(n0);
 const g=new THREE.Group();MF=MF||std(0xffffff);
 [['_f',MF],['_j',MJ[col]||(MJ[col]=std(col))]].forEach(([s,m])=>{const e=G[n+s];if(!e)return;const x=new THREE.Mesh(e.geo,m);x.applyMatrix4(e.M);if(w==='p'||w==='u'){x.scale.multiplyScalar(CO3P.ES);x.position.multiplyScalar(CO3P.ES)}   // el GLB cuantizado trae su escala en el nodo
 x.castShadow=x.receiveShadow=true;x.layers.set(5);REG.add(x);g.add(x)});
 return g.children.length?g:null}
// lote(SC), cada cuadro antes de dibujar: las mallas de las piezas no se dibujan (capa 5); cada par geometría+material visible va como copia
// en una InstancedMesh (60 piezas = ~10 dibujos en vez de 125). Las piezas siguen siendo objetos normales para animar, esconder o cambiar material.
const REG=new Set(),LT=new Map(),LS=new Map();
function lote(SC){if(!REG.size&&!LT.size)return;SC.updateMatrixWorld();LS.forEach(l=>l.length=0);
 for(const x of REG){let v=x,vis=true;for(;v&&v!==SC;v=v.parent)if(!v.visible)vis=false;if(!v){if(x._lt)REG.delete(x);continue}x._lt=1;if(!vis)continue;   // quitada de la escena: fuera
  const k=x.geometry.uuid+'|'+x.material.uuid;let l=LS.get(k);if(!l)LS.set(k,l=[]);l.push(x)}
 LS.forEach((l,k)=>{let m=LT.get(k);if(!l.length){if(m)m.count=0;return}
  if(!m||m.instanceMatrix.count<l.length||m.material!==l[0].material){if(m){m.parent&&m.parent.remove(m);m.dispose()}m=new THREE.InstancedMesh(l[0].geometry,l[0].material,Math.max(16,l.length*2));m.castShadow=m.receiveShadow=true;m.frustumCulled=false;LT.set(k,m)}
  if(m.parent!==SC)SC.add(m);m.count=l.length;l.forEach((x,i)=>m.setMatrixAt(i,x.matrixWorld));m.instanceMatrix.needsUpdate=true})}
// Navegantes: en Alto va el LOD (<nombre>_l); pirata fijo (sin color de jugador); niebla(): geometría de la loseta tapada para CO3K.terreno (null si no hay)
const lodN=n=>coCal()==='alto'&&G[n+'_l_f']?n+'_l':n;
function pirata(){if(!on()||!G||!G.pirata_f)return null;MF=MF||std(0xffffff);const e=G[lodN('pirata')+'_f'],x=new THREE.Mesh(e.geo,MF);x.applyMatrix4(e.M);x.castShadow=x.receiveShadow=true;x.layers.set(5);REG.add(x);const g=new THREE.Group();g.add(x);return g}
const GX=[THREE.BufferAttribute.prototype.getX,THREE.BufferAttribute.prototype.getY,THREE.BufferAttribute.prototype.getZ,THREE.BufferAttribute.prototype.getW];   // desnormalizan
function niebla(){if(!on()||!G||!G.niebla_f)return null;const e=G[lodN('niebla')+'_f'],g=new THREE.BufferGeometry();for(const k in e.geo.attributes){const A=e.geo.attributes[k],n=A.count,c=A.itemSize,f=new Float32Array(n*c);for(let i=0;i<n;i++)for(let j=0;j<c;j++)f[i*c+j]=GX[j].call(A,i);g.setAttribute(k,new THREE.BufferAttribute(f,c))}if(e.geo.index)g.setIndex(e.geo.index.clone());g.applyMatrix4(e.M);   // a float: la posición cuantizada no aguanta la transformación
 if(g.attributes.normal==null)g.computeVertexNormals();return g}
window.CO3P={on,pieza,pirata,niebla,baja,lote,ok:false,ES:+(localStorage.getItem('co_pzes')||1.7)};   // ES: escala de poblado y ciudad sobre TAM M (de lejos se perdían); para probar: localStorage co_pzes
if(on())baja();
})();
