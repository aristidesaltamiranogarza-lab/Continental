// La Botella 2D (GM.botella): mesa ovalada sobre M2D (c_mesa2d.js) con hasta 10 personajes alrededor y la botella al centro.
// Reglas en g_botella.js. El servidor decide a quién apunta (G.sp.to); aquí solo se anima: el giro se calcula por tiempo en un rAF
// que ajusta el transform de #bt-bot, así render() puede rehacer el HTML sin cortar el giro. Tocar o deslizar la botella la gira.
(function(){
if(typeof GM==='undefined'||!window.M2D)return;
const rules=`<details><summary>Reglas</summary>Quien tiene el turno gira la botella. A quien apunte pierde una vida; sin vidas queda fuera.
<br>Quien perdió gira la siguiente. Gana el último que siga en la mesa.</details>`;
function lobby(host){const o=V.opts||{},row=(k,n,L,f)=>`<div class="top">${n}: <b>${f(o[k])}</b></div>`+(host?L.map(v=>`<button class="b g sm2${o[k]===v?' on':''}" onclick="send({t:'opts',o:{${k}:${v}}})">${f(v)}</button>`).join(''):'');
 return `<div class="box"><b>Reglas de esta sala</b><br>`+row('n','Lugares en la mesa',[2,3,4,5,6,7,8,9,10],v=>v)+row('vidas','Vidas',[1,2,3],v=>v)+row('vel','Velocidad de bots',[1,2,3],v=>['','Lenta','Normal','Rápida'][v])+`</div>`
  +(host?`<button class="b" onclick="send({t:'start'})">Empezar partida</button><div class="top">Los bots llenan los lugares vacíos (hasta 10).</div>`:'')}
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
const nm=k=>esc(((V.G&&V.G.players[k])||{}).name||'');
const CORA='<svg viewBox="0 0 24 24"><path d="M12 21s-7.5-4.6-9.6-9.3C1 8.4 3 5 6.5 5c2 0 3.6 1.1 5.5 3 1.9-1.9 3.5-3 5.5-3C21 5 23 8.4 21.6 11.7 19.5 16.4 12 21 12 21z"/></svg>';
const BOT=`<svg viewBox="0 0 40 120" aria-hidden="true"><path class="bt-v" d="M16 10L16 34C16 42 6 44 6 54L6 110Q6 116 12 116L28 116Q34 116 34 110L34 54C34 44 24 42 24 34L24 10Z"/>
<rect class="bt-ar" x="14.5" y="9" width="11" height="4.5" rx="2"/><rect class="bt-co" x="15.5" y="2" width="9" height="8" rx="2.5"/>
<rect class="bt-et" x="8.5" y="66" width="23" height="28" rx="6"/><path class="bt-ec" transform="translate(13.6 73.2) scale(.54)" d="${'M12 21s-7.5-4.6-9.6-9.3C1 8.4 3 5 6.5 5c2 0 3.6 1.1 5.5 3 1.9-1.9 3.5-3 5.5-3C21 5 23 8.4 21.6 11.7 19.5 16.4 12 21 12 21z'}"/>
<path class="bt-br" d="M11 56L11 104"/><path class="bt-br2" d="M19.5 14L19.5 30"/></svg>`;
const PAL=['#C2512A','#2D5D8A','#3F7D4F','#8A3F7A','#B8862A','#2E7C83','#7A4A2A','#5A5FA8','#B23A5E','#4E7A2A'];
let rot=0,S={n:-1},raf=0,resN=-1,tickI=null,tickT=0,gid='',gT0=0,toque=null;
const ease=x=>1-Math.pow(1-Math.max(0,Math.min(1,x)),4);
const sfx2=k=>{try{if(typeof sfx=='function')sfx(k)}catch(e){}};
// ángulo (grados, 0 = arriba, sentido del reloj) del centro de la mesa al asiento k, medido en pantalla
function angA(k){const r=document.querySelector('#app .bt-ruedo'),s=r&&r.querySelector(`.m2d-seat[data-seat="${k}"]`);if(!r||!s)return null;
 const a=r.getBoundingClientRect(),b=s.getBoundingClientRect(),dx=b.left+b.width/2-(a.left+a.width/2),dy=b.top+b.height/2-(a.top+a.height/2);
 return Math.atan2(dx,-dy)*180/Math.PI}
function cuadro(){raf=0;if(!V||V.game!=='botella'||!V.G)return;const G=V.G,el=document.getElementById('bt-bot');
 if(S.n>=0&&el){const tg=angA(S.to);if(tg!=null){const d=((tg-S.from)%360+360)%360,end=S.from+360*S.v+d,p=(performance.now()-S.t0)/S.dur;
   rot=p>=1?S.from+360*S.v+d:S.from+(end-S.from)*ease(p);
   const n=G.players.length,sec=Math.floor(rot/(360/n));if(p<1&&tickI!==null&&sec!==tickI&&performance.now()-tickT>45){sfx2('tick');tickT=performance.now()}tickI=sec;
   if(p>=1)S.fin=1}}
 if(el)el.style.transform=`translate(-50%,-50%) rotate(${rot.toFixed(2)}deg)`;
 if(S.n>=0&&!S.fin||G.st=='spin')raf=requestAnimationFrame(cuadro)}
function sigue(){if(!raf)raf=requestAnimationFrame(cuadro)}
// mesa: posición de cada asiento en el óvalo; tú abajo, los demás en el sentido del reloj
function asientos(){const G=V.G,n=G.players.length,me=V.me>=0?V.me:0,E=performance.now()-gT0;
 return G.players.map((p,k)=>{const j=(k-me+n)%n,a=Math.PI+j*2*Math.PI/n,sx=Math.sin(a).toFixed(4),sy=Math.cos(a).toFixed(4),
  gira=(G.st=='wait'&&G.turn==k)||(G.st=='spin'&&G.sp&&G.sp.k==k),perd=G.st=='res'&&G.sp&&G.sp.to==k,out=G.out[k]&&!perd,vm=G.o.vidas,
  vid=Array.from({length:vm},(_,i)=>`<i class="${i<G.vid[k]?'':'ya'}${perd&&i==G.vid[k]?' pop':''}">${CORA}</i>`).join('');
  return `<div class="m2d-seat bt-s${gira?' on':''}${out?' out':''}${perd?' perd':''}" data-seat="${k}" style="--c:${PAL[k%10]};--sx:${sx};--sy:${sy};animation-delay:${Math.round(j*70-E)}ms">
  <div class="m2d-av">${M2D.retrato(k)}</div><div class="m2d-nm">${k==V.me?'Tú':nm(k)}</div><div class="bt-vid">${vid}</div></div>`}).join('')}
function puede(){const G=V.G;return G&&G.phase=='play'&&V.me>=0&&G.turn==V.me&&G.st=='wait'&&!G.out[V.me]}
function gira(f){if(!puede())return;toque=Date.now();send({t:'spin',f});sfx2('go');render()}
function mesa(){const G=V.G,mine=puede(),sp=G.sp,E=G.el||0;
 const hint=G.st=='wait'?(mine?'Toca la botella para girarla':`Gira ${nm(G.turn)}`):G.st=='spin'?'Gira, gira…':
  G.out[sp.to]?`${sp.to==V.me?'Quedaste':nm(sp.to)+' queda'} fuera`:`Le tocó a ${sp.to==V.me?'ti':nm(sp.to)}`;
 const aviso=G.st=='res'?`<div class="bt-aviso${G.out[sp.to]?' fuera':''}" style="animation-delay:-${E}ms">${M2D.retrato(sp.to,'big',G.out[sp.to]?'triste':'sorpresa')}<b>${sp.to==V.me?'¡Te tocó!':'¡Le tocó a '+nm(sp.to)+'!'}</b></div>`:'';
 const espera=toque&&Date.now()-toque<2500&&G.st=='wait';
 const centro=`<div class="bt-ruedo"><div class="bt-mesa"></div>
  <div id="bt-bot" class="bt-bot${mine?' tu':''}" style="transform:translate(-50%,-50%) rotate(${rot.toFixed(2)}deg)"><div class="bt-in${espera?' va':''}">${BOT}</div></div>
  ${asientos()}</div>`;
 return M2D.mesa({cls:'bt2'+(mine?' tu':''),estilo:'',seats:[],centro:'',capa:centro+aviso,hint,mine,yo:'',
  acc:mine?`<button class="ui-btn" onclick="BOTELLA.gira(.75)">Girar</button>`:'',rules})}
function fin(){const G=V.G,w=G.win,P=V.players,ks=G.players.map((p,k)=>k).sort((a,b)=>(b==w)-(a==w)||G.vid[b]-G.vid[a]||G.perd[a]-G.perd[b]);
 return M2D.mesa({cls:'bt2',capa:`<div class="m2d-fin">${w!=null?M2D.retrato(w,'big','feliz'):''}<h2>${w!=null?(w==V.me?'¡Ganaste!':nm(w)+' gana'):'Fin de la partida'}</h2>
  <div class="m2d-tab">${ks.map(k=>`<div class="${k==w?'w':''}">${M2D.retrato(k,'',k==w?'feliz':'triste')}<b>${nm(k)}</b><span>${P[k]&&P[k].out?'se fue':k==w?'sigue en pie':G.perd[k]+(G.perd[k]==1?' vez':' veces')}</span></div>`).join('')}</div>
  <div class="m2d-bts"><button class="ui-btn" onclick="send({t:'reset'})">Nueva partida</button><button class="ui-btn sec" onclick="leave()">Salir</button></div></div>`,rules})}
function body(){const G=V.G;if(!G)return `<div class="box"><b>La Botella</b><p>Esperando la partida…</p></div>`;
 const id=G.players.map(p=>p.id).join();if(id!==gid){gid=id;gT0=performance.now();S={n:-1};resN=-1;rot=0}
 M2D.suelta=null;M2D.teclas=k=>{if((k==' '||k=='Enter')&&puede()){gira(.75);return 1}};
 return G.phase=='final'?fin():mesa()}
function after(){const G=V&&V.G;if(!G||V.game!=='botella')return;const sp=G.sp;
 if(sp&&sp.n!==S.n){if(G.st=='spin'){S={n:sp.n,from:rot,t0:performance.now()-sp.ago,dur:sp.dur,v:sp.v,to:sp.to};tickI=null;toque=null}
  else{S={n:sp.n,from:rot,t0:-1e9,dur:1,v:0,to:sp.to}}}   // llegó tarde: apunta directo
 else if(sp&&S.to!==sp.to)S.to=sp.to;   // se levantó a quien apuntaba
 if(G.st=='res'&&sp&&resN!==sp.n){resN=sp.n;sfx2('bad');M2D.reac(sp.to,G.out[sp.to]?'triste':'sorpresa',2600);if(sp.k!==sp.to)M2D.reac(sp.k,'feliz',2200)}
 if(G.phase=='final'&&resN!==-2){resN=-2;sfx2('win')}
 sigue()}
// tocar o deslizar la botella: lo rápido del deslizón da la fuerza
let pd=null;
document.addEventListener('pointerdown',e=>{const b=e.target.closest&&e.target.closest('#app .bt-bot.tu');if(b)pd={x:e.clientX,y:e.clientY,t:performance.now()}},true);
document.addEventListener('pointerup',e=>{if(!pd)return;const d=Math.hypot(e.clientX-pd.x,e.clientY-pd.y),dt=Math.max(16,performance.now()-pd.t);pd=null;
 gira(d<12?.75:Math.max(.3,Math.min(1,d/dt/1.6)))},true);
document.addEventListener('pointercancel',()=>{pd=null},true);
window.BOTELLA={gira};
GM.botella={name:'La Botella',emoji:'',max:10,rules,lobby,body,after,face:()=>({h:''})};
})();
