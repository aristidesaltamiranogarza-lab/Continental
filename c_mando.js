// MANDO: control de Xbox (o cualquier mando estándar) con la Gamepad API.
// En Edge de Xbox el mando es un puntero de ratón; gamepadInputEmulation='gamepad' lo apaga y lo leemos aquí.
// Menús: cruceta (o stick izq. fuera de la casa) mueve un aro de foco entre los botones visibles; A pulsa, B = Escape.
// Casa: stick izq. camina (escribe en JOY, como el joystick del celular), stick der. gira/inclina, LT/RT zoom,
// LB/RB bajar/subir de piso, A salta si no hay foco, Y gestos, Menú chat, R3 recentrar, Vista = primera persona.
(function(){
if('gamepadInputEmulation' in navigator)try{navigator.gamepadInputEmulation='gamepad'}catch(e){}
const M={on:false,foco:null},PISOS=[['cm1','c0','c1','c2'],['sot','pb','alta','ter']],DZ=.2,SEL='button,a[href],input,select,textarea,[onclick],[role=button],[tabindex]:not([tabindex="-1"])';
window.MANDO=M;
const st=document.createElement('style');
st.textContent='.mando-foco{outline:3px solid var(--ui-accent,#e0a040)!important;outline-offset:3px;border-radius:var(--ui-r,10px);transition:outline-offset .15s ease}';
document.head.appendChild(st);
const casa=()=>!!(window.CASA3D&&CASA3D.on&&CASA3D.on()&&document.documentElement.classList.contains('h3on'));
const tecla=k=>(document.activeElement&&document.activeElement!==document.body?document.activeElement:document.body).dispatchEvent(new KeyboardEvent('keydown',{key:k,bubbles:true,cancelable:true}));
function visible(el){const r=el.getBoundingClientRect();if(r.width<4||r.height<4||r.bottom<0||r.right<0||r.top>innerHeight||r.left>innerWidth)return null;
 if(el.disabled)return null;const cx=r.left+r.width/2,cy=r.top+r.height/2,h=document.elementFromPoint(Math.min(innerWidth-1,Math.max(0,cx)),Math.min(innerHeight-1,Math.max(0,cy)));
 if(!h||!(h===el||el.contains(h)||h.contains(el)))return null;return{el,x:cx,y:cy}}
function lista(){const v=[];document.querySelectorAll(SEL).forEach(el=>{const p=visible(el);if(p&&!v.some(o=>o.el.contains(el)&&o.el!==el))v.push(p)});return v}
function pon(el){if(M.foco)M.foco.classList.remove('mando-foco');M.foco=el;if(el){el.classList.add('mando-foco');if(el.scrollIntoView)el.scrollIntoView({block:'nearest',inline:'nearest',behavior:'smooth'})}}
function mover(dx,dy){const v=lista();if(!v.length)return pon(null);const cur=M.foco&&v.find(o=>o.el===M.foco);
 if(!cur){let b=v[0],bd=1e9;v.forEach(o=>{const d=Math.hypot(o.x-innerWidth/2,o.y-innerHeight/2);if(d<bd){bd=d;b=o}});return pon(b.el)}
 let b=null,bs=1e9;v.forEach(o=>{if(o===cur)return;const ox=o.x-cur.x,oy=o.y-cur.y,ad=ox*dx+oy*dy;if(ad<=4)return;const pr=Math.abs(ox*dy-oy*dx),s=ad+pr*2.5;if(s<bs){bs=s;b=o}});
 if(b)pon(b.el)}
function pulsar(){const el=M.foco;if(!el||!el.isConnected||!visible(el)){pon(null);return false}
 if(/INPUT|TEXTAREA|SELECT/.test(el.tagName))el.focus();else el.click();return true}
addEventListener('pointerdown',()=>pon(null),true);
// botones: estado anterior y repetición de la cruceta
const prev=[],rep={};let acR=0,acT=0,acZ=0,joyMio=false,ult=0;
function flanco(b,i){const p=!!(b[i]&&b[i].pressed),a=prev[i];prev[i]=p;return p&&!a}
function repite(id,on,now,fn){const r=rep[id];if(!on){delete rep[id];return}if(!r){rep[id]={t:now+380};fn();return}if(now>=r.t){r.t=now+120;fn()}}
function piso(d){if(!window.CASA3D||!CASA3D.goFloor)return;const L=PISOS.find(l=>l.includes(CASA3D.piso()));if(!L)return;for(let i=L.indexOf(CASA3D.piso())+d;i>=0&&i<L.length;i+=d)if(CASA3D.can(L[i])){CASA3D.goFloor(L[i]);return}}
let vivo=false;function cuadro(now){const gp=[...(navigator.getGamepads?navigator.getGamepads():[])].find(g=>g&&g.connected);
 if(!gp){if(joyMio&&window.JOY){JOY.on=false;JOY.x=JOY.y=0;joyMio=false}M.on=false;vivo=false;pon(null);return}requestAnimationFrame(cuadro);
 M.on=true;const dt=Math.min(.05,(now-(ult||now))/1000);ult=now;const b=gp.buttons,ax=gp.axes,dz=v=>Math.abs(v)<DZ?0:(v-Math.sign(v)*DZ)/(1-DZ);
 const lx=dz(ax[0]||0),ly=dz(ax[1]||0),rx=dz(ax[2]||0),ry=dz(ax[3]||0),enCasa=casa();
 // cruceta (y stick izq. fuera de la casa) = foco
 const sx=enCasa?0:lx,sy=enCasa?0:ly,pr=i=>!!(b[i]&&b[i].pressed);
 repite('u',pr(12)||sy<-.6,now,()=>mover(0,-1));repite('d',pr(13)||sy>.6,now,()=>mover(0,1));
 repite('l',pr(14)||sx<-.6,now,()=>mover(-1,0));repite('r',pr(15)||sx>.6,now,()=>mover(1,0));
 if(flanco(b,0)&&!pulsar()&&enCasa&&window.JOY&&JOY.saltar)JOY.saltar();
 if(flanco(b,1)){pon(null);tecla('Escape')}
 if(flanco(b,3))tecla('g');if(flanco(b,9))tecla('Enter');if(flanco(b,8))tecla('v');if(flanco(b,11))tecla('Home');
 const lb=flanco(b,4),rb=flanco(b,5);
 if(!enCasa){if(joyMio&&window.JOY){JOY.on=false;JOY.x=JOY.y=0;joyMio=false}return}
 if(lb)piso(-1);if(rb)piso(1);
 // caminar: solo si el joystick táctil no está en uso
 if(window.JOY&&(joyMio||!JOY.on)){const m=Math.hypot(lx,ly);if(m>0){JOY.x=lx/Math.max(1,m);JOY.y=ly/Math.max(1,m);JOY.on=true;joyMio=true}else if(joyMio){JOY.on=false;JOY.x=JOY.y=0;joyMio=false}}
 // cámara: pasos de camBtn según cuánto se inclina el stick (giro .2 rad, inclinación .09)
 const cb=CASA3D.camBtn;if(!cb)return;
 acR+=rx*dt*2.6;while(acR>=.2){cb('rr');acR-=.2}while(acR<=-.2){cb('rl');acR+=.2}if(!rx)acR=0;
 acT+=-ry*dt*1.1;while(acT>=.09){cb('tu');acT-=.09}while(acT<=-.09){cb('td');acT+=.09}if(!ry)acT=0;
 const lt=b[6]?b[6].value:0,rt=b[7]?b[7].value:0;acZ+=(rt-lt)*dt*1.6;while(acZ>=.18){cb('zi');acZ-=.18}while(acZ<=-.18){cb('zo');acZ+=.18}if(Math.abs(rt-lt)<.05)acZ=0}
const arranca=()=>{if(!vivo){vivo=true;ult=0;requestAnimationFrame(cuadro)}};addEventListener('gamepadconnected',arranca);arranca();
})();
