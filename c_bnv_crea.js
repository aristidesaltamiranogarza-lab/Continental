// c_bnv_crea.js — BCREA: la primera vez, tras la puerta de la portada (c_bnv_intro.js), un cuarto oscuro con un foco: "Falta alguien. Tú."
// Un maniquí gris, cabizbajo, sin pelo ni cara, es tu personaje: MIPJ.abrir({escena}) pone pasos Cuerpo, Pelo, Cara, Ropa y en cada
// paso esa parte toma su color (destello, rebote y una reacción por código con AV.gesto). Al terminar festeja, saluda y vuelve a la
// portada. BCREA.abrir(alSalir). Se carga junto a c_bnv_intro.js (usa MIPJ y AV ya en marcha).
(function(){
const css=document.createElement('style');css.textContent=`
#bcrea{position:fixed;inset:0;z-index:1002;background:radial-gradient(ellipse 70% 50% at 50% 100%,#2C2026,transparent 70%),linear-gradient(180deg,#0F0C10,#1D161A);opacity:0;transition:opacity .5s}
#bcrea.ve{opacity:1}#bcrea.sale{opacity:0;transition:opacity .7s .1s}
#bcrea .bc-tit{position:absolute;left:0;right:0;top:66%;display:flex;flex-direction:column;align-items:center;gap:6px;font:900 clamp(26px,6vmin,46px)/1.1 var(--ui-font);color:#F3E2C4;text-align:center;pointer-events:none;transition:opacity .5s,transform .6s cubic-bezier(.5,0,.3,1)}
#bcrea .bc-tit b{opacity:0;filter:blur(8px);transform:translateY(10px);transition:opacity .8s,filter .8s,transform .8s cubic-bezier(.2,.8,.3,1)}
#bcrea .bc-tit b.on{opacity:1;filter:none;transform:none}#bcrea .bc-tit b+b{color:var(--ui-accent)}
#bcrea .bc-tit.va{opacity:0;transform:translateY(-30px)}
.mj-raiz.esc{position:fixed;inset:0;z-index:1003;transition:opacity .6s}
.mj-raiz.esc.sale{opacity:0}
.mj-raiz.esc .ui-sheet.mj{position:absolute;inset:0;left:0;top:0;right:0;bottom:0;width:auto;height:auto;max-height:none;transform:none;border:0;border-radius:0;background:transparent;box-shadow:none;animation:none;
 padding:max(10px,env(safe-area-inset-top)) max(12px,env(safe-area-inset-right)) max(10px,env(safe-area-inset-bottom)) max(12px,env(safe-area-inset-left))}
.mj-raiz.esc .ui-sheet.mj::before{display:none}
.mj-raiz.esc .mj-bd{display:flex;flex-direction:column;gap:10px;height:100%}
.mj-raiz.esc .mj-vista{flex:1;min-height:0;height:auto;background:transparent;border-radius:0;overflow:visible}
.mj-raiz.esc .mj-vista canvas{position:relative;z-index:1;opacity:0;transform:translateY(24px);transition:opacity 1.2s,transform 1.4s cubic-bezier(.2,.8,.3,1)}
.mj-raiz.esc.pj .mj-vista canvas{opacity:1;transform:none}
.mj-raiz.esc .mj-vista::before{content:'';position:absolute;left:50%;top:-12%;bottom:2%;width:min(96%,70vmin);translate:-50% 0;background:linear-gradient(180deg,rgba(255,226,175,.05),rgba(255,226,175,.16) 70%,rgba(255,226,175,.1));-webkit-mask:conic-gradient(from 151deg at 50% 0,transparent 0deg,#000 14deg,#000 44deg,transparent 58deg),linear-gradient(180deg,transparent,#000 18%,#000 72%,transparent);-webkit-mask-composite:source-in;mask:conic-gradient(from 151deg at 50% 0,transparent 0deg,#000 14deg,#000 44deg,transparent 58deg),linear-gradient(180deg,transparent,#000 18%,#000 72%,transparent);mask-composite:intersect;opacity:0}
.mj-raiz.esc .bc-polvo{position:absolute;left:50%;top:-6%;bottom:6%;width:min(70%,50vmin);translate:-50% 0;pointer-events:none;opacity:0;background:radial-gradient(1.5px 1.5px at 20% 30%,#ffe9c4,transparent),radial-gradient(1px 1px at 65% 15%,#ffe9c4,transparent),radial-gradient(2px 2px at 45% 70%,rgba(255,233,196,.8),transparent),radial-gradient(1px 1px at 80% 55%,#ffe9c4,transparent),radial-gradient(1.5px 1.5px at 35% 90%,rgba(255,233,196,.7),transparent),radial-gradient(1px 1px at 55% 40%,#fff,transparent);background-size:100% 50%;-webkit-mask:conic-gradient(from 160deg at 50% 0,transparent,#000 12deg 28deg,transparent 40deg),linear-gradient(transparent,#000 25%,#000 70%,transparent);-webkit-mask-composite:source-in;mask:conic-gradient(from 160deg at 50% 0,transparent,#000 12deg 28deg,transparent 40deg),linear-gradient(transparent,#000 25%,#000 70%,transparent);mask-composite:intersect;animation:bcPolvo 26s linear infinite}
.mj-raiz.esc.luz .bc-polvo{opacity:.55;transition:opacity 2s 1s}
@keyframes bcPolvo{to{background-position:14px -100%}}
.mj-raiz.esc .mj-vista::after{content:'';position:absolute;left:50%;bottom:2%;width:min(70%,46vmin);height:14%;translate:-50% 0;border-radius:50%;background:radial-gradient(closest-side,rgba(255,220,160,.3),rgba(255,220,160,.12) 55%,transparent);filter:blur(4px);opacity:0}
.mj-raiz.esc.luz .mj-vista::before,.mj-raiz.esc.luz .mj-vista::after{animation:bcFoco .9s steps(1) forwards}
@keyframes bcFoco{0%{opacity:0}12%{opacity:1}22%{opacity:.15}34%{opacity:1}46%{opacity:.5}58%,100%{opacity:1}}
.mj-raiz.esc .mj-carga{display:none}
.mj-raiz.esc .bc-fl{position:absolute;left:50%;top:48%;width:min(80%,60vmin);aspect-ratio:1;translate:-50% -50%;z-index:2;border-radius:50%;pointer-events:none;background:radial-gradient(closest-side,rgba(255,246,225,.9),rgba(255,214,150,.35) 45%,transparent);opacity:0;mix-blend-mode:screen}
.mj-raiz.esc .bc-fl.va{animation:bcFl .7s cubic-bezier(.2,.8,.3,1)}
@keyframes bcFl{0%{opacity:0;transform:scale(.3)}25%{opacity:1}100%{opacity:0;transform:scale(1.5)}}
.mj-raiz.esc .mj-fl.ab{z-index:3;transition:opacity .4s}.mj-raiz.esc:is(:not(.ve),.fin) .mj-fl.ab{opacity:0;pointer-events:none}
.mj-raiz.esc .mj-panel{flex:none;display:flex;flex-direction:column;gap:10px;max-height:46%;min-height:0;background:var(--ui-sheet);color:var(--ui-text);border:1px solid var(--ui-line);border-radius:var(--ui-r);box-shadow:var(--ui-shadow);padding:12px;
 transition:opacity .45s,transform .6s cubic-bezier(.3,1.3,.5,1)}
.mj-raiz.esc:not(.ve) .mj-panel{opacity:0;transform:translateY(40px);pointer-events:none}
.mj-raiz.esc.fin .mj-panel{opacity:0;transform:translateY(30px);pointer-events:none;transition-duration:.35s}
.mj-raiz.esc .mj-c{flex:1;min-height:0;padding:7px}
.mj-raiz.esc .mj-ft{padding-top:0}.mj-raiz.esc .mj-ft .ui-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:48px}
.mj-pasos{display:flex;gap:4px}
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
const hump=u=>u<=0||u>=1?0:Math.sin(Math.PI*u),eas=u=>u<=0?0:u>=1?1:u*u*(3-2*u);
// reacciones por código (AV.gesto): cx agacha la cabeza, cy la voltea, gy gira el torso, mano/arr/ret los brazos
const R={
 despierta:[1.9,u=>({cx:.5*(1-eas(u/.35)),cy:u>.35?.32*Math.sin((u-.35)/.65*Math.PI*2)*hump((u-.35)/.65):0})],
 pelo:[1.3,u=>({mano:.8*hump(u),cy:.15*Math.sin(u*Math.PI*4)*(1-u)})],
 cara:[1.1,u=>({cx:-.18*hump(u),cy:.22*hump(u)})],
 ropa:[1.5,u=>({cx:.55*hump(Math.min(1,u/.75)),gy:.25*Math.sin(u*Math.PI*2)*(1-u)})],
 si:[.5,u=>({cx:.15*hump(u)})],
 mira:[.8,u=>({cx:.4*hump(u)})],
 sacude:[.6,u=>({cy:.14*Math.sin(u*Math.PI*3)*(1-u)})],
 festeja:[2.7,u=>{const m=u<.45?0:eas((u-.45)/.12)*(1-eas((u-.9)/.1));return{arr:hump(Math.min(1,u/.45)),mano:m,ret:m*(.5+.5*Math.sin((u-.45)*Math.PI*9))}}]};
const CAT={cuerpo:['cuerpo','ojo'],pelo:['pelo'],cara:['cara'],ropa:['ropa']},ESCONDE={pelo:1,cara:1,ojo:1};
let raiz=null,cuarto=null,piezas=null,ver=new Set(),G=[],rebote=0,gris=new Map(),yaG=false;
const cat=m=>{const n=m.name,mt=(m.userData.bcOrig||m.material).name||'';
 if(/^Pelo_/.test(n))return'pelo';if(/^Cejas_/.test(n)||mt==='av_boca')return'cara';if(mt==='av_ojo')return'ojo';if(mt==='av_piel')return'cuerpo';return'ropa'};
const grisDe=o=>{let g=gris.get(o.type);if(!g){const C=THREE[o.type]||THREE.MeshLambertMaterial;try{g=new C({color:0x8E8781})}catch(e){g=new THREE.MeshLambertMaterial({color:0x8E8781})}gris.set(o.type,g)}return g};
function maniqui(p){if(!piezas){piezas=[];p.traverse(m=>{if(m.isMesh&&!Array.isArray(m.material)){m.userData.bcOrig=m.material;piezas.push([m,cat(m)])}})}
 for(const [m,c] of piezas){if(ver.has(c)){if(m.material!==m.userData.bcOrig)m.material=m.userData.bcOrig}
  else if(ESCONDE[c])m.visible=false;else if(m.material===m.userData.bcOrig)m.material=grisDe(m.material)}}
function reac(k){const r=R[k];if(r)G.push({t0:performance.now(),d:r[0]*1000,f:r[1]})}
function son(fs,d,g){if(window.BINT&&BINT.nota)fs.forEach((f,i)=>BINT.nota(f,i*.06,d||.5,g||.04,'triangle'))}
function destello(){const f=raiz&&raiz.querySelector('.bc-fl');if(!f)return;f.classList.remove('va');void f.offsetWidth;f.classList.add('va');rebote=performance.now()}
function revela(paso){const cs=CAT[paso];if(!cs||cs.every(c=>ver.has(c)))return;cs.forEach(c=>ver.add(c));
 const p=raiz&&raiz._p;if(p){if(cs.includes('ojo'))p.traverse(m=>{if(m.isMesh&&cat(m)==='ojo'&&!m.userData.avOculto)m.visible=true});const c=MIPJ.codigo();if(c)AV.cambiar(p,c)}
 destello();reac({cuerpo:'despierta',pelo:'pelo',cara:'cara',ropa:'ropa'}[paso]);son({cuerpo:[392,523,659],pelo:[523,659,784],cara:[587,740,880],ropa:[659,784,988]}[paso],.7,.045)}
function cuadro(p){raiz._p=p;maniqui(p);const t=performance.now(),g=ver.has('cuerpo')?{}:{cx:.5};let hay=!ver.has('cuerpo');
 G=G.filter(x=>{const u=(t-x.t0)/x.d;if(u>=1)return false;const o=x.f(Math.max(0,u));for(const k in o){g[k]=(g[k]||0)+o[k]}hay=true;return true});
 if(hay){AV.gesto(p,g);yaG=true}else if(yaG){AV.gesto(p,null);yaG=false}
 const u=(t-rebote)/500;if(u<1){const e=Math.sin(u*Math.PI*2)*(1-u)*.07;p.scale.set(1+e*.6,1-e,1+e*.6)}else if(p.scale.y!==1)p.scale.set(1,1,1)}
function abrir(alSalir){if(raiz||!window.MIPJ||!window.AV||!window.THREE)return false;
 piezas=null;ver=new Set();G=[];
 cuarto=document.createElement('div');cuarto.id='bcrea';cuarto.innerHTML='<div class="bc-tit" aria-live="polite"><b>Falta alguien.</b><b>Tú.</b></div>';document.body.appendChild(cuarto);
 requestAnimationFrame(()=>cuarto.classList.add('ve'));
 let listoPj=false,listoT=false;const muestra=()=>{if(listoPj&&listoT&&raiz)raiz.classList.add('pj')};
 MIPJ.abrir({escena:{
  listo:p=>{listoPj=true;raiz._p=p;maniqui(p);muestra()},
  cuadro,
  paso:t=>{if(raiz.classList.contains('ve'))revela(t)},
  cambio:t=>reac(t==='ropa'?'mira':t==='pelo'?'sacude':'si'),
  fin:cierra=>{raiz.classList.add('fin');reac('festeja');son([523,659,784,1047],1.4,.05);
   setTimeout(()=>{raiz.classList.add('sale');cuarto.classList.add('sale')},2500);setTimeout(cierra,3150)},
  cerrado:()=>{const c=cuarto;raiz=null;cuarto=null;if(c)setTimeout(()=>c.remove(),900);if(alSalir)alSalir()}}});
 raiz=document.querySelector('.mj-raiz.esc');if(!raiz){cuarto.remove();cuarto=null;return false}
 raiz.querySelector('.mj-vista').insertAdjacentHTML('beforeend','<i class="bc-polvo"></i><i class="bc-fl"></i>');
 const tit=cuarto.querySelectorAll('.bc-tit b'),at=(ms,f)=>setTimeout(()=>{if(raiz)f()},ms);
 at(350,()=>raiz.classList.add('luz'));
 at(800,()=>tit[0].classList.add('on'));
 at(1500,()=>{listoT=true;muestra()});
 at(2100,()=>tit[1].classList.add('on'));
 at(3500,()=>{cuarto.querySelector('.bc-tit').classList.add('va');raiz.classList.add('ve');revela('cuerpo')});
 return true}
window.BCREA={abrir,abierto:()=>!!raiz};
})();
