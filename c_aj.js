// c_aj.js — AJX: lo común del ajedrez de la casa para el tablero 3D (c_aj3d.js, AJ3) y el 2D (c_aj2d.js, AJ2).
// - La posición sale de rehacer las jugadas (AJR, g_ajedrez.js): jugadas legales, última jugada, jaque, piezas comidas y ventaja.
// - Qué se puede tocar (marks) y qué pasa al tocar una casilla (tap): pieza y destino; al coronar, elegir la pieza (promo).
// - La jugada se ve al instante (pend) mientras contesta el servidor.
// - Cada pieza tiene un id estable (piezas): la que se mueve se anima sola, la comida se va a la orilla de quien la comió.
// - La interfaz de la partida (hud: placas con reloj, Deshacer/Tablas, ofertas, final) y la vista 2D/3D (localStorage aj_vista).
(function(){
const I=n=>window.UI?UI.ico(n):'',es=s=>typeof esc=='function'?esc(s):String(s),A=()=>window.AJR;
let sel=-1,vis='3d',pend=null,promo=null,pide=0,errV='',errT=0,prev=null,ck=null,ckT=0,ya=0,aviso=null;
try{vis=localStorage.getItem('aj_vista')||'3d'}catch(e){}
const J=()=>window.JG3&&JG3.J();
const crudo=()=>window.JG3?JG3.mine('aj'):null;
const yo=G=>{const j=J();return j&&G?G.p.indexOf(j.me):-1};
// color de un jugador (índice en p): 0 blancas, 1 negras
const colDe=(G,i)=>i===G.wi?0:1;
const miCol=G=>{const i=yo(G);return i<0?0:colDe(G,i)};
const miTurno=G=>!!G&&G.st=='play'&&G.turn===yo(G);
const nombre=k=>{const j=J(),p=j&&j.pl.find(p=>p.k===k);return p?p.n:'Alguien'};
const pl=k=>{const j=J();return j&&j.pl.find(p=>p.k===k)||null};
const esBot=G=>{const P=G&&pl(G.p[1-yo(G)]);return !!(P&&P.bot)};
// ---------- sonidos: madera (nz de game.js) y una campanita para el jaque ----------
function tono(hz,d,v,at){try{const t=AC.currentTime+(at||0),o=AC.createOscillator(),g=AC.createGain();o.type='sine';o.frequency.value=hz;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.008);g.gain.exponentialRampToValueAtTime(.0005,t+d);o.connect(g);g.connect(AC.destination);o.start(t);o.stop(t+d)}catch(e){}}
function son(k){try{if(typeof mute!='undefined'&&mute||typeof nz!='function'||typeof sfx!='function')return;if(typeof AC=='undefined'||!AC)try{sfx('-')}catch(e){}
 if(k=='pieza'){nz(.035,1050,3,.95);nz(.02,2600,6,.4,.008)}
 else if(k=='come'){nz(.05,640,2,1);nz(.03,1900,5,.7,.014);nz(.05,420,2,.55,.09)}
 else if(k=='enroque'){nz(.035,1050,3,.9);nz(.035,900,3,.8,.13)}
 else if(k=='jaque'){tono(1318,.5,.07);tono(1975,.4,.035,.012)}
 else if(k=='corona'){nz(.035,1050,3,.9);tono(988,.25,.05,.05);tono(1480,.4,.05,.14)}
 else if(k=='elige')nz(.02,3000,7,.5)
 else if(k=='quita'){nz(.03,800,3,.6);nz(.03,1100,3,.5,.07)}}catch(e){}}
// ---------- la posición (cacheada por partida y jugadas) ----------
let IK='',IV=null;
function info(G){if(!G)return null;const key=G.id+':'+G.h.join(',');if(key===IK)return IV;const R=A(),s=R.ini(),keys=new Map(),ids=Array(64).fill(-1),caps=[[],[]],ms=[];
 for(let i=0;i<64;i++)if(s.b[i])ids[i]=i;
 for(const u of G.h){const m=R.deUci(s,u);if(!m)break;const c=s.t,id=ids[m.f];
  if(m.x){const q=m.k===1?m.t+(c?8:-8):m.t;caps[c].push({id:ids[q],tp:Math.abs(m.x)});ids[q]=-1}
  ids[m.t]=id;ids[m.f]=-1;if(m.k===2){const [rf,rt]=m.t>m.f?[m.t+1,m.t-1]:[m.t-2,m.t+1];ids[rt]=ids[rf];ids[rf]=-1}
  ms.push(m);R.hace(s,m);const k=R.clave(s);keys.set(k,(keys.get(k)||0)+1)}
 const legal=R.legales(s),jq=R.jaque(s),V=R.V,mat=c=>caps[c].reduce((t,x)=>t+V[x.tp],0);
 IK=key;return IV={s,ms,keys,legal,jq,rey:jq?s.ks[s.t]:-1,ult:ms.length?ms[ms.length-1]:null,caps,ids,ventaja:[mat(0)-mat(1),mat(1)-mat(0)]}}
// piezas con id: [{id,tp,col,sq}] en el tablero y [{id,tp,col,by,n}] comidas (by: quien la comió, n: su lugar en la fila)
function piezas(G){const f=info(G);if(!f)return [];const out=[];
 for(let q=0;q<64;q++){const v=f.s.b[q];if(v)out.push({id:f.ids[q],tp:Math.abs(v),col:v>0?0:1,sq:q,cap:-1})}
 [0,1].forEach(by=>f.caps[by].forEach((x,n)=>out.push({id:x.id,tp:x.tp,col:1-by,sq:-1,cap:n,by})));return out}
// ---------- jugada en local mientras contesta el servidor ----------
function g(){const G=crudo();if(!G||!pend)return G;
 if(G.id!==pend.id||G.h.length!==pend.n||performance.now()-pend.t>4000){pend=null;return G}
 return pend.G||(pend.G=Object.assign({},G,{h:G.h.concat(pend.u),turn:1-G.turn,dr:-1,un:-1}))}
function envia(m){const G=crudo();if(!G)return;const R=A(),f=info(G),u=R.uci(m);pend={id:G.id,n:G.h.length,u,t:performance.now()};sel=-1;promo=null;
 ya=G.h.length+1;sonJugada(f.s,m);JG3.send('aj',{op:'move',id:G.id,m:u});cambio()}
// sonido de la jugada m sobre la posición s (antes de hacerla)
function sonJugada(s,m){const R=A(),c=R.copia(s);R.hace(c,m);if(R.jaque(c)){son(m.x?'come':'pieza');setTimeout(()=>son('jaque'),90)}else son(m.pr?'corona':m.k===2?'enroque':m.x?'come':'pieza')}
let avisa=()=>{};const cambio=()=>{avisa();if(typeof render=='function')render()};
// ---------- qué se puede tocar ----------
function marks(G){G=G||g();const f=info(G),r={src:new Set(),sel:-1,dst:new Map(),ult:f&&f.ult?[f.ult.f,f.ult.t]:null,rey:f?f.rey:-1};
 if(!f||pend||promo||!miTurno(G))return r;f.legal.forEach(m=>r.src.add(m.f));if(sel>=0&&!r.src.has(sel))sel=-1;r.sel=sel;
 if(sel>=0)f.legal.filter(m=>m.f===sel).forEach(m=>r.dst.set(m.t,m.x?'x':'q'));return r}
// toque en la casilla q: elige pieza, mueve la elegida o (si es coronación) pregunta a qué pieza
function tap(q){const G=g();if(!G||pend||promo||!miTurno(G))return 0;const f=info(G);
 if(sel>=0){const ms=f.legal.filter(m=>m.f===sel&&m.t===q);if(ms.length){if(ms.length>1){promo={f:sel,t:q};son('elige');cambio();return 1}envia(ms[0]);return 1}}
 if(f.legal.some(m=>m.f===q)){sel=sel===q?-1:q;son('elige');cambio();return 1}
 if(sel>=0){sel=-1;cambio()}return 0}
// soltar (arrastrar en 2D) la pieza de a en b
function suelta(a,b){const G=g();if(!G||pend||!miTurno(G))return 0;sel=a;return tap(b)}
function corona(tp){if(!promo)return;const G=g(),f=info(G),m=f.legal.find(m=>m.f===promo.f&&m.t===promo.t&&m.pr===tp);if(m)envia(m)}
// ---------- reloj: lo del servidor, corriendo en local ----------
function reloj(G){if(!G||!G.tc||!ck)return null;const r=ck.slice();if(G.st=='play'&&G.h.length>=2){const c=G.h.length%2;r[c]=Math.max(0,r[c]-(performance.now()-ckT))}return r}
const mmss=ms=>{const s=Math.ceil(ms/1000);return s>=60?Math.floor(s/60)+':'+String(s%60).padStart(2,'0'):'0:'+String(s).padStart(2,'0')};
// cada 200 ms se cambia solo el texto de los relojes (sin rehacer la interfaz)
setInterval(()=>{const G=g();if(!G||!G.tc)return;const r=reloj(G);if(!r)return;document.querySelectorAll('.ajx-rl[data-c]').forEach(e=>{const c=+e.dataset.c,t=mmss(r[c]);if(e.textContent!==t)e.textContent=t;e.classList.toggle('poco',r[c]<20e3&&G.st=='play')})},200);
// ---------- sonidos y avisos al cambiar el estado del servidor ----------
function nota(G){const p=prev;prev=G?{id:G.id,n:G.h.length,st:G.st,dr:G.dr,un:G.un}:null;if(!G)return;if(G.ck){ck=G.ck.slice();ckT=performance.now()}
 if(pend&&(G.id!==pend.id||G.h.length!==pend.n))pend=null;
 if(!p||p.id!==G.id){sel=-1;promo=null;if(G.st=='play'&&!G.h.length)avisa1((miCol(G)?'Juegas con negras':'Juegas con blancas'),'c'+G.id);return}
 if(G.h.length>p.n){if(G.h.length>ya){const R=A(),q=R.partida(G.h.slice(0,-1)),m=R.deUci(q.s,G.h[G.h.length-1]);if(m)sonJugada(q.s,m)}ya=0;sel=-1;
  const f=info(G);if(f.jq&&G.st=='play'&&G.turn===yo(G))avisa1('Jaque','j'+G.h.length)}
 else if(G.h.length<p.n){son('quita');sel=-1;promo=null}
 if(G.st=='end'&&p.st=='play'&&typeof sfx=='function')setTimeout(()=>sfx(G.w===yo(G)?'win':'tick'),G.why=='mate'?450:0);
 if(G.dr>=0&&G.dr!==yo(G)&&p.dr!==G.dr||G.un>=0&&G.un!==yo(G)&&p.un!==G.un)son('elige')}
function avisa1(t,k){aviso={t,k,t0:performance.now()}}
// ---------- interfaz ----------
// render() rehace el HTML: lo animado guarda cuándo apareció y se pinta con animation-delay negativo
const T0={},edad=k=>{const n=performance.now();if(!T0[k])T0[k]=n;return n-T0[k]},dl=k=>`animation-delay:-${edad(k)|0}ms`;
const rey=c=>`<i class="ajx-ck">${window.AJA?AJA.svg(6,c):''}</i>`;
// las comidas de quien juega con c (piezas del otro color) y su ventaja
function comidas(G,c){const f=info(G);if(!f)return '';const L=f.caps[c].slice().sort((a,b)=>b.tp-a.tp||0),v=f.ventaja[c];
 return `<span class="ajx-cm">${L.map(x=>AJA.svg(x.tp,1-c)).join('')}${v>0?`<em>+${Math.round(v/100)}</em>`:''}</span>`}
// placa de un jugador (k: índice en p): rey de su color, nombre, reloj y comidas
function placa(G,k,cls){const c=colDe(G,k),on=G.st=='play'&&G.turn===k,yo_=k===yo(G),P=pl(G.p[k]),r=reloj(G);
 return `<span class="ui-pill ajx-pl${on?' on':''}${yo_?' yo':''} ${cls||''}">${rey(c)}<span class="ajx-nm"><b>${yo_?'Tú':es(nombre(G.p[k]))}</b>${P&&P.aw?'<small class="ajx-aw">fuera</small>':comidas(G,c)}</span>${r?`<b class="ajx-rl${r[c]<20e3&&G.st=='play'?' poco':''}" data-c="${c}">${mmss(r[c])}</b>`:''}</span>`}
const POR={mate:'Jaque mate',ahogado:'Rey ahogado',material:'Material insuficiente','50':'50 jugadas sin captura',rep:'Triple repetición',acuerdo:'Tablas de acuerdo',rindió:'',tiempo:'Sin tiempo','se fue':'Se fue de la mesa'};
function hud(){const G=g();if(!G)return '';const mi=yo(G),op=1-mi,my=miTurno(G),a=(o,x)=>`JG3.a('aj','${o}'${x!=null?','+x:''})`,dos=es2d(),f=info(G),bot=esBot(G);
 const sc=G.sc||{},s0=sc[G.p[mi]]||0,s1=sc[G.p[op]]||0,P=pl(G.p[op]),fmt=v=>String(v).replace('.5','½').replace(/^0½/,'½');let b='';
 if(G.st=='play'){const mias=G.h.filter((_,j)=>(j%2===0)===(G.wi===mi)).length;
  if(mias&&!pend&&G.un<0)b+=`<button class="ui-btn sec" onclick="${a('undo')}">${bot?'Deshacer':'Pedir deshacer'}</button>`;
  if(G.h.length>=2&&G.dr<0&&!pend)b+=`<button class="ui-btn sec" onclick="${a('draw')}">Tablas</button>`;
  if(P&&P.aw==2)b+=`<button class="ui-btn sec" onclick="${a('claim')}">Cobrar partida</button>`}
 else b=`<button class="ui-btn" onclick="${a('inv',G.p[op])}">Revancha</button><button class="ui-btn sec" onclick="JGM.salir('aj')">Salir</button>`;
 const e=JG3.err();if(e&&e!==errV){errV=e;errT=performance.now();pend=null}
 let av='';if(aviso&&performance.now()-aviso.t0<2600&&G.st=='play')av=`<div class="ui ui-pill ajx-aviso${aviso.t=='Jaque'?' jq':''}" style="${dl('av'+aviso.k)}">${aviso.t}</div>`;
 // ofertas del rival
 let of='';if(G.st=='play'&&G.dr===op)of=`<div class="ui ui-card ajx-of" style="${dl('dr'+G.h.length)}"><b>${es(nombre(G.p[op]))} ofrece tablas</b><div class="bj-bb"><button class="ui-btn" onclick="${a('drawok')}">Aceptar</button><button class="ui-btn sec" onclick="${a('drawno')}">Seguir jugando</button></div></div>`;
 else if(G.st=='play'&&G.un===op)of=`<div class="ui ui-card ajx-of" style="${dl('un'+G.h.length)}"><b>${es(nombre(G.p[op]))} pide deshacer</b><div class="bj-bb"><button class="ui-btn" onclick="${a('undook')}">Sí</button><button class="ui-btn sec" onclick="${a('undono')}">No</button></div></div>`;
 else if(G.st=='play'&&(G.dr===mi||G.un===mi))of=`<div class="ui ui-pill ajx-esp" style="${dl('es'+G.dr+G.un+G.h.length)}">Esperando respuesta</div>`;
 // coronar: elegir la pieza
 const pr=promo&&my?`<div class="ui-scrim ligero" onclick="AJX.nopromo()"></div><div class="ui ui-card ajx-promo"><b>Coronar</b><div class="ajx-pr">${[5,4,3,2].map((t,i)=>`<button class="ajx-pb" style="animation-delay:${i*60}ms" onclick="AJX.corona(${t})" aria-label="${AJA.NOM[t]}">${AJA.svg(t,miCol(G))}</button>`).join('')}</div></div>`:'';
 const w=G.w,gano=w===mi,tablas=w===2,tt=tablas?'Tablas':gano?'Ganaste':'Ganó '+es(nombre(G.p[op])),rz=G.why=='rindió'?(gano?'Se rindió':'Te rendiste'):G.why=='tiempo'&&tablas?'Sin tiempo, sin material para ganar':POR[G.why]||'';
 const fin=G.st=='end'?`<div class="ui ui-card ajx-fin${gano?' gana':''}${tablas?' tab':''}" style="animation-delay:-${edad('fin'+G.id)|0}ms,${5000-(edad('fin'+G.id)|0)}ms">${rey(tablas?0:colDe(G,w))}<b>${tt}</b>${rz?`<small>${rz}</small>`:''}${s0+s1?`<span class="ajx-mar">${fmt(s0)} – ${fmt(s1)}</span>`:''}</div>`:'';
 const preg=pide?`<div class="ui-scrim ligero" onclick="AJX.pide(0)"></div><div class="ui ui-card ajx-preg"><b>¿Te levantas?</b><small>Cuenta como rendirte</small><div class="bj-bb"><button class="ui-btn" onclick="AJX.pide(0);JGM.salir('aj',1)">Rendirme</button><button class="ui-btn sec" onclick="AJX.pide(0)">Seguir</button></div></div>`:'';
 const yt=document.querySelector('.ajx-top')?' ya':'',yb=document.querySelector('.ajx-bar')?' ya':'';
 const top=dos?'':`<div class="ui bj-top jgm-top ajx-top${yt}">${placa(G,mi)}${placa(G,op)}${s0+s1&&G.st=='play'?`<span class="ui-pill ajx-sc">${fmt(s0)} – ${fmt(s1)}</span>`:''}</div>`;
 return `${top}<div class="ui ajx-der">${window.AJL&&AJL.on()?'':UI.dim(!dos,'AJX.vista()')}<button class="ui-rb" onclick="AJX.salir()" title="Levantarse" aria-label="Levantarse">${I('salir')}</button></div>
  ${av}${e?GHUD.toast(es(e),performance.now()-errT,1):''}${fin}${of}${pr}${preg}
  ${!b?'':`<div class="ui bj-bar jgm-bar ajx-bar${yb}${dos?' dos':''}" role="group" aria-label="Jugadas"><div class="bj-bb">${b}</div></div>`}`}
// opciones del reto (en la ventanita de JG3): nivel del bot y reloj; se recuerdan (localStorage aj_op)
let OP={lv:2,tc:0};try{Object.assign(OP,JSON.parse(localStorage.getItem('aj_op')||'{}'))}catch(e){}
function opciones(){const seg=(k,L)=>`<div class="ui-seg ajx-seg">${L.map(([v,n])=>`<button class="${OP[k]===v?'on':''}" onclick="AJX.pon('${k}',${v})">${n}</button>`).join('')}</div>`;
 return `<div class="ajx-ops"><div><small>Bot</small>${seg('lv',[[1,'Fácil'],[2,'Medio'],[3,'Difícil']])}</div><div><small>Reloj</small>${seg('tc',[[0,'Sin'],[5,'5 min'],[10,'10 min']])}</div></div>`}
function pon(k,v){OP[k]=v;try{localStorage.setItem('aj_op',JSON.stringify(OP))}catch(e){}if(typeof sfx=='function')sfx('tick');if(typeof render=='function')render()}
function salir(){const G=g();if(G&&G.st=='play'){pide=1;cambio();return}JGM.salir('aj',1)}
function es2d(){return vis=='2d'||!!(window.AJL&&AJL.on())}
function vista(v){vis=v||(vis=='3d'?'2d':'3d');try{localStorage.setItem('aj_vista',vis)}catch(e){}if(typeof sfx=='function')sfx('tick');cambio()}
window.AJX={opciones,pon,op:()=>({lv:OP.lv,tc:OP.tc,inc:0}),g,crudo,yo,miCol,colDe,miTurno,info,piezas,marks,tap,suelta,corona,reloj,mmss,nota,hud,salir,vista,es2d,son,nombre,pl,placa,esBot,
 sel:()=>sel,pend:()=>!!pend,promo:()=>promo,nopromo:()=>{promo=null;sel=-1;cambio()},pide:v=>{pide=v;cambio()},avisa:f=>{const o=avisa;avisa=()=>{o();f()}},limpia:()=>{sel=-1;pend=null;promo=null}};
})();
