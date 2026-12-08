// MSEL: sellos de tinta que caen al hacer una jugada (diseño en arte_ref/preview_sellos.html). Los pone MFXJ (c_merida_fx.js) desde G.log.
// MSEL.pon(k, monto, donde, chico): k = vendido|pagado|cobrado|hipoteca|carcel|libre|adjudicado|trato|quiebra; donde = [x,y] o elemento.
// El golpe suena con MSND('sello'); el acento de cada jugada ya lo pone MFXJ. Repetidos se juntan (monto sumado o ×N); distintos se enciman, máx. 3 por lugar.
(function(){
const S={vendido:['Vendido','#c0392b',-12],pagado:['Pagado','#2e7d4f',-9],cobrado:['Cobrado','#1f5fa8',-14],hipoteca:['Hipotecada','#6b4a8a',-8],
 carcel:['A la cárcel','#1a1714',-11,1],libre:['Libre','#2e7d4f',-13],adjudicado:['Adjudicado','#b8641c',-10],trato:['Trato hecho','#1f5fa8',-7],quiebra:['En quiebra','#8e1c1c',-15,1]};
const RM=()=>{try{return matchMedia('(prefers-reduced-motion: reduce)').matches}catch(_){return false}};
const TINTA="url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.55' numOctaves='2'/%3E%3CfeColorMatrix values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -2.2 1.9'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")";
function css(){if(document.getElementById('mselCss'))return;const s=document.createElement('style');s.id='mselCss';s.textContent=`
.msel{position:fixed;left:0;top:0;z-index:61;pointer-events:none;--k:1}
.msel>div{--r:-12deg;transform:translate(-50%,-50%) rotate(var(--r)) scale(var(--k));background:rgba(255,253,247,.9);border-radius:8px;padding:4px;box-shadow:0 3px 10px rgba(0,0,0,.25)}
.msel b{display:block;font:26px/1 'Alfa Slab One',Rockwell,serif;letter-spacing:.1em;text-transform:uppercase;color:var(--c);border:4px solid var(--c);padding:6px 14px 8px;border-radius:6px;text-align:center;white-space:nowrap;-webkit-mask:${TINTA};mask:${TINTA}}
.msel b small{display:block;font:15px 'Alfa Slab One',Rockwell,serif;letter-spacing:.06em;margin-top:3px}
.msel b.d{border-style:double;border-width:7px}
.msel.cae>div{animation:mselCae .42s cubic-bezier(.3,0,.2,1) both}
.msel.va>div{animation:mselVa .32s ease-in both}
.msel.rm>div{animation:mselRm .25s ease-out both}
@keyframes mselCae{0%{transform:translate(-50%,-50%) rotate(calc(var(--r) - 6deg)) scale(calc(var(--k)*2.4));opacity:0}55%{transform:translate(-50%,-50%) rotate(var(--r)) scale(calc(var(--k)*.94));opacity:1}
 70%{transform:translate(-50%,-50%) rotate(var(--r)) scale(calc(var(--k)*1.03))}100%{transform:translate(-50%,-50%) rotate(var(--r)) scale(var(--k));opacity:1}}
@keyframes mselVa{to{transform:translate(-50%,-56%) rotate(var(--r)) scale(var(--k));opacity:0}}
@keyframes mselRm{from{opacity:0}}`;document.head.appendChild(s)}
// sellos vivos por lugar: el mismo sello repetido se junta en uno (suma el monto o cuenta ×N) y uno distinto cae encimado, un poco corrido; nunca esperan turno
const viv={},num=m=>/^\$[\d,]+$/.test(m||'')?+m.slice(1).replace(/,/g,''):NaN,fmt=v=>'$'+Math.round(v).toLocaleString('en-US');
function quita(L,s){if(s.va)return;s.va=1;clearTimeout(s.t);s.e.className='msel va';setTimeout(()=>s.e.remove(),340);const q=L.indexOf(s);if(q>=0)L.splice(q,1)}
function pon(k,monto,donde,chico){const d=S[k];if(!d)return;css();
 let x,y;if(donde&&donde.getBoundingClientRect){const r=donde.getBoundingClientRect();x=r.left+r.width/2;y=r.top+r.height/2;if(chico)y=r.top<innerHeight/2?r.bottom+22:r.top-22}else [x,y]=donde||[innerWidth/2,innerHeight*.45];
 const lug=Math.round(x/60)+','+Math.round(y/60),L=viv[lug]||(viv[lug]=[]),dura=chico?1300:1600,rm=RM();
 const ig=L.find(q=>q.k===k);
 if(ig){ig.n++;const a=num(ig.m),b=num(monto);ig.m=!isNaN(a)&&!isNaN(b)?fmt(a+b):(monto||ig.m);ig.sm.textContent=ig.m?ig.m:'×'+ig.n;ig.sm.style.display='';
  const ah=Date.now();if(ah-(ig.ts||0)>250){ig.ts=ah;if(!rm)ig.d.animate([{scale:'1.14'},{scale:'1'}],{duration:220,easing:'cubic-bezier(.3,1.4,.5,1)'});if(window.MSND)MSND.p('sello')}
  clearTimeout(ig.t);ig.t=setTimeout(()=>quita(L,ig),dura);return}
 while(L.length>=3)quita(L,L[0]);
 const n=L.length,sc=chico?.55:1;const o=[0,1,-1][n];x+=o*14*sc;y+=o*60*sc;   // el 2.º abajo y el 3.º arriba, sin taparse el texto
 const mx=chico?60:150,my=chico?24:50;x=Math.min(Math.max(x,mx),innerWidth-mx);y=Math.min(Math.max(y,my),innerHeight-my);
 const e=document.createElement('div');e.className='msel '+(rm?'rm':'cae');e.style.cssText=`transform:translate(${x}px,${y}px)`;
 e.innerHTML=`<div style="--r:${d[2]+n*5}deg;--k:${sc}"><b class="${d[3]?'d':''}" style="--c:${d[1]}">${d[0]}<small${monto?'':' style="display:none"'}>${monto||''}</small></b></div>`;
 document.body.appendChild(e);if(!rm)setTimeout(()=>{if(window.MSND)MSND.p('sello')},230);
 const st={k,m:monto||'',n:1,e,d:e.firstChild,sm:e.querySelector('small')};st.t=setTimeout(()=>quita(L,st),dura);L.push(st)}
window.MSEL={pon,S};
})();
