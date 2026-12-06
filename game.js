const GM={};
const A=document.getElementById('app'),RN=['A','2','3','4','5','6','7','8','9','10','J','Q','K'],SU=['♠','♥','♦','♣'];
let S=null,V=null,v=0,sortS=false,sel=new Set(),staged=[],armando=false,msg='',online=true,pname='',code='',manual=false,myOrder=[],dg=null,noClick=0,seenTs=0,lastTs=-1,mute=false,AC=null,cdEnd=0,rlEnd=0,cdT=null,cdN=0,dealKey=-1,prevHand=new Set(),prevTop=-1,pgame='continental',upick=null;
try{S=JSON.parse(localStorage.getItem('cont_s')||'null');pname=localStorage.getItem('cont_n')||'';pgame=localStorage.getItem('cont_g')||'continental'}catch(e){}
const esc=s=>String(s).replace(/[&<>"]/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[m]));
const FX=document.createElement('div');FX.id='fx';document.body.appendChild(FX);
const RM=matchMedia('(prefers-reduced-motion:reduce)').matches;
function sfx(k){if(mute)return;try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();AC.resume();
 if(cardSfx(k))return;const f={bad:[[170,.18,'sawtooth']],tick:[[660,.08]],msg:[[740,.07],[988,.12]],go:[[880,.25]],card:[[420,.06,'triangle']],win:[[523,.12],[659,.12],[784,.12],[1047,.35]]}[k];let t=AC.currentTime;
 f.forEach(([hz,d,ty])=>{const o=AC.createOscillator(),g=AC.createGain();o.type=ty||'sine';o.frequency.value=hz;g.gain.setValueAtTime(.15,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g);g.connect(AC.destination);o.start(t);o.stop(t+d);t+=d})}catch(e){}}
// el audio se apaga solo cuando el sistema lo suspende (llamada, otra app, pantalla apagada, audífonos) y no siempre lo regresa:
// se reanuda con cualquier toque (en iPhone cuenta touchend/click, no pointerdown), al volver a la pestaña y cada 2 s
const acUp=()=>{try{if(AC&&AC.state!=='running'&&!document.hidden){const p=AC.resume();if(p&&p.catch)p.catch(()=>{})}}catch(e){}};
// musSync va DENTRO del toque (no en setTimeout): así el mp3 arranca con el primer toque también en celular.
const acNew=()=>{try{AC=AC||new(window.AudioContext||window.webkitAudioContext)()}catch(e){}},acMus=()=>{if(typeof musSync=='function')try{musSync()}catch(e){}};
// en celular pointerdown todavía no da permiso: intentar ahí hacía que el mp3 fallara y los toques siguientes lo creyeran sonando
const acOk=()=>{const u=navigator.userActivation;return !u||u.isActive};
['pointerdown','pointerup','touchend','click','keydown'].forEach(k=>document.addEventListener(k,()=>{if(!acOk())return;acNew();acUp();acMus()},{capture:true,passive:true}));
// al irse a otra app se suspende y al volver se reanuda: en Android el audio quedaba "corriendo" pero mudo tras WhatsApp
['focus','pageshow'].forEach(k=>addEventListener(k,acUp));
document.addEventListener('visibilitychange',()=>{try{if(document.hidden){if(AC&&AC.state==='running')AC.suspend().catch(()=>{})}else{acUp();acMus()}}catch(e){}});
// cada 2 s: si el reloj del audio no avanza estando "running", se atoró: primero suspender y reanudar, luego crearlo de nuevo
let acT=-1,acN=0;
setInterval(()=>{if(document.hidden)return;acUp();
 try{if(AC&&AC.state==='running'){if(AC.currentTime===acT){acN++;if(acN===1)AC.suspend().then(()=>AC.resume()).catch(()=>{});else if(acN>=3){const v=AC;AC=null;acN=0;v.close().catch(()=>{});acNew();acUp()}}else acN=0;acT=AC?AC.currentTime:-1}}catch(e){}
 acMus()},2000);
function confetti(n){if(RM)return;for(let k=0;k<n;k++){const e=document.createElement('i');e.style.cssText=`left:${Math.random()*100}%;background:hsl(${Math.random()*360},90%,60%);animation-duration:${2+Math.random()*2}s;animation-delay:${Math.random()*.8}s`;FX.appendChild(e);setTimeout(()=>e.remove(),5000)}}
function banner(t){const e=document.createElement('div');e.className='ban';e.textContent=t;FX.appendChild(e);setTimeout(()=>e.remove(),2800)}
function cdStart(ms,rc){const t0=Date.now();rlEnd=t0+(rc||0);sfx('shuf');cdEnd=t0+ms;cdN=0;clearInterval(cdT);cdT=setInterval(()=>{const now=Date.now(),n=Math.ceil((cdEnd-now)/1000);if(now>=rlEnd&&n!==cdN){cdN=n;sfx(n>0?'tick':'go')}if(n<=0)clearInterval(cdT);render()},100)}
// si la sala de espera se está yendo (fundido a negro al empezar), la ruleta sale cuando termina, con el tiempo que le quede
function rouletteStart(n,ya){if(!ya&&window.SALA&&SALA.on()){const t0=Date.now(),w=()=>{if(SALA.on()&&Date.now()-t0<4000)return setTimeout(w,80);const left=n.rc-(Date.now()-t0);if(left>1500)rouletteStart(Object.assign({},n,{rc:left}),1)};return setTimeout(w,80)}
 const rl=n.rl;if(!rl||!(n.rc>0))return;const old=document.getElementById('rl');if(old)old.remove();
 const who=n.players[rl.who].name,ms=n.rc,spin=Math.max(0,Math.min(4800,ms-1700)),th=360/52,fin=360*6-(rl.sl+.5)*th+(Math.random()-.5)*th*.6;
 const el=document.createElement('div');el.id='rl';
 el.innerHTML=`<div class="rt">Ruleta del comodín</div><div class="rw"><div class="rp">▼</div><div class="rd"><i class="rj">${window.CCART?`<img src="${CCART.cara({j:1},{st:scards}).toDataURL()}" alt="">`:''}</i></div></div><div class="rs">${esc(who)} puede ganarse un comodín (1 de 52)</div><div class="rr"></div>`;
 document.body.appendChild(el);
 const rd=el.querySelector('.rd'),rr=el.querySelector('.rr'),show=()=>{rr.textContent=rl.hit?'¡'+who+' se queda un comodín!':'Nadie se lleva el comodín';rr.className='rr on'+(rl.hit?' win':'');sfx(rl.hit?'win':'tick');if(rl.hit)confetti(60)};
 if(RM||spin<600){rd.style.transform=`rotate(${fin}deg)`;show()}
 else{rd.style.transition=`transform ${spin}ms cubic-bezier(.12,.6,.1,1)`;rd.getBoundingClientRect();requestAnimationFrame(()=>{rd.style.transform=`rotate(${fin}deg)`});
  setTimeout(show,spin+100);let w=70,t=0;const f=()=>{if(!el.isConnected||t>spin)return;sfx('card');t+=w;w*=1.08;setTimeout(f,w)};f()}
 setTimeout(()=>el.remove(),ms)}
function onNew(o,n){if(!n){dealKey=-1;lastN=-1;return}
 if(n.phase=='play'&&n.cd>0&&dealKey!==n.dn){dealKey=n.dn;cdStart(n.cd,n.rc);rouletteStart(n)}
 else if(o&&n.phase=='play'&&n.turn===V.me&&o.turn!==n.turn&&V.game!=='colonos')sfx('go');   // Colonos tiene los suyos (COSND)
 evs(n);
 const g=GM[V.game];if(g&&g.win){if(n.phase=='end'&&(!o||o.phase!='end'||o.round!==n.round))g.win(n,0);
 if(n.phase=='final'&&(!o||o.phase!='final'))g.win(n,1)}}
function bad(t){msg='No puedes hacer eso. '+t;sfx('bad');render();document.querySelectorAll('.c.s').forEach(e=>e.classList.add('bad'));if(navigator.vibrate)navigator.vibrate(120)}
const BGS={green:'#1f8a5a',blue:'#2a6db0',red:'#a4303a',orange:'#c8731d',purple:'#6b3fa3',graphite:'#3d434b'};
const BKS={red:'#8e1b1b',blue:'#1e4fa3',green:'#1e7a45',gold:'#c9a227',black:'#26262b',neon:'linear-gradient(45deg,#00e5ff,#a100ff)'},CARDS=['classic','big','black','retro','contrast'];
let sbg='green',scards='classic',sback='red',lastN=-1;
try{sbg=localStorage.getItem('cont_bg')||'green';scards=localStorage.getItem('cont_cards')||'classic';sback=localStorage.getItem('cont_back')||'red'}catch(e){}
if(!BGS[sbg])sbg='green';if(!CARDS.includes(scards))scards='classic';if(!BKS[sback])sback='red';
let cbl=false;try{cbl=localStorage.getItem('cont_cb')=='1'}catch(e){}
const gnow=()=>S&&V?V.game:pgame;
function theme(){const r=document.documentElement;r.dataset.game=({uno:'uno',monopolydeal:'md'})[gnow()]||'';r.dataset.cb=cbl?'on':'off';if(gnow()!='uno')delete r.dataset.ucol}
const setCb=x=>{cbl=x;try{localStorage.setItem('cont_cb',x?'1':'0')}catch(e){}render()};
const H1=t=>gnow()=='uno'?'<h1 class="ulogo"><span>UNO</span></h1>':gnow()=='monopolydeal'?'<h1 class="mlogo"><span>MONOPOLY</span><small>DEAL</small></h1>':`<h1>${t}</h1>`;
function applyStyle(){document.documentElement.dataset.bg=sbg;document.documentElement.dataset.cards=scards;document.documentElement.dataset.back=sback;try{localStorage.setItem('cont_bg',sbg);localStorage.setItem('cont_cards',scards);localStorage.setItem('cont_back',sback)}catch(e){}}
const setBg=x=>{sbg=x;applyStyle();render()},setCards=x=>{scards=x;applyStyle();render()},setBack=x=>{sback=x;applyStyle();render()};
applyStyle();
function styleUI(){if(gnow()=='monopolydeal')return '';if(gnow()=='uno')return `<div class="box"><b>Estilo UNO</b> (caja clásica)<br>Letra del color en cada carta (ayuda si confundes colores): <button class="b g sm2${cbl?' on':''}" onclick="setCb(${!cbl})">${cbl?'Sí':'No'}</button></div>`;return '<div class="box">Fondo: '+Object.keys(BGS).map(k=>`<button class="sw${sbg==k?' on':''}" style="background:${BGS[k]}" onclick="setBg('${k}')" aria-label="${k}"></button>`).join('')+`<br>Cartas: ${[['classic','Clásicas'],['big','Grandes'],['black','Negras'],['retro','Retro'],['contrast','Contraste']].map(([k,n])=>`<button class="b g sm2${scards==k?' on':''}" onclick="setCards('${k}')">${n}</button>`).join('')}<br>Reverso: ${Object.keys(BKS).map(k=>`<button class="sw${sback==k?' on':''}" style="background:${BKS[k]}" onclick="setBack('${k}')" aria-label="${k}"></button>`).join('')}</div>`}
function nz(d,f,q,v,at){const n=AC.sampleRate*d|0,b=AC.createBuffer(1,n,AC.sampleRate),a=b.getChannelData(0);for(let i=0;i<n;i++)a[i]=(Math.random()*2-1)*Math.pow(1-i/n,2);const s=AC.createBufferSource(),fl=AC.createBiquadFilter(),g=AC.createGain();s.buffer=b;fl.type='bandpass';fl.frequency.value=f;fl.Q.value=q;g.gain.value=v;s.connect(fl);fl.connect(g);g.connect(AC.destination);s.start(AC.currentTime+(at||0))}
// poner carta/pieza: tres grabaciones al azar (modelos/sonidos/pone_1..3.mp3); se bajan al primer toque (antes de bajar, silencio)
const PONE=[];let poneP=0;function poneRec(){if(!AC)return false;if(!poneP){poneP=1;[1,2,3].forEach(i=>fetch('/modelos/sonidos/pone_'+i+'.mp3').then(r=>r.arrayBuffer()).then(a=>AC.decodeAudioData(a)).then(b=>PONE.push(b)).catch(()=>{}))}
 if(!PONE.length)return false;const s=AC.createBufferSource(),g=AC.createGain();s.buffer=PONE[Math.random()*PONE.length|0];s.playbackRate.value=.97+Math.random()*.06;g.gain.value=.9;s.connect(g);g.connect(AC.destination);s.start();return true}
addEventListener('pointerdown',()=>{try{AC=AC||new(window.AudioContext||window.webkitAudioContext)()}catch(e){}poneRec();tomRec(1)},{once:true,passive:true});
// tomate: cuatro grabaciones CC0 al azar (modelos/sonidos/tomate_1..4.mp3, FUENTES.txt); mientras bajan, el ruido sintetizado
const TOMR=[];let tomP=0;function tomRec(pre){if(!AC)return false;if(!tomP){tomP=1;[1,2,3,4].forEach(i=>fetch('/modelos/sonidos/tomate_'+i+'.mp3').then(r=>r.arrayBuffer()).then(a=>AC.decodeAudioData(a)).then(b=>TOMR.push(b)).catch(()=>{}))}
 if(pre||!TOMR.length)return false;const s=AC.createBufferSource(),g=AC.createGain();s.buffer=TOMR[Math.random()*TOMR.length|0];s.playbackRate.value=.92+Math.random()*.16;g.gain.value=1;s.connect(g);g.connect(AC.destination);s.start();return true}
function cardSfx(k){if(k=='splat'){if(!tomRec()){nz(.22,320,.6,1.8);nz(.14,1300,1,.9,.03);nz(.08,2600,1.5,.5,.06)}}else if(k=='draw'){nz(.1,3200,1,.9);nz(.07,1800,1.2,.6,.05)}else if(k=='place'){poneRec()}else if(k=='shuf'){for(let i=0;i<7;i++)nz(.05,2500+Math.random()*1500,1,.7,i*.07)}else if(k=='chip'){nz(.03,5200,6,.9);nz(.04,3600,5,.6,.035)}else if(k=='chips'){for(let i=0;i<6;i++)nz(.03,4200+Math.random()*1800,5,.7,i*.05+Math.random()*.02)}else if(k=='deal'){nz(.12,2600,.9,.7);nz(.04,1400,2,.5,.1)}else if(k=='bj'){sfx('win');for(let i=0;i<8;i++)nz(.03,4500+Math.random()*1500,5,.6,.5+i*.05)}else return false;return true}
function fly(a,b,id){if(RM||!a||!b)return;const r=a.getBoundingClientRect(),q=b.getBoundingClientRect(),W=46,H=64;
 const e=document.createElement('div');e.className='c fly'+(id==null?' bk':'');
 if(id!=null){const f=(GM[V.game]||GM.continental).face(id);e.innerHTML=f.h;if(f.cls)e.className+=' '+f.cls}
 const gm=GM[V.game]||{},ui=id!=null?gm.face&&gm.face(id).ui:gm.back&&gm.back();
 e.style.cssText=`left:${r.left+r.width/2-W/2}px;top:${r.top+r.height/2-H/2}px;width:${W}px;height:${H}px`;if(ui){e.className+=' ucv';e.style.setProperty('--ui',`url(${ui})`)}FX.appendChild(e);
 requestAnimationFrame(()=>requestAnimationFrame(()=>{e.style.transform=`translate(${q.left+q.width/2-r.left-r.width/2}px,${q.top+q.height/2-r.top-r.height/2}px)`}));
 setTimeout(()=>e.remove(),700)}
function flyEv(e){const $=s=>document.querySelector(s),dk=()=>$('#deck2')&&Math.random()<.5?$('#deck2'):$('#deck'),seat=k=>$(`[data-seat="${k}"]`),t=e.t;
 if(t.startsWith('robó'))fly(dk(),seat(e.k),null);
 else if(t.startsWith('tomó'))fly($('#disc'),seat(e.k),e.c);
 else if(t.startsWith('compró')){fly($('#disc'),seat(e.k),e.c);fly(dk(),seat(e.k),null)}
 else if(/^(descartó|jugó)/.test(t))fly(seat(e.k),$('#disc'),e.c);
 else if(t.startsWith('pegó')||t.startsWith('cambió'))fly(seat(e.k),$('#mesa'),e.c);
 else if(/^(guardó|puso|movió)/.test(t))fly(seat(e.k),$(`[data-tbl="${e.k}"]`)||$('#mesa'),e.c);
 else if(t.startsWith('se bajó'))fly(seat(e.k),$('#mesa'),null)}
function evs(n){const ln=n.ln||0;if(ln<lastN||lastN<0){lastN=ln;return}if(ln==lastN)return;
 const ev=(n.log||[]).filter(e=>e.n>lastN).slice(-3);lastN=ln;
 ev.forEach((e,i)=>setTimeout(()=>{if(V.game!=='colonos')sfx(/^(robó|tomó|compró)/.test(e.t)?'draw':/^(quiere|dijo)/.test(e.t)?'tick':'place');const gm=GM[V.game];if(gm&&gm.ev)gm.ev(e);if(gm&&gm.fx&&gm.fx(e))return;if(!(e.k===V.me&&/^(robó|tomó|compró)/.test(e.t)))flyEv(e)},60+i*320))}
function copyT(t){const ok=()=>banner('Código copiado ✓');const fb=()=>{const a=document.createElement('textarea');a.value=t;document.body.appendChild(a);a.select();try{document.execCommand('copy');ok()}catch(e){}a.remove()};
 try{navigator.clipboard.writeText(t).then(ok,fb)}catch(e){fb()}}
const CH=document.createElement('div');CH.id='chat';
CH.innerHTML=`<div id="cp"><div id="cl"></div><div id="cf"><input id="ci" maxlength="300" placeholder="Escribe un mensaje…" onkeydown="if(event.key==='Enter')chatSend()"><button class="b sm2" onclick="chatSend()">Enviar</button></div></div><button id="cb" onclick="chatTog()" aria-label="Chat">${window.UI&&UI.ico?UI.ico('chat'):'Chat'}<span id="cn"></span></button>`;
document.body.appendChild(CH);let chatOpen=false;
const CCJ=['uno','continental','monopolydeal','merida','colonos','ruleta','rummy'];   // mesas que usan la ventana de chat de la casa (todas)
const enSala=()=>!!window.CCHAT&&!!S&&!!V&&(/sala[23]d/.test(document.documentElement.className)||CCJ.includes(V.game));   // en la sala de espera el chat es la ventana de c_casa_chat.js
let fwdTs=-1;
addEventListener('keydown',e=>{if(e.key!=='Enter'||e.altKey||e.ctrlKey||e.metaKey||!window.CCHAT)return;const t=e.target;if(t&&(t.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)))return;   // Enter solo abre el chat (en la casa y en todas las mesas)
 e.preventDefault();e.stopImmediatePropagation();CCHAT.abrir();if(typeof chatUp=='function')chatUp()},true);
