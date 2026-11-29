// CO3Z: pasear por la isla de Colonos en miniatura con tu personaje (solo localhost; no es parte del juego).
// Entrar: botón "Pasear" o tecla P. Moverse: WASD/flechas o arrastrar en la mitad izquierda; mirar: arrastrar a la derecha o el mouse. Salir: Esc o "Salir".
// c_colonos3d.js llama CO3Z.paso(dt,now) después de su cámara mientras CO3Z.on; CO3._ da SC, CA, IS.
(()=>{'use strict';
if(!/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname))return;
const ALT=.075,VEL=.16,RC=new THREE.Raycaster(),DN=new THREE.Vector3(0,-1,0),v=(x,y,z)=>new THREE.Vector3(x,y,z);
let S=null,btn=null;
const tierra=IS=>{const a=[];IS.g.traverse(m=>{if(m.isMesh&&m.material&&/^g5_/.test(m.material.name))a.push(m)});return a};
// altura del suelo en (x,z); null si es agua
function suelo(x,z){RC.set(v(x,3,z),DN);RC.far=6;const h=RC.intersectObjects(S.T,false)[0];return h?h.point.y:null}
function entra(){const X=window.CO3&&CO3._;if(S||!X||!X.IS||!window.AV||!AV.ya())return;
 const T=tierra(X.IS);if(!T.length)return;S={X,T,yaw:0,pit:.35,ph:0,w:0,k:{},joy:null,mir:null,ocu:[],near:X.CA.near,fov:X.CA.fov};
 let p=null;for(let r=.5;r<4&&!p;r+=.25)for(let a=0;a<6.3&&!p;a+=.5){const x=Math.cos(a)*r,z=Math.sin(a)*r,y=suelo(x,z);if(y!=null)p=v(x,y,z)}
 if(!p){S=null;return}
 const g=AV.crearYa(AV.mio());if(!g){S=null;return}const s=ALT/AV.alto;g.scale.setScalar(s);g.position.copy(p);g.traverse(m=>{if(m.isMesh){m.castShadow=true;m.frustumCulled=false}});
 X.SC.add(g);S.g=g;S.s=s;S.pos=p;S.cam=null;
 const cv=X.R.domElement;for(let n=cv;n&&n!==document.body;n=n.parentNode)for(const c of n.parentNode.children)if(c!==n&&c.nodeType===1&&c.tagName!=='SCRIPT'&&c!==S.ui){S.ocu.push([c,c.style.visibility]);c.style.visibility='hidden'}
 const ui=S.ui=document.createElement('div');ui.style.cssText='position:fixed;inset:0;z-index:9000;touch-action:none;opacity:0;transition:opacity .4s';
 const sal=document.createElement('button');sal.className='ui-pill';sal.textContent='Salir';sal.style.cssText='position:absolute;top:12px;right:12px';sal.onpointerdown=e=>e.stopPropagation();sal.onclick=sale;ui.appendChild(sal);
 document.body.appendChild(ui);requestAnimationFrame(()=>ui.style.opacity=1);
 ui.addEventListener('pointerdown',e=>{ui.setPointerCapture(e.pointerId);const o={id:e.pointerId,x:e.clientX,y:e.clientY};if(e.pointerType!=='mouse'&&e.clientX<innerWidth/2)S.joy=o;else S.mir=o});
 ui.addEventListener('pointermove',e=>{const m=S.mir;if(m&&m.id===e.pointerId){S.yaw-=(e.clientX-m.x)*.006;S.pit=Math.max(-.1,Math.min(1.2,S.pit+(e.clientY-m.y)*.004));m.x=e.clientX;m.y=e.clientY}
  const j=S.joy;if(j&&j.id===e.pointerId){j.dx=e.clientX-j.x;j.dy=e.clientY-j.y}});
 const up=e=>{if(S.joy&&S.joy.id===e.pointerId)S.joy=null;if(S.mir&&S.mir.id===e.pointerId)S.mir=null};ui.addEventListener('pointerup',up);ui.addEventListener('pointercancel',up);
 ui.addEventListener('wheel',e=>{S.zm=Math.max(.6,Math.min(3,(S.zm||1)*(e.deltaY>0?1.1:.9)))},{passive:true});
 X.CA.near=.004;X.CA.fov=55;X.CA.updateProjectionMatrix();CO3Z.on=true;if(btn)btn.style.display='none'}
function sale(){if(!S)return;const X=S.X;CO3Z.on=false;X.SC.remove(S.g);AV.quita&&AV.quita(S.g);for(const [c,vv] of S.ocu)c.style.visibility=vv;S.ui.remove();X.CA.near=S.near;X.CA.fov=S.fov;X.CA.updateProjectionMatrix();S=null;if(btn)btn.style.display=''}
function paso(dt,now){if(!S)return;const X=S.X,k=S.k,t=dt/1000;
 let f=(k.w||k.arrowup?1:0)-(k.s||k.arrowdown?1:0),l=(k.a||k.arrowleft?1:0)-(k.d||k.arrowright?1:0);
 if(S.joy&&S.joy.dx!=null){const d=Math.hypot(S.joy.dx,S.joy.dy);if(d>8){const m=Math.min(1,d/60);f=-S.joy.dy/d*m;l=-S.joy.dx/d*m}}
 const mg=Math.min(1,Math.hypot(f,l)),run=k.shift?1.8:1;let mv=0;
 if(mg>.05){const fx=-Math.sin(S.yaw),fz=-Math.cos(S.yaw),dx=(fx*f+fz*l)/Math.hypot(f,l)*mg,dz=(fz*f-fx*l)/Math.hypot(f,l)*mg,st=VEL*run*t*mg,
  nx=S.pos.x+dx/mg*st,nz=S.pos.z+dz/mg*st;let y=suelo(nx,nz);if(y==null&&suelo(nx+dx/mg*.1,nz+dz/mg*.1)!=null)y=S.pos.y;   // canal entre losetas: se cruza
  if(y!=null&&y-S.pos.y<ALT*.35){mv=Math.hypot(nx-S.pos.x,nz-S.pos.z);S.pos.set(nx,S.pos.y+(y-S.pos.y)*Math.min(1,t*14),nz)}   // escalón alto (árbol, roca) = choca
  const ty=Math.atan2(dx,dz);let da=ty-S.g.rotation.y;da=Math.atan2(Math.sin(da),Math.cos(da));S.g.rotation.y+=da*Math.min(1,t*10)}
 S.w+=((mv>0?1:0)-S.w)*Math.min(1,t*9);S.ph+=mv*3.1*2.1/ALT;   // misma zancada que en la casa
 S.g.position.copy(S.pos);AV.mueve(S.g,{w:S.w,ph:S.ph,t:now});S.g.position.y+=-Math.abs(Math.sin(S.ph))*.1*S.w*S.s;
 const D=.32*(S.zm||1),h=S.pos.y+ALT*.8,c=v(S.pos.x+Math.sin(S.yaw)*Math.cos(S.pit)*D,h+Math.sin(S.pit)*D,S.pos.z+Math.cos(S.yaw)*Math.cos(S.pit)*D),gy=suelo(c.x,c.z);
 if(gy!=null&&c.y<gy+.02)c.y=gy+.02;S.cam=S.cam?S.cam.lerp(c,Math.min(1,t*8)):c;X.CA.position.copy(S.cam);X.CA.lookAt(S.pos.x,h,S.pos.z)}
addEventListener('keydown',e=>{const q=e.key.toLowerCase();if(S){if(q==='escape')sale();else S.k[q]=true;if(q.startsWith('arrow')||q===' ')e.preventDefault();return}
 if(q==='p'&&!/INPUT|TEXTAREA/.test(document.activeElement&&document.activeElement.tagName)&&window.CO3&&CO3.usa()&&CO3._&&CO3._.IS)entra()});
addEventListener('keyup',e=>{if(S)S.k[e.key.toLowerCase()]=false});
addEventListener('blur',()=>{if(S)S.k={}});
// botón de entrada (solo cuando la isla 3D está a la vista)
setInterval(()=>{const ok=!S&&window.CO3&&CO3.usa()&&CO3._&&CO3._.IS&&CO3._.R.domElement.isConnected&&document.querySelector('.co2d');
 if(ok&&!btn){btn=document.createElement('button');btn.className='ui-pill';btn.textContent='Pasear';btn.style.cssText='position:fixed;left:12px;bottom:12px;z-index:60';btn.onclick=entra;document.body.appendChild(btn)}
 if(btn)btn.style.display=ok?'':'none'},1000);
window.CO3Z={on:false,entra,sale,paso,get S(){return S}};
})();
