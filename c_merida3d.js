// Mérida en Venta 3D: el tablero sobre una mesa de madera en el cuarto del Continental 3D (C3D.buildRoom), fichas yucatecas de metal con base
// del color de cada jugador, flechas que rebotan encima de cada ficha, casas y hoteles con arcos, dados que ruedan y tema Menta u Oscuro.
// Lo maneja c_meridaui.js como window.M3 (ok, show, layout, theme, follow, sync, cam, look); c_merida_enfoque.js usa focus y blink. NO cambia reglas ni servidor.
// Cámara: 1 dedo mueve; 2 dedos acercan, giran e inclinan; ratón: arrastrar mueve, clic derecho (o Shift) gira, rueda acerca. Doble toque recentra.
(function(){
if(typeof THREE==='undefined'||!window.MR){console.warn('Mérida 3D: falta Three.js o c_merida.js');return}
const D=MR.D,B=MR.B,K=2048/12,K3=window.C3D||null,TOPT=1.5,KMIN=.7,KMAX=4.5,HOP=180,RS=1.6;
let EL=.95,R,SC,CA,root,cv,ready=false,failed=false,shown=false,W=0,H=0,dyn,selM,ring,rollN=-1,rollT=-1e9,dynKey='',theme='',MK='',topMat,envT=null,M1,M2,raf=0,G0=null,selI=-1;
let fol=true,back=null,touched=false,fitD=30,fitV=30,fitTop=30,lastTap=0,lastXY=[0,0],pin=null,LT={},room=null,tPrev=0,fontsOk=false,W0=0;
const ins={t:0,r:0,b:0,l:0},toks=[],arrs=[],anim=[],shownPos=[],dice=[],faces=[],ptr=new Map(),ray=new THREE.Raycaster(),P2=new THREE.Vector2(),PL0=new THREE.Plane(new THREE.Vector3(0,1,0),-.11);
const VW={x:0,z:0,k:1,a:0,t:EL},VT={x:0,z:0,k:1,a:0,t:EL},VK=['x','z','k','a','t'],v3=(x,y,z)=>new THREE.Vector3(x,y,z),wrapA=a=>Math.atan2(Math.sin(a),Math.cos(a));
const css=document.createElement('style');css.textContent=`#m3root{position:fixed;inset:0;z-index:1;display:none;background:radial-gradient(ellipse at 50% 45%,#3a2c20 0%,#140e09 75%);touch-action:none;-webkit-user-select:none;user-select:none}
#m3root canvas{display:block;width:100%;height:100%;touch-action:none;outline:none}`;document.head.appendChild(css);
// ---- geometría del tablero: 12x12, esquinas de 1.5 y casillas de 1. Lado 0 abajo (z+), 1 izquierda, 2 arriba, 3 derecha ----
const cpos=i=>MGEO.cpos(i),side=i=>MGEO.side(i),sqAt=(x,z)=>MGEO.sqAt(x,z),INW=[[0,-1],[1,0],[0,1],[-1,0]],NB=()=>MGEO.NB(),JL=()=>MGEO.jail(),GJ=()=>MGEO.gtj(),TW=i=>MGEO.tw(i);
// ---- texturas del tablero (una por tema) ----

const PAL={menta:{bg:'#cde6d0',ln:'#18201b',tx:'#18201b',sb:'#33413a',c0:'#d8ecda',c1:'#c3dcc6'},oscuro:{bg:'#1f2a25',ln:'#5f7469',tx:'#e9f0eb',sb:'#a7b8ae',c0:'#28352f',c1:'#1a231f'}},TX={};
function wrapT(g,t,mw){const w=t.split(' '),L=[];let l='';w.forEach(x=>{const y=l?l+' '+x:x;if(g.measureText(y).width>mw&&l){L.push(l);l=x}else l=y});if(l)L.push(l);return L}
const cornerArt={};
// íconos de la Clásica: mismo tamaño respecto a la casilla en todas (y en 2D, c_merida2d.js); SYMK corrige el margen de cada PNG para que se vean parejos
const SYMK={c:1,s:1.25,r:.9,lujo:1,luz:1.02,agua:1.03,diamante:1};
function loadCorners(th){
 if(cornerArt[th])return;
 cornerArt[th]={};
 Promise.all(["salida","carcel","parking","policia","logo","c","s","r","lujo","luz","agua","diamante"].map((name,index)=>new Promise(done=>{
  const img=new Image();
  img.onload=()=>{if(index>=5){img.cls=1;img.sc=SYMK[name]||1}cornerArt[th][index<5?index:name]=img;done()};
  img.onerror=()=>done();
  img.src=index>=5?"modelos/merida/clasico-ficha-"+name+(name==="r"&&th==="oscuro"?"-oscuro":"")+".png":name==="logo"?"modelos/merida/clasico-logo.png":"modelos/merida/clasico-"+name+(th==="oscuro"?"-oscuro":"")+"-v2.png";
 }))).then(()=>{
  for(const k in TX){TX[k].dispose();delete TX[k]}
  if(topMat&&theme){topMat.map=boardTex(theme);topMat.needsUpdate=true;wake()}
 });
}
// logo del Va y Ven en sus casillas (solo con nombres de Mérida); al cargar se rehace la textura del tablero
let VYV=null;const LOGO={};{const ld=(u,f)=>{const im=new Image();im.onload=()=>{f(im);for(const k in TX){TX[k].dispose();delete TX[k]}if(topMat&&theme&&D.tema==='merida'){topMat.map=boardTex(theme);topMat.needsUpdate=true;wake()}};im.src=u};ld('modelos/merida/vayven.webp?v=2',im=>VYV=im);ld('modelos/merida/cfe.webp',im=>LOGO.CFE=im);ld('modelos/merida/japay.webp',im=>{im.sc=.72;LOGO.JAPAY=im});ld('modelos/merida/gas.webp',im=>{im.sc=.72;LOGO.Gas=im});ld('modelos/merida/suerte.webp',im=>{im.sc=1;LOGO.s=im});ld('modelos/merida/comunidad.webp',im=>{im.sc=.9;LOGO.c=im});ld('modelos/merida/predial.webp',im=>{im.sc=.6;LOGO['Impuesto predial']=im});ld('modelos/merida/sat.webp',im=>{im.sc=.6;LOGO['Pago al SAT']=im})}
let classicFontLoad;
function boardTex(th){
 if(D.tema==='clasica'&&document.fonts&&!classicFontLoad){
  classicFontLoad=document.fonts.load('500 16px MonopolyInline').then(()=>{
   for(const k in TX)if(k.endsWith('|clasica')){TX[k].dispose();delete TX[k]}
   if(topMat&&theme&&D.tema==='clasica'){topMat.map=boardTex(theme);topMat.needsUpdate=true;wake()}
  }).catch(()=>{});
 }
 const tk=th+'|'+D.key;if(TX[tk])return TX[tk];const P=th==='menta'&&D.tema==='clasica'?{...PAL.menta,bg:'#97bda4',c0:'#99bfa6',c1:'#95bba2'}:PAL[th],c=document.createElement('canvas');c.width=c.height=2048;const g=c.getContext('2d'),F='Archivo,"Segoe UI","Noto Sans",system-ui,sans-serif';
 g.fillStyle=P.bg;g.fillRect(0,0,2048,2048);const gr=g.createRadialGradient(1024,1024,80,1024,1024,860);gr.addColorStop(0,P.c0);gr.addColorStop(1,P.c1);g.fillStyle=gr;g.fillRect(256,256,1536,1536);
 // logo en diagonal, como el de la caja
 const us=D.tema==='clasica';
 // placa del nombre: la de la Clásica (imagen de 1080x232 a -45°) y la de Mérida del mismo tamaño y giro
 g.save();g.translate(1024,1024);g.rotate(-45*Math.PI/180);g.textAlign='center';g.textBaseline='middle';g.font='900 120px '+F;
 const title=us?'MONOPOLY':'MÉRIDA EN VENTA';if(us)g.font='bold 175px Arial,sans-serif';
 const logo=us&&cornerArt[th]?.[4];
 if(logo){g.drawImage(logo,-540,-116,1080,232)}else{
 g.fillStyle='#18201b';g.fillRect(-540,-116,1080,232);g.fillStyle='#fff';g.fillRect(-533,-109,1066,218);g.fillStyle='#d7261e';g.fillRect(-526,-102,1052,204);
 const mw0=g.measureText(title).width;if(mw0>972)g.font=`900 ${Math.floor((us?175:120)*972/mw0)}px ${F}`;
 g.fillStyle='#fff';g.fillText(title,0,6);g.fillStyle=P.sb;g.font='italic 600 56px Georgia,serif';if(!us)g.fillText(D.lema||'',0,185)}g.restore();
 // las pilas de cartas son de c_merida_mazo.js (sin contorno debajo: asomaba junto a la carta)
 for(let i=0;i<NB();i++){const s=B[i],[x,z]=cpos(i),cor=MGEO.cor(i),w=TW(i)*K,h=1.5*K;g.save();g.translate((x+6)*K,(z+6)*K);g.rotate(side(i)*Math.PI/2);
  g.fillStyle=P.bg;g.fillRect(-w/2,-h/2,w,h);g.strokeStyle=P.ln;g.lineWidth=5;g.strokeRect(-w/2,-h/2,w,h);g.textAlign='center';g.textBaseline='middle';
  if(cor){
   loadCorners(th);
   const art=cornerArt[th][i/D.L];
   if(art){g.rotate(-side(i)*Math.PI/2);const z=i/D.L==2?1.1:1;g.drawImage(art,-w*.46*z,-h*.46*z,w*.92*z,h*.92*z);g.restore();continue}
  }
  let symbol,y=-h/2+20;const nm=s.n.toUpperCase();
  if(s.t=='p'){g.fillStyle=D.gcol[s.g];g.fillRect(-w/2,-h/2,w,.3*K);if(window.MTAB&&MTAB.banda)MTAB.banda(g,w,h,i);g.strokeRect(-w/2,-h/2,w,.3*K);y+=.3*K+8}
  else if(!cor){
   symbol=us&&cornerArt[th]?.[s.t==='tax'&&s.v===200?'diamante':s.t==='tax'&&s.v===100?'lujo':s.t==='u'?({0:'luz',1:'agua'})[D.TEMAS.clasica.u.indexOf(s.n)]:s.t];
   if(!symbol&&s.t=='r'&&VYV&&D.tema==='merida')symbol=VYV;
   if(!symbol&&D.tema==='merida'&&'u tax s c'.split(' ').includes(s.t))symbol=LOGO[s.t=='s'||s.t=='c'?s.t:s.n]||null;   // logos y dibujos de la edición Mérida
   if(!symbol){MIC.draw(g,MIC.sq(s),0,-h/2+.34*K,70,P.tx);y+=.6*K}}
  const weight=us?500:800,family=us?'MonopolyInline,Arial,sans-serif':F;let fs=cor?40:31;g.font=`${weight} ${fs}px ${family}`;const mw=Math.max(...nm.split(' ').map(t=>g.measureText(t).width)),lim=w-22;if(mw>lim){fs=Math.floor(fs*lim/mw);g.font=`${weight} ${fs}px ${family}`}
  const L=wrapT(g,nm,lim);g.fillStyle=P.tx;
  if(symbol){
   const top=y+12+(L.length-.5)*fs*1.08+3,bottom=h/2-(s.p||s.v?47:9);
   const size=symbol.cls?w*.72:Math.max(0,Math.min(w*.87,bottom-top));
   {const r=symbol.naturalHeight/symbol.naturalWidth||1,z=size*(symbol.sc||1),sw=r>1?z/r:z,sh=sw*r;g.drawImage(symbol,-sw/2,(top+bottom-sh)/2,sw,sh)}   // logos anchos: mismo ancho que los íconos de la Clásica
  }
  if(cor){L.forEach((l,j)=>g.fillText(l,0,-h/2+40+j*fs*1.08));
   // el ícono va debajo del nombre (con nombres de 3 renglones se encimaba) y se achica si no cabe
   {const t=-h/2+40+(L.length-.5)*fs*1.08+10,bt=s.s?h/2-62:h/2-14,z=Math.min(120,bt-t);MIC.draw(g,MIC.sq(s),0,Math.max(-14,t+z/2),z,P.tx);g.fillStyle=P.tx}if(s.s){g.fillStyle=P.sb;g.font=us?'500 28px MonopolyInline,Arial,sans-serif':'600 28px '+F;g.fillText(s.s,0,h/2-36)}}
  else{L.forEach((l,j)=>g.fillText(l,0,y+12+j*fs*1.08));const pr=s.p||s.v;if(pr){g.fillStyle=P.sb;g.font=us?'500 30px MonopolyInline,Arial,sans-serif':'700 30px '+F;g.fillText('$'+pr,0,h/2-30)}}
  g.restore()}
 if(window.MTAB)MTAB.ao(g,NB());   // ranuras horneadas
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=R.capabilities.getMaxAnisotropy();return TX[tk]=t}
function pipTex(v){const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');g.fillStyle='#fbf7ec';g.fillRect(0,0,128,128);
 const P={1:[[64,64]],2:[[34,34],[94,94]],3:[[30,30],[64,64],[98,98]],4:[[34,34],[94,34],[34,94],[94,94]],5:[[30,30],[98,30],[64,64],[30,98],[98,98]],6:[[34,28],[94,28],[34,64],[94,64],[34,100],[94,100]]};
 g.fillStyle=v==1?'#d7261e':'#1d1d1d';P[v].forEach(([x,y])=>{g.beginPath();g.arc(x,y,v==1?18:12,0,7);g.fill()});
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t}
// reflejos para el metal de las fichas: un cielo cálido con un par de "ventanas" brillantes
function mkEnv(){const pm=new THREE.PMREMGenerator(R),es=new THREE.Scene(),c=document.createElement('canvas');c.width=16;c.height=256;const g=c.getContext('2d'),gr=g.createLinearGradient(0,0,0,256);
 gr.addColorStop(0,'#fffaf0');gr.addColorStop(.42,'#d9cfc0');gr.addColorStop(.52,'#6d5b49');gr.addColorStop(1,'#1d1610');g.fillStyle=gr;g.fillRect(0,0,16,256);
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;es.add(new THREE.Mesh(new THREE.SphereGeometry(20,32,16),new THREE.MeshBasicMaterial({map:t,side:THREE.BackSide})));
 [[9,9,5],[-9,7,-6],[2,13,-9]].forEach(([x,y,z])=>{const m=new THREE.Mesh(new THREE.BoxGeometry(6,2.5,6),new THREE.MeshBasicMaterial({color:new THREE.Color(5,4.8,4.4)}));m.position.set(x,y,z);m.lookAt(0,0,0);es.add(m)});
 envT=pm.fromScene(es,.02).texture;pm.dispose()}
// ---- piezas: figuras de metal sobre una base del color del jugador ----
const std=(c,r=.6,o={})=>new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:r},o));
function add(G,geo,m,x=0,y=0,z=0,rx=0,ry=0,rz=0){const s=new THREE.Mesh(geo,m);s.position.set(x,y,z);s.rotation.set(rx,ry,rz);s.castShadow=true;G.add(s);return s}
const cyl=(a,b,h,n=20)=>new THREE.CylinderGeometry(a,b,h,n),box=(a,b,c)=>new THREE.BoxGeometry(a,b,c);
function piece(k){const G=new THREE.Group(),T=k%6,c=new THREE.Color(MR.pc(k)),P=new THREE.Group();
 add(G,cyl(.27,.3,.08,36),std(c,.35,{metalness:.15,emissive:c,emissiveIntensity:.22}),0,.04);add(G,new THREE.TorusGeometry(.285,.018,8,44),M1,0,.08,0,Math.PI/2);
 P.position.y=.03;G.add(P);
 if(T==0){add(P,cyl(.27,.27,.025,32),M1,0,.08);add(P,cyl(.12,.135,.16,24),M1,0,.17);add(P,cyl(.1,.12,.02,24),M1,0,.255);add(P,new THREE.TorusGeometry(.13,.016,8,28),M2,0,.11,0,Math.PI/2)}
 else if(T==1){add(P,cyl(.02,.02,.36,10),M2,-.17,.21);add(P,cyl(.02,.02,.36,10),M2,.17,.21);
  for(let j=0;j<6;j++){const z=-.075+j*.03,cv=new THREE.CatmullRomCurve3([[-.16,.34],[-.08,.2],[0,.16],[.08,.2],[.16,.34]].map(([x,y])=>v3(x,y,z)));add(P,new THREE.TubeGeometry(cv,16,.016,6),j%2?M2:M1)}
  add(P,cyl(.005,.005,.2,4),M1,-.17,.38,0,Math.PI/2);add(P,cyl(.005,.005,.2,4),M1,.17,.38,0,Math.PI/2)}
 else if(T==2){const wh=new THREE.TorusGeometry(.065,.018,8,20);add(P,wh,M2,-.13,.1,.08,0,Math.PI/2);add(P,wh,M2,.13,.1,.08,0,Math.PI/2);add(P,wh,M2,0,.1,-.16,0,Math.PI/2);
  add(P,box(.3,.06,.16),M1,0,.17,.08);add(P,box(.3,.12,.03),M1,0,.23,0);add(P,box(.04,.04,.26),M2,0,.13,-.06);add(P,box(.34,.015,.22),M1,0,.39,.07);
  [[-.15,.15],[.15,.15],[-.15,-.01],[.15,-.01]].forEach(([x,z])=>add(P,cyl(.009,.009,.2,6),M2,x,.29,z));add(P,box(.08,.03,.06),M2,0,.22,-.14);add(P,cyl(.007,.007,.2,6),M2,0,.23,-.08,0,0,Math.PI/2)}
 else if(T==3){add(P,cyl(.2,.2,.05,32),M1,0,.08);add(P,cyl(.18,.18,.015,32),M2,0,.11);[[.07,.04],[-.06,.07],[0,-.08],[-.09,-.04]].forEach(([x,z])=>add(P,cyl(.045,.045,.02,16),M1,x,.125,z));
  for(let j=0;j<7;j++){const a=j*.9;add(P,new THREE.TorusGeometry(.028,.008,6,12),M1,Math.cos(a)*.1,.137,Math.sin(a)*.1,Math.PI/2)}}
 else if(T==4){add(P,cyl(.1,.16,.34,28),M1,0,.22);add(P,box(.07,.06,.06),M1,-.13,.33,0,0,0,.5);add(P,box(.07,.06,.06),M1,.13,.33,0,0,0,-.5);add(P,new THREE.SphereGeometry(.055,16,12),M1,0,.43);
  add(P,new THREE.TorusGeometry(.13,.012,6,28),M2,0,.12,0,Math.PI/2);add(P,new THREE.TorusGeometry(.1,.01,6,28),M2,0,.32,0,Math.PI/2);add(P,new THREE.TorusGeometry(.05,.013,6,4),M2,0,.38,.09,0,0,Math.PI/4)}
 else{add(P,box(.26,.28,.1),M1,0,.2);add(P,box(.08,.14,.08),M1,-.16,.27,0,0,0,.45);add(P,box(.08,.14,.08),M1,.16,.27,0,0,0,-.45);add(P,box(.12,.03,.1),M1,0,.355);
  [-.08,-.04,.04,.08].forEach(x=>add(P,box(.01,.26,.01),M2,x,.2,.053));for(let j=0;j<5;j++)add(P,cyl(.008,.008,.008,8),M2,0,.32-j*.055,.055,Math.PI/2)}
 P.scale.setScalar(1.18);G.userData.P=P;figura(G,k);return G}
