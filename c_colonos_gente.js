// c_colonos_gente.js — COGE: al comerciar, los otros jugadores se paran junto al tapete, de cuerpo entero (AV2D, el mismo dibujo de los retratos).
// Respiran mientras armas la oferta, piensan mientras deciden, levantan la mano felices si aceptan (tócalos para cambiar) y niegan con la cabeza si no.
// Capa fija entre el tablero (2D o 3D, z 4) y la interfaz (.m2d, z 5): nunca tapa botones. COU (c_colonos_ui.js) llama COGE.pon(e,pre) en cada dibujo.
// e: {sel, js:[{k,c,n,s}], toca(k)} o null; s: '' (mirando) | 'pi' (pensando) | 'si' | 'no'. pre: códigos que se dibujan con calma antes de hacer falta.
// En la vista 3D (COG3, c_colonos_gente3d.js) son personajes 3D en vivo y aquí solo quedan las cajas transparentes con burbuja, "Cambiar" y el toque.
// Mientras no estén todos dibujados no sale nadie (la fila de respuestas del tapete sigue a la vista); con ellos, html.cogv la esconde.
(function(){
const TAM=220,AN=.46,GIRO=.15,TIS=[0,1,2,3,4,5,6,7].map(i=>2.55+1.7*i/7),NO=[1,0,1,2,1];
const CU={},cola=[],F={};let capa=null,e0=null,fuera=0,finT=0,v3m=null,pre0='',ocup=false;
// ---------- dibujos: tira de cuadros recortada al ancho del cuerpo, guardada en CIMG ----------
const recorta=fs=>{const w=fs[0].width,h=fs[0].height,cw=Math.round(w*AN),x0=Math.round((w-cw)/2),t=document.createElement('canvas');t.width=cw*fs.length;t.height=h;
 const x=t.getContext('2d');fs.forEach((f,i)=>x.drawImage(f,x0,0,cw,h,i*cw,0,cw,h));return t};
const aUrl=cv=>new Promise(r=>cv.toBlob(b=>r(b?URL.createObjectURL(b):cv.toDataURL()),'image/png'));
const O=x=>({tam:TAM,ss:2,plano:'cuerpo',giro:GIRO,fondo:null,...x});
async function dibuja(c,q){const C=window.CIMG,vr=C?await C.ver(/c_av2d|c_avatar\.js|c_colonos_gente/):'',key=c+'|'+q;
 let u=C?await C.saca('cuerpo',vr,key,'url'):null;if(u)return u;const K=AV2D.CARAS||{};let fs;
 if(q==='i')fs=await AV2D.retrato(c,O({tis:TIS}));
 else if(q==='si')fs=[await AV2D.retrato(c,O({ges:{mano:1},...(K.feliz||{})}))];
 else{const a=await AV2D.retrato(c,O({tis:[3.4,3.4,3.4],ges:[{cy:-.32},{cy:0},{cy:.32}],...(K.triste||{})}));fs=NO.map(i=>a[i])}   // centro, un lado, centro, el otro, centro
 const cv=recorta(fs);u=await aUrl(cv);if(C)C.pon('cuerpo',vr,key,cv,120);return u}
// una a la vez; lo que hace falta ya va primero, lo demás espera a que el navegador esté libre
function pide(c,q,ya){const k=c+'|'+q;if(!c||!window.AV2D)return;if(k in CU){if(ya&&CU[k]===null&&cola.includes(k)){cola.splice(cola.indexOf(k),1);cola.unshift(k)}return}
 CU[k]=null;ya?cola.unshift(k):cola.push(k);corre()}
// en segundo plano solo cuando no estás tocando la pantalla (M2D.quieto): nunca un tirón mientras juegas
const libre=f=>window.M2D&&M2D.quieto?M2D.quieto(f):window.requestIdleCallback?requestIdleCallback(f,{timeout:4000}):setTimeout(f,600);
function corre(){if(ocup||!cola.length)return;ocup=true;const urge=e0&&e0.js&&e0.js.some(p=>cola[0].startsWith(p.c+'|'));
 (urge?f=>f():libre)(async()=>{const k=cola.shift();if(!k){ocup=false;return}const [c,q]=k.split('|');try{CU[k]=await dibuja(c,q)}catch(e){CU[k]='';console.warn('COGE',e)}ocup=false;if(e0)pon(e0);setTimeout(corre,30)})}
// ---------- dónde se paran (hasta 5: partidas de 6) ----------
// A los lados del tapete si caben grandes (horizontal: el tablero queda a la vista); si uno no alcanza, se reparten a ambos lados, como alrededor de una mesa.
// Si no, arriba del tapete con los pies detrás (vertical); de 4 en adelante en dos filas: las de atrás más chicas y entre las de adelante, todas las caras a la vista.
// Devuelve una posición por jugador, de izquierda a derecha: {x,y,w,h,esp (mira a la izquierda),z}
function lugar(R,n){const W=innerWidth,H=innerHeight,rv=document.querySelector('.co-riv'),rr=rv&&rv.getBoundingClientRect(),C=[];
 const pie=Math.min(R.bottom,H-62),hm=Math.min(250,pie-56),Ad=W-R.right-108,Ai=R.left-(rr&&rr.right<=R.left+4?rr.right+6:8)-12;   // de pie sobre la fila de botones de abajo
 // el alto que cabe en A con m figuras separadas .72 de su ancho (caras a la vista); si así salen muy chicas, se enciman más (.45)
 const cabe=(m,A)=>{const h=Math.min(hm,A/(AN*(1+(m-1)*.72)));return h>=110||m<2?h:Math.min(hm,A/(AN*(1+(m-1)*.45)))},
  fila=(m,A,h,der)=>{const w=h*AN,dx=m>1?Math.min(w*.8,(A-w)/(m-1)):0,tot=w+dx*(m-1),x0=der?R.right+8:R.left-8-tot;   // la más cercana al tapete, al frente
   return Array.from({length:m},(_,i)=>({x:x0+i*dx,y:pie-h,w,h,esp:der,z:der?m-i:i+1}))};
 const d=Ad>=Ai,A1=Math.max(Ad,Ai),h1=cabe(n,A1);if(h1>=90)C.push({v:h1,P:()=>fila(n,A1,h1,d)});
 if(n>1){const nd=Math.max(1,Math.min(n-1,Math.round(n*Ad/(Ad+Ai||1)))),ni=n-nd,h2=Math.min(cabe(nd,Ad),cabe(ni,Ai));
  if(h2>=90)C.push({v:h2*1.02,P:()=>[...fila(ni,Ai,h2,false),...fila(nd,Ad,h2,true)]})}   // a ambos lados, como alrededor de una mesa
 const tope=rr&&rr.bottom<R.top+4&&rr.right>R.left&&rr.left<R.right?rr.bottom+6:8,arriba=R.top-tope;
 if(arriba>=140){const A=W-16,cx=R.left+R.width/2,pa=R.top+28,lim=x=>Math.max(8,Math.min(W-8-x,cx-x/2));   // pa: los pies, escondidos tras el tapete
  if(n<=3){const h=Math.min(240,arriba+28,cabe(n,A)),w=h*AN,dx=n>1?Math.min(w*.8,(A-w)/(n-1)):0,x0=lim(w+dx*(n-1));
   C.push({v:h*.85,P:()=>Array.from({length:n},(_,i)=>{const x=x0+i*dx;return {x,y:pa-h,w,h,esp:n>1&&x+w/2>cx+4,z:10-Math.abs(i-(n-1)/2)*2}})})}   // tapa más tablero: vale un poco menos
  else{const nf=n-Math.floor((n-1)/2),nb=n-nf,h=Math.min(240,arriba+28,A/(AN+(nf-1)*.55)),w=h*AN,dx=Math.min(.62*h,(A-w)/(nf-1)),x0=lim(w+dx*(nf-1)),hb=h*.84,wb=hb*AN,off=(nf-1-nb)/2;
   C.push({v:h*.85,P:()=>{const P=[];for(let i=0;i<nf;i++)P.push({x:x0+i*dx,y:pa-h,w,h,z:10});
    for(let j=0;j<nb;j++){const c=x0+w/2+(j+.5+off)*dx;P.push({x:c-wb/2,y:pa-h*.14-hb,w:wb,h:hb,z:1})}   // atrás: más lejos, más chicas
    P.sort((a,b)=>a.x-b.x);P.forEach(p=>p.esp=p.x+p.w/2>cx+4);return P}})}}
 C.sort((a,b)=>b.v-a.v);return C.length?C[0].P():null}
// ---------- la capa ----------
function base(){if(capa&&capa.isConnected)return capa;capa=document.createElement('div');capa.id='coge';
 const app=document.getElementById('app');document.body.insertBefore(capa,app||document.body.firstChild);return capa}
function figura(p,i){const f=document.createElement('div');f.className='coge-f';f.dataset.k=p.k;f.dataset.c=p.c;
 f.innerHTML=`<button class="coge-in" type="button" tabindex="-1" style="--d:${i*80}ms"><i class="coge-im" style="animation-delay:-${(p.k*.77%3.4).toFixed(2)}s"></i><span class="coge-bu" aria-hidden="true"><i></i><i></i><i></i></span><span class="coge-ok"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>Cambiar</span></button>`;
 f.firstChild.onclick=()=>{const e=e0,x=e&&e.js&&e.js.find(q=>q.k===p.k);if(x&&x.s==='si'&&e.toca)e.toca(p.k)};return f}
function sale(f){if(f.classList.contains('sale'))return;f.classList.add('sale');setTimeout(()=>f.remove(),230)}
function vacia(){fuera=0;finT=0;if(window.COG3)COG3.vacia();document.documentElement.classList.remove('cogv');if(capa)[...capa.children].forEach(sale);for(const k in F)delete F[k]}
// trato cerrado: los demás se van y tu socio festeja un momento antes de irse
function fiesta(k){clearTimeout(fuera);fuera=0;e0=null;const f=F[k];if(capa)[...capa.children].forEach(x=>{if(x!==f)sale(x)});
 if(!f||f.classList.contains('sale')){vacia();return}if(window.COG3&&COG3.listo())COG3.fiesta(k);const u=!f.classList.contains('v3')&&CU[f.dataset.c+'|si'];if(u){f.dataset.u=u;f.querySelector('.coge-im').style.backgroundImage=`url(${u})`}
 f.classList.remove('pi','no');f.classList.add('si','fin');clearTimeout(finT);finT=setTimeout(vacia,1300)}
function pon(e,pre){
 if(pre&&pre.join()!==pre0){pre0=pre.join();const L=pre.slice();setTimeout(()=>{if(window.COG3&&COG3.listo())return;for(const q of ['i','si','no'])L.forEach(c=>pide(c,q))},8000)}   // en 3D no hacen falta
 if(e&&e.fin!=null)return fiesta(e.fin);
 const v3=!!(window.COG3&&COG3.listo());if(v3m!==null&&v3!==v3m)vacia();v3m=v3;   // cambiaste de 2D a 3D o al revés
 const el=e&&document.querySelector(e.sel);if(!el){e0=null;if(!finT&&!fuera&&capa&&capa.childElementCount)fuera=setTimeout(vacia,260);return}   // un respiro: entre el tapete y tu oferta no se van
 clearTimeout(fuera);fuera=0;clearTimeout(finT);finT=0;e0=e;
 if(!v3){for(const p of e.js){pide(p.c,'i',1);if(p.s==='si'||p.s==='no')pide(p.c,p.s,1)}
  if(!e.js.every(p=>CU[p.c+'|i'])){vacia();e0=e;return}}
 const an=el.getAnimations?el.getAnimations().filter(a=>a.playState==='running'&&a.effect&&a.effect.getComputedTiming().iterations!==Infinity):[];
 if(an.length){Promise.all(an.map(a=>a.finished)).then(()=>{if(e0===e)pon(e)}).catch(()=>{});return}   // el tapete termina de entrar y luego suben ellos
 const P=lugar(el.getBoundingClientRect(),e.js.length);if(!P){vacia();return}const C=base(),vivos=new Set();document.documentElement.classList.add('cogv');
 e.js.forEach((p,i)=>{let f=F[p.k];if(!f||!f.isConnected||f.classList.contains('sale')){f=F[p.k]=figura(p,i);C.appendChild(f)}vivos.add(f);const q=P[i];
  const s=v3?p.s||'':p.s&&CU[p.c+'|'+p.s]?p.s:p.s==='pi'?'pi':'',u=v3?'':CU[p.c+'|'+(s==='si'||s==='no'?s:'i')],im=f.querySelector('.coge-im');
  if(!v3&&f.dataset.u!==u){f.dataset.u=u;im.style.backgroundImage=`url(${u})`}
  f.className=`coge-f ${s}${q.esp?' esp':''}${v3?' v3':''}`;f.dataset.par=i%2;f.style.cssText=`width:${q.w.toFixed(1)}px;height:${q.h.toFixed(1)}px;transform:translate(${q.x.toFixed(1)}px,${q.y.toFixed(1)}px);z-index:${q.z}`;
  const b=f.firstChild;if(s==='si'){b.removeAttribute('tabindex');b.setAttribute('aria-label','Cambiar con '+p.n)}else{b.tabIndex=-1;b.setAttribute('aria-label',p.n)}});
 [...C.children].forEach(f=>{if(!vivos.has(f))sale(f)});for(const k in F)if(!vivos.has(F[k]))delete F[k];
 if(v3)COG3.pon(e.js.map((p,i)=>({k:p.k,c:p.c,s:p.s||'',...P[i]})))}
window.COGE={pon,lugar,_:{CU,cola}};
})();
