// c_colonos_bustos.js — BUS: en Colonos 3D (Ultra; Alto solo en escritorio) los retratos de los jugadores (.co-pt / .co-yo) son el personaje en 3D:
// busto con su animación de reposo (clip Quieto de AV) y reacciones por código (feliz brinca, sorpresa se echa atrás, enojo sacude, triste se encoge).
// Un solo renderizador chico fuera de pantalla: dibuja cada busto y lo copia a un lienzo 2D dentro del círculo (15 por segundo; 60 mientras reacciona).
// Colores apagados en las fichas (clase co-bus en <html>). Se engancha a CO3.reac / M2D.reac. ?u=nobustos lo apaga.
(function(){
if(typeof THREE==='undefined')return;
const OFF=/[?&]u=[^&]*nobustos/.test(location.search),MOVC=matchMedia('(pointer:coarse)').matches,RMo=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const SEL='.co-pt .m2d-pt:not([data-f]),.co-yo .m2d-pt:not([data-f])',PX=Math.min(2,devicePixelRatio||1),GIRO=.35;
const B=new Map(),CV=new WeakMap(),RE={};   // B: código → {p,c,h,cy,d,i}; CV: span → lienzo; RE: jugador → reacción
let R=null,SC=null,CA=null,tR=0,on=false,cuantos=0;
const quiere=()=>!OFF&&!RMo()&&window.coCal&&window.CO3&&CO3.usa()&&(coCal()==='ultra'||(coCal()==='alto'&&!MOVC))&&!!document.querySelector('#co3root.on');
function arma(){if(R)return true;try{R=new THREE.WebGLRenderer({antialias:true,alpha:true});}catch(e){return false}
 R.setPixelRatio(1);R.outputColorSpace=THREE.SRGBColorSpace;R.setClearColor(0,0);
 SC=new THREE.Scene();CA=new THREE.PerspectiveCamera(24,1,.05,50);
 SC.add(new THREE.HemisphereLight(0xffeedc,0x4a3526,1.5));const d=new THREE.DirectionalLight(0xffe2bf,1.9);d.position.set(1.6,2.6,3.2);SC.add(d);
 const f=new THREE.DirectionalLight(0xbfd0ea,.45);f.position.set(-2.5,1.2,-1.5);SC.add(f);return true}
function bus(c){let b=B.get(c);if(b)return b;b={p:null,i:cuantos++};B.set(c,b);
 if(window.AV)AV.crear(c).then(p=>{if(!B.has(c))return AV.quita&&AV.quita(p);AV.pose(p,'Reposo',0);p.visible=false;SC.add(p);
  p.updateMatrixWorld(true);const x=new THREE.Box3().setFromObject(p),h=x.max.y-x.min.y;Object.assign(b,{p,h,cy:x.max.y-h*.22,d:h*.34/Math.tan(12*Math.PI/180)})}).catch(()=>{});
 return b}
// reacción: env sube rápido, se sostiene y baja; todo relativo a la altura h del personaje
function mueve(b,r,now){const p=b.p,t=now/1000,ph=b.i*1.7;let cx=Math.sin(t*.37+ph)*.05,cy=Math.sin(t*.23+ph)*.16,y=0,rx=0,rz=0,s=1;
 if(r){const u=(now-r.t0)/r.ms,e=u<.12?u/.12:u>.75?Math.max(0,(1-u)/.25):1,k=now-r.t0;
  if(r.t==='feliz'){y=Math.abs(Math.sin(k*.0125))*b.h*.045*e;cx-=.22*e;cy*=1-e}
  else if(r.t==='sorpresa'){rx=-.13*e;cx-=.28*e;s=1+.05*e*Math.max(0,1-k/400)}
  else if(r.t==='enojo'){rz=Math.sin(k*.05)*.045*e;cx+=.2*e;cy=cy*(1-e)+Math.sin(k*.03)*.14*e}
  else if(r.t==='triste'){y=-b.h*.035*e;rx=.09*e;cx+=.38*e;cy*=1-e}}
 p.position.set(0,y,0);p.rotation.set(rx,0,rz);p.scale.setScalar(s);AV.gesto(p,{cx,cy})}
function pinta(b,now,lado){const p=b.p;mueve(b,REb(b),now);p.visible=true;
 CA.position.set(Math.sin(GIRO)*b.d,b.cy+b.h*.02,Math.cos(GIRO)*b.d);CA.lookAt(0,b.cy,0);
 if(R.domElement.width!==lado){R.setSize(lado,lado,false)}R.render(SC,CA);p.visible=false}
function REb(b){for(const k in RE){const r=RE[k];if(r.c===b.c&&performance.now()-r.t0<r.ms)return r}return null}
function reac(k,t,ms){if(!on||!/^(feliz|sorpresa|enojo|triste)$/.test(t))return;const s=document.querySelector(`.co-pt .m2d-pt[data-k="${k}"],.co-yo .m2d-pt[data-k="${k}"]`);
 const c=s&&s.dataset.c;if(c)RE[k]={c,t,t0:performance.now(),ms:Math.max(1400,ms||2200)}}
function engancha(){if(window.CO3&&CO3.reac&&!CO3.reac._b){const o=CO3.reac;CO3.reac=function(k,c){reac(k,c);return o.apply(this,arguments)};CO3.reac._b=1}
 if(window.M2D&&M2D.reac&&!M2D.reac._b){const o=M2D.reac;M2D.reac=function(k,c,ms){reac(k,c,ms);return o.apply(this,arguments)};M2D.reac._b=1}}
function apaga(){on=false;document.documentElement.classList.remove('co-bus');document.querySelectorAll('.m2d-pt.b3').forEach(s=>s.classList.remove('b3'))}
// cada cuadro: el círculo que acaba de aparecer (la interfaz se rearma) recibe su lienzo con el último dibujo, sin parpadeo;
// el dibujo nuevo va a 15 por segundo (60 mientras alguien reacciona), una vez por persona, y se copia a sus otros lugares
const ULT=new Map();
function copia(cv,f){const x=cv.getContext('2d');x.clearRect(0,0,cv.width,cv.height);x.drawImage(f,0,0,cv.width,cv.height)}
function cuadro(now){requestAnimationFrame(cuadro);engancha();
 if(!quiere()){if(on)apaga();return}if(!window.AV||!arma())return;
 if(!on){on=true;document.documentElement.classList.add('co-bus')}
 const S=[...document.querySelectorAll(SEL)];let lado=0;S.forEach(s=>{lado=Math.max(lado,Math.round(s.clientWidth*PX))});lado=Math.min(160,Math.max(48,lado));
 S.forEach(s=>{const c=s.dataset.c;if(!c)return;const b=bus(c);b.c=c;if(!b.p)return;let cv=CV.get(s);
  if(!cv){cv=document.createElement('canvas');cv.className='co-b3';CV.set(s,cv)}if(cv.width!==lado){cv.width=cv.height=lado}
  if(cv.parentNode!==s){s.appendChild(cv);const u=ULT.get(c);if(u&&u!==cv)copia(cv,u)}if(!s.classList.contains('b3'))s.classList.add('b3')});
 const reacc=Object.keys(RE).some(k=>now-RE[k].t0<RE[k].ms);if(now-tR<(reacc?14:62))return;tR=now;
 const hecho=new Map();
 S.forEach(s=>{const c=s.dataset.c,cv=CV.get(s),b=B.get(c);if(!cv||!b||!b.p)return;const f=hecho.get(c);
  if(f){copia(cv,f);return}pinta(b,now,lado);copia(cv,R.domElement);hecho.set(c,cv);ULT.set(c,cv)})}
requestAnimationFrame(cuadro);
window.BUS={reac,get on(){return on}};
})();
