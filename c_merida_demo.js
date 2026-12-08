// Mérida: menú de animaciones para probarlas sin jugar (solo en localhost). Trabaja sobre una copia del estado (DS) que se pasa
// al tablero (M3 o M2) con sync; "Volver a la partida" regresa al estado real. Las cartas salen con MRU.carta.
(function(){
if(!/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname))return;
let DS=null,el=null,sh=null;const B=()=>MR.B,me=()=>Math.max(0,V.me|0);
const st=()=>window.MRU&&MRU.stage&&MRU.stage(),ok=()=>V&&V.game=='merida'&&V.G&&V.G.phase=='play'&&st();
const base=()=>DS||(DS=structuredClone(V.G)),go=()=>{try{st().sync(DS,MRU.selected)}catch(e){console.warn('demo:',e)}};
const props=()=>B().map((s,i)=>s.t=='p'?i:-1).filter(i=>i>=0);
function casa(){const G=base(),L=props(),i=L.find(i=>G.own[i]===me()&&G.hs[i]<4)??L.find(i=>G.hs[i]<4);if(i==null)return;if(G.own[i]<0)G.own[i]=me();G.hs[i]++;go()}
function hotel(){const G=base(),L=props();let i=L.find(i=>G.hs[i]==4);if(i!=null){G.hs[i]=5;go();return}
 i=L.find(i=>G.hs[i]<4);if(i==null)return;if(G.own[i]<0)G.own[i]=me();G.hs[i]=4;go();setTimeout(()=>{if(DS===G){G.hs[i]=5;go()}},1700)}
// regla hac: el hotel sube a Hacienda (Mérida) o Rascacielos (Clásica); MPZ.hac() lee la edición de V.G al dibujar
function goEd(cl){const o=V.G.o,e=o.ed;o.ed=cl?'clasica':(e==='clasica'?'':e);try{go()}finally{o.ed=e}}
function hac(cl){const G=base(),L=props();G.o.hac=1;G.hd=G.hd||Array(B().length).fill(0);let i=L.find(i=>G.hs[i]==5&&!G.hd[i]);const sube=()=>{G.hd[i]=1;goEd(cl)};if(i!=null){sube();return}
 i=L.find(i=>G.hs[i]<5&&!G.hd[i]);if(i==null)return;if(G.own[i]<0)G.own[i]=me();G.hs[i]=5;goEd(cl);setTimeout(()=>{if(DS===G)sube()},1700)}
function vende(){const G=base(),i=props().find(i=>G.hs[i]>0);if(i==null)return;G.hs[i]--;go()}
function tira(G,a,b){G.dice=[a,b];G.rn=(G.rn|0)+1}
function mueve(){const G=base(),k=me(),a=1+Math.random()*6|0,b=1+Math.random()*6|0;G.jail[k]=0;tira(G,a,b);G.pos[k]=(G.pos[k]+a+b)%MGEO.NB();go()}
// a la cárcel: desde la casilla anterior para que llegue caminando; con carta, cae en Suerte (27) y sale la carta de la cárcel
function carcel(carta){const G=base(),k=me(),D=MR.D,N=MGEO.NB(),J=D.jail,L=B();   // casillas del tablero actual (el grande no es de 40)
 const to=carta?Math.max(0,L.findIndex((s,i)=>s.t=='s'&&i>=7)):D.gtj;G.jail[k]=0;G.pos[k]=(to-7+N)%N;go();
 setTimeout(()=>{if(DS!==G)return;tira(G,3,4);G.pos[k]=J;G.jail[k]=1;(G.log=G.log||[]).push({k,t:'se va a la cárcel',n:G.ln=(G.ln||0)+1});go();
  const W=7*180+200;if(carta)MRU.carta({d:'s',id:Math.max(0,D.cards.s.findIndex(c=>c.jail)),k,n:Date.now()},W);if(window.MFXJ)MFXJ.log(G,W)},700)}
function carta(d){const n=MR.D.cards[d].length;MRU.carta({d,id:Math.random()*n|0,k:me(),n:Date.now()},0)}
// caer en una colonia ajena con n casas (5 = hotel): saltos lentos al acercarse y caída que sacude (MRIT)
function caer(n){const G=base(),k=me(),N=G.players.length,o=(k+1)%N,q=[...Array(9)].map((_,j)=>(G.pos[k]+4+j)%MGEO.NB()).find(i=>B()[i].t=='p');if(q==null)return;
 G.jail[k]=0;G.own[q]=o;G.mg[q]=0;G.hs[q]=n;go();setTimeout(()=>{if(DS!==G)return;const d=(q-G.pos[k]+MGEO.NB())%MGEO.NB(),a=Math.max(1,Math.min(6,d-1));tira(G,a,d-a);G.pos[k]=q;go()},n?1500:300)}
// fin de partida ganada: el resumen (MFIN) con números de ejemplo
function fin(){const G=structuredClone(V.G),k=me(),N=G.players.length,o=(k+1)%N,L=props(),i=L.find(i=>G.own[i]===k)??L[L.length-1];
 G.phase='final';G.win=k;G.trade=null;G.auc=null;const z=()=>Array(N).fill(0);G.sx={ern:{[i]:1850},rr:z(),rp:z(),jl:z()};
 G.sx.rr[k]=2400;G.sx.rp[o]=2100;G.sx.jl[N>2?(k+2)%N:o]=3;
 // historial inventado para la gráfica: caminata al azar; los demás quiebran escalonados y el ganador sube al final
 const RD=34+N*3,h=[],v=G.players.map(()=>1500),bkr=G.players.map((_,j)=>j===k?null:Math.round(RD*(.45+.55*((j+N-k)%N)/N)));
 for(let r=0;r<=RD;r++){h.push([r,...v.map(x=>Math.max(0,Math.round(x)))]);v.forEach((x,j)=>{v[j]=j===k?x+(Math.random()-.35)*420+r*8:bkr[j]!=null&&r>=bkr[j]?0:Math.max(60,x+(Math.random()-.5)*520-(r>bkr[j]*.7?260:0))})}
 G.players.forEach((_,j)=>{if(j!==k){G.bk[j]=1;G.cash[j]=0}});
 Object.assign(G.sx,{h,bkr,db:G.players.map(()=>3+Math.floor(Math.random()*9)),tr:7,vis:{[L[2]]:14,[L[5]]:9},t0:Date.now()-4380000,t1:Date.now()});G.round=RD;MRU.demo(G)}
function real(){DS=null;if(MRU.demo)MRU.demo(null);try{st().sync(V.G,MRU.selected)}catch(_){}}
const A=[['Poner casa',casa],['Poner hotel',hotel],['Subir a hacienda',()=>hac(0)],['Subir a rascacielos',()=>hac(1)],['Vender casa',vende],['Tirar y mover',mueve],['Caer en 2 casas',()=>caer(2)],['Caer en hotel',()=>caer(5)],['Cárcel: casilla',()=>carcel(0)],['Cárcel: carta',()=>carcel(1)],['Carta de Suerte',()=>carta('s')],['Carta de Comunidad',()=>carta('c')],['Fin: gané',fin]];
function abre(){if(sh){cierra();return}if(!ok())return;sh=document.createElement('div');sh.className='ui mdm-sh';
 sh.innerHTML=`<div class="mdm-hd"><b>Animaciones</b><button class="mdm-x" aria-label="Cerrar">${UI.ico('x')}</button></div><div class="mdm-gr">${A.map((a,j)=>`<button class="ui-btn sec" data-j="${j}">${a[0]}</button>`).join('')}</div><button class="ui-btn mdm-rl">Volver a la partida</button>`;
 sh.onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.classList.contains('mdm-x'))return cierra();if(b.classList.contains("mdm-rl")){cierra();return real()}const a=A[+b.dataset.j];cierra();if(a&&ok())a[1]()};
 document.body.appendChild(sh)}
