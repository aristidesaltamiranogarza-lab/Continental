// CO3Z: pasear por la isla de Colonos en miniatura con tu personaje (en cualquier partida 3D; se ofrece en el aviso de pausa).
// Correr: Shift o el joystick estirado (clip Trota). Entrar: botón "Pasear" del aviso "En pausa" o tecla P. Moverse: WASD/flechas o arrastrar en la mitad izquierda; mirar: arrastrar a la derecha o el mouse.
// V o el botón del ojo: primera persona. 1–8 o el botón de bailes: emotes. Salir: Esc o "Salir"; si entraste en pausa, sales solo al reanudarse.
// c_colonos3d.js llama CO3Z.paso(dt,now) después de su cámara mientras CO3Z.on; CO3._ da SC, CA, IS.
(()=>{'use strict';
const ALT=.075,VEL=.16,RC=new THREE.Raycaster(),DN=new THREE.Vector3(0,-1,0),v=(x,y,z)=>new THREE.Vector3(x,y,z);
const BAILES=[['Twerk','Twerk'],['Disco','Capoeira'],['Breakdance','Footwork'],['House','House'],['Hip hop','HipHop'],['Macarena','Macarena'],['Breakdown','Freezes'],['Default','Clasico']];
const I=n=>window.UI&&UI.ico?UI.ico(n):'',EI=n=>window.EICO?EICO.url(n):'';
let S=null;
const tierra=IS=>{const a=[];IS.g.traverse(m=>{if(m.isMesh&&m.material&&/^g5_/.test(m.material.name))a.push(m)});
 if(!a.length)(IS.tierra||[]).forEach(T=>T&&T.g&&T.g.traverse(m=>{if(m.isMesh)a.push(m)}));   // sin Alto: las losetas de CO3K
 return a};
const pausado=()=>typeof V!='undefined'&&V&&!!V.pz;
const puede=()=>!S&&window.CO3&&CO3.usa()&&CO3._&&CO3._.IS&&CO3._.R.domElement.isConnected&&window.AV&&AV.ya();
// altura del suelo en (x,z); null si es agua
function suelo(x,z){RC.set(v(x,3,z),DN);RC.far=6;const h=RC.intersectObjects(S.T,false)[0];return h?h.point.y:null}
function css(){if(document.getElementById('pzzCss'))return;const s=document.createElement('style');s.id='pzzCss';s.textContent=`
.pzz{position:fixed;inset:0;z-index:9000;touch-action:none;opacity:0;transition:opacity .4s}
.pzz>*{position:absolute}.pzz .pzz-sal{top:12px;right:12px}
.pzz .pzz-dr{right:12px;bottom:12px;display:flex;gap:10px;align-items:flex-end}
.pzz .pzz-bl{display:flex;gap:8px;max-width:calc(100vw - 150px);overflow-x:auto;padding:4px;border-radius:18px;background:var(--ui-sheet);border:1px solid var(--ui-line);
 transform-origin:right bottom;transition:transform .28s cubic-bezier(.3,1.4,.5,1),opacity .2s}
.pzz .pzz-bl.cer{transform:scale(.6) translateY(20px);opacity:0;pointer-events:none}
.pzz .pzz-b{position:relative;flex:none;width:52px;height:52px;padding:0;border-radius:14px;border:0;background:color-mix(in srgb,var(--ui-accent) 30%,var(--ui-panel));cursor:pointer}
.pzz .pzz-b img,.pzz .ui-rb img{width:100%;height:100%;border-radius:inherit;opacity:0;transition:opacity .25s;pointer-events:none}
.pzz .pzz-b img.ok,.pzz .ui-rb img.ok{opacity:1}.pzz .pzz-b kbd{position:absolute;right:-3px;bottom:-3px;height:18px;min-width:18px;font-size:10px}
.pzz .pzz-b:active{transform:scale(.92)}
@media (prefers-reduced-motion:reduce){.pzz,.pzz .pzz-bl{transition:none}}`;document.head.appendChild(s)}
function entra(){const X=window.CO3&&CO3._;if(!puede())return;
 const T=tierra(X.IS);if(!T.length)return;S={X,T,yaw:0,pit:.35,ph:0,w:0,k:{},joy:null,mir:null,ocu:[],near:X.CA.near,fov:X.CA.fov,fp:false,pz:pausado(),dc:null,dt:0};
 let p=null;for(let r=.5;r<4&&!p;r+=.25)for(let a=0;a<6.3&&!p;a+=.5){const x=Math.cos(a)*r,z=Math.sin(a)*r,y=suelo(x,z);if(y!=null)p=v(x,y,z)}
 if(!p){S=null;return}
 const g=AV.crearYa(AV.mio());if(!g){S=null;return}const s=ALT/AV.alto;g.scale.setScalar(s);g.position.copy(p);g.traverse(m=>{if(m.isMesh){m.castShadow=true;m.frustumCulled=false}});
 X.SC.add(g);S.g=g;S.s=s;S.pos=p;S.cam=X.CA.position.clone();S.mira=null;   // la cámara vuela desde donde estaba
 S.yaw=Math.atan2(X.CA.position.x-p.x,X.CA.position.z-p.z);   // de espaldas a donde mirabas
 css();if(window.EICO)EICO.prep();
 const cv=X.R.domElement;for(let n=cv;n&&n!==document.body;n=n.parentNode)for(const c of n.parentNode.children)if(c!==n&&c.nodeType===1&&c.tagName!=='SCRIPT'&&c!==S.ui){S.ocu.push([c,c.style.visibility]);c.style.visibility='hidden'}
 const ui=S.ui=document.createElement('div');ui.className='pzz ui';const k=matchMedia('(hover:hover)').matches;
 ui.innerHTML=`<button class="ui-pill pzz-sal">Salir</button><div class="pzz-dr"><div class="pzz-bl ui-desl cer" role="group" aria-label="Bailes">${BAILES.map(([t,cl],i)=>{const u=EI(cl);
  return `<button class="pzz-b" data-i="${i}" aria-label="${t}" title="${t}"><img data-eico="${cl}"${u?` src="${u}" class="ok"`:''} alt="">${k?`<kbd>${i+1}</kbd>`:''}</button>`}).join('')}</div>
  <button class="ui-rb pzz-bt" aria-label="Bailes" aria-expanded="false" title="Bailes"><img data-eico="Twerk"${EI('Twerk')?` src="${EI('Twerk')}" class="ok"`:''} alt=""></button>
  <button class="ui-rb pzz-fp" aria-pressed="false"></button></div>`;
 const q=c=>ui.querySelector(c);ui.querySelectorAll('button').forEach(b=>b.onpointerdown=e=>e.stopPropagation());
 q('.pzz-sal').onclick=sale;q('.pzz-fp').onclick=()=>vista(!S.fp);q('.pzz-bt').onclick=()=>bl();
 ui.querySelectorAll('.pzz-b').forEach(b=>b.onclick=()=>baila(+b.dataset.i));
 document.body.appendChild(ui);requestAnimationFrame(()=>ui.style.opacity=1);vista(false);
 ui.addEventListener('pointerdown',e=>{ui.setPointerCapture(e.pointerId);const o={id:e.pointerId,x:e.clientX,y:e.clientY};if(e.pointerType!=='mouse'&&e.clientX<innerWidth/2)S.joy=o;else S.mir=o;bl(false)});
 ui.addEventListener('pointermove',e=>{const m=S.mir;if(m&&m.id===e.pointerId){S.yaw-=(e.clientX-m.x)*.006;S.pit=Math.max(S.fp?-1.2:-.1,Math.min(1.2,S.pit+(e.clientY-m.y)*.004));m.x=e.clientX;m.y=e.clientY}
  const j=S.joy;if(j&&j.id===e.pointerId){j.dx=e.clientX-j.x;j.dy=e.clientY-j.y}});
 const up=e=>{if(S.joy&&S.joy.id===e.pointerId)S.joy=null;if(S.mir&&S.mir.id===e.pointerId)S.mir=null};ui.addEventListener('pointerup',up);ui.addEventListener('pointercancel',up);
 ui.addEventListener('wheel',e=>{if(!S.fp)S.zm=Math.max(.6,Math.min(3,(S.zm||1)*(e.deltaY>0?1.1:.9)))},{passive:true});
 X.CA.near=.004;X.CA.fov=55;X.CA.updateProjectionMatrix();CO3Z.on=true}
// primera persona: la cámara va en la cabeza y el personaje no se dibuja
function vista(fp){if(!S)return;S.fp=fp;S.pit=fp?.1:.35;S.g.visible=!fp;if(fp)S.dc=null;
 const b=S.ui.querySelector('.pzz-fp'),t=fp?'Volver a tercera persona':'Primera persona',km=matchMedia('(hover:hover)').matches?' (V)':'';
 b.innerHTML=I(fp?'camara':'ojo');b.setAttribute('aria-pressed',fp);b.setAttribute('aria-label',t);b.title=t+km;b.classList.toggle('on',fp)}
function bl(ab){if(!S)return;const e=S.ui.querySelector('.pzz-bl'),b=S.ui.querySelector('.pzz-bt');if(ab==null)ab=e.classList.contains('cer');e.classList.toggle('cer',!ab);b.setAttribute('aria-expanded',ab);b.classList.toggle('on',ab)}
function baila(i){if(!S||!BAILES[i])return;const cl=BAILES[i][1];if(!AV.dur(cl))return;if(S.fp)vista(false);S.dc=cl;S.dt=performance.now();bl(false)}
function sale(){if(!S)return;const X=S.X,ui=S.ui;CO3Z.on=false;AV.emote(S.g,null,0);X.SC.remove(S.g);AV.quita&&AV.quita(S.g);for(const [c,vv] of S.ocu)c.style.visibility=vv;
 ui.style.pointerEvents='none';ui.style.opacity=0;setTimeout(()=>ui.remove(),400);X.CA.near=S.near;X.CA.fov=S.fov;X.CA.updateProjectionMatrix();S=null}
function paso(dt,now){if(!S)return;const X=S.X,k=S.k,t=dt/1000;
 let f=(k.w||k.arrowup?1:0)-(k.s||k.arrowdown?1:0),l=(k.a||k.arrowleft?1:0)-(k.d||k.arrowright?1:0);
 if(S.joy&&S.joy.dx!=null){const d=Math.hypot(S.joy.dx,S.joy.dy);if(d>8){const m=Math.min(1,d/60);f=-S.joy.dy/d*m;l=-S.joy.dx/d*m}S.jr=d>85}   // joystick muy estirado = correr
 const corre=(k.shift||!!(S.joy&&S.jr))&&!S.fp,mg=Math.min(1,Math.hypot(f,l)),run=corre?2.2:1;let mv=0;
 if(mg>.05){const fx=-Math.sin(S.yaw),fz=-Math.cos(S.yaw),dx=(fx*f+fz*l)/Math.hypot(f,l)*mg,dz=(fz*f-fx*l)/Math.hypot(f,l)*mg,st=VEL*run*t*mg,
  nx=S.pos.x+dx/mg*st,nz=S.pos.z+dz/mg*st;let y=suelo(nx,nz);if(y==null&&suelo(nx+dx/mg*.1,nz+dz/mg*.1)!=null)y=S.pos.y;   // canal entre losetas: se cruza
  if(y!=null&&y-S.pos.y<ALT*.35){mv=Math.hypot(nx-S.pos.x,nz-S.pos.z);S.pos.set(nx,S.pos.y+(y-S.pos.y)*Math.min(1,t*14),nz)}   // escalón alto (árbol, roca) = choca
  const ty=Math.atan2(dx,dz);let da=ty-S.g.rotation.y;da=Math.atan2(Math.sin(da),Math.cos(da));S.g.rotation.y+=da*Math.min(1,t*10)}
 else if(S.fp)S.g.rotation.y=S.yaw+Math.PI;
 if(mv>0)S.dc=null;   // caminar corta el baile
 S.w+=((mv>0?1:0)-S.w)*Math.min(1,t*9);S.tr=(S.tr||0)+((corre&&mv>0?1:0)-(S.tr||0))*Math.min(1,t*6);   // trote (Jog_Fwd_Loop del UAL)
 S.ph+=mv*3.1*2.1/ALT/(1+S.tr*.55);   // misma zancada que en la casa; al trotar, zancada más larga
 const D=S.dc?AV.dur(S.dc)*1000:0;if(S.dc&&now-S.dt>D)S.dc=null;
 AV.emote(S.g,S.dc&&performance.now()-S.dt<D-300?S.dc:null);
 S.g.position.copy(S.pos);AV.mueve(S.g,{w:S.w,ph:S.ph,tr:S.tr,t:now});S.g.position.y+=-Math.abs(Math.sin(S.ph))*.1*S.w*S.s;
 let c,m;const fx=-Math.sin(S.yaw),fz=-Math.cos(S.yaw);
 if(S.fp){c=v(S.pos.x+fx*ALT*.12,S.pos.y+ALT*.86,S.pos.z+fz*ALT*.12);const cp=Math.cos(S.pit);m=v(c.x+fx*cp,c.y-Math.sin(S.pit),c.z+fz*cp)}
 else{const D=.32*(S.zm||1),h=S.pos.y+ALT*.8;c=v(S.pos.x+Math.sin(S.yaw)*Math.cos(S.pit)*D,h+Math.sin(S.pit)*D,S.pos.z+Math.cos(S.yaw)*Math.cos(S.pit)*D);m=v(S.pos.x,h,S.pos.z);
  const gy=suelo(c.x,c.z);if(gy!=null&&c.y<gy+.02)c.y=gy+.02}
 const a=Math.min(1,t*(S.fp?18:8));S.cam.lerp(c,a);S.mira=S.mira?S.mira.lerp(m,a):m;X.CA.position.copy(S.cam);X.CA.lookAt(S.mira)}
addEventListener('keydown',e=>{const q=e.key.toLowerCase(),ed=/INPUT|TEXTAREA/.test(document.activeElement&&document.activeElement.tagName);
 if(S){if(ed)return;if(q==='escape')sale();else if(q==='v'&&!e.repeat)vista(!S.fp);else if(/^[1-8]$/.test(q))baila(+q-1);else S.k[q]=true;if(q.startsWith('arrow')||q===' ')e.preventDefault();return}
 if(q==='p'&&!ed)entra()});
addEventListener('keyup',e=>{if(S)S.k[e.key.toLowerCase()]=false});
addEventListener('blur',()=>{if(S)S.k={}});
// botón "Pasear" dentro del aviso de pausa; si entraste en pausa, al reanudarse vuelves a la mesa
setInterval(()=>{if(S){const G=typeof V!='undefined'&&V&&V.G;if((S.pz&&!pausado())||(G&&G.phase=='final')||!S.X.R.domElement.isConnected)sale();return}
 const c=document.querySelector('.pz-av .ui-card');if(!c)return;let b=c.querySelector('.pzz-ir');const ok=puede();
 if(ok&&!b){b=document.createElement('button');b.className='ui-btn sec pzz-ir';b.textContent='Pasear por la isla';b.onclick=entra;c.appendChild(b)}
 if(b)b.style.display=ok?'':'none'},500);
window.CO3Z={on:false,entra,sale,paso,vista,baila,get S(){return S}};
})();
