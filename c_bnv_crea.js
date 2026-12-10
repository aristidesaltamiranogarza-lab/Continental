// c_bnv_crea.js — BCREA: la primera vez, tras la puerta de la portada (c_bnv_intro.js), un cuarto oscuro con un foco: "¿Cómo quieres verte?"
// Un maniquí gris, cabizbajo, sin pelo ni cara, es tu personaje: MIPJ.abrir({escena}) pone pasos Cuerpo, Pelo, Cara, Ropa y en cada
// paso esa parte toma su color (destello, rebote y un gesto de cuerpo entero, AVG de c_av_gestos.js). Cae del techo y aterriza en cuclillas;
// al tomar cuerpo se levanta. Al terminar aplaude, saluda y vuelve a la
// portada. BCREA.abrir(alSalir). Se carga junto a c_bnv_intro.js (usa MIPJ y AV ya en marcha).
(function(){
const css=document.createElement('style');css.textContent=`
#bcrea{position:fixed;inset:0;z-index:1002;background:radial-gradient(ellipse 70% 50% at 50% 100%,#2C2026,transparent 70%),linear-gradient(180deg,#0F0C10,#1D161A);opacity:0;transition:opacity .5s}
#bcrea.ve{opacity:1}#bcrea.sale{opacity:0;transition:opacity .7s .1s}
#bcrea .bc-tit{position:absolute;left:0;right:0;top:66%;display:flex;flex-direction:column;align-items:center;gap:6px;font:900 clamp(26px,6vmin,46px)/1.1 var(--ui-font);color:#F3E2C4;text-align:center;pointer-events:none;transition:opacity .5s,transform .6s cubic-bezier(.5,0,.3,1)}
#bcrea .bc-tit b{opacity:0;filter:blur(8px);transform:translateY(10px);transition:opacity .8s,filter .8s,transform .8s cubic-bezier(.2,.8,.3,1)}
#bcrea .bc-tit b.on{opacity:1;filter:none;transform:none}#bcrea .bc-tit b+b{color:var(--ui-accent)}
#bcrea .bc-tit.va{opacity:0;transform:translateY(-30px)}
.mj-raiz.esc{position:fixed;inset:0;z-index:1003;overflow:hidden;transition:opacity .6s}
.mj-raiz.esc.sale{opacity:0}
.mj-raiz.esc .ui-sheet.mj{position:absolute;inset:0;left:0;top:0;right:0;bottom:0;width:auto;height:auto;max-height:none;transform:none;border:0;border-radius:0;background:transparent;box-shadow:none;animation:none;
 padding:max(10px,env(safe-area-inset-top)) max(12px,env(safe-area-inset-right)) max(10px,env(safe-area-inset-bottom)) max(12px,env(safe-area-inset-left))}
.mj-raiz.esc .ui-sheet.mj::before{display:none}
.mj-raiz.esc .mj-bd{display:flex;flex-direction:column;gap:10px;height:100%}
.mj-raiz.esc .mj-vista{flex:1;min-height:0;height:auto;background:transparent;border-radius:0;overflow:visible}
.mj-raiz.esc .mj-vista canvas{position:relative;z-index:1;opacity:0;transition:opacity .25s}
.mj-raiz.esc.pj .mj-vista canvas{opacity:1}
.mj-raiz.esc .bc-golpe{position:absolute;left:50%;bottom:3%;width:min(76%,58vmin);height:min(18%,14vmin);translate:-50% 0;z-index:2;pointer-events:none;opacity:0;border-radius:50%;background:radial-gradient(closest-side,rgba(214,190,160,.55),rgba(170,145,120,.25) 55%,transparent)}
.mj-raiz.esc .bc-golpe.va{animation:bcGol .9s cubic-bezier(.15,.8,.3,1)}.mj-raiz.esc .mj-vista.sac{animation:bcSac .32s}
@keyframes bcGol{0%{opacity:0;transform:scale(.35,.5)}15%{opacity:1}100%{opacity:0;transform:scale(1.35,1.1) translateY(-12%)}}
@keyframes bcSac{0%,100%{transform:none}25%{transform:translateY(5px)}55%{transform:translateY(-2px)}80%{transform:translateY(1px)}}
.mj-raiz.esc .mj-vista::before{content:'';pointer-events:none;position:absolute;left:50%;top:-12%;bottom:2%;width:300vmax;translate:-50% 0;background:linear-gradient(180deg,rgba(255,226,175,.05),rgba(255,226,175,.16) 70%,rgba(255,226,175,.1));-webkit-mask:conic-gradient(from 151deg at 50% 0,transparent 0deg,#000 14deg,#000 44deg,transparent 58deg),linear-gradient(180deg,transparent,#000 18%,#000 72%,transparent);-webkit-mask-composite:source-in;mask:conic-gradient(from 151deg at 50% 0,transparent 0deg,#000 14deg,#000 44deg,transparent 58deg),linear-gradient(180deg,transparent,#000 18%,#000 72%,transparent);mask-composite:intersect;opacity:0}
.mj-raiz.esc .bc-polvo{position:absolute;left:50%;top:-6%;bottom:6%;width:min(70%,50vmin);translate:-50% 0;pointer-events:none;opacity:0;background:radial-gradient(1.5px 1.5px at 20% 30%,#ffe9c4,transparent),radial-gradient(1px 1px at 65% 15%,#ffe9c4,transparent),radial-gradient(2px 2px at 45% 70%,rgba(255,233,196,.8),transparent),radial-gradient(1px 1px at 80% 55%,#ffe9c4,transparent),radial-gradient(1.5px 1.5px at 35% 90%,rgba(255,233,196,.7),transparent),radial-gradient(1px 1px at 55% 40%,#fff,transparent);background-size:100% 50%;-webkit-mask:conic-gradient(from 160deg at 50% 0,transparent,#000 12deg 28deg,transparent 40deg),linear-gradient(transparent,#000 25%,#000 70%,transparent);-webkit-mask-composite:source-in;mask:conic-gradient(from 160deg at 50% 0,transparent,#000 12deg 28deg,transparent 40deg),linear-gradient(transparent,#000 25%,#000 70%,transparent);mask-composite:intersect;animation:bcPolvo 26s linear infinite}
.mj-raiz.esc.luz .bc-polvo{opacity:.55;transition:opacity 2s 1s}
@keyframes bcPolvo{to{background-position:14px -100%}}
.mj-raiz.esc .mj-vista::after{content:'';pointer-events:none;position:absolute;left:50%;bottom:2%;width:min(70%,46vmin);height:14%;translate:-50% 0;border-radius:50%;background:radial-gradient(closest-side,rgba(255,220,160,.3),rgba(255,220,160,.12) 55%,transparent);filter:blur(4px);opacity:0}
.mj-raiz.esc.luz .mj-vista::before,.mj-raiz.esc.luz .mj-vista::after{animation:bcFoco .9s steps(1) forwards}
@keyframes bcFoco{0%{opacity:0}12%{opacity:1}22%{opacity:.15}34%{opacity:1}46%{opacity:.5}58%,100%{opacity:1}}
.mj-raiz.esc .mj-carga{display:none}
.mj-raiz.esc .bc-fl{position:absolute;left:50%;top:48%;width:min(80%,60vmin);aspect-ratio:1;translate:-50% -50%;z-index:2;border-radius:50%;pointer-events:none;background:radial-gradient(closest-side,rgba(255,246,225,.9),rgba(255,214,150,.35) 45%,transparent);opacity:0;mix-blend-mode:screen}
.mj-raiz.esc .bc-fl.va{animation:bcFl .7s cubic-bezier(.2,.8,.3,1)}
@keyframes bcFl{0%{opacity:0;transform:scale(.3)}25%{opacity:1}100%{opacity:0;transform:scale(1.5)}}
.mj-raiz.esc .mj-fl.ab{z-index:3;transition:opacity .4s}.mj-raiz.esc:is(:not(.ve),.fin) .mj-fl.ab{opacity:0;pointer-events:none}
.mj-raiz.esc .mj-panel{position:relative;z-index:4;flex:none;display:flex;flex-direction:column;gap:10px;max-height:46%;min-height:0;background:var(--ui-sheet);color:var(--ui-text);border:1px solid var(--ui-line);border-radius:var(--ui-r);box-shadow:var(--ui-shadow);padding:12px;
 transition:opacity .45s,transform .6s cubic-bezier(.3,1.3,.5,1)}
.mj-raiz.esc:not(.ve) .mj-panel{opacity:0;transform:translateY(40px);pointer-events:none}
.mj-raiz.esc.fin .mj-panel{opacity:0;transform:translateY(30px);pointer-events:none;transition-duration:.35s}
.mj-raiz.esc .mj-c{flex:1;min-height:0;padding:7px}
.mj-raiz.esc .mj-ft{padding-top:0;display:flex;gap:8px}.mj-raiz.esc .mj-ft .ui-btn:not(.sec){flex:1}.mj-raiz.esc .mj-ft .ui-btn.sec{flex:none;width:48px;padding:0}.mj-raiz.esc .mj-ft .ui-btn.sec[hidden]{display:none}.mj-raiz.esc .mj-ft .ui-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:48px}
.mj-pasos{display:flex;gap:4px}
.bc-nm{display:flex;gap:8px;align-items:center}.bc-nm .ui-in{flex:1;min-width:0}
.mj-pasos button{flex:1;display:flex;flex-direction:column;align-items:center;gap:3px;background:none;border:0;padding:2px 0;color:var(--ui-sub);font:700 12px var(--ui-font);cursor:pointer}
.mj-pasos i{width:34px;height:34px;border-radius:999px;display:grid;place-items:center;background:var(--ui-chip);transition:background .3s,color .3s,transform .4s cubic-bezier(.3,1.6,.5,1)}
.mj-pasos i svg{width:18px;height:18px}
.mj-pasos .hecho i{box-shadow:inset 0 0 0 2px var(--ui-accent);color:var(--ui-accent)}
.mj-pasos .on{color:var(--ui-text)}.mj-pasos .on i{background:var(--ui-accent);color:var(--ui-on);transform:scale(1.12)}
.mj-pasos button:disabled{opacity:.45;cursor:default}
@media (orientation:landscape) and (min-width:600px){
 .mj-raiz.esc .mj-bd{flex-direction:row}
 .mj-raiz.esc .mj-panel{width:min(400px,46%);max-height:none;height:100%}
 #bcrea .bc-tit{left:auto;right:0;width:min(400px,46%);top:40%}}
@media (orientation:landscape) and (max-height:420px){.mj-pasos i{width:28px;height:28px}.mj-pasos button{font-size:11px}.mj-raiz.esc .mj-panel{padding:10px;gap:8px}.mj-raiz.esc .mj-ft .ui-btn{min-height:42px}}`;
document.head.appendChild(css);
// gestos de cuerpo entero (AVG): reacción al tomar cada parte y al cambiar una opción
const TORSO=/^(columna|cabeza)$/;   // mirarse la ropa: solo torso y cabeza (los brazos del clip bajan de más)
const GES={despierta:['Aterriza',{desde:.85,fade:.25,vel:.7}],pelo:['Presume'],cara:['Enterado'],ropa:['Mira',{hasta:2.8,solo:TORSO}],
 si:['Asiente',{hasta:1.3}],mira:['Mira',{hasta:1.9,solo:TORSO}],sacude:['Gusto',{hasta:1.7}]};
const CAE=.8,PISO=.85;   // segundos de caída; segundo del aterrizaje donde queda en cuclillas
const CAT={cuerpo:['cuerpo','ojo'],pelo:['pelo'],cara:['cara'],ropa:['ropa']},ESCONDE={pelo:1,cara:1,ojo:1};
let tPrev=0,nom='',raiz=null,cuarto=null,piezas=null,ver=new Set(),rebote=0,gris=new Map(),caida=0,alto=0;
const cat=m=>{const n=m.name,mt=(m.userData.bcOrig||m.material).name||'';
 if(/^Pelo_/.test(n))return'pelo';if(/^Cejas_/.test(n)||mt==='av_boca')return'cara';if(mt==='av_ojo')return'ojo';if(mt==='av_piel')return'cuerpo';return'ropa'};
const grisDe=o=>{let g=gris.get(o.type);if(!g){const C=THREE[o.type]||THREE.MeshLambertMaterial;try{g=new C({color:0x8E8781})}catch(e){g=new THREE.MeshLambertMaterial({color:0x8E8781})}gris.set(o.type,g)}return g};
function maniqui(p){if(!piezas){piezas=[];p.traverse(m=>{if(m.isMesh&&!Array.isArray(m.material)){m.userData.bcOrig=m.material;piezas.push([m,cat(m)])}})}
 for(const [m,c] of piezas){if(ver.has(c)){if(m.material!==m.userData.bcOrig)m.material=m.userData.bcOrig}
  else if(ESCONDE[c])m.visible=false;else if(m.material===m.userData.bcOrig)m.material=grisDe(m.material)}}
// la cara acompaña cada reacción (AVEMO): [emoción, ms]
const EMOS={despierta:['sorpresa',1600],pelo:['feliz',1800],cara:['sorpresa',1300],si:['feliz',1300],sacude:['feliz',1700]};
function reac(k){const g=GES[k],p=raiz&&raiz._p;if(!g||!p||caida)return;if(k==='despierta')AVG.fondo(p,'Espera',{fade:.8});AVG.pon(p,g[0],g[1]);const e=EMOS[k];if(e&&AV.cara)AV.cara(p,{emo:e[0],ms:e[1]})}
function golpe(){const v=raiz&&raiz.querySelector('.mj-vista'),g=raiz&&raiz.querySelector('.bc-golpe');if(!v)return;
 for(const e of [v,g]){const c=e===v?'sac':'va';e.classList.remove(c);void e.offsetWidth;e.classList.add(c)}son([82,62],.35,.09)}
function son(fs,d,g){if(window.BINT&&BINT.nota)fs.forEach((f,i)=>BINT.nota(f,i*.06,d||.5,g||.04,'triangle'))}
function destello(){const f=raiz&&raiz.querySelector('.bc-fl');if(!f)return;f.classList.remove('va');void f.offsetWidth;f.classList.add('va');rebote=performance.now()}
function revela(paso){const cs=CAT[paso];if(!cs||cs.every(c=>ver.has(c)))return;cs.forEach(c=>ver.add(c));
 const p=raiz&&raiz._p;if(p){if(cs.includes('ojo'))p.traverse(m=>{if(m.isMesh&&cat(m)==='ojo'&&!m.userData.avOculto)m.visible=true});const c=MIPJ.codigo();if(c)AV.cambiar(p,c)}
 destello();reac({cuerpo:'despierta',pelo:'pelo',cara:'cara',ropa:'ropa'}[paso]);son({cuerpo:[392,523,659],pelo:[523,659,784],cara:[587,740,880],ropa:[659,784,988]}[paso],.7,.045)}
function cuadro(p,r3){if(!raiz)return;raiz._p=p;if(window.FPS&&FPS.vivo)FPS.vivo(400);maniqui(p);const t=performance.now();if(window.BGAF)BGAF.upd(p,tPrev?(t-tPrev)/1000:0);tPrev=t;
 if(caida){const u=(t-caida)/(CAE*1000);if(u>=1){caida=0;p.position.y=0;AVG.pon(p,'Aterriza',{hasta:PISO,queda:true,fade:.06,vel:.7});golpe();setTimeout(despierta,1400)}
  else p.position.y=alto*(1-u*u)}
 else if(alto&&!raiz.classList.contains('pj'))p.position.y=alto;
 if(!alto&&r3)alto=r3.h*1.6;
 const u=(t-rebote)/500;if(u<1){const e=Math.sin(u*Math.PI*2)*(1-u)*.07;p.scale.set(1+e*.6,1-e,1+e*.6)}else if(p.scale.y!==1)p.scale.set(1,1,1)}
// paso Nombre: gafete en el pecho; lo que escribes aparece en él; dado de nombres yucatecos (BIEN.rnd)
const I=n=>window.UI&&UI.ico?UI.ico(n):'',esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const azarN=prev=>window.BIEN&&BIEN.rnd?BIEN.rnd(prev):'Tía Pibipollo';
function panelN(t){if(t!=='nombre')return null;
 return '<div class="mj-g"><span class="ui-lbl">Tu nombre</span><div class="bc-nm"><input class="ui-in" maxlength="14" autocomplete="nickname" spellcheck="false" aria-label="Tu nombre" value="'+esc(nom)+'"><button type="button" class="mj-rb" aria-label="Otro nombre al azar" title="Otro nombre">'+I('dado')+'</button></div></div>'}
function pintadoN(t,c){if(t!=='nombre')return;const i=c.querySelector('.bc-nm input'),d=c.querySelector('.bc-nm button'),p=()=>raiz&&raiz._p;
 const pon=v=>{nom=v.slice(0,14);if(p()&&window.BGAF)BGAF.nombre(p(),nom.trim())};
 i.addEventListener('input',()=>pon(i.value));
 i.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();i.blur()}});
 d.addEventListener('click',()=>{i.value=azarN(nom);pon(i.value);reac('si');son([440,554],.25,.035)})}
