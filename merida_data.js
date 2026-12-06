// Mérida en Venta: mapas, juegos de nombres, grupos, fichas y cartas. Lo usan las reglas (g_merida.js, con require) y el cliente (window.MERD).
// Casilla: t = go | p (colonia) | r (Va y Ven) | u (servicio) | tax | s (Suerte) | c (Comunidad) | jail | free (vacaciones) | gtj (ve a la cárcel)
// p: precio; r: rentas [sola, 1 casa, 2, 3, 4, hotel]; g: grupo
// D.use({mapa,tema}) arma el tablero elegido y lo deja EN LOS MISMOS arreglos (board, gcol, hc, GR, cards): quien guardó la referencia ve el cambio.
(function(D){if(typeof module!=='undefined')module.exports=D;else window.MERD=D})((function(){
// ---- mapas: orden de casillas (pN = colonia del grupo N; tax200/tax100 = impuesto). Siempre divisibles entre 4: esquinas en 0, L, 2L, 3L ----
const MAPAS={
 clasico:{n:'Clásico',d:'40 casillas',
  t:'go p0 c p0 p1 r p1 tax200 p1 s jail p2 c p2 p2 r p3 p3 u p3 free p4 u p4 p4 r p5 s p5 p5 gtj p6 s p6 p6 r tax100 p7 c p7',
  v:[[60,[2,10,30,90,160,250]],[60,[4,20,60,180,320,450]],[100,[6,30,90,270,400,550]],[100,[6,30,90,270,400,550]],[120,[8,40,100,300,450,600]],
   [140,[10,50,150,450,625,750]],[140,[10,50,150,450,625,750]],[160,[12,60,180,500,700,900]],[180,[14,70,200,550,750,950]],[180,[14,70,200,550,750,950]],[200,[16,80,220,600,800,1000]],
   [220,[18,90,250,700,875,1050]],[220,[18,90,250,700,875,1050]],[240,[20,100,300,750,925,1100]],[260,[22,110,330,800,975,1150]],[260,[22,110,330,800,975,1150]],[280,[24,120,360,850,1025,1200]],
   [300,[26,130,390,900,1100,1275]],[300,[26,130,390,900,1100,1275]],[320,[28,150,450,1000,1200,1400]],[350,[35,175,500,1100,1300,1500]],[400,[50,200,600,1400,1700,2000]]],
  hc:[50,50,100,100,150,150,200,200]},
 gran:{n:'Grande',d:'48 casillas',
  t:'go p0 c p0 tax200 p1 r p1 p1 s p2 p2 jail p3 u p3 p3 r p4 c p4 p4 p5 p5 free p6 s p6 p6 r p7 p7 u p7 p8 p8 gtj p9 p9 c p9 r s p10 p10 tax100 p10 c'},
 express:{n:'Exprés',d:'32 casillas, partida corta',rx:1.3,
  t:'go p0 c p0 r p1 s p1 jail p2 u p2 r p3 c p3 free p4 s p4 u r p5 p5 gtj p6 p6 c r tax100 p7 p7'}};
// ---- juegos de nombres: 11 grupos de barato a caro; un mapa de G grupos toma los grupos repartidos (8 → 0,1,3,4,6,7,9,10) ----
// de cada grupo usa los primeros n-1 y el último (el más caro siempre es el emblemático)
const TEMAS={
 clasica:{n:'Clásica',d:'Calles y avenidas',lema:'compra, renta y construye',cl:1,go:'',free:'',
  g:[['Avenida Mediterráneo','Avenida Maine','Avenida Báltica'],['Avenida Oriental','Avenida Vermont','Avenida Connecticut'],['Avenida del Río','Calle de los Álamos','Paseo de la Ribera'],
   ['Plaza San Carlos','Avenida Estados','Avenida Virginia'],['Plaza Santiago','Avenida Tennessee','Avenida Nueva York'],['Calle de los Naranjos','Avenida del Parque','Paseo de las Fuentes'],
   ['Avenida Kentucky','Avenida Indiana','Avenida Illinois'],['Avenida Atlántico','Avenida Ventnor','Jardines Marvin'],['Bulevar del Lago','Avenida de las Colinas','Paseo de los Cedros'],
   ['Avenida Pacífico','Avenida Carolina del Norte','Avenida Pensilvania'],['Plaza Park','Plaza Brighton','El Muelle']],
  r:['Ferrocarril Reading','Ferrocarril Pensilvania','Ferrocarril B. & O.','Ferrocarril Vía Rápida'],u:['Compañía de Electricidad','Compañía de Agua','Gas'],tax:['Impuesto sobre ingresos','Impuesto de lujo']},
 merida:{n:'Mérida',d:'Colonias',lema:'la Ciudad Blanca',go:'Plaza Grande',free:'en Progreso',
  g:[['San José Tecoh','Castilla Cámara','Emiliano Zapata Sur'],['Ciudad Caucel','Juan Pablo II','Los Héroes'],['Mulsay','Xoclán','Bojórquez'],
   ['La Mejorada','San Cristóbal','La Ermita'],['Santiago','Santa Ana','Santa Lucía'],['Buenavista','Jesús Carranza','Alemán'],
   ['Pensiones','Chuburná','Francisco de Montejo'],['García Ginerés','Itzimná','Colonia México'],['Cholul','Dzityá','Sodzil Norte'],
   ['Campestre','Altabrisa','Montebello'],['Temozón Norte','Country Club','Paseo de Montejo']],
  r:['Ruta Periférico','Circuito Metropolitano','IE-Tram Paseo 60','Ruta Nocturna'],u:['CFE','JAPAY','Gas'],tax:['Impuesto predial','Pago al SAT']}};
// ediciones: Clásica (casas verdes y hoteles rojos) o Mérida (casa con remate y hotel colonial); cada una trae sus nombres
const ED={clasica:{n:'Clásica',d:'Casas verdes y hoteles rojos',tema:'clasica'},merida:{n:'Mérida',d:'Casas yucatecas',tema:'merida'}};
// color de cada uno de los 11 grupos (los 8 del clásico conservan el suyo)
const US_COLORS=['#79452f','#a6d7eb','#c53681','#ef8c22','#df302b','#f5d329','#178742','#1753a0'];
const GC11=['#8d5a3b','#22b3c4','#3f6fd8','#8e44ad','#ef7d22','#e05b8a','#d63a3a','#f2c230','#8fb83a','#2e9e57','#f4f1e8'];
// rentas por precio (de las del clásico) para los mapas nuevos
const RT=[[60,[3,15,45,135,240,350]],[100,[6,30,90,270,400,550]],[120,[8,40,100,300,450,600]],[140,[10,50,150,450,625,750]],[160,[12,60,180,500,700,900]],
 [180,[14,70,200,550,750,950]],[200,[16,80,220,600,800,1000]],[220,[18,90,250,700,875,1050]],[240,[20,100,300,750,925,1100]],[260,[22,110,330,800,975,1150]],
 [280,[24,120,360,850,1025,1200]],[300,[26,130,390,900,1100,1275]],[320,[28,150,450,1000,1200,1400]],[350,[35,175,500,1100,1300,1500]],[400,[50,200,600,1400,1700,2000]]];
const CB=[60,100,140,180,220,260,300,350];
function rentas(p){let a=RT[0],b=RT[RT.length-1];for(let j=0;j<RT.length-1;j++)if(p>=RT[j][0]&&p<=RT[j+1][0]){a=RT[j];b=RT[j+1];break}
 const u=b[0]>a[0]?(p-a[0])/(b[0]-a[0]):0;return a[1].map((v,j)=>{const x=v+(b[1][j]-v)*u;return j?Math.round(x/5)*5:Math.round(x)})}
const tok=[['Sombrero','sombrero'],['Hamaca','hamaca'],['Perro','perro'],['Gato','gato'],['Flamenco','flamenco'],['Tricitaxi','tricitaxi'],['Panucho','panucho'],['Confidente','confidente'],['Henequén','henequen'],['Tolok','tolok']];
const pcol=['#e53935','#1e88e5','#43a047','#fb8c00','#8e24aa','#00897b'];
// cartas: go (avanza a: número, o {g:fracción del grupo, i:índice (-1 = el más caro)} o {r:n} el n-ésimo Va y Ven; {n} en el texto = su nombre),
// back (regresa n), jail, jf (sal de la cárcel), pay / get (banco), each (pagas a cada quien), all (cada quien te paga),
// rep [por casa, por hotel], near r|u (el Va y Ven / servicio más cercano: renta doble / 10 veces los dados)
const CARDS={s:[
 {t:'Te invitaron a una boda en {n}. Avanza hasta allá.',go:{g:1,i:-1}},
 {t:'Avanza hasta la Salida y cobra $300.',go:0},
 {t:'Se te antojaron unas marquesitas: avanza hasta {n}. Si pasas por la Salida, cobra $200.',tc:'Se te antojó un helado: avanza hasta {n}. Si pasas por la Salida, cobra $200.',go:{g:3/7,i:-1}},
 {t:'Te invitaron a comer a {n}. Avanza hasta allá. Si pasas por la Salida, cobra $200.',go:{g:5/7,i:0}},
 {t:'Súbete al Va y Ven más cercano. Si tiene dueño, le pagas el doble de la renta.',tc:'Súbete al tren más cercano. Si tiene dueño, le pagas el doble de la renta.',near:'r'},
 {t:'Se fue la luz: ve al servicio más cercano. Si tiene dueño, le pagas 10 veces lo que sacaste en los dados.',near:'u'},
 {t:'El banco te paga intereses: cobra $50.',get:50},
 {t:'Te salvó un compadre: sales de la cárcel gratis. Guárdala hasta que la uses.',jf:1},
 {t:'Te pasaste un alto en Prolongación Montejo: regresa 3 casillas.',tc:'Te pasaste un alto: regresa 3 casillas.',back:3},
 {t:'Te agarraron sin placas. Ve directo a la cárcel, sin pasar por la Salida.',jail:1},
 {t:'Mantenimiento de tus propiedades: paga $25 por casa y $100 por hotel.',rep:[25,100]},
 {t:'Multa por estacionarte en doble fila: paga $15.',pay:15},
 {t:'Ve a {n}. Si pasas por la Salida, cobra $200.',go:{r:0}},
 {t:'Te nombraron presidente del comité de la feria de Xmatkuil: paga $50 a cada jugador.',tc:'Te nombraron presidente del comité de la feria: paga $50 a cada jugador.',each:50},
 {t:'Te pagaron el préstamo de la construcción: cobra $150.',get:150},
 {t:'Ganaste la rifa de la kermés: cobra $100.',get:100}],
c:[
 {t:'Avanza hasta la Salida y cobra $300.',go:0},
 {t:'El banco se equivocó a tu favor: cobra $200.',get:200},
 {t:'Consulta con el doctor: paga $50.',pay:50},
 {t:'Vendiste tu cochinita pibil del domingo: cobra $50.',tc:'Vendiste los pasteles del domingo: cobra $50.',get:50},
 {t:'Tu tía es abogada: sales de la cárcel gratis. Guárdala hasta que la uses.',jf:1},
 {t:'Ve directo a la cárcel, sin pasar por la Salida.',jail:1},
 {t:'¡Es tu cumpleaños! Cada jugador te da $10.',all:10},
 {t:'El SAT te devolvió impuestos: cobra $20.',tc:'Te devolvieron impuestos: cobra $20.',get:20},
 {t:'Venció tu seguro de vida: cobra $100.',get:100},
 {t:'Colegiatura de la escuela: paga $50.',pay:50},
 {t:'Cuenta del hospital: paga $100.',pay:100},
 {t:'Te pagaron por tocar trova en la Plaza Grande: cobra $25.',get:25},
 {t:'Reparaciones después del huracán: paga $40 por casa y $115 por hotel.',rep:[40,115]},
 {t:'Segundo lugar en el concurso de jarana: cobra $10.',get:10},
 {t:'Heredaste una casona en el Centro: cobra $100.',get:100},
 {t:'Vendiste tus acciones: cobra $50.',get:50}]};
// ---- armar el mapa elegido ----
const board=[],gcol=[],hc=[],GR=[],cards={s:[],c:[]},D={board,gcol,hc,GR,tok,pcol,cards,go:200,goExact:300,jail:10,gtj:30,bail:50,MAPAS,TEMAS,ED,key:''};
const set=(a,b)=>{a.length=0;b.forEach(x=>a.push(x))};
D.armar=function(mapa,tema){const M=MAPAS[mapa]||MAPAS.clasico,T=TEMAS[tema]||TEMAS.merida,tk=M.t.split(' '),NB=tk.length,L=NB/4;
 const G=1+Math.max(...tk.filter(x=>/^p\d/.test(x)).map(x=>+x.slice(1))),cnt=Array(G).fill(0),seen=Array(G).fill(0);tk.forEach(x=>{if(/^p\d/.test(x))cnt[+x.slice(1)]++});
 const us=M===MAPAS.clasico&&T===TEMAS.clasica;
 const tg=g=>G>1?Math.round(g*10/(G-1)):0,nm=(g,j)=>{const l=T.g[tg(g)],n=cnt[g];return n>=l.length?l[Math.min(j,l.length-1)]:(j<n-1?l[j]:l[l.length-1])};
 let pi=0,ri=0,ui=0,ti=0;const B=tk.map((x,i)=>{
  if(x=='go')return {t:'go',n:'Salida',s:T.go};if(x=='jail')return {t:'jail',n:'Cárcel',s:'Solo de visita'};if(x=='free')return {t:'free',n:T.cl?'Parada libre':'Vacaciones',s:T.free};
  if(x=='gtj')return {t:'gtj',n:'¡Ve a la cárcel!'};if(x=='s')return {t:'s',n:T.cl?'Fortuna':'Suerte'};if(x=='c')return {t:'c',n:T.cl?'Arca Comunal':'Comunidad'};
  if(x=='r')return {t:'r',n:T.r[ri++%T.r.length],p:200};if(x=='u')return {t:'u',n:T.u[ui++%T.u.length],p:150};
  if(/^tax/.test(x))return {t:'tax',n:T.tax[ti++%T.tax.length],v:+x.slice(3)};
  const g=+x.slice(1),j=seen[g]++;let p,r;
  if(M.v){[p,r]=M.v[pi]}else{const f=G>1?g/(G-1)*7:0,a=Math.floor(f),b=Math.min(7,a+1),base=Math.round((CB[a]+(CB[b]-CB[a])*(f-a))/10)*10;
   p=g==G-1&&j==cnt[g]-1?base+50:g>0&&j==cnt[g]-1?base+20:base;r=rentas(p)}
  if(M.rx)r=r.map(x=>Math.round(x*M.rx));   // rx: rentas más altas para que el mapa dure menos
  pi++;return {t:'p',n:nm(g,j),g,p,r}});
 const H=M.hc||[...Array(G)].map((_,g)=>{const i=B.findIndex(s=>s.t=='p'&&s.g==g);return 50*(1+Math.floor(i/L))});
 const GRn=[];B.forEach((s,i)=>{if(s.t=='p')(GRn[s.g]=GRn[s.g]||[]).push(i)});
 const RR=B.map((s,i)=>s.t=='r'?i:-1).filter(i=>i>=0);
 const res=c=>{if(T.cl&&c.tc)c=Object.assign({},c,{t:c.tc});if(c.go==null||typeof c.go=='number')return c;let to;if(c.go.r!=null)to=RR[c.go.r%RR.length];
  else{const gi=Math.round(c.go.g*(G-1)),l=GRn[gi];to=c.go.i<0?l[l.length-1]:l[Math.min(c.go.i,l.length-1)]}return Object.assign({},c,{go:to,t:c.t.replace('{n}',B[to].n)})};
 return {board:B,gcol:us?US_COLORS.slice():[...Array(G)].map((_,g)=>GC11[tg(g)]),hc:H,GR:GRn,cards:{s:CARDS.s.map(res),c:CARDS.c.map(res)},jail:B.findIndex(s=>s.t=='jail'),gtj:B.findIndex(s=>s.t=='gtj'),NB,L}};
D.use=function(o){o=o||{};const mapa=MAPAS[o.mapa]?o.mapa:'clasico',tema=TEMAS[o.tema]?o.tema:'merida',k=mapa+'|'+tema;if(D.key===k)return false;
 const A=D.armar(mapa,tema);set(board,A.board);set(gcol,A.gcol);set(hc,A.hc);set(GR,A.GR);set(cards.s,A.cards.s);set(cards.c,A.cards.c);
 D.jail=A.jail;D.gtj=A.gtj;D.NB=A.NB;D.L=A.L;D.key=k;D.mapa=mapa;D.tema=tema;D.lema=TEMAS[tema].lema||'';return true};
// reglas extra (g_merida.js las aplica; c_merida.js y c_merida_reglas.js las nombran). Cada nombre: [Mérida, Clásica]
D.RX={
 op:[['tri',['Dado Express','Dado Express']],['hac',['Hacienda arriba del hotel','Rascacielos arriba del hotel']],['via',['Viajar entre rutas ($50)','Viajar entre estaciones ($50)']],
  ['eve',['Eventos de temporada','Eventos de temporada']],['pre',['Préstamo del banco','Préstamo del banco']],['mis',['Misiones secretas','Misiones secretas']],['eq',['Equipos (4 o 6 jugadores)','Equipos (4 o 6 jugadores)']]],
 tri:['Dado Express','Dado Express'],hac:['Hacienda','Rascacielos'],hacU:['una','un'],hacL:['la','el'],HACX:1.5,
 ev:{nor:['Temporada de nortes','Temporada de lluvias'],fie:['Noche Blanca','Día de feria']},
 PRE:500,PREP:600,VIA:50,MIS$:300,FIE:50,
 mis:[{id:'r2',t:['Ten 2 rutas del Va y Ven','Ten 2 estaciones']},{id:'grp',t:['Completa un grupo de colonias','Completa un grupo de calles']},{id:'u2',t:['Ten los 2 servicios','Ten los 2 servicios']},
  {id:'h3',t:['Construye 3 casas','Construye 3 casas']},{id:'p6',t:['Ten 6 propiedades','Ten 6 propiedades']},{id:'c2k',t:['Junta $2,000 en efectivo','Junta $2,000 en efectivo']},{id:'lado',t:['Ten 3 propiedades de un mismo lado','Ten 3 propiedades de un mismo lado']}],
 n:(x,ed)=>x[ed==='clasica'?1:0]};
D.use({});return D})());
