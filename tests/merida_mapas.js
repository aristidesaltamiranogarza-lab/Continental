// Mapas y nombres de Mérida en Venta: cada combinación se arma bien y dos salas con mapas distintos juegan a la vez sin pisarse.  Uso: node tests/merida_mapas.js
const assert=require('assert'),M=require('../g_merida.js'),D=require('../merida_data.js');
global.setTimeout=()=>({});
for(const m in D.MAPAS)for(const t in D.TEMAS){const A=D.armar(m,t),B=A.board,L=A.L;
 assert(B.length%4==0&&B[0].t=='go'&&B[L].t=='jail'&&B[2*L].t=='free'&&B[3*L].t=='gtj',m+' esquinas');
 assert(new Set(B.map(s=>s.n)).size==B.filter(s=>!'sc'.includes(s.t)).length+(B.some(s=>s.t=='s')?1:0)+(B.some(s=>s.t=='c')?1:0),m+'/'+t+' nombres repetidos');
 A.cards.s.concat(A.cards.c).forEach(c=>{if(c.go!=null)assert(B[c.go]&&!/\{n\}/.test(c.t),m+' carta '+c.t)});
 A.GR.forEach((g,i)=>assert(g&&g.length>=2,m+' grupo '+i))}
function sala(n,opts,k){const R={players:Array.from({length:n},(_,i)=>({id:k+i,name:'Bot'+i,tok:k+i,bot:true})),opts};M.start(R);R.pasos=0;return R}
function paso(R){if(R.G.phase=='final'||R.pasos>30000)return false;R.pasos++;let best=null;
 R.players.forEach((p,k)=>{const d=M.bot(R,k);if(d&&(!best||d.ms<best.ms))best={k,d}});if(!best)throw new Error('nadie juega');
 const e=M.act(R,R.players[best.k].tok,best.d.m);if(e)throw new Error(R.opts.mapa+': jugada rechazada: '+e+' '+JSON.stringify(best.d.m));
 const NB=D.MAPAS[R.opts.mapa].t.split(' ').length;R.G.pos.forEach(p=>assert(p>=0&&p<NB,R.opts.mapa+' posición fuera'));return true}
const ms=Object.keys(D.MAPAS),ts=Object.keys(D.TEMAS),res={};
for(let i=0;i<24;i++){const a=sala(2+i%4,{mapa:ms[i%3],tema:ts[i%3],auc:true},'a'),b=sala(3+i%3,{mapa:ms[(i+1)%3],tema:ts[(i+2)%3],mort:true,pot:true},'b');
 while(paso(a)|paso(b));for(const R of [a,b]){const r=res[R.opts.mapa]=res[R.opts.mapa]||{n:0,fin:0,tc:0};r.n++;r.tc+=R.G.tc;if(R.G.phase=='final')r.fin++}}
for(const m in res){const r=res[m];console.log(m+': '+r.fin+'/'+r.n+' terminadas, '+Math.round(r.tc/r.n)+' turnos');assert(r.fin>=r.n-1,m+' sin terminar')}
process.exit(0)
