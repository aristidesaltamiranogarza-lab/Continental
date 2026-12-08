// c_merida_fx.js — MFXJ: las jugadas de Mérida en Venta leídas del registro (G.log), como COFX en Colonos. effects() de c_meridaui.js
// llama MFXJ.log(G,W) en cada cambio (W = ms hasta que la ficha llega); cada entrada nueva dispara su sonido (MSND) y, si tiene, su animación:
// subasta → martillo que golpea · cárcel → rejas que caen sobre su pastilla · compra de otro → escritura que vuela a su pastilla ·
// quiebra → su pastilla tiembla y se apaga · trato → dos escrituras que se cruzan. El billete de la renta (MDIN), la carta (showCard),
// la casa que cae (tablero) y la escritura que llega a "Mías" (MANI.buy) siguen donde estaban. Funciona igual sobre el 3D y el 2D.
(function(){
const RM=()=>{try{return matchMedia('(prefers-reduced-motion: reduce)').matches}catch(_){return false}};
const BOT='cubic-bezier(.3,1.4,.5,1)',snd=k=>{if(window.MSND)MSND.p(k)},ya={},snd1=(k,ms)=>{const t=Date.now();if(t-(ya[k]||0)<ms)return;ya[k]=t;snd(k)};   // snd1: no repite el mismo sonido en ráfaga (bots que hipotecan todo)
const pill=k=>document.querySelector(`.mu-pl[data-seat="${k}"]`);
const mid=e=>{const r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]};
const centro=()=>{return [innerWidth/2,innerHeight*.48]};
function css(){if(document.getElementById('mfxjCss'))return;const s=document.createElement('style');s.id='mfxjCss';s.textContent=`
.mfxj{position:fixed;left:0;top:0;pointer-events:none;z-index:60;will-change:transform,opacity}
.mfxj-deed{width:30px;height:40px;margin:-20px 0 0 -15px;border-radius:5px;background:var(--ui-sheet);border:1px solid var(--ui-line);box-shadow:var(--ui-shadow);overflow:hidden}
.mfxj-deed:before{content:'';display:block;height:11px;background:var(--gc,var(--ui-accent))}
.mfxj-deed:after{content:'';display:block;margin:6px 5px 0;height:3px;border-radius:2px;background:var(--ui-line);box-shadow:0 6px 0 var(--ui-line),0 12px 0 var(--ui-line)}
.mfxj-gav{width:120px;height:120px;margin:-60px 0 0 -60px}
.mfxj-ring{width:90px;height:90px;margin:-45px 0 0 -45px;border-radius:50%;border:3px solid var(--ui-accent)}
.mfxj-bars{display:flex;justify-content:space-around;padding:0 6%;box-sizing:border-box;border-radius:999px;overflow:hidden}
.mfxj-bars i{display:block;width:4px;height:100%;border-radius:2px;background:var(--ui-text);opacity:.75}`;document.head.appendChild(s)}
const capa=(cls,html,st)=>{css();const e=document.createElement('div');e.className='mfxj '+cls;if(html)e.innerHTML=html;if(st)Object.assign(e.style,st);document.body.appendChild(e);return e};
const fin=(e,a)=>{a.onfinish=()=>e.remove();setTimeout(()=>e.remove(),4000)};
const colorDe=nombre=>{const B=window.MR&&MR.B,D=window.MR&&MR.D;if(!B)return '';const s=B.find(q=>q.n===nombre);return s&&s.t=='p'?D.gcol[s.g]:''};
// ---- animaciones ----
function vuela(a,b,gc,ms,del){if(RM())return;const e=capa('mfxj-deed','',gc?{'--gc':gc}:null);e.style.setProperty('--gc',gc||'');const dx=b[0]-a[0],dy=b[1]-a[1];
 fin(e,e.animate([{transform:`translate(${a[0]}px,${a[1]}px) scale(.3) rotate(-20deg)`,opacity:0},{transform:`translate(${a[0]}px,${a[1]-30}px) scale(1.15) rotate(6deg)`,opacity:1,offset:.3},
  {transform:`translate(${a[0]+dx*.6}px,${a[1]+dy*.6-40}px) scale(.9) rotate(200deg)`,opacity:1,offset:.75},{transform:`translate(${b[0]}px,${b[1]}px) scale(.35) rotate(360deg)`,opacity:0}],
  {duration:ms||900,delay:del||0,easing:'cubic-bezier(.45,0,.3,1)',fill:'both'}))}
function martillo(k,gc){if(RM()){snd("martillo");return}const [x,y]=centro();
 const g=capa('mfxj-gav',`<svg viewBox="0 0 120 120" width="120" height="120"><g transform="translate(60 60)"><rect x="-4" y="-6" width="8" height="54" rx="4" fill="var(--ui-sub)"/>
  <rect x="-24" y="-24" width="48" height="22" rx="6" fill="var(--ui-icon)"/><rect x="-27" y="-22" width="6" height="18" rx="3" fill="var(--ui-text)" opacity=".5"/><rect x="21" y="-22" width="6" height="18" rx="3" fill="var(--ui-text)" opacity=".5"/></g></svg>`);
 g.style.transformOrigin='60px 108px';
 fin(g,g.animate([{transform:`translate(${x}px,${y}px) rotate(-50deg) scale(.6)`,opacity:0},{transform:`translate(${x}px,${y}px) rotate(-55deg) scale(1)`,opacity:1,offset:.35},
  {transform:`translate(${x}px,${y}px) rotate(12deg)`,opacity:1,offset:.5},{transform:`translate(${x}px,${y}px) rotate(0deg)`,opacity:1,offset:.6},
  {transform:`translate(${x}px,${y}px) rotate(0deg)`,opacity:1,offset:.85},{transform:`translate(${x}px,${y-20}px) rotate(-10deg) scale(.8)`,opacity:0}],{duration:1500,easing:'ease-in-out',fill:'both'}));
 setTimeout(()=>{snd('martillo');const r=capa('mfxj-ring');fin(r,r.animate([{transform:`translate(${x}px,${y+12}px) scale(.2)`,opacity:.9},{transform:`translate(${x}px,${y+12}px) scale(1.4)`,opacity:0}],{duration:600,easing:'ease-out',fill:'both'}))},740);
 const p=pill(k);if(p)vuela([x,y],mid(p),gc,800,1150)}
function rejas(k){const p=pill(k);if(!p||RM()){snd('carcel');return}const r=p.getBoundingClientRect();
 const e=capa('mfxj-bars','<i></i><i></i><i></i><i></i><i></i>',{width:r.width+'px',height:r.height+'px'});
 fin(e,e.animate([{transform:`translate(${r.left}px,${r.top-r.height}px)`,opacity:0},{transform:`translate(${r.left}px,${r.top+3}px)`,opacity:1,offset:.25},{transform:`translate(${r.left}px,${r.top}px)`,opacity:1,offset:.32},
  {transform:`translate(${r.left}px,${r.top}px)`,opacity:1,offset:.85},{transform:`translate(${r.left}px,${r.top}px)`,opacity:0}],{duration:2200,easing:'ease-out',fill:'both'}));
 setTimeout(()=>{snd('carcel');p.animate([{transform:'none'},{transform:'translateY(3px)'},{transform:'none'}],{duration:240,easing:BOT})},520)}
function quiebra(k){snd("quiebra");const p=pill(k);if(!p||RM())return;
 p.animate([{transform:'none',filter:'none'},{transform:'translateX(-5px) rotate(-2deg)'},{transform:'translateX(5px) rotate(2deg)'},{transform:'translateX(-3px)'},{transform:'scale(.94)',opacity:.55},{transform:'none',opacity:1}],{duration:1100,easing:'ease-out'})}
const sel=(k,mo,d,ch)=>{if(window.MSEL)MSEL.pon(k,mo,d,ch)},pesos=t=>{const m=t.match(/([\d.,]+) pesos/);return m?'$'+m[1]:''};
function adjud(k,gc,mo){if(!window.MSEL)return martillo(k,gc);sel('adjudicado',mo,centro());setTimeout(()=>snd('martillo'),260);const p=pill(k);if(p&&!RM())vuela(centro(),mid(p),gc,800,900)}
function trato(a,b){snd('trato');const pa=pill(a),pb=pill(b);if(!pa||!pb)return;const A=mid(pa),Bm=mid(pb);vuela(A,Bm,'',850);vuela(Bm,A,'',850,120)}
// a la cárcel: en 3D espera a que la patrulla (POLI) llegue y se vaya; en 2D, a que la ficha salte a la cárcel
function preso(f){const s=window.MRU&&MRU.stage&&MRU.stage();if(!window.POLI||!s||s!==window.M3)return setTimeout(f,1500);let vio=0;const t0=Date.now();
 (function w(){const on=POLI.on();if(on)vio=1;if((vio&&!on)||Date.now()-t0>9000)return f();setTimeout(w,150)})()}
// ---- registro → jugada ----
// t: 0 = al instante (dados), 1 = cuando la ficha llegó (W)
const REG=[
 [/^tiró|^sacó \d|orden de salida/,0,()=>snd('dados')],
 // la carta solo sella lo que cobra o paga ella misma; si mueve la ficha, el sello sale de la jugada que sigue (Salida, renta, cárcel)
 [/^sacó (?:Suerte|Comunidad): /,1,e=>{const m=e.t.match(/(cobra|paga) \$([\d,]+)(\.| a cada)/);if(!m||/Si pasas|hasta la Salida/.test(e.t))return;
  const c=m[1]=='cobra',p=pill(e.k);snd(c?'cobra':'renta');sel(c?'cobrado':'pagado','$'+m[2]+(m[3]=='.'?'':' c/u'),p||centro(),!!p)}],
 [/se va a la cárcel/,1,e=>preso(()=>{rejas(e.k);sel('carcel','',centro())})],
 [/sale de la cárcel|salir de la cárcel|tercer intento|de fianza/,0,()=>{snd('sale_carcel');sel('libre','',centro())}],
 [/^¡Subasta de/,1,()=>snd('subasta')],
 [/ganó la subasta: (.+) por /,0,(e,m)=>adjud(e.k,colorDe(m[1]),pesos(e.t))],
 [/^quebró/,1,e=>{quiebra(e.k);sel('quiebra','',pill(e.k)||centro(),!!pill(e.k))}],
 [/^hipotecó|^deshipotecó/,0,e=>{snd1('hipoteca',400);if(/^hipotecó/.test(e.t))sel('hipoteca','',centro())}],
 [/aceptó el trato con /,0,(e,m,G)=>{const n=e.t.replace('aceptó el trato con ',''),o=(G.players||[]).findIndex(q=>q&&q.name===n);o>=0?trato(e.k,o):snd('trato');sel('trato','',centro())}],
 [/^barajó/,0,()=>snd('mezcla')],
 [/^compró (.+) en /,1,(e,m,G)=>{snd('compra');sel('vendido','',centro());if(e.k===(typeof V!='undefined'?V.me:-1))return;const p=pill(e.k);if(p)vuela(centro(),mid(p),colorDe(m[1]))}],   // la mía ya vuela a "Mías" (MANI.buy)
 [/^vendió /,0,()=>snd('martillo')],
 [/^viajó a |lo lleva a /,0,()=>snd('paso')],
 [/cada jugador le paga/,1,e=>{snd('cobra');const p=pill(e.k);sel('cobrado',pesos(e.t),p||centro(),!!p)}],
 [/baja a la mitad/,0,()=>snd('sello')],
 [/^no le alcanza/,0,()=>snd('error')],
 [/cobra|se lleva el bote/,1,e=>{snd('cobra');const p=pill(e.k);sel('cobrado',pesos(e.t),p||centro(),!!p)}],
 [/^paga |^pagó/,1,e=>{snd('renta');const p=pill(e.k);sel('pagado',pesos(e.t),p||centro(),!!p)}]];
let ult=-1;
window.MFXJ={
 log(G,W){if(!G||!G.log||!G.log.length)return;const n=G.log[G.log.length-1].n;if(ult<0||n<ult){ult=n;return}   // al entrar no se repite lo viejo
  let d=0;G.log.forEach(e=>{if(e.n<=ult)return;for(const [x,t,f] of REG){const m=e.t.match(x);if(m){const ms=(t?W||0:0)+110*d++;setTimeout(()=>{try{f(e,m,G)}catch(_){}} ,ms);break}}});ult=n},
 reset(){ult=-1},
 // menú de animaciones (c_merida_demo.js) o consola: MFXJ.prueba('martillo'|'rejas'|'quiebra'|'trato'|'compra')
 prueba(q,k){k=k||0;if(window.MSEL&&MSEL.S[q])return MSEL.pon(q,q=='pagado'||q=='cobrado'||q=='adjudicado'?'$200':'',centro());({martillo:()=>martillo(k,'#ef7d22'),rejas:()=>rejas(k),quiebra:()=>quiebra(k),trato:()=>trato(k,k+1),compra:()=>{const p=pill(k);if(p)vuela(centro(),mid(p),'#3f6fd8')}}[q]||(()=>{}))()}};
})();
