// c_bg.js — BGX: lo común del Backgammon de la casa para el tablero 3D (c_bg3d.js, BG3) y el 2D (c_bg2d.js, BG2).
// - Qué se puede tocar (marks) y qué pasa al tocar un punto (tap): ficha y destino, o el destino directo si solo una ficha llega.
// - La jugada se ve al instante (pend: se aplica en local mientras el servidor contesta, ~300 ms después).
// - A qué lugar va cada una de las 15 fichas de cada color (slots): estable entre jugadas para que la que se mueve se anime sola.
// - La interfaz de la partida (hud: pastillas, Deshacer/Listo, final) y la vista 2D/3D (localStorage bg_vista).
// Puntos: 0..23 (p0 avanza hacia 0, p1 hacia 23), 25 = barra, -1 = fuera. Reglas en g_c4bg.js.
(function(){
const I=n=>window.UI?UI.ico(n):'',es=s=>typeof esc=='function'?esc(s):String(s);
let sel=null,vis='3d',pide=0,pend=null,errV='',errT=0,prev=null,asig=null,akey='',ab0=0;
try{vis=localStorage.getItem('bg_vista')||'3d'}catch(e){}
const J=()=>window.JG3&&JG3.J();
const crudo=()=>window.JG3?JG3.mine('bg'):null;
const yo=G=>{const j=J();return j&&G?G.p.indexOf(j.me):-1};
const miTurno=G=>!!G&&G.st=='play'&&G.turn==yo(G);
const listo=G=>!!G&&G.st=='play'&&G.tm&&G.tm.length>0&&(!G.left.length||!G.mv.length);
const nombre=k=>{const j=J(),p=j&&j.pl.find(p=>p.k===k);return p?p.n:'Alguien'};
const pl=k=>{const j=J();return j&&j.pl.find(p=>p.k===k)||null};
// casillas que le faltan a cada quien para sacar todo
const pip=(G,p)=>G.bar[p]*25+G.pts.reduce((t,v,i)=>t+(p?(v<0?-v*(24-i):0):(v>0?v*(i+1):0)),0);
// ---------- sonidos (madera): usan nz() de game.js ----------
function son(k){try{if(typeof mute!='undefined'&&mute||typeof nz!='function'||typeof sfx!='function')return;if(typeof AC=='undefined'||!AC)try{sfx('-')}catch(e){}
 if(k=='ficha'){nz(.03,2100,5,.9);nz(.05,800,3,.55,.012)}
 else if(k=='golpe'){nz(.05,520,2,1);nz(.04,1700,4,.8,.02);nz(.06,380,2,.7,.11)}
 else if(k=='dados'){for(let i=0;i<6;i++)nz(.022,2600+Math.random()*1800,6,.75,i*.07+Math.random()*.03);nz(.04,900,3,.6,.46)}
 else if(k=='fuera'){nz(.04,1500,4,.8);nz(.07,600,2,.6,.05)}
 else if(k=='elige')nz(.02,3000,7,.5)}catch(e){}}
// ---------- jugada en local mientras contesta el servidor ----------
function aplica(G,me,f,t){const s=me?-1:1;if(f==25)G.bar[me]--;else G.pts[f]-=s;let golpe=0;
 if(t==-1)G.off[me]++;else{if(G.pts[t]*s==-1){G.pts[t]=0;G.bar[1-me]++;golpe=1}G.pts[t]+=s}return golpe}
function paso(me,f,d){const st=f==25?(me?-1:24):f,t=st+(me?d:-d);return t<0||t>23?-1:t}
// el estado que se dibuja: el del servidor con la jugada pendiente encima
function g(){const G=crudo();if(!G||!pend)return G;
 if(G.id!==pend.id||G.rn!==pend.rn||G.tm.length!==pend.n||performance.now()-pend.t>3000){pend=null;return G}
 if(pend.G)return pend.G;const c=Object.assign({},G,{pts:G.pts.slice(),bar:G.bar.slice(),off:G.off.slice(),mv:[],mv2:[],left:G.left.slice()}),me=yo(G);
 let cur=pend.f;pend.ds.forEach(d=>{const t=paso(me,cur,d),k=c.left.indexOf(d);if(k>=0)c.left.splice(k,1);aplica(c,me,cur,pend.ts.length==1?pend.ts[0]:t);cur=t});
 return pend.G=c}
function envia(m,ds,ts){const G=crudo();if(!G)return;pend={id:G.id,rn:G.rn,n:G.tm.length,t:performance.now(),f:m.from,ds,ts};JG3.send('bg',Object.assign({id:G.id},m));cambio()}
let avisa=()=>{};const cambio=()=>{avisa();if(typeof render=='function')render()};
// ---------- qué se puede tocar ----------
function marks(G){const r={src:new Set(),sel:null,dst:new Map()};G=G||g();if(pend||!miTurno(G)||!G.mv.length||!G.left.length){return r}
 const me=yo(G);if(G.bar[me])sel=25;if(sel!=null&&!G.mv.some(m=>m[0]===sel))sel=null;
 G.mv.forEach(m=>r.src.add(m[0]));r.sel=sel;
 if(sel!=null){G.mv.filter(m=>m[0]===sel).forEach(m=>r.dst.set(m[2],1));(G.mv2||[]).filter(m=>m[0]===sel&&!r.dst.has(m[1])).forEach(m=>r.dst.set(m[1],2))}
 return r}
// toque en un punto p: elige ficha, mueve la elegida, o mueve directo si solo una ficha puede llegar a p
function tap(p){const G=g();if(pend||!miTurno(G)||!G.left.length)return 0;const me=yo(G);
 const ir=f=>{const m=G.mv.find(x=>x[0]===f&&x[2]===p);if(m){envia({op:'move',from:f,die:m[1]},[m[1]],[p]);return 1}
  const c=(G.mv2||[]).find(x=>x[0]===f&&x[1]===p);if(c){envia({op:'moves',from:f,dice:c[2]},c[2],[]);return 1}};
 if(G.bar[me])sel=25;
 if(sel!=null&&sel!==p&&ir(sel)){sel=null;return 1}
 if(G.mv.some(x=>x[0]===p)&&!G.bar[me]){sel=sel===p?null:p;son('elige');cambio();return 1}
 const fs=[...new Set([...G.mv.filter(x=>x[2]===p),...(G.mv2||[]).filter(x=>x[1]===p)].map(x=>x[0]))];
 if(fs.length==1&&ir(fs[0])){sel=null;return 1}
 const s0=sel;sel=G.bar[me]?25:null;if(s0!==sel)cambio();return 0}
// arrastrar: soltar la ficha de f en p (si no se puede, regresa)
function suelta(f,p){const G=g();if(pend||!miTurno(G))return 0;sel=f;return tap(p)}
// ---------- a dónde va cada ficha ----------
// slots(G)[p] = 15 lugares {w:'p'|'bar'|'off', i, k} (k = altura en la pila). Las que no cambiaron de lugar se quedan donde estaban.
const pos=(p,s)=>s.w=='p'?s.i:s.w=='bar'?(p?-1:24):(p?24.5:-1.5);
function slots(G){if(!G)return null;const key=G.id+'|'+G.pts.join()+'|'+G.bar+'|'+G.off;if(key===akey&&asig)return asig;const out=[[],[]];
 [0,1].forEach(p=>{const s=p?-1:1,tgt=[];for(let i=0;i<24;i++){const c=G.pts[i]*s;for(let k=0;k<c;k++)tgt.push({w:'p',i,k})}
  for(let k=0;k<G.bar[p];k++)tgt.push({w:'bar',i:25,k});for(let k=0;k<G.off[p];k++)tgt.push({w:'off',i:-1,k});
  const old=asig&&asig.id===G.id?asig[p]:null,res=Array(15).fill(null),libre=new Set(tgt.map((_,j)=>j)),nk=x=>x.w+x.i+'.'+x.k;
  if(old){const m=new Map();tgt.forEach((t,j)=>m.set(nk(t),j));old.forEach((o,c)=>{const j=o&&m.get(nk(o));if(j!=null&&libre.has(j)){res[c]=tgt[j];libre.delete(j)}})}
  const sueltas=res.map((r,c)=>r?-1:c).filter(c=>c>=0),pares=[];
  sueltas.forEach(c=>libre.forEach(j=>pares.push([Math.abs(pos(p,tgt[j])-(old&&old[c]?pos(p,old[c]):pos(p,tgt[j]))),c,j])));pares.sort((a,b)=>a[0]-b[0]);
  const usC=new Set(),usJ=new Set();pares.forEach(([_,c,j])=>{if(usC.has(c)||usJ.has(j))return;usC.add(c);usJ.add(j);res[c]=tgt[j];res[c].nuevo=!!old})
  out[p]=res});
 out.id=G.id;akey=key;return asig=out}
// ---------- dados: [{v,u}] 2 (o 4 si son dobles); u = ya usado ----------
function dados(G){if(!G||!G.dice||!G.dice[0])return [];const d=G.dice;if(d[0]==d[1]){const u=4-G.left.length;return [0,1,2,3].map(j=>({v:d[0],u:j<u}))}
 const L=G.left.slice();return d.map(v=>{const k=L.indexOf(v);if(k>=0){L.splice(k,1);return {v,u:0}}return {v,u:1}})}
// ---------- sonidos y avisos al cambiar el estado del servidor ----------
function nota(G){const p=prev;prev=G?{id:G.id,rn:G.rn,bar:G.bar.slice(),off:G.off.slice(),tm:G.tm?G.tm.length:0,st:G.st}:null;if(!G||!p||p.id!==G.id)return;
 if(G.rn!==p.rn)son('dados');
 if(G.bar[0]+G.bar[1]>p.bar[0]+p.bar[1])setTimeout(()=>son('golpe'),120);else if(G.off[0]+G.off[1]>p.off[0]+p.off[1])son('fuera');else if((G.tm||[]).length!==p.tm)son('ficha');
 if(G.st=='end'&&p.st=='play'&&typeof sfx=='function')sfx(G.w===yo(G)?'win':'tick');
 if(G.ab&&G.rn!==ab0){ab0=G.rn;errV='';}}
// ---------- interfaz ----------
// render() rehace el HTML: cada pieza animada guarda cuándo apareció y se pinta con animation-delay negativo
const T0={},edad=k=>{const n=performance.now();if(!T0[k])T0[k]=n;return n-T0[k]},dl=k=>`animation-delay:-${edad(k)|0}ms`;
const chip=k=>`<i class="bgx-ck ${k?'k1':'k0'}"></i>`;
function placa(G,k,on,yo_){const P=pl(G.p[k]),fuera=P&&P.aw;return `<span class="ui-pill bgx-pl${on?' on':''}${yo_?' yo':''}">${chip(k)}<b>${yo_?'Tú':es(nombre(G.p[k]))}</b>${fuera?'<small class="bgx-aw">fuera</small>':`<small title="Casillas que faltan">${pip(G,k)}</small>`}</span>`}
function hud(){const G=g();if(!G)return '';const mi=yo(G),op=1-mi,my=miTurno(G),a=o=>`JG3.a('bg','${o}')`,dos=(vis=='2d'||!!(window.BGL&&BGL.on()));let b='';
 const sc=G.sc||{},s0=sc[G.p[mi]]||0,s1=sc[G.p[op]]||0,P=pl(G.p[op]);
 if(G.st=='play'){if(my&&!pend&&!dos){if(G.tm.length)b+=`<button class="ui-btn sec" onclick="${a('undo')}">Deshacer</button>`;if(listo(G))b+=`<button class="ui-btn go bgx-ok" style="${dl('ok'+G.rn+'.'+G.tm.length)}" onclick="${a('ok')}">Listo</button>`}
  if(P&&P.aw==2)b+=`<button class="ui-btn sec" onclick="JG3.a('bg','claim')">Cobrar partida</button>`}
 else b=`<button class="ui-btn" onclick="JG3.a('bg','inv',${G.p[op]})">Revancha</button><button class="ui-btn sec" onclick="JGM.salir('bg')">Salir</button>`;
 const e=JG3.err();if(e&&e!==errV){errV=e;errT=performance.now()}
 let aviso='';if(G.st=='play'&&G.ab&&G.tm.length==0)aviso=(G.turn==mi?'Empiezas tú':'Empieza '+es(nombre(G.p[op])))+` · ${G.ab[mi]} contra ${G.ab[op]}`;
 else if(G.st=='play'&&my&&!G.mv.length&&!G.tm.length)aviso='Sin jugadas';
 const fin=G.st=='end'?`<div class="ui ui-card bgx-fin${G.w===mi?' gana':''}" style="${dl('fin'+G.id)}"><b>${G.w===mi?'Ganaste':'Ganó '+es(nombre(G.p[op]))}</b><small>${G.why=='rindió'?(G.w===mi?'Se rindió':'Te rendiste'):G.why=='se fue'?'Se fue de la mesa':G.x==3?'Backgammon · 3 puntos':G.x==2?'Gammon · 2 puntos':'1 punto'}</small>${s0+s1?`<span class="bgx-mar">${s0} – ${s1}</span>`:''}</div>`:'';
 const preg=pide?`<div class="ui-scrim ligero" onclick="BGX.pide(0)"></div><div class="ui ui-card bgx-preg"><b>¿Te levantas?</b><small>Cuenta como rendirte</small><div class="bj-bb"><button class="ui-btn" onclick="BGX.pide(0);JGM.salir('bg',1)">Rendirme</button><button class="ui-btn sec" onclick="BGX.pide(0)">Seguir</button></div></div>`:'';
 const ya=document.querySelector('.bgx-top')?' ya':'',yb=document.querySelector('.bgx-bar')?' ya':'';const top=dos?'':`<div class="ui bj-top jgm-top bgx-top${ya}">${placa(G,mi,G.st=='play'&&G.turn==mi,1)}${placa(G,op,G.st=='play'&&G.turn==op,0)}${s0+s1&&G.st=='play'?`<span class="ui-pill bgx-sc">${s0} – ${s1}</span>`:''}</div>`;
 return `${top}<div class="ui bgx-der">${window.BGL&&BGL.on()?'':UI.dim(!dos,'BGX.vista()')}<button class="ui-rb" onclick="BGX.salir()" title="Levantarse" aria-label="Levantarse">${I('salir')}</button></div>
  ${aviso?`<div class="ui ui-pill bgx-aviso" style="${dl(aviso+G.rn)}">${aviso}</div>`:''}
  ${e?GHUD.toast(es(e),performance.now()-errT,1):''}${fin}${preg}
  ${!b?'':`<div class="ui bj-bar jgm-bar bgx-bar${yb}" role="group" aria-label="Jugadas"><div class="bj-bb">${b}</div></div>`}`}
// botones de la jugada (los usa también el 2D, sobre su tablero)
function botones(){const G=g();if(!G||G.st!='play'||!miTurno(G)||pend)return '';const a=o=>`JG3.a('bg','${o}')`;
 return (G.tm.length?`<button class="ui-btn sec" onclick="${a('undo')}">Deshacer</button>`:'')+(listo(G)?`<button class="ui-btn go bgx-ok" style="${dl('ok'+G.rn+'.'+G.tm.length)}" onclick="${a('ok')}">Listo</button>`:'')}
function salir(){const G=g();if(G&&G.st=='play'){pide=1;cambio();return}JGM.salir('bg',1)}
function vista(v){vis=v||(vis=='3d'?'2d':'3d');try{localStorage.setItem('bg_vista',vis)}catch(e){}if(typeof sfx=='function')sfx('tick');cambio()}
window.BGX={g,crudo,yo,miTurno,listo,pip,marks,tap,suelta,slots,dados,nota,hud,botones,salir,vista,son,nombre,pl,
 es2d:()=>vis=='2d'||!!(window.BGL&&BGL.on()),sel:()=>sel,pend:()=>!!pend,pide:v=>{pide=v;cambio()},avisa:f=>{const o=avisa;avisa=()=>{o();f()}},limpia:()=>{sel=null;pend=null}};
})();
