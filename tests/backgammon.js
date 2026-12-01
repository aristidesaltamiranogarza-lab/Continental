// Backgammon de la casa (g_c4bg.js + g_casajuegos.js): partidas completas contra el bot con Deshacer y Listo, revancha con marcador,
// y que una ausencia corta (pestaña minimizada) no borre la partida. Uso: node tests/backgammon.js [partidas]
const assert=require('assert'),JG=require('../g_casajuegos.js'),BGB=require('../g_bg_bot.js');
let t=1e6;Date.now=()=>t;const N=+process.argv[2]||5;let undos=0,id=0,prev=null;
for(let n=0;n<N;n++){
 if(prev)JG.act('a','Ana',{t:'bg',op:'inv',k:prev});else JG.act('a','Ana',{t:'bg',op:'inv',k:-2});
 let g=JG.view('a').bgs[0];assert(g&&g.st=='play','empieza sola contra el bot');assert(g.ab&&g.ab[0]!==g.ab[1],'tirada inicial sin empate');
 for(let k=0;k<30000;k++){t+=400;JG.tick(()=>true);const v=JG.view('a');g=v.bgs[0];if(g.st=='end')break;const me=g.p.indexOf(v.me);if(g.turn!=me)continue;
  if(g.tm.length&&(!g.left.length||!g.mv.length)){if(Math.random()<.2){const a=JSON.stringify([g.pts,g.bar,g.off]),n0=g.tm.length;JG.act('a','Ana',{t:'bg',op:'undo',id:g.id});undos++;
    const h=JG.view('a').bgs[0];assert(h.tm.length==n0-1,'deshacer quita una jugada');assert(JSON.stringify([h.pts,h.bar,h.off])!==a,'deshacer regresa la ficha')}
   else assert(!JG.act('a','Ana',{t:'bg',op:'ok',id:g.id}),'listo');continue}
  if(!g.mv.length||!g.left.length)continue;const m=BGB.pick(g,me),r=JG.act('a','Ana',{t:'bg',op:'move',id:g.id,from:m[0],die:m[1]});assert(!r,r)}
 assert(g.st=='end','la partida termina');const tot=Object.values(g.sc).reduce((a,b)=>a+b,0);assert(tot>n,'el marcador sigue en la revancha');prev=g.p[1]}
// minimizar un minuto: la partida sigue; el rival ve "fuera" y puede cobrarla
JG.act('a','Ana',{t:'bg',op:'inv',k:-2});t+=1000;JG.tick(id=>id!='a');t+=60e3;JG.tick(id=>id!='a');assert.equal(JG.view('a').bgs.length,1,'la ausencia corta no borra la partida');
t+=16*60e3;JG.tick(id=>id!='a');assert.equal(JG.view('x').bgs.length,0,'la ausencia larga sí');
console.log('backgammon ok:',N,'partidas,',undos,'deshacer');