function chatTog(){if(enSala()){CCHAT.tog();chatUp();return}chatOpen=!chatOpen;CH.classList.toggle('open',chatOpen);chatUp();if(chatOpen)document.getElementById('ci').focus()}
function chatUp(){const ch=(V&&V.chat)||[],l=document.getElementById('cl');CH.style.display=S&&V?'block':'none';document.documentElement.classList.toggle('ccmesa',enSala());if(!V)return;
 l.innerHTML=ch.map(m=>`<div>${m.k>=0?chip(m.k):''}<b>${esc(m.name)}:</b> ${esc(m.t)}</div>`).join('');
 const nw=ch.length?ch[ch.length-1].ts:0;const sl=enSala();if(lastTs>=0&&nw>lastTs&&ch[ch.length-1].k!==V.me&&!sl)sfx('tick');lastTs=nw;
 if(sl){const vj=fwdTs<0;ch.forEach(m=>{if(m.ts>fwdTs)CCHAT.add(m.name,m.t,m.k===V.me,null,{canal:'sala:'+S.c,viejo:vj})});fwdTs=nw;if(CCHAT.ab())seenTs=nw}else fwdTs=-1;
 if(chatOpen){seenTs=nw;l.scrollTop=l.scrollHeight}
 const u=ch.filter(m=>m.ts>seenTs&&m.k!==V.me).length;document.getElementById('cn').textContent=u?' '+u:'';document.querySelectorAll('.m2d-cn').forEach(e=>e.textContent=u||'')}
