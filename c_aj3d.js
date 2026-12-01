// c_aj3d.js — AJ3: el ajedrez 3D de la casa: mesa de nogal con dos sillas, tablero de taracea (c_aj_arte.js) y piezas torneadas.
// c_juegos3d.js lo arma (AJ3.mk), lo sincroniza (AJ3.sync) y lo anima (AJ3.paso); c_jg3_mesa.js le pide la toma de cámara (AJ3.toma).
// Piezas: un InstancedMesh por tipo y color (12 dibujos); cada pieza tiene id estable (AJX.piezas): la que se mueve se desliza (el caballo
// salta), la comida vuela a la orilla de quien la comió, al coronar el peón se hunde y sale la pieza nueva, y con mate el rey cae.
(function(){
let T=null,sucio=true,G0=null,TY=1.2,MS={},EST=new Map(),FANT=[],listo=false,gid=0,mv=0,DOT=null,RNG=null,ULT=[],SEL=null,REY=null,muerto=-1;
const A=()=>window.AJA,v3=(x,y,z)=>new T.Vector3(x,y,z),CAP={1:8,2:10,3:10,4:10,5:9,6:1};
const sRGB=t=>{if('colorSpace' in t)t.colorSpace=T.SRGBColorSpace;else t.encoding=T.sRGBEncoding;return t};
function texMadera(a,b,sem,n){const c=document.createElement('canvas');c.width=c.height=n||256;const g=c.getContext('2d');A().vetas(g,0,0,c.width,c.width,a,b,sem,false,c.width/40);
 const t=sRGB(new T.CanvasTexture(c));t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t}
function texTablero(){const n=Math.min(2048,innerWidth*(devicePixelRatio||1)>1400?2048:1024),c=document.createElement('canvas');c.width=c.height=n;A().tablero(c.getContext('2d'),n,false,true);
 const t=sRGB(new T.CanvasTexture(c));t.anisotropy=8;return t}
// brillo redondo (para el jaque y la casilla elegida)
function texBrillo(rgb){const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),r=g.createRadialGradient(64,64,4,64,64,64);
 r.addColorStop(0,`rgba(${rgb},.95)`);r.addColorStop(.55,`rgba(${rgb},.5)`);r.addColorStop(1,`rgba(${rgb},0)`);g.fillStyle=r;g.fillRect(0,0,128,128);return new T.CanvasTexture(c)}
// silla de nogal con respaldo de travesaños, mirando a la mesa (s = 1 lado blancas z+, -1 negras)
function silla(mat,s){const P=new T.Group(),M=(w,h,d,x,y,z)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;P.add(m);return m};
 M(.78,.07,.72,0,.86,0);[[-.34,-.3],[.34,-.3],[-.34,.3],[.34,.3]].forEach(([x,z])=>M(.06,.86,.06,x,.43,z));
 [-.34,.34].forEach(x=>M(.06,.95,.06,x,1.37,.33));M(.74,.09,.05,0,1.8,.33);M(.74,.06,.04,0,1.55,.33);M(.74,.06,.04,0,1.3,.33);
 [[0,.16,.33,.68,.04,.04],[0,.16,-.3,.68,.04,.04]].forEach(([x,y,z,w,h,d])=>M(w,h,d,x,y,z));
 P.rotation.y=s>0?0:Math.PI;return P}
