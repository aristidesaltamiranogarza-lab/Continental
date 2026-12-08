// Mérida en Venta: juego original de compra y renta con colonias de Mérida. 2 a 6 jugadores; bots en g_merida_bot.js. Gana el último que no quiebra.
// Tablero y cartas en merida_data.js. Estados del turno (G.st): roll (tirar) · buy (comprar o no) · end (terminar turno).
// Encima del turno pueden ir capas que lo bloquean: G.auc (subasta), G.debts (deudas en fila: la primera la resuelve su deudor).
const D=require('./merida_data.js'),B=D.board,BAIL=D.bail,AUC_MS=12000,AWAY_MS=180000;
// reglas opcionales: dbl x2 renta con grupo completo · pot bote de vacaciones · auc subasta · jr sin renta si el dueño está en la cárcel
// mort hipotecas · even construcción pareja · cash dinero inicial · qa abandono → subasta de sus propiedades
// extra (D.RX): tri tercer dado (1-3 o taxi al siguiente sin dueño) · hac hacienda arriba del hotel · via viajar entre rutas propias · eve eventos por ronda
// pre préstamo del banco · mis misiones secretas · eq equipos por asiento par/impar (con 4 o 6)
const OPTS={ed:'merida',mapa:'clasico',tema:'merida',dbl:true,pot:false,auc:false,jr:false,mort:true,even:true,cash:1500,qa:false,tl:0,tri:false,hac:false,via:false,eve:false,pre:false,mis:false,eq:false};   // tl: minutos de partida (0 = sin límite)
const GR=D.GR,RR=[],UU=[];let NB=0,JAIL=10;
// el mapa de la partida (G.o.mapa / G.o.tema) se arma antes de cada entrada; los arreglos son los mismos, solo cambia su contenido
function U(G){const o=G&&G.o||G||{};D.use(o);if(NB===B.length&&U.k===D.key)return;U.k=D.key;NB=B.length;JAIL=D.jail;RR.length=UU.length=0;B.forEach((s,i)=>{if(s.t=='r')RR.push(i);if(s.t=='u')UU.push(i)})}
U({});
const JF={s:D.cards.s.findIndex(c=>c.jf),c:D.cards.c.findIndex(c=>c.jf)};
function shuf(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
// las cartas usadas van a un descarte; cuando la pila se acaba se baraja el descarte (G.sh cuenta las barajadas para la animación)
function disc(G,d,id){G.dp=G.dp||{s:[],c:[]};G.dp[d].push(id)}
function reshuf(G,k,d){if(G.dk[d].length||!G.dp||!G.dp[d].length)return;G.dk[d]=shuf(G.dp[d]);G.dp[d]=[];G.sh=G.sh||{s:0,c:0};G.sh[d]++;lg(G,k,'barajó '+(d=='s'?'Suerte':'Comunidad'))}
const lg=(G,k,t)=>{(G.log=G.log||[]).push({k,t,n:G.ln=(G.ln||0)+1});if(G.log.length>14)G.log.shift()};
const $=v=>'$'+v,pn=(G,k)=>k>=0?G.players[k].name:'el banco',alive=G=>G.players.map((_,k)=>k).filter(k=>!G.bk[k]);
const after=(G,k)=>G.again&&!G.jail[k]?'roll':'end';
function start(R){const o=Object.assign({},OPTS,R.opts,{dbl:true});U(o);const n=R.players.length;fichasAzar(R);
 R.G={phase:'orden',round:0,tc:0,turn:0,ord:{g:[[...Array(n).keys()]],r:Array(n).fill(0),w:Array(n).fill(1)},players:R.players.map(p=>({id:p.id,name:p.name})),o,
  cash:Array(n).fill(o.cash),pos:Array(n).fill(0),jail:Array(n).fill(0),jfc:R.players.map(()=>[]),bk:Array(n).fill(0),
  own:Array(NB).fill(-1),hs:Array(NB).fill(0),mg:Array(NB).fill(0),dice:[0,0],rn:0,dbl:0,again:false,st:'roll',pot:0,pb:BIL.map(()=>0),tEnd:o.tl?Date.now()+o.tl*60000:0,
  hd:Array(NB).fill(0),pr:Array(n).fill(0),d3:0,ev:null,mi:o.mis?misiones(n):null,eq:o.eq&&n>=4&&n%2==0?1:0,
  debts:[],auc:null,aq:[],trade:null,card:null,dk:{s:shuf([...Array(16).keys()]),c:shuf([...Array(16).keys()])}};
 lg(R.G,-1,'cada quien tira un dado: el más alto empieza')}
// ---- reglas extra ----
const RX=D.RX,EDn=(G,x)=>RX.n(x,G.o.ed),hacR=v=>Math.round(v*RX.HACX/10)*10,eqk=(G,k)=>G.eq?k%2:k,comp=(G,a,b)=>G.eq&&a!==b&&a%2===b%2;
const lv=(G,j)=>G.hs[j]+(G.hd&&G.hd[j]?1:0);
function misiones(n){const L=shuf([...RX.mis.keys()]);return [...Array(n)].map((_,k)=>({i:L[k%L.length],ok:0}))}
function misOk(G,k,id){const P=G.own.map((o,i)=>o===k?i:-1).filter(i=>i>=0);
 if(id=='r2')return P.filter(i=>B[i].t=='r').length>=2;if(id=='grp')return GR.some((_,g)=>full(G,g,k));if(id=='u2')return UU.length&&UU.every(j=>G.own[j]===k);
 if(id=='h3')return P.reduce((a,i)=>a+lv(G,i),0)>=3;if(id=='p6')return P.length>=6;if(id=='c2k')return G.cash[k]>=2000;
 if(id=='lado'){const c=[0,0,0,0];P.forEach(i=>c[Math.floor(i/(NB/4))%4]++);return Math.max(...c)>=3}return false}
function misChk(G){if(!G.mi||G.phase!='play')return;G.mi.forEach((m,k)=>{if(m.ok||G.bk[k])return;const x=RX.mis[m.i];if(misOk(G,k,x.id)){m.ok=1;G.cash[k]+=RX.MIS$;lg(G,k,'cumplió su misión secreta ('+EDn(G,x.t)+') y gana '+$(RX.MIS$)+' pesos')}})}
// eventos: al empezar cada ronda, 30% de que pase uno. Nortes/lluvias: renta a la mitad en un grupo esa ronda. Fiesta: el dueño del grupo cobra a cada quien
function evento(G){if(G.ev&&G.ev.r<G.round)G.ev=null;if(!G.o.eve||G.ev||Math.random()>.3)return;
 const con=GR.map((_,g)=>g).filter(g=>GR[g].some(j=>G.own[j]>=0)),llen=GR.map((_,g)=>g).filter(g=>GR[g].every(j=>G.own[j]>=0&&G.own[j]===G.own[GR[g][0]]&&!G.bk[G.own[j]]));
 const t=llen.length&&Math.random()<.45?'fie':con.length?'nor':null;if(!t)return;const L=t=='fie'?llen:con,g=L[Math.random()*L.length|0];
 G.ev={t,g,r:G.round,n:(G.evn=(G.evn||0)+1)};const nm=EDn(G,RX.ev[t]);
 if(t=='nor')lg(G,-1,nm+': la renta de '+B[GR[g][0]].n+' y su grupo baja a la mitad esta ronda');
 else{const o=G.own[GR[g][0]];lg(G,o,nm+' en '+B[GR[g][0]].n+': cada jugador le paga '+$(RX.FIE)+' pesos');alive(G).filter(x=>x!==o&&!comp(G,x,o)).forEach(x=>pay(G,x,RX.FIE,o,EDn(G,RX.ev.fie)))}}
// ---- orden de salida: un dado cada quien; los empatados vuelven a tirar en su lugar de la fila ----
function ordNext(G){const O=G.ord;for(;;){const gi=O.g.findIndex(x=>x.length>1);
 if(gi<0){G.seq=O.g.flat();G.phase='play';SX(G).t0=Date.now();sxH(G);G.turn=G.seq[0];G.dice=[0,0];lg(G,-1,'orden de salida: '+G.seq.map(x=>pn(G,x)).join(', '));lg(G,G.turn,'empieza la partida');return}
 const g=O.g[gi],k=g.find(x=>O.w[x]);if(k!=null){G.turn=k;return}
 const P=[];[...g].sort((a,b)=>O.r[b]-O.r[a]).forEach(x=>{const L=P[P.length-1];if(L&&O.r[L[0]]===O.r[x])L.push(x);else P.push([x])});
 P.forEach(p=>{if(p.length>1){p.forEach(x=>O.w[x]=1);lg(G,-1,'empate a '+O.r[p[0]]+' entre '+p.map(x=>pn(G,x)).join(' y ')+': vuelven a tirar')}});O.g.splice(gi,1,...P)}}
function ordRoll(G,k){const O=G.ord,a=1+Math.random()*6|0;O.r[k]=a;O.w[k]=0;G.dice=[a,0];G.rn++;lg(G,k,'tiró '+a+' para ver quién empieza');ordNext(G)}
function ordQuit(G,k){const O=G.ord;G.bk[k]=1;O.w[k]=0;O.g=O.g.map(g=>g.filter(x=>x!==k)).filter(g=>g.length);lg(G,k,'abandonó la partida');if(!won(G))ordNext(G)}
// ---- dinero: to = jugador, -1 banco, -2 banco/bote (impuestos y multas van al bote si está prendido) ----
// bote: solo la mitad de impuestos y multas llega al bote; G.pb cuenta los billetes con que se pagó (BIL) para la pila del centro
const BIL=[500,100,50,20,10,5,1];
function alBote(G,v){const h=Math.floor(v/2);if(h<=0)return;G.pot+=h;G.pb=G.pb||BIL.map(()=>0);let r=h;BIL.forEach((b,j)=>{const c=Math.floor(r/b);G.pb[j]+=c;r-=c*b})}
function xfer(G,k,v,to){G.cash[k]-=v;if(to>=0)G.cash[to]+=v;else if(to==-2&&G.o.pot)alBote(G,v)}
// ficha al azar: quien eligió 'azar' en la sala recibe una libre al empezar
function fichasAzar(R){const T=D.tok.map(t=>t[1]),us=new Set(R.players.map(p=>p.fi).filter(f=>T.includes(f)));
 R.players.forEach(p=>{if(p.fi!=='azar')return;const L=T.filter(f=>!us.has(f));if(!L.length){p.fi='';return}p.fi=L[Math.random()*L.length|0];us.add(p.fi)})}
function pay(G,k,v,to,why){if(v<=0)return true;if(G.cash[k]>=v){xfer(G,k,v,to);return true}
 G.debts.push({k,amt:v,to,why});lg(G,k,'no le alcanza: debe '+$(v)+' pesos a '+pn(G,to)+(why?' ('+why+')':''));return false}
function settle(G){while(G.debts.length){const d=G.debts[0];if(G.cash[d.k]<d.amt)return;xfer(G,d.k,d.amt,d.to);G.debts.shift();lg(G,d.k,'pagó lo que debía ('+$(d.amt)+' pesos)')}}
// ---- renta ----
const full=(G,g,o)=>GR[g].every(j=>G.own[j]===o);
function rent(G,i,x){const s=B[i],o=G.own[i];
 if(s.t=='r')return 25*2**(RR.filter(j=>G.own[j]===o).length-1)*(x.x2?2:1);
 if(s.t=='u')return x.sum*(x.u10||UU.every(j=>G.own[j]===o)?10:4);
 const h=G.hs[i],v=h?(h==5&&G.hd&&G.hd[i]?hacR(s.r[5]):s.r[h]):s.r[0]*(G.o.dbl&&full(G,s.g,o)?2:1);return G.ev&&G.ev.t=='nor'&&G.ev.g===s.g?Math.round(v/20)*10:v}
// ---- moverse y caer ----
// números para el resumen final: renta pagada (rp) y cobrada (rr) por jugador, lo que cobró cada colonia (ern) y veces en la cárcel (jl)
const SX=G=>{const X=G.sx||(G.sx={rp:[],rr:[],ern:{},jl:[]});if(!X.h){X.h=[];X.db=[];X.vis={};X.bkr=[];X.tr=0}return X},sxa=(o,k,v)=>{o[k]=(o[k]||0)+v};
// historial de fortunas para la gráfica final: [ronda, valor de cada jugador]; si pasa de 120 muestras se queda con una de cada dos
function sxH(G){const X=SX(G),h=X.h;h.push([G.round,...G.players.map((_,k)=>G.bk[k]?0:valor(G,k))]);if(h.length>120)X.h=h.filter((_,j)=>j%2==0||j==h.length-1)}
function sxFin(G){const X=SX(G);X.t1=Date.now();sxH(G)}
function toJail(G,k){sxa(SX(G).jl,k,1);G.pos[k]=JAIL;G.jail[k]=1;G.again=false;lg(G,k,'se va a la cárcel')}
function moveTo(G,k,to,pass){const pp=pass&&(to===0||to<G.pos[k]);if(pass&&to===0){G.cash[k]+=D.goExact;lg(G,k,'cayó justo en la Salida y cobra '+$(D.goExact)+' pesos')}else if(pass&&to<G.pos[k]){G.cash[k]+=D.go;lg(G,k,'pasó por la Salida y cobra '+$(D.go)+' pesos')}G.pos[k]=to;if(pp)cobraPre(G,k)}
function cobraPre(G,k){if(G.pr&&G.pr[k]){const v=G.pr[k];G.pr[k]=0;lg(G,k,'paga su préstamo al banco: '+$(v)+' pesos');pay(G,k,v,-1,'préstamo')}}
function land(R,k,x){const G=R.G,i=G.pos[k],s=B[i];sxa(SX(G).vis,i,1);
 if(s.p){const o=G.own[i];if(o<0){G.st='buy';return}
  if(o===k&&s.t=='r'&&G.o.via&&G.cash[k]>=RX.VIA&&RR.length>1)G.vq=1;
  if(o===k||G.bk[o])return;if(comp(G,k,o))return lg(G,k,'cayó en '+s.n+': es de su equipo, no paga');if(G.mg[i])return lg(G,k,'cayó en '+s.n+' (hipotecada: no paga)');
  if(G.o.jr&&G.jail[o])return lg(G,k,'no paga renta: '+pn(G,o)+' está en la cárcel');
  const r=rent(G,i,x),X=SX(G);sxa(X.rp,k,r);sxa(X.rr,o,r);sxa(X.ern,i,r);lg(G,k,'paga '+$(r)+' pesos de renta a '+pn(G,o)+' por '+s.n);pay(G,k,r,o,'renta');return}
 if(s.t=='tax'){lg(G,k,'paga '+$(s.v)+' pesos de '+s.n);pay(G,k,s.v,-2,s.n);return}
 if(s.t=='s'||s.t=='c')return card(R,k,s.t,x);
 if(s.t=='gtj')return toJail(G,k);
 if(s.t=='free'&&G.o.pot&&G.pot){G.cash[k]+=G.pot;lg(G,k,'se lleva el bote de vacaciones: '+$(G.pot)+' pesos');G.pot=0;G.pb=BIL.map(()=>0)}}
function card(R,k,d,x){const G=R.G;reshuf(G,k,d);const id=G.dk[d].shift(),c=D.cards[d][id];G.card={d,id,k,n:(G.cn=(G.cn||0)+1)};
 lg(G,k,'sacó '+(d=='s'?'Suerte':'Comunidad')+': '+c.t);if(c.jf)G.jfc[k].push(d);else disc(G,d,id);reshuf(G,k,d);if(c.jf)return;
 if(c.go!=null){moveTo(G,k,c.go,true);return land(R,k,x)}
 if(c.back){G.pos[k]=(G.pos[k]-c.back+NB)%NB;return land(R,k,x)}
 if(c.near){const L=c.near=='r'?RR:UU;let j=G.pos[k];do j=(j+1)%NB;while(!L.includes(j));moveTo(G,k,j,true);return land(R,k,Object.assign({},x,c.near=='r'?{x2:1}:{u10:1}))}
 if(c.jail)return toJail(G,k);
 if(c.get)G.cash[k]+=c.get;
 if(c.pay)pay(G,k,c.pay,-2,'carta');
 if(c.each)alive(G).filter(o=>o!==k).forEach(o=>pay(G,k,c.each,o,'carta'));
 if(c.all)alive(G).filter(o=>o!==k).forEach(o=>pay(G,o,c.all,k,'carta'));
 if(c.rep){let v=0;G.own.forEach((o,i)=>{if(o===k&&G.hs[i])v+=G.hs[i]==5?(G.hd&&G.hd[i]?hacR(c.rep[1]):c.rep[1]):G.hs[i]*c.rep[0]});if(v){lg(G,k,'paga '+$(v)+' pesos de reparaciones');pay(G,k,v,-2,'reparaciones')}}}
function roll(R,k){const G=R.G,a=1+Math.random()*6|0,b=1+Math.random()*6|0,d=a===b,c3=G.o.tri&&!G.jail[k]?1+Math.random()*6|0:0;G.dice=[a,b];G.d3=c3?Math.min(c3,4):0;G.rn++;G.card=null;G.again=false;G.vq=0;
 lg(G,k,'tiró '+a+' y '+b+(d?' (dobles)':''));G.st='end';
 if(G.jail[k]){if(d){G.jail[k]=0;lg(G,k,'sacó dobles y sale de la cárcel')}
  else if(G.jail[k]>=3){G.jail[k]=0;lg(G,k,'tercer intento: paga '+$(BAIL)+' pesos de fianza y sale');pay(G,k,BAIL,-2,'fianza')}
  else{G.jail[k]++;return}}
 else if(d){sxa(SX(G).db,k,1);if(++G.dbl>=3){lg(G,k,'sacó dobles 3 veces seguidas');return toJail(G,k)}G.again=true}
 const n3=G.d3&&G.d3<4?G.d3:0;moveTo(G,k,(G.pos[k]+a+b+n3)%NB,true);
 if(G.d3==4){const L=B.map((x,j)=>j),f=L.map(j=>(G.pos[k]+1+j)%NB),j=f.find(j=>B[j].p&&G.own[j]<0)??f.find(j=>B[j].t=='r');
  if(j!=null){moveTo(G,k,j,true);lg(G,k,'el '+EDn(G,RX.tri)+' lo lleva a '+B[j].n)}}
 land(R,k,{sum:a+b+n3});if(G.st!='buy')G.st=G.vq&&!G.jail[k]?'via':after(G,k)}
function nextTurn(G){const q=G.seq||G.players.map((_,k)=>k),t0=G.turn;let t=G.turn,j=q.indexOf(t);do t=q[j=(j+1)%q.length];while(G.bk[t]&&t!==G.turn);
 const nr=q.indexOf(t)<=q.indexOf(t0);G.turn=t;G.tc++;G.st='roll';G.dbl=0;G.again=false;G.card=null;G.d3=0;G.vq=0;if(tiempo(G))return;if(nr){G.round++;sxH(G);evento(G)}}
// partida con tiempo: al pasar el turno después de la hora gana quien vale más (dinero + precio de sus colonias, la mitad si están
// hipotecadas, + lo que costaron sus casas)
function valor(G,k){let v=G.cash[k];G.own.forEach((o,i)=>{if(o!==k)return;const s=B[i];v+=G.mg[i]?s.p/2:s.p;if(G.hs[i]&&s.t=='p')v+=(G.hs[i]+(G.hd&&G.hd[i]?2:0))*D.hc[s.g]});return v}
const valE=(G,k)=>G.eq?alive(G).filter(x=>x%2===k%2).reduce((a,x)=>a+valor(G,x),0):valor(G,k);
function tiempo(G){if(!G.tEnd||Date.now()<G.tEnd||G.phase!='play')return false;const L=alive(G);let w=L[0];L.forEach(k=>{if(valE(G,k)>valE(G,w))w=k});if(G.eq)G.wt=w%2;
 G.phase='final';G.win=w;G.tf=1;G.vf=G.players.map((_,k)=>G.bk[k]?0:valor(G,k));G.auc=null;G.aq=[];G.trade=null;G.debts=[];sxFin(G);lg(G,-1,'se acabó el tiempo');lg(G,w,'¡gana con la mayor fortuna: '+$(G.vf[w])+'!');return true}
function won(G){const L=alive(G);if(G.eq?new Set(L.map(k=>k%2)).size>1:L.length>1)return false;G.phase='final';G.win=L[0]??-1;sxFin(G);if(G.eq&&L.length)G.wt=L[0]%2;G.auc=null;G.aq=[];G.trade=null;G.debts=[];
 if(G.win>=0)lg(G,G.win,G.eq?'¡gana con su equipo!':'¡gana la partida!');return true}
// ---- subasta: cada puja reinicia el reloj; si nadie puja en AUC_MS, se la lleva el más alto ----
function aucStart(R,sq){const G=R.G,a=G.auc={sq,bid:0,hi:-1,in:alive(G),t:Date.now()+AUC_MS,id:(G.aid=(G.aid||0)+1)};lg(G,-1,'¡Subasta de '+B[sq].n+'!');aucTimer(R,a)}
function aucTimer(R,a){const G=R.G;setTimeout(()=>{if(R.G!==G||G.auc!==a)return;if(Date.now()<a.t-30)return aucTimer(R,a);aucEnd(R);if(R.poke)R.poke()},Math.max(50,a.t-Date.now()+40))}
function aucEnd(R){U(R.G);const G=R.G,a=G.auc;G.auc=null;
 if(a.hi>=0&&!G.bk[a.hi]&&G.cash[a.hi]>=a.bid){G.cash[a.hi]-=a.bid;G.own[a.sq]=a.hi;lg(G,a.hi,'ganó la subasta: '+B[a.sq].n+' por '+$(a.bid)+' pesos')}
 else lg(G,-1,'Nadie compró '+B[a.sq].n+': sigue siendo del banco');
 while(G.aq.length&&G.own[G.aq[0]]>=0)G.aq.shift();if(G.aq.length)aucStart(R,G.aq.shift());settle(G);misChk(G)}
function aucCheck(R){const a=R.G.auc;if(a&&(!a.in.length||(a.in.length==1&&a.in[0]===a.hi)))aucEnd(R)}
// ---- quiebra / abandono: to = acreedor (-1 banco). Casas al banco a mitad de precio; con acreedor también hipoteca lo libre y le paga todo; sus propiedades siempre regresan al banco (subasta si qa) ----
function broke(R,k,to){const G=R.G;if(G.bk[k])return;let c=G.cash[k];
 B.forEach((s,i)=>{if(G.own[i]===k&&G.hs[i]){c+=(G.hs[i]+(G.hd&&G.hd[i]?2:0))*D.hc[s.g]/2;G.hs[i]=0;if(G.hd)G.hd[i]=0}});if(G.pr)G.pr[k]=0;G.cash[k]=0;G.bk[k]=1;SX(G).bkr[k]=G.round;
 G.debts=G.debts.filter(d=>d.k!==k);G.debts.forEach(d=>{if(d.to===k)d.to=-1});
 const ac=to>=0&&!G.bk[to];if(ac&&G.o.mort)B.forEach((s,i)=>{if(G.own[i]===k&&!G.mg[i])c+=s.p/2});
 G.own.forEach((o,i)=>{if(o===k){G.own[i]=-1;G.mg[i]=0;if(G.o.qa)G.aq.push(i)}});G.jfc[k].forEach(d=>disc(G,d,JF[d]));
 if(ac){c=Math.floor(c);G.cash[to]+=c;lg(G,k,'quebró: vende e hipoteca todo y paga '+$(c)+' pesos a '+pn(G,to)+'; sus propiedades regresan al banco')}
 else lg(G,k,'quebró: sus propiedades regresan al banco')
 G.jfc[k]=[];if(G.trade&&(G.trade.a===k||G.trade.b===k))G.trade=null;
 const a=G.auc;if(a){a.in=a.in.filter(x=>x!==k);if(a.hi===k){a.hi=-1;a.bid=0}}
 if(won(G))return;if(G.turn===k)nextTurn(G);if(a)aucCheck(R);else if(G.aq.length)aucStart(R,G.aq.shift());settle(G)}
function quit(R,k){const G=R.G;if(!G||G.bk[k])return;if(G.phase=='orden')return ordQuit(G,k);if(G.phase!='play')return;lg(G,k,'abandonó la partida');broke(R,k,-1)}
// ---- tratos: a le ofrece a b. ac/ap/aj = lo que da a (pesos, casillas, tarjetas de cárcel); bc/bp/bj = lo que pide ----
const ints=x=>[...new Set((Array.isArray(x)?x:[]).map(v=>v|0).filter(v=>v>=0&&v<NB))].slice(0,28),nn=v=>Math.max(0,Math.floor(+v||0));
function tcheck(G,T){if(G.bk[T.a]||G.bk[T.b])return 'Ese jugador ya no está jugando.';
 for(const [k,L] of [[T.a,T.ap],[T.b,T.bp]])for(const q of L){if(G.own[q]!==k)return pn(G,k)+' ya no tiene '+B[q].n+'.';
  if(B[q].t=='p'&&GR[B[q].g].some(j=>G.hs[j]))return 'Primero hay que vender las casas del grupo de '+B[q].n+'.'}
 if(G.cash[T.a]<T.ac||G.cash[T.b]<T.bc)return 'No alcanza el dinero para ese trato.';
 if(G.jfc[T.a].length<T.aj||G.jfc[T.b].length<T.bj)return 'No hay tantas tarjetas para salir de la cárcel.'}
function trade(G,i,t,m){const T=G.trade;
 if(t=='tprop'){if(T&&T.a!==i)return 'Ya hay un trato pendiente; espera a que se resuelva.';const b=m.to|0;if(b===i||!G.players[b]||G.bk[b])return 'Elige con quién hacer el trato.';
  const N={a:i,b,ac:nn(m.ac),ap:ints(m.ap),aj:nn(m.aj),bc:nn(m.bc),bp:ints(m.bp),bj:nn(m.bj),n:(G.tn=(G.tn||0)+1)};
  if(!N.ac&&!N.ap.length&&!N.aj&&!N.bc&&!N.bp.length&&!N.bj)return 'El trato está vacío.';const e=tcheck(G,N);if(e)return e;
  G.trade=N;lg(G,i,'le ofrece un trato a '+pn(G,b));return}
 if(!T)return 'No hay trato pendiente.';
 if(t=='tno'){if(i!==T.a&&i!==T.b)return 'Ese trato no es tuyo.';G.trade=null;lg(G,i,i===T.a?'retiró su trato':'rechazó el trato de '+pn(G,T.a));return}
 if(t=='tyes'){if(i!==T.b)return 'Solo '+pn(G,T.b)+' puede aceptarlo.';const e=tcheck(G,T);if(e){G.trade=null;return e}SX(G).tr++;
  G.cash[T.a]+=T.bc-T.ac;G.cash[T.b]+=T.ac-T.bc;T.ap.forEach(q=>G.own[q]=T.b);T.bp.forEach(q=>G.own[q]=T.a);
  G.jfc[T.b].push(...G.jfc[T.a].splice(0,T.aj));G.jfc[T.a].push(...G.jfc[T.b].splice(0,T.bj));
  G.trade=null;lg(G,T.b,'aceptó el trato con '+pn(G,T.a));settle(G);return}}
// ---- casas, hoteles e hipotecas ----
function manage(G,i,t,q){const s=B[q];if(!s||G.own[q]!==i)return 'Esa propiedad no es tuya.';
 if(t=='mort'||t=='unm'){if(!G.o.mort)return 'En esta sala no hay hipotecas.';
  if(t=='mort'){if(G.mg[q])return 'Ya está hipotecada.';if(s.t=='p'&&GR[s.g].some(j=>G.hs[j]))return 'Primero vende las casas del grupo.';
   G.mg[q]=1;G.cash[i]+=s.p/2;lg(G,i,'hipotecó '+s.n+' y recibe '+$(s.p/2)+' pesos');return}
  if(!G.mg[q])return 'No está hipotecada.';const c=Math.ceil(s.p*.55);if(G.cash[i]<c)return 'Para deshipotecar necesitas '+$(c)+' pesos.';
  G.cash[i]-=c;G.mg[q]=0;lg(G,i,'deshipotecó '+s.n+' ('+$(c)+' pesos)');return}
 if(s.t!='p')return 'Solo se construye en las colonias.';const g=GR[s.g],hc=D.hc[s.g],hs=g.map(j=>G.hs[j]);
 const cap=G.o.hac?6:5,L_=j=>lv(G,j),lvs=g.map(L_),hd=G.hd||(G.hd=Array(NB).fill(0)),HN=EDn(G,RX.hac).toLowerCase();
 const sube=j=>{if(G.hs[j]<5)G.hs[j]++;else hd[j]=1},cu=j=>L_(j)>=5?2*hc:hc,que=j=>L_(j)==6?'puso '+EDn(G,RX.hacU)+' '+HN+' en ':L_(j)==5?'puso hotel en ':'construyó una casa en ';
 if(t=='buildg'){if(!full(G,s.g,i))return 'Necesitas todas las colonias del grupo.';if(g.some(j=>G.mg[j]))return 'Hay una colonia hipotecada en el grupo.';
  const mn=Math.min(...lvs);if(mn>=cap)return cap==6?'Ya tienen '+HN+'.':'Ya tienen hotel.';const L=g.filter(j=>L_(j)==mn),c=L.reduce((a,j)=>a+cu(j),0);if(G.cash[i]<c)return 'Subir todas cuesta '+$(c)+' pesos.';
  G.cash[i]-=c;L.forEach(sube);lg(G,i,que(L[0])+L.map(j=>B[j].n).join(', ')+' ('+$(c)+' pesos)');return}
 if(t=='build'){if(!full(G,s.g,i))return 'Necesitas todas las colonias del grupo.';if(g.some(j=>G.mg[j]))return 'Hay una colonia hipotecada en el grupo.';
  if(L_(q)>=cap)return cap==6?'Ya tiene '+HN+'.':'Ya tiene hotel.';if(L_(q)==5&&Math.min(...lvs)<5)return 'Para la '+HN+' necesitas hotel en todo el grupo.';
  if(G.o.even&&L_(q)>Math.min(...lvs))return 'Construye parejo: primero en las otras del grupo.';
  const c=cu(q);if(G.cash[i]<c)return (L_(q)==5?'La '+HN:'Una casa aquí')+' cuesta '+$(c)+' pesos.';G.cash[i]-=c;sube(q);lg(G,i,que(q)+s.n);return}
 if(!G.hs[q])return 'No tiene casas.';if(G.o.even&&L_(q)<Math.max(...lvs))return 'Vende parejo: primero en las otras del grupo.';
 if(hd[q]){hd[q]=0;G.cash[i]+=hc;lg(G,i,'vendió '+EDn(G,RX.hacL)+' '+HN+' de '+s.n+' ('+$(hc)+' pesos)');return}
 G.hs[q]--;G.cash[i]+=hc/2;lg(G,i,'vendió '+(G.hs[q]==4?'el hotel':'una casa')+' de '+s.n+' ('+$(hc/2)+' pesos)')}
// ---- acciones ----
function act(R,tok,m){const G=R.G,i=R.players.findIndex(p=>p.tok==tok),t=m.t;
 if(G.phase=='orden'){if(i<0||G.bk[i])return 'Ya no estás jugando.';if(t=='quit'){quit(R,i);return}
  if(t!='roll')return 'Primero se tira para ver quién empieza.';if(G.turn!==i)return 'No es tu turno de tirar.';ordRoll(G,i);return}
 if(G.phase!='play')return 'La partida terminó.';if(i<0||G.bk[i])return 'Ya no estás jugando.';
 const e=inner(R,G,i,t,m);if(!e&&G.phase=='play'){settle(G);misChk(G)}return e}
function inner(R,G,i,t,m){const a=G.auc;
 if(t=='bid'){if(!a)return 'No hay subasta.';if(!a.in.includes(i))return 'Ya te retiraste de esta subasta.';const v=m.v|0;
  if(v<=a.bid||v<1)return 'Tienes que ofrecer más de '+$(a.bid)+'.';if(v>G.cash[i])return 'No tienes tanto dinero.';
  a.bid=v;a.hi=i;a.t=Math.max(a.t,Date.now()+AUC_MS*.6);lg(G,i,'ofrece '+$(v)+' pesos');aucCheck(R);return}
 if(t=='apass'){if(!a||!a.in.includes(i))return 'No estás en la subasta.';a.in=a.in.filter(x=>x!==i);lg(G,i,'se retira de la subasta');aucCheck(R);return}
 // en subasta, quien sigue pujando puede juntar dinero (vender casas o hipotecar); el reloj le da tiempo
 if(a&&(t=='sell'||t=='mort')&&a.in.includes(i)&&!G.debts.length){const r=manage(G,i,t,m.sq|0);if(!r)a.t=Math.max(a.t,Date.now()+AUC_MS*.6);return r}
 if(a)return 'Hay una subasta en curso.';
 if(t=='tprop'||t=='tyes'||t=='tno')return trade(G,i,t,m);
 if(t=='quit'){quit(R,i);return}
 const dk=G.debts.length?G.debts[0].k:-1;
 if(t=='build'||t=='buildg'||t=='sell'||t=='mort'||t=='unm'){if(dk!==i&&(dk>=0||G.turn!==i))return 'Solo puedes hacerlo en tu turno o cuando debes dinero.';return manage(G,i,t,m.sq|0)}
 if(t=='loan'){if(!G.o.pre)return 'En esta sala no hay préstamos.';if(dk!==i&&(dk>=0||G.turn!==i))return 'Solo en tu turno o cuando debes dinero.';
  if(G.pr[i])return 'Primero paga el préstamo que tienes.';G.cash[i]+=RX.PRE;G.pr[i]=RX.PREP;lg(G,i,'pidió un préstamo de '+$(RX.PRE)+' pesos (paga '+$(RX.PREP)+' al pasar por la Salida)');return}
 if(t=='paydebt'){if(dk!==i)return 'No debes nada.';const d=G.debts[0];if(G.cash[i]<d.amt)return 'Te faltan '+$(d.amt-G.cash[i])+' pesos.';return}  // settle() paga
 if(t=='broke'){if(dk!==i)return 'Solo si debes y no puedes pagar.';broke(R,i,G.debts[0].to);return}
 if(dk>=0)return 'Primero '+pn(G,dk)+' tiene que pagar lo que debe.';
 if(G.turn!==i)return 'No es tu turno.';
 if(t=='roll'){if(G.st!='roll')return G.st=='buy'?'Primero decide si compras.':G.st=='via'?'Primero decide si viajas.':'Ya tiraste.';roll(R,i);return}
 if(t=='buy'||t=='nobuy'){if(G.st!='buy')return 'No hay nada que comprar.';const q=G.pos[i],s=B[q];
  if(t=='buy'){if(G.cash[i]<s.p)return 'No te alcanza: cuesta '+$(s.p)+' pesos.';G.cash[i]-=s.p;G.own[q]=i;G.st=after(G,i);lg(G,i,'compró '+s.n+' en '+$(s.p)+' pesos');return}
  G.st=after(G,i);if(G.o.auc)aucStart(R,q);else lg(G,i,'no compró '+s.n);return}
 if(t=='bail'||t=='jcard'){if(!G.jail[i]||G.st!='roll')return 'No estás en la cárcel.';
  if(t=='bail'){if(G.cash[i]<BAIL)return 'La fianza cuesta '+$(BAIL)+' pesos.';xfer(G,i,BAIL,-2);lg(G,i,'pagó '+$(BAIL)+' pesos de fianza')}
  else{if(!G.jfc[i].length)return 'No tienes tarjeta para salir.';const d=G.jfc[i].pop();disc(G,d,JF[d]);lg(G,i,'usó su tarjeta para salir de la cárcel')}
  G.jail[i]=0;return}
 if(t=='via'||t=='novia'){if(G.st!='via')return 'Ahora no puedes viajar.';G.vq=0;
  if(t=='novia'){G.st=after(G,i);return}const q=m.sq|0;if(B[q]?.t!='r'||q===G.pos[i])return 'Elige otra ruta.';if(G.cash[i]<RX.VIA)return 'El viaje cuesta '+$(RX.VIA)+' pesos.';
  xfer(G,i,RX.VIA,-2);G.pos[i]=q;lg(G,i,'viajó a '+B[q].n+' por '+$(RX.VIA)+' pesos');G.st='end';land(R,i,{sum:0});G.vq=0;if(G.st!='buy')G.st=after(G,i);return}
 if(t=='end'){if(G.st!='end')return G.st=='roll'?'Primero tira los dados.':G.st=='via'?'Primero decide si viajas.':'Primero decide si compras.';nextTurn(G);return}
 return 'Esa acción no existe.'}
function view(R,tok,me,now){const G=R.G,v=Object.assign({},G,{tLeft:G.tEnd?Math.max(0,G.tEnd-(now||Date.now())):0,dk:{s:G.dk.s.length,c:G.dk.c.length},sh:G.sh||{s:0,c:0},jf:G.jfc.map(x=>x.length)});delete v.jfc;delete v.dp;if(G.mi){const yo=R.players.findIndex(p=>p.tok==tok);v.mi=G.mi.map((x,j)=>j===yo||x.ok||G.phase=='final'?x:{i:-1,ok:0})}
 if(G.auc)v.auc=Object.assign({},G.auc,{left:Math.max(0,G.auc.t-now)});return {G:v,claim:false,pend:false}}
function kick(R,k){quit(R,k)}
// quien sale de la sala abandona; si solo se desconecta, un bot juega por él (server.js botGo)
function tick(R){const G=R.G;if(!G||(G.phase!='play'&&G.phase!='orden'))return;const now=Date.now();let ch=0;
 R.players.forEach((p,k)=>{if(!G.bk[k]&&p.out){quit(R,k);ch=1}});if(ch&&R.poke)R.poke()}
const bot=require('./g_merida_bot.js')({B,GR,D,BAIL});
const W=f=>function(R){U(R&&R.G||R&&R.opts);return f.apply(this,arguments)};
module.exports={id:'merida',name:'Mérida en Venta',min:2,max:6,opts:OPTS,rng:{cash:[500,5000],tl:[0,120]},ops:{ed:Object.keys(D.ED),mapa:Object.keys(D.MAPAS),tema:Object.keys(D.TEMAS)},start,view:W(view),act:W(act),kick:W(kick),tick:W(tick),bot:W(bot),U,reanuda:(R,ms)=>{const G=R.G;if(G&&G.tEnd)G.tEnd+=ms},_:{B,GR,rent,broke}};