function chatSend(){const i=document.getElementById('ci'),t=i.value.trim();if(!t||!S)return;i.value='';i.focus();api('act',{c:S.c,t:S.t,m:{t:'chat',text:t}}).then(d=>{if(d&&d.err){i.value=t;bad(d.err==='Acción desconocida.'?'El servidor no tiene el chat: reinícialo (Ctrl+C y node server.js).':d.err)}}).catch(()=>{i.value=t;bad('Sin conexión.')})}
const oi=c=>{const k=myOrder.indexOf(c.id);return k<0?1e6+c.id:k};
function cyc(){if(!manual&&!sortS)sortS=true;else if(sortS){sortS=false;manual=true}else manual=false;render()}
document.addEventListener('pointerdown',e=>{if(dg&&dg.on)return;const c=e.target.closest&&((window.MANO2D&&MANO2D.carta(e))||e.target.closest('#hand .c, #mini .c'));if(!c)return;dg={id:+c.dataset.id,x:e.clientX,y:e.clientY,on:0,el:c,from:c.closest('#mini')?'slot':'hand'};if(window.MANO2D)MANO2D.down(dg,e)});   // Continental 2D: c_mano2d.js (tomar, resorte y hueco)
document.addEventListener('pointermove',e=>{if(!dg)return;
 if(!dg.on&&Math.hypot(e.clientX-dg.x,e.clientY-dg.y)>10){dg.on=1;const r=dg.el.getBoundingClientRect();dg.g=dg.el.cloneNode(true);dg.g.className+=' fly';dg.g.removeAttribute('onclick');dg.g.style.cssText=`left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;transition:none;z-index:90`+(dg.el.style.getPropertyValue("--ui")?`;--ui:${dg.el.style.getPropertyValue("--ui")}`:"");FX.appendChild(dg.g);dg.el.style.opacity=.3;if(dg.m)MANO2D.start(dg,e)}
 if(dg.on){if(dg.m)MANO2D.move(dg,e);else dg.g.style.transform=`translate(${e.clientX-dg.x}px,${e.clientY-dg.y}px)`;const t=document.elementFromPoint(e.clientX,e.clientY),sl=t&&t.closest&&t.closest('.slot');document.querySelectorAll('.slot.over').forEach(x=>x.classList.remove('over'));if(armando&&sl)sl.classList.add('over')}});
