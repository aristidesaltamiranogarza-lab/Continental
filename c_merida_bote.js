// Mérida en Venta: el bote de vacaciones en el centro del tablero (MBOT). El servidor cuenta en G.pb los billetes con que se pagó
// (BIL = 500, 100, 50, 20, 10, 5, 1); aquí se apilan: cada denominación en su montón, papel tintado como el billete que vuela (MDIN).
// 3D: MBOT.s3(THREE,SC,G,wake) desde sync de c_merida3d.js; los billetes nuevos caen girando, al cobrarse vuelan hacia arriba y se van.
// 2D: MBOT.h2(el,G) pinta la pila en .m2pot de c_merida2d.js. Medio: máximo 5 hojas por montón; Alto: 8.
(()=>{
const BIL=[500,100,50,20,10,5,1],PAP=['#f7a24a','#f4e1b8','#e1d5ea','#d6e8d3','#d3e1ef','#f6d7cf','#f6f1e6'];
const RM=()=>{try{return matchMedia('(prefers-reduced-motion: reduce)').matches}catch(_){return false}};
const tope=()=>window.coCal&&coCal()==='medio'?5:8,fmt=v=>'$'+v;
// lugar del bote: sobre el eje, lejos de los mazos (diagonal) y del logo (la otra diagonal)
const PX=0,PZ=3.0,Y=.106,BW=.56,BH=.27,DY=.0055;
// montones alrededor del centro del bote; semilla fija por montón para que no salten al rehacer
const LUG=[[0,0],[.4,-.16],[-.4,-.14],[.26,.22],[-.26,.24],[.62,.06],[-.62,.04]];
const rnd=s=>{const x=Math.sin(s*12.9898)*43758.5453;return x-Math.floor(x)};
let T=null,SC=null,grp=null,mats=[],geo=null,hojas=[],ant=null,FX=[];
function tex(j){const c=document.createElement('canvas');c.width=256;c.height=124;const g=c.getContext('2d');
 g.fillStyle=PAP[j];g.fillRect(0,0,256,124);g.strokeStyle='rgba(26,23,20,.55)';g.lineWidth=5;g.strokeRect(5,5,246,114);g.lineWidth=2;g.strokeRect(14,14,228,96);
 g.globalAlpha=.18;g.lineWidth=2;for(let k=0;k<3;k++){g.beginPath();for(let x=0;x<=256;x+=8){const y=26+36*k+4*Math.sin(x/14+k);x?g.lineTo(x,y):g.moveTo(x,y)}g.stroke()}g.globalAlpha=1;
 g.fillStyle='#1a1714';g.font='800 46px Nunito,Arial,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(fmt(BIL[j]),128,64);
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t}
function arma(THREE,sc){T=THREE;SC=sc;grp=new T.Group();grp.position.set(PX,Y,PZ);SC.add(grp);geo=new T.BoxGeometry(BW,.004,BH);
 mats=BIL.map((_,j)=>{const m=new T.MeshStandardMaterial({map:tex(j),roughness:.9});return [new T.MeshStandardMaterial({color:PAP[j],roughness:.9}),m]})}
// hoja n del montón j: posición y giro fijos
function pose(j,n){const [lx,lz]=LUG[j],s=j*17+n*3.1;return {x:lx+(rnd(s)-.5)*.08,z:lz+(rnd(s+1)-.5)*.06,y:n*DY,r:(rnd(s+2)-.5)*.5+(j%2?.3:-.2)}}
function hoja(j,n){const M=mats[j],m=new T.Mesh(geo,[M[0],M[0],M[1],M[0],M[0],M[0]]);m.castShadow=false;m.receiveShadow=true;const p=pose(j,n);
 m.position.set(p.x,p.y,p.z);m.rotation.y=p.r;m.userData={j,n};grp.add(m);return m}
function s3(THREE,sc,G,wake){if(!G||!G.o)return;if(!grp||SC!==sc)arma(THREE,sc);const on=G.o.pot&&G.pb;grp.visible=!!on;if(!on){ant=null;return}
 const tp=tope(),cnt=G.pb.map(c=>Math.min(c,tp)),k=cnt.join(',');if(k===ant)return;const prev=ant?ant.split(',').map(Number):null;ant=k;const now=performance.now(),rm=RM();
 // se cobró el bote: todas las hojas suben y se desvanecen
 if(prev&&cnt.every(c=>!c)&&prev.some(c=>c)){hojas.forEach((m,i)=>FX.push({m,t0:now+i*25,d:620,k:'va',y0:m.position.y}));hojas=[];wake(1400);return}
 const quedan=[];hojas.forEach(m=>{if(m.userData.n<cnt[m.userData.j])quedan.push(m);else grp.remove(m)});hojas=quedan;let q=0;
 cnt.forEach((c,j)=>{const ya=hojas.filter(m=>m.userData.j===j).length;for(let n=ya;n<c;n++){const m=hoja(j,n);hojas.push(m);if(prev&&!rm){m.visible=false;FX.push({m,t0:now+q*70,d:520,k:'cae',y1:m.position.y,r1:m.rotation.y});q++}}});
 if(q)wake(800+q*70)}
// animaciones (las llama el loop de c_merida3d.js cada cuadro mientras haya)
function paso(now){if(!FX.length)return false;FX=FX.filter(f=>{let e=(now-f.t0)/f.d;if(e<0)return true;e=Math.min(1,e);const m=f.m;
 if(f.k=='cae'){m.visible=true;const b=1-Math.pow(1-e,3);m.position.y=f.y1+(1-b)*.7;m.rotation.y=f.r1+(1-b)*2.4;m.rotation.z=(1-b)*.6}
 else{m.position.y=f.y0+e*.8;m.rotation.y+=.08;m.scale.setScalar(1-e*.6);if(e>=1)grp.remove(m)}
 return e<1});return true}
// 2D: hojas de papel en abanico, montón por denominación, y el total chico abajo
function h2(el,G){if(!el)return;const on=G&&G.o&&G.o.pot&&G.pb;const k=on?G.pb.join(',')+'|'+G.pot:'';if(el.dataset.k===k)return;el.dataset.k=k;if(!on||!G.pot){el.innerHTML='';return}
 const tp=tope();let h='';G.pb.forEach((c,j)=>{for(let n=0;n<Math.min(c,tp);n++){const p=pose(j,n);h+=`<i class="mb-h" style="--x:${(p.x*1.6).toFixed(2)};--z:${(p.z*1.6).toFixed(2)};--r:${(p.r*57).toFixed(0)}deg;--n:${n};background:${PAP[j]}"><b>${BIL[j]}</b></i>`}});
 el.innerHTML=`<span class="mb-p">${h}</span><span class="mb-t">${window.MR?MR.$m(G.pot):fmt(G.pot)}</span>`}
const css=document.createElement('style');css.textContent=`
.m2pot .mb-p{position:relative;display:block;width:calc(var(--u)*1.6);height:calc(var(--u)*.9)}
.m2pot .mb-h{position:absolute;left:50%;top:50%;width:calc(var(--u)*.56);height:calc(var(--u)*.27);margin:calc(var(--u)*-.135) 0 0 calc(var(--u)*-.28);border:1.5px solid rgba(26,23,20,.55);border-radius:2px;box-sizing:border-box;
 transform:translate(calc(var(--x)*var(--u)*.6),calc(var(--z)*var(--u)*.6 - var(--n)*1.5px)) rotate(var(--r));box-shadow:0 1px 1px rgba(0,0,0,.18);display:flex;align-items:center;justify-content:center;animation:mbIn .45s cubic-bezier(.3,1.4,.5,1) both}
.m2pot .mb-h b{font-size:calc(var(--u)*.11);font-weight:800;color:#1a1714}
.m2pot .mb-t{display:block;text-align:center;font-size:calc(var(--u)*.2);font-weight:800}
@keyframes mbIn{from{opacity:0;translate:0 -12px}to{opacity:1;translate:0 0}}
@media (prefers-reduced-motion:reduce){.m2pot .mb-h{animation:none}}`;document.head.appendChild(css);
window.MBOT={s3,paso,h2};
})();