// e: lo de JG3.build (THREE, SC, hits, OB, std); at: centro de la mesa {x,z}
function mk(e,at){T=e.THREE;const B=A(),L=B.LADO;G0=new T.Group();G0.position.set(at.x,0,at.z);e.SC.add(G0);
 const M=(geo,mat,x,y,z,p)=>{const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;(p||G0).add(m);return m};
 const tw=texMadera('#4a2a16','#6a3e22',7,512),wood=new T.MeshStandardMaterial({map:tw,roughness:.5}),wd2=new T.MeshStandardMaterial({map:tw,roughness:.55,color:0xc8b8a8});
 // mesa: cubierta con canto, faldón y cuatro patas torneadas
 const W=2.5;M(new T.BoxGeometry(W,.08,W),wood,0,TY-.04,0);M(new T.BoxGeometry(W-.2,.16,W-.2),wd2,0,TY-.16,0);
 const pata=new T.LatheGeometry([[0,0],[.09,0],[.1,.04],[.07,.1],[.055,.4],[.075,.55],[.06,.62],[.05,.9],[.08,1.0],[.08,TY-.24],[0,TY-.24]].map(([a,b])=>new T.Vector2(a,b)),18);
 [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([a,b])=>M(pata,wood,a*(W/2-.18),0,b*(W/2-.18)));
 // tablero: caja con la taracea arriba y el canto de nogal
 const top=new T.MeshStandardMaterial({map:texTablero(),roughness:.38}),canto=new T.MeshStandardMaterial({map:tw,roughness:.4,color:0x9a8070});
 M(new T.BoxGeometry(L,B.ALTO,L),[canto,canto,top,canto,canto,canto],0,TY+B.ALTO/2,0);
 // sillas (blancas en z+, negras en z-)
 [1,-1].forEach(s=>{const c=silla(wood,s);c.position.set(0,0,s*1.72);G0.add(c);e.OB.push({x:at.x,z:at.z+s*1.75,r:.5})});e.OB.push({x:at.x,z:at.z,r:1.55});
 // piezas: un InstancedMesh por tipo y color
 const mats=[new T.MeshStandardMaterial({color:B.C.blanca,roughness:.42,vertexColors:true}),new T.MeshStandardMaterial({color:B.C.negra,roughness:.3,vertexColors:true})];
 for(let tp=1;tp<=6;tp++){const gm=B.geo(T,tp);[0,1].forEach(c=>{const m=new T.InstancedMesh(gm,mats[c],CAP[tp]);m.castShadow=m.receiveShadow=true;m.frustumCulled=false;
  const z=new T.Matrix4().makeScale(0,0,0);for(let i=0;i<CAP[tp];i++)m.setMatrixAt(i,z);m.libre=Array.from({length:CAP[tp]},(_,i)=>i);G0.add(m);MS[tp+'.'+c]=m})}
 // marcas: última jugada, casilla elegida, jaque, puntos de destino y aros de captura
 const yb=TY+B.ALTO+.002,plano=(mat,s)=>{const m=new T.Mesh(new T.PlaneGeometry(s||B.SQ,s||B.SQ),mat);m.rotation.x=-Math.PI/2;m.position.y=yb;m.visible=false;m.renderOrder=2;G0.add(m);return m};
 ULT=[0,1].map(()=>plano(new T.MeshBasicMaterial({color:0xffcf6a,transparent:true,opacity:.34,depthWrite:false})));
 SEL=plano(new T.MeshBasicMaterial({color:0xffe08a,transparent:true,opacity:.5,depthWrite:false}));
 REY=plano(new T.MeshBasicMaterial({map:texBrillo('230,40,30'),transparent:true,depthWrite:false,blending:T.AdditiveBlending}),B.SQ*1.5);REY.position.y=yb+.001;
 DOT=new T.InstancedMesh(new T.CircleGeometry(.03,24).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:0x2a1a0e,transparent:true,opacity:.38,depthWrite:false}),28);
 RNG=new T.InstancedMesh(new T.RingGeometry(.078,.096,32).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:0x2a1a0e,transparent:true,opacity:.4,depthWrite:false}),16);
 [DOT,RNG].forEach(m=>{m.count=0;m.renderOrder=3;m.position.y=yb+.002;m.frustumCulled=false;G0.add(m)});
 // casillas para tocar
 const zm=new T.MeshBasicMaterial({visible:false}),zg=new T.PlaneGeometry(B.SQ,B.SQ);
 for(let q=0;q<64;q++){const m=new T.Mesh(zg,zm);m.rotation.x=-Math.PI/2;m.position.set(B.X(q&7),yb+.05,B.Z(q>>3));m.userData.hit={t:'aj',sq:q};G0.add(m);e.hits.push(m)}
 G0.updateMatrixWorld(true);listo=true;sync();return G0}