document.addEventListener('pointerup',e=>{if(!dg)return;const d=dg;dg=null;if(!d.on)return;noClick=Date.now();
 const tt=document.elementFromPoint(e.clientX,e.clientY),sl=tt&&tt.closest&&tt.closest('.slot');
 if(d.m&&!(armando&&sl))return MANO2D.suelta(d);d.g.remove();d.el.style.opacity='';
 if(armando&&sl)return d.grupo&&window.MANO2D&&MANO2D.slotGrupo?MANO2D.slotGrupo(d,+sl.dataset.k,e.clientX,e.clientY):dropSlot(d.id,+sl.dataset.k,e.clientX,e.clientY);
 if(d.from=='slot')return unslot(d.id);
 const els=[...document.querySelectorAll('#hand .c')].filter(x=>+x.dataset.id!==d.id);let best=-1,bd=1e12;
 els.forEach((x,k)=>{const r=x.getBoundingClientRect(),dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2),dd=dx*dx+dy*dy;if(dd<bd){bd=dd;best=k}});
 const ids=els.map(x=>+x.dataset.id),r=best>=0?els[best].getBoundingClientRect():null;ids.splice(best<0?0:best+(e.clientX>r.left+r.width/2?1:0),0,d.id);
 myOrder=ids;manual=true;render()});
