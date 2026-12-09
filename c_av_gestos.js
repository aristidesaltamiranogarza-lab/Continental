// AVG: gestos de cuerpo completo para el personaje (clips de Mixamo pasados al Rig con blender/anim_retarget.py -> modelos/personaje/anim_gestos.glb).
// El archivo se carga solo al primer uso (AVG.carga()). AVG.pon(p,n,{loop,fade,desde,hasta,queda,vel,fin}) mezcla el clip encima de todo
// (después de mov y AV.gesto); varios seguidos se funden. queda: se queda en el último cuadro (hasta: segundo donde para). n=null apaga con fundido.
// solo: RegExp de huesos que toca (p. ej. /^(columna|cabeza)$/ para que los brazos sigan con lo de abajo). AVG.fondo(p,n): bucle de fondo bajo los gestos
// (los gestos no lo apagan; AVG.fondo(p,null) sí).
// Clips: Cae, Aterriza, Saluda, Mira, Sorpresa, Asiente, Niega, Aplaude, Gusto, Presume, Piensa, Enterado, Espera (quieto).
(function(){
const URL_G=new URL('modelos/personaje/anim_gestos.glb?v=2',location.href).href;
const HUESO=/^(cadera|columna|cabeza|(hombro|brazo|antebrazo|mano|muslo|pierna|pie)_[ID])$/;
let clips=null,prom=null;
function carga(){return prom||(prom=CGLB.cargador().then(L=>new Promise(ok=>L.load(URL_G,g=>{clips={};for(const c of g.animations)clips[c.name]=c;ok(clips)},null,
 e=>{console.warn('[AVG] sin anim_gestos.glb',e);clips={};ok(clips)}))))}
function pistas(p,n){const u=p.userData.av,k=u.gest||(u.gest={});if(k[n])return k[n];const c=clips&&clips[n];if(!c)return null;const h=[];
 for(const t of c.tracks){const [nb,pr]=t.name.split('.');if(!HUESO.test(nb)||(pr!=='quaternion'&&!(pr==='position'&&nb==='cadera')))continue;
  const b=p.getObjectByName(nb);if(b)h.push([b,t.createInterpolant(),pr==='position'])}
 return k[n]={d:c.duration,h}}
function pon(p,n,o={}){const u=p&&p.userData.av;if(!u)return Promise.resolve(false);
 return carga().then(()=>{const L=u.unos||(u.unos=[]),f=Math.max(.02,o.fade==null?.25:o.fade);
  const fd=!!o.fondo;for(const x of L)if(x.out==null&&!!x.fondo===fd){x.out=x.t;x.fo=f}
  const c=n&&pistas(p,n);
  if(c){const d=o.desde||0,x={c,loop:fd||!!o.loop,t:d,desde:d,hasta:Math.min(o.hasta||c.d,c.d),fi:f,fo:f,vel:o.vel||1,queda:!!o.queda,fin:o.fin||null,out:null,fondo:fd,solo:o.solo||null};if(fd)L.unshift(x);else L.push(x)}
  u.hasta=Infinity;AV.vivo(p,0);return !!c})}
const fin=x=>{if(x.fin){const f=x.fin;x.fin=null;f()}};
function upd(p,u,dt){const L=u.unos;
 for(let i=0;i<L.length;i++){const x=L[i],c=x.c,lar=x.hasta-x.desde;x.t+=dt*x.vel;
  if(!x.loop&&x.t>=x.hasta){fin(x);if(!x.queda&&x.out==null){x.out=x.t;x.fo=x.fi}}
  let w=Math.min(1,(x.t-x.desde)/x.fi);if(x.out!=null)w=Math.min(w,1-(x.t-x.out)/x.fo);
  if(w<=0){if(x.out!=null)x.muerto=1;continue}
  const tt=x.loop?x.desde+(x.t-x.desde)%lar:Math.min(x.t,x.hasta-1e-3);
  for(const [b,it,ps] of c.h){if(x.solo&&!x.solo.test(b.name))continue;const v=it.evaluate(tt);if(ps)b.position.lerp(V.fromArray(v),w);else b.quaternion.slerp(Q.fromArray(v),w)}}
 if(L.some(x=>x.muerto)){u.unos=L.filter(x=>!x.muerto);if(!u.unos.length)u.hasta=performance.now()+100}}
const Q=new THREE.Quaternion(),V=new THREE.Vector3();
window.AVG={carga,pon,fondo:(p,n,o)=>pon(p,n,Object.assign({fade:.4},o,{fondo:true})),upd,dur:n=>clips&&clips[n]?clips[n].duration:0};
})();