// figuras de metal hechas en Blender (blender/merida_fichas.py → modelos/merida/fichas.glb): cada jugador la que eligió (MR.ti);
// mientras baja el GLB se ve la figura de código de arriba
let FIG=null,figP=null;
function figCarga(){if(figP||!window.CGLB)return;figP=CGLB.cargador().then(L=>L.loadAsync('modelos/merida/fichas.glb?v=1')).then(gl=>{FIG={};gl.scene.children.forEach(o=>FIG[o.name]=o);
 toks.forEach((t,k)=>t&&figura(t,k));wake()}).catch(e=>console.warn('Mérida: fichas',e))}
function figura(G,k){const id=MR.D.tok[MR.ti(k)][1],f=FIG&&FIG[id];if(!f||G.userData.fi===id)return;const P=G.userData.P;while(P.children.length)P.remove(P.children[0]);
 const c=f.clone(true),w=new THREE.Group();c.traverse(o=>{if(!o.isMesh)return;o.material=/M2/.test(o.material.name)?M2:M1;o.castShadow=true});w.add(c);w.position.y=.045;P.add(w);G.userData.fi=id}
// flecha plana del color del jugador que siempre mira a la cámara; en la tuya dice "TÚ"
function arrow(k){const col=MR.pc(k),me=k===V.me,c=document.createElement('canvas');c.width=128;c.height=me?232:164;const g=c.getContext('2d'),y0=me?68:0;
 const P=()=>{g.beginPath();g.moveTo(44,y0+10);g.lineTo(84,y0+10);g.lineTo(84,y0+74);g.lineTo(114,y0+74);g.lineTo(64,y0+152);g.lineTo(14,y0+74);g.lineTo(44,y0+74);g.closePath()};
 g.lineJoin='round';P();g.lineWidth=16;g.strokeStyle='rgba(0,0,0,.35)';g.save();g.translate(3,5);g.stroke();g.restore();P();g.lineWidth=12;g.strokeStyle='#fff';g.stroke();g.fillStyle=col;g.fill();
 g.fillStyle='rgba(255,255,255,.28)';g.fillRect(50,y0+16,10,54);
 if(me){g.fillStyle='#fff';g.beginPath();g.roundRect?g.roundRect(14,4,100,58,16):g.rect(14,4,100,58);g.fill();g.fillStyle=col;g.beginPath();g.roundRect?g.roundRect(20,10,88,46,11):g.rect(20,10,88,46);g.fill();
  g.fillStyle='#fff';g.font='900 34px Archivo,system-ui,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('TÚ',64,35)}
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,depthTest:false,transparent:true}));
 s.center.set(.5,12/c.height);s.renderOrder=10;s.userData.r=c.height/c.width;return s}