document.addEventListener('pointercancel',()=>{if(dg&&dg.g)dg.g.remove();dg=null;render()});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
// me: clave de este aparato; con ella el servidor te regresa tu lugar si te sales a media partida
const ME=(()=>{let m=null;try{m=localStorage.getItem('cont_me');if(!m){m=Math.random().toString(36).slice(2)+Date.now().toString(36);localStorage.setItem('cont_me',m)}}catch(e){}return m})();
const api=async(p,b)=>(await fetch(p,{method:'POST',body:JSON.stringify(Object.assign({me:ME},b))})).json();
function store(){CH.style.display=S&&V?'block':'none';try{S?localStorage.setItem('cont_s',JSON.stringify(S)):localStorage.removeItem('cont_s');localStorage.setItem('cont_n',pname);localStorage.setItem('cont_g',pgame)}catch(e){}}
function enter(d){if(d.err){msg=d.err;return render()}S={c:d.c,t:d.t};V=null;v=0;msg='';store();loop();render()}
async function mk(mode){pname=pname.trim()||'Jugador';try{enter(await api('new',{name:pname,mode,game:pgame,av:window.AV?AV.mio():''}))}catch(e){msg='No se pudo conectar con el servidor.';render()}}
// ir a mirar una partida que ya empezó (sin jugar: ves la mesa sin las cartas de nadie y puedes chatear)
async function watchR(c){pname=pname.trim()||'Alguien';try{enter(await api('watch',{c,name:pname}))}catch(e){msg='No se pudo conectar con el servidor.';render()}}
function joinSpec(){code=V.code;S=null;V=null;joinR()}
const mirTxt=()=>V&&V.watch?'Mirando la partida':'Mirando como host';
async function joinR(){pname=pname.trim()||'Jugador';try{enter(await api('join',{c:code.trim(),name:pname,av:window.AV?AV.mio():''}))}catch(e){msg='No se pudo conectar con el servidor.';render()}}
function leave(){S=null;V=null;store();render()}
async function loop(){const my=S;while(S===my){try{const d=await(await fetch(`poll?c=${S.c}&t=${S.t}&v=${v}`)).json();online=true;if(window.GENTE&&d)GENTE.pon(d.q,d.inv);
  if(d.gone||d.kicked){msg=d.kicked?'Fuiste expulsado de la sala.':'La sala ya no existe.';S=null;V=null;store();render();return}
  if(!d.same){const o=V&&V.G;if(!o||!d.G||o.tc!==d.G.tc||o.phase!==d.G.phase||o.round!==d.G.round){sel=new Set();staged=[];armando=false}V=d;v=d.v;onNew(o,d.G);chatUp();tomSync()}render()}
 catch(e){online=false;render();await sleep(1500)}}}
