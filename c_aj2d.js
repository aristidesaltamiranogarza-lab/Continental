// c_aj2d.js — AJ2: el ajedrez de la casa en 2D (el mismo tablero de c_aj_arte.js visto desde arriba), a pantalla completa sobre la casa.
// Se ve cuando juegas sentado y elegiste 2D (AJX.es2d), o siempre desde el Plano 2D (AJL). Capas: lienzo con el tablero (nítido, a la
// densidad de la pantalla), marcas (última jugada, jaque, puntos de destino), piezas en div (se deslizan con transition) y las placas.
// Tus piezas siempre abajo. Tocar: pieza y destino; también se arrastra. Mientras cubre la pantalla, la casa no se dibuja (AJ2.tapa).
(function(){
let el=null,cv=null,capa=null,mk=null,pls=null,F=new Map(),lay=null,t0=0,kd='',arr=null,gid=0;
const A=()=>window.AJA;
const plano=()=>!!(window.AJL&&AJL.on());
const quiere=()=>{if(!window.AJX)return false;const G=AJX.g();if(plano())return !!G&&(G.st=='play'||G.st=='end');return !!(window.JGM&&JGM.on('aj')&&AJX.es2d()&&G)};
// ---------- medidas ----------
function medir(){const vw=innerWidth,vh=innerHeight,G=AJX.g(),flip=!!G&&AJX.miCol(G)===1,vert=vh>vw*1.05,corto=vh<520&&!vert;let n,x,y;
 if(vert){const top=118,bot=156;n=Math.min(vw-16,vh-top-bot);x=(vw-n)/2;y=top+Math.max(0,(vh-top-bot-n)/2)}
 else{const lado=Math.min(250,vw*.25),top=corto?12:70,bot=corto?12:92;n=Math.min(vh-top-bot,vw-2*lado);x=(vw-n)/2;y=top+Math.max(0,(vh-top-bot-n)/2)}
 return {n:Math.floor(n),x,y,flip,vert,corto}}
// casilla q → px (centro) dentro del tablero
function px(q){const B=A(),k=lay.n/B.LADO,fr=B.FR*k,sq=B.SQ*k;let f=q&7,r=q>>3;if(lay.flip){f=7-f;r=7-r}return [fr+(f+.5)*sq,fr+(7-r+.5)*sq,sq]}
function casilla(x,y){const B=A(),k=lay.n/B.LADO,fr=B.FR*k,sq=B.SQ*k;let f=Math.floor((x-fr)/sq),r=7-Math.floor((y-fr)/sq);if(f<0||f>7||r<0||r>7)return -1;if(lay.flip){f=7-f;r=7-r}return r*8+f}
// ---------- armar ----------
function arma(){A().defs();el=document.createElement('div');el.className='ui aj2';el.innerHTML=`<div class="aj2-fondo"></div><div class="aj2-pls"></div><div class="aj2-mesa"><canvas class="aj2-cv"></canvas><div class="aj2-mk"></div><div class="aj2-capa"></div></div>`;
 document.body.appendChild(el);cv=el.querySelector('.aj2-cv');capa=el.querySelector('.aj2-capa');mk=el.querySelector('.aj2-mk');pls=el.querySelector('.aj2-pls');F=new Map();gid=0;
 ['pointerdown','pointerup','pointermove','click','touchstart','touchend','wheel','contextmenu'].forEach(t=>el.addEventListener(t,e=>{if(!e.target.closest||!e.target.closest('button'))e.stopPropagation()}));
 const mesa=el.querySelector('.aj2-mesa');mesa.addEventListener('pointerdown',baja);mesa.addEventListener('pointermove',mueve);mesa.addEventListener('pointerup',sube);mesa.addEventListener('pointercancel',()=>{if(arr)suelta(-1)});
 kd='';t0=performance.now();el.classList.add('entra');const e0=el;setTimeout(()=>e0.classList.remove('entra'),900);sync()}   // la entrada una sola vez: las placas se rehacen en cada turno
function quita(){if(!el)return;el.classList.remove('entra');el.classList.add('sale');const e0=el;setTimeout(()=>e0.remove(),260);el=null;arr=null}
// ---------- dibujar ----------
function tablero(){const dpr=Math.min(2,devicePixelRatio||1),key=[lay.n,lay.flip,dpr].join();if(key===kd)return;kd=key;
 cv.width=cv.height=Math.round(lay.n*dpr);A().tablero(cv.getContext('2d'),cv.width,lay.flip,true)}
function sync(){if(!el)return;const G=AJX.g();if(!G)return;lay=medir();const mesa=el.querySelector('.aj2-mesa');
 Object.assign(mesa.style,{left:lay.x+'px',top:lay.y+'px',width:lay.n+'px',height:lay.n+'px'});tablero();
 const B=A(),k=lay.n/B.LADO,sq=B.SQ*k,nueva=G.id!==gid;gid=G.id;el.style.setProperty('--sq',sq.toFixed(1)+'px');
 // piezas: las del tablero en su casilla; las comidas se desvanecen hacia la orilla de quien las comió
 const L=AJX.piezas(G),vistos=new Set(),f=AJX.info(G),caido=G.st=='end'&&G.why=='mate'?f.ids[f.s.ks[f.s.t]]:-1;
 L.forEach(p=>{vistos.add(p.id);let d=F.get(p.id);
  if(!d||d._tp!==p.tp){const viejo=d;if(d)d.remove();d=document.createElement('div');d.className='aj2-p'+(viejo&&!nueva?' nace':'');d.innerHTML=A().svg(p.tp,p.col);d._tp=p.tp;capa.appendChild(d);F.set(p.id,d);if(nueva)d.classList.add('fijo');}
  if(p.sq>=0){const [x,y]=px(p.sq);if(!arr||arr.d!==d)d.style.transform=`translate(${(x-sq/2).toFixed(1)}px,${(y-sq/2).toFixed(1)}px)`;d.classList.remove('fuera');d._q=p.sq}
  else{const mio=p.by===(lay.flip?1:0),x=mio?lay.n+sq*.2:-sq*1.2,y=mio?lay.n-sq*1.2:sq*.2;d.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(.5)`;d.classList.add('fuera');d._q=-1}
  d.classList.toggle('cae',p.id===caido)});
 F.forEach((d,id)=>{if(!vistos.has(id)){d.remove();F.delete(id)}});
 if(nueva)requestAnimationFrame(()=>F.forEach(d=>d.classList.remove('fijo')));
 marcas(G);placas(G)}
function marcas(G){const m=AJX.marks(G),sq=A().SQ*lay.n/A().LADO;let h='';const at=(q,c,extra)=>{const [x,y]=px(q);h+=`<i class="${c}" style="transform:translate(${(x-sq/2).toFixed(1)}px,${(y-sq/2).toFixed(1)}px)${extra||''}"></i>`};
 if(m.ult)m.ult.forEach(q=>at(q,'aj2-ult'));if(m.rey>=0)at(m.rey,'aj2-rey');if(m.sel>=0)at(m.sel,'aj2-sel');
 m.dst.forEach((t,q)=>at(q,t=='x'?'aj2-x':'aj2-dot'));
 // en tu turno, un brillo muy leve en las piezas que se pueden mover (sin elegir ninguna)
 F.forEach(d=>d.classList.toggle('mov',m.sel<0&&m.src.has(d._q)));
 if(mk._h!==h){mk._h=h;mk.innerHTML=h}}
function placas(G){const me=AJX.yo(G),op=1-me,h=AJX.placa(G,op,'el')+AJX.placa(G,me,'yo2');if(pls._h!==h){pls._h=h;pls.innerHTML=h}
 pls.className='aj2-pls'+(lay.vert?' vert':lay.corto?' corto':'');pls.style.setProperty('--bx',lay.x+'px');pls.style.setProperty('--by',lay.y+'px');pls.style.setProperty('--bn',lay.n+'px')}
// ---------- tocar y arrastrar ----------
function xy(e){const r=el.querySelector('.aj2-mesa').getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]}
function baja(e){const G=AJX.g();if(!G)return;const [x,y]=xy(e),q=casilla(x,y);if(q<0)return;const m=AJX.marks(G);
 let d=null;if(m.src.has(q))F.forEach(v=>{if(v._q===q)d=v});arr={q,d,x0:x,y0:y,mov:0};if(d)try{e.currentTarget.setPointerCapture(e.pointerId)}catch(_){}}
function mueve(e){if(!arr||!arr.d)return;const [x,y]=xy(e);if(!arr.mov&&Math.hypot(x-arr.x0,y-arr.y0)<7)return;const sq=A().SQ*lay.n/A().LADO;
 if(!arr.mov){arr.mov=1;arr.d.classList.add('lleva');if(AJX.sel()!==arr.q)AJX.tap(arr.q)}arr.d.style.transform=`translate(${x-sq/2}px,${y-sq*.75}px) scale(1.15)`}
function sube(e){if(!arr)return;const [x,y]=xy(e);suelta(casilla(x,y))}
function suelta(q){const a=arr;arr=null;if(a.d)a.d.classList.remove('lleva');if(!a.mov){if(a.q>=0)AJX.tap(a.q);sync();return}
 if(q<0||q===a.q||!AJX.suelta(a.q,q))sync()}
// ---------- cada cuadro ----------
function paso(){const q=quiere();if(q&&!el)arma();else if(!q&&el)quita();if(el&&!el.isConnected)document.body.appendChild(el);
 if(el){const L=medir();if(!lay||L.n!==lay.n||L.x!==lay.x||L.y!==lay.y||L.flip!==lay.flip){el.classList.add('fijo');sync();const e=el;setTimeout(()=>e.classList.remove('fijo'),60)}}}
let cu=null,cuT=0;function tapa(){if(!el||plano())return false;const n=performance.now();cu=cu||document.getElementById('cort');if(cu&&cu.classList.contains('on'))cuT=n;return n-t0>420&&n-cuT>1500}
window.AJ2={sync,paso,tapa,on:()=>!!el};
if(window.AJX)AJX.avisa(sync);
})();
