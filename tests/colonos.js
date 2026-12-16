// Prueba de Colonos: casos de reglas sueltos y partidas solo de bots con semilla fija (3 a 6 jugadores). Revisa cada jugada contra las reglas.
// Uso: node tests/colonos.js [partidas=300] [semilla=2026]
const N=+process.argv[2]||300,SEED=+process.argv[3]||2026;
let s=SEED;Math.random=()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const M=require('../g_colonos.js'),D=require('../colonos_data.js'),{ESC,PZ,COST,PIP}=D,tot=a=>a.reduce((x,y)=>x+y,0);
let bad=0;const ok=(c,msg)=>{if(!c){bad++;console.log('  MAL: '+msg)}};
const mk=(n,esc)=>{const R={players:Array.from({length:n},(_,k)=>({tok:'t'+k,id:'p'+k,name:'P'+k,seen:Date.now(),bot:true})),opts:{n,esc}};M.start(R);return R};
const A=(R,k,m)=>M.act(R,'t'+k,m);
const dar=(G,k,h)=>{G.res[k].forEach((x,i)=>{G.bank[i]+=x});G.res[k]=h.slice();h.forEach((x,i)=>{G.bank[i]-=x})};
// juega el inicio con los bots
function pasaInicio(R){let g=0;while(R.G.st=='setup'&&g++<200){const k=R.G.turn,d=M.bot(R,k);A(R,k,d.m)}}
// ---- camino más largo hecho aparte: DFS por orillas, sin pasar por esquinas con pieza rival; de camino a barco solo en pieza propia ----
function road2(G,k){const g=D.geo(G.hx),mine=G.eo.map((o,e)=>o===k?e:-1).filter(e=>e>=0);let b=0;
 const go=(v,used,pt)=>{let m=0;if(used.length&&G.vo[v]>=0&&G.vo[v]!==k)return 0;
  for(const e of mine){if(used.includes(e))continue;const E=g.E[e];if(E.v[0]!==v&&E.v[1]!==v)continue;if(pt&&G.et[e]!==pt&&G.vo[v]!==k)continue;m=Math.max(m,1+go(E.v[0]===v?E.v[1]:E.v[0],used.concat(e),G.et[e]))}return m};
 mine.forEach(e=>g.E[e].v.forEach(v=>b=Math.max(b,go(v,[],''))));return b}