async function send(m){msg='';try{const d=await api('act',{c:S.c,t:S.t,m});if(d.err){bad(d.err);return false}sel=new Set();return true}catch(e){bad('Sin conexión.');return false}}
// ---- 🍅 tomates: si alguien tarda más de V.tom ms en su turno, los demás (y quien esté mirando) se los pueden lanzar ----
let tomT0=0,tomN=-1;const TOMB=document.createElement('button');TOMB.id='tombtn';document.body.appendChild(TOMB);
TOMB.onclick=()=>{if(S)api('act',{c:S.c,t:S.t,m:{t:'tomato'}}).then(d=>{if(d&&d.err&&d.err!=='Más despacio.')bad(d.err)}).catch(()=>{})};   // se puede spamear
function tomSync(){const G=V&&V.G;if(!G){tomN=-1;return}if(typeof V.tt=='number')tomT0=Date.now()-V.tt;
 const fx=V.fx||[],mx=fx.reduce((a,f)=>Math.max(a,f.n),0);if(tomN<0){tomN=mx;return}
 fx.filter(f=>f.n>tomN).forEach((f,i)=>setTimeout(()=>tomFly(f),i*160));tomN=Math.max(tomN,mx)}
setInterval(()=>{const G=S&&V&&V.G,k=G?G.turn:null,p=G&&V.players[k],ok=!!(G&&G.phase=='play'&&k!=null&&k!==V.me&&p&&!p.bot&&!p.out&&Date.now()-tomT0>(V.tom||15000));
 TOMB.classList.toggle('on',ok);if(ok){const t='Lanzar tomate a '+G.players[k].name;if(TOMB.title!==t){TOMB.title=t;TOMB.setAttribute('aria-label',t)}}},400);
// tomate dibujado (sin emoji): cuerpo con brillo, cáliz y rabito
const TOMSVG='<svg class="tomsvg" viewBox="0 0 48 48" aria-hidden="true"><defs><radialGradient id="tomg" cx=".36" cy=".34" r=".78"><stop offset="0" stop-color="#ff8064"/><stop offset=".55" stop-color="#e2412e"/><stop offset="1" stop-color="#a5241a"/></radialGradient></defs><path d="M24 13.5c-10.2 0-17.5 6-17.5 14.4S13.8 42.5 24 42.5s17.5-6.2 17.5-14.6S34.2 13.5 24 13.5z" fill="url(#tomg)"/><path d="M14.6 23.6a8.6 8.6 0 0 1 5.2-4.4" stroke="#fff" stroke-opacity=".6" stroke-width="2.6" stroke-linecap="round" fill="none"/><path d="M24 15.4 17 11l4.2 6.4-7.4 1.2 7.8 1.6 2.4 2.6 2.4-2.6 7.8-1.6-7.4-1.2L31 11z" fill="#4c8a38" stroke="#3a6c2a" stroke-width="1" stroke-linejoin="round"/><path d="M24 15.4c0-4 1-6.6 3.6-8.2" stroke="#3a6c2a" stroke-width="2.6" stroke-linecap="round" fill="none"/></svg>';
TOMB.innerHTML=TOMSVG;
// mancha: borde de lóbulos al azar (curva suave), pulpa más clara, semillas, gotas que salen volando y dos escurridos
function tomBlob(n,r0,r1){const p=[];for(let i=0;i<n;i++){const a=(i+Math.random()*.4)/n*6.283,r=(i%2?r0:r1)+Math.random()*4;p.push([50+Math.cos(a)*r,50+Math.sin(a)*r])}
 const m=(a,b)=>((a[0]+b[0])/2).toFixed(1)+' '+((a[1]+b[1])/2).toFixed(1);let d='M'+m(p[n-1],p[0]);p.forEach((q,i)=>{d+=`Q${q[0].toFixed(1)} ${q[1].toFixed(1)} ${m(q,p[(i+1)%n])}`});return d+'Z'}
function tomSplat(){const R=Math.random,rt=R()*360|0;let g='',s='',k='';
 for(let i=0;i<8;i++){const a=R()*6.283,r=31+R()*13;g+=`<circle cx="50" cy="50" r="${(1.8+R()*3).toFixed(1)}" style="--dx:${(Math.cos(a)*r).toFixed(1)}px;--dy:${(Math.sin(a)*r).toFixed(1)}px;animation-delay:${R()*50|0}ms"/>`}
 for(let i=0;i<5;i++){const a=R()*6.283,r=R()*11;s+=`<ellipse cx="${(50+Math.cos(a)*r).toFixed(1)}" cy="${(50+Math.sin(a)*r).toFixed(1)}" rx="1.9" ry="1.1" transform="rotate(${R()*180|0} ${(50+Math.cos(a)*r).toFixed(1)} ${(50+Math.sin(a)*r).toFixed(1)})"/>`}
 for(let i=0;i<2;i++){const x=38+R()*20;k+=`<rect class="tsd" x="${x.toFixed(1)}" y="60" width="${(4.5+R()*3).toFixed(1)}" height="${(22+R()*16).toFixed(1)}" rx="3" style="animation-delay:${300+i*260+(R()*200|0)}ms"/>`}
 return `<svg viewBox="0 0 100 100" aria-hidden="true"><g fill="#cf3324">${k}</g><g transform="rotate(${rt} 50 50)"><path fill="#cf3324" d="${tomBlob(14,18,26)}"/><path d="${tomBlob(10,9,14)}" fill="#ef5a40"/><g fill="#f3cf6e">${s}</g><g class="tsg" fill="#cf3324">${g}</g></g></svg>`}