// casas verdes con techo de dos aguas y hoteles rojos con arcos (toque colonial)
let HM=null;
function house(hotel){const pz=window.MPZ&&MPZ.casa(hotel);if(pz)return pz;if(!HM){const rs=new THREE.Shape();rs.moveTo(-.1,0);rs.lineTo(.1,0);rs.lineTo(0,.085);rs.lineTo(-.1,0);const rg=new THREE.ExtrudeGeometry(rs,{depth:.17,bevelEnabled:false});rg.translate(0,0,-.085);
  HM={g:std(0x2e9e57,.5),r:std(0xc62828,.5),rf:std(0x1d6e3c,.55),rr:std(0x8e1b1b,.55),dk:std(0x1c1410,.8),cr:std(0xfff3e0,.7),rg}}   // techos verdes y rojos: desde arriba se leen como las casas y hoteles clásicos
 const G=new THREE.Group();G.userData.hz=!!hotel;
 if(!hotel){add(G,box(.15,.11,.15),HM.g,0,.055);add(G,HM.rg,HM.rf,0,.11);add(G,box(.04,.06,.006),HM.dk,0,.03,.076);return G}
 add(G,box(.36,.17,.17),HM.r,0,.085);add(G,box(.39,.03,.2),HM.rr,0,.185);
 [-.11,0,.11].forEach(x=>{add(G,box(.06,.07,.006),HM.cr,x,.05,.086);add(G,cyl(.03,.03,.006,12),HM.cr,x,.085,.086,Math.PI/2)});return G}
// ---- escena: cuarto del Continental, mesa cuadrada y el tablero encima ----
// shR: dibuja con el WebGL de la casa · fz: escala de la casa de fondo (0: con su propio cuarto) · pata: lo de la mesa que va bajo la cubierta; c_casa_fondo.js
let shR=false,fz=0;const pata=[];
function init(){if(ready)return;ready=true;
 shR=!!(window.FONDO&&FONDO.R('merida'));R=shR?FONDO.R():new THREE.WebGLRenderer({antialias:true,alpha:true});const mob=matchMedia('(pointer:coarse)').matches;if(!shR){R.setPixelRatio(Math.min(devicePixelRatio||1,mob?1.75:2));R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap}
 SC=new THREE.Scene();CA=new THREE.PerspectiveCamera(40,1,.1,400);mkEnv();
 M1=new THREE.MeshStandardMaterial({color:0xdfe3e8,metalness:1,roughness:.24,envMap:envT,envMapIntensity:1.25});M2=new THREE.MeshStandardMaterial({color:0xa9aeb6,metalness:1,roughness:.42,envMap:envT,envMapIntensity:1});figCarga();
 LT.h=new THREE.HemisphereLight(0xfff4e0,0x3a2a1e,1.5);SC.add(LT.h);
 LT.d=new THREE.DirectionalLight(0xfff0d8,2.3);LT.d.position.set(-7,13.5,8);LT.d.castShadow=true;LT.d.shadow.mapSize.set(mob?1024:2048,mob?1024:2048);
 Object.assign(LT.d.shadow.camera,{left:-10,right:10,top:10,bottom:-10,near:1,far:50});LT.d.shadow.bias=-.0005;LT.d.shadow.normalBias=.02;SC.add(LT.d);
 LT.s=new THREE.SpotLight(0xffd9a0,0,0,.62,.55,0);LT.s.position.set(0,15,0);LT.s.target.position.set(0,0,0);SC.add(LT.s,LT.s.target);
 // mesa
 const wood=new THREE.MeshPhysicalMaterial({color:0x6e3b1b,roughness:.38,clearcoat:.7,clearcoatRoughness:.25}),dw=std(0x3a1e0c,.6);
 const rr=(w,r)=>{const s=new THREE.Shape(),h=w/2;s.moveTo(-h+r,-h);s.lineTo(h-r,-h);s.quadraticCurveTo(h,-h,h,-h+r);s.lineTo(h,h-r);s.quadraticCurveTo(h,h,h-r,h);s.lineTo(-h+r,h);s.quadraticCurveTo(-h,h,-h,h-r);s.lineTo(-h,-h+r);s.quadraticCurveTo(-h,-h,-h+r,-h);return s};
 const tg=new THREE.ExtrudeGeometry(rr(15.4,1.3),{depth:.38,bevelEnabled:true,bevelThickness:.1,bevelSize:.12,bevelSegments:4,curveSegments:10});tg.rotateX(-Math.PI/2);
 const tt=new THREE.Mesh(tg,wood);tt.position.y=-.1-.48;tt.receiveShadow=tt.castShadow=true;SC.add(tt);
 const FY=-1.55*RS,ap=new THREE.Mesh(box(13.6,.7,13.6),dw);ap.position.y=-.95;SC.add(ap);pata.push(ap);
 [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([a,b])=>{const l=new THREE.Mesh(box(.9,-.6-FY,.9),dw);l.position.set(a*6.2,(-.6+FY)/2,b*6.2);l.castShadow=true;SC.add(l);pata.push(l)});
 if(K3&&K3.buildRoom){try{room=K3.buildRoom(false,6.2,6.2);room.scale.setScalar(RS);SC.add(room);room.traverse(o=>{if(o.isLight)o.userData.i0=o.intensity})}catch(e){console.warn('Mérida 3D: sin cuarto',e);room=null}}
 // tablero
 const base=new THREE.Mesh(box(12.3,.16,12.3),std(0x18201b,.6));base.position.y=-.02;base.receiveShadow=base.castShadow=true;SC.add(base);
 topMat=new THREE.MeshStandardMaterial({roughness:.82});const top=new THREE.Mesh(new THREE.PlaneGeometry(12,12),topMat);top.rotation.x=-Math.PI/2;top.position.y=.101;top.receiveShadow=true;SC.add(top);
 if(window.MTAB)MTAB.pon(THREE,SC,R,topMat,re=>{if(re&&theme){for(const k in TX){TX[k].dispose();delete TX[k]}topMat.map=boardTex(theme);topMat.needsUpdate=true}wake()});
 dyn=new THREE.Group();SC.add(dyn);fxg=new THREE.Group();fxg.position.y=.08;SC.add(fxg);
 selM=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({color:0xff8a00,transparent:true,opacity:.42,depthWrite:false}));selM.rotation.x=-Math.PI/2;selM.position.y=.106;selM.visible=false;SC.add(selM);
 ring=new THREE.Mesh(new THREE.TorusGeometry(.36,.035,10,40),new THREE.MeshBasicMaterial({color:0xffd54a}));ring.rotation.x=Math.PI/2;SC.add(ring);
 for(let v=1;v<=6;v++)faces[v]=new THREE.MeshStandardMaterial({map:pipTex(v),roughness:.35});
 for(let j=0;j<2;j++){let d;if(window.CO3K){d=CO3K.dado();d.scale.setScalar(.5);d.userData.k=1}else{d=new THREE.Mesh(box(.5,.5,.5),[1,6,2,5,3,4].map(v=>faces[v]));d.castShadow=true}SC.add(d);dice.push(d)}
 if(window.MDR){const d=MDR.mesh();d.visible=false;SC.add(d);dice.push(d)}   // Dado Express (regla tri)
 if(window.MPZ)MPZ.m3(THREE,SC,R,CA,()=>{MPZ.cambia(dyn);wake()});
 mz=window.MZ?MZ.m3(THREE,SC,R):null;
 root=document.createElement('div');root.id='m3root';cv=R.domElement;root.appendChild(cv);document.body.appendChild(root);
 cv.addEventListener('pointermove',pHov);cv.addEventListener('pointerleave',()=>window.MTIP&&MTIP.hide());cv.addEventListener('pointerdown',pDown);cv.addEventListener('pointermove',pMove);cv.addEventListener('pointerup',pUp);cv.addEventListener('pointercancel',e=>{ptr.delete(e.pointerId);if(ptr.size<2)pin=null});
 cv.addEventListener('contextmenu',e=>e.preventDefault());cv.addEventListener('wheel',e=>{if(!shown)return;e.preventDefault();zoomAt(e.clientX,e.clientY,VT.k*Math.exp(-e.deltaY*.0015))},{passive:false});
 addEventListener('keydown',e=>{if(!shown||/INPUT|TEXTAREA|SELECT/.test((e.target&&e.target.tagName)||'')||e.ctrlKey||e.metaKey||e.altKey)return;
  const k=e.key.toLowerCase(),f={arrowleft:()=>VT.a-=.2,arrowright:()=>VT.a+=.2,arrowup:()=>VT.t+=.08,arrowdown:()=>VT.t-=.08,'+':()=>VT.k*=1.2,'=':()=>VT.k*=1.2,'-':()=>VT.k/=1.2,home:home}[k];
  if(f){e.preventDefault();f();touched=true;clampV()}});
 // cuando cargue la letra Archivo, se vuelven a dibujar los letreros del tablero
 let tries=0;const fw=()=>{if(fontsOk)return;if(document.fonts&&document.fonts.check('800 40px Archivo')){fontsOk=true;for(const k in TX){TX[k].dispose();delete TX[k]}const t=theme;theme='';applyTheme(t||'menta');return}if(++tries<30)setTimeout(fw,500)};fw()}
