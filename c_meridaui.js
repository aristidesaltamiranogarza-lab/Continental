// Mérida en Venta: interfaz del juego (igual en 2D y 3D). Barra de jugadores arriba; acciones y pestañas abajo (a la derecha en compu);
// título de propiedad al tocar una casilla, cartas que se voltean, dinero que flota, "¡Te toca!" y temas del tablero (Menta y Oscuro).
// Envuelve GM.merida.body/after; NO cambia reglas ni servidor. El tablero lo dibuja c_merida3d.js (M3) o c_merida2d.js (M2):
// aquí se elige cuál se ve y cuánto espacio le deja la interfaz (ins). Ambos tienen: ok, show, layout, theme, follow, sync, cam, look.
(function(){
if(typeof GM==='undefined'||!GM.merida||!window.MR){console.warn('Mérida UI: falta c_merida.js');return}
const D=MR.D,B=MR.B,GR=MR.GR,$m=MR.$m,pc=MR.pc,tk=MR.tk,origBody=GM.merida.body,origAfter=GM.merida.after;
const lsg=(k,d)=>{try{const x=localStorage.getItem(k);return x==null?d:x}catch(e){return d}},lss=(k,x)=>{try{localStorage.setItem(k,x)}catch(e){}};
let theme=lsg('mr_theme','menta')=='oscuro'?'oscuro':'menta',mode=lsg('merida_3d','1')==='0'?'2d':'3d',follow=lsg('mr_follow','1')!=='0',topv=false;
let tab=null,menu=false,sel=-1,prev=null,keep={},on=false,ok=true,msgSeen='',msgT=0,hintT=0,TR={to:-1,ap:[],bp:[],ac:0,bc:0,aj:0,bj:0},ins={t:0,r:0,b:0,l:0},bMax=0;
// ícono de casilla: la misma imagen del tablero; el trazo solo si no hay imagen
const icon=s=>{const a=MIC.art(s);return a?`<img class="mu-art" alt="" src="${a}">`:MIC.s(s)};
// panel a la derecha en compu y en celular acostado; abajo en celular parado
const land=()=>innerWidth>innerHeight,wide=()=>innerWidth>=900&&innerHeight>=520||land()&&innerWidth>=600;
const active=()=>!!S&&!!V&&V.game==='merida'&&!!V.G&&(V.G.phase==='play'||V.G.phase==='orden'||V.G.phase==='final');
const me=()=>V.me,nm=k=>k>=0&&V.G.players[k]?esc(V.G.players[k].name):'el banco',alive=G=>G.players.map((_,k)=>k).filter(k=>!G.bk[k]);
const col=i=>B[i].t=='p'?D.gcol[B[i].g]:'#9aa59f',full=(g,o)=>GR[g].every(j=>V.G.own[j]===o);
const lum=h=>{const n=parseInt(h.slice(1),16);return ((n>>16&255)*299+(n>>8&255)*587+(n&255)*114)/1000},onCol=h=>lum(h)>165?'#18201b':'#fff';
const tok=(k,c='')=>{const r=window.MPT?MPT.img(k):{c:'',u:''};return `<span class="mu-tok ${c}${r.c?' pt':''}" style="--pc:${pc(k)}"${r.c?` data-c="${r.c}" data-k="${k}"`:''}>${r.u?`<img src="${r.u}" alt="">`:tk(k)}</span>`};
if(!document.getElementById('mufont')){const l=document.createElement('link');l.id='mufont';l.rel='stylesheet';l.href='https://fonts.googleapis.com/css2?family=Archivo:wght@500;600;700;800;900&display=swap';document.head.appendChild(l)}
// ---- íconos (trazos simples que toman el color del botón) y dados ----
const ic=d=>`<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const SV={menu:ic('<path d="M4 7h16M4 12h16M4 17h16"/>'),x:ic('<path d="M6 6l12 12M18 6 6 18"/>'),
 home:ic('<circle cx="12" cy="12" r="7"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/>'),
 top:ic('<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M4 9h16M9 4v16"/>'),rot:ic('<path d="M20 12a8 8 0 1 1-2.5-5.8"/><path d="M20 3v5h-5"/>'),
 follow:ic('<circle cx="12" cy="12" r="6"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/><path d="M12 9l2.6 4.6H9.4z" fill="currentColor"/>'),
 zi:ic('<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 21 21M10.5 7.5v6M7.5 10.5h6"/>'),zo:ic('<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 21 21M7.5 10.5h6"/>'),
 pl:ic('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.8 3.4-5.5 6.5-5.5s5.7 1.7 6.5 5.5"/><circle cx="17" cy="9" r="2.6"/><path d="M17 14c2.4 0 4 1.4 4.6 4.5"/>'),
 house:ic('<path d="M3 11 12 4l9 7"/><path d="M5.5 9.5V20h13V9.5"/><path d="M10 20v-5h4v5"/>'),deal:ic('<path d="M4 8h14l-3.5-3.5M20 16H6l3.5 3.5"/>'),
 log:ic('<path d="M6 3.5h12v17H6z"/><path d="M9 8h6M9 12h6M9 16h4"/>')};
const PIPS={1:[[12,12]],2:[[7,7],[17,17]],3:[[6.5,6.5],[12,12],[17.5,17.5]],4:[[7,7],[17,7],[7,17],[17,17]],5:[[6.5,6.5],[17.5,6.5],[12,12],[6.5,17.5],[17.5,17.5]],6:[[7,6],[17,6],[7,12],[17,12],[7,18],[17,18]]};
const die=n=>`<svg class="mu-die" viewBox="0 0 24 24" aria-label="${n}"><rect x="1.2" y="1.2" width="21.6" height="21.6" rx="5"/>${(PIPS[n]||[]).map(([x,y])=>`<circle cx="${x}" cy="${y}" r="2.3"${n==1?' class="r"':''}/>`).join('')}</svg>`;
const dice=()=>{const G=V.G;return G.dice[0]?`<div class="mu-dice" title="Sacó ${G.dice[0]+G.dice[1]}">${die(G.dice[0])}${G.dice[1]?die(G.dice[1]):''}${window.MREG?MREG.d3(G,die):''}</div>`:''};
// rutas con franja negra y servicios con franja verde menta, como una escritura más; abajo su imagen
const MGC={r:'#18201b',u:'#a9cfb4'};
const mini=i=>{const s=B[i],gc=s.t=='p'?D.gcol[s.g]:MGC[s.t];return `<span class="mu-mini${gc?'':' ic'}${MGC[s.t]?' bi':''}" style="--gc:${gc||'transparent'}">${s.t=='p'?'':icon(s)}</span>`};
const chipSq=q=>`<button class="mu-chip" style="--gc:${col(q)}" onclick="MRU.sel(${q})"><i></i>${esc(B[q].n)}${V.G.hs[q]?' '+MIC.h('rancho'):''}</button>`;
// ---- qué puedo hacer ----
const canAct=()=>{const G=V.G,m=me();if(m<0||G.bk[m]||G.auc||G.phase!='play')return false;return G.debts.length?G.debts[0].k===m:G.turn===m};
function buildable(i){const G=V.G,m=me(),s=B[i];if(window.MREG&&MREG.hac(G,i,m))return true;if(s.t!='p'||G.own[i]!==m||G.hs[i]>=5)return false;const g=GR[s.g];
 if(!full(s.g,m)||g.some(j=>G.mg[j]))return false;if(G.o.even&&G.hs[i]>Math.min(...g.map(j=>G.hs[j])))return false;return G.cash[m]>=D.hc[s.g]}
// juntar dinero (vender casas, hipotecar): en tu turno, si debes, o mientras sigues en una subasta
const canRaise=()=>{const G=V.G,m=me();if(canAct())return true;return m>=0&&!G.bk[m]&&G.phase=='play'&&!G.debts.length&&!!G.auc&&G.auc.in.includes(m)};
const canBuild=()=>canAct()&&V.G.own.some((o,i)=>o===me()&&buildable(i));
if(window.MTRA)MTRA.init({get G(){return V.G},get TR(){return TR},me,B,D,GR,$m,pc,tk,tok,nm,esc,MIC,render:()=>render()});
if(window.MCAR)MCAR.init({get G(){return V.G},get TR(){return TR},me,B,D,GR,$m,pc,tk,tok,nm,esc,buildable,canAct,icon,onCol,MIC});
if(window.MENF)MENF.init({get G(){return V.G},me,B,D,GR,$m,esc,pc,onCol,MIC,buildable,canAct,full,is3d:()=>stageName()=='3d',stage:()=>stage()});
// ---- barra de arriba: jugadores (data-seat: ahí llegan los tomates) y menú ----
// sin conexión: persona (no bot) que no está consultando al servidor; a los 35 s el bot juega por ella (solo tira, paga y termina)
let plRef=null,plT=0;const offK=k=>{const p=(V.players||[])[k];if(V.players!==plRef){plRef=V.players;plT=Date.now()}return !!p&&!p.bot&&!p.out&&p.cx===0};
const botEn=k=>{const p=(V.players||[])[k]||{};return plT+Math.max(0,35-(p.ag||0))*1000};
const cdT=(t,n)=>{const s=Math.ceil((t-Date.now())/1000);return s>0?'El bot juega por '+n+' en '+s+' s':'Juega el bot por '+n};
// reloj de la partida con tiempo (G.tLeft llega del servidor; se cuenta desde que llegó, sin depender del reloj del celular)
let gRef=null,gT=0;const finT=()=>{if(V.G!==gRef){gRef=V.G;gT=Date.now()}return gT+(V.G.tLeft||0)};
const clkT=t=>{const s=Math.max(0,Math.ceil((t-Date.now())/1000));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
setInterval(()=>{document.querySelectorAll('.mu-clk').forEach(e=>{const t=clkT(+e.dataset.t);if(e.lastChild.textContent!==t)e.lastChild.textContent=t;e.classList.toggle('poco',+e.dataset.t-Date.now()<300000)})},1000);
setInterval(()=>{document.querySelectorAll('.mu-cd').forEach(e=>{const t=cdT(+e.dataset.t,e.dataset.n);if(e.textContent!==t)e.textContent=t})},1000);
function topBar(){const G=V.G,m=me();
 return `<div class="mu-top"><div class="mu-tr1"><div class="mu-pls" id="mupls">${G.players.map((p,k)=>{const t=k===G.turn&&G.phase=='play';
  return `<button class="mu-pl${t?' on':''}${k===m?' me':''}${G.bk[k]?' x':''}${offK(k)?' off':''}" data-seat="${k}" style="--pc:${pc(k)}" onclick="MRU.look(${k})" aria-label="${esc(p.name)}: ${G.bk[k]?'quebró':$m(G.cash[k])}">
   ${tok(k)}<span class="mu-pi"><span class="n">${esc(p.name)}${G.jail[k]?' '+MIC.h('carcel'):''}</span><b>${G.bk[k]?'Quebró':$m(G.cash[k])}</b></span>${k===m?'<em>TÚ</em>':''}</button>`}).join('')}</div>
  ${G.tLeft&&G.phase=='play'?`<span class="mu-clk" data-t="${finT()}" title="Tiempo que queda">${SV.reloj||''}<b>${clkT(finT())}</b></span>`:''}</div>${camBar()}</div>`}
function camBar(){const m3=stageName()=='3d',b=(c,t,h,o)=>`<button class="mu-cb${o?' on':''}" onclick="${c}" title="${t}" aria-label="${t}">${h}</button>`;
 return `<div class="mu-cam"><button class="mu-cb mu-ib" onclick="MRU.menu(1)" aria-label="Opciones" title="Opciones">${SV.menu}</button><span class="mu-sp"></span>${b('MRU.mode()','Cambiar a vista '+(m3?'2D':'3D'),`<b>${m3?'2D':'3D'}</b>`)}${b("MRU.cam('home')",'Recentrar',SV.home)}`+
  (m3?b("MRU.cam('top')",'Vista desde arriba',SV.top,topv)+b('MRU.follow()','Seguir la ficha que se mueve',SV.follow,follow)+b("MRU.cam('rr')",'Girar',SV.rot)
   :b("MRU.cam('rr')",'Girar',SV.rot)+b('MRU.follow()','Seguir la ficha que se mueve',SV.follow,follow))+'</div>'}
// ---- tarjeta de acciones (siempre a la vista) ----
let dG=null;// estado de prueba (menú de animaciones)
function dock(){const G=dG||V.G,m=me(),T=G.trade;
 if(G.phase=='final')return `<div class="mu-dk hi mu-fin"><div class="mu-row"><span class="mu-big">${MIC.h('trofeo')}</span><div class="mu-f1"><b class="mu-h">${(window.MREG&&MREG.fin(G,nm))||(G.win>=0?nm(G.win)+' gana':'Se acabó')}</b><div class="mu-s">${G.tf?(G.win===m?'¡Tuviste la mayor fortuna!':'Tuvo la mayor fortuna al acabarse el tiempo.'):G.win===m?'¡Eres el último en pie!':'Fue el último que no quebró.'}</div></div></div>${window.MFIN?MFIN.html(G,{nm,tok,$m,B,D}):''}${V.host?`<button class="mu-b pri big" onclick="send({t:'reset'})">Otra partida</button>`:''}</div>`;
 if(G.phase=='orden')return ordDock();if(G.auc)return aucDock();if(G.debts.length)return debtDock();if(T&&T.b===m)return tradeCard(1);
 if(G.turn!==m||m<0||G.bk[m])return waitDock();return myDock()}
// orden de salida: cada quien tira un dado; se ve lo que sacó cada jugador
function ordDock(){const G=V.G,O=G.ord,m=me(),k=G.turn,mine=k===m&&m>=0&&!G.bk[m];
 return `<div class="mu-dk${mine?' hi':''}"><div class="mu-row">${tok(k,'lg')}<div class="mu-f1"><div class="mu-s">Quién empieza</div><b class="mu-h">${mine?'Tira tu dado':nm(k)}</b><div class="mu-s">${G.players.some((_,j)=>O.w[j]&&O.r[j])?'Desempate':mine?'El más alto empieza':'va a tirar'}</div></div>${dice()}</div>
  <div class="mu-acts">${G.players.map((p,j)=>G.bk[j]?'':`<span class="mu-chip">${tok(j)} ${O.r[j]&&!O.w[j]?die(O.r[j]):O.w[j]&&O.r[j]?'<s>'+O.r[j]+'</s>':'–'}</span>`).join('')}</div>
  ${mine?`<button class="mu-b pri big go" onclick="MRU.a('roll')">${window.UI&&UI.ico?UI.ico('dado'):''} Tirar</button>`:''}</div>`}
function waitDock(){const G=V.G,k=G.turn,s=B[G.pos[k]],T=G.trade,m=me();
 const st=G.jail[k]&&G.st=='roll'?'está en la cárcel':G.st=='roll'?(G.again?'sacó dobles: tira otra vez':'va a tirar los dados'):G.st=='buy'?`decide si compra <b>${esc(s.n)}</b> (${$m(s.p)})`:'está terminando su turno';
 const of=offK(k),cd=of?`<div class="mu-s mu-cd" data-t="${botEn(k)}" data-n="${esc(nm(k))}">${esc(cdT(botEn(k),nm(k)))}</div>`:'';
 return `<div class="mu-dk"><div class="mu-row">${tok(k,'lg')}<div class="mu-f1"><div class="mu-s">Turno de</div><b class="mu-h">${nm(k)}${of?' <em class="mu-off1">sin conexión</em>':''}</b>${cd||`<div class="mu-s">${st}</div>`}</div>${dice()}</div>
  ${T&&T.a===m?`<div class="mu-note">${MIC.h('trato')} Le ofreciste un trato a ${nm(T.b)}. <button class="mu-lk" onclick="MRU.tab('trato')">Ver</button></div>`:''}${rx(G,m,0)}</div>`}
// botón Construir que brilla con calma cuando ya puedes construir: abre el modo enfoque en la colonia más barata donde se puede
function bldBtn(){const i=canBuild()?B.map((_,j)=>j).filter(buildable).sort((x,y)=>D.hc[B[x].g]-D.hc[B[y].g]||V.G.hs[x]-V.G.hs[y])[0]:null;return i==null?`<button class="mu-b mu-bld" disabled>${MIC.h('rancho')}<small>Construir</small></button>`:`<button class="mu-b ok mu-bld mu-glow" onclick="MRU.foc(${i})">${MIC.h('rancho')}<small>Construir</small></button>`}
function myDock(){const G=V.G,m=me(),q=G.pos[m],s=B[q],where=`<div class="mu-s">Estás en <b>${esc(s.n)}</b></div>`;let h;
 if(G.st=='roll'&&G.jail[m])h=`<div class="mu-row"><span class="mu-big">${MIC.h('carcel')}</span><div class="mu-f1"><b class="mu-h">Estás en la cárcel</b><div class="mu-s">Intento ${G.jail[m]} de 3: saca dobles para salir</div></div>${dice()}</div>
  <button class="mu-b pri big go" onclick="MRU.a('roll')">${MIC.h('dado')} Tirar por dobles</button><div class="mu-acts"><button class="mu-b" onclick="MRU.a('bail')"${G.cash[m]<D.bail?' disabled':''}>Pagar fianza ${$m(D.bail)}</button>${G.jf[m]?`<button class="mu-b" onclick="MRU.a('jcard')">${MIC.h('llave')} Usar tarjeta</button>`:''}</div>`;
 else if(G.st=='roll')h=`<div class="mu-row"><div class="mu-f1"><b class="mu-h">¡Tu turno!</b>${G.again?'<div class="mu-s">Sacaste dobles: tira otra vez</div>':where}</div>${dice()}</div><div class="mu-acts mu-main"><button class="mu-b pri big go" onclick="MRU.a('roll')">${MIC.h('dado')} ${G.again?'Tirar otra vez':'Tirar dados'}</button>${bldBtn()}</div>`;
 else if(G.st=='via'&&window.MREG)h=MREG.via(G,m,{dice,esc,nm,pc});
 else if(G.st=='buy')h=`<div class="mu-row mu-tap" onclick="MRU.sel(${q})">${mini(q)}<div class="mu-f1"><div class="mu-s">Caíste en</div><b class="mu-h">${esc(s.n)}</b><div class="mu-s">Tienes ${$m(G.cash[m])} · <u>ver rentas</u></div></div>${dice()}</div>
  <div class="mu-acts"><button class="mu-b ok big" onclick="MRU.a('buy')"${G.cash[m]<s.p?' disabled':''}>Comprar ${$m(s.p)}</button><button class="mu-b big2" onclick="MRU.a('nobuy')">${G.o.auc?'Subastar':'No comprar'}</button></div>${G.cash[m]<s.p?`<div class="mu-acts"><button class="mu-b" onclick="MRU.tab('mias')">Te faltan ${$m(s.p-G.cash[m])}: vende casas${G.o.mort?' o hipoteca':''}</button></div>`:''}`;
 else h=`<div class="mu-row"><div class="mu-f1"><b class="mu-h">Tu turno</b>${where}</div>${dice()}</div><div class="mu-acts mu-main"><button class="mu-b pri big go" onclick="MRU.a('end')">Terminar turno</button>${bldBtn()}</div>`;
 return `<div class="mu-dk hi">${h}${rx(G,m,1)}</div>`}
const rx=(G,m,mio)=>window.MREG?MREG.extra(G,m,{nm},mio):'';
function aucDock(){const G=V.G,a=G.auc,m=me(),s=B[a.sq],inn=a.in.includes(m),cash=G.cash[m]||0;
 const bt=d=>{const v=a.bid+d;return `<button class="mu-b${d==10?' pri':''}" onclick="MR.bid(${v})"${v>cash?' disabled':''}>+${d}<small>${$m(v)}</small></button>`};
 return `<div class="mu-dk hi"><div class="mu-row mu-tap" onclick="MRU.sel(${a.sq})">${mini(a.sq)}<div class="mu-f1"><div class="mu-s">${MIC.h('martillo')} Subasta · vale ${$m(s.p)}</div><b class="mu-h">${esc(s.n)}</b>
  <div class="mu-s">${a.hi>=0?`Va ganando ${nm(a.hi)} con <b>${$m(a.bid)}</b>`:'Nadie ha ofrecido'}</div></div><div class="mu-clock"><b id="mraT">${Math.ceil(a.left/1000)}</b><small>seg</small></div></div>
  ${inn?`<div class="mu-acts four">${[1,10,50,100].map(bt).join('')}</div><div class="mu-acts"><input id="mubv" class="mu-in" type="number" inputmode="numeric" min="${a.bid+1}" max="${cash}" placeholder="Otra cantidad"><button class="mu-b" onclick="MR.bid(+document.getElementById('mubv').value)">Ofrecer</button><button class="mu-b" onclick="MRU.a('apass')">Me retiro</button></div><div class="mu-acts"><button class="mu-b" onclick="MRU.tab('mias')">Tienes ${$m(cash)} · conseguir más</button></div>`
   :`<div class="mu-s">${m>=0?'Ya te retiraste.':'Estás mirando.'} Siguen: ${a.in.map(nm).join(', ')||'nadie'}</div>`}</div>`}
function debtDock(){const G=V.G,d=G.debts[0],m=me();
 if(d.k!==m)return `<div class="mu-dk"><div class="mu-row"><span class="mu-big">${MIC.h('billete')}</span><div class="mu-f1"><b class="mu-h">${nm(d.k)} debe ${$m(d.amt)}</b><div class="mu-s">a ${nm(d.to)} · está juntando el dinero…</div></div></div></div>`;
 const f=G.cash[m]<d.amt;
 return `<div class="mu-dk hi bad"><div class="mu-row"><span class="mu-big">${MIC.h('billete')}</span><div class="mu-f1"><b class="mu-h">Debes ${$m(d.amt)} a ${nm(d.to)}</b><div class="mu-s">Tienes ${$m(G.cash[m])}${f?` · te faltan <b>${$m(d.amt-G.cash[m])}</b>. Vende casas${G.o.mort?', hipoteca':''} o haz un trato.`:''}</div></div></div>
  <div class="mu-acts"><button class="mu-b ok" onclick="MRU.a('paydebt')"${f?' disabled':''}>Pagar</button><button class="mu-b" onclick="MRU.tab('mias')">Mías</button><button class="mu-b" onclick="if(confirm('¿Declararte en quiebra? Pierdes la partida.'))MRU.a('broke')">Quiebra</button></div>${rx(G,m,1)}</div>`}
function tradeSide(c,L,j){return [c?`<span class="mu-chip money">${$m(c)}</span>`:'',...L.map(i=>window.MCAR?MCAR.card(i,'in'):chipSq(i)),j?`<span class="mu-chip">${MIC.h('llave')} ×${j}</span>`:''].filter(Boolean).join('')||'<span class="mu-s">nada</span>'}
function tradeCard(dk){const G=V.G,T=G.trade,m=me();if(!T)return '';const mine=T.a===m,forMe=T.b===m;
 if(!mine&&!forMe)return `<div class="mu-card"><div class="mu-s">${MIC.h('trato')} ${nm(T.a)} le ofreció un trato a ${nm(T.b)}.</div></div>`;
 return `<div class="${dk?'mu-dk':'mu-card'} hi"><b class="mu-h">${MIC.h('trato')} ${mine?'Tu oferta a '+nm(T.b):nm(T.a)+' te ofrece un trato'}</b>
  <div class="mu-trd"><div><div class="mu-s">${mine?'Das':nm(T.a)+' da'}</div>${tradeSide(T.ac,T.ap,T.aj)}</div><div><div class="mu-s">${mine?'Pides':'Te pide'}</div>${tradeSide(T.bc,T.bp,T.bj)}</div></div>
  <div class="mu-acts">${forMe?`<button class="mu-b ok" onclick="MRU.a('tyes')">Aceptar</button><button class="mu-b" onclick="MRU.a('tno')">Rechazar</button>`:`<button class="mu-b" onclick="MRU.a('tno')">Retirar oferta</button>`}</div></div>`}
// ---- pestañas: jugadores, mis propiedades, tratos, historial ----
const TABS=[['jug','Jugadores','pl'],['mias','Mías','house'],['trato','Tratos','deal'],['hist','Historial','log']];
const curTab=()=>wide()?tab||'jug':tab,playing=()=>me()>=0&&!V.G.bk[me()];
function tabs(){const G=V.G,t=curTab(),bd={mias:canBuild()?MIC.h('rancho'):'',trato:G.trade&&G.trade.b===me()?'1':''};
 return `<nav class="mu-tabs">${TABS.filter(x=>playing()||x[0]=='jug'||x[0]=='hist').map(([k,n,i])=>`<button class="${t===k?'on':''}" onclick="MRU.tab('${k}')">${SV[i]}<span>${n}</span>${bd[k]?`<i>${bd[k]}</i>`:''}</button>`).join('')}</nav>`}
function sheet(){const t=curTab(),T={jug:['Jugadores',pJug],mias:['Mis propiedades',pMias],trato:['Tratos',pTrato],hist:['Historial',pHist]}[t];if(!T)return '';
 return `<section class="mu-sheet">${wide()?'':'<div class="mu-grab" role="button" aria-label="Desliza hacia abajo para cerrar"><i></i></div>'}<header><b>${T[0]}</b></header><div class="mu-sc ui-desl" id="musc">${T[1]()}</div></section>`}
function pJug(){const G=V.G;return G.players.map((p,k)=>{const L=G.own.map((o,i)=>o===k?i:-1).filter(i=>i>=0),t=k===G.turn&&G.phase=='play';
 return `<div class="mu-prow${t?' on':''}${G.bk[k]?' x':''}${offK(k)?' off':''}" style="--pc:${pc(k)}">${tok(k,'lg')}<div class="mu-f1"><b>${esc(p.name)}${k===me()?' <em class="mu-tu">TÚ</em>':''}</b>
  <div class="mu-s">${G.bk[k]?'Quebró':offK(k)?'Sin conexión':esc(D.tok[MR.ti(k)][0])+' · en '+esc(B[G.pos[k]].n)}${G.jail[k]?' · en la cárcel':''}${G.jf[k]?' · '+MIC.h('llave')+'×'+G.jf[k]:''}</div>
  ${L.length?(window.MCAR?MCAR.jug(k):`<div class="mu-own">${L.map(i=>`<i style="--gc:${col(i)}" title="${esc(B[i].n)}" onclick="MRU.sel(${i})">${G.hs[i]?(G.hs[i]==5?'H':G.hs[i]):''}</i>`).join('')}</div>`):''}</div><b class="mu-cash">${G.bk[k]?'—':$m(G.cash[k])}</b></div>`}).join('')
 +(typeof plist=='function'?`<details class="mu-det"><summary>Sala y espectadores</summary>${plist()}</details>`:'')}
function pMias(){if(window.MCAR)return MCAR.mias();const G=V.G,m=me(),L=G.own.map((o,i)=>o===m?i:-1).filter(i=>i>=0);
 if(!L.length)return `<div class="mu-empty"><span>${MIC.h('rancho')}</span><b>Aún no tienes propiedades</b>Cuando caigas en una casilla sin dueño, la puedes comprar.</div>`;
 const grp={};L.forEach(i=>{const s=B[i],key=s.t=='p'?'g'+s.g:s.t;(grp[key]=grp[key]||[]).push(i)});
 return Object.keys(grp).map(key=>{const L2=grp[key],s0=B[L2[0]];let hd;
  if(s0.t=='p'){const g=GR[s0.g],n=g.filter(j=>G.own[j]===m).length;hd=`<header style="--gc:${D.gcol[s0.g]}"><i></i><b>${n} de ${g.length}</b><span>${n==g.length?'¡Grupo completo! Puedes construir':'Te '+(g.length-n>1?'faltan '+(g.length-n):'falta 1')+' para construir'}</span><small>Casa ${$m(D.hc[s0.g])}</small></header>`}
  else hd=`<header><b>${icon(s0)} ${s0.t=='r'?MIC.rr().n:'Servicios'}</b><span>${L2.length} de ${s0.t=='r'?4:2}</span></header>`;
  return `<div class="mu-grp">${hd}${L2.map(i=>{const s=B[i],h=G.hs[i];return `<div class="mu-prop" onclick="MRU.sel(${i})"><b>${esc(s.n)}</b><span>${h==5?MIC.h('hotel')+' Hotel':h?MIC.h('rancho').repeat(h):''}${G.mg[i]?' <em>hipotecada</em>':''}</span>${buildable(i)&&canAct()?`<button class="mu-b sm ok" onclick="event.stopPropagation();MRU.foc(${i})">＋${MIC.h('rancho')} ${$m(D.hc[s.g])}</button>`:''}</div>`}).join('')}</div>`}).join('')}
function pTrato(){const G=V.G,m=me(),h=G.trade?tradeCard(0):'';
 if(!playing()||G.phase!='play')return h||'<div class="mu-empty">Sin tratos.</div>';
 if(G.trade)return h+'<div class="mu-s mu-pad">Cuando se resuelva este trato podrás proponer otro.</div>';
 const ot=alive(G).filter(k=>k!==m);if(!ot.length)return '';if(!ot.includes(TR.to))TR.to=ot[0];
 if(window.MTRA)return MTRA.ui(ot);if(window.MCAR)return MCAR.trato(ot);const props=k=>G.own.map((o,i)=>o===k?i:-1).filter(i=>i>=0);
 const chips=(k,key)=>props(k).map(i=>`<button class="mu-chip${TR[key].includes(i)?' on':''}" style="--gc:${col(i)}" onclick="MRU.tg('${key}',${i})"><i></i>${esc(B[i].n)}${G.hs[i]?' '+MIC.h('rancho'):''}</button>`).join('')||'<span class="mu-s">Sin propiedades</span>';
 const num=(key,max,lb)=>`<label class="mu-num">${lb}<input id="mut_${key}" class="mu-in" type="number" inputmode="numeric" min="0" max="${max}" value="${TR[key]||''}" placeholder="0" oninput="MRU.n('${key}',this.value)"></label>`;
 return `<div class="mu-card"><div class="mu-s">Con quién:</div><div class="mu-who">${ot.map(k=>`<button class="mu-chip pl${k===TR.to?' on':''}" style="--pc:${pc(k)}" onclick="MRU.to(${k})">${tk(k)} ${nm(k)}</button>`).join('')}</div>
  <div class="mu-tside"><b>Tú das</b><div>${chips(m,'ap')}</div><div class="mu-row">${num('ac',G.cash[m],'$')}${G.jf[m]?num('aj',G.jf[m],MIC.h('llave')):''}</div></div>
  <div class="mu-tside"><b>Tú pides</b><div>${chips(TR.to,'bp')}</div><div class="mu-row">${num('bc',G.cash[TR.to],'$')}${G.jf[TR.to]?num('bj',G.jf[TR.to],MIC.h('llave')):''}</div></div>
  <button class="mu-b pri big" onclick="MRU.offer()">Ofrecer trato</button></div>`}
function pHist(){const G=V.G;
 return `<div class="mu-log">${(G.log||[]).slice().reverse().map(e=>`<div>${e.k>=0?tok(e.k,'xs'):'<span class="mu-tok xs bank">'+MIC.h('banco')+'</span>'}<span>${e.k>=0?`<b>${nm(e.k)}</b> `:''}${esc(e.t)}</span></div>`).join('')}</div>
  <details class="mu-det"><summary>Reglas</summary>${String(GM.merida.rules||'').replace(/<\/?details>|<summary>[^<]*<\/summary>/g,'')}</details>`}
// ---- título de propiedad (tocar una casilla) ----
const ih=s=>{const src=MIC.art(s);return src?`<img alt="" src="${src}">`:`<span>${icon(s)}</span>`};
function deed(i){const G=V.G,s=B[i],o=G.own[i],h=G.hs[i],m=me();let head,body='',foot='';
 if(s.t=='p'){const c=D.gcol[s.g];head=`<div class="mu-dh" style="background:${c};color:${onCol(c)}"><small>Título de propiedad</small><b>${esc(s.n)}</b></div>`;
  const rows=[['Renta',s.r[0]]];if(G.o.dbl)rows.push(['Con todo el grupo',s.r[0]*2]);[1,2,3,4].forEach(n=>rows.push(['Con '+n+' casa'+(n>1?'s':''),s.r[n]]));rows.push(['Con HOTEL',s.r[5]]);
  const cur=o<0?-1:h?(G.o.dbl?h+1:h):(G.o.dbl&&full(s.g,o)?1:0);
  foot=`<div class="mu-df">Cada casa cuesta <b>${$m(D.hc[s.g])}</b><br>Hotel: <b>${$m(D.hc[s.g])}</b> más 4 casas${G.o.mort?`<br>Hipoteca <b>${$m(s.p/2)}</b>`:''}</div>`;body=`<table>${rows.map((r,j)=>`<tr${j===cur?' class="cur"':''}><td>${r[0]}</td><td>${$m(r[1])}</td></tr>`).join('')}</table>`;
}
 else if(s.t=='r'){const n=o>=0?B.reduce((a,x,j)=>a+(x.t=='r'&&G.own[j]===o?1:0),0):0;const R=MIC.rr();head=`<div class="mu-dh ic">${ih(s)}<b>${esc(s.n)}</b><small>${R.n}</small></div>`;
  body=`<table>${[1,2,3,4].map(k=>`<tr${k===n?' class="cur"':''}><td>Con ${k} ${k>1?R.us:R.u}</td><td>${$m(25*2**(k-1))}</td></tr>`).join('')}</table>`}
 else if(s.t=='u'){head=`<div class="mu-dh ic">${ih(s)}<b>${esc(s.n)}</b><small>Servicio</small></div>`;
  body=`<p>Si alguien cae aquí, paga <b>4 veces</b> lo que sacó en los dados.</p><p>Si el dueño tiene <b>CFE y JAPAY</b>, paga <b>10 veces</b>.</p>`}
 else{const T={go:'Cobras '+$m(D.go)+' cada vez que pasas por aquí.',jail:'Si solo caes aquí, vienes de visita.',free:'Descanso en la playa.'+(G.o.pot?' Te llevas el bote: '+$m(G.pot)+'.':''),gtj:'Te vas directo a la cárcel, sin pasar por la Salida.',s:'Saca una carta de Suerte.',c:'Saca una carta de Comunidad.',tax:'Pagas '+$m(s.v)+' al banco.'};
  head=`<div class="mu-dh ic${MGEO.cor(i)?' co':''}">${ih(s)}<b>${esc(s.n)}</b>${s.s?`<small>${esc(s.s)}</small>`:''}</div>`;body=`<p>${T[s.t]||''}</p>`}
 const here=G.players.map((_,k)=>k).filter(k=>!G.bk[k]&&G.pos[k]===i);
 let own=s.p?`<div class="mu-down">${o>=0?`${tok(o,'xs')} Dueño: <b>${nm(o)}</b>${h?' · '+(h==5?'hotel':h+(h>1?' casas':' casa')):''}${G.mg[i]?' <em>hipotecada</em>':''}`:`Sin dueño · cuesta <b>${$m(s.p)}</b>`}</div>`:'';
 if(here.length)own+=`<div class="mu-down mu-here">Aquí: ${here.map(k=>tok(k,'xs')).join('')}${here.length==1?' '+nm(here[0]):''}</div>`;
 let act='';if(o===m&&m>=0&&G.phase=='play'){const okk=canAct(),okr=canRaise(),hc=s.t=='p'?D.hc[s.g]:0,b=[];
  const mgG=s.t=='p'&&GR[s.g].some(j=>G.mg[j]),casasG=s.t=='p'&&GR[s.g].some(j=>G.hs[j]);let low='';
  if(G.mg[i]){if(G.o.mort)b.push(`<button class="mu-b ok" onclick="MRU.a('unm',${i})"${okk?'':' disabled'}>Deshipotecar ${$m(Math.ceil(s.p*.55))}</button>`)}
  else{if(s.t=='p'&&okk&&(h<5||(window.MREG&&MREG.hac(G,i,m)))&&full(s.g,m)&&!mgG)b.push(`<button class="mu-b ok" onclick="MRU.foc(${i})"${buildable(i)?'':' disabled'}>${MIC.h('rancho')} ${h==5?'Poner '+MREG.hn(G).toLowerCase():h==4?'Poner hotel':'Construir'} ${$m(h==5?2*hc:hc)}</button>`);
   if(s.t=='p'&&h)b.push(`<button class="mu-b" onclick="MRU.a('sell',${i})"${okr?'':' disabled'}>Vender ${h==5?'hotel':'casa'} +${$m(hc/2)}</button>`);
   if(G.o.mort&&!casasG&&okr)low=`<div class="mu-dlow"><span>Hipoteca ${$m(s.p/2)}</span><button class="mu-lnk" onclick="MRU.a('mort',${i})">Hipotecar</button></div>`}
  const why=s.t!='p'||h>=5||G.mg[i]||!okk?'':!full(s.g,m)?'Junta todo el color para construir.':mgG?'Deshipoteca el resto del color para construir.':G.cash[m]<hc?'No te alcanza para otra casa.':!buildable(i)?'Construye parejo: primero en las otras.':'';
  act=`${b.length?`<div class="mu-acts">${b.join('')}</div>`:''}${why?`<div class="mu-hint">${why}</div>`:''}${low}`}
 else if(o>=0&&m>=0&&o!==m&&!G.bk[m]&&!G.bk[o]&&G.phase=='play'&&!G.trade&&!(s.t=='p'&&GR[s.g].some(j=>G.hs[j])))act=`<div class="mu-acts"><button class="mu-b" onclick="MRU.pide(${o},${i})">${MIC.h('trato')} Pedir en trato</button></div>`;
 return `<div class="mu-deed">${head}${body}${foot}${own}${act}</div>`}
const modal=(h,close)=>`<div class="mu-modal" onclick="if(event.target===this)${close}"><div class="mu-mw">${h}</div></div>`;
function menuBox(){const m3ok=!!(window.M3&&M3.ok()),sn=stageName(),G=V.G,seg=(L)=>`<div class="mu-seg">${L.map(([on,c,t,dis])=>`<button class="${on?'on':''}" onclick="${c}"${dis?' disabled':''}>${t}</button>`).join('')}</div>`;
 return `<div class="mu-card mu-menu"><header><b class="mu-h">Opciones</b><button class="mu-x" onclick="MRU.menu(0)" aria-label="Cerrar">${SV.x}</button></header>
  ${window.PAUSA&&PAUSA.menu()?`<div class="ui aj mu-pz">${PAUSA.menu()}</div>`:''}
  <div class="mu-opt"><span>Vista</span>${seg([[sn=='3d',"MRU.mode('3d')",'3D',!m3ok],[sn=='2d',"MRU.mode('2d')",'2D']])}</div>
  <div class="mu-opt"><span>Tema</span>${seg(AJ.TEMAS.map(([k,n])=>[window.UI.tema()==k,`AJ.tema('${k}')`,n]))}</div>
  <div class="mu-opt"><span>Seguir la ficha que se mueve</span>${seg([[follow,'MRU.follow(1)','Sí'],[!follow,'MRU.follow(0)','No']])}</div>
  <div class="mu-vols ui">${AJ.sonido()}</div>
  ${window.GHUD?GHUD.jug():''}<div class="mu-acts">${window.GENTE?`<button class="mu-b" onclick="MRU.menu(0);GENTE.tog(1)">Conectados · ${GENTE.n()}</button>`:''}${V.watch?`<button class="mu-b" onclick="leave()">Dejar de mirar</button>`:playing()&&G.phase=='play'?`<button class="mu-b danger" onclick="if(confirm('¿Abandonar la partida? Tus propiedades regresan al banco.'))MRU.a('quit')">Abandonar partida</button>`:`<button class="mu-b" onclick="leave()">Salir de la sala</button>`}</div></div>`}
function hud(){const w=wide();if(msg!==msgSeen){msgSeen=msg;msgT=Date.now();if(msg)setTimeout(()=>{if(active())render()},4700)}
 const sn=stageName();if(!hintT&&lsg('mr_hint_'+sn,'')!=='1'){hintT=Date.now();lss('mr_hint_'+sn,'1');setTimeout(()=>{if(active())render()},6100)}
 const hint=Date.now()-hintT<6000?`<div class="mu-toast mu-hint2">${sn=='3d'?'Un dedo: mover · Dos dedos: girar y acercar · Doble toque: centrar':'Pellizca para acercar · arrastra para mover · toca una casilla'}</div>`:'';
 const toast=msg&&Date.now()-msgT<4500?`<div class="mu-toast" onclick="msg='';render()">${esc(String(msg).replace(/^✋ No puedes hacer eso\. /,''))}</div>`:'';
 return `<div class="mu-hud${w?' wide':''}${land()?' land':''}${curTab()?' t-'+curTab():''}">${online?'':'<div class="mu-off">'+MIC.h('aviso')+' Reconectando… tu lugar se conserva</div>'}${topBar()}
  <div class="mu-bot">${w?'':sheet()}<div class="mu-dockw" id="mudock">${dock()}${w?'':tabs()}</div>${w?tabs()+sheet():''}</div>${toast||hint}
  ${sel>=0?`<div class="mu-peek"><button class="mu-x mu-px" onclick="MRU.sel(-1)" aria-label="Cerrar">${SV.x}</button>${deed(sel)}</div>`:''}${menu?modal(menuBox(),'MRU.menu(0)'):''}</div>`}
// ---- qué tablero se ve y cuánto espacio le queda ----
let sala0=null;const stageName=()=>{const c=typeof V!='undefined'&&V&&V.code;if(c&&c!==sala0){sala0=c;mode=lsg('casa_3d','1')==='0'||window.CALIDAD==='ligero'?'2d':'3d'}return mode==='3d'&&window.M3&&M3.ok()?'3d':'2d'},   // cada sala nueva sigue a la casa
stage=()=>stageName()=='3d'?window.M3:window.M2;
function layout(){const st=stage(),o=st===window.M3?window.M2:window.M3;if(o&&o.show)o.show(false);if(!st)return;
 const t=document.querySelector('.mu-top'),dk=document.getElementById('mudock'),bt=document.querySelector('.mu-bot'),sh=document.querySelector('.mu-sheet'),w=wide(),rs=document.documentElement.style;
 let T=t?t.getBoundingClientRect().bottom:0,b=0,r=0,cb=0;
 if(window.MENF&&MENF.on){ins={t:T+6,r:0,b:MENF.bot(),l:0};rs.setProperty('--mu-t',(T+6)+'px');try{st.show(true);st.theme(theme);st.follow(follow);st.layout(ins);st.sync(V.G,-1)}catch(e){console.warn('Mérida tablero:',e)}return}   // modo enfoque (c_merida_enfoque.js): sin dock
 if(w&&bt)r=innerWidth-bt.getBoundingClientRect().left;else if(dk){b=innerHeight-dk.getBoundingClientRect().top;cb=sh?b+sh.offsetHeight-14:b}
 const cl=!!document.querySelector('.mu-cam')&&land();if(cl)rs.setProperty('--mu-ct',(T+6)+'px');   // en horizontal los botones de cámara van en columna a la izquierda
 if(!w)bMax=Math.max(bMax,b);const bs=w?0:Math.min(Math.max(b,bMax),innerHeight*.45);   // el tablero no brinca cada vez que la tarjeta de acciones cambia de alto
 ins={t:T+6,r,b:bs+6,l:cl?58:0};rs.setProperty('--mu-b',b+'px');rs.setProperty('--mu-t',(T+6)+'px');rs.setProperty('--mu-cb',(cb||b)+'px');rs.setProperty('--mu-r',(w?innerWidth-bt.getBoundingClientRect().left:0)+'px');
 try{st.show(true);st.theme(theme);st.follow(follow);st.layout(ins);st.sync(V.G,sel)}catch(e){console.warn('Mérida tablero:',e);if(st===window.M3){M3.fail();render()}}}
// ---- efectos: dinero que flota, carta que se voltea, "¡Te toca!" ----
const hopMs=(p,c,k)=>{const N=MR.B.length||40,d=(c.pos[k]-p.pos[k]+N)%N;if(!(d>0&&d<=12))return 0;return (window.MRIT&&V.G?MRIT.total(V.G,k,p.pos[k],c.pos[k]):d*180)+200};   // MRIT: saltos más lentos cerca de casas
function effects(){const G=V.G,m=me(),c={cash:G.cash.slice(),turn:G.turn,tc:G.tc,cn:G.card?G.card.n:-1,pos:G.pos.slice(),own:G.own.slice()},p=prev;prev=c;if(!p||p.cash.length!==c.cash.length){if(window.MFXJ)MFXJ.log(G,0);return}const W=Math.max(0,...G.cash.map((_,k)=>hopMs(p,c,k)));if(window.MFXJ)MFXJ.log(G,W);   // el dinero se mueve cuando la ficha llega
 G.cash.forEach((x,k)=>{const d=x-p.cash[k];if(d&&!G.bk[k])setTimeout(()=>money(k,d),W)});
 // billete que vuela del que paga al que cobra (MDIN) y la ficha reacciona: se agacha al pagar, brinca al cobrar (pasar la Salida ya lo festeja el tablero)
 const dc=G.cash.map((x,k)=>G.bk[k]?0:x-p.cash[k]),mv=k=>p.pos[k]!==c.pos[k];if(dc.some(Boolean))setTimeout(()=>{if(!active())return;if(window.MDIN)MDIN.pasa(dc,$m,ins,mv);const st=stage();
  if(st&&st.react)dc.forEach((d,k)=>{if(d&&!(d>0&&mv(k)&&c.pos[k]<p.pos[k]))st.react(k,d<0?'paga':'cobra')})},W);
 if(G.card&&G.card.n!==p.cn)showCard(G.card,Math.min(4200,hopMs(p,c,G.card.k)+150))
 if(G.phase=='play'&&m>=0&&G.turn===m&&(p.turn!==m||p.tc!==G.tc))setTimeout(yourTurn,250);
 if(m>=0&&window.MANI&&p.own)c.own.forEach((o,i)=>{if(o===m&&p.own[i]!==m)MANI.buy(mini(i),hopMs(p,c,m)+80)});
 if(p.turn!==G.turn){turnInView();cardEnd(0)}}
function turnInView(){const pl=document.getElementById('mupls'),e=pl&&pl.querySelector('.mu-pl.on');if(!e)return;const a=e.offsetLeft-pl.offsetLeft,b=a+e.offsetWidth;if(a<pl.scrollLeft||b>pl.scrollLeft+pl.clientWidth)pl.scrollLeft=a-12}
function money(k,d){if(!active())return;const el=document.querySelector(`.mu-pl[data-seat="${k}"]`);if(!el)return;const r=el.getBoundingClientRect(),f=document.createElement('div');
 f.className='mu-mf '+(d>0?'up':'dn');f.textContent=(d>0?'+':'−')+$m(Math.abs(d));f.style.left=Math.max(40,Math.min(innerWidth-40,r.left+r.width/2))+'px';f.style.top=(r.bottom+2)+'px';if(window.MANI)MANI.go(k);
 document.body.appendChild(f);setTimeout(()=>f.remove(),1800)}
// la carta sale de la pila del tablero, vuela al centro volteándose, se queda un momento y regresa a su pila (también la usa el menú de animaciones, c_merida_demo.js)
const CIN=650,CHOLD=1800,COUT=520,cRM=()=>{try{return matchMedia('(prefers-reduced-motion: reduce)').matches}catch(_){return false}};
const pileAt=d=>{const st=stage();try{return st&&st.cardAt?st.cardAt(d):null}catch(_){return null}};
const cT=(x,y,a,k,r)=>`translate(${x}px,${y}px) rotate(${a}deg) scale(${k}) rotateY(${r}deg)`;
// cuánto hay que mover la carta (centrada) para que quede encima de la pila
function cFrom(f,r){const b=f.getBoundingClientRect();return {x:r.x-(b.left+b.width/2),y:r.y-(b.top+b.height/2),a:r.a||0,k:Math.max(.08,Math.min(1,r.w/b.width))}}
// cada cara se apaga justo a la mitad del giro (backface-visibility sola falla en algunos navegadores)
function cFaces(f,o,front){const k=(a,b)=>[{opacity:a,offset:0},{opacity:a,offset:.5},{opacity:b,offset:.505},{opacity:b,offset:1}];
 f.querySelector('.mu-back').animate(k(front?1:0,front?0:1),o);f.querySelector('.mu-front').animate(k(front?0:1,front?1:0),o)}
function showCard(cc,dl){const st=stage();try{if(st&&st.cardAt)st.cardAt(cc.d,dl)}catch(e){console.warn('Mérida mazo:',e)}setTimeout(()=>cardFx(cc),dl)}
function cardFx(c){if(!active())return;const cd=D.cards[c.d]&&D.cards[c.d][c.id];if(!cd)return;cardOff(1);const old=document.getElementById('mucfx');if(old)old.remove();
 const e=document.createElement('div');e.id='mucfx';e.className='mu-cfx '+(c.d=='s'?'sx':'cx');   // ojo: .c y .bk ya existen en style.css (cartas)
 const ic=c.d=='s'?MIC.h('suerte'):MIC.h('regalo'),t=c.d=='s'?'Suerte':'Comunidad';
 e.innerHTML=window.MSUE?`<div class="mu-cf" role="dialog" aria-label="Carta: ${esc(cd.t)}">${MSUE.caras(c,cd)}</div>`:`<div class="mu-cf" role="dialog" aria-label="Carta"><div class="fc mu-back"><b>${ic}</b><span>${t}</span></div>
  <div class="fc mu-front"><h5>${ic} ${t}</h5><p>${esc(cd.t)}</p><small>${tok(c.k,'xs')} ${nm(c.k)}</small></div></div>`;
 e.style.cssText=`top:${ins.t}px;bottom:${ins.b}px;right:${ins.r}px`;e.onclick=()=>cardOff();document.body.appendChild(e);msfx('card');
 const f=e.firstChild,r=cRM()?null:pileAt(c.d);
 if(r){const p=cFrom(f,r),o={duration:CIN,easing:'cubic-bezier(.4,0,.2,1)',fill:'forwards'};
  f.animate([{transform:cT(p.x,p.y,p.a,p.k,0),offset:0},{transform:cT(p.x*.35,p.y*.35-30,p.a*.35,(p.k+1)/2,90),offset:.5},{transform:cT(0,0,0,1.03,180),offset:.85},{transform:cT(0,0,0,1,180),offset:1}],o);cFaces(f,o,1)}
 else f.animate([{opacity:0,transform:cT(0,0,0,.94,180)},{opacity:1,transform:cT(0,0,0,1,180)}],{duration:200,easing:'ease-out',fill:'forwards'});
 cfx={e,c,t:Date.now()};cardEnd(CIN+CHOLD);
}
// la carta se va (clic, tiempo o cambio de turno) y regresa volando a su pila; now = quitarla ya
let cfx=null;
function cardOff(now){if(!cfx)return;const{e,c}=cfx;cfx=null;clearTimeout(e._t);if(now||!active()){e.remove();return}
 const f=e.firstChild,r=cRM()?null:pileAt(c.d);f.style.pointerEvents='none';
 if(r){const p=cFrom(f,r),o={duration:COUT,easing:'cubic-bezier(.5,0,.6,1)',fill:'forwards'};
  f.animate([{transform:cT(0,0,0,1,180),offset:0},{transform:cT(p.x*.55,p.y*.55-24,p.a*.55,(p.k+1)/2,270),offset:.5},{transform:cT(p.x,p.y,p.a,p.k,360),offset:1}],o);cFaces(f,o,0)}
 else f.animate([{opacity:1},{opacity:0,transform:cT(0,-30,0,.85,180)}],{duration:260,easing:'ease-in',fill:'forwards'});
 setTimeout(()=>e.remove(),(r?COUT:260)+30)}
function cardEnd(ms){if(!cfx)return;const e=cfx.e;clearTimeout(e._t);e._t=setTimeout(()=>{if(cfx&&cfx.e===e)cardOff()},Math.max(ms,CIN+1400-(Date.now()-cfx.t)))}
function yourTurn(){if(!active())return;const e=document.createElement('div');e.className='mu-yt';e.innerHTML=`<div>${tok(me(),'lg')}<b>¡Te toca!</b></div>`;e.style.cssText=`top:${ins.t}px;bottom:${ins.b}px;right:${ins.r}px`;
 document.body.appendChild(e);setTimeout(()=>e.remove(),1900);try{if(navigator.vibrate)navigator.vibrate([90,60,90])}catch(_){}}
// ---- enganche con game.js ----
GM.merida.body=function(){if(V.G&&window.MERD)MERD.use(V.G.o);if(!active())return origBody();
 const sc=document.getElementById('musc');keep.sc=sc?sc.scrollTop:keep.sc;const pl=document.getElementById('mupls');keep.pl=pl?pl.scrollLeft:null;
 const ae=document.activeElement;keep.f=ae&&ae.id&&/^mu/.test(ae.id)?{id:ae.id,s:ae.selectionStart,e:ae.selectionEnd}:null;
 try{ok=true;return hud()}catch(e){console.warn('Mérida UI:',e);ok=false;return origBody()}};
GM.merida.after=function(){if(origAfter)origAfter();if(!active()||!ok){off();return}
 if(window.MENT)MENT.after(!on,dG||V.G);on=true;const r=document.documentElement;r.classList.add('mrui');r.classList.toggle('mumodal',menu);r.dataset.mrt=theme;r.dataset.med=(window.MERD&&MERD.tema)||'';if(window.UI){const t=window.UI.noche()?'oscuro':'menta';if(t!==theme){theme=t;const st=stage();if(st)try{st.theme(theme)}catch(e){}}r.dataset.mrt=theme}
 const sc=document.getElementById('musc');if(sc&&keep.sc)sc.scrollTop=keep.sc;const pl=document.getElementById('mupls');if(pl&&keep.pl!=null)pl.scrollLeft=keep.pl;
 if(keep.f){const e=document.getElementById(keep.f.id);if(e){e.focus({preventScroll:true});try{if(keep.f.s!=null)e.setSelectionRange(keep.f.s,keep.f.e)}catch(_){}}}
 layout();if(window.MENF)MENF.sync();if(keep.pl==null)turnInView();if(window.MANI)MANI.after(V.G.cash,V.G.bk,$m);effects()};
function off(){if(!on)return;on=false;if(window.MENF)MENF.close(1);document.documentElement.classList.remove('mrui','mumodal');if(window.M3)M3.show(false);if(window.M2)M2.show(false);prev=null;sel=-1;tab=null;menu=false}
setInterval(()=>{if(on&&!active())off()},400);
let rzT=0;addEventListener('resize',()=>{if(!on)return;clearTimeout(rzT);rzT=setTimeout(()=>{bMax=0;if(active())render()},120)});
window.MRU={carta:(cc,dl)=>showCard(cc,dl||0),stage:()=>stage(),get selected(){return sel},get insets(){return ins},
 a:(t,sq)=>{msfx('tick');send(sq!=null?{t,sq}:{t})},
 sel:i=>{if(i!=null&&i>=0&&i!==sel&&window.MENF&&MENF.can(i)){sel=-1;msfx('tick');MENF.open(i);return}{const n=i==null||i<0||i===sel?-1:i;if(sel>=0&&n!==sel&&window.MANI)MANI.out(".mu-peek","peek");sel=n}msfx("tick");render()},
 foc:i=>{if(i>=0&&window.MENF&&MENF.can(i)){sel=-1;msfx('tick');MENF.open(i);return}if(i>=0)MRU.a('build',i)},
 ficha:i=>{sel=i;msfx('tick');render()},
 tab:t=>{const o=tab;tab=wide()?t||'jug':t&&t!==tab?t:null;if(o&&!tab&&window.MANI)MANI.out('.mu-sheet','sheet');keep.sc=0;msfx('tick');render()},
 menu:o=>{if(menu&&!o&&window.MANI)MANI.out('.mu-modal','modal');menu=!!o;msfx('tick');render()},
 mode:x=>{mode=x||(stageName()=='3d'?'2d':'3d');hintT=0;lss('merida_3d',mode=='3d'?'1':'0');menu=false;topv=false;msfx('tick');render()},
 theme:t=>{theme=t=='oscuro'?'oscuro':'menta';lss('mr_theme',theme);msfx('tick');render()},
 follow:x=>{follow=x==null?!follow:!!x;lss('mr_follow',follow?'1':'0');msfx('tick');render()},
 cam:c=>{const st=stage();if(c=='top')topv=!topv;if(c=='home')topv=false;if(st)st.cam(c=='top'?(topv?'top':'untop'):c);msfx('tick');render()},
 demo:g=>{dG=g||null;render()},
 look:k=>{const st=stage();if(st&&st.look)st.look(k);msfx('tick')},
 tg:(key,i)=>{const L=TR[key],j=L.indexOf(i);if(j<0)L.push(i);else L.splice(j,1);render()},
 to:k=>{TR.to=k;TR.bp=[];TR.bj=0;TR.bc=0;render()},
 pide:(k,i)=>{if(TR.to!==k){TR.to=k;TR.bp=[];TR.bj=0;TR.bc=0}if(!TR.bp.includes(i))TR.bp.push(i);sel=-1;tab='trato';render()},n:(k,v)=>{TR[k]=Math.max(0,Math.floor(+v||0))},
 offer:async()=>{const okk=await send({t:'tprop',to:TR.to,ap:TR.ap,bp:TR.bp,ac:TR.ac,bc:TR.bc,aj:TR.aj,bj:TR.bj});if(okk){TR={to:TR.to,ap:[],bp:[],ac:0,bc:0,aj:0,bj:0};msfx('go');render()}}};
// el tema de la casa (día / noche) también pinta Mérida y YuCATÁN (clase mrui)
if(window.UI&&window.UI.on)window.UI.on(()=>{if(document.documentElement.classList.contains('mrui')&&typeof render=='function')render()});
// ---- estilos ----
const css=document.createElement('style');css.textContent=`
html[data-mrt]{--mu-f:var(--ui-font)}
html[data-mrt]{--mu-card:var(--ui-sheet);--mu-card2:#F5E8D3;--mu-ink:var(--ui-text);--mu-sub:var(--ui-sub);--mu-line:var(--ui-line);--mu-soft:var(--ui-line);--mu-red:var(--ui-accent);--mu-redd:#8E3517;--mu-grn:var(--ui-accent);--mu-grnd:#8E3517;--mu-glass:var(--ui-panel);--mu-hs:var(--ui-shadow);--mu-page:#F3E7D3;--mu-hi:rgba(194,81,42,.16)}
html[data-mrt=oscuro]{--mu-card2:#33241B;--mu-redd:#9C4420;--mu-grnd:#9C4420;--mu-page:#1E1510;--mu-hi:rgba(232,131,79,.18)}
html.mrui,html.mrui body{overflow:hidden;height:100%;overscroll-behavior:none}html.mrui body{background:var(--mu-page)}
html.mrui #app{pointer-events:none;max-width:none;margin:0;padding:0}html.mrui #app>:not(.mu-hud){display:none!important}
html.mumodal #chat,html.mumodal #tombtn{visibility:hidden}html.mrui #chat{bottom:calc(var(--mu-cb,0px) + 10px);right:calc(var(--mu-r,0px) + 10px)}html.mrui #tombtn{bottom:calc(var(--mu-cb,0px) + 72px);right:calc(var(--mu-r,0px) + 12px)}
.mu-hud{position:fixed;inset:0;z-index:20;pointer-events:none;font:500 14px/1.3 var(--mu-f);color:var(--mu-ink);-webkit-tap-highlight-color:transparent;--mu-sbw:min(390px,44vw)}
.mu-hud button{font-family:var(--mu-f);touch-action:manipulation}.mu-hud input{font-family:var(--mu-f)}
.mu-top{position:absolute;left:0;right:0;top:0;padding:calc(env(safe-area-inset-top,0px) + 8px) 10px 6px;display:flex;flex-direction:column;gap:6px;pointer-events:none}
.mu-hud.wide .mu-top{right:var(--mu-sbw)}.mu-top>*{pointer-events:auto}
.mu-tr1{display:flex;align-items:center;gap:8px;min-width:0}
.mu-pls{flex:1;display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;padding:10px 6px 6px;margin:-7px -3px 0;min-width:0;scroll-behavior:smooth}.mu-pls::-webkit-scrollbar{display:none}
.mu-pl{flex:none;position:relative;display:flex;align-items:center;gap:6px;padding:3px 10px 3px 3px;border-radius:999px;border:2px solid var(--mu-line);background:var(--mu-glass);color:var(--mu-ink);box-shadow:var(--mu-hs);cursor:pointer;-webkit-backdrop-filter:var(--ui-blur);backdrop-filter:var(--ui-blur);text-align:left}
.mu-pi{display:flex;flex-direction:column;min-width:0}.mu-pi .n{max-width:66px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font:700 11px/1.15 var(--mu-f);color:var(--mu-sub)}
.mu-pl .mu-tok{width:28px;height:28px;font-size:15px}.mu-pi b{font:800 14px/1.1 var(--mu-f);font-variant-numeric:tabular-nums}
.mu-pl em{position:absolute;top:-7px;right:6px;font:900 9px/1 var(--mu-f);font-style:normal;letter-spacing:.06em;background:var(--pc);color:#fff;border:1.5px solid #fff;border-radius:5px;padding:2px 4px}
.mu-pl.on{border-color:var(--pc);box-shadow:0 0 0 3px var(--pc),var(--mu-hs);animation:mupl 1.4s ease-in-out infinite}.mu-pl.on .n{color:var(--mu-ink)}
.mu-pl.x{opacity:.5;filter:grayscale(1)}.mu-pl.x b{text-decoration:line-through}
@keyframes mupl{50%{transform:translateY(-2px)}}
.mu-tok{flex:none;display:inline-grid;place-items:center;width:32px;height:32px;border-radius:50%;background:var(--pc);border:2px solid #fff;box-shadow:0 0 0 2px var(--pc),0 2px 5px rgba(0,0,0,.3);font-size:18px;line-height:1}
.mu-tok.lg{width:44px;height:44px;font-size:24px}.mu-tok.xs{width:20px;height:20px;font-size:11px;border-width:1.5px;box-shadow:0 0 0 1.5px var(--pc);vertical-align:-5px}.mu-tok.bank{--pc:#7c8a83}.mu-clk{flex:none;align-self:center;pointer-events:none;display:flex;align-items:center;gap:4px;padding:4px 10px;border-radius:999px;background:var(--mu-glass);border:2px solid var(--mu-line);color:var(--mu-ink);font:900 14px var(--mu-f);font-variant-numeric:tabular-nums;box-shadow:var(--mu-hs)}.mu-clk.poco{color:#c0392b}.mu-pl.off .mu-tok,.mu-prow.off .mu-tok{filter:grayscale(1);opacity:.55}.mu-pl.off .mu-pi{opacity:.6}.mu-off1{font:800 10px var(--mu-f);font-style:normal;text-transform:uppercase;background:var(--mu-sub);color:var(--mu-card);border-radius:4px;padding:2px 5px;vertical-align:2px}.mu-tok.pt{background:color-mix(in srgb,var(--pc) 30%,#fff4e4);overflow:hidden}.mu-tok img{width:100%;height:100%;object-fit:cover;object-position:50% 15%;border-radius:50%;display:block}
.mu-ib,.mu-cb{flex:none;display:grid;place-items:center;width:44px;height:44px;padding:0;border-radius:12px;border:2px solid var(--mu-line);background:var(--mu-glass);color:var(--mu-ink);box-shadow:var(--mu-hs);cursor:pointer;-webkit-backdrop-filter:var(--ui-blur);backdrop-filter:var(--ui-blur)}
.mu-cam{display:flex;gap:6px;justify-content:flex-end}.mu-sp{flex:1}.mu-hud.land .mu-sp{display:none}.mu-cb{width:40px;height:40px;border-radius:11px}.mu-cb b{font:900 14px var(--mu-f)}.mu-cb.on{background:var(--mu-ink);color:var(--mu-card)}
.mu-hud.land .mu-cam{position:fixed;flex-direction:column;top:var(--mu-ct,70px);left:10px}
.mu-bot{position:absolute;left:0;right:0;bottom:0;display:flex;flex-direction:column;pointer-events:none;max-height:100%}.mu-bot>*{pointer-events:auto}
.mu-dockw{background:var(--mu-card);border-top:2px solid var(--mu-line);border-radius:20px 20px 0 0;box-shadow:0 -6px 22px rgba(0,0,0,.22);padding:12px 12px 0;position:relative}
.mu-hud.land:not(.wide) .mu-dockw{margin:0 auto;width:min(560px,100%);border:2px solid var(--mu-line);border-bottom:0}
.mu-dk{display:flex;flex-direction:column;gap:10px}.mu-row{display:flex;align-items:center;gap:10px}.mu-f1{flex:1;min-width:0}.mu-tap{cursor:pointer}
.mu-h{display:block;font:900 19px/1.12 var(--mu-f);text-transform:uppercase;letter-spacing:.005em;overflow-wrap:anywhere}.mu-s{color:var(--mu-sub);font-size:13.5px}.mu-s b,.mu-s u{color:var(--mu-ink)}
.mu-big{font-size:32px;line-height:1}.mu-dice{display:flex;gap:5px;flex:none}.mu-die{width:32px;height:32px;filter:drop-shadow(0 2px 0 rgba(0,0,0,.35))}
.mu-die rect{fill:#fff;stroke:#18201b;stroke-width:1.6}.mu-die circle{fill:#18201b}.mu-die circle.r{fill:#d7261e;r:3}
.mu-acts{display:flex;gap:8px;flex-wrap:wrap}.mu-acts>*{flex:1 1 auto}.mu-acts.four>.mu-b{flex:1 1 18%;flex-direction:column;gap:1px;min-height:50px;padding:0 4px}
.mu-acts small{font:700 11px var(--mu-f);text-transform:none;opacity:.85}
.mu-b{appearance:none;display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:44px;padding:0 14px;border-radius:12px;border:2px solid var(--mu-line);background:var(--mu-card);color:var(--mu-ink);font:800 14px/1.1 var(--mu-f);text-transform:uppercase;letter-spacing:.03em;cursor:pointer;box-shadow:0 3px 0 var(--mu-line);transition:transform .08s,box-shadow .08s;text-align:center}
.mu-b:active{transform:translateY(2px);box-shadow:0 1px 0 var(--mu-line)}.mu-b:disabled{opacity:.4;pointer-events:none;box-shadow:none}
.mu-b.pri{background:var(--mu-red);color:#fff;border-color:var(--mu-redd);box-shadow:0 4px 0 var(--mu-redd)}.mu-b.ok{background:var(--mu-grn);color:#fff;border-color:var(--mu-grnd);box-shadow:0 4px 0 var(--mu-grnd)}
.mu-b.big{min-height:54px;font-size:18px;width:100%}.mu-b.big2{min-height:54px;flex:0 1 36%}.mu-acts>.mu-b.big{width:auto;flex:1 1 58%}.mu-b.sm{min-height:32px;padding:0 10px;font-size:12px;border-radius:9px}.mu-b.danger{color:var(--mu-red);border-color:var(--mu-red);box-shadow:0 3px 0 var(--mu-red)}
.mu-lk{background:none;border:0;padding:0;color:var(--mu-red);font:800 13px var(--mu-f);text-decoration:underline;cursor:pointer}
.mu-note{font-size:13px;color:var(--mu-sub);background:var(--mu-card2);border-radius:10px;padding:6px 10px}
.mu-clock{flex:none;display:flex;flex-direction:column;align-items:center;justify-content:center;width:52px;height:52px;border-radius:50%;border:3px solid var(--mu-red);color:var(--mu-red)}.mu-clock b{font:900 20px/1 var(--mu-f)}.mu-clock small{font:700 9px var(--mu-f);text-transform:uppercase}
.mu-in{min-width:0;width:auto;margin:0;flex:1 1 90px;height:44px;border-radius:10px;border:2px solid var(--mu-line);background:var(--mu-card2);color:var(--mu-ink);font:700 15px var(--mu-f);padding:0 10px;box-sizing:border-box}
.mu-dk.bad .mu-h{color:var(--mu-red)}
.mu-mini{flex:none;position:relative;display:grid;place-items:center;width:40px;height:52px;border:2px solid #18201b;border-radius:6px;background:#fffef8;overflow:hidden;font-size:20px;box-shadow:0 2px 0 #18201b}
.mu-mini:not(.ic)::before{content:'';position:absolute;left:0;right:0;top:0;height:15px;background:var(--gc);border-bottom:2px solid #18201b}.mu-mini:not(.ic)::after{content:'';position:absolute;left:7px;right:7px;top:24px;height:14px;background:repeating-linear-gradient(#18201b33 0 2px,transparent 2px 5px)}
.mu-tabs{display:flex;margin:10px -12px 0;border-top:1px solid var(--mu-soft);padding:4px 4px calc(env(safe-area-inset-bottom,0px) + 4px)}
.mu-tabs button{flex:1;position:relative;display:flex;flex-direction:column;align-items:center;gap:2px;background:none;border:0;color:var(--mu-sub);font:700 11px var(--mu-f);padding:5px 0 3px;border-radius:10px;cursor:pointer}
.mu-tabs button.on{color:var(--mu-red)}.mu-tabs button.on::after{content:'';position:absolute;top:-5px;left:30%;right:30%;height:3px;border-radius:3px;background:var(--mu-red)}
.mu-tabs button i{position:absolute;top:0;left:calc(50% + 7px);min-width:16px;height:16px;border-radius:8px;background:var(--mu-red);color:#fff;font:800 10px/16px var(--mu-f);font-style:normal;padding:0 3px;box-sizing:border-box}
.mu-sheet{margin:0 8px;background:var(--mu-card);border:2px solid var(--mu-line);border-bottom:0;border-radius:20px 20px 0 0;max-height:min(56vh,calc(100vh - var(--mu-b,200px) - 110px));display:flex;flex-direction:column;box-shadow:0 -6px 20px rgba(0,0,0,.2);animation:muup .22s ease-out;margin-bottom:-14px;padding-bottom:14px;min-height:0}
.mu-hud.land:not(.wide) .mu-sheet{width:min(540px,calc(100% - 16px));margin-left:auto;margin-right:auto}
.mu-sheet header{display:flex;align-items:center;justify-content:space-between;padding:10px 12px 6px 16px;font:900 15px var(--mu-f);text-transform:uppercase;letter-spacing:.03em}
.mu-x{display:grid;place-items:center;width:36px;height:36px;border-radius:10px;border:0;background:var(--mu-card2);color:var(--mu-ink);cursor:pointer}
.mu-sc{overflow:auto;padding:2px 12px 14px;overscroll-behavior:contain;min-height:0}
.mu-hud.wide .mu-bot{left:auto;top:0;width:var(--mu-sbw);background:var(--mu-card);border-left:2px solid var(--mu-line);box-shadow:-6px 0 22px rgba(0,0,0,.15)}
.mu-hud.wide .mu-dockw{border:0;border-radius:0;box-shadow:none;padding:calc(env(safe-area-inset-top,0px) + 14px) 14px 12px;background:var(--mu-card2)}
.mu-hud.wide .mu-tabs{margin:0;border-top:2px solid var(--mu-line);border-bottom:1px solid var(--mu-soft);padding:4px}
.mu-hud.wide .mu-sheet{margin:0;border:0;border-radius:0;max-height:none;flex:1;box-shadow:none;animation:none;padding:0}
.mu-card{background:var(--mu-card);border:2px solid var(--mu-line);border-radius:14px;padding:12px;display:flex;flex-direction:column;gap:8px;margin-bottom:10px}.mu-card.hi,.mu-dk.hi.mu-card{background:var(--mu-hi)}
.mu-prow{display:flex;align-items:center;gap:10px;padding:10px 8px;border-bottom:1px solid var(--mu-soft);border-left:4px solid transparent;border-radius:6px}.mu-prow.on{border-left-color:var(--pc);background:var(--mu-card2)}.mu-prow.x{opacity:.5}
.mu-prow>.mu-f1>b{font:800 15px var(--mu-f)}.mu-cash{font:900 16px var(--mu-f);font-variant-numeric:tabular-nums}
.mu-tu{font:900 10px var(--mu-f);font-style:normal;background:var(--pc);color:#fff;border-radius:4px;padding:1px 5px;vertical-align:2px}
.mu-own{display:flex;flex-wrap:wrap;gap:3px;margin-top:5px}.mu-own i{display:grid;place-items:center;width:15px;height:20px;border-radius:3px;background:var(--gc);border:1.5px solid var(--mu-line);font:800 10px var(--mu-f);font-style:normal;color:#fff;text-shadow:0 1px 1px #000;cursor:pointer}
.mu-grp{border:2px solid var(--mu-line);border-radius:14px;overflow:hidden;margin-bottom:10px}
.mu-grp header{display:flex;align-items:center;gap:8px;padding:8px 10px;background:var(--mu-card2);border-bottom:1.5px solid var(--mu-line);flex-wrap:wrap}
.mu-grp header i{width:22px;height:14px;border-radius:3px;background:var(--gc);border:1.5px solid var(--mu-line)}.mu-grp header b{font:900 13px var(--mu-f)}.mu-grp header span{flex:1;font-size:12.5px;color:var(--mu-sub)}.mu-grp header small{font:700 12px var(--mu-f);color:var(--mu-sub)}
.mu-prop{display:flex;align-items:center;gap:8px;padding:10px 12px;border-top:1px solid var(--mu-soft);cursor:pointer}.mu-prop:first-of-type{border-top:0}
.mu-prop b{flex:1;font:700 14.5px var(--mu-f)}.mu-prop span{font-size:13px}.mu-prop em,.mu-down em{font-style:normal;font:800 10px var(--mu-f);text-transform:uppercase;background:var(--mu-sub);color:var(--mu-card);border-radius:4px;padding:2px 5px}
.mu-empty{display:flex;flex-direction:column;align-items:center;text-align:center;gap:4px;padding:26px 16px;color:var(--mu-sub)}.mu-empty span{font-size:40px}.mu-empty b{color:var(--mu-ink);font:800 16px var(--mu-f)}
.mu-chip{display:inline-flex;align-items:center;gap:6px;margin:3px 5px 3px 0;padding:6px 10px;border-radius:999px;border:1.5px solid var(--mu-line);background:var(--mu-card);color:var(--mu-ink);font:600 13px var(--mu-f);cursor:pointer}
.mu-chip i{width:11px;height:11px;border-radius:3px;background:var(--gc);border:1px solid rgba(0,0,0,.4)}.mu-chip.on{background:var(--mu-ink);color:var(--mu-card)}
.mu-chip.pl.on{background:var(--pc);border-color:var(--pc);color:#fff}.mu-chip.money{background:#e3f4e8;color:#0f5a2e;border-color:#0f5a2e;font-weight:800}
.mu-who{display:flex;flex-wrap:wrap}.mu-tside{border-top:1px dashed var(--mu-soft);padding-top:8px;display:flex;flex-direction:column;gap:6px}.mu-tside>b{font:900 13px var(--mu-f);text-transform:uppercase}
.mu-num{display:flex;align-items:center;gap:6px;font:800 16px var(--mu-f);flex:1}.mu-trd{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.mu-log>div{display:flex;gap:8px;align-items:flex-start;padding:7px 2px;border-bottom:1px solid var(--mu-soft);font-size:13.5px}.mu-log b{font-weight:800}
.mu-det{margin-top:10px;font:500 13.5px/1.4 var(--mu-f);color:var(--mu-sub)}.mu-det summary{cursor:pointer;font:800 13px var(--mu-f);color:var(--mu-ink);padding:8px 0}
.mu-sheet .box{background:none!important;border:0!important;box-shadow:none!important;padding:0!important;color:var(--mu-ink)!important;font:14px var(--mu-f)!important}.mu-pad{padding:4px 2px}
.mu-peek{position:fixed;z-index:60;left:10px;top:var(--mu-t,70px);max-height:calc(100vh - var(--mu-t,70px) - var(--mu-b,0px) - 16px);overflow:auto;pointer-events:auto;animation:mupop .2s cubic-bezier(.2,1.4,.5,1);border-radius:10px}
.mu-peek .mu-deed{width:min(250px,calc(100vw - 20px));font-size:13px;padding:8px;box-shadow:0 8px 24px rgba(0,0,0,.35)}.mu-peek .mu-deed td{padding:2px 6px}
.mu-px{position:absolute;right:4px;top:4px;z-index:1;width:36px;height:36px;border-radius:999px;border:0;background:rgba(0,0,0,.25);color:#fff;display:grid;place-items:center;cursor:pointer}
.mu-modal{position:fixed;inset:0;z-index:70;background:rgba(8,12,10,.5);display:flex;align-items:center;justify-content:center;padding:16px;pointer-events:auto;animation:mufade .15s}
.mu-mw{display:flex;flex-direction:column;align-items:center;gap:12px;max-height:100%;overflow:auto;animation:mupop .22s cubic-bezier(.2,1.4,.5,1)}
.mu-deed{width:min(300px,84vw);background:#fffef8;color:#18201b;border:2px solid #18201b;border-radius:10px;padding:10px;box-shadow:0 12px 40px rgba(0,0,0,.45);font:500 14px/1.35 var(--mu-f);box-sizing:border-box}
.mu-dh{border:2px solid #18201b;text-align:center;padding:8px 6px 9px;margin-bottom:8px;display:flex;flex-direction:column;align-items:center;gap:3px}
.mu-dh small{font:700 10px var(--mu-f);letter-spacing:.14em;text-transform:uppercase}.mu-dh b{font:900 21px/1.1 var(--mu-f);text-transform:uppercase}.mu-dh.pl{background:#fff}.mu-dh.ic{border:0;border-bottom:2px solid currentColor;border-radius:0;padding:4px 4px 8px;gap:4px}.mu-dh.ic img{width:104px;height:104px;object-fit:contain;margin-bottom:4px}.mu-dh.ic.co img{width:132px;height:132px}.mu-dh.ic span{font-size:64px}.mu-dh.ic span svg{width:72px;height:72px}.mu-dh.ic b{font-size:20px}.mu-dh:not(.ic){margin:2px 2px 10px;border-radius:2px;box-shadow:inset 0 0 0 3px rgba(255,255,255,.35)}.mu-dh:not(.ic) b{font-size:22px}.mu-deed tr:first-child td{font-size:16px}.mu-dh span{font-size:36px;line-height:1.1}
.mu-deed table{width:100%;border-collapse:collapse;font:inherit}.mu-deed td{padding:3px 6px;text-align:left}.mu-deed td:last-child{text-align:right;font-weight:800;font-variant-numeric:tabular-nums}
.mu-deed tr.cur td{background:#ffe27a}.mu-deed tr.cur td:first-child{border-radius:6px 0 0 6px}.mu-deed tr.cur td:last-child{border-radius:0 6px 6px 0}
.mu-deed p{margin:6px 4px;text-align:center}.mu-df{border-top:1.5px solid #18201b;margin-top:8px;padding-top:7px;font-size:12px;text-align:center;color:#45524a}
.mu-down{margin-top:8px;font-size:13px;display:flex;align-items:center;gap:5px;flex-wrap:wrap}.mu-deed .mu-acts{margin-top:10px}.mu-dlow{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:8px;padding-top:6px;border-top:1px solid rgba(24,32,27,.14);font-size:12.5px;color:#45524a}.mu-lnk{all:unset;cursor:pointer;min-height:44px;padding:0 6px;display:flex;align-items:center;font:800 13px var(--mu-f);color:#18201b;text-decoration:underline;text-underline-offset:3px}.mu-here .mu-tok+.mu-tok{margin-left:-6px}.mu-deed .mu-b{--mu-line:#18201b;--mu-card:#fffef8;--mu-ink:#18201b}
.mu-mini .mu-art{width:34px;height:34px}.mu-mini.bi::after{display:none}.mu-mini.bi .mu-art,.mu-mini.bi>svg{width:26px;height:26px;margin-top:13px;position:relative}.mu-art{width:1.7em;height:1.7em;object-fit:contain;vertical-align:middle;flex:none}.mu-hint{font-size:12px;color:#56635b;margin-top:6px;text-align:center}
.mu-menu{width:min(380px,92vw);box-sizing:border-box;margin:0;gap:12px}.mu-menu header{display:flex;align-items:center;justify-content:space-between}
.mu-opt{display:flex;flex-direction:column;gap:6px}.mu-opt>span{font:800 12px var(--mu-f);text-transform:uppercase;letter-spacing:.06em;color:var(--mu-sub)}
.mu-seg{display:flex;border:2px solid var(--mu-line);border-radius:12px;overflow:hidden}.mu-seg button{flex:1;display:flex;align-items:center;justify-content:center;gap:6px;min-height:42px;border:0;background:var(--mu-card);color:var(--mu-ink);font:700 14px var(--mu-f);cursor:pointer}
.mu-seg button+button{border-left:2px solid var(--mu-line)}.mu-seg button.on{background:var(--mu-ink);color:var(--mu-card)}.mu-seg button:disabled{opacity:.4}
.mu-seg .mu-sw{width:16px;height:16px;border-radius:50%;border:2px solid currentColor}.mu-menu .b{all:unset;box-sizing:border-box;display:flex;align-items:center;justify-content:center;min-height:42px;border:2px solid var(--mu-line);border-radius:12px;font:700 14px var(--mu-f);cursor:pointer}
.mu-toast{position:fixed;left:12px;right:calc(var(--mu-r,0px) + 74px);bottom:calc(var(--mu-cb,0px) + 14px);margin:0 auto;width:fit-content;max-width:min(460px,calc(100% - 24px));background:#18201b;color:#fff;border-radius:12px;padding:10px 14px;font:700 14px var(--mu-f);box-shadow:0 8px 24px rgba(0,0,0,.35);pointer-events:auto;animation:muup .2s;z-index:3}
.mu-hint2{background:var(--mu-ink);color:var(--mu-card);font-weight:700;text-align:center;line-height:1.35}
.mu-off{position:fixed;top:calc(env(safe-area-inset-top,0px) + 64px);left:50%;transform:translateX(-50%);background:#ffe08a;color:#3b2600;border:2px solid #18201b;border-radius:10px;padding:6px 12px;font:800 13px var(--mu-f);pointer-events:auto;z-index:4}
.mu-main{flex-wrap:nowrap}.mu-main>.mu-b.big{flex:1 1 auto}.mu-b.mu-bld{flex:0 0 78px;min-height:54px;padding:4px 6px;flex-direction:column;gap:1px;line-height:1}.mu-b.mu-bld small{font-size:11px;font-weight:800}.mu-b.mu-bld svg{width:20px;height:20px}.mu-b.mu-bld:disabled{opacity:.45}.mu-glow{animation:muglow 2.4s ease-in-out infinite}@keyframes muglow{0%,100%{box-shadow:0 0 0 0 rgba(46,158,87,0)}50%{box-shadow:0 0 0 6px rgba(46,158,87,.28),0 0 18px rgba(46,158,87,.45)}}
.mu-cfx,.mu-yt{position:fixed;left:0;top:0;right:0;bottom:0;z-index:66;display:flex;align-items:center;justify-content:center;pointer-events:none;perspective:1000px}
.mu-cf{pointer-events:auto;position:relative;width:min(340px,84vw);aspect-ratio:1.5;transform-style:preserve-3d;transform:rotateY(180deg);cursor:pointer;will-change:transform}
.mu-cf .fc{position:absolute;inset:0;-webkit-backface-visibility:hidden;backface-visibility:hidden;border-radius:20px;overflow:hidden;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;padding:22px 20px 16px;box-sizing:border-box;box-shadow:0 18px 40px rgba(0,0,0,.35);font-family:var(--mu-f);text-align:center}
.mu-cf .mu-back{background:#f7a21b;color:#18201b}.mu-cfx.cx .mu-back{background:#5bb4ec}.mu-cf .mu-back b{font:900 64px/1 var(--mu-f);display:flex}.mu-cf .mu-back span{font:900 20px var(--mu-f);text-transform:uppercase;letter-spacing:.12em}
.mu-cf .mu-front{transform:rotateY(180deg);background:#fffef8;color:#18201b}.mu-cf .mu-front::before{content:'';position:absolute;left:0;right:0;top:0;height:12px;background:#f7a21b}.mu-cfx.cx .mu-front::before{background:#5bb4ec}
.mu-cf h5{margin:0;font:900 16px var(--mu-f);text-transform:uppercase;letter-spacing:.1em;display:flex;align-items:center;gap:6px}.mu-cf p{margin:0;font:700 17px/1.3 var(--mu-f)}.mu-cf small{font:600 13px var(--mu-f);color:#56635b;display:flex;align-items:center;gap:6px}
.mu-yt>div{display:flex;align-items:center;gap:12px;background:var(--mu-red);color:#fff;border:3px solid #fff;border-radius:22px;padding:14px 24px 14px 16px;box-shadow:0 8px 0 var(--mu-redd),0 22px 44px rgba(0,0,0,.4);animation:muyt 1.9s cubic-bezier(.2,1.4,.5,1) forwards}
.mu-yt b{font:900 clamp(30px,8vw,46px)/1 var(--mu-f);text-transform:uppercase;letter-spacing:.01em}
.mu-mf{position:fixed;z-index:68;transform:translate(-50%,0);font:900 17px var(--mu-f);pointer-events:none;padding:3px 10px;border-radius:999px;border:2px solid #fff;color:#fff;box-shadow:0 4px 10px rgba(0,0,0,.35);animation:mumf 1.8s ease-out forwards;white-space:nowrap}
.mu-mf.up{background:#1e8a4a}.mu-mf.dn{background:#d7261e}
@keyframes muup{from{transform:translateY(30px);opacity:0}}@keyframes mufade{from{opacity:0}}@keyframes mupop{from{transform:scale(.85);opacity:0}}

@keyframes muyt{0%{transform:scale(.3) rotate(-8deg);opacity:0}18%{transform:scale(1.08) rotate(2deg);opacity:1}30%{transform:scale(1) rotate(0)}80%{opacity:1;transform:scale(1)}100%{opacity:0;transform:scale(.92) translateY(-30px)}}
@keyframes mumf{0%{opacity:0;transform:translate(-50%,-6px) scale(.6)}15%{opacity:1;transform:translate(-50%,6px) scale(1.12)}100%{opacity:0;transform:translate(-50%,48px) scale(1)}}
@media (prefers-reduced-motion:reduce){.mu-hud *,.mu-cf,.mu-yt>div,.mu-mf{animation-duration:.01s!important}}

/* estilo Cálida (skill casa-ui): bordes de 1px, pastillas redondas, sin sombras duras */
.mu-b{border-width:1px;border-radius:999px;box-shadow:none;font-weight:800}.mu-b:active{transform:scale(.97);box-shadow:none}
.mu-b.pri,.mu-b.ok{color:var(--ui-on);border-color:transparent;box-shadow:none}.mu-b.danger{box-shadow:none}
.mu-b.sm{border-radius:999px}
.mu-h{text-transform:none;font-weight:800;letter-spacing:0}
.mu-ib,.mu-cb{border-width:1px;border-radius:999px;box-shadow:var(--ui-shadow)}
.mu-pl{border-width:1px}.mu-pl em{color:var(--ui-on)}
.mu-dockw{border-top-width:1px;border-radius:var(--ui-r) var(--ui-r) 0 0}
.mu-sheet{border-width:1px;border-radius:var(--ui-r) var(--ui-r) 0 0}
.mu-in{border-width:1px;border-radius:14px;background:var(--ui-field)}
.mu-tabs button.on{color:var(--ui-accent)}
`;document.head.appendChild(css);
})();
