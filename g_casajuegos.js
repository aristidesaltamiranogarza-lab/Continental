// Conecta 4, Backgammon y Ajedrez sueltos en la Casa 3D (sin salas): usa las mismas reglas que el cuarto del Continental (c4 y bg de g_continental.js).
// Los que andan en la casa son los "jugadores" de una sala de mentiras (LB); cada quien conserva su número mientras no se vaya.
// Contra bot: inv con k=-2 le da a esa persona su propio bot (acepta solo y juega desde tick: en Backgammon una ficha a la vez y luego "Listo").
// Ausentes: con la pestaña minimizada el navegador deja de preguntar y la casa te suelta a los 8 s, pero tus partidas te esperan AUSENTE ms;
// pasado RECLAMA el rival puede cobrar la partida (op 'claim').
const CONT=require('./g_continental.js'),AJR=require('./g_ajedrez.js'),AJB=require('./g_ajedrez_bot.js'),BGR=require('./g_c4bg.js').R,BGB=require('./g_bg_bot.js'),C4B=require('./g_c4_bot.js'),{BOTN}=require('./bots_nombres.js');
const LB={G:{players:[],c4s:[],bgs:[],ajs:[]},players:[]},slot={},BOT_MS=750,BOT_PRIMERO=1500,C4_MS=1100,AUSENTE=15*60e3,RECLAMA=45e3;
function k(id,name,bot){let i=slot[id];if(i==null){i=slot[id]=LB.players.length;LB.players.push({out:0,aw:0,bot:!!bot});LB.G.players.push({name})}
 LB.players[i].out=0;LB.players[i].aw=0;LB.G.players[i].name=name;return i}
function botDe(id){const b='bot:'+id;return k(b,slot[b]!=null?LB.G.players[slot[b]].name:BOTN[Math.random()*BOTN.length|0],1)}
// Ajedrez (g_ajedrez.js): mesa(R,i,m,acepta) con el bot que decide si acepta tablas
const AJ=(R,i,m)=>AJR.mesa(R,i,m,AJB.aceptaTablas);
function act(id,name,m){const i=k(id,name);m=m||{};const t=m.t;if(t!='c4'&&t!='bg'&&t!='aj')return;const F=t=='aj'?AJ:CONT[t];
 if(m.op=='claim'){const g=LB.G[t+'s'].find(x=>x.st=='play'&&x.p.includes(i));if(!g)return;const me=g.p.indexOf(i),o=LB.players[g.p[1-me]];
  if(!o.aw||Date.now()-o.aw<RECLAMA)return 'Tu rival sigue aquí.';if(t=='bg'){g.st='end';g.w=me;g.x=1;g.why='se fue';g.left=[];g.mv=[];g.mv2=[];g.sc=Object.assign({},g.sc);g.sc[i]=(g.sc[i]||0)+1}else if(t=='aj'){g.st='end';g.w=me;g.why='se fue';g.dr=g.un=-1;g.sc=Object.assign({},g.sc);g.sc[i]=(g.sc[i]||0)+1}else{g.st='end';g.w=me;g.why='se fue'}return}
 if(m.op=='inv'&&m.k==-2)m=Object.assign({},m,{k:botDe(id)});
 const r=F(LB,i,m);if(r||m.op!='inv'||!LB.players[m.k]||!LB.players[m.k].bot)return r;
 const g=LB.G[t+'s'].find(x=>x.st=='inv'&&x.p[0]==i&&x.p[1]==m.k);if(g)F(LB,m.k,{op:'acc',id:g.id})}
// Ajedrez: el bot piensa en un Worker (no frena al servidor); con JG.sync (pruebas) o sin Worker, aquí mismo con menos tiempo.
// Espera al menos AJ_MIN para que su jugada no aparezca de golpe.
const AJ_MIN=850;let W=null,wn=0;const wq=new Map();
function worker(){if(W!==null||module.exports.sync)return W||null;try{const {Worker}=require('worker_threads');W=new Worker(__dirname+'/g_ajedrez_bot.js',{workerData:'aj'});
 W.on('message',r=>{const j=wq.get(r.id);wq.delete(r.id);if(j)j(r.u)});W.on('error',e=>{console.error('[ajedrez bot]',e);W=false;wq.forEach(f=>f(null));wq.clear()});W.unref()}catch(e){W=false}return W||null}
