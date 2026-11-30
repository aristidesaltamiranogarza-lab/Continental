// c_colonos3d_glb.js — CO3G: losetas de Colonos modeladas en Blender (calidad Media; blender/colonos_kit_exporta.py → modelos/colonos/kit.glb).
// CO3G.carga() baja el kit una vez; CO3G.geo(t,n) → geometría nueva (posición, normal, color) de la loseta tipo t con el disco del número,
// o null mientras no llega (CO3K usa entonces su diorama de código). ?co=codigo deja siempre las de código.
(function(){
if(typeof THREE==='undefined')return;
const V='2',URL='modelos/colonos/kit.glb?v='+V,KX=.97,TOPE=/[?&]co=codigo\b/.test(location.search);
let P=null;const G={};   // G[tipo] = {pos,nor,col} Float32 ya en unidades de CO3K
function toma(m,alto){const g=m.geometry,M=m.matrixWorld,Y=window.CO3K?CO3K.TOP:.29,ix=g.index,n=ix?ix.count:g.attributes.position.count;
 const p=g.attributes.position,q=g.attributes.normal,c=g.attributes.color,pos=new Float32Array(n*3),nor=new Float32Array(n*3),col=new Float32Array(n*3);
 const v=new THREE.Vector3(),w=new THREE.Vector3(),N=new THREE.Matrix3().getNormalMatrix(M);
 for(let k=0;k<n;k++){const j=ix?ix.getX(k):k,b=k*3;v.fromBufferAttribute(p,j).applyMatrix4(M);pos[b]=v.x*KX;pos[b+1]=v.y+Y-alto;pos[b+2]=v.z*KX;
  if(q){w.fromBufferAttribute(q,j).applyMatrix3(N).normalize();nor[b]=w.x;nor[b+1]=w.y;nor[b+2]=w.z}
  if(c){col[b]=c.getX(j);col[b+1]=c.getY(j);col[b+2]=c.getZ(j)}else col[b]=col[b+1]=col[b+2]=1}
 return {pos,nor,col}}
let D0=null;   // disco claro bajo el número (como el de CO3K)
function disco(){if(D0)return D0;const Y=window.CO3K?CO3K.TOP:.29,g=new THREE.CylinderGeometry(.36,.36,.04,28).toNonIndexed();g.translate(0,Y+.02,0);
 const n=g.attributes.position.count,c=new THREE.Color('#E8D9BB'),col=new Float32Array(n*3);for(let i=0;i<n;i++){col[i*3]=c.r;col[i*3+1]=c.g;col[i*3+2]=c.b}
 D0={pos:g.attributes.position.array,nor:g.attributes.normal.array,col};g.dispose();return D0}
function geo(t,num){if(TOPE)return null;const k=window.COLD&&COLD.TER[t],a=k&&G[k];if(!a)return null;const L=num?[a,disco()]:[a];
 const n=L.reduce((s,x)=>s+x.pos.length,0),pos=new Float32Array(n),nor=new Float32Array(n),col=new Float32Array(n);let o=0;
 L.forEach(x=>{pos.set(x.pos,o);nor.set(x.nor,o);col.set(x.col,o);o+=x.pos.length});
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('normal',new THREE.BufferAttribute(nor,3));g.setAttribute('color',new THREE.BufferAttribute(col,3));g.computeBoundingSphere();return g}
function carga(){if(TOPE||!window.CGLB)return Promise.resolve(false);
 return P||(P=CGLB.cargador().then(Ld=>Ld.loadAsync(URL)).then(gl=>{gl.scene.updateMatrixWorld(true);
  gl.scene.traverse(o=>{if(!o.isMesh)return;const nm=(o.name||'').replace(/^co_/,'').replace(/_\d+$/,''),pa=o.parent&&o.parent.name&&o.parent.name.replace(/^co_/,''),k=G[nm]?null:(COLD.TER.includes(nm)?nm:COLD.TER.includes(pa)?pa:null);
   if(k){const ud=(o.userData&&o.userData.alto!=null?o.userData:o.parent&&o.parent.userData)||{};G[k]=toma(o,ud.alto||.46)}});
  return Object.keys(G).length>0}).catch(e=>{console.warn('Colonos kit:',e);P=null;return false}))}   // P=null: la siguiente carga() lo vuelve a pedir
window.CO3G={carga,geo,listo:()=>Object.keys(G).length>0};
})();