function gafete(){const p=raiz&&raiz._p;if(!p||!window.BGAF||p.userData.gaf)return;if(!nom)nom=String(typeof pname!=='undefined'&&pname||localStorage.getItem('cont_n')||'').trim()||azarN();
 BGAF.pon(p);BGAF.nombre(p,nom);AVG.pon(p,'Mira',{hasta:1.9,solo:TORSO});son([659,880],.4,.04);
 const i=raiz.querySelector('.bc-nm input');if(i)i.value=nom}
function guardaN(){const n=nom.trim();if(!n)return;try{pname=n}catch(e){}try{localStorage.setItem('cont_n',n)}catch(e){}
 const i=document.querySelector('#port .pt-nm');if(i){i.value=n;i.style.width=Math.max(4,n.length+1)+'ch'}}
// se levanta de la cuclilla (una sola vez): sin pausa congelada tras el golpe
function despierta(){if(!raiz||!cuarto||raiz.classList.contains('ve'))return;cuarto.querySelector('.bc-tit').classList.add('va');raiz.classList.add('ve');revela('cuerpo')}
function cae(){const p=raiz&&raiz._p;if(!p)return;caida=performance.now();AVG.pon(p,'Cae',{loop:true,fade:.05})}
function abrir(alSalir){if(raiz||!window.MIPJ||!window.AV||!window.THREE)return false;
 piezas=null;ver=new Set();caida=0;alto=0;tPrev=0;nom='';AVG.carga();
 cuarto=document.createElement('div');cuarto.id='bcrea';cuarto.innerHTML='<div class="bc-tit" aria-live="polite"><b>¿Cómo quieres verte?</b></div>';document.body.appendChild(cuarto);
 requestAnimationFrame(()=>cuarto&&cuarto.classList.add('ve'));
 let listoPj=false,listoT=false;const muestra=()=>{if(listoPj&&listoT&&raiz&&!raiz.classList.contains('pj')){cae();raiz.classList.add('pj')}};
 MIPJ.abrir({escena:{
  listo:p=>{listoPj=true;raiz._p=p;maniqui(p);AVG.carga().then(muestra)},
  cuadro,
  ang:0,   // de frente al caer y en cuclillas: de lado, la cabeza se sale del cuadro
  extra:[['nombre','teclado','Nombre']],panel:panelN,pintado:pintadoN,
   paso:t=>{if(!raiz.classList.contains('ve'))return;if(t==='nombre')gafete();else revela(t)},
  cambio:t=>reac(t==='ropa'?'mira':t==='pelo'?'sacude':'si'),
  fin:cierra=>{raiz.classList.add('fin');const p=raiz._p;guardaN();if(p){AVG.pon(p,'Saluda',{desde:.2,fade:.3});if(AV.cara)AV.cara(p,{emo:'feliz'});if(window.BGAF&&p.userData.gaf)p.userData.gaf.vs+=1.6}son([523,659,784,1047],1.4,.05);
   setTimeout(()=>{raiz.classList.add('sale');cuarto.classList.add('sale')},2500);setTimeout(cierra,3150)},
  cerrado:()=>{const c=cuarto;if(raiz&&raiz._p){if(window.BGAF)BGAF.quita(raiz._p);AVG.fondo(raiz._p,null);AVG.pon(raiz._p,null)}raiz=null;cuarto=null;if(c)setTimeout(()=>c.remove(),900);if(alSalir)alSalir()}}});
 raiz=document.querySelector('.mj-raiz.esc');if(!raiz){cuarto.remove();cuarto=null;return false}
 raiz.querySelector('.mj-vista').insertAdjacentHTML('beforeend','<i class="bc-polvo"></i><i class="bc-golpe"></i><i class="bc-fl"></i>');
 const tit=cuarto.querySelectorAll('.bc-tit b'),at=(ms,f)=>setTimeout(()=>{if(raiz)f()},ms);
 at(350,()=>raiz.classList.add('luz'));
 at(800,()=>tit[0].classList.add('on'));
 at(1500,()=>{listoT=true;muestra()});
  at(5500,despierta);   // por si no llegó a caer; normalmente se levanta 1.4 s tras el golpe (cuclilla a vel .7 ~1.2 s)
  at(5000,()=>{const e=MIPJ.escena();if(e)e.ang=null});
 return true}
window.BCREA={abrir,abierto:()=>!!raiz};
})();
