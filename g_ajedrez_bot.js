// g_ajedrez_bot.js — AJB: el bot del ajedrez de la casa (servidor). Búsqueda alfa-beta con profundización iterativa, quiescencia,
// orden por capturas (MVV-LVA), jugadas asesinas e historial; evaluación por material y tablas de casillas, con final que acorrala al rey.
// Niveles: 1 Fácil (ve una jugada y se equivoca a propósito), 2 Medio (3 jugadas), 3 Difícil (hasta ~1 s, profundidad 8).
// Corre en un Worker (g_casajuegos.js) para no frenar al servidor; si no hay Worker, en el mismo hilo con menos tiempo.
const AJR=require('./g_ajedrez.js'),{P,N,B,R,Q,K,V,pseudo,hace,deshace,ilegal,ataca,partida,clave,uci}=AJR;
// tablas de casillas (vistas desde las blancas, fila 8 arriba)
const T={
 1:[0,0,0,0,0,0,0,0,50,50,50,50,50,50,50,50,10,10,20,30,30,20,10,10,5,5,10,25,25,10,5,5,0,0,0,20,20,0,0,0,5,-5,-10,0,0,-10,-5,5,5,10,10,-20,-20,10,10,5,0,0,0,0,0,0,0,0],
 2:[-50,-40,-30,-30,-30,-30,-40,-50,-40,-20,0,0,0,0,-20,-40,-30,0,10,15,15,10,0,-30,-30,5,15,20,20,15,5,-30,-30,0,15,20,20,15,0,-30,-30,5,10,15,15,10,5,-30,-40,-20,0,5,5,0,-20,-40,-50,-40,-30,-30,-30,-30,-40,-50],
 3:[-20,-10,-10,-10,-10,-10,-10,-20,-10,0,0,0,0,0,0,-10,-10,0,5,10,10,5,0,-10,-10,5,5,10,10,5,5,-10,-10,0,10,10,10,10,0,-10,-10,10,10,10,10,10,10,-10,-10,5,0,0,0,0,5,-10,-20,-10,-10,-10,-10,-10,-10,-20],
 4:[0,0,0,0,0,0,0,0,5,10,10,10,10,10,10,5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,0,0,0,5,5,0,0,0],
 5:[-20,-10,-10,-5,-5,-10,-10,-20,-10,0,0,0,0,0,0,-10,-10,0,5,5,5,5,0,-10,-5,0,5,5,5,5,0,-5,0,0,5,5,5,5,0,-5,-10,5,5,5,5,5,0,-10,-10,0,5,0,0,0,0,-10,-20,-10,-10,-5,-5,-10,-10,-20],
 6:[-30,-40,-40,-50,-50,-40,-40,-30,-30,-40,-40,-50,-50,-40,-40,-30,-30,-40,-40,-50,-50,-40,-40,-30,-30,-40,-40,-50,-50,-40,-40,-30,-20,-30,-30,-40,-40,-30,-30,-20,-10,-20,-20,-20,-20,-20,-20,-10,20,20,0,0,0,0,20,20,20,30,10,0,0,10,30,20],
 7:[-50,-40,-30,-20,-20,-30,-40,-50,-30,-20,-10,0,0,-10,-20,-30,-30,-10,20,30,30,20,-10,-30,-30,-10,30,40,40,30,-10,-30,-30,-10,30,40,40,30,-10,-30,-30,-10,20,30,30,20,-10,-30,-30,-30,0,0,0,0,-30,-30,-50,-30,-30,-30,-30,-30,-30,-50]};
// índice en la tabla: blancas leen de abajo hacia arriba, negras en espejo
const IW=sq=>(7-(sq>>3))*8+(sq&7),IB=sq=>sq;
const MATE=100000,INF=1e9;
// evaluación desde el bando que mueve
function evalua(s){const b=s.b;let mg=0,eg=0,npm=0,bw=0,bb=0,pw=0,pb=0;
 for(let i=0;i<64;i++){const v=b[i];if(!v)continue;const a=v>0?v:-v,w=v>0,ix=w?IW(i):IB(i);
  if(a===K){mg+=w?T[6][ix]:-T[6][ix];eg+=w?T[7][ix]:-T[7][ix];continue}
  const sc=V[a]+T[a][ix];if(w){mg+=sc;eg+=sc}else{mg-=sc;eg-=sc}
  if(a!==P)npm+=V[a];else if(w)pw++;else pb++;if(a===B){if(w)bw++;else bb++}}
 const ph=Math.min(1,npm/6200);let e=mg*ph+eg*(1-ph);if(bw>=2)e+=30;if(bb>=2)e-=30;
 // final sin peones del que va perdiendo: llevar su rey a la orilla y acercar el propio (para que sí dé mate)
 if(ph<.35&&Math.abs(e)>350){const fuerte=e>0?0:1,debil=1-fuerte,kd=s.ks[debil],kf=s.ks[fuerte],cd=Math.max(3-(kd&7),(kd&7)-4)+Math.max(3-(kd>>3),(kd>>3)-4),
   dist=Math.abs((kd&7)-(kf&7))+Math.abs((kd>>3)-(kf>>3)),bon=cd*18+(14-dist)*7;e+=fuerte===0?bon:-bon}
 return s.t?-e:e}