function cierra(){if(sh)sh.remove();sh=null}
function boton(){el=document.createElement('button');el.className='ui ui-rb mdm-rb';el.title='Animaciones';el.setAttribute('aria-label','Animaciones');el.innerHTML=UI.ico('jugar');el.onclick=abre;document.body.appendChild(el);
 setInterval(()=>{const on=!!ok();el.hidden=!on;if(!on){cierra();DS=null}},700)}
const css=document.createElement('style');css.textContent=`
.mdm-rb{position:fixed;right:12px;top:42%;z-index:70}.mdm-rb[hidden]{display:none}
.mdm-sh{position:fixed;right:68px;top:50%;translate:0 -50%;z-index:70;width:min(300px,calc(100vw - 92px));background:var(--ui-sheet);color:var(--ui-text);border:1px solid var(--ui-line);border-radius:var(--ui-r);box-shadow:var(--ui-shadow);padding:12px;display:flex;flex-direction:column;gap:10px;font-family:var(--ui-font)}
.mdm-hd{display:flex;align-items:center;justify-content:space-between;padding-left:6px}.mdm-hd b{font-weight:800;font-size:17px}
.mdm-x{width:44px;height:44px;border-radius:999px;border:0;background:var(--ui-chip);color:var(--ui-icon);display:flex;align-items:center;justify-content:center;cursor:pointer}.mdm-x svg{width:20px;height:20px}
.mdm-gr{display:grid;grid-template-columns:1fr 1fr;gap:8px}.mdm-gr .ui-btn{min-height:44px;padding:6px 10px;font-size:14px;line-height:1.15}`;
document.head.appendChild(css);
if(document.body)boton();else addEventListener('DOMContentLoaded',boton);
})();