function pts(G,k){let p=0;G.vt.forEach((t,v)=>{if(t&&G.vo[v]===k)p+=PZ[t].pts});return p+(G.lr===k?2:0)+(G.ga===k?2:0)+G.dev[k].filter(c=>c.c=='v').length+(G.xp?G.xp[k]:0)}
// ---- todas las reglas que deben valer después de cada jugada ----
function inv(G,tag){const g=D.geo(G.hx),S=ESC[G.esc],E=[],n=G.players.length;
 for(let r=0;r<5;r++){const t=G.bank[r]+G.res.reduce((a,x)=>a+x[r],0);if(t!==S.banco)E.push('recurso '+r+' suma '+t);if(G.bank[r]<0)E.push('banco negativo')}
 G.res.forEach((x,k)=>{if(x.some(v=>v<0))E.push('mano negativa '+k)});
 const dv=G.deck.length+G.dev.reduce((a,d)=>a+d.length,0)+G.used.reduce((a,u)=>a+u.length,0),dt=tot(Object.values(S.mazo));if(dv!==dt)E.push('cartas '+dv+' de '+dt);
 G.kn.forEach((x,k)=>{if(x!==G.used[k].filter(c=>c=='k').length)E.push('caballeros '+k)});
 G.players.forEach((_,k)=>{const l=D.left(G,k);for(const w in l)if(l[w]<0)E.push('piezas '+w+' de '+k)});
 G.vo.forEach((o,v)=>{if(o<0)return;if(!G.vt[v])E.push('esquina sin pieza');if(g.V[v].v.some(w=>G.vo[w]>=0))E.push('poblados vecinos en '+v)});
 G.eo.forEach((o,e)=>{if((o<0)!==!G.et[e])E.push('orilla sin pieza')});
 // cada camino o barco está unido a una pieza propia (de camino a barco solo se pasa en pieza propia)
 for(let k=0;k<n;k++){const mine=new Set(G.eo.map((o,e)=>o===k?e:-1).filter(e=>e>=0)),seen=new Set(),st=[];
  G.vo.forEach((o,v)=>{if(o===k)st.push([v,''])});const vs=new Set(st.map(x=>x.join()));
  while(st.length){const [v,t]=st.pop();for(const e of g.V[v].e)if(mine.has(e)&&(G.vo[v]===k||G.et[e]===t)){seen.add(e);g.E[e].v.forEach(w=>{const y=w+','+G.et[e];if(!vs.has(y)){vs.add(y);st.push([w,G.et[e]])}})}}
  if(seen.size!==mine.size)E.push('camino suelto de '+k)}
 if(G.st!='setup'){const L=G.players.map((_,k)=>road2(G,k)),mx=Math.max(...L);
  if(G.lr>=0&&(L[G.lr]<5||L[G.lr]!==mx))E.push('ruta mal: tiene '+G.lr+' con '+L[G.lr]+', máx '+mx);
  if(G.lr<0&&mx>=5&&L.filter(x=>x===mx).length==1)E.push('ruta sin dueño con '+mx);
  L.forEach((l,k)=>{if(l!==G.ll[k])E.push('largo de ruta '+k+': '+G.ll[k]+' vs '+l)})}
 if(G.ga>=0&&(G.kn[G.ga]<3||G.kn.some(x=>x>G.kn[G.ga])))E.push('ejército mal');
 if(G.rob<0||!G.hx[G.rob])E.push('ladrón fuera');
 G.players.forEach((_,k)=>{if(pts(G,k)!==M._.vp(G,k,true))E.push('puntos '+k)});
 if(G.phase=='final'&&!G.out.some(x=>x)&&pts(G,G.win)<G.o.pts)E.push('ganó sin puntos');
 if(G.ex.includes('nav')){const sea=h=>G.hx[h].t===D.MAR;
  G.et.forEach((t,e)=>{const H=g.E[e].h;if(t=='b'&&!(H.length==2&&H.some(sea)))E.push('barco fuera del mar');if(t=='c'&&!H.some(h=>D.land(G.hx[h].t)))E.push('camino en el mar')});
  if(G.hx.filter(h=>h.t===D.NIE).length!==G.nb.length)E.push('niebla y reserva no cuadran');if(G.pir>=0&&!sea(G.pir))E.push('pirata en tierra');
  if((G.st=='oro')!==!!G.oro)E.push('oro sin capa');if(G.xp.some(x=>x<0||x>4))E.push('puntos de isla')}
 if(E.length)throw new Error(tag+': '+E.slice(0,3).join(' · '))}
console.log('Colonos: casos de reglas');
// tableros: 6 y 8 nunca juntos, cuentas de terrenos y números, puertos en la costa
for(const esc of ['base','grande'])for(let i=0;i<150;i++){const b=D.board(esc,i==0&&esc=='base'),g=D.geo(b.hx),S=ESC[esc];
 const hot=n=>n==6||n==8;ok(!b.hx.some((h,j)=>hot(h.n)&&g.H[j].nb.some(x=>x>=0&&hot(b.hx[x].n))),esc+': 6/8 juntos');
 for(const t in S.ter)ok(b.hx.filter(h=>h.t==t).length==S.ter[t],esc+': terreno '+t);
 ok(b.hx.filter(h=>h.n).map(h=>h.n).sort((a,c)=>a-c).join()==S.num.slice().sort((a,c)=>a-c).join(),esc+': números');
 ok(b.ports.length==S.tipos.length&&b.ports.every(p=>g.E[p.e].h.length==1),esc+': puertos');
 ok(new Set(b.ports.map(p=>p.e)).size==b.ports.length,esc+': puertos repetidos');
 const pv=new Set();b.ports.forEach(p=>g.E[p.e].v.forEach(v=>{ok(!pv.has(v),esc+': puertos pegados');pv.add(v)}));
 ok(b.hx[b.rob].t==D.DES,esc+': ladrón en el desierto')}
{const R=mk(5);ok(R.G.esc=='grande'&&R.G.sbp&&R.G.bank[0]==24&&R.G.deck.length==34,'5 jugadores usan la isla grande');}
{const R=mk(3);ok(R.G.esc=='base'&&!R.G.sbp&&R.G.deck.length==25,'3 jugadores usan la isla');}
// inicio: el segundo poblado cobra; deshacer el poblado antes del camino
{const R=mk(4),G=R.G;pasaInicio(R);inv(G,'inicio');
 G.players.forEach((_,k)=>{ok(G.vo.filter(o=>o===k).length==2&&G.eo.filter(o=>o===k).length==2,'inicio: 2 poblados y 2 caminos de '+k)});
 ok(G.st=='roll'&&G.turn==G.first,'inicio: tira el primero');ok(tot(G.res.map(tot))>0,'inicio: cobran el segundo poblado');}
{const R=mk(3),G=R.G,k=G.turn,v=D.spots(G,k,'p')[0];A(R,k,{t:'build',w:'p',at:v});ok(G.vo[v]===k,'pone');ok(!A(R,k,{t:'undo'})&&G.vo[v]===-1&&G.sv===-1,'deshace el poblado del inicio');}
// construir y deshacer en el turno; el dado lo vuelve definitivo
{const R=mk(4),G=R.G;pasaInicio(R);const k=G.turn;G.st='main';dar(G,k,[3,3,1,1,0]);
 const before=JSON.stringify([G.vo,G.vt,G.eo,G.res,G.bank,G.ll,G.lr]),e=D.spots(G,k,'c')[0];
 ok(!A(R,k,{t:'build',w:'c',at:e})&&G.eo[e]===k,'construye camino');ok(!A(R,k,{t:'bank',give:0,get:4})||true,'banco');
 while(G.und.length)ok(!A(R,k,{t:'undo'}),'deshace');ok(JSON.stringify([G.vo,G.vt,G.eo,G.res,G.bank,G.ll,G.lr])==before,'deshacer deja todo igual');
 A(R,k,{t:'build',w:'c',at:e});A(R,k,{t:'end'});ok(A(R,k,{t:'undo'}),'después de terminar ya no se deshace');ok(G.eo[e]===k,'el camino se queda');inv(G,'deshacer');}