const ctr=el=>{const r=el.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]};
// el tomate vuela (desde el asiento de quien lo lanzó, o desde abajo) hasta el nombre del que se tarda y se embarra
// seatEl(k): la etiqueta visible de ese jugador (en los 3D se esconde la que queda fuera de cámara). Sin etiqueta: arriba al centro, para que el tomate siempre se vea
const seatEl=k=>[...document.querySelectorAll(`[data-seat="${k}"]`)].find(e=>{const r=e.getBoundingClientRect();return r.width&&r.height});
function tomFly(f){if(f.k===V.me)return tomMe(f.from);const tg=seatEl(f.k);
 const fi=V.G.players.findIndex(p=>p.name==f.from),fe=fi>=0&&fi!==V.me&&seatEl(fi),[x0,y0]=fe?ctr(fe):[innerWidth/2,innerHeight-70],[x1,y1]=tg?ctr(tg):[innerWidth/2,innerHeight*.28];
 const e=document.createElement('div');e.className='tomfly';e.innerHTML=TOMSVG;document.body.appendChild(e);const mx=(x0+x1)/2,my=Math.min(y0,y1)-120,sp=Math.random()<.5?-1:1;
 // arco con giro; crece a mitad del vuelo (se acerca) y se aplasta al llegar
 const a=e.animate([{transform:`translate(${x0}px,${y0}px) rotate(0) scale(.7)`},{transform:`translate(${mx}px,${my}px) rotate(${sp*240}deg) scale(1.25)`,offset:.5},{transform:`translate(${x1}px,${y1}px) rotate(${sp*460}deg) scale(1)`,offset:.92},{transform:`translate(${x1}px,${y1}px) rotate(${sp*460}deg) scale(1.35,.55)`}],{duration:RM?1:700,easing:'cubic-bezier(.45,0,.7,1)'});
 a.onfinish=()=>{e.remove();const s=document.createElement('div');s.className='tomsplat';s.style.cssText=`left:${x1}px;top:${y1}px`;s.innerHTML=tomSplat()+`<small>${esc(f.from)}</small>`;document.body.appendChild(s);setTimeout(()=>s.remove(),2900);sfx('splat')}}
// a ti: tomatazo en la pantalla, sin texto. Chico, en la franja de en medio (nunca sobre tu mano, los botones de abajo ni la barra de arriba),
// un poco transparente y máximo 4 a la vez: dan risa pero te dejan jugar (antes eran de 80vw y con varios no se veía nada)
function tomMe(from){const ya=document.querySelectorAll('.tomme');if(ya.length>=4)ya[0].remove();const e=document.createElement('div');e.className='tomme';e.innerHTML='<i>'+tomSplat()+'</i>';const i=e.firstChild;
 i.style.left=(14+Math.random()*72)+'%';i.style.top=(22+Math.random()*28)+'%';i.style.transform=`translate(-50%,-50%) rotate(${Math.random()*360|0}deg) scale(${(.75+Math.random()*.35).toFixed(2)})`;document.body.appendChild(e);setTimeout(()=>e.remove(),2300);sfx('splat');if(navigator.vibrate)navigator.vibrate([60,40,60])}
const kick=id=>{if(confirm('¿Expulsar a este jugador?'))send({t:'kick',id})};
const hc=k=>{const h=V.G.hands[k];return Array.isArray(h)?h.length:h};
const nm=i=>esc(V.G.players[i].name);
const COL=['#e53935','#1e88e5','#fdd835','#43a047','#8e24aa','#fb8c00','#00acc1','#ec407a','#9e9d24','#8d6e63'];
const chip=k=>`<i class="chip" style="--c:${COL[k%10]}"></i>`;
function seats(bd){const G=V.G;return '<div class="seats">'+G.players.map((p,k)=>{const o=V.players[k],n=hc(k),on=G.phase=='play'&&G.turn==k,st=o.out?'expulsado':on?(G.step=='draw'?'robando…':'jugando…'):'';
 return `<div class="seat${on?' on':''}${o.out?' out':''}" data-seat="${k}" style="--c:${COL[k%10]}">${chip(k)}<b>${esc(p.name)}${k==V.me?' (tú)':''}</b><i class="dot${o.on?' on':''}"></i><div class="fan">${'<u></u>'.repeat(Math.min(n,9))}<em>${n}</em></div>${bd?bd(k):''}<small>${st}</small></div>`}).join('')+'</div>'}
function logv(){const L=(V.G.log||[]).slice(-5).reverse();return L.length?'<div class="log">'+L.map(e=>`<div>${chip(e.k)}<b>${esc(V.G.players[e.k].name)}</b> ${esc(e.t)}</div>`).join('')+'</div>':''}
function plist(){return `<div class="box"><b>Jugadores</b> (${V.players.filter(p=>!p.out).length}/${(GM[V.game]||GM.continental).max})`+V.players.map((p,k)=>`<div><i class="dot${p.on?' on':''}"></i>${esc(p.name)}${k==V.me?' (tú)':''}${p.out?' · expulsado':''}${V.host&&k!=V.me&&!p.out?` <button class="b g sm2" onclick="kick('${p.id}')">Expulsar</button>`:''}</div>`).join('')+(V.host&&V.me<0?'<div class="top">Eres el host: administras, no juegas.</div>':'')+(V.spec&&V.spec.length?`<div class="top">Mirando: ${V.spec.map(esc).join(', ')}</div>`:'')+'</div>'}
function home(){const g=GM[pgame]||GM.continental;return `${H1('Juegos de cartas')}<input placeholder="Tu nombre" maxlength="14" value="${esc(pname)}" oninput="pname=this.value">
 <div class="box"><b>Crear una sala</b><br>Juego: ${Object.keys(GM).map(k=>`<button class="b g sm2${pgame==k?' on':''}" onclick="pgame='${k}';render()">${GM[k].emoji} ${window.lobbyName?lobbyName(k):GM[k].name}</button>`).join('')}<br><button class="b" onclick="mk('listo')">Listo</button><button class="b g" onclick="mk('host')">Host</button><br><span class="top"><b>Listo</b>: creas la sala y juegas. <b>Host</b>: solo administras, no juegas.</span></div>
 <div class="box"><b>Unirme a una sala</b><br><input placeholder="Código" maxlength="5" value="${esc(code)}" oninput="code=this.value.toUpperCase()" style="text-transform:uppercase;width:120px"><button class="b" onclick="joinR()">Unirme</button></div><div class="msg">${msg}</div><div class="box">${typeof musUI=='function'?musUI():''}</div>`+styleUI()+g.rules}
