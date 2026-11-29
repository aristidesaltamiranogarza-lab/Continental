// c_colonos3d_jugadas.js — CO3J: animaciones de un instante de las jugadas en la mesa 3D (Alto y Ultra; Medio igual, no cuesta nada en reposo).
// CO3J.cosecha(IS,G,s): al salir los dados, las fichas con ese número saltan girando y un aro cálido se abre bajo la loseta.
// CO3J.step(now) lo llama el bucle de c_colonos3d.js; devuelve true mientras hay algo moviéndose.
(function(){
if(typeof THREE==='undefined')return;
const PI=Math.PI,L=[];let GR=null;
const RMo=()=>typeof RM!=='undefined'?!!RM:matchMedia('(prefers-reduced-motion:reduce)').matches;
function aro(T,col,t0){GR=GR||new THREE.RingGeometry(.8,1.02,48).rotateX(-PI/2);
 const m=new THREE.Mesh(GR,new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false}));
 m.position.y=.17;m.renderOrder=2;T.g.add(m);L.push({ty:'aro',o:m,t0,dur:400,fin:()=>{m.parent&&m.parent.remove(m);m.material.dispose()}})}
function ficha(T,t0){const ns=T.g.children.slice(T.top!=null?0:1,2);   // en Alto la tapa y su número; en Medio solo el número (la loseta es children[0])
 ns.forEach(o=>{const v=L.find(a=>a.o===o),z=o.rotation.x?'z':'y';L.push({ty:'ficha',o,t0,dur:250,y0:v?v.y0:o.position.y,z,r0:v?v.r0:o.rotation[z]});if(v)L.splice(L.indexOf(v),1)})}
window.CO3J={
 cosecha(IS,G,s){if(!IS||!G||RMo())return;const t0=performance.now();
  IS.tierra.forEach((T,i)=>{const h=G.hx[i];if(!T||!h||h.n!==s||!COLD.prod(h.t)||i===G.rob)return;
   ficha(T,t0+i%3*30);aro(T,h.n==6||h.n==8?'#E8A070':'#E9C48A',t0+40)})},
 step(now){for(let i=L.length-1;i>=0;i--){const a=L[i],u=Math.min(1,(now-a.t0)/a.dur);if(u<0)continue;const o=a.o;
   if(a.ty=='ficha'){const e=u*u*(3-2*u);o.position.y=a.y0+Math.sin(PI*u)*.32;o.rotation[a.z]=a.r0+e*PI*2;if(u>=1){o.position.y=a.y0;o.rotation[a.z]=a.r0}}   // vuelta completa: el número queda derecho
   else if(a.ty=='aro'){const e=1-Math.pow(1-u,2);o.scale.setScalar(.92+.38*e);o.material.opacity=.32*Math.sin(PI*Math.min(1,u*1.15))}
   if(u>=1){L.splice(i,1);if(a.fin)a.fin()}}
  return L.length>0}};
})();