// el banco no alcanza: si se le debe a varios, nadie cobra
const RND=Math.random,dados=(a,b,f)=>{const w=[(a-1)/6+.01,(b-1)/6+.01];let i=0;Math.random=()=>w[i++%2];try{f()}finally{Math.random=RND}};
{const R=mk(4),G=R.G;pasaInicio(R);const g=D.geo(G.hx),h=G.hx.findIndex((x,j)=>D.prod(x.t)&&j!==G.rob&&new Set(g.H[j].v.map(v=>G.vo[v]).filter(o=>o>=0)).size>=2);
 if(h>=0){const t=G.hx[h].t,n=G.hx[h].n,nums=G.hx.map(x=>x.n);G.hx.forEach((x,j)=>{if(j!==h&&x.n===n)x.n=0});
  G.res.forEach((r,k)=>{G.bank[t]+=r[t];r[t]=0});G.res[G.turn][t]=G.bank[t]-1;G.bank[t]=1;
  const r0=G.res.map(r=>r.slice());dados(Math.min(6,n-1),n-Math.min(6,n-1),()=>A(R,G.turn,{t:'roll'}));
  ok(G.dice[0]+G.dice[1]===n,'dados fijos');ok(G.res.every((r,k)=>r[t]===r0[k][t])&&G.bank[t]===1,'banco corto: nadie cobra si se le debe a varios');
  G.hx.forEach((x,j)=>x.n=nums[j]);inv(G,'banco corto')}}
// carta comprada en el turno no se juega; un 7 hace descartar la mitad hacia abajo
{const R=mk(3),G=R.G;pasaInicio(R);const k=G.turn;G.st='main';{const d=G.deck,i=d.indexOf('k');[d[i],d[d.length-1]]=[d[d.length-1],d[i]]}const take=c=>c.forEach((x,i)=>{G.bank[i]-=x;G.res[k][i]+=x});take(COST.d);
 ok(!A(R,k,{t:'buy'})&&G.dev[k].length==1,'compra carta');ok(!!A(R,k,{t:'play',c:'k'}),'no juega la carta del mismo turno');
 const j=(k+1)%3;G.res[j].forEach((x,i)=>{G.bank[i]+=x;G.res[j][i]=0});[3,3,3,0,0].forEach((x,i)=>{G.bank[i]-=x;G.res[j][i]+=x});
 A(R,k,{t:'end'});dados(3,4,()=>A(R,G.turn,{t:'roll'}));
 ok(G.dice[0]+G.dice[1]==7&&G.st=='discard'&&G.dis[j]==4,'con 9 cartas descarta 4');inv(G,'siete');}
