// c_bnv_gafete.js — BGAF: gafete colgado del cuello con tu nombre (paso Nombre del creador, c_bnv_crea.js).
// BGAF.pon(p) lo cuelga del hueso columna frente al pecho (mide la ropa que lleva); BGAF.nombre(p,'Don Joroch') lo reescribe con un
// vaivén; BGAF.upd(p) cada cuadro (entrada con rebote y vaivén amortiguado); BGAF.quita(p).
(function(){
const W=512,H=320,AN=.36,AL=AN*H/W;
function lienzo(){const c=document.createElement('canvas');c.width=W;c.height=H;return c}
function pinta(g,nom){const c=g.cv,x=c.getContext('2d'),r=36,f=getComputedStyle(document.body).getPropertyValue('--ui-font')||'sans-serif';
 x.clearRect(0,0,W,H);x.beginPath();x.roundRect(6,6,W-12,H-12,r);x.fillStyle='#F6EAD4';x.fill();
 x.save();x.clip();x.fillStyle='#C8643C';x.fillRect(0,0,W,92);x.restore();
 x.fillStyle='#3A2A22';x.beginPath();x.roundRect(W/2-34,22,68,16,8);x.fill();   // ranura del cordón
 x.fillStyle='#F6EAD4';x.font='800 34px '+f;x.textAlign='center';x.textBaseline='middle';x.fillText('Hola, soy',W/2,68);
 const t=String(nom||'').trim()||'…';let s=96;x.font='900 '+s+'px '+f;while(s>34&&x.measureText(t).width>W-56){s-=4;x.font='900 '+s+'px '+f}
 x.fillStyle='#2B211C';x.fillText(t,W/2,92+(H-92)/2+4);g.tx.needsUpdate=true}
function pon(p){if(!p||p.userData.gaf)return p&&p.userData.gaf;const T=THREE,col=p.getObjectByName('columna'),cab=p.getObjectByName('cabeza');if(!col||!cab)return null;
 p.updateMatrixWorld(true);const pc=p.worldToLocal(col.getWorldPosition(new T.Vector3())),pk=p.worldToLocal(cab.getWorldPosition(new T.Vector3()));
 const y=pc.y+(pk.y-pc.y)*.4,v=new T.Vector3();let z=-1;
 // frente del pecho a esa altura, con la ropa que lleva puesta (vértices ya con huesos)
 p.traverse(m=>{if(!m.isMesh||!m.visible||/^Pelo_|^Ojo_/.test(m.name))return;let q=m;while(q){if(!q.visible)return;q=q.parent}const P=m.geometry.attributes.position;
  for(let i=0;i<P.count;i+=2){m.getVertexPosition(i,v);v.applyMatrix4(m.matrixWorld);p.worldToLocal(v);if(Math.abs(v.y-y)<.06&&Math.abs(v.x)<.08&&v.z>z)z=v.z}});
 if(z<0)z=.2;
 const cv=lienzo(),tx=new T.CanvasTexture(cv);if('colorSpace' in tx)tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=4;
 const raiz=new T.Group();raiz.name='Gafete';
 const tarj=new T.Mesh(new T.PlaneGeometry(AN,AL),new T.MeshBasicMaterial({map:tx,transparent:true,toneMapped:false}));
 const piv=new T.Group();raiz.add(piv);tarj.position.set(0,-AL/2-.01,0);piv.add(tarj);   // piv: gira desde el cordón
 // cordón: de las esquinas de arriba al cuello
 const mc=new T.MeshLambertMaterial({color:0x2F6F73}),cuello=pk.y-.14;
 for(const s of [-1,1]){const a=new T.Vector3(s*.035,-.005,0),b=new T.Vector3(s*.085,cuello-y,-.05),L=a.distanceTo(b);
  const cd=new T.Mesh(new T.CylinderGeometry(.006,.006,L,6),mc);cd.position.copy(a).add(b).multiplyScalar(.5);cd.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.clone().sub(a).normalize());raiz.add(cd)}
 raiz.position.set(0,y+AL*.55,z+.02);raiz.rotation.x=-.12;
 // al hueso columna conservando dónde quedó
 p.add(raiz);p.updateMatrixWorld(true);col.attach(raiz);
 const g={raiz,piv,tarj,cv,tx,t0:performance.now(),sw:0,vs:0,s0:raiz.scale.x,nom:''};p.userData.gaf=g;raiz.scale.setScalar(.001);pinta(g,'');return g}
function nombre(p,n){const g=p&&p.userData.gaf;if(!g||g.nom===n)return;g.nom=n;pinta(g,n);g.vs+=.9}
function upd(p,dt){const g=p&&p.userData.gaf;if(!g)return;const u=(performance.now()-g.t0)/550;
 const e=u>=1?1:1-Math.pow(1-u,3)*Math.cos(u*Math.PI*1.6);g.raiz.scale.setScalar(g.s0*Math.max(.001,e));
 const h=Math.min(dt||1/60,.05);g.vs+=(-90*g.sw-6*g.vs)*h;g.sw+=g.vs*h;g.piv.rotation.z=g.sw*.3}
function quita(p){const g=p&&p.userData.gaf;if(!g)return;g.raiz.parent&&g.raiz.parent.remove(g.raiz);g.tx.dispose();g.raiz.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose()});delete p.userData.gaf}
window.BGAF={pon,nombre,upd,quita};
})();