function applyTheme(t){if(t===theme||!ready)return;theme=t;topMat.map=boardTex(t);topMat.needsUpdate=true;if(window.MTAB)MTAB.n(NB());const dk=t=='oscuro';
 LT.h.intensity=dk?.42:1.05;LT.d.intensity=dk?.45:2.7;LT.s.intensity=dk?2.6:0;root.style.background=dk?'radial-gradient(ellipse at 50% 45%,#1b1611 0%,#050403 75%)':'';
 if(room)room.traverse(o=>{if(o.isLight)o.intensity=o.userData.i0*(dk?.3:1)})}
// ---- cámara: VT = adónde va, VW = dónde está (x,z punto del tablero al centro, k zoom, a giro, t inclinación) ----
function camPos(V0,d){const e=V0.t;CA.position.set(V0.x+Math.sin(V0.a)*Math.cos(e)*d,Math.sin(e)*d,V0.z+Math.cos(V0.a)*Math.cos(e)*d);CA.lookAt(V0.x,0,V0.z);CA.updateMatrixWorld()}
const applyCam=()=>camPos(VW,fitV/VW.k);
function clampV(){VT.k=Math.max(KMIN,Math.min(KMAX,VT.k));VT.t=Math.max(.35,Math.min(TOPT,VT.t));VT.x=Math.max(-7,Math.min(7,VT.x));VT.z=Math.max(-7,Math.min(7,VT.z))}
function snap(){clampV();VK.forEach(q=>VW[q]=VT[q]);applyCam()}
function home(){VW.a=wrapA(VW.a);Object.assign(VT,{x:0,z:0,k:1,a:0,t:EL});back=null}
// distancia para que el tablero completo quepa en el hueco que deja la interfaz (se busca proyectando las esquinas)
const CORN=[[-6.2,0,-6.2],[6.2,0,-6.2],[-6.2,0,6.2],[6.2,0,6.2],[-6,.6,-6],[6,.6,-6],[-6,.6,6],[6,.6,6]].map(p=>v3(...p));
function fitFor(t){const x0=ins.l/W*2-1,x1=1-ins.r/W*2,y0=-1+ins.b/H*2,y1=1-ins.t/H*2,mx=(x1-x0)*.02,my=(y1-y0)*.02,q=v3(0,0,0);let lo=4,hi=200;
 for(let it=0;it<22;it++){const d=(lo+hi)/2;camPos({x:0,z:0,a:0,t},d);let ok=true;for(const c of CORN){q.copy(c).project(CA);if(q.x<x0+mx||q.x>x1-mx||q.y<y0+my||q.y>y1-my){ok=false;break}}if(ok)hi=d;else lo=d}
 return hi}
function resize(){if(!ready)return;const b=root.getBoundingClientRect();W=Math.max(1,b.width);H=Math.max(1,b.height);R.setSize(W,H,false);
 const sx=(ins.l-ins.r)/2,sy=(ins.t-ins.b)/2,Wf=W+2*Math.abs(sx),Hf=H+2*Math.abs(sy);CA.aspect=Wf/Hf;CA.setViewOffset(Wf,Hf,Math.abs(sx)-sx,Math.abs(sy)-sy,W,H);CA.updateProjectionMatrix();
 const el=W-ins.l-ins.r<H-ins.t-ins.b?1.12:.95;if(el!==EL){if(Math.abs(VT.t-EL)<.01)VT.t=VW.t=el;EL=el}
 const k0=fitD,f=fitFor(EL);fitTop=fitFor(TOPT);fitD=f;if(!W0){fitV=f;W0=1}if(VT.t>TOPT-.02)VT.k=Math.max(VT.k,f/fitTop);applyCam();return k0!==f}
// ---- dedos y ratón ----
function ground(px,py){const r=cv.getBoundingClientRect();P2.set((px-r.left)/r.width*2-1,-(py-r.top)/r.height*2+1);ray.setFromCamera(P2,CA);return ray.ray.intersectPlane(new THREE.Plane(v3(0,1,0),0),v3(0,0,0))}
function zoomAt(px,py,k){const p=ground(px,py);k=Math.max(KMIN,Math.min(KMAX,k));if(p){const f=VT.k/k;VT.x=p.x-(p.x-VT.x)*f;VT.z=p.z-(p.z-VT.z)*f}VT.k=k;touched=true;clampV()}
// tocar el tablero mientras camina la ficha de otro la adelanta
const prisa=()=>anim.forEach((a,k)=>{if(a&&k!==V.me)a.fast=1});
function pDown(e){prisa();if(!shown)return;ptr.set(e.pointerId,{x:e.clientX,y:e.clientY,x0:e.clientX,y0:e.clientY,mv:false,pan:!(e.pointerType=='mouse'&&(e.button==2||e.shiftKey||e.button==1))})   // un dedo o clic mueve el tablero; clic derecho/medio o Shift gira;try{cv.setPointerCapture(e.pointerId)}catch(_){}
 touched=true;if(ptr.size==2){VK.forEach(q=>VT[q]=VW[q]);const [a,b]=[...ptr.values()];pin={d:Math.hypot(a.x-b.x,a.y-b.y)||1,k:VT.k,ang:Math.atan2(b.y-a.y,b.x-a.x),acc:0,rot:false,mx:(a.x+b.x)/2,my:(a.y+b.y)/2}}}
function pMove(e){const p=ptr.get(e.pointerId);if(!p)return;const ox=p.x,oy=p.y;p.x=e.clientX;p.y=e.clientY;if(Math.hypot(p.x-p.x0,p.y-p.y0)>7)p.mv=true;
 if(ptr.size>=2&&pin){const [a,b]=[...ptr.values()],mx=(a.x+b.x)/2,my=(a.y+b.y)/2,ang=Math.atan2(b.y-a.y,b.x-a.x);let da=wrapA(ang-pin.ang);pin.ang=ang;
  // el giro arranca hasta pasar ~8°, para que pellizcar no gire sin querer
  pin.acc+=da;if(!pin.rot&&Math.abs(pin.acc)>.14){pin.rot=true;da=pin.acc}if(pin.rot)VT.a+=da;
  VT.k=pin.k*(Math.hypot(a.x-b.x,a.y-b.y)||1)/pin.d;
  // dos dedos: arrastrar de lado gira y de arriba a abajo inclina (ángulo de la cámara)
  VT.a-=(mx-pin.mx)*.008;VT.t+=(my-pin.my)*.006;pin.mx=mx;pin.my=my;snap();return}
 if(!p.mv||ptr.size!=1)return;
 if(p.pan){const g0=ground(ox,oy),g1=ground(p.x,p.y);if(g0&&g1){VT.x+=g0.x-g1.x;VT.z+=g0.z-g1.z;snap()}return}
 VT.a-=(p.x-ox)*.008;VT.t+=(p.y-oy)*.006;snap()}
// etiqueta de la casilla bajo el mouse (c_merida_tip.js)
function pHov(e){if(!window.MTIP)return;if(e.pointerType!='mouse'||e.buttons||!G0){MTIP.hide();return}const r=cv.getBoundingClientRect();P2.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(P2,CA);
 const q=v3(0,0,0);MTIP.show(ray.ray.intersectPlane(PL0,q)?sqAt(q.x,q.z):-1,e.clientX,e.clientY)}