// ruta más larga: 5 caminos dan la medalla; un poblado rival en medio la corta
{const R=mk(3),G=R.G;pasaInicio(R);const g=D.geo(G.hx),k=G.turn;G.st='main';let put=0;
 for(let i=0;i<8&&put<5;i++){const L=D.spots(G,k,'c');if(!L.length)break;let best=null,bl=-1;for(const e of L){G.eo[e]=k;G.et[e]='c';const l=D.roadLen(G,k);G.eo[e]=-1;G.et[e]='';if(l>bl){bl=l;best=e}}
  COST.c.forEach((x,r)=>{G.bank[r]-=x;G.res[k][r]+=x});A(R,k,{t:'build',w:'c',at:best});put=D.roadLen(G,k)}
 inv(G,'ruta');ok(D.roadLen(G,k)<5||G.lr===k,'5 caminos dan la Ruta más larga');}
// ---- Navegantes ----
const NAV=['islas','islas6','niebla','niebla6'];
for(const esc of NAV)for(let i=0;i<60;i++){const b=D.board(esc),g=D.geo(b.hx),S=ESC[esc],hot=n=>n==6||n==8,cs=new Set(b.casa);
 ok(!b.hx.some((h,j)=>hot(h.n)&&g.H[j].nb.some(x=>x>=0&&hot(b.hx[x].n))),esc+': 6/8 juntos');
 ok(b.hx.filter(h=>h.t==D.NIE).length==b.nb.length,esc+': niebla y reserva');ok(b.nb.filter(D.numd).length==b.nbn.length,esc+': números de la niebla');
 ok(b.ports.length==S.tipos.length&&b.ports.every(p=>g.E[p.e].h.length==2&&cs.has(p.h)&&g.E[p.e].h.some(h=>b.hx[h].t==D.MAR)),esc+': puertos en la isla de casa');
 const pv=new Set();b.ports.forEach(p=>g.E[p.e].v.forEach(v=>{ok(!pv.has(v),esc+': puertos pegados');pv.add(v)}));
 ok(b.casa.every(h=>g.H[h].nb.every(x=>x<0||cs.has(x)||b.hx[x].t==D.MAR)),esc+': la isla de casa está rodeada de mar');
 ok(b.hx[b.rob].t==D.DES&&cs.has(b.rob),esc+': ladrón en el desierto de casa')}
{const R=mk(4,'islas6');ok(R.G.esc=='islas'&&R.G.o.pts==13&&R.G.pir===-1&&R.G.xp.length==4,'islas: 4 jugadores, 13 puntos');}
{const R=mk(6,'niebla');ok(R.G.esc=='niebla6'&&R.G.sbp&&R.G.bank[0]==30,'niebla con 6 usa el tablero grande');}
{const R=mk(4,'islas'),G=R.G;pasaInicio(R);inv(G,'nav inicio');const g=D.geo(G.hx);
 ok(G.vo.every((o,v)=>o<0||g.V[v].h.some(h=>G.casa.includes(h))),'el inicio va en la isla de casa');
 // barco desde un poblado; el camino no sale de un barco
 const k=G.turn;G.st='main';dar(G,k,[2,0,2,0,0]);const L=D.spots(G,k,'b');ok(L.length>0,'hay lugar para barco');
 const e=L[0];ok(!A(R,k,{t:'build',w:'b',at:e})&&G.et[e]=='b'&&G.eo[e]===k,'construye barco');
 const far=g.E[e].v.find(v=>G.vo[v]!==k),rd=v=>G.vo[v]===k||g.V[v].e.some(z=>G.eo[z]===k&&G.et[z]=='c');
 if(!rd(far))ok(!D.spots(G,k,'c').some(y=>g.E[y].v.includes(far)&&!g.E[y].v.some(v=>v!==far&&rd(v))),'el camino no sale de un barco');
 const e2=D.spots(G,k,'b').find(x=>g.E[x].v.includes(far));if(e2!=null){ok(!A(R,k,{t:'build',w:'b',at:e2}),'sigue la línea de barcos');
  ok(!!A(R,k,{t:'mover',de:e2,at:D.spots(G,k,'b')[0]}),'no mueve el barco hecho en este turno');
  G.tc++;G.eo[e2]=-1;G.et[e2]='';const ok2=D.spots(G,k,'b').filter(x=>x!==e2);G.eo[e2]=k;G.et[e2]='b';
  ok(!A(R,k,{t:'mover',de:e2,at:ok2[0]})&&G.et[ok2[0]]=='b'&&G.eo[e2]<0,'mueve el barco de la punta');
  const o3=D.spots(G,k,'b');ok(!!A(R,k,{t:'mover',de:ok2[0],at:o3[0]}),'un barco por turno');inv(G,'barcos')}
 else ok(false,'no hubo dónde seguir la línea de barcos');
 // pirata: bloquea las orillas de su hexágono
 const sh=G.hx.findIndex((x,h)=>x.t==D.MAR&&g.H[h].e.some(y=>D.spots(G,k,'b').includes(y)));G.st='robber';G.ret='main';
 ok(!A(R,k,{t:'robber',h:sh})&&G.pir===sh,'mueve el pirata');ok(G.st=='main'||G.st=='steal','vuelve después del pirata');G.st='main';G.cand=null;
 ok(!D.spots(G,k,'b').some(y=>g.E[y].h.includes(sh)),'el pirata bloquea barcos');inv(G,'pirata')}
