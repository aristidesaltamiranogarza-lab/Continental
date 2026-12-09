// c_bnv_que.js — BQUE: qué es Gamemash, en 3 momentos de una línea, con tu personaje caminando por un corte de la casa
// (juegos en su mesa, invitar con enlace, bots que llenan la mesa). Lo abre c_bnv_crea.js al terminar el creador, encima de su salida;
// al cerrar marca en la portada la opción recomendada (Plano o Casa). Tocar adelanta; Saltar cierra. BQUE.abrir(alFin).
(function(){
const css=document.createElement('style');css.textContent=`
#bque{position:fixed;inset:0;z-index:1005;overflow:hidden;background:radial-gradient(ellipse 80% 60% at 50% 100%,#33252B,transparent 70%),linear-gradient(180deg,#0F0C10,#1D161A);opacity:0;transition:opacity .6s;cursor:pointer;-webkit-tap-highlight-color:transparent}
#bque.ve{opacity:1}#bque.sale{opacity:0;transition:opacity .7s}
#bque .bq-tira{position:absolute;inset:0;display:flex;width:300vw;transition:transform 1.5s cubic-bezier(.45,0,.3,1)}
#bque .bq-sala{flex:none;width:100vw;height:100%;position:relative}
#bque .bq-sala svg{position:absolute;left:4%;right:4%;bottom:6%;width:92%;height:72%}
#bque .bq-tx{position:absolute;left:0;right:0;top:12%;display:grid;place-items:center;font:900 clamp(24px,5.6vmin,44px)/1.15 var(--ui-font);color:#F3E2C4;text-align:center;padding:0 18px;pointer-events:none}
#bque .bq-tx span{grid-area:1/1;opacity:0;filter:blur(8px);transform:translateY(12px);transition:opacity .7s,filter .7s,transform .7s cubic-bezier(.2,.8,.3,1)}
#bque .bq-tx span.on{opacity:1;filter:none;transform:none}#bque .bq-tx span.va{opacity:0;transform:translateY(-16px);filter:blur(6px)}
#bque .bq-tx b{color:var(--ui-accent)}
#bque canvas{position:absolute;pointer-events:none}
#bque .bq-pts{position:absolute;left:50%;bottom:max(14px,env(safe-area-inset-bottom));translate:-50% 0;display:flex;gap:8px}
#bque .bq-pts i{width:8px;height:8px;border-radius:99px;background:#F3E2C4;opacity:.25;transition:opacity .4s,width .4s}#bque .bq-pts i.on{opacity:.9;width:22px}
#bque .bq-salta{position:absolute;right:max(14px,env(safe-area-inset-right));bottom:max(6px,env(safe-area-inset-bottom));font:600 13px var(--ui-font);color:#F3E2C4;opacity:.55;background:none;border:0;padding:10px;cursor:pointer}
#port .pt-op.pt-marca .pt-go{animation:bqMarca 1.3s cubic-bezier(.3,1.4,.5,1) .35s 2}
@keyframes bqMarca{0%,100%{transform:none;box-shadow:0 0 0 0 transparent}35%{transform:scale(1.045);box-shadow:0 0 0 6px color-mix(in srgb,var(--ui-accent),transparent 55%)}}
@media (prefers-reduced-motion:reduce){#bque .bq-tira{transition-duration:.01s}}`;
document.head.appendChild(css);
// el corte: losa y muros cortados oscuros con filo claro, como plano de arquitecto; muebles en el lado derecho (tú caminas al centro)
const LOSA='<path d="M0 26h400v14H0zM0 232h400v28H0z" fill="#1D161A" stroke="#F3E2C4" stroke-opacity=".35" stroke-width="1.2"/><path d="M0 40h400v192H0z" fill="#3B2B2F"/><path d="M0 222h400v10H0z" fill="#5A3F33"/>';
const LAMP=x=>`<path d="M${x} 40v58" stroke="#F3E2C4" stroke-opacity=".4"/><path d="M${x-14} 108l6-12h16l6 12z" fill="#C8643C"/><ellipse cx="${x}" cy="200" rx="86" ry="22" fill="#FFE2AF" opacity=".08"/>`;
const MESA=(x,y)=>`<path d="M${x-6} ${y+10}h12v${222-y-10}h-12z" fill="#7A4C32"/><ellipse cx="${x}" cy="${y+4}" rx="64" ry="15" fill="#5A3624"/><ellipse cx="${x}" cy="${y}" rx="62" ry="13" fill="#2F6F73"/>`;
const CARTA=(x,y,r,c)=>`<rect x="${x}" y="${y}" width="13" height="18" rx="2.5" transform="rotate(${r} ${x+6} ${y+9})" fill="#F6EAD4" stroke="${c}" stroke-width="1.4"/>`;
const MANI=(x,y)=>`<path d="M${x-15} ${y+44}c0-22 6-30 15-30s15 8 15 30z" fill="#8E8781"/><circle cx="${x}" cy="${y}" r="15" fill="#8E8781"/>`;
const SALAS=[
 {tx:'Una casa llena de <b>juegos</b>.',g:'Presume',svg:LOSA+'<rect x="42" y="80" width="56" height="70" rx="4" fill="#FFE2AF" opacity=".16"/><path d="M70 80v70M42 115h56" stroke="#1D161A" stroke-width="3"/>'+LAMP(300)+MESA(300,186)+CARTA(270,174,-18,'#C8643C')+CARTA(284,171,-6,'#2E3F5C')+CARTA(298,170,6,'#C8643C')+CARTA(312,172,18,'#2E3F5C')+'<rect x="330" y="176" width="10" height="10" rx="2" fill="#F6EAD4"/>'},
 {tx:'Invita con un <b>enlace</b>.',g:'Saluda',svg:LOSA+'<path d="M40 222V110h66v112" fill="#2A1E22"/><path d="M106 222l26 8V102l-26 8z" fill="#7A4C32"/><path d="M40 222h66l70 10H30z" fill="#FFE2AF" opacity=".1"/>'+
  '<g transform="translate(262 90) rotate(-6)"><rect width="92" height="74" rx="10" fill="#F6EAD4"/><rect width="92" height="20" rx="10" fill="#C8643C"/><path d="M0 14h92v6H0z" fill="#C8643C"/><g fill="none" stroke="#2F6F73" stroke-width="5" stroke-linecap="round"><path d="M30 52l-6 6a8 8 0 0 1-11-11l8-8a8 8 0 0 1 11 0"/><path d="M40 42l6-6a8 8 0 0 1 11 11l-8 8a8 8 0 0 1-11 0"/><path d="M30 48l12-10"/></g><g fill="#2B211C"><rect x="64" y="32" width="18" height="18" rx="2"/></g><rect x="68" y="36" width="10" height="10" fill="#F6EAD4"/><rect x="71" y="39" width="4" height="4" fill="#2B211C"/></g>'+
  '<path d="M262 150c-40 30-90 40-130 30" fill="none" stroke="#F3E2C4" stroke-opacity=".45" stroke-width="2" stroke-dasharray="4 7"/>'},
 {tx:'¿Faltan amigos? Juegan <b>bots</b>.',g:'Asiente',svg:LOSA+LAMP(300)+MANI(262,138)+MANI(338,138)+MESA(300,186)+CARTA(258,176,-10,'#C8643C')+CARTA(330,176,10,'#2E3F5C')+CARTA(294,172,0,'#C8643C')}];
let el=null,r=null,k=-1,T=[],alFin=null,anda=false;
const at=(ms,f)=>T.push(setTimeout(()=>{if(el)f()},ms));
function personaje(){if(!window.THREE||!window.AV)return;const cv=document.createElement('canvas');el.appendChild(cv);
 const ren=new THREE.WebGLRenderer({canvas:cv,antialias:true,alpha:true});ren.setPixelRatio(Math.min(1.5,devicePixelRatio||1));if('outputColorSpace' in ren)ren.outputColorSpace=THREE.SRGBColorSpace;
 const esc=new THREE.Scene(),cam=new THREE.OrthographicCamera(-1,1,1,-1,.1,30);cam.position.set(0,1.6,10);
 esc.add(new THREE.HemisphereLight(0xfff4e6,0x6b4a35,1.7));const d=new THREE.DirectionalLight(0xffe2af,1.7);d.position.set(2,4,5);esc.add(d);
 r={ren,esc,cam,cv,p:null,w:0,ph:0,ry:0,t:performance.now(),raf:0};
 AV.crear(AV.mio()).then(p=>{if(!r||r.ren!==ren)return AV.quita(p);r.p=p;esc.add(p);AV.pose(p,'Reposo',0);if(AV.cara)AV.cara(p,{mira:cam,cam});if(window.AVG)AVG.fondo(p,'Espera',{fade:.4})}).catch(e=>console.warn('[BQUE]',e));
 if(window.AVG)AVG.carga();
 const cuadro=()=>{if(!r||r.ren!==ren)return;r.raf=requestAnimationFrame(cuadro);const t=performance.now(),dt=Math.min(.05,(t-r.t)/1000);r.t=t;
  // lugar: los pies sobre el piso del corte (la misma escala que sus muebles)
  const s=el.querySelector('.bq-sala svg');if(!s)return;const b=s.getBoundingClientRect(),e=Math.min(b.width/400,b.height/260),piso=b.top+(b.height-260*e)+222*e,alto=120*e,W=alto*1.1,H=alto*1.25;
  cv.style.cssText=`left:${(innerWidth-W)/2}px;top:${piso-H+alto*.04}px;width:${W}px;height:${H}px`;
  if(cv.width!==Math.round(W*ren.getPixelRatio())){ren.setSize(W,H,false);const V=2.82*1.25,a=W/H;cam.left=-V*a/2;cam.right=V*a/2;cam.top=V-.12;cam.bottom=-.12;cam.position.y=0;cam.updateProjectionMatrix()}
  const p=r.p;if(p){r.w+=((anda?1:0)-r.w)*Math.min(1,dt*8);r.ph+=r.w*dt*6.2;
   r.ry=anda?Math.PI/2:.35;p.rotation.y+=(r.ry-p.rotation.y)*Math.min(1,dt*9);
   AV.mueve(p,{w:r.w,ph:r.ph,t:t});p.position.y=-Math.abs(Math.sin(r.ph))*.06*r.w}
  ren.render(esc,cam)};cuadro()}
function linea(n){const s=el.querySelectorAll('.bq-tx span');s.forEach((x,j)=>{x.classList.toggle('on',j===n);x.classList.toggle('va',j<n)});
 el.querySelectorAll('.bq-pts i').forEach((x,j)=>x.classList.toggle('on',j===n))}
function nota(fs){if(window.BINT&&BINT.nota)fs.forEach((f,j)=>BINT.nota(f,j*.07,.5,.035,'triangle'))}
// sala(n): camina hasta la sala n (la tira se corre mientras él da pasos en su lugar), voltea, línea y gesto
function sala(n){if(!el)return;T.forEach(clearTimeout);T=[];if(n>=SALAS.length)return cierra();k=n;
 const p=r&&r.p,ir=()=>{anda=false;linea(n);nota([[523,659],[587,740],[659,831]][n]);if(p&&window.AVG)AVG.pon(p,SALAS[n].g,{fade:.25});at(2700,()=>sala(n+1))};
 if(n===0){at(500,ir);return}
 linea(-1);anda=true;if(p&&window.AVG)AVG.pon(p,null);el.querySelector('.bq-tira').style.transform=`translateX(${-n*100}vw)`;at(1550,ir)}
function abrir(fin){if(el)return false;alFin=fin||null;k=-1;anda=false;
 el=document.createElement('div');el.id='bque';el.setAttribute('role','dialog');el.setAttribute('aria-label','Qué es Gamemash');
 el.innerHTML=`<div class="bq-tira">${SALAS.map(s=>`<div class="bq-sala"><svg viewBox="0 0 400 260" preserveAspectRatio="xMidYMax meet" aria-hidden="true">${s.svg}</svg></div>`).join('')}</div>
<div class="bq-tx" aria-live="polite">${SALAS.map(s=>`<span>${s.tx}</span>`).join('')}</div><div class="bq-pts">${SALAS.map(()=>'<i></i>').join('')}</div><button type="button" class="bq-salta">Saltar</button>`;
 document.body.appendChild(el);personaje();requestAnimationFrame(()=>el&&el.classList.add('ve'));
 el.querySelector('.bq-salta').onclick=e=>{e.stopPropagation();cierra()};
 el.onclick=()=>{if(!anda&&k>=0)sala(k+1)};
 sala(0);return true}
function marca(){const x=document.querySelector('#port .pt-rec'),op=x&&x.closest('.pt-op');if(!op)return;op.classList.remove('pt-marca');void op.offsetWidth;op.classList.add('pt-marca')}
function cierra(){if(!el||el.classList.contains('sale'))return;T.forEach(clearTimeout);T=[];const e=el;e.classList.add('sale');
 setTimeout(()=>{if(r){cancelAnimationFrame(r.raf);if(r.p){if(window.AVG){AVG.fondo(r.p,null);AVG.pon(r.p,null)}AV.quita(r.p)}r.ren.dispose();r.ren.forceContextLoss&&r.ren.forceContextLoss();r=null}
  e.remove();if(el===e)el=null;marca();const f=alFin;alFin=null;if(f)f()},750)}
window.BQUE={abrir,cierra,abierto:()=>!!el};
// ?que: abre solo esta escena al cargar (para probarla)
if(/[?&]que/.test(location.search))addEventListener('load',()=>setTimeout(()=>abrir(),1500));
})();