function pUp(e){const p=ptr.get(e.pointerId);ptr.delete(e.pointerId);if(ptr.size<2)pin=null;if(!p||p.mv||ptr.size||(e.pointerType=='mouse'&&e.button!==0))return;
 const r=cv.getBoundingClientRect();P2.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(P2,CA);
 const q=v3(0,0,0),i=ray.ray.intersectPlane(PL0,q)?sqAt(q.x,q.z):-1;
 if(i>=0){if(window.MRU)MRU.sel(i);return}
 const now=performance.now();if(now-lastTap<320&&Math.hypot(e.clientX-lastXY[0],e.clientY-lastXY[1])<40){home();lastTap=0}else{lastTap=now;lastXY=[e.clientX,e.clientY]}}
// ---- fichas en su casilla (las que comparten casilla se acomodan) ----
function slot(k,G){const i=G.pos[k],[x,z]=cpos(i),s=side(i),[ix,iz]=INW[s],tx=Math.abs(iz),tz=Math.abs(ix);
 const same=G.players.map((_,j)=>j).filter(j=>!G.bk[j]&&G.pos[j]===i&&(i!==JL()||!!G.jail[j]===!!G.jail[k])),n=same.indexOf(k);
 if(i===JL()){if(G.jail[k])return [x+.3+(n%2)*.34-.17,z-.3-Math.floor(n/2)*.3+.15];return [x-.5+(n%3)*.38,z+.5-Math.floor(n/3)*.4]}
 const c=same.length<2?0:(n%2)-.5,r=Math.floor(n/2)-(Math.ceil(same.length/2)-1)/2;return [x+tx*c*.44+ix*(r*.4-.12),z+tz*c*.44+iz*(r*.4-.12)]}
function rebuild(G){const key=JSON.stringify([G.own,G.hs,G.mg,G.hd||0]);if(key===dynKey)return;dynKey=key;
 while(dyn.children.length)dyn.remove(dyn.children[0]);
 const H0=HS0&&!RMo()?HS0:null;HS0=G.hs.slice();HD0p=HD0;HD0=(G.hd||[]).slice();HFX.length=0;
 for(let i=0;i<NB();i++){const o=G.own[i];if(o<0)continue;const [x,z]=cpos(i),s=side(i),[ix,iz]=INW[s],w=TW(i);
  const bar=new THREE.Mesh(box(Math.abs(iz)?w*.92:.1,.04,Math.abs(ix)?w*.92:.1),std(MR.pc(o),.45,{transparent:!!G.mg[i],opacity:G.mg[i]?.35:1}));bar.position.set(x-ix*.69,.12,z-iz*.69);dyn.add(bar);
  casas(G,i,H0,x,z,s,ix,iz)}
 // grupo completo: marco del color del dueño en cada casilla; si se acaba de completar, una luz recorre el grupo
 const GR=MR.GR,now=performance.now(),FG=[];GR.forEach((L,g)=>{const o=G.own[L[0]];if(o>=0&&L.every(j=>G.own[j]===o))FG.push(g+':'+o)});
 FG.forEach(k=>{const [g,o]=k.split(':').map(Number),m=std(MR.pc(o),.45,{emissive:new THREE.Color(MR.pc(o)),emissiveIntensity:.35});GR[g].forEach(i=>{const [x,z]=cpos(i),s=side(i),[ix,iz]=INW[s],tg=Math.abs(iz)?1:0,w=MGEO.w(),e=.07;
   [[0,.75-e/2,1],[0,-.75+e/2,1],[w/2-e/2,0,0],[-w/2+e/2,0,0]].forEach(([a,b,ln])=>{const sa=ln?w:e,sb=ln?e:1.5,bx=new THREE.Mesh(box(tg?sa:sb,.02,tg?sb:sa),m);bx.position.set(x+(tg?a:b),.112,z+(tg?b:a));dyn.add(bx)})});
  if(FG0&&!FG0.includes(k)&&!RMo())GR[g].forEach((i,j)=>setTimeout(()=>blink([i],MR.pc(o),1),j*160))});
 if(FG0&&FG.some(k=>!FG0.includes(k))&&typeof msfx=='function')msfx('go');FG0=FG}
let FG0=null;
// ---- casas que caen con rebote y polvo, se levantan al venderse y se juntan en hotel ----
let HD0=null,HD0p=null;let FO=null,FT=null,HS0=null,fxg=null;const HFX=[],BL=[],RMo=()=>typeof RM!=='undefined'&&RM;
function casas(G,i,H0,x,z,s,ix,iz){const h=G.hs[i],h0=H0?H0[i]:h;if(!h&&!h0)return;const n=h==5?1:h,n0=h0==5?1:h0,now=performance.now(),
  tp=(N,j)=>N<2?0:(j-(N-1)/2)*.22*MGEO.k(),P=t=>[x+ix*.6+Math.abs(iz)*t,.104,z+iz*.6+Math.abs(ix)*t],
  mk=(hot,t,k,o)=>{const m=house(hot),p=P(t);m.userData.sq=i;m.position.set(p[0],p[1],p[2]);m.rotation.y=s*Math.PI/2;dyn.add(m);if(k){m.visible=k!='cae'&&k!='pop'&&k!='hot';HFX.push(Object.assign({m,k,p,t0:now,d:520},o))}return m};
 if(h===h0&&h==5&&H0&&HD0p&&G.hd&&G.hd[i]&&!HD0p[i]&&window.MPZ){const q=MPZ.hac();if(q){mk(true,0,'sube');const p=P(0);q.position.set(p[0],p[1],p[2]);q.rotation.y=s*Math.PI/2;q.userData.sq=i;q.visible=false;dyn.add(q);HFX.push({m:q,k:'hot',p,t0:now+300,d:1200});return}}
 if(h===h0){for(let j=0;j<n;j++){const m=mk(h==5,tp(n,j));if(h==5&&G.hd&&G.hd[i]){const q=window.MPZ&&MPZ.hac();if(q){q.position.copy(m.position);q.rotation.copy(m.rotation);q.userData.sq=i;dyn.remove(m);dyn.add(q)}else{m.scale.multiplyScalar(1.35);m.userData.hac0=1}}}return}   // regla hac: Hacienda (Mérida) o Rascacielos (Clásica); sin el GLB, el hotel más grande
 if(h==5){for(let j=0;j<n0;j++)mk(false,tp(n0,j),'jun',{b:P(0),d:420});mk(true,0,'hot',{t0:now+380,d:1100});return}
 if(h0==5){mk(true,0,'sube');for(let j=0;j<n;j++)mk(false,tp(n,j),'cae',{t0:now+240+j*100,d:560});return}
 for(let j=0;j<n;j++){if(j<n0)mk(false,tp(n0,j),'mov',{b:P(tp(n,j)),d:280});else mk(false,tp(n,j),'cae',{t0:now+(j-n0)*120,d:560})}
 for(let j=n;j<n0;j++)mk(false,tp(n0,j),'sube')}
const golpe=(p,k)=>{if(window.MFX)MFX.polvo(fxg,{x:p[0],z:p[2]},k);if(typeof msfx=='function')msfx('place');try{if(navigator.vibrate)navigator.vibrate(35)}catch(_){}};
// el hotel cae de alto y retumba: tablero que tiembla, polvo grande, golpe grave y vibración
let SHK=0;
function retumbo(){try{if(typeof mute!='undefined'&&mute)return;AC=AC||new(window.AudioContext||window.webkitAudioContext)();AC.resume();const A=AC,t=A.currentTime,o=A.createOscillator(),g=A.createGain();
  o.type='sine';o.frequency.setValueAtTime(110,t);o.frequency.exponentialRampToValueAtTime(28,t+1.1);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.9,t+.015);g.gain.exponentialRampToValueAtTime(.0001,t+1.4);o.connect(g).connect(A.destination);o.start(t);o.stop(t+1.5);
  const sr=A.sampleRate,n=sr*2|0,b=A.createBuffer(1,n,sr),d=b.getChannelData(0);let l=0;for(let i=0;i<n;i++){l=l*.97+(Math.random()*2-1)*.03;d[i]=l*6*Math.pow(1-i/n,2.2)}
  const ns=A.createBufferSource(),f=A.createBiquadFilter(),g2=A.createGain();ns.buffer=b;f.type='lowpass';f.frequency.value=180;g2.gain.value=1.1;ns.connect(f).connect(g2).connect(A.destination);ns.start(t);
  const c=A.createBufferSource(),cf=A.createBiquadFilter(),cg=A.createGain(),cb=A.createBuffer(1,sr*.12|0,sr),cd=cb.getChannelData(0);for(let i=0;i<cd.length;i++)cd[i]=(Math.random()*2-1)*Math.pow(1-i/cd.length,3);
  c.buffer=cb;cf.type='bandpass';cf.frequency.value=700;cg.gain.value=.8;c.connect(cf).connect(cg).connect(A.destination);c.start(t)}catch(_){}}
function silba(){try{if(typeof mute!='undefined'&&mute)return;AC=AC||new(window.AudioContext||window.webkitAudioContext)();AC.resume();const A=AC,t=A.currentTime,o=A.createOscillator(),g=A.createGain();
  o.type='triangle';o.frequency.setValueAtTime(900,t);o.frequency.exponentialRampToValueAtTime(160,t+.5);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.08,t+.25);g.gain.exponentialRampToValueAtTime(.0001,t+.52);o.connect(g).connect(A.destination);o.start(t);o.stop(t+.55)}catch(_){}}