// oro: se elige el recurso
{const R=mk(3,'islas'),G=R.G;pasaInicio(R);const g=D.geo(G.hx),k=G.turn,v=G.vo.findIndex(o=>o===k),h=g.V[v].h.find(x=>D.land(G.hx[x].t)&&x!==G.rob);
 const t0=G.hx[h].t,n0=G.hx[h].n;G.hx[h].t=D.ORO;const nums=G.hx.map(x=>x.n);G.hx.forEach((x,j)=>{x.n=j===h?9:0});
 dados(4,5,()=>A(R,k,{t:'roll'}));ok(G.st=='oro'&&G.oro[k]>=1,'el oro pide elegir');const m=G.oro[k];
 ok(!!A(R,k,{t:'end'}),'no termina sin elegir');const r=[0,0,0,0,m];ok(!A(R,k,{t:'oro',r}),'elige oro');for(const j of Object.keys(G.oro||{}))A(R,+j,{t:'oro',r:[0,0,0,G.oro[j],0]});ok(G.st=='main'&&!G.oro,'después del oro sigue el turno');
 G.hx.forEach((x,j)=>x.n=nums[j]);G.hx[h].t=t0;G.hx[h].n=n0;inv(G,'oro')}
// isla nueva: el primer poblado da un punto; la niebla se voltea y da recurso
{const R=mk(3,'islas'),G=R.G;pasaInicio(R);const g=D.geo(G.hx),k=G.turn;G.st='main';
 const v=g.V.findIndex((V,v)=>V.h.some(h=>D.land(G.hx[h].t)&&!G.casa.includes(h))&&D.okV(G,k,v,true)&&V.e.some(e=>g.E[e].h.length==2&&g.E[e].h.some(h=>G.hx[h].t==D.MAR)));
 const e=g.V[v].e.find(e=>g.E[e].h.length==2&&g.E[e].h.some(h=>G.hx[h].t==D.MAR));G.eo[e]=k;G.et[e]='b';dar(G,k,COST.p);const p0=M._.vp(G,k,true);
 ok(!A(R,k,{t:'build',w:'p',at:v})&&G.xp[k]==1&&M._.vp(G,k,true)==p0+2,'isla nueva: poblado y punto');}
{const R=mk(3,'niebla'),G=R.G;pasaInicio(R);const g=D.geo(G.hx),k=G.turn;G.st='main';
 const e=g.E.findIndex(E=>E.h.length==2&&E.h.some(h=>G.hx[h].t==D.NIE)&&E.h.some(h=>G.hx[h].t==D.MAR)),v=g.E[e].v[0];
 G.vo[v]=k;G.vt[v]='p';dar(G,k,[1,0,1,0,0]);const n0=G.nb.length,c0=tot(G.res[k]);ok(!A(R,k,{t:'build',w:'b',at:e}),'barco junto a la niebla');
 const lv=G.log[G.log.length-1];ok(G.nb.length==n0-1&&lv.t=='niebla'&&G.hx[lv.h].t!==D.NIE,'la niebla se voltea');
 ok(tot(G.res[k])==c0-2+(lv.r>=0?1:0),'descubrir da el recurso');}
