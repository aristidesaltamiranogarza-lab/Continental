// c_colonos3d_puertos.js — CO3PU: la tasa de cada puerto como un letrero que flota sobre el barco y siempre se lee (tamaño fijo en pantalla,
// un poco más grande al acercar). 2:1 lleva el ícono del recurso; si tienes un poblado en ese puerto, el borde toma tu color.
// CO3PU.pon(IS,G,me) en cada sync; CO3PU.paso(CA,H,k) en cada cuadro. Esconde las placas pequeñas de CO3K/CO3T.
(function(){
if(typeof THREE==='undefined'||!window.COLD)return;
const D=COLD,RES=['madera','ladrillo','lana','trigo','mineral'],TX={},IMG={},W=256,HH=120,FONT='Nunito,system-ui,sans-serif';
let S=[],key='',IS0=null,E0=0,ED=0;
function img(r){if(IMG[r])return IMG[r];const i=new Image();i.src=`modelos/colonos/iconos/${RES[r]}.webp`;IMG[r]=i;return i}
function rr(g,x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath()}
// letrero: píldora crema con punta hacia el barco
function tex(r,col){const k=r+'|'+(col||'');if(TX[k])return TX[k];const c=document.createElement('canvas');c.width=W;c.height=HH;const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;TX[k]=t;
 const pinta=()=>{const g=c.getContext('2d');g.clearRect(0,0,W,HH);const bw=r<0?170:226,x=(W-bw)/2,bc=col||'#5A3519';
  g.fillStyle='rgba(30,18,10,.28)';rr(g,x+3,9,bw,80,40);g.fill();   // sombra
  g.beginPath();g.moveTo(W/2-15,84);g.lineTo(W/2,108);g.lineTo(W/2+15,84);g.closePath();g.fillStyle=bc;g.fill();
  rr(g,x,4,bw,80,40);g.fillStyle='#FDF6E9';g.fill();g.lineWidth=col?9:6;g.strokeStyle=bc;g.stroke();
  g.fillStyle='#3A2416';g.font=`900 50px ${FONT}`;g.textAlign='center';g.textBaseline='middle';
  if(r<0)g.fillText('3:1',W/2,46);
  else{const i=img(r);if(i.complete&&i.naturalWidth)g.drawImage(i,x+10,10,68,68);else{g.beginPath();g.arc(x+44,44,28,0,7);g.fillStyle='#E7D7BC';g.fill();g.fillStyle='#3A2416'}g.fillText('2:1',x+bw-70,46)}
  t.needsUpdate=true};
 pinta();if(r>=0){const i=img(r);if(!i.complete)i.addEventListener('load',pinta,{once:true})}return t}
function pon(IS,G,me){if(!IS||!G)return;const g=D.geo(G.hx),c=IS.c,pcol=me>=0?D.PCOL[me%D.PCOL.length]:null;
 const mio=G.ports.map(pt=>{const E=g.E[pt.e];return !!(pcol&&E&&E.v.some(v=>G.vo[v]===me))});
 const k=G.ports.map((p,i)=>p.e+':'+p.r+(mio[i]?'*':'')).join(',')+'|'+pcol;
 (IS.tasas||[]).forEach(s=>s.visible=false);
 if(IS0===IS&&k===key)return;if(IS0!==IS)S=[];IS0=IS;key=k;
 S.forEach(s=>s.parent&&s.parent.remove(s));S=[];
 G.ports.forEach((pt,i)=>{const Ed=g.E[pt.e],h=g.H[pt.h];if(!Ed||!h)return;const ux=Ed.x-h.x,uz=Ed.y-h.y,l=Math.hypot(ux,uz)||1;
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:tex(pt.r,mio[i]?pcol:null),transparent:true,depthWrite:false,sizeAttenuation:false}));
  s.center.set(.5,.08);s.renderOrder=6;s.material.opacity=.92;s.position.set(Ed.x-c[0]+ux/l*.56,.42,Ed.y-c[1]+uz/l*.56);s.userData.mio=mio[i];IS.g.add(s);S.push(s)})}
// tamaño en pantalla: ~3% del alto (15–22 px), crece un poco con el zoom
function paso(CA,H,k){if(!S.length||!CA)return;const P=CA.projectionMatrix.elements[5]||3,px=Math.max(15,Math.min(22,H*.03))*(1+.3*Math.max(0,(k||1)-1));
 const now=performance.now(),bk=u=>u<=0?0:u>=1?1:1+2.7*Math.pow(u-1,3)+1.7*Math.pow(u-1,2);
 S.forEach((s,i)=>{const hs=(s.parent&&s.parent.scale.x)||1,e=E0?bk((now-E0-i*ED)/360):1,y=px*(s.userData.mio?1.12:1)*2/(P*H)/hs*Math.max(.001,e);s.visible=e>0;s.scale.set(y*W/HH,y,1)});if(E0&&now>E0+S.length*ED+400)E0=0}
// A5: los letreros brotan uno tras otro desde t0 (ms entre cada uno)
function entra(t0,d){if(matchMedia("(prefers-reduced-motion: reduce)").matches)return;E0=t0;ED=d}
window.CO3PU={pon,paso,entra,get on(){return S.length>0}};
})();
