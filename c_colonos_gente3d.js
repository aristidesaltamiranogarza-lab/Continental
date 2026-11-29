// c_colonos_gente3d.js — COG3: en la vista 3D de Colonos, los que comercian contigo se paran junto al tapete en 3D (AV), animados en vivo.
// COGE (c_colonos_gente.js) decide quién, dónde (cajas de pantalla, las mismas de los 2D) y en qué estado; aquí cada uno cuelga de la cámara
// (CO3._.CA) a poca distancia, del tamaño y en el lugar de su caja: sube al entrar, respira, mira el tapete, ladea la cabeza al pensar,
// alza los brazos y brinca al aceptar, niega con la cabeza y se encoge al rechazar, festeja al cerrar el trato y baja al irse.
// Mientras está de pie, su copia sentada (MPJ) se esconde. Las burbujas, "Cambiar" y el toque siguen en las cajas de COGE (transparentes, encima).
(function(){
const D=.5,TQ=Math.tan(17*Math.PI/180),F={},AVS={};let G=null,raf=0,tl=0,SH=null;
const cl=x=>Math.max(0,Math.min(1,x)),back=t=>{const c=1.7;return 1+(c+1)*Math.pow(t-1,3)+c*Math.pow(t-1,2)},
 bump=(t,a,d)=>t>=0&&t<d?a*Math.sin(Math.PI*t/d):0;
const listo=()=>!!(window.CO3&&CO3.usa()&&CO3._&&CO3._.CA&&window.AV&&AV.ya()&&AV.crearYa);
function grupo(){const CA=CO3._.CA;if(!G){G=new THREE.Group();G.name='COG3'}if(G.parent!==CA)CA.add(G);return G}
function sentado(k,b){if(window.MPJ&&MPJ.oculta)MPJ.oculta(k,b)}
// el personaje de cada código se hace una vez y se guarda (5 como mucho en una partida de 6)
function av(c){let p=AVS[c];if(p)return p;p=AV.crearYa(c);if(!p)return null;AVS[c]=p;AV.pose(p,'Reposo');AV.calma(p,true);
 p.traverse(m=>{if(m.isMesh){m.castShadow=false;m.receiveShadow=false;m.frustumCulled=false}});return p}
// caras de AV2D.CARAS (deforman copias de boca, cejas y ojos): antes de poner otra se regresan las originales
function cara(f,c){if(f.cara===c)return;f.cara=c;const p=f.p;if(f.geo)f.geo.forEach((g,m)=>{if(m.geometry!==g){m.geometry.dispose();m.geometry=g}});
 f.geo=new Map();p.traverse(o=>{if(o.isMesh)f.geo.set(o,o.geometry)});const K=c&&window.AV2D&&AV2D.CARAS&&AV2D.CARAS[c];if(K&&K.extra)K.extra(p,THREE)}
function nueva(it,i,now){const p=av(it.c);if(!p)return null;const g=new THREE.Group();g.add(p);p.position.set(0,0,0);p.rotation.set(0,0,0);p.scale.setScalar(1);
 if(!SH)SH=[new THREE.CircleGeometry(.5,28),new THREE.MeshBasicMaterial({color:0x1e0f05,transparent:true,opacity:.26,depthWrite:false})];   // sombra suave bajo los pies, de frente a la cámara
 const sh=new THREE.Mesh(SH[0],SH[1]);sh.scale.set(AV.alto*.36,AV.alto*.05,1);sh.position.set(0,AV.alto*.012,-AV.alto*.1);g.add(sh);
 grupo().add(g);sentado(it.k,true);return {k:it.k,c:it.c,p,g,t0:now+i*80,out:0,s:'',sT:now,b:{...it},bv:{...it},w:{mano:0,cy:0,cx:.05},cara:''}}
// L: [{k,c,s,x,y,w,h,esp}] los que están; los demás bajan y se van
function pon(L){if(!listo()){vacia();return}const now=performance.now(),ya=new Set();
 L.forEach((it,i)=>{let f=F[it.k];if(f&&(f.c!==it.c||f.out)){quita(f);delete F[it.k];f=null}if(!f){f=nueva(it,i,now);if(!f)return;F[it.k]=f}ya.add(it.k);
  f.b={...it};if(it.s!==f.s){f.s=it.s;f.sT=now}});
 for(const k in F)if(!ya.has(+k)&&!F[k].out)F[k].out=now;anda()}
function fiesta(k){const now=performance.now();for(const x in F){const f=F[x];if(+x===+k){f.s='fin';f.sT=now}else if(!f.out)f.out=now}anda()}
function vacia(){const now=performance.now();for(const k in F)if(!F[k].out)F[k].out=now;anda()}
function quita(f){if(f.g.parent)f.g.parent.remove(f.g);f.g.remove(f.p);cara(f,'');AV.gesto(f.p,null);sentado(f.k,false)}
function anda(){if(!raf)raf=requestAnimationFrame(paso)}
function paso(now){raf=0;const dt=Math.min(100,now-(tl||now));tl=now;if(!listo()){for(const k in F){quita(F[k]);delete F[k]}return}
 const W=innerWidth,H=innerHeight,hh=D*TQ,hw=hh*W/H,a=1-Math.exp(-dt/110);let n=0;
 for(const k in F){const f=F[k];n++;
  // la caja se acerca a la nueva con el mismo ritmo que las de COGE (.38 s)
  for(const q of ['x','y','w','h'])f.bv[q]+=(f.b[q]-f.bv[q])*(1-Math.exp(-dt/95));
  const b=f.bv,hW=.96*b.h/H*2*hh,px=((b.x+b.w/2)/W*2-1)*hw,py=(1-(b.y+b.h*.98)/H*2)*hh,s=f.s,ts=(now-f.sT)/1000;
  const e=cl((now-f.t0)/500),k1=f.t0>now?0:back(e);let dy=-(1-k1)*.38*hW,ks=.82+.18*k1;
  if(f.out){const o=cl((now-f.out)/200);dy-=o*.22*hW;ks*=1-.08*o;if(o>=1){quita(f);delete F[k];continue}}
  // gestos: mano arriba al aceptar; la cabeza mira el tapete, piensa ladeándose, niega y luego cae
  const w=f.w,gm=s==='fin'?1:s==='si'?.8:0,ladoT=b.esp?-.12:.12;w.mano+=(gm-w.mano)*Math.min(1,dt/140);
  let cy=ladoT,cx=.05;if(s==='pi'){cy=ladoT+.1*Math.sin(now/420);cx=.16}else if(s==='si'||s==='fin')cx=-.08;
  else if(s==='no'){const sh=ts<1.5?.38*Math.sin(ts*Math.PI*2/.42)*(1-ts/1.5):0;cy=ladoT+sh;cx=ts>1.5?.28:.1;if(ts>1.5){const q=cl((ts-1.5)/.45);dy-=.025*hW*q;ks*=1-.04*q}}
  w.cy+=(cy-w.cy)*(s==='no'&&ts<1.5?1:a);w.cx+=(cx-w.cx)*a;AV.gesto(f.p,{arr:w.mano,cy:w.cy,cx:w.cx});   // brazos arriba: se ve desde cualquier lado (una mano sola queda tras la cabeza)
  if(s==='si')dy+=hW*(bump(ts,.09,.32)+bump(ts-.32,.035,.28));else if(s==='fin')dy+=hW*(bump(ts,.13,.36)+bump(ts-.42,.06,.3)+bump(ts-.8,.03,.22));
  cara(f,s==='si'||s==='fin'?'feliz':s==='no'&&ts>.2?'triste':'');
  f.g.visible=f.t0<=now;f.g.position.set(px,py+dy,-D);f.g.scale.setScalar(hW/AV.alto*ks);
  f.g.rotation.set(0,Math.atan2(-px,D)+(b.esp?-.22:.22),0)}   // de frente a la cámara, un poco hacia el tapete
 if(n)raf=requestAnimationFrame(paso);else tl=0}
window.COG3={listo,pon,fiesta,vacia};
})();
