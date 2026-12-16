// Colonos: datos y reglas de lugar, iguales en servidor (require) y cliente (window.COLD). Reglas clásicas de la isla de 5 recursos.
// El tablero es una lista de hexágonos {q,r,t,n}: así un escenario (o una expansión con mar, oro o varias islas) es solo datos.
// Hexágonos de punta arriba en coordenadas axiales (q,r), y hacia abajo. Orilla k: normal a 60·k° (0 este, 1 sureste... 5 noreste).
// Esquina c a 60·c−30°; la orilla k une las esquinas k y k+1. Terreno t: 0 bosque · 1 cerro · 2 pasto · 3 campo · 4 monte · 5 desierto · 6 mar · 7 oro · 8 niebla (tapado).
(function(root,f){const D=f();if(typeof module!=='undefined'&&module.exports)module.exports=D;else root.COLD=D})(this,function(){
const RES=['madera','ladrillo','lana','trigo','mineral'],TER=['bosque','cerro','pasto','campo','monte','desierto','mar','oro','niebla'];
const DES=5,MAR=6,ORO=7,NIE=8,DIR=[[1,0],[0,1],[-1,1],[-1,0],[0,-1],[1,-1]],SQ3=Math.sqrt(3);
// costos [madera, ladrillo, lana, trigo, mineral]: c camino · p poblado · u ciudad · d carta de desarrollo
const COST={c:[1,1,0,0,0],p:[1,1,1,1,0],u:[0,0,0,2,3],d:[0,0,1,1,1],b:[1,0,1,0,0]};   // b barco (Navegantes)
// piezas: en 'o' orilla o 'e' esquina, cuántas tiene cada quien, puntos; sobre: pieza que reemplaza. Una expansión agrega aquí (barco...)
const PZ={c:{nm:'camino',en:'o',max:15,pts:0},p:{nm:'poblado',en:'e',max:5,pts:1},u:{nm:'ciudad',en:'e',max:4,pts:2,sobre:'p'},b:{nm:'barco',en:'o',max:15,pts:0,mar:1}};
// cartas de desarrollo: k caballero · v punto · c construir caminos · a abundancia · m monopolio
const DEV={k:{nm:'Caballero'},v:{nm:'Punto'},c:{nm:'Construir caminos'},a:{nm:'Abundancia'},m:{nm:'Monopolio'}};
const PIP=n=>n?6-Math.abs(7-n):0,hot=n=>n==6||n==8,numd=t=>t<5||t==ORO;
// ---- formas ----
const radio=R=>{const L=[];for(let r=-R;r<=R;r++)for(let q=-R;q<=R;q++)if(Math.abs(q+r)<=R)L.push([q,r]);return L};
const filas30=()=>{const L=[];for(let r=-3;r<=3;r++)for(let q=Math.max(-3,-3-r);q<=Math.min(2,2-r);q++)L.push([q,r]);return L};
// mapa de Navegantes: filas de letras, las impares corridas media casilla a la derecha. ~ mar · C isla de casa · L islas · ? niebla · . nada
const mapa=rows=>{const L=[];rows.forEach((s,r)=>{for(let c=0;c<s.length;c++)if(s[c]!='.')L.push([c-((r-(r&1))/2),r-(rows.length>>1),s[c]])});
 const mx=L.reduce((a,[q,r])=>a+q+r/2,0)/L.length,d=Math.round(mx);return L.map(([q,r,c])=>[q-d,r,c])};
// ---- escenarios: forma, terrenos (cuántos de cada t), fichas de número, puertos (hex, orilla) y sus tipos (-1 = 3:1), banco y mazo ----
// fijo: tablero para la primera partida [q,r,t,n] y tipos de puerto en el mismo orden
const ESC={
 base:{nm:'Isla',jug:[3,4],forma:radio(2),ter:{0:4,1:3,2:4,3:4,4:3,5:1},
  num:[2,3,3,4,4,5,5,6,6,8,8,9,9,10,10,11,11,12],
  puertos:[[0,-2,4],[2,-2,5],[2,-1,0],[2,0,1],[0,2,1],[-1,2,2],[-2,2,3],[-2,0,3],[-1,-1,4]],tipos:[-1,-1,-1,-1,0,1,2,3,4],
  banco:19,mazo:{k:14,v:5,c:2,a:2,m:2},
  fijo:{hx:[[0,-2,2,6],[1,-2,0,5],[2,-2,1,10],[-1,-1,3,9],[0,-1,4,3],[1,-1,0,11],[2,-1,3,8],[-2,0,1,4],[-1,0,2,10],[0,0,5,0],
   [1,0,4,4],[2,0,0,9],[-2,1,0,8],[-1,1,2,11],[0,1,3,2],[1,1,1,3],[-2,2,4,5],[-1,2,2,12],[0,2,3,6]],tipos:[-1,1,-1,4,-1,2,-1,0,3]}},
 grande:{nm:'Isla grande',jug:[5,6],forma:filas30(),ter:{0:6,1:5,2:6,3:6,4:5,5:2},
  num:[2,2,3,3,3,4,4,4,5,5,5,6,6,6,8,8,8,9,9,9,10,10,10,11,11,11,12,12],
  puertos:11,tipos:[-1,-1,-1,-1,-1,0,1,2,3,4,2],banco:24,mazo:{k:20,v:5,c:3,a:3,m:3},sbp:true},
 // Navegantes (ex nav): ter terrenos de la isla de casa · ter2 de las islas · nb reserva de la niebla y nbn sus números · par: el mismo para otro número de jugadores
 islas:{nm:'Islas nuevas',ex:['nav'],jug:[3,4],par:'islas6',pts:13,
  mapa:mapa(['~~~~~~~~~~~~~','~CCC~~~LL~~~~','~CCCC~~~L~~L~','~CCCCC~~~~LL~','~CCCC~~LL~~L~','~CCC~~~L~~~~~','~~~~~~~~~~~~~']),
  ter:{0:4,1:3,2:4,3:4,4:3,5:1},ter2:{0:2,1:2,2:1,3:1,4:2,7:2},
  num:[2,3,3,4,4,5,5,6,6,8,8,9,9,10,10,11,11,12,2,3,4,5,6,8,9,10,11,12],
  puertos:9,tipos:[-1,-1,-1,-1,0,1,2,3,4],banco:24,mazo:{k:14,v:5,c:2,a:2,m:2}},
 islas6:{nm:'Islas nuevas',ex:['nav'],jug:[5,6],par:'islas',pts:14,sbp:true,
  mapa:mapa(['~~~~~~~~~~~~~~~','~CCCC~~~LL~~~~~','~CCCCC~~~L~~LL~','~CCCCCC~~~~~L~~','~CCCCCC~~LL~~~~','~CCCCC~~~L~~LL~','~CCCC~~~~~~~~L~','~~~~~~~~~~~~~~~']),
  ter:{0:6,1:5,2:6,3:6,4:5,5:2},ter2:{0:2,1:2,2:2,3:2,4:2,7:2},
  num:[2,2,3,3,3,4,4,4,5,5,5,6,6,6,8,8,8,9,9,9,10,10,10,11,11,11,12,12,2,3,4,5,6,8,9,10,11,12,5,9],
  puertos:11,tipos:[-1,-1,-1,-1,-1,0,1,2,3,4,2],banco:30,mazo:{k:20,v:5,c:3,a:3,m:3}},
 niebla:{nm:'Niebla',ex:['nav'],jug:[3,4],par:'niebla6',pts:12,
  mapa:mapa(['~~~~~~~~~~~~~','~CCC~~?????~~','~CCCC~~?????~','~CCCCC~?????~','~CCCC~~?????~','~CCC~~?????~~','~~~~~~~~~~~~~']),
  ter:{0:4,1:3,2:4,3:4,4:3,5:1},num:[2,3,3,4,4,5,5,6,6,8,8,9,9,10,10,11,11,12],
  nb:{6:9,0:3,1:2,2:3,3:3,4:3,7:2},nbn:[2,3,3,4,4,5,5,6,8,9,9,10,10,11,11,12],
  puertos:9,tipos:[-1,-1,-1,-1,0,1,2,3,4],banco:24,mazo:{k:14,v:5,c:2,a:2,m:2}},
 niebla6:{nm:'Niebla',ex:['nav'],jug:[5,6],par:'niebla',pts:13,sbp:true,
  mapa:mapa(['~~~~~~~~~~~~~~~','~CCCC~~???????~','~CCCCC~~??????~','~CCCCCC~??????~','~CCCCCC~~?????~','~CCCCC~???????~','~CCCC~~???????~','~~~~~~~~~~~~~~~']),
  ter:{0:6,1:5,2:6,3:6,4:5,5:2},num:[2,2,3,3,3,4,4,4,5,5,5,6,6,6,8,8,8,9,9,9,10,10,10,11,11,11,12,12],
  nb:{6:12,0:5,1:4,2:5,3:4,4:4,7:3,5:1},nbn:[2,3,3,3,4,4,4,5,5,5,6,6,6,8,8,9,9,9,10,10,10,11,11,11,12],
  puertos:11,tipos:[-1,-1,-1,-1,-1,0,1,2,3,4,2],banco:30,mazo:{k:20,v:5,c:3,a:3,m:3}}};   // sbp: fase de construcción entre turnos (5–6)
const mazo=esc=>{const d=[],m=ESC[esc].mazo;for(const c in m)for(let i=0;i<m[c];i++)d.push(c);return d};
function shuf(a,rnd){rnd=rnd||Math.random;for(let i=a.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
// ---- geometría desde la lista de hexágonos: H (v esquinas, e orillas, nb vecinos), V (h, v vecinas, e), E (v, h), coast ----
const GEO={},GW=new WeakMap();   // GW: por arreglo (el tablero no cambia de forma; la niebla solo cambia t)
function geo(hx){const w=GW.get(hx);if(w)return w;const key=hx.map(h=>h.q+','+h.r).join(';');if(GEO[key]){GW.set(hx,GEO[key]);return GEO[key]}
 const idx={},H=[],V=[],E=[],vk={},ek={};hx.forEach((h,i)=>idx[h.q+','+h.r]=i);
 const vid=(x,y)=>{const k=Math.round(x*100)+','+Math.round(y*100);if(vk[k]==null){vk[k]=V.length;V.push({x:+x.toFixed(3),y:+y.toFixed(3),h:[],v:[],e:[]})}return vk[k]};
 hx.forEach(({q,r},i)=>{const x=SQ3*(q+r/2),y=1.5*r,h={q,r,x:+x.toFixed(3),y,v:[],e:[],nb:DIR.map(([a,b])=>idx[(q+a)+','+(r+b)]??-1)};
  for(let c=0;c<6;c++){const a=(60*c-30)*Math.PI/180,v=vid(x+Math.cos(a),y+Math.sin(a));h.v.push(v);V[v].h.push(i)}H.push(h)});
 H.forEach((h,i)=>{for(let k=0;k<6;k++){const a=h.v[k],b=h.v[(k+1)%6],ky=Math.min(a,b)+'-'+Math.max(a,b);
  if(ek[ky]==null){ek[ky]=E.length;E.push({v:[a,b],h:[],x:+((V[a].x+V[b].x)/2).toFixed(3),y:+((V[a].y+V[b].y)/2).toFixed(3)});V[a].e.push(ek[ky]);V[b].e.push(ek[ky]);V[a].v.push(b);V[b].v.push(a)}
  const e=ek[ky];h.e.push(e);E[e].h.push(i)}});
 const cx=H.reduce((s,h)=>s+h.x,0)/H.length,cy=H.reduce((s,h)=>s+h.y,0)/H.length,ang=e=>{let a=Math.atan2(E[e].y-cy,E[e].x-cx);return a<-Math.PI+1e-6?a+2*Math.PI:a};
 const coast=[];H.forEach((h,i)=>h.nb.forEach((b,k)=>{if(b<0)coast.push({h:i,k,e:h.e[k]})}));coast.sort((a,b)=>ang(a.e)-ang(b.e));
 GW.set(hx,GEO[key]={H,V,E,coast,idx});return GEO[key]}
const land=t=>t!==MAR&&t!==NIE,prod=t=>t<5;
// ---- tablero de un escenario: hx [{q,r,t,n}], ports [{e,h,k,r}] en orden por la costa, rob hex del ladrón ----
// tablero de Navegantes: el mar y la niebla quedan fijos, la tierra se reparte; puertos en la costa de la isla de casa
const pool=o=>{const T=[];for(const t in o||{})for(let i=0;i<o[t];i++)T.push(+t);return T};
function boardNav(S,rnd){const M=S.mapa,g=geo(M.map(([q,r])=>({q,r}))),casa=[];let hx;M.forEach(([,,c],i)=>{if(c=='C')casa.push(i)});
 for(;;){const T1=shuf(pool(S.ter),rnd),T2=shuf(pool(S.ter2),rnd),nums=shuf(S.num.slice(),rnd);let a=0,b=0,j=0;
  hx=M.map(([q,r,c])=>{const t=c=='C'?T1[a++]:c=='L'?T2[b++]:c=='?'?NIE:MAR;return {q,r,t,n:numd(t)&&c!='?'?nums[j++]:0}});
  if(!hx.some((h,i)=>hot(h.n)&&g.H[i].nb.some(b=>b>=0&&hot(hx[b].n))))break}
 const cs=new Set(casa),C=[];g.E.forEach((E,e)=>{if(E.h.length==2&&E.h.some(h=>cs.has(h))&&E.h.some(h=>hx[h].t==MAR))C.push(e)});
 const cx=casa.reduce((s,h)=>s+g.H[h].x,0)/casa.length,cy=casa.reduce((s,h)=>s+g.H[h].y,0)/casa.length;
 C.sort((a,b)=>Math.atan2(g.E[a].y-cy,g.E[a].x-cx)-Math.atan2(g.E[b].y-cy,g.E[b].x-cx));
 const tipos=shuf(S.tipos.slice(),rnd),m=tipos.length,L=C.length,usa=new Set(),ports=[];
 for(let i=0;i<m;i++){const b0=Math.round(i*L/m);for(const d of [0,1,-1,2,-2,3]){const e=C[((b0+d)%L+L)%L];if(g.E[e].v.some(v=>usa.has(v)))continue;
  g.E[e].v.forEach(v=>usa.add(v));const h=g.E[e].h.find(x=>cs.has(x));ports.push({h,k:g.H[h].e.indexOf(e),e,r:tipos[i]});break}}
 return {hx,ports,rob:hx.findIndex(h=>h.t==DES),casa,nb:shuf(pool(S.nb),rnd),nbn:shuf((S.nbn||[]).slice(),rnd)}}
function board(esc,fijo,rnd){rnd=rnd||Math.random;const S=ESC[esc];if(S.mapa)return boardNav(S,rnd);let hx,tipos;
 if(fijo&&S.fijo){hx=S.fijo.hx.map(([q,r,t,n])=>({q,r,t,n}));tipos=S.fijo.tipos.slice()}
 else{const T=[];for(const t in S.ter)for(let i=0;i<S.ter[t];i++)T.push(+t);const g=geo(S.forma.map(([q,r])=>({q,r})));
  for(;;){const t=shuf(T.slice(),rnd),nums=shuf(S.num.slice(),rnd);let j=0;hx=S.forma.map(([q,r],i)=>({q,r,t:t[i],n:prod(t[i])?nums[j++]:0}));
   if(!hx.some((h,i)=>hot(h.n)&&g.H[i].nb.some(b=>b>=0&&hot(hx[b].n))))break}
  tipos=shuf(S.tipos.slice(),rnd)}
 const g=geo(hx);let pos;
 if(Array.isArray(S.puertos))pos=S.puertos.map(([q,r,k])=>{const h=g.idx[q+','+r];return {h,k,e:g.H[h].e[k]}});
 else{const L=g.coast.length,m=S.puertos,off=Math.floor(L/m/2);pos=Array.from({length:m},(_,i)=>Object.assign({},g.coast[(Math.round(i*L/m)+off)%L]))}
 const ports=pos.map((p,i)=>Object.assign(p,{r:tipos[i]})),o=e=>g.coast.findIndex(c=>c.e===e);ports.sort((a,b)=>o(a.e)-o(b.e));
 return {hx,ports,rob:hx.findIndex(h=>h.t==DES)}}
// ---- reglas de lugar (G: hx, vo dueño de esquina, vt pieza en esquina, eo dueño de orilla, et pieza en orilla, st, turn, sv) ----
const gG=G=>geo(G.hx);
function left(G,k){const n={};for(const w in PZ)n[w]=PZ[w].max;G.vt.forEach((t,v)=>{if(t&&G.vo[v]===k)n[t]--});G.et.forEach((t,e)=>{if(t&&G.eo[e]===k)n[t]--});return n}
// poblado: esquina libre que toca tierra, sin vecinos ocupados y, fuera del inicio, tocando un camino tuyo
function okV(G,k,v,setup){const V=gG(G).V[v];if(!V||G.vo[v]>=0||!V.h.some(h=>land(G.hx[h].t))||V.v.some(w=>G.vo[w]>=0))return false;
 if(G.st=='setup'&&G.casa&&!V.h.some(h=>G.casa.includes(h)))return false;   // Navegantes: el inicio va en la isla de casa
 return !!setup||V.e.some(e=>G.eo[e]===k)}
// camino: orilla libre que toca tierra y sale de tu red (pieza tuya en la esquina, o camino tuyo en una esquina sin pieza rival). at: debe tocar esa esquina
function okE(G,k,e,at){const g=gG(G),E=g.E[e];if(!E||G.eo[e]>=0||!E.h.some(h=>land(G.hx[h].t)))return false;if(at!=null)return E.v.includes(at);
 return E.v.some(v=>G.vo[v]===k||(G.vo[v]<0&&g.V[v].e.some(x=>x!==e&&G.eo[x]===k&&G.et[x]!='b')))}
// barco: orilla libre entre dos hexágonos con mar de un lado, lejos del pirata; sale de una pieza tuya o sigue tu línea de barcos
function okB(G,k,e,at){const g=gG(G),E=g.E[e];if(!E||G.eo[e]>=0||E.h.length<2||!E.h.some(h=>G.hx[h].t===MAR)||E.h.includes(G.pir))return false;
 if(at!=null)return E.v.includes(at);return E.v.some(v=>G.vo[v]===k||(G.vo[v]<0&&g.V[v].e.some(x=>x!==e&&G.eo[x]===k&&G.et[x]=='b')))}
function spots(G,k,w){const g=gG(G),L=[];
 if(G.st=='setup'){if(G.turn!==k)return L;if(G.sv<0){if(w=='p')g.V.forEach((_,v)=>{if(okV(G,k,v,true))L.push(v)})}
  else if(w=='c'||w=='b')g.E.forEach((_,e)=>{if((w=='c'?okE:okB)(G,k,e,G.sv))L.push(e)});return L}
 const lf=left(G,k);if(!(lf[w]>0))return L;
 if(w=='c')g.E.forEach((_,e)=>{if(okE(G,k,e))L.push(e)});
 if(w=='b')g.E.forEach((_,e)=>{if(okB(G,k,e))L.push(e)});
 if(w=='p')g.V.forEach((_,v)=>{if(okV(G,k,v))L.push(v)});
 if(w=='u')G.vt.forEach((t,v)=>{if(t=='p'&&G.vo[v]===k)L.push(v)});
 return L}
// costas de tierra (Navegantes: varias islas): orillas entre tierra o niebla y mar (o el borde), encadenadas en lazos de esquinas
function costas(hx){const g=geo(hx),T=h=>hx[h].t!==MAR,ed=[],byV={};g.E.forEach(E=>{if(E.h.filter(T).length==1)ed.push(E.v.slice())});
 ed.forEach((v,i)=>v.forEach(x=>(byV[x]=byV[x]||[]).push(i)));const us=ed.map(()=>false),L=[];
 for(let s=0;s<ed.length;s++){if(us[s])continue;us[s]=true;const lp=[ed[s][0],ed[s][1]];
  for(;;){const l=lp[lp.length-1],i=(byV[l]||[]).find(j=>!us[j]);if(i==null)break;us[i]=true;const n=ed[i][0]==l?ed[i][1]:ed[i][0];if(n===lp[0])break;lp.push(n)}L.push(lp)}
 return L}
// barco que se puede mover (Navegantes): tuyo, no hecho en este turno (G.nv), lejos del pirata y en una punta abierta; a dónde puede ir
const nvT=G=>G.nv&&G.nv.tc===G.tc?G.nv:{bt:[],mv:false},esB=(G,k,e)=>G.eo[e]===k&&G.et[e]=='b';
function abiB(G,k,e){const g=gG(G),E=g.E[e];if(!E||!esB(G,k,e)||nvT(G).bt.includes(e)||E.h.includes(G.pir))return false;
 return E.v.some(v=>G.vo[v]!==k&&!g.V[v].e.some(x=>x!==e&&esB(G,k,x)))}
const movB=(G,k)=>nvT(G).mv?[]:G.et.map((t,e)=>t=='b'&&abiB(G,k,e)?e:-1).filter(e=>e>=0);
function dstB(G,k,e){const L=[],eo=G.eo.slice(),et=G.et.slice();eo[e]=-1;et[e]='';const H=Object.assign({},G,{eo,et});gG(G).E.forEach((_,x)=>{if(x!==e&&okB(H,k,x))L.push(x)});return L}
// cambio con el banco: 4:1, 3:1 con puerto genérico, 2:1 con puerto de ese recurso
function rate(G,k,r){const g=gG(G);let b=4;G.ports.forEach(p=>{if(g.E[p.e].v.some(v=>G.vo[v]===k))b=Math.min(b,p.r===r?2:p.r<0?3:4)});return b}
// ruta más larga: el camino seguido más largo sin repetir orilla; una pieza rival en una esquina lo corta; de camino a barco solo se pasa en un poblado o ciudad propios
function roadLen(G,k){const g=gG(G),mine=[];G.eo.forEach((o,e)=>{if(o===k)mine.push(e)});if(!mine.length)return 0;
 const used=new Set();let best=0;
 const go=(v,len,pt)=>{if(len>best)best=len;if(len&&G.vo[v]>=0&&G.vo[v]!==k)return;
  for(const e of g.V[v].e){if(G.eo[e]!==k||used.has(e)||(pt&&G.et[e]!==pt&&G.vo[v]!==k))continue;const E=g.E[e];used.add(e);go(E.v[0]===v?E.v[1]:E.v[0],len+1,G.et[e]);used.delete(e)}};
 const ends=new Set();mine.forEach(e=>g.E[e].v.forEach(v=>ends.add(v)));ends.forEach(v=>go(v,0,''));return best}
// puntos: piezas, Ruta más larga 2, Ejército más grande 2 y (hid) cartas de punto, que son secretas hasta ganar
function vp(G,k,hid){let p=0;G.vt.forEach((t,v)=>{if(t&&G.vo[v]===k)p+=PZ[t].pts});G.et.forEach((t,e)=>{if(t&&G.eo[e]===k)p+=PZ[t].pts});
 if(G.lr===k)p+=2;if(G.ga===k)p+=2;if(hid)p+=G.dev[k].filter(c=>c.c=='v').length;return p+(G.xp?G.xp[k]||0:0)}
// colores de jugador (sin verde ni amarillo, que son de los terrenos)
const PCOL=['#2F6DB5','#C8382E','#EFE6D2','#E07B22','#7D52B8','#E8C12E'];
return {RES,TER,DES,MAR,ORO,NIE,DIR,COST,PZ,DEV,PIP,ESC,PCOL,mazo,shuf,geo,board,land,prod,numd,left,okV,okE,okB,abiB,movB,dstB,costas,spots,rate,roadLen,vp}});