function ajBots(now){for(const g of LB.G.ajs){if(g.st!='play')continue;AJR.vigila(g,now);if(g.st!='play')continue;const b=g.p[g.turn];if(!LB.players[b].bot)continue;
 const tk=g.id+'.'+g.h.length+'.'+g.h.slice(-2).join();if(g.tk!==tk){g.tk=tk;g.bt=now;g.bu=undefined;g.bw=0;continue}
 if(g.bu===undefined&&!g.bw){const w=worker();if(w){g.bw=1;const id=++wn;wq.set(id,u=>{if(g.tk===tk){g.bu=u;g.bw=0}});w.postMessage({id,h:g.h.slice(),lv:g.lv})}else g.bu=AJB.elige(g.h,g.lv,350)}
 if(g.bu===undefined||now-g.bt<AJ_MIN)continue;const u=g.bu;g.bu=undefined;
 if(u)AJ(LB,b,{op:'move',id:g.id,m:u});else{const L=AJR.legales(AJR.partida(g.h).s);if(L.length)AJ(LB,b,{op:'move',id:g.id,m:AJR.uci(L[0])})}}}
// el bot espera un poco al empezar su turno y luego mueve (Backgammon: una ficha cada BOT_MS y al final "Listo"); sin jugadas el turno pasa solo
function bots(){const now=Date.now();ajBots(now);
 for(const g of LB.G.bgs){if(g.st!='play')continue;BGR.bgAuto(LB,g,now);if(g.st!='play')continue;const b=g.p[g.turn];if(!LB.players[b].bot)continue;
  if(g.tk!==g.rn+'.'+g.turn){g.tk=g.rn+'.'+g.turn;g.bt=now+BOT_PRIMERO-BOT_MS;continue}if(now-g.bt<BOT_MS)continue;g.bt=now;
  if(!g.mv.length&&!g.tm.length)continue;const m=g.mv.length&&g.left.length?BGB.pick(g,g.turn):null;CONT.bg(LB,b,m?{op:'move',id:g.id,from:m[0],die:m[1]}:{op:'ok',id:g.id})}
 for(const g of LB.G.c4s){if(g.st!='play')continue;const b=g.p[g.turn];if(!LB.players[b].bot)continue;
  const tk=g.last+'.'+g.turn;if(g.tk!==tk){g.tk=tk;g.bt=now;continue}if(now-g.bt<C4_MS)continue;CONT.c4(LB,b,{op:'drop',id:g.id,c:C4B.pick(g,g.turn)})}}
// alive: ids que siguen en la casa; al que lleva AUSENTE fuera se le acaban sus partidas
function tick(alive){const now=Date.now();for(const id in slot){const i=slot[id],P=LB.players[i];if(P.out)continue;
 if(alive(P.bot?id.slice(4):id)){P.aw=0;continue}if(!P.aw)P.aw=now;if(now-P.aw<AUSENTE)continue;P.out=1;
 LB.G.c4s=LB.G.c4s.filter(x=>!x.p.includes(i));LB.G.bgs=LB.G.bgs.filter(x=>!x.p.includes(i));LB.G.ajs=LB.G.ajs.filter(x=>!x.p.includes(i))}bots()}
// aw: 0 aquí, 1 se fue hace poco, 2 ya se puede reclamar
function view(id){const G=LB.G,now=Date.now();return {me:slot[id]??-1,pl:G.players.map((p,i)=>{const P=LB.players[i];return {k:i,n:p.name,out:P.out,bot:P.bot,aw:P.aw?(now-P.aw>RECLAMA?2:1):0}}).filter(p=>!p.out),c4s:G.c4s,bgs:G.bgs,ajs:G.ajs.map(g=>Object.assign({},g,{ck:AJR.reloj(g,now),tk:undefined,bt:undefined,bu:undefined,bw:undefined}))}}
module.exports={act,tick,view,sync:false};
