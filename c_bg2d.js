// c_bg2d.js — BG2: el Backgammon de la casa en 2D (el mismo tablero de c_bg_arte.js visto desde arriba), a pantalla completa sobre la casa.
// Se ve cuando juegas sentado y elegiste 2D (BGX.es2d). Capas: canvas con el campo (nítido, a la densidad de la pantalla), SVG con los
// brillos de destino, fichas en div (se deslizan con transition), dados que ruedan y Deshacer/Listo sobre tu mitad izquierda.
// Tu casa siempre abajo a la derecha (p1 ve el tablero reflejado); en vertical el tablero gira y la bandeja queda abajo.
// Tocar: ficha y destino, o el destino directo; también se arrastra. Mientras cubre la pantalla, la casa no se dibuja (BG2.tapa).
(function(){
let el=null,cv=null,sv=null,capa=null,dl=null,bt=null,pls=null,F=[[],[]],lay=null,est=0,t0=0,sale=0,kd='',arr=null,nd='';
const A=()=>window.BGA,ES=s=>typeof esc=='function'?esc(s):String(s);
// en la casa: sentado y con 2D elegido; desde el Plano 2D (BGL): siempre que haya partida
const plano=()=>!!(window.BGL&&BGL.on());
const quiere=()=>{if(!window.BGX)return false;const G=BGX.g();if(plano())return !!G&&(G.st=='play'||G.st=='end');return !!(window.JGM&&JGM.on('bg')&&BGX.es2d()&&G)};
// ---------- medidas en pantalla ----------
function medir(){const B=A(),vw=innerWidth,vh=innerHeight,G=BGX.g(),s=G&&BGX.yo(G)==1?-1:1,bw=B.X1-B.X0,bh=B.Z1-B.Z0;
 const vert=vh>vw*1.05;let k,L;
 if(vert){const top=124,bot=150;k=Math.min((vw-16)/bh,(vh-top-bot)/bw);const w=bh*k,h=bw*k;L={x:(vw-w)/2,y:top+Math.max(0,(vh-top-bot-h)/2),w,h}}
 else{const top=64,bot=12,lado=Math.min(170,vw*.18);k=Math.min((vw-2*lado)/bw,(vh-top-bot)/bh);const w=bw*k,h=bh*k;L={x:(vw-w)/2,y:top+Math.max(0,(vh-top-bot-h)/2),w,h}}
 // (x,z) del tablero → px dentro del tablero: px = a*x + c*z + e, py = b*x + d*z + f
 L.k=k;L.vert=vert;L.s=s;L.m=vert?[0,k,-k*s,0,k*B.Z1,-k*B.X0]:[k,0,0,k*s,-k*B.X0,-k*B.Z0];return L}
const P=(x,z)=>{const m=lay.m;return [m[0]*x+m[2]*z+m[4],m[1]*x+m[3]*z+m[5]]};
function aTablero(px,py){const m=lay.m;if(lay.vert)return {x:(py-m[5])/m[1],z:(px-m[4])/m[2]};return {x:(px-m[4])/m[0],z:(py-m[5])/m[3]}}
function punto(x,z){const B=A();if(x>B.W/2+B.RAIL*.5)return -1;if(Math.abs(x)<B.BAR/2)return 25;if(Math.abs(x)>B.W/2||Math.abs(z)>B.D/2)return null;
 for(let i=z>0?0:12,n=i+12;i<n;i++)if(Math.abs(B.px(i)-x)<B.PW/2)return i;return null}
// ---------- armar ----------
function arma(){el=document.createElement('div');el.className='ui bg2';el.innerHTML=`<div class="bg2-fondo"></div><div class="bg2-pls"></div><div class="bg2-mesa"><canvas class="bg2-cv"></canvas><svg class="bg2-sv"></svg><div class="bg2-capa"></div><div class="bg2-dl"></div><div class="bg2-dd"></div><div class="bg2-bt"></div></div>`;
 document.body.appendChild(el);   // en body: render() rehace #app
 cv=el.querySelector('.bg2-cv');sv=el.querySelector('.bg2-sv');capa=el.querySelector('.bg2-capa');dl=el.querySelector('.bg2-dl');bt=el.querySelector('.bg2-bt');pls=el.querySelector('.bg2-pls');
 F=[0,1].map(p=>Array.from({length:15},()=>{const d=document.createElement('div');d.className='bg2-f '+(p?'k1':'k0');d.innerHTML='<i></i>';capa.appendChild(d);return d}));
 // los toques no siguen a la casa (debajo está el tablero 3D y su cámara)
 ['pointerdown','pointerup','pointermove','click','touchstart','touchend','wheel','contextmenu'].forEach(t=>el.addEventListener(t,e=>{if(!e.target.closest||!e.target.closest('button'))e.stopPropagation()}));
 const mesa=el.querySelector('.bg2-mesa');mesa.addEventListener('pointerdown',baja);mesa.addEventListener('pointermove',mueve);mesa.addEventListener('pointerup',sube);mesa.addEventListener('pointercancel',()=>{if(arr)suelta(null)});
 kd='';t0=performance.now();est=1;el.classList.add('entra');sync()}
function quita(){if(!el)return;est=2;sale=performance.now();el.classList.remove('entra');el.classList.add('sale');const e0=el;setTimeout(()=>{e0.remove()},260);el=null;arr=null}
// ---------- dibujar ----------
function campo(){const B=A(),dpr=Math.min(2,devicePixelRatio||1),key=[lay.w,lay.h,lay.s,lay.vert,dpr].join();if(key===kd)return;kd=key;
 cv.width=Math.round(lay.w*dpr);cv.height=Math.round(lay.h*dpr);const g=cv.getContext('2d'),m=lay.m;g.setTransform(m[0]*dpr,m[1]*dpr,m[2]*dpr,m[3]*dpr,m[4]*dpr,m[5]*dpr);B.campo(g,lay.k,1);
 sv.setAttribute('viewBox',`0 0 ${lay.w} ${lay.h}`);nd=''}
function sync(){if(!el)return;const B=A(),G=BGX.g();if(!G)return;lay=medir();const mesa=el.querySelector('.bg2-mesa');
 Object.assign(mesa.style,{left:lay.x+'px',top:lay.y+'px',width:lay.w+'px',height:lay.h+'px'});campo();
 const S=BGX.slots(G),k=BGX.marks(G),me=BGX.yo(G),d=2*B.R*lay.k,cnt={};
 el.style.setProperty('--bgd',d.toFixed(1)+'px');
 // fichas
 [0,1].forEach(p=>F[p].forEach((f,c)=>{const s=S[p][c],L=B.lugar(p,s),[x,y]=P(L.x,L.z);let w=d,h=d;
  if(L.de){const a=d,b=B.H*1.05*lay.k;if(lay.vert){w=b;h=a}else{w=a;h=b}}
  f.classList.toggle('de',!!L.de);f.style.width=w+'px';f.style.height=h+'px';if(!arr||arr.f!==f)f.style.transform=`translate(${(x-w/2).toFixed(1)}px,${(y-h/2).toFixed(1)}px)`;
  f.style.zIndex=s.w=='off'?1:10+L.y*6+(s.w=='p'?s.k%5:s.k);if(s.w!='off'){const key=s.w+s.i;cnt[key]=Math.max(cnt[key]||0,s.k+1)}
  f.classList.remove('mov','sel');f._p=s.w=='bar'?25:s.w=='p'?s.i:-1;f._k=s.k}));
 // la de arriba de cada punta que se puede mover; la elegida se levanta
 if(me>=0)k.src.forEach(i=>{let t=null;F[me].forEach(f=>{if(f._p===i&&(!t||f._k>t._k))t=f});if(t)t.classList.add(i===k.sel?'sel':'mov')});
 // cuántas hay cuando son más de 5
 let lb='';Object.entries(cnt).forEach(([key,n])=>{if(n<6)return;const i=+key.slice(1),w=key[0];if(w!='p')return;const L=B.lugar(0,{w:'p',i,k:n-1}),[x,y]=P(L.x,L.z);lb+=`<b style="transform:translate(${x.toFixed(1)}px,${y.toFixed(1)}px)">${n}</b>`});
 // brillos de destino y fantasma donde caería
 const nk=[...k.dst].join()+'|'+k.sel+'|'+lay.w;if(nk!==nd){nd=nk;let s='';k.dst.forEach((kind,i)=>{if(i==-1){const a=P(B.W/2+B.RAIL,-B.D/2),b=P(B.W/2+B.RAIL+B.TR,B.D/2);s+=`<rect class="bg2-gl" x="${Math.min(a[0],b[0])}" y="${Math.min(a[1],b[1])}" width="${Math.abs(b[0]-a[0])}" height="${Math.abs(b[1]-a[1])}" rx="6"/>`;return}
   const x=B.px(i),z=B.pz(i),dd=B.pd(i),q=[[x-B.PW*.47,z],[x,z+dd*B.PL],[x+B.PW*.47,z]].map(([a,b])=>P(a,b).map(v=>v.toFixed(1)).join(',')).join(' ');s+=`<polygon class="bg2-gl${kind==2?' dos':''}" points="${q}"/>`;
   const n=Math.max(0,G.pts[i]*(me?-1:1)),L=B.lugar(me,{w:'p',i,k:n}),[gx,gy]=P(L.x,L.z);s+=`<circle class="bg2-gh" cx="${gx.toFixed(1)}" cy="${gy.toFixed(1)}" r="${(d/2-1.5).toFixed(1)}"/>`});
  sv.innerHTML=`<defs><linearGradient id="bg2g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe2a0" stop-opacity=".85"/><stop offset="1" stop-color="#ffe2a0" stop-opacity=".1"/></linearGradient></defs>`+s}
 dl.innerHTML=lb;dados(G);botones(G);placas(G)}
// dados: los de quien tira en su mitad derecha (para ti, tu mitad derecha); tirada nueva = ruedan
let dk='';function dados(G){const B=A(),dd=el.querySelector('.bg2-dd'),ds=G.st=='play'?BGX.dados(G):[],me=BGX.yo(G),key=G.id+'.'+G.rn+'.'+ds.length;
 if(!ds.length){dd.innerHTML='';dk='';return}const lado=G.turn===me?1:-1,n=ds.length,sz=Math.max(30,Math.min(64,B.PW*lay.k*1.3));
 if(key!==dk){const nuevo=dk!=='';dk=key;dd.innerHTML=ds.map((x,j)=>{const xx=lado*(B.W/4+B.BAR/4)+(j-(n-1)/2)*B.PW*1.15,[px,py]=P(xx,0);
   return `<div class="bg2-d${nuevo?' rueda':''}" style="--sz:${sz.toFixed(0)}px;left:${(px-sz/2).toFixed(1)}px;top:${(py-sz/2).toFixed(1)}px;--rx:${(lado*(lay.vert?0:1)*-60).toFixed(0)}px;--ry:${(lado*(lay.vert?-60:30)).toFixed(0)}px;--rr:${(j?-1:1)*(300+j*80)}deg;animation-delay:${j*60}ms">${pips(x.v)}</div>`}).join('')}
 [...dd.children].forEach((c,j)=>c.classList.toggle('usado',!!(ds[j]&&ds[j].u)))}
const pips=v=>{const P={1:[5],2:[1,9],3:[1,5,9],4:[1,3,7,9],5:[1,3,5,7,9],6:[1,3,4,6,7,9]}[v];return Array.from({length:9},(_,i)=>`<i${P.includes(i+1)?' class="p"':''}></i>`).join('')};
// Deshacer / Listo sobre tu mitad izquierda (los dados van en la derecha)
function botones(G){const B=A(),h=BGX.botones(),[x,y]=P(-(B.W/4+B.BAR/4),0);bt.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%)`;if(bt._h!==h){bt._h=h;bt.innerHTML=h}}
function placas(G){const me=BGX.yo(G),op=1-me,j=JG3.J(),pl=k=>BGX.pl(G.p[k]),sc=G.sc||{},yo=k=>k===me;
 const una=k=>{const P=pl(k),on=G.st=='play'&&G.turn===k;return `<div class="bg2-pl ${yo(k)?'yo':'el'}${on?' on':''}"><i class="bgx-ck ${k?'k1':'k0'}"></i><span><b>${yo(k)?'Tú':ES(BGX.nombre(G.p[k]))}</b><small>${P&&P.aw?'fuera':BGX.pip(G,k)+' casillas'}</small></span>${(sc[G.p[0]]||sc[G.p[1]])?`<em>${sc[G.p[k]]||0}</em>`:''}</div>`};
 const h=una(op)+una(me);if(pls._h!==h){pls._h=h;pls.innerHTML=h}
 pls.className='bg2-pls'+(lay.vert?' vert':'');if(lay.vert){pls.style.setProperty('--py',(lay.y+lay.h+10)+'px')}}
// ---------- tocar y arrastrar ----------
function xy(e){const r=el.querySelector('.bg2-mesa').getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]}
function baja(e){const G=BGX.g();if(!G)return;const [px,py]=xy(e),b=aTablero(px,py),p=punto(b.x,b.z);if(p==null)return;const k=BGX.marks(G),me=BGX.yo(G);
 if(k.src.has(p)){let t=null;F[me].forEach(f=>{if(f._p===p&&(!t||f._k>t._k))t=f});arr={p,f:t,x0:px,y0:py,mov:0,id:e.pointerId};try{e.currentTarget.setPointerCapture(e.pointerId)}catch(_){}}
 else arr={p,f:null,x0:px,y0:py,mov:0,id:e.pointerId}}
function mueve(e){if(!arr||!arr.f)return;const [px,py]=xy(e);if(!arr.mov&&Math.hypot(px-arr.x0,py-arr.y0)<7)return;
 if(!arr.mov){arr.mov=1;arr.f.classList.add('lleva');if(BGX.sel()!==arr.p)BGX.tap(arr.p)}const w=parseFloat(arr.f.style.width),h=parseFloat(arr.f.style.height);arr.f.style.transform=`translate(${px-w/2}px,${py-h/2}px)`}
function sube(e){if(!arr)return;const [px,py]=xy(e),b=aTablero(px,py);suelta(punto(b.x,b.z))}
function suelta(p){const a=arr;arr=null;if(a.f)a.f.classList.remove('lleva');if(!a.mov){if(a.p!=null)BGX.tap(a.p);sync();return}
 if(p==null||p===a.p||!BGX.suelta(a.p,p))sync()}
// ---------- cada cuadro ----------
function paso(){const q=quiere();if(q&&!el)arma();else if(!q&&el)quita();if(el&&!el.isConnected)document.body.appendChild(el);if(el){const L=medir();if(!lay||L.w!==lay.w||L.h!==lay.h||L.s!==lay.s){el.classList.add('fijo');sync();const e=el;setTimeout(()=>e.classList.remove('fijo'),60)}}}   // girar el teléfono: las fichas no se deslizan
// tapa: el 2D cubre todo y la casa puede dejar de dibujarse (no mientras está la cortina de un cambio de piso: espera cuadros 3D)
let cu=null,cuT=0;function tapa(){if(!el||plano())return false;const n=performance.now();cu=cu||document.getElementById('cort');if(cu&&cu.classList.contains('on'))cuT=n;return n-t0>420&&n-cuT>1500}
window.BG2={sync,paso,tapa};
if(window.BGX)BGX.avisa(sync);
})();
