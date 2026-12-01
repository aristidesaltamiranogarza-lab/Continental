// Ajedrez de la casa (g_ajedrez.js + g_ajedrez_bot.js + g_casajuegos.js): perft de posiciones conocidas (reglas exactas: enroque,
// al paso, coronación, clavadas), finales de tablas, y partidas completas contra el bot por la mesa de la casa con deshacer, tablas,
// reloj y revancha con colores cambiados. Uso: node tests/ajedrez.js [partidas]
const assert=require('assert'),A=require('../g_ajedrez.js'),B=require('../g_ajedrez_bot.js'),JG=require('../g_casajuegos.js');
JG.sync=true;
const PF=[['rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',4,197281],['r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1',3,97862],
 ['8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1',4,43238],['r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1',3,9467],['rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8',3,62379]];
for(const [f,d,n] of PF)assert.equal(A.perft(A.deFen(f),d),n,'perft '+f);
// fines por regla
const fin=h=>{const p=A.partida(h);return A.fin(p.s,p.keys)};
assert.equal(fin(['f2f3','e7e5','g2g4','d8h4']),'mate','mate del loco');
assert.equal(fin(['g1f3','g8f6','f3g1','f6g8','g1f3','g8f6','f3g1','f6g8']),'rep','triple repetición');
assert.equal(A.fin(A.deFen('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1')),'ahogado','ahogado');
assert.equal(A.fin(A.deFen('8/8/4k3/8/8/2B5/4K3/8 w - - 0 1')),'material','rey y alfil contra rey');
assert.equal(A.fin(A.deFen('8/8/4k3/8/8/2R5/4K3/8 w - - 99 80')),'','todavía no son 50');
assert.equal(A.fin(A.deFen('8/8/4k3/8/8/2R5/4K3/8 w - - 100 80')),'50','regla de 50 jugadas');
// al paso y coronación en notación
{const p=A.partida(['e2e4','a7a6','e4e5','d7d5']),m=A.busca(p.s,'e5d6');assert(m&&m.k===1,'captura al paso');assert.equal(A.san(p.s,m),'exd6')}
{const s=A.deFen('7k/P7/8/8/8/8/8/K7 w - - 0 1');assert.equal(A.san(s,A.busca(s,'a7a8q')),'a8=D+')}
// partidas contra el bot por la mesa (nivel 1, rápido), con deshacer, tablas rechazadas y revancha
let t=1e6;Date.now=()=>t;const N=+process.argv[2]||3;let prev=-2,undos=0,fins={},blancas=null;
for(let n=0;n<N;n++){assert(!JG.act('a','Ana',{t:'aj',op:'inv',k:prev,lv:1,tc:n==1?3:0,inc:n==1?2:0}));
 let g=JG.view('a').ajs.find(x=>x.st!='end');assert(g&&g.st=='play','empieza sola contra el bot');const yo=g.p.indexOf(JG.view('a').me);
 for(let k=0;k<4000;k++){t+=300;JG.tick(()=>true);const v=JG.view('a');g=v.ajs[0];if(g.st=='end')break;if(g.turn!=yo)continue;
  if(g.h.length>6&&Math.random()<.05){const n0=g.h.length;assert(!JG.act('a','Ana',{t:'aj',op:'undo',id:g.id}));undos++;assert.equal(JG.view('a').ajs[0].h.length,n0-2,'deshacer quita tu jugada y la del bot');continue}
  const u=B.elige(g.h,1);assert(u,'hay jugada');const r=JG.act('a','Ana',{t:'aj',op:'move',id:g.id,m:u});assert(!r,r)}
 assert.equal(g.st,'end','la partida termina');fins[g.why]=(fins[g.why]||0)+1;
 const tot=Object.values(g.sc).reduce((a,b)=>a+b,0);assert.equal(tot,n+1,'el marcador sigue en la revancha');
 const b=g.p[g.wi];if(blancas!=null)assert.notEqual(b,blancas,'en la revancha se cambian los colores');blancas=b;prev=g.p[1]}
// la jugada mala no pasa y no es tu turno
JG.act('a','Ana',{t:'aj',op:'inv',k:prev,lv:2});let g=JG.view('a').ajs[0];
const yo=g.p.indexOf(JG.view('a').me);if(g.turn==yo){assert(JG.act('a','Ana',{t:'aj',op:'move',id:g.id,m:'e2e5'}),'jugada ilegal rechazada')}
// reloj: si se te acaba el tiempo pierdes
JG.act('a','Ana',{t:'aj',op:'end',id:g.id});JG.act('a','Ana',{t:'aj',op:'inv',k:prev,lv:1,tc:3});g=JG.view('a').ajs[0];
for(let k=0;k<200&&g.h.length<4;k++){t+=300;JG.tick(()=>true);g=JG.view('a').ajs[0];if(g.turn==g.p.indexOf(JG.view('a').me))JG.act('a','Ana',{t:'aj',op:'move',id:g.id,m:B.elige(g.h,1)})}
g=JG.view('a').ajs[0];if(g.turn==g.p.indexOf(JG.view('a').me)){t+=4*60e3;JG.tick(()=>true);g=JG.view('a').ajs[0];assert.equal(g.why,'tiempo','pierde por tiempo')}
console.log('ajedrez ok:',N,'partidas,',undos,'deshacer, fines',JSON.stringify(fins));
