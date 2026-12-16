// Colonos: Navegantes. Barcos, pirata, oro, islas y niebla como módulo de g_colonos.js (ganchos de MODS; solo corre con ex:['nav']). Escenarios en colonos_data.js.
// Estado extra: G.pir hexágono del pirata (-1 fuera) · G.casa isla de casa · G.nb/G.nbn reserva de la niebla (el cliente solo ve cuántas) ·
// G.oro {k:n} oro por elegir (capa G.st 'oro', todos a la vez) · G.nv {tc,bt,mv} barcos hechos y movido en este turno · G.xp puntos por islas.
// Acciones: {t:'build',w:'b',at} barco · {t:'mover',de,at} barco de la punta abierta · {t:'robber',h} con h en el mar mueve el pirata · {t:'oro',r:[5]}.
// Registro: niebla {h,ter,num,r} · isla {at} · pirata {h} · mueve {de,at} · oro {r}.
module.exports=(X,B)=>{const {D,geo,tot,has,add,sub,vp,lg,foto,sinDeshacer,updLR,steal,back,actor}=X,{COST,MAR,ORO,NIE}=D,{vScore,bestOf,meta,peso}=B._;
const nv=G=>{if(!G.nv||G.nv.tc!==G.tc)G.nv={tc:G.tc,bt:[],mv:false};return G.nv};
const mio=(G,k,e)=>G.eo[e]===k&&G.et[e]=='b';
// islas: tierra unida (sin mar ni niebla). Nueva: ninguna otra pieza tuya la toca
function isla(G,hs){const g=geo(G),seen=new Set(),st=hs.filter(h=>D.land(G.hx[h].t));st.forEach(h=>seen.add(h));
 while(st.length){const h=st.pop();g.H[h].nb.forEach(b=>{if(b>=0&&!seen.has(b)&&D.land(G.hx[b].t)){seen.add(b);st.push(b)}})}return seen}
function nueva(G,k,v){const g=geo(G),I=isla(G,g.V[v].h);if(!I.size)return false;
 for(let w=0;w<G.vo.length;w++)if(w!==v&&G.vo[w]===k&&g.V[w].h.some(h=>I.has(h)))return false;return true}
// niebla: un camino o barco que la toca la voltea; quien la descubre gana 1 de ese terreno
function voltea(G,k,e){geo(G).E[e].h.forEach(h=>{const x=G.hx[h];if(x.t!==NIE||!G.nb.length)return;x.t=G.nb.pop();x.n=D.numd(x.t)&&G.nbn.length?G.nbn.pop():0;
 let r=-1;if(D.prod(x.t)&&G.bank[x.t]>0){r=x.t;G.bank[r]--;G.res[k][r]++}sinDeshacer(G);lg(G,k,'niebla',{h,ter:x.t,num:x.n,r})})}
// barco que se puede mover: tuyo, no hecho en este turno, lejos del pirata y en una punta abierta (sin pieza tuya ni otro barco tuyo)
function abierto(G,k,e){const g=geo(G),E=g.E[e];if(!E||!mio(G,k,e)||nv(G).bt.includes(e)||E.h.includes(G.pir))return false;
 return E.v.some(v=>G.vo[v]!==k&&!g.V[v].e.some(x=>x!==e&&mio(G,k,x)))}
function destinos(G,k,e){const L=[];G.eo[e]=-1;G.et[e]='';geo(G).E.forEach((_,x)=>{if(x!==e&&D.okB(G,k,x))L.push(x)});G.eo[e]=k;G.et[e]='b';return L}
const M={id:'nav'};
M.inicio=(G,b)=>{Object.assign(G,{pir:-1,casa:b.casa||null,nb:b.nb||[],nbn:b.nbn||[],xp:G.players.map(()=>0),oro:null,nv:null})};
// oro: 1 (2 con ciudad) del recurso que elijas; se elige después de la cosecha
M.prod=(G,s)=>{const g=geo(G);let o=null;G.hx.forEach((x,h)=>{if(x.t!==ORO||x.n!==s||h===G.rob)return;
 g.H[h].v.forEach(v=>{const k=G.vo[v];if(k>=0&&!G.out[k]){o=o||{};o[k]=(o[k]||0)+(G.vt[v]=='u'?2:1)}})});G.oro=o};
M.tras=G=>{if(!G.oro)return;if(!tot(G.bank)){G.oro=null;return}G.st='oro'};
M.construido=(G,k,w,at)=>{if(w=='b')nv(G).bt.push(at);if(w=='c'||w=='b')voltea(G,k,at);
 if(w=='p'&&nueva(G,k,at)){G.xp[k]++;lg(G,k,'isla',{at})}};
M.act=(G,i,t,m)=>{
 if(t=='oro'){if(G.st!='oro'||!G.oro||G.oro[i]==null)return 'No tienes oro por elegir.';
  const r=Array.isArray(m.r)&&m.r.length==5&&m.r.every(x=>Number.isInteger(x)&&x>=0)?m.r.slice():null,n=Math.min(G.oro[i],tot(G.bank));
  if(!r||tot(r)!==n)return 'Elige '+n+' recurso'+(n==1?'':'s')+'.';if(!has(G.bank,r))return 'El banco no tiene esos recursos.';
  sub(G.bank,r);add(G.res[i],r);G.stats.prod[i]+=n;G.got=G.got||{};G.got[i]=(G.got[i]||[0,0,0,0,0]).map((x,j)=>x+r[j]);lg(G,i,'oro',{r});
  delete G.oro[i];if(!Object.keys(G.oro).length){G.oro=null;G.st='main'}return null}
 if(t=='robber'&&G.st=='robber'&&actor(G)===i&&G.hx[m.h]&&G.hx[m.h].t===MAR){if(m.h===G.pir)return 'El pirata tiene que cambiar de lugar.';
  G.pir=m.h;lg(G,i,'pirata',{h:m.h});const g=geo(G),c=[...new Set(g.H[m.h].e.filter(e=>G.et[e]=='b').map(e=>G.eo[e]).filter(o=>o!==i&&!G.out[o]&&tot(G.res[o])>0))];
  if(c.length==1)steal(G,i,c[0]);if(c.length<2){back(G);return null}G.cand=c;G.st='steal';return null}
 if(t=='mover'){if(actor(G)!==i)return 'No es tu turno.';if(G.st!='main')return 'Solo en tu turno, después de tirar.';const N=nv(G);
  if(N.mv)return 'Ya moviste un barco en este turno.';if(!abierto(G,i,m.de))return 'Ese barco no se puede mover.';
  if(!destinos(G,i,m.de).includes(m.at))return 'Ahí no puede ir el barco.';
  foto(G,i);G.eo[m.de]=-1;G.et[m.de]='';G.eo[m.at]=i;G.et[m.at]='b';N.mv=true;lg(G,i,'mueve',{de:m.de,at:m.at});updLR(G);voltea(G,i,m.at);return null}};
// ---- bot: explora por mar hacia islas nuevas y niebla ----
// campo: lo que vale llegar a cada esquina por mar (esquina de isla nueva o junto a la niebla), decae 0.8 por orilla
const CF=new WeakMap();
function campo(G,k){const key=G.ln+':'+k+':'+G.pir,c=CF.get(G);if(c&&c.key===key)return c.b;const g=geo(G),b=new Float64Array(g.V.length);
 g.V.forEach((V,v)=>{let s=0;if(G.vo[v]<0&&D.okV(G,k,v,true)&&nueva(G,k,v))s=vScore(G,k,v)+6;if(V.h.some(h=>G.hx[h].t===NIE))s=Math.max(s,5);b[v]=s});
 const E=g.E.filter((E,e)=>E.h.length==2&&E.h.some(h=>G.hx[h].t===MAR)&&!E.h.includes(G.pir)&&(G.eo[e]<0||mio(G,k,e)));
 for(let it=0,ch=1;it<24&&ch;it++){ch=0;E.forEach(({v:[a,c]})=>{if(.8*b[c]>b[a]+1e-9){b[a]=.8*b[c];ch=1}if(.8*b[a]>b[c]+1e-9){b[c]=.8*b[a];ch=1}})}
 CF.set(G,{key,b});return b}
const valE=(G,k,e)=>{const b=campo(G,k),E=geo(G).E[e];return Math.max(b[E.v[0]],b[E.v[1]])};
const shipPick=(G,k,L)=>bestOf(L,e=>valE(G,k,e));
M.meta=(G,k,C)=>{const lf=D.left(G,k),nv0=D.spots(G,k,'p').filter(v=>nueva(G,k,v));
 if(nv0.length){const at=bestOf(nv0,v=>vScore(G,k,v)).x;C.forEach(c=>{if(c.w=='p'){c.v=4.8;c.at=at}});return}
 if(!(lf.b>0)||!(lf.p>0))return;const L=D.spots(G,k,'b');if(!L.length)return;
 const sp=shipPick(G,k,L);if(sp&&sp.s>.8&&(sp.s>5||!C.some(c=>c.w=='p')))C.push({w:'b',v:2.4+Math.min(1.8,sp.s/4),e:sp.x})};
function oroPick(G,k,R){const n=Math.min(G.oro[k],tot(G.bank)),g0=meta(G,k,R),need=g0?COST[g0.w]:[0,0,0,1,1],r=G.res[k].slice(),bk=G.bank.slice(),w=peso(G),d=[0,0,0,0,0];
 for(let i=0;i<n;i++){const b=bestOf([0,1,2,3,4].filter(j=>bk[j]>0),j=>(need[j]>r[j]?10:0)+w[j]-r[j]*.3);d[b.x]++;r[b.x]++;bk[b.x]--}return d}
function pirPick(G,k){const g=geo(G),L=G.hx.map((x,h)=>h).filter(h=>G.hx[h].t===MAR&&h!==G.pir);
 const b=bestOf(L,h=>g.H[h].e.reduce((s,e)=>{if(G.et[e]!='b')return s;const o=G.eo[e];return s+(o===k?-3:1+vp(G,o,false)/G.o.pts+(tot(G.res[o])?.5:0))},0));
 return b&&b.s>=5?b.x:null}
function movePick(G,k){if(nv(G).mv)return null;let best=null;
 G.et.forEach((t,e)=>{if(t!='b'||!abierto(G,k,e))return;const cur=valE(G,k,e),L=destinos(G,k,e);
  const p=shipPick(G,k,L);if(p&&p.s>cur+1.5&&(!best||p.s-cur>best.g))best={de:e,at:p.x,g:p.s-cur}});return best}
M.bot=(R,k,ms)=>{const G=R.G;
 if(G.st=='oro')return G.oro&&G.oro[k]!=null?{m:{t:'oro',r:oroPick(G,k,R)},ms:ms(900)}:null;
 if(actor(G)!==k)return undefined;
 if(G.st=='robber'){const h=pirPick(G,k);return h!=null?{m:{t:'robber',h},ms:ms(1000)}:undefined}
 if(G.st=='main'&&!G.offers.length){const mv=movePick(G,k);if(mv)return {m:{t:'mover',de:mv.de,at:mv.at},ms:ms(900)}}};
M._={nueva,abierto,destinos,isla,voltea};
return M};