const golpeH=p=>{if(window.MFX){MFX.polvo(fxg,{x:p[0],z:p[2]},1);setTimeout(()=>MFX.polvo(fxg,{x:p[0],z:p[2]},.7),90)}retumbo();SHK=performance.now();try{if(navigator.vibrate)navigator.vibrate([140,50,70])}catch(_){}};
function temblor(now){const u=(now-SHK)/700;if(!SHK||u>=1){if(dyn)dyn.position.y=0;return}const a=Math.pow(1-u,2);
  CA.position.x+=(Math.sin(now*.093)+Math.sin(now*.051))*.09*a;CA.position.y+=Math.sin(now*.11)*.07*a;CA.position.z+=(Math.sin(now*.077)+Math.sin(now*.039))*.09*a;dyn.position.y=Math.abs(Math.sin(now*.06))*.05*a}
function hstep(now){for(let q=HFX.length-1;q>=0;q--){const e=HFX[q],m=e.m,p=e.p;let u=(now-e.t0)/e.d;if(u<0)continue;m.visible=true;const fin=u>=1;u=Math.min(1,u);
  if(e.k=='cae'){let y=0,sq=0;if(u<.5){const v=u/.5;y=1.6*(1-v*v)}else{const v=(u-.5)/.5;y=Math.abs(Math.sin(v*Math.PI*2))*.16*(1-v)*(1-v);sq=Math.max(0,.3*(1-v*5));if(!e.hit){e.hit=1;golpe(p,.32)}}
   m.position.set(p[0],p[1]+y,p[2]);m.scale.set(1+sq*.5,1-sq,1+sq*.5)}
  else if(e.k=='sube'){m.position.set(p[0],p[1]+u*u*1.3,p[2]);m.scale.setScalar(Math.max(.001,1-u));m.rotation.y+=.06}
  else if(e.k=='jun'||e.k=='mov'){const v=1-Math.pow(1-u,3),b=e.b;m.position.set(p[0]+(b[0]-p[0])*v,p[1]+(e.k=='jun'?Math.sin(u*Math.PI)*.25:0),p[2]+(b[2]-p[2])*v);if(e.k=='jun')m.scale.setScalar(Math.max(.001,1-.75*u))}
  else if(e.k=='hot'){let y=0,sq=0,r=0;if(!e.s){e.s=1;silba()}if(u<.45){const v=u/.45;y=3.4*(1-v*v*v);r=(1-v)*.5*Math.sin(now*.02)}else{const v=(u-.45)/.55;y=Math.abs(Math.sin(v*Math.PI*1.5))*.09*(1-v)*(1-v);sq=Math.max(0,.45*(1-v*4));if(!e.hit){e.hit=1;golpeH(p)}}
   m.position.set(p[0],p[1]+y,p[2]);m.scale.set(1+sq*.6,1-sq,1+sq*.6);m.rotation.z=r}
  else if(e.k=='tmb'){const q=1-u,y=Math.abs(Math.sin(u*Math.PI*3))*(.12+.3*e.a)*q*q;m.position.set(p[0],p[1]+y,p[2]);m.rotation.z=Math.sin(u*Math.PI*7)*(.12+.25*e.a)*q;m.rotation.x=Math.cos(u*Math.PI*5)*.1*e.a*q}
  else if(e.k=='pop'){if(!e.hit){e.hit=1;golpe(p,.45)}const v=u-1;m.scale.setScalar(Math.max(.001,1+2.70158*v*v*v+1.70158*v*v));m.position.set(p[0],p[1],p[2])}
  if(fin){if(e.k=='sube'||e.k=='jun')dyn.remove(m);else{m.scale.set(1,1,1);m.rotation.z=0;m.rotation.x=0;const b=e.b||p;m.position.set(b[0],b[1],b[2])}HFX.splice(q,1)}}}
// la ficha cayó fuerte en una colonia con casas u hotel (MRIT): las construcciones brincan y se tambalean; entre más casas, más fuerte
function sacude(i,a){const now=performance.now(),[x,z]=cpos(i);if(window.MFX)MFX.polvo(fxg,{x,z},.3+.7*a);
 if(a>=1)golpeH([x,.1,z]);else{if(typeof msfx=='function')msfx('place');SHK=now-700*(1-a*.6);try{if(navigator.vibrate)navigator.vibrate(30+60*a)}catch(_){}}
 dyn.children.forEach((m,j)=>{if(m.userData.sq!==i||HFX.some(e=>e.m===m))return;HFX.push({m,k:'tmb',p:[m.position.x,m.position.y,m.position.z],t0:now+j%4*40,d:600+500*a,a})})}
// casillas que parpadean (la que falta para construir parejo)
function blink(L,col,one){const now=performance.now();(L||[]).forEach(i=>{if(!(i>=0&&i<NB()))return;let m=BL.find(b=>!b.visible);
  if(!m){m=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({color:0xffc400,transparent:true,opacity:0,depthWrite:false}));m.rotation.x=-Math.PI/2;m.renderOrder=2;SC.add(m);BL.push(m)}
  const [x,z]=cpos(i),s=side(i),w=TW(i);m.position.set(x,.109,z);m.scale.set(s%2?1.5:w,s%2?w:1.5,1);m.material.color.set(col||0xffc400);m.userData.t0=now;m.userData.one=!!one;m.visible=true})}
function bstep(now){BL.forEach(m=>{if(!m.visible)return;const u=(now-m.userData.t0)/1400;if(u>=1){m.visible=false;return}m.material.opacity=m.userData.one?.85*Math.sin(Math.min(1,u*1.6)*Math.PI):.8*Math.abs(Math.sin(u*Math.PI*3))})}
// ---- modo enfoque (c_merida_enfoque.js): la cámara se acerca a una colonia vista desde fuera y viaja por el borde del tablero ----
const smt=v=>v*v*(3-2*v),eio=u=>u<.5?4*u*u*u:1-Math.pow(-2*u+2,3)/2;
function perim(f){const N=NB(),r=(f%N+N)%N,a=Math.floor(r),u=r-a,p=cpos(a),q=cpos((a+1)%N);return [p[0]+(q[0]-p[0])*u,p[1]+(q[1]-p[1])*u]}
function sideF(f){const l=MGEO.L(),m=Math.round(f/l),d=f-l*m;return Math.abs(d)<1?m-1+smt((d+1)/2):Math.floor(f/l)}   // gira suave al doblar una esquina
function fDist(){const t=Math.tan(CA.fov*Math.PI/360),Hf=H+Math.abs(ins.t-ins.b),wf=Math.max(80,W-ins.l-ins.r),hf=Math.max(80,H-ins.t-ins.b);
 return Math.max(3,Math.min(10,Math.max(2.4*Hf/(wf*2*t),2.3*Hf/(hf*2*t))))}
function fPose(f,d){const a=-sideF(f)*Math.PI/2+FO.aw,[px,pz]=perim(f);return {x:px-Math.sin(a)*.3,z:pz-Math.cos(a)*.3,a,t:.62,k:fitV/d}}
function focus(i,dir){const now=performance.now();
 if(i==null||i<0){if(!FO)return;const b=Object.assign({},FO.back);b.a=VW.a+wrapA(b.a-VW.a);FT={out:1,from:Object.assign({},VW),to:b,t0:now,d:650};FO=null;return}
 if(!FO){const a0=-sideF(i)*Math.PI/2;FO={i,f:i,cf:i,aw:2*Math.PI*Math.round((VW.a-a0)/(2*Math.PI)),back:FT&&FT.out?FT.to:Object.assign({},VT)};
  FT={in:1,from:Object.assign({d:fitV/VW.k},VW),t0:now,d:750};back=null;touched=true;return}
 if(i===FO.i)return;const N=NB(),fw=((i-FO.i)%N+N)%N,df=dir<0?fw-N:fw;
 FT={mv:1,f0:FO.cf,f1:FO.f+df,t0:now,d:Math.min(1200,480+Math.abs(df)*45)};FO.i=i;FO.f+=df}
function fstep(now){const u=FT?Math.min(1,(now-FT.t0)/FT.d):1,e=eio(u);
 if(FT&&FT.out){const A=FT.from,Bk=FT.to;VK.forEach(q=>VT[q]=A[q]+(Bk[q]-A[q])*e);if(u>=1){FT=null;clampV()}return}
 if(!FO){FT=null;return}const dist=fDist();
 if(FT&&FT.in){const P=fPose(FO.f,dist),A=FT.from;['x','z','a','t'].forEach(q=>VT[q]=A[q]+(P[q]-A[q])*e);VT.k=fitV/(A.d+(dist-A.d)*e);FO.cf=FO.f}
 else if(FT&&FT.mv){const f=FT.f0+(FT.f1-FT.f0)*e;FO.cf=f;Object.assign(VT,fPose(f,dist*(1+.3*Math.sin(Math.PI*u)*Math.min(1,Math.abs(FT.f1-FT.f0)/4))))}
 else{FO.cf=FO.f;Object.assign(VT,fPose(FO.f,dist))}
 if(FT&&u>=1)FT=null}