// mientras el dedo desliza un panel del HUD (o sigue la inercia) no se redibuja: cambiar el HTML a media gesto corta el deslizado en celular. Se redibuja al soltar
let rHold=0,rLast=0,rPend=0;const rIn=t=>t&&t.closest&&A.contains(t)&&t.closest(".ui-bd,.ui-sheet,.mu-sc,.gj-win,[data-scroll]");
const rBusy=()=>rHold||Date.now()-rLast<180,rLater=()=>{if(rPend)return;rPend=setTimeout(function f(){if(rBusy()){rPend=setTimeout(f,90);return}rPend=0;render()},90)};
document.addEventListener("touchstart",e=>{if(rIn(e.target))rHold=1},{passive:true,capture:true});
for(const k of ["touchend","touchcancel"])document.addEventListener(k,e=>{if(!e.touches.length)rHold=0},{passive:true,capture:true});
document.addEventListener("scroll",e=>{if(rIn(e.target))rLast=Date.now()},{passive:true,capture:true});
function render(){if(rBusy()){rLater();return}theme();document.documentElement.classList.remove('lbon');if(typeof musSync=='function')musSync();if(!S){A.innerHTML=home();const lc=A.querySelector(".lb-cajas");if(lc&&window.LOBBY&&LOBBY.sx)lc.scrollLeft=LOBBY.sx;return}
 if(!V){A.innerHTML=window.LOBBY?LOBBY.carga(online?'Entrando a la sala':'Reconectando'):`<p>${online?'Entrando a la sala…':'Reconectando…'}</p>`;return}
 if(window.SALA&&SALA.tapa())return;   // casa 3D (c_sala.js): al empezar, la cámara baja a tu silla antes de mostrar el juego
 const g=GM[V.game]||GM.continental,G=V.G,cdn=Math.ceil((cdEnd-Date.now())/1000),cd=cdn>0&&Date.now()>=rlEnd?`<div class="cd">${cdn}</div>`:'',off=online?'':'<div class="box msg">Reconectando con el servidor… tu lugar y tus cartas se conservan.</div>';let h;
 // sala de espera: el host elige el juego (la misma sala sirve para todos). En la casa 3D la dibuja SALA (c_sala.js) con la casa detrás
 if(!G&&window.SALA&&SALA.sync(g)){A.innerHTML=cd+off;return}
 if(!G&&window.LOBBY){A.innerHTML=cd+off+LOBBY.sala(g);{const lc=A.querySelector(".lb-cajas");if(lc&&LOBBY.sx)lc.scrollLeft=LOBBY.sx}if(g.after)g.after();return}   // sin casa: sala de espera Cálida (c_lobby.js)
 const gsel=V.host?`<div class="box"><b>¿A qué juegan?</b><br>${Object.keys(GM).map(k=>`<button class="b g sm2${V.game==k?' on':''}" onclick="send({t:'game',g:'${k}'})">${GM[k].emoji} ${window.lobbyName?lobbyName(k):GM[k].name}</button>`).join('')}<div class="top">Al terminar una partida pueden cambiar de juego sin salir de la sala.</div></div>`:`<div class="box">Juego: <b>${g.emoji} ${window.lobbyName?lobbyName(V.game):g.name}</b> <span class="top">(lo elige el host)</span></div>`;
 if(!G)h=`${H1(g.emoji+' '+g.name)}${gsel}<div class="box">Código: <b style="font-size:1.6em;letter-spacing:.15em;cursor:pointer" onclick="copyT('${esc(V.code)}')">${esc(V.code)}</b> <span class="top">(toca para copiar)</span><br><span class="top">Enlace: ${esc(location.origin+'/#'+V.code)}</span></div>${plist()}`+(V.host?g.lobby(1)+`<button class="b g" onclick="if(confirm('¿Cerrar la sala?')){send({t:'close'});leave()}">Cerrar sala</button>`:V.watch?'<p>Estás mirando esta sala. La partida terminó: puedes unirte a la siguiente.</p><button class="b" onclick="joinSpec()">Unirme a jugar</button><button class="b g" onclick="leave()">Salir</button>':g.lobby(0)+'<p>Esperando a que el host empiece…</p><button class="b g" onclick="leave()">Salir</button>')+`<div class="msg">${msg}</div>${typeof musUI=='function'?musUI():''}`+g.rules;
 else h=g.body()+(V.watch?'<button class="b g" onclick="leave()">Dejar de mirar</button>':'');
 A.innerHTML=cd+off+h;if(g.after)g.after()}
if(location.hash.length>1)code=location.hash.slice(1).toUpperCase().slice(0,5);
addEventListener('load',()=>{if(S)loop();render()});
