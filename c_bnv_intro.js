// c_bnv_intro.js — BINT: la primera vez que alguien abre gamemash, la portada (c_portada.js) "despierta": empieza de noche con estrellas,
// la fachada se traza en líneas claras, amanece y el color sube desde la calle, las ventanas se prenden una a una con su juego, las letras
// caen con peso y la casa se sacude, se abre la puerta y entra la interfaz. Tocar en cualquier lado lo adelanta. Solo una vez (gm_intro),
// nunca con reduce-motion; ?intro lo fuerza. c_portada.js llama BINT.pon(el) al armar. Se carga antes de c_portada.js.
(function(){
const ls={get:k=>{try{return localStorage.getItem(k)}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}}};
const css=document.createElement('style');css.textContent=`
#port .bi-noche{position:absolute;inset:0;pointer-events:none;background:linear-gradient(180deg,#0E1324,#1F1F38 55%,#3A2A3E);opacity:0;transition:opacity 2.2s cubic-bezier(.4,0,.2,1)}
#port .bi-noche::before,#port .bi-noche::after{content:'';position:absolute;inset:0 0 35% 0;background-image:radial-gradient(1.4px 1.4px at 12% 18%,#fff,transparent),radial-gradient(1px 1px at 27% 8%,#fff,transparent),radial-gradient(1.6px 1.6px at 41% 26%,#FFF4D6,transparent),radial-gradient(1px 1px at 58% 12%,#fff,transparent),radial-gradient(1.3px 1.3px at 69% 30%,#fff,transparent),radial-gradient(1px 1px at 83% 9%,#FFF4D6,transparent),radial-gradient(1.5px 1.5px at 92% 22%,#fff,transparent),radial-gradient(1px 1px at 6% 38%,#fff,transparent),radial-gradient(1.2px 1.2px at 34% 44%,#fff,transparent),radial-gradient(1px 1px at 76% 46%,#fff,transparent);animation:biTit 3s ease-in-out infinite alternate}
#port .bi-noche::after{background-image:radial-gradient(1px 1px at 19% 30%,#fff,transparent),radial-gradient(1.3px 1.3px at 49% 6%,#fff,transparent),radial-gradient(1px 1px at 63% 38%,#FFF4D6,transparent),radial-gradient(1.4px 1.4px at 88% 36%,#fff,transparent),radial-gradient(1px 1px at 3% 12%,#fff,transparent);animation-delay:-1.5s}
@keyframes biTit{from{opacity:.35}to{opacity:1}}
#port.bi:not(.bi-va) :is(.pt-fach,.pt-fl,.pt-nb){animation-play-state:paused}
#port.bi:not(.bi1) .bi-noche{opacity:1;transition:none}
#port.bi .pt-sol{animation:none;transition:transform 2.4s cubic-bezier(.2,.8,.3,1),opacity 1.2s}
#port.bi:not(.bi1) .pt-sol{opacity:0;transform:translateY(32vh) scale(.8)}
#port.bi .pt-nb,#port.bi .pt-fl{transition:opacity 1.6s .6s}
#port.bi:not(.bi1) :is(.pt-nb,.pt-fl){opacity:0;transition:none}
#port.bi .pt-col{transition:clip-path 1.9s cubic-bezier(.55,0,.25,1)}
#port.bi:not(.bi1) .pt-col{clip-path:inset(100% 0 0 0)}
#port.bi:not(.bi-fin) .pt-ln *{stroke:#F3E2C4!important}
#port.bi:not(.bi-fin) .pt-ln{filter:drop-shadow(0 0 3px rgba(255,226,170,.55))}
#port.bi:not(.bi3) .pt-col .w{fill:var(--pt-vid)!important}
#port.bi:not(.bi3) .pt-col .sil{opacity:0!important}
#port.bi3:not(.bi-fin) .pt-col :is(.w,.sil){transition-delay:calc(var(--wd,.6s)*1.7 - .85s)}
#port.bi .pt-logo span{animation:none;opacity:0}
#port.bi4 .pt-logo span{animation:biLetra .62s cubic-bezier(.5,0,.75,.2) both}
@keyframes biLetra{0%{opacity:1;transform:translateY(-80vh) rotate(-8deg)}62%{transform:translateY(0) scale(1.12,.78)}78%{transform:translateY(-9px) scale(.96,1.05)}90%{transform:translateY(0) scale(1.02,.98)}100%{opacity:1;transform:none}}
#port.bi-sac .pt-fz{animation:biSac .55s cubic-bezier(.3,1.2,.5,1)}
@keyframes biSac{18%{transform:translateY(6px) scale(1.012,.975)}42%{transform:translateY(-4px) rotate(-.4deg)}66%{transform:translateY(2px) rotate(.2deg)}}
#port.bi-sac .pt-fl{translate:0 -14px;transition:translate .18s cubic-bezier(.3,0,.6,1)}
#port.bi .pt-top>:not(.pt-logo),#port.bi .pt-mid{transition:opacity .5s,transform .7s cubic-bezier(.3,1.4,.5,1)}
#port.bi .pt-mid{transition-delay:.18s}
#port.bi .pt-fach{transform-origin:51% 79%}
#port.bi-entra .pt-fach{transform:scale(2.4);opacity:0;transition:transform .9s cubic-bezier(.5,0,.6,1),opacity .55s .2s}#port.bi-vuelve .pt-fach{transition:none!important}
#port.bi-entra :is(.pt-fl,.pt-nb,.pt-sol,.pt-top){opacity:0!important;transition:opacity .4s!important}
#port.bi:not(.bi6) .pt-top>:not(.pt-logo),#port.bi:not(.bi6) .pt-mid{opacity:0;transform:translateY(22px);pointer-events:none}
#port.bi5:not(.bi-cierra) .pt-fach .hj{transform:scaleX(.3)}
#port.bi5:not(.bi-cierra) .pt-fach .dl{animation:none;opacity:1}
#port .bi-salta{position:absolute;right:max(14px,env(safe-area-inset-right));bottom:max(12px,env(safe-area-inset-bottom));z-index:6;font:600 13px var(--ui-font);color:#F3E2C4;opacity:.55;background:none;border:0;padding:10px;transition:opacity .4s}
#port.bi5 .bi-salta{opacity:0;pointer-events:none}`;
document.head.appendChild(css);
const qs=new URLSearchParams(location.search);
// por ahora en localhost siempre sale (para probar la bienvenida); ?nointro la quita
if(/^(localhost|127.0.0.1)$/.test(location.hostname)&&!qs.has('nointro'))qs.set('intro','');
const toca=()=>qs.has('intro')||(!ls.get('gm_intro')&&!ls.get('casa_cal')&&!matchMedia('(prefers-reduced-motion: reduce)').matches);
// sonido sintetizado propio (suena solo si el navegador ya dejó: en la primera visita casi siempre tras el primer toque)
let AC=null;const vol=()=>{if(typeof mute!=='undefined'&&mute)return 0;const v=parseFloat(ls.get('cont_sfxv'));return isNaN(v)?.6:v};
function nota(f,t,d,g,tipo){if(!AC||AC.state!=='running'||!vol())return;const o=AC.createOscillator(),a=AC.createGain(),t0=AC.currentTime+t;
 o.type=tipo||'sine';o.frequency.value=f;a.gain.setValueAtTime(0,t0);a.gain.linearRampToValueAtTime(g*vol(),t0+.02);a.gain.exponentialRampToValueAtTime(.0001,t0+d);o.connect(a).connect(AC.destination);o.start(t0);o.stop(t0+d+.05)}
function golpe(){if(!AC||AC.state!=='running'||!vol())return;const o=AC.createOscillator(),a=AC.createGain(),t0=AC.currentTime;o.type='sine';
 o.frequency.setValueAtTime(140,t0);o.frequency.exponentialRampToValueAtTime(45,t0+.25);a.gain.setValueAtTime(.5*vol(),t0);a.gain.exponentialRampToValueAtTime(.0001,t0+.35);o.connect(a).connect(AC.destination);o.start(t0);o.stop(t0+.4)}
const S={
 amanece:()=>[262,330,392,494].forEach((f,i)=>nota(f,i*.18,2.6,.05,'triangle')),
 luces:()=>[784,880,988,1175,1319,1175,1568,1319,1760].forEach((f,i)=>nota(f,.1+i*.11,.35,.035)),
 cae:()=>golpe(),
 acorde:()=>[523,659,784,1047].forEach((f,i)=>nota(f,i*.025,1.6,.06,'triangle'))};
function pon(el){if(!el||!toca())return;
 try{AC=new(window.AudioContext||window.webkitAudioContext)();AC.resume()}catch(e){}
 const no=document.createElement('i');no.className='bi-noche';el.prepend(no);
 const sk=document.createElement('button');sk.className='bi-salta';sk.textContent='Saltar';el.appendChild(sk);
 el.classList.add('bi');const T=[],fz=el.querySelector('.pt-fz');let fin=false;
 const at=(ms,f)=>T.push(setTimeout(f,ms));
 // largo de cada trazo (lo mismo que hace c_portada.js al pasar a 2D; repetirlo no estorba)
 const ln=el.querySelector('.pt-ln svg');if(ln)for(const g of ln.querySelectorAll('rect,circle,ellipse,path')){if(g.closest('.sil')||g.style.getPropertyValue('--l'))continue;
  let L=0,b=null;try{L=g.getTotalLength();b=g.getBBox()}catch(e){continue}if(!L||!b)continue;const ch=b.width*b.height<45&&L<45;
  g.style.cssText+=`;--l:${L.toFixed(1)};--d:${(.02+(1-(b.y+b.height)/180)*.6+(b.x+b.width/2)/480*.3+(ch?.28:0)).toFixed(2)}s;--t:${Math.min(.75,.28+L/700).toFixed(2)}s;--w:${L>500?1.6:ch?.75:1.1}`}
 const dos=()=>el.classList.contains('m2d');
 const crea=()=>(qs.has('intro')||!ls.get('cont_av_hecho'))&&window.BCREA&&window.MIPJ&&window.AV&&window.THREE;
 let dentro=false;
 // tras la puerta: el cuarto del creador (c_bnv_crea.js); al salir, la cámara sale por la puerta y entra la interfaz
 const entra=()=>{if(dentro)return;dentro=true;T.forEach(clearTimeout);el.classList.add('bi1','bi3','bi4','bi5','bi-entra');el.classList.remove('bi-sac');
  setTimeout(()=>{if(!BCREA.abrir(()=>{if(window.PTDA&&PTDA.yo)PTDA.yo();el.classList.add('bi-vuelve');el.classList.remove('bi-entra');void el.offsetWidth;el.classList.remove('bi-vuelve');termina()})){el.classList.remove('bi-entra');termina()}},650)};
 const alFinal=()=>crea()?entra():termina();
 const termina=()=>{if(fin)return;fin=true;T.forEach(clearTimeout);ls.set('gm_intro','1');
  el.classList.add('bi1','bi3','bi4','bi5','bi6');el.classList.remove('bi-sac');
  setTimeout(()=>{if(!el.isConnected)return;el.classList.add('bi-fin');el.classList.toggle('traza',dos())},450);
  setTimeout(()=>{if(!el.isConnected)return;el.classList.add('bi-cierra');el.querySelectorAll('.pt-col .w.on').forEach(w=>w.classList.remove('on'));sk.remove()},2200)};
 const corre=()=>{if(fin||!el.isConnected)return;el.classList.add('bi-va');
 at(950,()=>{el.style.setProperty('--d0','0s');el.classList.add('traza')});                     // la casa se dibuja en la noche
 at(2900,()=>{el.classList.add('bi1');S.amanece()});                                            // amanece y sube el color
 at(4500,()=>{if(!dos())el.classList.remove('traza')});
 at(4600,()=>{el.querySelectorAll('.pt-col .w').forEach(w=>w.classList.add('on'));el.classList.add('bi3');S.luces()}); // ventanas con su juego
 at(6000,()=>el.classList.add('bi4'));                                                          // caen las letras
 at(6420,()=>{el.classList.add('bi-sac');S.cae()});
 at(7000,()=>{el.classList.remove('bi-sac');el.classList.add('bi5');S.acorde()});               // se abre la puerta y entra la interfaz
 at(7500,alFinal)};
 // los scripts que siguen frenan el dibujo: la noche espera quieta y la función empieza cuando la página ya pinta
 const listo=()=>requestAnimationFrame(()=>requestAnimationFrame(corre));
 if(document.readyState==='loading')addEventListener('DOMContentLoaded',listo,{once:true});else listo();
 // tocar adelanta (y de paso deja sonar el resto)
 const ade=e=>{if(fin||dentro||el.classList.contains('bi5'))return;if(AC&&AC.state!=='running')try{AC.resume()}catch(_){}
  if(e.target===sk||el.classList.contains('bi3')){e.stopPropagation();el.classList.add('bi1','bi3','bi4','bi5');setTimeout(alFinal,450)}};
 el.addEventListener('pointerdown',ade,true);sk.onclick=()=>{}}
window.BINT={pon,nota,manda:()=>!!document.querySelector('#port.bi:not(.bi6)')||!!(window.BCREA&&BCREA.abierto())};
})();