// ---- personalidad de las fichas: apachurrón al caer, se agacha al pagar, brinca al cobrar, gira al pasar por la Salida, se cae al quebrar ----
const TF=[],wasBk=[];
function react(k,kind,a){if(RMo()&&kind!='quiebra')return;TF[k]={k:kind,t0:performance.now(),a:a==null?1:a,d:{sq:260,paga:700,cobra:650,go:700,quiebra:1400}[kind]||500}}
function tfx3(k,T,now){let e=TF[k];T.scale.set(1,1,1);if(!anim[k])T.position.y=.1;   // quieta: altura base cada cuadro, si no los brincos de cobrar se acumulaban y la ficha salía volando
 T.rotation.x=T.rotation.z=0;if(e&&e.k=='quiebra'&&G0&&!G0.bk[k])e=TF[k]=null;if(!e)return;const u=(now-e.t0)/e.d;if(u>=1&&e.k!='quiebra'){TF[k]=null;return}const v=Math.min(1,u),q=1-v;
 if(e.k=='sq'){const w=Math.sin(v*Math.PI)*(.18+.2*e.a)*q;T.scale.set(1+w*.6,1-w,1+w*.6)}
 else if(e.k=='paga'){const w=Math.sin(Math.min(1,v*1.6)*Math.PI)*.38;T.scale.set(1+w*.35,1-w,1+w*.35);T.rotation.z=Math.sin(v*Math.PI*6)*.12*q}
 else if(e.k=='cobra'||e.k=='go'){const h=Math.sin(v*Math.PI);T.position.y+=h*(e.k=='go'?.7:.45);T.rotation.y+=(e.k=='go'?2:1)*Math.PI*2*(1-q*q*q)}
 else if(e.k=='quiebra'){const w=Math.min(1,v/.35),f=Math.max(0,(v-.35)/.65);T.rotation.z=w*w*Math.PI/2*.9;T.position.y-=f*f*1.2;T.scale.setScalar(Math.max(.01,1-f*.6))}}
let mz=null;
function sync(G,sel){if(ready&&theme&&MK!==D.key){MK=D.key;topMat.map=boardTex(theme);topMat.needsUpdate=true;if(window.MTAB)MTAB.n(NB());dynKey='';shownPos.length=0}   // otro mapa: tablero nuevo
 G0=G;if(mz)mz.sync(G);if(ready&&window.MBOT)MBOT.s3(THREE,SC,G,wake);   // bote con billetes en el centro
 G.players.forEach((_,k)=>{if(!toks[k]){toks[k]=piece(k);wasBk[k]=G.bk[k]?1:0;toks[k].visible=!G.bk[k];SC.add(toks[k]);arrs[k]=arrow(k);SC.add(arrs[k]);arrs[k].visible=!G.bk[k];shownPos[k]=G.pos[k];const [x,z]=slot(k,G);toks[k].position.set(x,.1,z);anim[k]=null}
  if(!G.bk[k]){wasBk[k]=0;toks[k].visible=arrs[k].visible=true}else if(!wasBk[k]){wasBk[k]=1;if(RMo())toks[k].visible=arrs[k].visible=false;else{react(k,'quiebra');setTimeout(()=>{if(G0&&G0.bk[k])toks[k].visible=arrs[k].visible=false},1500)}}const t=G.pos[k];
  if(shownPos[k]!==t){const N=NB(),J=JL(),Q=GJ(),d=(t-shownPos[k]+N)%N,path=[];let cop=null;
   // a la cárcel: si cayó en "Ve a la cárcel" o en una carta, primero llega caminando; luego viene la patrulla (c_merida_poli.js)
   if(t===J&&G.jail[k]&&window.POLI){const s0=shownPos[k],n=(G.dice[0]||0)+(G.dice[1]||0),q=(s0+n)%N;cop={q:s0,w:0};if(n>=2&&B[q]&&(q==Q||B[q].t=='s'||B[q].t=='c')){for(let j=1;j<=n;j++)path.push((s0+j)%N);cop={q,w:q==Q?250:2300}}}
   else if(d>0&&d<=12&&!(t===J&&G.jail[k]))for(let j=1;j<=d;j++)path.push((shownPos[k]+j)%N);else path.push(t);
   shownPos[k]=t;anim[k]={path,cop,hp:window.MRIT?MRIT.hops(G,k,path,!!cop):null,t0:performance.now(),from:toks[k].position.clone()};if(fol&&!ptr.size&&!FO&&!FT){if(!back)back=Object.assign({},VT);touched=false;anim[k].fol=true}}
  else if(!anim[k]){const [x,z]=slot(k,G);toks[k].position.set(x,.1,z)}});
 if(G.rn!==rollN){if(rollN>=0){rollT=performance.now();dHit=0}rollN=G.rn;setDice(G.dice,G.d3)}
 rebuild(G);selI=sel;selM.visible=sel>=0;if(sel>=0){const [x,z]=cpos(sel),s=side(sel),w=TW(sel);selM.position.set(x,.106,z);selM.scale.set(s%2?1.5:w,s%2?w:1.5,1)}}
// cada tiro distinto: dirección de entrada, giro, punto de caída y vuelta final al azar (DJ[j], lo sortea setDice)
const DJ=[];const az=(a,b)=>a+Math.random()*(b-a);
function setDice(v,d3){const ang=az(-1.25,-.3);dice.forEach((_,j)=>{DJ[j]={ox:az(-.07,.07),oz:az(-.07,.07),yaw:az(-.35,.35),ang:ang+az(-.25,.25),ln:az(2.3,3.1),sx:az(.7,1.3),sy:az(.7,1.3),sz:az(.7,1.3)}});dice.forEach((d,j)=>{if(d.userData.r){d.visible=!!d3;if(d3)MDR.cara(d,d3);return}const n=v[j]||1,m=d.material;d.visible=!j||!!v[1]||!v[0];if(d.userData.k){d.userData.q=CO3K.arriba(n,(j?.35:-.2)+DJ[j].yaw);return}m[2]=faces[n];m[3]=faces[7-n];const o=[1,2,3,4,5,6].filter(x=>x!==n&&x!==7-n);m[0]=faces[o[0]];m[1]=faces[7-o[0]];m[4]=faces[o[1]];m[5]=faces[7-o[1]]})}
// ---- dados con peso: entran girando, rebotan tres veces cada vez más bajo (golpe y sacudida leve en el primero) y caen ya en su cara;
// en dobles sale un aro del color del jugador ----
const DR=950,REB=[[0,.4,1.25],[.4,.68,.5],[.68,.86,.2],[.86,1,.06]];let dHit=0,dRing=null,dRT=-1e9;
function toc(v){if(window.MSND){MSND.p('dado_cae',{v:.4+v});return}try{if(typeof mute!='undefined'&&mute)return;AC=AC||new(window.AudioContext||window.webkitAudioContext)();AC.resume();const A=AC,t=A.currentTime,sr=A.sampleRate,b=A.createBuffer(1,sr*.07|0,sr),d=b.getChannelData(0);
  for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,4);const n=A.createBufferSource(),f=A.createBiquadFilter(),g=A.createGain();n.buffer=b;f.type='bandpass';f.frequency.value=900+600*v;f.Q.value=1.4;g.gain.value=.25+.6*v;n.connect(f).connect(g).connect(A.destination);n.start(t)}catch(_){}}
function dados(now){const t=(now-rollT)/DR,G=G0;
 if(t<1&&!RMo()){const h=REB.findIndex(r=>t<r[1]);if(h>dHit){dHit=h;toc(1/h);if(h==1){SHK=now-520;try{if(navigator.vibrate)navigator.vibrate(25)}catch(_){}
   if(G&&G.dice[0]&&G.dice[0]===G.dice[1]){if(!dRing){dRing=new THREE.Mesh(new THREE.RingGeometry(.34,.5,48),new THREE.MeshBasicMaterial({transparent:true,depthWrite:false}));dRing.rotation.x=-Math.PI/2;dRing.renderOrder=3;SC.add(dRing)}
    dRing.material.color.set(MR.pc(G.turn));dRT=now}}}}
 else dHit=t<1?dHit:0;
 dice.forEach((d,j)=>{const r0=DJ[j]||{ox:0,oz:0,yaw:0,ang:-.785,ln:2.83,sx:1,sy:1,sz:1},bx=(j>1?.35:1.05+(j?.3:-.3))+r0.ox,bz=(j>1?.6:1.05+(j?-.24:.24))+r0.oz,f=[0,(j>1?.9:j?.35:-.2)+r0.yaw,0],ex=Math.cos(r0.ang)*r0.ln,ez=Math.sin(r0.ang)*r0.ln;
  if(t<1&&!RMo()){const q=1-Math.min(1,t/.86),r=REB.find(r=>t<r[1])||REB[3],v=(t-r[0])/(r[1]-r[0]),k=q*q*(1+j*.15);
   d.position.set(bx+ex*k+Math.sin(now/70+j)*.08*q,.36+r[2]*4*v*(1-v),bz+ez*k+Math.cos(now/80+j)*.08*q);d.rotation.set(f[0]+k*(9+j*3)*r0.sx,f[1]+k*(7-j*2)*r0.sy,f[2]+k*(6+j*4)*r0.sz);if(d.userData.q)d.quaternion.multiply(d.userData.q)}
  else{d.position.set(bx,.36,bz);if(d.userData.q)d.quaternion.copy(d.userData.q);else d.rotation.set(f[0],f[1],f[2])}});
 if(dRing){const u=(now-dRT)/800;dRing.visible=u<1;if(u<1){dRing.position.set(1.05,.115,1.05);dRing.scale.setScalar(1+u*2.6);dRing.material.opacity=.9*(1-u)*(1-u)}}}