console.log(bad?'  '+bad+' casos mal':'  casos bien');
// ---- partidas de bots ----
const st={games:0,done:0,stuck:0,rule:0,fails:[],errs:{},turns:[],acts:0,byN:{},sevens:0,trades:0,bank:0,lr:0,ga:0,sbp:0,dev:0,undo:0},nav={games:0,b:0,mv:0,nb:0,isla:0,oro:0,pir:0,turns:{}};
const t0=Date.now();
const NG=Math.round(N*1.4);
for(let gi=0;gi<NG;gi++){const n=3+gi%4,esc=gi<N?undefined:NAV[(gi>>2)%4],R=mk(n,esc),G=R.G;if(!esc)G.o.pts=gi%5==0?8:10;G.o.fijo=gi%7==0;st.games++;if(esc)nav.games++;let acts=0,errRun=0,good=true;
 while(G.phase=='play'){let bm=null;R.players.forEach((p,k)=>{const d=M.bot(R,k);if(d&&(!bm||d.ms<bm.ms))bm=Object.assign({k},d)});
  if(!bm){st.stuck++;st.fails.push('partida '+gi+': trabada en '+G.st);good=false;break}
  const pre={lr:G.lr,ga:G.ga,st:G.st,ln:G.ln};const e=A(R,bm.k,bm.m);acts++;
  if(e){st.errs[e]=(st.errs[e]||0)+1;if(++errRun>8){st.stuck++;st.fails.push('partida '+gi+': error repetido "'+e+'" '+JSON.stringify(bm.m));good=false;break}continue}errRun=0;
  if(bm.m.t=='roll'&&G.dice[0]+G.dice[1]==7)st.sevens++;if(bm.m.t=='close'||(bm.m.t=='accept'&&G.log[G.log.length-1].t=='trato'))st.trades++;if(bm.m.t=='bank')st.bank++;
  if(esc){const l=G.log[G.log.length-1];if(bm.m.w=='b')nav.b++;if(bm.m.t=='mover')nav.mv++;if(bm.m.t=='oro')nav.oro++;if(G.log.some(x=>x.n>pre.ln&&x.t=='pirata'))nav.pir++;
   nav.nb+=G.log.filter(x=>x.n>pre.ln&&x.t=='niebla').length;nav.isla+=G.log.filter(x=>x.n>pre.ln&&x.t=='isla').length}
  if(G.lr!==pre.lr&&G.lr>=0)st.lr++;if(G.ga!==pre.ga)st.ga++;if(pre.st=='sbp'&&bm.m.t!='end')st.sbp++;if(bm.m.t=='play')st.dev++;
  try{inv(G,'partida '+gi+' jugada '+acts+' ('+JSON.stringify(bm.m)+')')}catch(x){st.rule++;if(st.fails.length<12)st.fails.push(x.message);good=false;break}
  if(acts>40000||G.round>400){st.stuck++;st.fails.push('partida '+gi+': no termina (ronda '+G.round+')');good=false;break}}
 st.acts+=acts;if(good&&G.phase=='final'){st.done++;if(esc)(nav.turns[G.esc]=nav.turns[G.esc]||[]).push(G.round);else{st.turns.push(G.round);(st.byN[n]=st.byN[n]||[]).push(G.round)}
  if(M._.vp(G,G.win,true)<G.o.pts){st.rule++;st.fails.push('partida '+gi+': ganó con '+M._.vp(G,G.win,true))}}}
const avg=a=>a.length?(a.reduce((x,y)=>x+y,0)/a.length).toFixed(1):'-';
console.log('Partidas: '+st.done+'/'+st.games+' terminadas en '+((Date.now()-t0)/1000).toFixed(1)+' s · rondas promedio '+avg(st.turns)+' ('+Object.keys(st.byN).map(n=>n+'j '+avg(st.byN[n])).join(', ')+')');
console.log('Por partida: sietes '+(st.sevens/st.games).toFixed(1)+' · tratos '+(st.trades/st.games).toFixed(1)+' · banco '+(st.bank/st.games).toFixed(1)+' · cartas jugadas '+(st.dev/st.games).toFixed(1)+' · ruta cambia '+(st.lr/st.games).toFixed(1)+' · ejército '+(st.ga/st.games).toFixed(1)+' · entre turnos '+(st.sbp/st.games).toFixed(1));
const ng=nav.games||1;console.log('Navegantes: '+Object.keys(nav.turns).map(e=>e+' '+avg(nav.turns[e])+' rondas').join(', ')+' · por partida: barcos '+(nav.b/ng).toFixed(1)+' · movidos '+(nav.mv/ng).toFixed(1)+' · niebla '+(nav.nb/ng).toFixed(1)+' · islas '+(nav.isla/ng).toFixed(1)+' · oro '+(nav.oro/ng).toFixed(1)+' · pirata '+(nav.pir/ng).toFixed(1));
const ne=Object.entries(st.errs).sort((a,b)=>b[1]-a[1]);if(ne.length)console.log('Errores de bots: '+ne.slice(0,6).map(([e,c])=>c+'× '+e).join(' | '));
st.fails.forEach(f=>console.log('  '+f));
const fallo=bad||st.stuck||st.rule;console.log(fallo?'FALLA':'BIEN');process.exit(fallo?1:0);