// ---------- dónde va cada pieza ----------
const Y0=()=>TY+A().ALTO;
// comida número n por quien juega con by (0 blancas: a su derecha, x+; 1 negras: x-), en dos filas
function lugarCap(by,n){const B=A(),s=by?-1:1,col=n>=8?1:0,k=n%8;return v3(s*(B.LADO/2+.1+col*.13),TY,s*(B.LADO/2-.12-k*.105))}
const lugar=p=>p.sq>=0?v3(A().X(p.sq&7),Y0(),A().Z(p.sq>>3)):lugarCap(p.by,p.cap);
function toma1(m){const i=m.libre.shift();return i==null?-1:i}
function suelta1(m,i){if(i<0)return;m.setMatrixAt(i,new T.Matrix4().makeScale(0,0,0));m.instanceMatrix.needsUpdate=true;m.libre.push(i)}
// ---------- estado → destinos ----------
function sync(){if(!listo)return;const G=AJX.g(),now=performance.now();
 if(!G){EST.forEach(u=>suelta1(MS[u.tp+'.'+u.col],u.i));EST.clear();marca();mv=now+100;return}
 const nueva=G.id!==gid;if(nueva){gid=G.id;muerto=-1;EST.forEach(u=>suelta1(MS[u.tp+'.'+u.col],u.i));EST.clear();FANT.forEach(f=>suelta1(f.m,f.i));FANT=[]}
 const L=AJX.piezas(G),vistos=new Set();
 L.forEach(p=>{vistos.add(p.id);const to=lugar(p);let u=EST.get(p.id);
  if(!u){u={tp:p.tp,col:p.col,i:toma1(MS[p.tp+'.'+p.col]),p:to.clone(),a:to.clone(),b:to,t0:0,dur:1,arc:0,s:1,g0:0};EST.set(p.id,u);return}
  if(u.tp!==p.tp){// coronación (o deshacerla): la pieza vieja queda como fantasma que se hunde; la nueva crece al llegar
   const m0=MS[u.tp+'.'+u.col];FANT.push({m:m0,i:u.i,a:u.p.clone(),b:to.clone(),t0:now,dur:420,tp:u.tp,col:u.col});u.tp=p.tp;u.i=toma1(MS[p.tp+'.'+p.col]);u.g0=now+380;u.s=0;u.p=to.clone();u.a=to.clone();u.b=to;u.t0=0;return}
  if(u.b.distanceToSquared(to)>1e-8){const d=u.p.distanceTo(to);u.a=u.p.clone();u.b=to;u.t0=now;u.dur=Math.min(900,260+d*300);
   u.arc=p.sq<0?.16:p.tp===2?.13:d>.5?.05:.025}});
 EST.forEach((u,id)=>{if(!vistos.has(id)){suelta1(MS[u.tp+'.'+u.col],u.i);EST.delete(id)}});
 // con mate, el rey del que perdió se cae
 const f=AJX.info(G);muerto=G.st=='end'&&G.why=='mate'?f.ids[f.s.ks[f.s.t]]:-1;const ku=EST.get(muerto);if(ku&&!ku.c0)ku.c0=now+500;EST.forEach((u,id)=>{if(id!==muerto)u.c0=0});
 marca();mv=now+1200;sucio=true}
// marcas según lo que se puede tocar
function marca(){if(!listo)return;const B=A(),G=AJX.g(),k=G?AJX.marks(G):null,o=new T.Object3D();
 ULT.forEach((m,j)=>{const q=k&&k.ult?k.ult[j]:-1;m.visible=q>=0;if(q>=0)m.position.set(B.X(q&7),m.position.y,B.Z(q>>3))});
 SEL.visible=!!k&&k.sel>=0;if(SEL.visible)SEL.position.set(B.X(k.sel&7),SEL.position.y,B.Z(k.sel>>3));
 REY.visible=!!k&&k.rey>=0;if(REY.visible)REY.position.set(B.X(k.rey&7),REY.position.y,B.Z(k.rey>>3));
 let nd=0,nr=0;if(k)k.dst.forEach((t,q)=>{o.position.set(B.X(q&7),0,B.Z(q>>3));o.updateMatrix();if(t=='x'&&nr<16)RNG.setMatrixAt(nr++,o.matrix);else if(nd<28)DOT.setMatrixAt(nd++,o.matrix)});
 DOT.count=nd;RNG.count=nr;DOT.instanceMatrix.needsUpdate=RNG.instanceMatrix.needsUpdate=true;mv=Math.max(mv,performance.now()+60)}