// ---- cada cuadro: fichas que brincan casilla por casilla, flechas que rebotan, dados, cámara suave ----
function step(now,dt){const G=G0;if(!G)return;let moving=false;hstep(now);bstep(now);if(window.POLI)POLI.step(now);if(window.MFX)MFX.paso(now);
 G.players.forEach((_,k)=>{const a=anim[k],T=toks[k];if(!T)return;
  const rest=()=>{if(back&&!touched&&!anim.some(Boolean)){Object.assign(VT,back);clampV()}back=null};
  if(a&&a.cop&&!a.path.length){moving=true;if(!a.cs&&now>=a.t0+a.cop.w){a.cs=1;POLI.go({THREE,SC,tok:T,q:a.cop.q,cpos,jail:slot(k,G),
    cam:(x,z)=>{if(a.fol&&!touched){VT.x=x;VT.z=z;VT.k=Math.max(VT.k,1.7);clampV()}},done:()=>{if(anim[k]===a)anim[k]=null;if(a.fol)setTimeout(rest,900)}})}}
  else if(a){moving=true;const hp=a.hp&&a.hp[0];let t=(now-a.t0)/((hp?hp.d:HOP)*(a.fast?.3:1));
   if(t>=1){a.path.shift();if(a.hp)a.hp.shift();if(hp&&hp.land&&!a.path.length)sacude(G.pos[k],hp.land);if(!a.path.length&&a.fol&&!touched&&window.MCV)MCV.aterriza(VT);react(k,a.lastTo===0?'go':'sq',hp&&hp.land?1:.4);a.from=T.position.clone();a.t0=now;t=0;if(!a.path.length&&a.cop)a.t0=now;else if(!a.path.length){anim[k]=null;const [x,z]=slot(k,G);T.position.set(x,.1,z);
     if(a.fol)setTimeout(()=>{if(back&&!touched&&!anim.some(Boolean)){Object.assign(VT,back);clampV()}back=null},900)}}
   if(anim[k]&&a.path.length){const to=a.path[0];a.lastTo=to;const last=a.path.length==1&&!a.cop,[x,z]=last?slot(k,G):cpos(to),u=Math.min(1,t),w=hp?window.MRIT.paso(u,hp):u;
    T.position.set(a.from.x+(x-a.from.x)*w,.1+(hp?window.MRIT.alto(u,hp)*.4*hp.h:Math.sin(u*Math.PI)*.4),a.from.z+(z-a.from.z)*w);if(a.fol&&!touched){if(window.MCV)MCV.sigue(VT,back,T.position,x,z);else{VT.x=T.position.x;VT.z=T.position.z;VT.k=Math.max(VT.k,back?Math.max(back.k,1.7):1.7)}clampV()}}}
  const on=k===G.turn&&G.phase=='play';T.rotation.y=VW.a+(on?Math.sin(now/420)*.3*amp(now):0);tfx3(k,T,now);
  const A=arrs[k],d=CA.position.distanceTo(T.position),w=Math.max(.24,Math.min(1.5,d*.017))*(on?1.3:.85);   // casi del mismo tamaño en pantalla, de cerca o de lejos; chicas para no tapar las fichas
  A.scale.set(w,w*A.userData.r,1);A.position.set(T.position.x,T.position.y+.82+(Math.sin(now/(on?170:260)+k)*.5+.5)*.22*w*amp(now),T.position.z)});
 const k=G.turn,T=toks[k];ring.visible=!!T&&G.phase=='play'&&!G.bk[k];if(T){ring.position.set(T.position.x,T.position.y+.02,T.position.z);ring.scale.setScalar(1+Math.sin(now/250)*.08*amp(now))}
 dados(now);if(window.MPZ){if(MPZ.paso(now))wake(400);MPZ.pie(toks,.1,.9,.42);MPZ.pie(dice,.36,1.2,.62)}
 // la cámara se desliza hacia donde va
 if(FO||FT)fstep(now);const f=1-Math.exp(-dt/(FO||FT?90:moving&&!touched?140:110));VK.forEach(q=>{const dd=VT[q]-VW[q];VW[q]=Math.abs(dd)>1e-4?VW[q]+dd*f:VT[q]});fitV+=Math.abs(fitD-fitV)>.01?(fitD-fitV)*f:fitD-fitV;if(mz)mz.step(now,CA)}
// Reposo: si nada se mueve (fichas, dados, casas, cámara, polvo) y nadie toca, el tablero no se vuelve a dibujar; antes eran 30–60
// cuadros por segundo de casa + tablero sin parar y el celular se calentaba. Lo vivo (flecha que rebota, ficha que se mece, anillo)
// se apaga suave en el último medio segundo de 'despierto'. Despiertan: tocar el tablero, un cambio del juego y cualquier llamada a M3.
let awake=0,rzF=1,gSig='',tRep=0;const WAKE=4000,wake=ms=>{awake=Math.max(awake,performance.now()+(ms||WAKE))};
const amp=now=>Math.max(0,Math.min(1,(awake-now)/500));
function busy(now){return anim.some(Boolean)||HFX.length>0||BL.some(m=>m.visible)||!!FT||now-rollT<DR+900||(SHK&&now-SHK<750)||(window.POLI&&POLI.on())||(window.MFX&&MFX.activo&&MFX.activo())
 ||VK.some(q=>Math.abs(VT[q]-VW[q])>1e-3)||Math.abs(fitD-fitV)>.01}
function loop(now){raf=0;if(!shown)return;raf=requestAnimationFrame(loop);const dt=Math.min(100,now-(tPrev||now));tPrev=now;
 if(busy(now))wake(1200);else if(now>awake+60&&!rzF&&now-tRep<1500)return;tRep=now;if(window.MBOT)MBOT.paso(now);   // en reposo, un cuadro cada 1.5 s por si algo borró el lienzo (pantalla negra)
 if(shR&&cv.parentNode!==root){if(document.documentElement.classList.contains('h3on')||document.documentElement.classList.contains('sala3d'))return;root.prepend(cv);W=0}   // el lienzo de la casa pasa a la mesa
 if(rzF){rzF=0;const b=root.getBoundingClientRect();if(Math.abs(b.width-W)>1||Math.abs(b.height-H)>1)resize()}
 try{step(now,dt);applyCam();temblor(now);
  // con la casa de fondo (c_casa_fondo.js) va primero la casa y el tablero queda encima, en la mesa de la casa y sin su cuarto
  const fs=window.FONDO?FONDO.pinta(R,CA,'merida',{r:10.5,rt:2.5,y:-.1,sillas:1}):0;if(fs!==fz){fz=fs;if(room)room.visible=!fs;pata.forEach(o=>o.visible=!fs)}if(!fs)R.clear();R.render(SC,CA)}catch(e){console.warn('Mérida 3D:',e);M3.fail();if(typeof render=='function')render()}}
window.M3={ok:()=>!failed,
 fail(){failed=true;this.show(false)},
 show(on){if(on&&!failed){try{init()}catch(e){failed=true;console.warn('Mérida 3D: no se pudo iniciar',e);throw e}}if(!ready||shown===on)return;shown=on;root.style.display=on?'block':'none';
  if(on){tPrev=0;if(!raf)raf=requestAnimationFrame(loop)}else{if(window.MPZ)MPZ.quita();toks.forEach(t=>t&&SC.remove(t));arrs.forEach(a=>a&&SC.remove(a));toks.length=arrs.length=anim.length=shownPos.length=0;dynKey='';rollN=-1;G0=null;back=null;FO=FT=HS0=null;HD0=HD0p=null;HFX.length=0;BL.forEach(m=>m.visible=false);if(mz)mz.reset()}},
 cardAt:(d,dl)=>mz&&shown?mz.at(d,dl):null,
 bankAt:()=>shown&&window.MPZ?MPZ.at():null,bankHit:()=>{if(window.MPZ)MPZ.pulso();wake(600)},
 react:(k,kind,a)=>{if(ready&&shown)react(k,kind,a)},
 focus:(i,dir)=>{if(ready&&shown)focus(i,dir)},blink:L=>{if(ready&&shown)blink(L)},
 layout(i){const ch=i.t!==ins.t||i.b!==ins.b||i.r!==ins.r||i.l!==ins.l;Object.assign(ins,i);if(ch||!W)resize()},
 theme:t=>applyTheme(t),follow:on=>{fol=on},
 sync:(G,sel)=>sync(G,sel),
 cam(c){touched=true;back=null;if(c=='home')home();else if(c=='top'){VT.a=Math.round(VT.a/(Math.PI/2))*(Math.PI/2);Object.assign(VT,{x:0,z:0,t:TOPT,k:fitD/fitTop})}
  else if(c=='untop')Object.assign(VT,{t:EL,k:1,x:0,z:0});else if(c=='rr')VT.a+=Math.PI/2;else if(c=='zi')VT.k*=1.3;else if(c=='zo')VT.k/=1.3;clampV()},
 look(k){const T=toks[k];if(!T||!T.visible)return;touched=true;back=null;const p=T.position;
  if(VT.k>2&&Math.hypot(VT.x-p.x,VT.z-p.z)<.3)home();else Object.assign(VT,{x:p.x,z:p.z,k:Math.max(VT.k,2.4)});clampV()}};
['cam','look','focus','blink','react','sync','layout','theme','show'].forEach(n=>{const f=M3[n];
 M3[n]=n=='sync'?function(G,sel){const g=G?JSON.stringify(G)+'|'+sel:'';if(g!==gSig){gSig=g;wake()}return f.apply(this,arguments)}
  :n=='layout'||n=='theme'||n=='show'?function(x){const k=JSON.stringify(x);if(k!==this['_'+n]){this['_'+n]=k;wake();rzF=1}return f.apply(this,arguments)}   // se llaman en cada render: solo despiertan si cambian
  :function(){wake();return f.apply(this,arguments)}});
['resize','orientationchange','focus','pageshow'].forEach(e=>addEventListener(e,()=>{rzF=1;wake(800)}));document.addEventListener('visibilitychange',()=>{if(!document.hidden){rzF=1;wake(800)}});
['pointerdown','pointermove','wheel','touchstart'].forEach(e=>addEventListener(e,ev=>{if(shown&&root&&root.contains(ev.target))wake()},{passive:true,capture:true}));
})();
