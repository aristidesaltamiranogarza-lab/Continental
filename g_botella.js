// La Botella: de 2 a 10 alrededor de la mesa; quien tiene el turno gira la botella y a quien apunte pierde una vida (G.vid).
// Sin vidas queda fuera (G.out[k]=1; 2 si se levantó). Quien perdió gira la siguiente; gana el último con vidas.
// Etapas (G.st): wait (el del turno gira) · spin (la botella gira G.sp.dur ms) · res (se ve quién perdió). El destino lo decide el servidor
// al girar (G.sp.to) y el cliente solo anima hasta ese asiento. Tiempos en el servidor (G.t0, G.at), igual que g_ruleta.js.
const cr=require('crypto'),IDLE_MS=25000,OFF_MS=35000,RES_MS=2600,SPD=[0,2400,1500,900];
// opciones: n lugares (los bots llenan) · vidas · vel de bots
const OPTS={n:6,vidas:2,vel:2},RNG={n:[2,10],vidas:[1,3],vel:[1,3]};
const {BOTN,avDe}=require('./bots_nombres.js');
const vivos=G=>G.players.map((_,k)=>k).filter(k=>!G.out[k]),pn=(G,k)=>G.players[k].name;
const lg=(G,t)=>{G.log.push({t,n:G.ln=(G.ln||0)+1});if(G.log.length>30)G.log.shift()};
function start(R){const o=Object.assign({},OPTS,R.opts),want=Math.max(R.players.length,Math.min(10,o.n));
 for(const nm of BOTN){if(R.players.length>=want)break;if(R.players.some(p=>p.name==nm))continue;
  R.players.push({tok:cr.randomBytes(12).toString('hex'),id:cr.randomBytes(4).toString('hex'),name:nm,av:avDe(nm),seen:Date.now(),bot:true})}
 const n=R.players.length,t0=cr.randomInt(n);
 R.G={phase:'play',round:0,tc:0,turn:t0,players:R.players.map(p=>({id:p.id,name:p.name,bot:!!p.bot})),o,
  vid:Array(n).fill(o.vidas),out:Array(n).fill(0),perd:Array(n).fill(0),st:'wait',sp:null,spn:0,t0:Date.now(),at:0,log:[],win:null};
 lg(R.G,'Empieza '+pn(R.G,t0)+'.');arm(R)}
function sigVivo(G,k){const n=G.players.length;for(let i=0;i<=n;i++){const j=(k+i)%n;if(!G.out[j])return j}return k}
function timed(G,st,ms){G.st=st;G.t0=Date.now();G.at=G.t0+ms;G.tc++}
function final(G){const L=vivos(G);if(L.length>1)return false;G.phase='final';G.win=L.length?L[0]:null;G.st='end';G.at=0;G.tc++;
 if(G.win!=null)lg(G,pn(G,G.win)+' gana.');return true}
// gira: el destino es al azar entre los que siguen en juego (puede tocarle a quien gira)
function gira(G,k,f){const L=vivos(G),to=L[cr.randomInt(L.length)],fz=Math.max(.3,Math.min(1,+f||.7));
 G.sp={n:++G.spn,k,to,dur:Math.round(2600+fz*1800+Math.random()*600),v:2+Math.round(fz*3)+cr.randomInt(2),ts:Date.now()};
 lg(G,pn(G,k)+' gira la botella.');timed(G,'spin',G.sp.dur)}
function advance(G){
 if(G.st=='spin'){const to=G.sp.to;G.vid[to]=Math.max(0,G.vid[to]-1);G.perd[to]++;lg(G,'Le tocó a '+pn(G,to)+'.');
  if(!G.vid[to]){G.out[to]=1;lg(G,pn(G,to)+' queda fuera.')}timed(G,'res',G.vid[to]?RES_MS:RES_MS+900);return}
 if(G.st!='res')return;if(final(G))return;G.round++;
 G.turn=sigVivo(G,G.sp.to);G.st='wait';G.at=0;G.t0=Date.now();G.tc++}
function act(R,tok,m){const G=R.G,i=R.players.findIndex(p=>p.tok==tok);
 if(G.phase!='play')return 'La partida terminó.';if(i<0||G.out[i])return i>=0?'Ya quedaste fuera: solo puedes mirar.':'No estás jugando.';
 if(m.t!='spin')return 'Esa acción no existe.';if(G.turn!==i)return 'No es tu turno.';if(G.st!='wait')return 'La botella ya está girando.';
 gira(G,i,m.f);arm(R)}
// ---- reloj (como g_ruleta.js) ----
function step(R){const G=R.G;let n=0;while(G&&G.phase=='play'&&G.at&&Date.now()>=G.at&&n++<5){G.at=0;advance(G)}arm(R)}
function reanuda(R,ms){const G=R.G;if(!G)return;if(G.t0)G.t0+=ms;if(G.at)G.at+=ms;if(G.sp)G.sp.ts+=ms;arm(R)}
function arm(R){const G=R.G;clearTimeout(R.btT);if(!G||G.phase!='play')return;let at=G.at;
 if(!at&&!R.players[G.turn].bot)at=G.t0+IDLE_MS;if(!at)return;
 R.btT=setTimeout(()=>{if(R.G!==G||R.pz)return;step(R);if(R.poke)R.poke()},Math.max(0,at-Date.now())+30);if(R.btT.unref)R.btT.unref()}
function auto(R,k){const G=R.G,p=R.players[k];if(!G||G.phase!='play'||!p||p.out||G.out[k]||G.turn!==k||G.st!='wait')return false;
 if(p.bot||p.away)return true;const now=Date.now();return now-p.seen>OFF_MS||now-G.t0>=IDLE_MS}
function tick(R){const G=R.G;if(!G||G.phase!='play'||!R.poke)return;if(G.at&&Date.now()>=G.at+500){step(R);R.poke()}else if(!R.bt&&!R.players[G.turn].bot&&auto(R,G.turn))R.poke()}
function kick(R,k){const G=R.G;if(!G||G.phase!='play'||G.out[k])return;G.out[k]=2;G.vid[k]=0;lg(G,pn(G,k)+' se levantó de la mesa.');
 if(G.st=='spin'&&G.sp&&G.sp.to===k){const L=vivos(G);if(L.length)G.sp.to=L[cr.randomInt(L.length)]}
 if(final(G))return;if(G.turn===k&&G.st=='wait'){G.turn=sigVivo(G,k);G.t0=Date.now();G.tc++}arm(R)}
function bot(R,k){const G=R.G;if(!auto(R,k))return null;const hum=!R.players[k].bot;
 return {m:{t:'spin',f:.4+Math.random()*.6},ms:hum?400:Math.round(SPD[G.o.vel||2]*(.7+Math.random()*.6))}}
function view(R,tok,me,now){const G=R.G,v=Object.assign({},G);v.el=now-G.t0;v.left=G.at?Math.max(0,G.at-now):0;
 if(G.sp)v.sp=Object.assign({},G.sp,{ago:now-G.sp.ts});v.auto=R.players.map((p,k)=>!p.bot&&auto(R,k));return {G:v,claim:false,pend:false}}
module.exports={id:'botella',name:'La Botella',min:1,max:10,opts:OPTS,rng:RNG,start,view,act,kick,tick,auto,reanuda,bot,botn:BOTN};
