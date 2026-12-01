// g_ajedrez.js — AJR: reglas completas del ajedrez. Las comparten el servidor (g_casajuegos.js, el bot g_ajedrez_bot.js) y el cliente (c_aj.js).
// Casillas 0..63 (a1=0, h1=7, a8=56); piezas 1 peón, 2 caballo, 3 alfil, 4 torre, 5 dama, 6 rey; blancas >0, negras <0.
// Estado s = {b:[64], t: 0 blancas / 1 negras, c: enroques (1 K, 2 Q, 4 k, 8 q), ep: casilla al paso o -1, h: medias jugadas sin peón ni captura, n, ks:[rey blanco, rey negro]}
// Jugada m = {f,t,pr (pieza al coronar o 0), k (0 normal, 1 al paso, 2 enroque), x (pieza capturada, con signo)}. Viaja como texto UCI: 'e2e4', 'e7e8q'.
// Abajo (mesa): la partida de la casa entre dos jugadores (reto, jugadas, reloj, tablas, deshacer, rendirse, marcador de revancha).
(function(){
const P=1,N=2,B=3,R=4,Q=5,K=6,V=[0,100,320,330,500,900,0];
const KN=[],KG=[],RY=[],DIRS=[[0,1],[0,-1],[1,0],[-1,0],[1,1],[1,-1],[-1,1],[-1,-1]];
const den=(x,y)=>x>=0&&x<8&&y>=0&&y<8;
for(let s=0;s<64;s++){const f=s&7,r=s>>3;
 KN[s]=[[1,2],[2,1],[2,-1],[1,-2],[-1,-2],[-2,-1],[-2,1],[-1,2]].filter(([a,b])=>den(f+a,r+b)).map(([a,b])=>(r+b)*8+f+a);
 KG[s]=DIRS.filter(([a,b])=>den(f+a,r+b)).map(([a,b])=>(r+b)*8+f+a);
 RY[s]=DIRS.map(([a,b])=>{const L=[];let x=f+a,y=r+b;while(den(x,y)){L.push(y*8+x);x+=a;y+=b}return L})}
// al salir o llegar a estas casillas se pierde el enroque correspondiente
const CR=Array(64).fill(15);CR[0]=13;CR[7]=14;CR[4]=12;CR[56]=7;CR[63]=11;CR[60]=3;
function ini(){const b=Array(64).fill(0),f=[R,N,B,Q,K,B,N,R];for(let i=0;i<8;i++){b[i]=f[i];b[8+i]=P;b[48+i]=-P;b[56+i]=-f[i]}return {b,t:0,c:15,ep:-1,h:0,n:1,ks:[4,60]}}
const copia=s=>({b:s.b.slice(),t:s.t,c:s.c,ep:s.ep,h:s.h,n:s.n,ks:s.ks.slice()});
// ¿el bando c (1 blancas, -1 negras) ataca la casilla sq?
function ataca(b,sq,c){const f=sq&7,r=sq>>3,pr=r-c;
 if(pr>=0&&pr<8){if(f>0&&b[pr*8+f-1]===c*P)return true;if(f<7&&b[pr*8+f+1]===c*P)return true}
 const kn=KN[sq];for(let i=0;i<kn.length;i++)if(b[kn[i]]===c*N)return true;
 const kg=KG[sq];for(let i=0;i<kg.length;i++)if(b[kg[i]]===c*K)return true;
 const ry=RY[sq];for(let d=0;d<8;d++){const L=ry[d],a=d<4?R:B;for(let i=0;i<L.length;i++){const v=b[L[i]];if(!v)continue;if(v===c*a||v===c*Q)return true;break}}
 return false}
const jaque=s=>ataca(s.b,s.ks[s.t],s.t?1:-1);
// jugadas sin revisar si dejan al rey en jaque; cap: solo capturas y coronaciones (para el bot)
function pseudo(s,cap){const b=s.b,c=s.t?-1:1,out=[],add=(f,t,pr,k,x)=>out.push({f,t,pr,k,x});
 for(let f=0;f<64;f++){const v=b[f]*c;if(v<=0)continue;
  if(v===P){const r=f>>3,fl=f&7,t=f+8*c,tr=t>>3,last=c>0?7:0;
   if(!b[t]){if(tr===last){add(f,t,Q,0,0);if(!cap){add(f,t,N,0,0);add(f,t,R,0,0);add(f,t,B,0,0)}}
    else if(!cap){add(f,t,0,0,0);if(r===(c>0?1:6)&&!b[t+8*c])add(f,t+8*c,0,0,0)}}
   for(let df=-1;df<=1;df+=2){const x=fl+df;if(x<0||x>7)continue;const tt=t+df,w=b[tt];
    if(w*c<0){if(tr===last){add(f,tt,Q,0,w);if(!cap){add(f,tt,N,0,w);add(f,tt,R,0,w);add(f,tt,B,0,w)}}else add(f,tt,0,0,w)}
    else if(tt===s.ep&&!w)add(f,tt,0,1,-c*P)}
   continue}
  if(v===N||v===K){const L=(v===N?KN:KG)[f];for(let i=0;i<L.length;i++){const t=L[i],w=b[t];if(w*c>0||cap&&!w)continue;add(f,t,0,0,w)}
   if(v===K&&!cap){const e=c>0?4:60,op=-c;if(f===e&&!ataca(b,e,op)){
    if(s.c&(c>0?1:4)&&!b[e+1]&&!b[e+2]&&b[e+3]===c*R&&!ataca(b,e+1,op)&&!ataca(b,e+2,op))add(f,e+2,0,2,0);
    if(s.c&(c>0?2:8)&&!b[e-1]&&!b[e-2]&&!b[e-3]&&b[e-4]===c*R&&!ataca(b,e-1,op)&&!ataca(b,e-2,op))add(f,e-2,0,2,0)}}
   continue}
  const d0=v===B?4:0,d1=v===R?4:8;
  for(let d=d0;d<d1;d++){const L=RY[f][d];for(let i=0;i<L.length;i++){const t=L[i],w=b[t];if(w*c>0)break;if(!w){if(!cap)add(f,t,0,0,0);continue}add(f,t,0,0,w);break}}}
 return out}
// hace la jugada sobre s (lo cambia) y devuelve lo necesario para deshacerla
function hace(s,m){const b=s.b,pc=b[m.f],c=pc>0?1:-1,a=pc*c,u=[s.c,s.ep,s.h];
 b[m.f]=0;b[m.t]=m.pr?m.pr*c:pc;
 if(m.k===1)b[m.t-8*c]=0;else if(m.k===2){if(m.t>m.f){b[m.t-1]=b[m.t+1];b[m.t+1]=0}else{b[m.t+1]=b[m.t-2];b[m.t-2]=0}}
 if(a===K)s.ks[c>0?0:1]=m.t;s.c&=CR[m.f]&CR[m.t];
 s.ep=a===P&&(m.t-m.f===16||m.f-m.t===16)?(m.f+m.t)>>1:-1;s.h=a===P||m.x?0:s.h+1;if(c<0)s.n++;s.t^=1;return u}
function deshace(s,m,u){s.t^=1;const b=s.b,c=s.t?-1:1,pc=m.pr?c*P:b[m.t];
 b[m.f]=pc;b[m.t]=m.k===1?0:m.x;if(m.k===1)b[m.t-8*c]=m.x;
 else if(m.k===2){if(m.t>m.f){b[m.t+1]=b[m.t-1];b[m.t-1]=0}else{b[m.t-2]=b[m.t+1];b[m.t+1]=0}}
 if(pc*c===K)s.ks[c>0?0:1]=m.f;s.c=u[0];s.ep=u[1];s.h=u[2];if(c<0)s.n--}
// ¿la jugada que acaba de hacerse dejó en jaque al rey de quien la hizo?
const ilegal=s=>ataca(s.b,s.ks[s.t^1],s.t?-1:1);
function legales(s){const out=[];for(const m of pseudo(s,false)){const u=hace(s,m);if(!ilegal(s))out.push(m);deshace(s,m,u)}return out}
// material insuficiente: rey contra rey, con un caballo o alfil, o solo alfiles del mismo color
function insuf(b){const L=[];for(let i=0;i<64;i++){const v=Math.abs(b[i]);if(!v||v===K)continue;if(v===P||v===R||v===Q)return false;L.push([v,i])}
 if(L.length<=1)return true;if(L.every(([v])=>v===B)){const c0=((L[0][1]>>3)+(L[0][1]&7))&1;return L.every(([,i])=>(((i>>3)+(i&7))&1)===c0)}return false}
// ¿le queda a c material para dar mate? (si se le acaba el tiempo al rival y no, es tablas)
function puedeMate(b,c){let n=0,menor=0;for(let i=0;i<64;i++){const v=b[i]*c;if(v<=0||v===K)continue;if(v===P||v===R||v===Q)return true;n++;menor+=v}return n>=2}
// clave de la posición para la triple repetición (la casilla al paso solo cuenta si de verdad se puede capturar)
function clave(s){let ep=-1;if(s.ep>=0){const c=s.t?-1:1,f=s.ep&7,r=(s.ep>>3)-c;for(const df of [-1,1])if(f+df>=0&&f+df<8&&s.b[r*8+f+df]===c*P)ep=s.ep}
 return s.b.join(',')+'|'+s.t+s.c+'|'+ep}
const COL='abcdefgh',nom=sq=>COL[sq&7]+((sq>>3)+1),PRL=' pnbrqk';
const uci=m=>nom(m.f)+nom(m.t)+(m.pr?PRL[m.pr]:'');
const casilla=t=>t&&t.length>=2?COL.indexOf(t[0])+8*(+t[1]-1):-1;
// texto UCI → jugada sobre la posición s (sin revisar si es legal)
function deUci(s,u){if(typeof u!=='string'||u.length<4)return null;const f=casilla(u.slice(0,2)),t=casilla(u.slice(2,4));if(f<0||t<0||f>63||t>63)return null;
 const b=s.b,pc=b[f],a=Math.abs(pc);if(!pc)return null;const pr=u[4]?PRL.indexOf(u[4]):0;
 if(a===P&&(t&7)!==(f&7)&&!b[t])return {f,t,pr:0,k:1,x:pc>0?-P:P};
 if(a===K&&Math.abs(t-f)===2)return {f,t,pr:0,k:2,x:0};return {f,t,pr:pr>1?pr:0,k:0,x:b[t]}}
// la jugada legal que corresponde al texto (o null)
function busca(s,u){return legales(s).find(m=>uci(m)===u)||null}
// notación algebraica en español (R D T A C): Cf3, exd5, O-O, e8=D+, Dxf7#
const LET=' _CATDR';
function san(s,m){const a=Math.abs(s.b[m.f]);let t;
 if(m.k===2)t=m.t>m.f?'O-O':'O-O-O';
 else{t='';if(a===P){if(m.x)t=COL[m.f&7]}else{t=LET[a];const otras=legales(s).filter(o=>o.t===m.t&&o.f!==m.f&&Math.abs(s.b[o.f])===a);
   if(otras.length){const fil=otras.some(o=>(o.f&7)===(m.f&7)),ran=otras.some(o=>(o.f>>3)===(m.f>>3));t+=!fil?COL[m.f&7]:!ran?((m.f>>3)+1):nom(m.f)}}
  if(m.x)t+='x';t+=nom(m.t);if(m.pr)t+='='+LET[m.pr]}
 const c=copia(s);hace(c,m);if(jaque(c))t+=legales(c).length?'+':'#';return t}
// fin de partida en la posición s: 'mate', 'ahogado', 'material', '50' o 'rep' (keys: cuántas veces apareció cada posición)
function fin(s,keys){const L=legales(s);if(!L.length)return jaque(s)?'mate':'ahogado';if(insuf(s.b))return 'material';if(s.h>=100)return '50';
 if(keys&&(keys.get(clave(s))||0)>=3)return 'rep';return ''}
// rehace la partida desde el principio con sus jugadas (texto UCI): estado final, jugadas, cuántas veces salió cada posición
function partida(h){const s=ini(),ms=[],keys=new Map([[clave(s),1]]);for(const u of h||[]){const m=deUci(s,u);if(!m)break;ms.push(m);hace(s,m);const k=clave(s);keys.set(k,(keys.get(k)||0)+1)}return {s,ms,keys}}
// FEN (para pruebas)
function deFen(fen){const [pz,tu,cs,ep,h,n]=fen.split(' '),b=Array(64).fill(0),ks=[4,60];let sq=56;
 for(const ch of pz){if(ch==='/'){sq-=16;continue}if(/\d/.test(ch)){sq+=+ch;continue}const a=PRL.indexOf(ch.toLowerCase()),v=ch===ch.toUpperCase()?a:-a;b[sq]=v;if(a===K)ks[v>0?0:1]=sq;sq++}
 let c=0;if(cs.includes('K'))c|=1;if(cs.includes('Q'))c|=2;if(cs.includes('k'))c|=4;if(cs.includes('q'))c|=8;
 return {b,t:tu==='b'?1:0,c,ep:ep==='-'?-1:casilla(ep),h:+h||0,n:+n||1,ks}}
function perft(s,d){if(!d)return 1;let n=0;for(const m of pseudo(s,false)){const u=hace(s,m);if(!ilegal(s))n+=d===1?1:perft(s,d-1);deshace(s,m,u)}return n}

// ---------------- la partida de la casa (servidor) ----------------
// G.ajs = [{id,p:[a,b],wi (índice en p de quien lleva blancas),st:'inv'|'play'|'end',w (índice del ganador, 2 tablas, -1),why,h:[uci],turn (índice en p de quien mueve),
//   tc (minutos por lado, 0 = sin reloj), inc (s), rl:[ms blancas, ms negras], t0, dr / un (índice de quien ofrece tablas / pide deshacer, -1), lv (nivel del bot), sc (marcador)}]
// El reloj corre desde la segunda jugada (la primera de cada quien es libre).
const FIN_TXT={mate:1,ahogado:1,material:1,'50':1,rep:1};
function turno(g){g.turn=(g.h.length%2===0)===(g.wi===0)?0:1}
function acaba(g,w,why){g.st='end';g.w=w;g.why=why;g.dr=-1;g.un=-1;g.sc=Object.assign({},g.sc);if(w===2)g.p.forEach(k=>{g.sc[k]=(g.sc[k]||0)+.5});else g.sc[g.p[w]]=(g.sc[g.p[w]]||0)+1}
// tiempo que le queda a cada color ahora mismo
function reloj(g,now){if(!g.tc)return null;const r=g.rl.slice();if(g.st==='play'&&g.h.length>=2)r[g.h.length%2]-=now-g.t0;return r.map(v=>Math.max(0,Math.round(v)))}
// se acabó el tiempo de quien mueve: pierde, salvo que el rival no pueda dar mate (tablas)
function vigila(g,now){if(g.st!=='play'||!g.tc||g.h.length<2)return;const c=g.h.length%2,r=reloj(g,now);if(r[c]>0)return;
 g.rl[c]=0;const {s}=partida(g.h),gana=c===0?1:0,wi=gana===0?g.wi:1-g.wi;if(puedeMate(s.b,gana===0?1:-1))acaba(g,wi,'tiempo');else acaba(g,2,'tiempo')}
// después de cualquier cambio en las jugadas: turno y fin por reglas
function revisa(g){turno(g);const {s,keys}=partida(g.h),r=fin(s,keys);if(r)acaba(g,r==='mate'?1-g.turn:2,r);return s}
// juega u (texto UCI) por el jugador me; devuelve error o nada
function jugada(g,me,u,now){if(g.turn!==me)return 'No es tu turno.';const {s}=partida(g.h),m=busca(s,u);if(!m)return 'Esa jugada no se puede.';
 if(g.tc&&g.h.length>=2){const c=g.h.length%2;g.rl[c]=g.rl[c]-(now-g.t0)+g.inc*1000}g.t0=now;g.h.push(uci(m));g.dr=-1;g.un=-1;revisa(g)}
// quita jugadas (deshacer): n medias jugadas
function quita(g,n,now){n=Math.min(n,g.h.length);if(!n)return;g.h=g.h.slice(0,-n);g.t0=now;g.dr=-1;g.un=-1;revisa(g)}
// R: sala (G.players, players[k].bot/out); i: quien manda; m: {op,...}; bot: función que decide si el bot acepta tablas (o null)
function mesa(R,i,m,bot){const G=R.G,now=Date.now();if(i<0)return 'Solo los jugadores pueden jugar ajedrez.';const L=G.ajs=G.ajs||[],op=m.op,g=L.find(x=>x.id===m.id);
 const busy=k=>L.some(x=>x.st!=='end'&&x.p.includes(k));
 if(op==='inv'){const k=m.k;if(!(k>=0&&k<G.players.length)||k===i||R.players[k].out)return 'Ese jugador no puede jugar.';
  if(busy(i))return 'Ya tienes una partida de ajedrez abierta.';if(busy(k))return G.players[k].name+' ya está en otra partida de ajedrez.';
  const vie=L.find(x=>x.st==='end'&&x.p.includes(i)&&x.p.includes(k)),tc=[0,3,5,10,15].includes(+m.tc)?+m.tc:0,inc=tc?Math.max(0,Math.min(10,+m.inc||0)):0;
  // colores: en la revancha se cambian; la primera contra el bot, tú con blancas; entre personas, al azar
  let wi;if(vie){const yoW=vie.p[vie.wi]===i;wi=yoW?1:0}else wi=R.players[k].bot?0:(Math.random()<.5?0:1);
  G.ajs=L.filter(x=>!x.p.includes(i)&&!x.p.includes(k));
  const g2={id:G.ajn=(G.ajn||0)+1,p:[i,k],wi,st:'inv',w:-1,why:'',h:[],turn:0,tc,inc,rl:[tc*60e3,tc*60e3],t0:now,dr:-1,un:-1,lv:Math.max(1,Math.min(3,+m.lv||2)),sc:vie&&vie.sc?Object.assign({},vie.sc):{}};
  turno(g2);G.ajs.push(g2);return}
 if(!g||!g.p.includes(i))return 'Esa partida de ajedrez ya no existe.';const me=g.p.indexOf(i),otro=R.players[g.p[1-me]],vsBot=!!(otro&&otro.bot);
 if(op==='acc'){if(g.st!=='inv'||me!==1)return;g.st='play';g.t0=now;turno(g);return}
 if(op==='end'){if(g.st==='play'){acaba(g,1-me,'rindió');return}G.ajs=L.filter(x=>x!==g);return}
 if(g.st!=='play')return 'La partida no está en juego.';
 if(op==='move')return jugada(g,me,m.m,now);
 if(op==='draw'){if(g.h.length<2)return 'Todavía no se puede ofrecer tablas.';
  if(vsBot){if(bot&&bot(g))acaba(g,2,'acuerdo');else return 'El bot no acepta tablas.';return}g.dr=me;return}
 if(op==='drawok'){if(g.dr!==1-me)return;acaba(g,2,'acuerdo');return}
 if(op==='drawno'){if(g.dr===1-me)g.dr=-1;return}
 // deshacer: contra el bot al momento (vuelve a ser tu turno); entre personas, el rival acepta
 if(op==='undo'){const mias=g.h.filter((_,j)=>(j%2===0)===(g.wi===me)).length;if(!mias)return 'Todavía no has jugado.';
  if(vsBot){quita(g,g.turn===me?2:1,now);return}g.un=me;return}
 if(op==='undook'){if(g.un!==1-me)return;quita(g,g.turn===me?1:2,now);return}
 if(op==='undono'){if(g.un===1-me)g.un=-1;return}
 return 'Acción desconocida.'}

const AJR={P,N,B,R,Q,K,V,KN,KG,RY,ini,copia,ataca,jaque,pseudo,hace,deshace,ilegal,legales,insuf,puedeMate,clave,nom,uci,deUci,busca,san,fin,partida,deFen,perft,casilla,
 mesa,reloj,vigila,quita,turno};
if(typeof module!=='undefined'&&module.exports)module.exports=AJR;else window.AJR=AJR;
})();
