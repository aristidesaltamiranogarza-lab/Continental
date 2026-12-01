// c_bg3d.js — BG3: el tablero 3D del Backgammon de la casa (reemplaza a C3D.mkBG). Medidas y dibujo en c_bg_arte.js (BGA),
// estado y toques en c_bg.js (BGX). c_juegos3d.js lo arma (BG3.mk), lo sincroniza (BG3.sync) y lo anima (BG3.paso);
// c_jg3_mesa.js le pide la toma de cámara (BG3.toma) para que el tablero quepa entero entre la interfaz de arriba y la de abajo.
// Fichas: un InstancedMesh por color (2 dibujos); solo se recalculan las matrices mientras algo se mueve.
(function(){
let T=null,G0=null,CK=[],DD=[],ZN={},GL={},RING=null,listo=false,k0=null,gid=0,mv=0;
const A=()=>window.BGA,v3=(x,y,z)=>new T.Vector3(x,y,z);
// textura del campo (canvas) y de la madera del marco
function texCampo(){const B=A(),cw=1536,ch=Math.round(cw*B.D/B.W),c=document.createElement('canvas');c.width=cw;c.height=ch;const g=c.getContext('2d'),s=cw/B.W;
 g.setTransform(s,0,0,s,cw/2,ch/2);B.campo(g,s,0);const t=new T.CanvasTexture(c);t.anisotropy=8;if('colorSpace' in t)t.colorSpace=T.SRGBColorSpace;else t.encoding=T.sRGBEncoding;return t}
function texMadera(a,b,sem){const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');g.setTransform(256,0,0,256,0,0);A().vetas(g,0,0,1,1,a,b,'rgba(0,0,0,.28)',sem,1);
 const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;if('colorSpace' in t)t.colorSpace=T.SRGBColorSpace;else t.encoding=T.sRGBEncoding;return t}
// ficha: torneada, canto redondeado y cara con un surco
function geoFicha(){const B=A(),r=B.R,h=B.H,P=[[0,0],[r*.9,0],[r*.985,h*.1],[r,h*.3],[r,h*.7],[r*.985,h*.9],[r*.9,h],[r*.8,h],[r*.76,h*.9],[r*.7,h*.9],[r*.66,h*.97],[0,h*.97]].map(([a,b])=>new T.Vector2(a,b));
 const g=new T.LatheGeometry(P,30);g.computeVertexNormals();return g}
// dado de esquinas redondas con las seis caras en un atlas (3x2)
function geoDado(s){const g=new T.BoxGeometry(s,s,s,4,4,4),p=g.attributes.position,v=new T.Vector3(),r=s*.18,h=s/2-r;
 for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const c=v3(Math.max(-h,Math.min(h,v.x)),Math.max(-h,Math.min(h,v.y)),Math.max(-h,Math.min(h,v.z)));const d=v.clone().sub(c);if(d.length()>1e-6)d.setLength(r);p.setXYZ(i,c.x+d.x,c.y+d.y,c.z+d.z)}
 g.computeVertexNormals();
 // caras de BoxGeometry: +x,-x,+y,-y,+z,-z → 3,4,1,6,2,5 (opuestas suman 7); cada cara ocupa su celda del atlas
 const uv=g.attributes.uv,per=uv.count/6,V=[3,4,1,6,2,5];for(let f=0;f<6;f++){const n=V[f]-1,cx=n%3,cy=Math.floor(n/3);for(let i=f*per;i<(f+1)*per;i++)uv.setXY(i,(cx+uv.getX(i))/3,(cy+uv.getY(i))/2*1)}
 return g}
function texDado(){const c=document.createElement('canvas');c.width=384;c.height=256;const g=c.getContext('2d');for(let n=0;n<6;n++)A().cara(g,n+1,(n%3)*128,(1-Math.floor(n/3))*128,128);
 const t=new T.CanvasTexture(c);t.anisotropy=4;if('colorSpace' in t)t.colorSpace=T.SRGBColorSpace;else t.encoding=T.sRGBEncoding;return t}
// normal de la cara con el valor v
const NV={1:[0,1,0],6:[0,-1,0],3:[1,0,0],4:[-1,0,0],2:[0,0,1],5:[0,0,-1]};
// e: lo de JG3.build (THREE, SC, hits, std); at: centro de la mesa (x, y del tablero, z)
function mk(e,at){T=e.THREE;const B=A();G0=new T.Group();G0.position.set(at.x-(B.X1+B.X0)/2,at.y,at.z);e.SC.add(G0);
 const M=(geo,mat,x,y,z,p)=>{const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;(p||G0).add(m);return m};
 const tw=texMadera(B.C.marco,B.C.marco2,5),wood=new T.MeshStandardMaterial({map:tw,roughness:.42,metalness:0}),laton=new T.MeshStandardMaterial({color:B.C.laton,roughness:.3,metalness:.85}),
  felt=new T.MeshStandardMaterial({color:B.C.bandeja,roughness:.95});
 const ow=B.X1-B.X0,od=B.Z1-B.Z0,cx=(B.X1+B.X0)/2,E=.05;   // E: lo que sube el marco sobre el campo
 M(new T.BoxGeometry(ow,.08,od),wood,cx,-.04,0);
 // campo con su textura
 const f=new T.Mesh(new T.PlaneGeometry(B.W,B.D),new T.MeshStandardMaterial({map:texCampo(),roughness:.55}));f.rotation.x=-Math.PI/2;f.position.y=.001;f.receiveShadow=true;G0.add(f);
 // marco: largueros, cabeceras, barra y bandeja de salida
 const rail=(w,d,x,z)=>M(new T.BoxGeometry(w,E,d),wood,x,E/2,z);
 rail(ow,B.RAIL,cx,-B.D/2-B.RAIL/2);rail(ow,B.RAIL,cx,B.D/2+B.RAIL/2);rail(B.RAIL,B.D,-B.W/2-B.RAIL/2,0);rail(B.RAIL,B.D,B.W/2+B.RAIL/2,0);rail(B.RAIL,B.D,B.X1-B.RAIL/2,0);
 M(new T.BoxGeometry(B.BAR,E,B.D),wood,0,E/2,0);
 M(new T.BoxGeometry(B.TR,.01,B.D),felt,B.TX,.005,0);rail(B.TR,.03,B.TX,0);
 // bisagras de latón sobre la barra
 [-1,1].forEach(s=>{const h=M(new T.CylinderGeometry(.03,.03,.2,16),laton,0,E+.012,s*B.D*.3);h.rotation.x=Math.PI/2;M(new T.BoxGeometry(B.BAR*.7,.006,.16),laton,0,E+.002,s*B.D*.3)});
 // fichas: un InstancedMesh por color
 const gf=geoFicha();CK=[0,1].map(p=>{const m=new T.InstancedMesh(gf,new T.MeshStandardMaterial({color:p?B.C.negra:B.C.marfil,roughness:p?.32:.38,metalness:0}),15);m.castShadow=m.receiveShadow=true;m.frustumCulled=false;G0.add(m);
  m.u=Array.from({length:15},()=>({p:v3(B.TX,.01,0),de:1,a:null,b:null,t0:0,arc:0}));return m});
 // dados
 const gd=geoDado(.15),td=texDado();DD=[0,1,2,3].map(()=>{const m=M(gd,new T.MeshStandardMaterial({map:td,roughness:.3}),0,-1,0);m.visible=false;m.u={};return m});
 // brillos: destinos (punta iluminada) y anillos en las fichas que se pueden mover
 const gc=document.createElement('canvas');gc.width=16;gc.height=128;const gg=gc.getContext('2d'),lg=gg.createLinearGradient(0,0,0,128);lg.addColorStop(0,'rgba(255,255,255,.9)');lg.addColorStop(1,'rgba(255,255,255,0)');gg.fillStyle=lg;gg.fillRect(0,0,16,128);
 const tg=new T.CanvasTexture(gc),tri=new T.Shape();tri.moveTo(-B.PW*.47,0);tri.lineTo(B.PW*.47,0);tri.lineTo(0,B.PL);tri.closePath();const gt=new T.ShapeGeometry(tri);
 {const uv=gt.attributes.uv,p=gt.attributes.position;for(let i=0;i<uv.count;i++)uv.setXY(i,.5,1-p.getY(i)/B.PL)}
 const glow=(geo,x,z,rot)=>{const m=new T.Mesh(geo,new T.MeshBasicMaterial({color:0xffd27a,map:tg,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending}));m.rotation.x=-Math.PI/2;if(rot)m.rotation.z=Math.PI;m.position.set(x,.004,z);m.renderOrder=2;m.visible=false;G0.add(m);return m};
 for(let i=0;i<24;i++)GL[i]=glow(gt,B.px(i),B.pz(i),i>=12);
 GL[-1]=glow(new T.PlaneGeometry(B.TR,B.D),B.TX,0);GL[-1].material.map=null;
 RING=[];const gr=new T.RingGeometry(B.R*.98,B.R*1.22,36);for(let k=0;k<16;k++){const m=new T.Mesh(gr,new T.MeshBasicMaterial({color:0xffc94a,transparent:true,opacity:.0,depthWrite:false}));m.rotation.x=-Math.PI/2;m.visible=false;m.renderOrder=3;G0.add(m);RING.push(m)}
 // zonas para tocar
 const zm=new T.MeshBasicMaterial({visible:false}),zona=(w,d,x,z,p)=>{const m=new T.Mesh(new T.PlaneGeometry(w,d),zm);m.rotation.x=-Math.PI/2;m.position.set(x,.06,z);m.userData.hit={t:'bg',p};G0.add(m);e.hits.push(m);ZN[p]=m};
 for(let i=0;i<24;i++)zona(B.PW,B.D/2,B.px(i),B.pz(i)/2,i);zona(B.BAR,B.D,0,0,25);zona(B.TR+B.RAIL,B.D,B.TX,0,-1);
 G0.updateMatrixWorld(true);listo=true;sync();return G0}
// ---------- estado → destinos de cada ficha ----------
function sync(){if(!listo)return;const B=A(),G=BGX.g(),S=BGX.slots(G),now=performance.now();
 if(G&&G.id!==gid){gid=G.id;CK.forEach(m=>m.u.forEach(u=>{u.t0=0;u.b=null}))}
 [0,1].forEach(p=>CK[p].u.forEach((u,c)=>{const s=S?S[p][c]:{w:'off',i:-1,k:c},L=B.lugar(p,s),y=L.de?B.R:.0005+L.y*B.H;const to=v3(L.x,y,L.z);
  if(!u.b||u.b.distanceToSquared(to)>1e-8||u.de!==L.de){const habia=!!u.b,lejos=habia&&u.b.distanceTo(to)>.3;u.a=u.p.clone();u.b=to;u.t0=habia?now:0;u.arc=lejos?.16:.06;u.de=L.de;if(!u.t0)u.p.copy(to);mv=now+700}}));
 // dados: tirada nueva = vuelan desde la orilla de quien tira
 const ds=G&&G.st=='play'?BGX.dados(G):[];DD.forEach((d,j)=>{d.visible=j<ds.length;if(!d.visible)return;const v=ds[j].v,n=ds.length,quien=G.turn;
  d.material.color.setScalar(ds[j].u?.42:1);d.u.to=v3(B.dadoX(quien,j,n),.075,(j%2?.07:-.07));
  const q=new T.Quaternion().setFromUnitVectors(v3(...NV[v]),v3(0,1,0)),yaw=new T.Quaternion().setFromAxisAngle(v3(0,1,0),((G.rn*7+j*3)%10-5)*.12);d.u.q=yaw.multiply(q)});
 const key=G&&G.st=='play'?G.id+'.'+G.rn:k0;if(key!==k0){if(k0!==null)DD.forEach((d,j)=>{d.u.t0=now+j*40;d.u.from=v3((G.turn?1:-1)*0+d.u.to.x*.2,.5,(G.turn?-1:1)*B.D*.62);d.u.ax=v3(Math.random()-.5,Math.random()-.5,Math.random()-.5).normalize();d.u.sp=14+Math.random()*8});k0=key}
 marca();mv=Math.max(mv,now+900)}
// brillos según lo que se puede tocar
function marca(){if(!listo)return;const B=A(),G=BGX.g(),k=BGX.marks(G),S=BGX.slots(G);Object.values(GL).forEach(m=>{m.visible=false;m.u=0});RING.forEach(r=>{r.visible=false});
 if(!G||!S)return;const me=BGX.yo(G);let n=0;
 const tope=(i)=>{let best=null;S[me].forEach((s,c)=>{if((i==25?s.w=='bar':s.w=='p'&&s.i===i)&&(!best||s.k>best.s.k))best={s,c}});return best};
 k.dst.forEach((kind,i)=>{const m=GL[i];if(m){m.visible=true;m.u=kind}});
 k.src.forEach(i=>{const t=tope(i);if(!t||n>=RING.length)return;const L=B.lugar(me,t.s),r=RING[n++];r.position.set(L.x,(L.y+1)*B.H+.004+(i===k.sel?.05:0),L.z);r.visible=true;r.u=i===k.sel?2:1;r.uc=t.c});
 CK.forEach(m=>{m.sel=-1;m.dirty=true});const ts=k.sel!=null&&tope(k.sel);if(ts)CK[me].sel=ts.c}
// ---------- cada cuadro ----------
const ease=k=>k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2,M4=()=>new T.Matrix4(),Q=()=>new T.Quaternion();let m4,qq,sc1,qde;
function paso(now){if(!listo)return;m4=m4||M4();qq=qq||Q();sc1=sc1||v3(1,1,1);qde=qde||new T.Quaternion().setFromAxisAngle(v3(1,0,0),Math.PI/2);
 const anim=now<mv;CK.forEach((m,p)=>{if(!anim&&!(m.sel>=0)&&!m.dirty)return;m.dirty=false;m.u.forEach((u,c)=>{if(u.t0){const k=Math.min(1,(now-u.t0)/(380+u.a.distanceTo(u.b)*120)),e=ease(k);u.p.lerpVectors(u.a,u.b,e);u.p.y+=Math.sin(k*Math.PI)*u.arc;if(k>=1){u.t0=0;u.p.copy(u.b)}}
   const lift=c===m.sel?.05+Math.sin(now/260)*.008:0;m4.compose(v3(u.p.x,u.p.y+lift,u.p.z),u.de?qde:qq.set(0,0,0,1),sc1);m.setMatrixAt(c,m4)});m.instanceMatrix.needsUpdate=true;if(m.sel>=0)mv=Math.max(mv,now+50)});
 // anillos y puntas laten despacio
 const lat=.5+.5*Math.sin(now/340);RING.forEach(r=>{if(r.visible)r.material.opacity=r.u==2?1:.55+.35*lat});
 Object.values(GL).forEach(m=>{if(m.visible)m.material.opacity=(m.u==2?.45:.7)+.3*lat});
 DD.forEach(d=>{const u=d.u;if(!d.visible||!u.to)return;if(u.t0&&now>=u.t0){const k=Math.min(1,(now-u.t0)/900),e=1-Math.pow(1-k,3);
   d.position.lerpVectors(u.from,u.to,e);d.position.y=u.to.y+Math.abs(Math.sin(k*Math.PI*2.5))*(1-k)*.28;
   const giro=new T.Quaternion().setFromAxisAngle(u.ax,(1-e)*u.sp);d.quaternion.copy(u.q).premultiply(giro);if(k>=1)u.t0=0;mv=Math.max(mv,now+60)}
  else if(!u.t0){d.position.copy(u.to);d.quaternion.copy(u.q)}});
 return anim||RING.some(r=>r.visible)}
// ---------- cámara ----------
// toma para ver el tablero entero desde tu lado (lado: 1 = p0 en z+, -1 = p1) dejando libre arriba y abajo lo que ocupa la interfaz
let tk='',tm=null;
function toma(C,W,H,lado){const B=A(),key=[W,H,lado,C.fov].join();if(key===tk&&tm)return tm;
 const vert=H>W*1.05,corto=H<520&&!vert,ctr=v3((B.X0+B.X1)/2,0,0).applyMatrix4(G0.matrixWorld);
 // márgenes en px que ocupa la interfaz: arriba las pastillas, abajo los botones (en horizontal bajito: a los lados)
 const mg=corto?{t:60,b:16,l:170,r:150}:{t:vert?180:130,b:vert?110:96,l:14,r:14};
 const el=(vert?66:corto?52:56)*Math.PI/180,yaw=vert?Math.PI/2*lado:0;
 const dir=v3(Math.sin(yaw)*Math.cos(el),Math.sin(el),Math.cos(yaw)*Math.cos(el)*lado).normalize();
 const cs=[];[B.X0,B.X1].forEach(x=>[B.Z0,B.Z1].forEach(z=>[0,.12].forEach(y=>cs.push(v3(x,y,z).applyMatrix4(G0.matrixWorld)))));
 const cam=new T.PerspectiveCamera(C.fov,W/H,.05,100),rx=v3();
 const prueba=(d,c0)=>{cam.position.copy(c0).addScaledVector(dir,d);cam.lookAt(c0);cam.updateMatrixWorld();let x0=9,x1=-9,y0=9,y1=-9;cs.forEach(p=>{const q=p.clone().project(cam);x0=Math.min(x0,q.x);x1=Math.max(x1,q.x);y0=Math.min(y0,q.y);y1=Math.max(y1,q.y)});return {x0,x1,y0,y1}};
 const R={x0:-1+2*mg.l/W,x1:1-2*mg.r/W,y0:-1+2*mg.b/H,y1:1-2*mg.t/H};let lo=1,hi=30,c0=ctr.clone();
 for(let it=0;it<2;it++){lo=1;hi=30;for(let k=0;k<26;k++){const d=(lo+hi)/2,b=prueba(d,c0);if(b.x1-b.x0<=R.x1-R.x0&&b.y1-b.y0<=R.y1-R.y0)hi=d;else lo=d}
  // centra la caja proyectada en el hueco libre corriendo el punto de mira
  const b=prueba(hi,c0),dx=((b.x0+b.x1)-(R.x0+R.x1))/2,dy=((b.y0+b.y1)-(R.y0+R.y1))/2,th=Math.tan(C.fov*Math.PI/360)*hi;
  const right=v3().setFromMatrixColumn(cam.matrixWorld,0),up=v3().setFromMatrixColumn(cam.matrixWorld,1);c0.addScaledVector(right,dx*th*W/H).addScaledVector(up,dy*th)}
 prueba(hi,c0);tk=key;return tm={pos:cam.position.clone(),q:cam.quaternion.clone()}}
window.BG3={mk,sync,marca,paso,toma,on:()=>listo,grupo:()=>G0};
if(window.BGX)BGX.avisa(sync);
})();