// tablas: ¿el bot (quien mueve en g) acepta? solo si va claramente peor
function aceptaTablas(g){const {s}=partida(g.h);return evalua(s)<-150}
// busca la jugada de la posición s. o: {prof, ms, ruido, keys (veces que salió cada posición), rnd}
function busca(s,o){const t0=Date.now(),ms=o.ms||1e9,prof=o.prof||64,rnd=o.rnd||Math.random;let nodos=0,corta=false;
 const killer=[],hist=new Int32Array(4096);
 const orden=(L,ply,pv)=>{const k=killer[ply]||[];for(const m of L){let sc=0;if(m.x)sc=1e6+V[m.x<0?-m.x:m.x]*10-V[Math.abs(s.b[m.f])]/10;else if(m.pr)sc=9e5;else if(k[0]&&k[0].f===m.f&&k[0].t===m.t)sc=8e5;else if(k[1]&&k[1].f===m.f&&k[1].t===m.t)sc=7e5;else sc=hist[m.f*64+m.t];
   if(m.pr)sc+=V[m.pr]*10;if(pv&&pv.f===m.f&&pv.t===m.t&&pv.pr===m.pr)sc=2e9;m.o=sc}L.sort((a,b)=>b.o-a.o);return L};
 const tiempo=()=>{if((++nodos&1023)===0&&Date.now()-t0>ms)corta=true;return corta};
 function qs(a,be,ply){if(tiempo())return 0;const st=evalua(s);if(st>=be)return st;if(st>a)a=st;if(ply>40)return st;
  for(const m of orden(pseudo(s,true),ply)){const u=hace(s,m);if(ilegal(s)){deshace(s,m,u);continue}const sc=-qs(-be,-a,ply+1);deshace(s,m,u);if(corta)return 0;if(sc>=be)return sc;if(sc>a)a=sc}
  return a}
 function ab(d,a,be,ply){if(d<=0)return qs(a,be,ply);if(tiempo())return 0;if(s.h>=100)return 0;
  const jq=ataca(s.b,s.ks[s.t],s.t?1:-1);if(jq&&ply<24)d++;let legal=0,best=-INF;
  for(const m of orden(pseudo(s,false),ply)){const u=hace(s,m);if(ilegal(s)){deshace(s,m,u);continue}legal++;
   const sc=-ab(d-1,-be,-a,ply+1);deshace(s,m,u);if(corta)return 0;
   if(sc>best)best=sc;if(sc>a)a=sc;if(a>=be){if(!m.x){const k=killer[ply]=killer[ply]||[];if(!k[0]||k[0].f!==m.f||k[0].t!==m.t){k[1]=k[0];k[0]=m}hist[m.f*64+m.t]+=d*d}break}}
  if(!legal)return jq?-MATE+ply:0;return best}
 // raíz: cada jugada con su puntaje; la que repetiría la posición vale 0 (tablas) — bueno si va perdiendo, malo si va ganando
 const raiz=[];for(const m of pseudo(s,false)){const u=hace(s,m);if(!ilegal(s)){const k=o.keys?(o.keys.get(clave(s))||0):0;raiz.push({m,rep:k>=2?2:k>=1?1:0})}deshace(s,m,u)}
 if(!raiz.length)return null;if(raiz.length===1)return raiz[0].m;
 const ruido=o.ruido||0;raiz.forEach(r=>{r.n=ruido?(rnd()*2-1)*ruido:0});
 let mejor=raiz[0].m,pv=null;
 for(let d=1;d<=prof;d++){let a=-INF,bestD=null,bestSc=-INF;orden(raiz.map(r=>r.m),0,pv);raiz.sort((x,y)=>y.m.o-x.m.o);
  for(const r of raiz){const m=r.m,u=hace(s,m);let sc;
   if(r.rep===2)sc=0;else sc=-ab(d-1,-INF,ruido?INF:-a,1);deshace(s,m,u);if(corta)break;
   if(r.rep===1&&sc>50)sc-=80;sc+=r.n;if(sc>bestSc){bestSc=sc;bestD=m}if(sc>a)a=sc}
  if(corta){if(bestD&&bestSc>-INF&&d>1&&bestD===raiz[0].m)mejor=bestD;break}
  mejor=pv=bestD;if(bestSc>MATE-100)break;if(Date.now()-t0>ms*.55)break}
 return mejor}
// la jugada del bot para la partida h (UCI) con nivel lv; ms: tope de tiempo
const NIV={1:{prof:1,ruido:170,ms:200},2:{prof:3,ruido:22,ms:500},3:{prof:8,ruido:0,ms:1000}};
function elige(h,lv,ms){const {s,keys}=partida(h),o=Object.assign({},NIV[lv]||NIV[2],{keys});if(ms)o.ms=Math.min(o.ms,ms);
 // un poco de variedad en las primeras jugadas también en Difícil
 if(lv>=3&&h.length<8)o.ruido=12;
 // en el final, sin titubeos (para que sí remate)
 if(lv===2&&s.b.filter(v=>v&&v!==K&&v!==-K).length<=6){o.ruido=4;o.prof=5}
 // en Fácil, de vez en cuando una jugada cualquiera
 if(lv===1&&Math.random()<.12){const L=AJR.legales(s);return L.length?uci(L[Math.random()*L.length|0]):null}
 const m=busca(s,o);return m?uci(m):null}
module.exports={elige,busca,evalua,aceptaTablas,NIV};
// en un Worker: recibe {id,h,lv,ms} y contesta {id,u}
try{const wt=require('worker_threads');if(!wt.isMainThread&&wt.workerData==='aj')wt.parentPort.on('message',j=>{let u=null;try{u=elige(j.h,j.lv,j.ms)}catch(e){}wt.parentPort.postMessage({id:j.id,u})})}catch(e){}