// ---------- cada cuadro ----------
const ease=k=>k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2,back=k=>{const c=1.7;return 1+(c+1)*Math.pow(k-1,3)+c*Math.pow(k-1,2)};
let m4,qq,qn,sc,ROT={};
function paso(now){if(!listo)return false;m4=m4||new T.Matrix4();qq=qq||new T.Quaternion();sc=sc||v3(1,1,1);
 // caballos de tres cuartos (mirando al rival y un poco a la izquierda de su dueño): así se lee la cabeza desde tu silla
 if(!ROT.w){ROT.w=new T.Quaternion().setFromAxisAngle(v3(0,1,0),Math.PI*.7);ROT.b=new T.Quaternion().setFromAxisAngle(v3(0,1,0),-Math.PI*.3);ROT.id=new T.Quaternion()}
 const sl=AJX.marks(AJX.g()).sel,G=AJX.g(),f=G&&sl>=0?AJX.info(G):null,idSel=f?f.ids[sl]:-1,anim=now<mv;if(!anim&&idSel<0&&!FANT.length&&!sucio)return false;sucio=false;
 const sucios=new Set(),pon=(m,i,p,q,s)=>{if(i<0)return;sc.setScalar(s);m4.compose(p,q,sc);m.setMatrixAt(i,m4);sucios.add(m)};
 EST.forEach((u,id)=>{let p=u.p;if(u.t0){const k=Math.min(1,(now-u.t0)/u.dur),e=ease(k);p.lerpVectors(u.a,u.b,e);p.y+=Math.sin(k*Math.PI)*u.arc;if(k>=1){u.t0=0;p.copy(u.b)}mv=Math.max(mv,now+40)}
  if(u.g0){const k=Math.max(0,Math.min(1,(now-u.g0)/380));u.s=k>0?back(k):0;if(k>=1){u.g0=0;u.s=1}mv=Math.max(mv,now+40)}
  const q=u.tp===2?(u.col?ROT.b:ROT.w):ROT.id;let qf=q,pp=p;
  if(id===idSel){pp=p.clone();pp.y+=.045+Math.sin(now/240)*.008}
  if(u.c0&&now>u.c0){// el rey cae de lado
   const k=Math.min(1,(now-u.c0)/650),e=k<1?1-Math.pow(1-k,3):1,ang=e*Math.PI/2*1.02-Math.sin(Math.min(1,k*1.4)*Math.PI)*.04,s=u.col?1:-1;
   qf=new T.Quaternion().setFromAxisAngle(v3(0,0,1),s*ang);pp=p.clone();pp.y+=Math.sin(e*Math.PI/2)*.06;if(k<1)mv=Math.max(mv,now+40)}
  pon(MS[u.tp+'.'+u.col],u.i,pp,qf,u.s)});
 FANT=FANT.filter(f=>{const k=Math.min(1,(now-f.t0)/f.dur),p=f.a.clone().lerp(f.b,ease(Math.min(1,k*1.6)));const s=k<.55?1:Math.max(0,1-(k-.55)/.45);
  pon(f.m,f.i,p,f.tp===2?(f.col?ROT.b:ROT.w):ROT.id,s);if(k>=1){suelta1(f.m,f.i);return false}mv=Math.max(mv,now+40);return true});
 sucios.forEach(m=>{m.instanceMatrix.needsUpdate=true});
 // el brillo del jaque late
 if(REY.visible){REY.material.opacity=.55+.35*Math.sin(now/180);mv=Math.max(mv,now+40)}if(SEL.visible)SEL.material.opacity=.38+.14*Math.sin(now/260);
 return true}
// ---------- cámara ----------
// toma para ver el tablero entero desde tu lado (lado: 1 blancas en z+, -1 negras) dejando libre lo que ocupa la interfaz
let tk='',tm=null;
function toma(C,W,H,lado){const B=A(),key=[W,H,lado,C.fov].join();if(key===tk&&tm)return tm;
 const vert=H>W*1.05,corto=H<520&&!vert,ctr=v3(0,TY,0).applyMatrix4(G0.matrixWorld);
 const mg=corto?{t:56,b:14,l:200,r:170}:{t:vert?110:96,b:vert?120:100,l:14,r:14};
 const el=(vert?70:corto?56:60)*Math.PI/180,dir=v3(0,Math.sin(el),Math.cos(el)*lado).normalize();
 const h=B.LADO/2+.02,cs=[];[-h,h].forEach(x=>[-h,h].forEach(z=>[0,.3].forEach(y=>cs.push(v3(x,TY+y,z).applyMatrix4(G0.matrixWorld)))));
 const cam=new T.PerspectiveCamera(C.fov,W/H,.05,100);
 const prueba=(d,c0)=>{cam.position.copy(c0).addScaledVector(dir,d);cam.lookAt(c0);cam.updateMatrixWorld();let x0=9,x1=-9,y0=9,y1=-9;cs.forEach(p=>{const q=p.clone().project(cam);x0=Math.min(x0,q.x);x1=Math.max(x1,q.x);y0=Math.min(y0,q.y);y1=Math.max(y1,q.y)});return {x0,x1,y0,y1}};
 const R={x0:-1+2*mg.l/W,x1:1-2*mg.r/W,y0:-1+2*mg.b/H,y1:1-2*mg.t/H};let hi=30,c0=ctr.clone();
 for(let it=0;it<2;it++){let lo=1;hi=30;for(let k=0;k<26;k++){const d=(lo+hi)/2,b=prueba(d,c0);if(b.x1-b.x0<=R.x1-R.x0&&b.y1-b.y0<=R.y1-R.y0)hi=d;else lo=d}
  const b=prueba(hi,c0),dx=((b.x0+b.x1)-(R.x0+R.x1))/2,dy=((b.y0+b.y1)-(R.y0+R.y1))/2,th=Math.tan(C.fov*Math.PI/360)*hi;
  const right=v3().setFromMatrixColumn(cam.matrixWorld,0),up=v3().setFromMatrixColumn(cam.matrixWorld,1);c0.addScaledVector(right,dx*th*W/H).addScaledVector(up,dy*th)}
 prueba(hi,c0);tk=key;return tm={pos:cam.position.clone(),q:cam.quaternion.clone()}}
window.AJ3={mk,sync,marca,paso,toma,on:()=>listo,grupo:()=>G0};
if(window.AJX)AJX.avisa(sync);
})();
