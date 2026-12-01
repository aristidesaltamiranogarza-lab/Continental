// c_casa_chat.js — CCHAT: el chat de la casa como en los juegos en línea. Ventana arriba a la izquierda, bajo la pastilla del piso:
// cada mensaje aparece solo y se desvanece a los 12 s (se ven 4 a la vez). Al tocarlo, con Enter o con el botón del chat se abre con
// la caja para escribir ARRIBA (el teclado del celular tapa la parte de abajo) y lo más nuevo justo debajo de ella; al enviar se cierra.
// Va en <body> encima de los letreros de las mesas y se oculta junto con #h3lay (c_casa3d.js lo apaga fuera de la casa). CHUD.msg le pasa cada mensaje. Estilos: ui_casa.css (.cc).
(function(){
const VIDA=12000,MAX=60,$=id=>document.getElementById(id),I=n=>window.UI?UI.ico(n):'';
const COL=['#B5482A','#2F6FB0','#2E7D4F','#8E4FB0','#9A6A1E','#22807F','#B03A6A'],col=s=>{let h=0;for(const ch of String(s||''))h=(h*31+ch.codePointAt(0))|0;return COL[Math.abs(h)%COL.length]};   // mismos colores que CHUD
const es=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let W=null,ab=false,t0=null,nu=0,canal='casa';const hist=[];
const sala=()=>/sala[23]d|ccmesa/.test(document.documentElement.className);   // sala de espera (c_sala.js): mismos mensajes que el chat de game.js
function mk(){if(W&&W.isConnected)return W;let lay=$('h3lay');
 W=document.createElement('div');W.id='ccWin';W.className='ui cc';
 W.innerHTML=`<div class="cc-say"><input class="ui-in" maxlength="80" placeholder="Di algo…" aria-label="Mensaje" enterkeyhint="send" autocomplete="off" spellcheck="false"><button class="ui-rb on" aria-label="Enviar">${I('enviar')}</button></div><div class="cc-list ui-desl" role="log" aria-live="polite" aria-label="Chat de la casa"></div>`;
 document.body.appendChild(W);const ve=()=>{W.hidden=!(sala()||(lay=lay||$('h3lay'))&&lay.style.display!=='none');if(W.hidden)cerrar()};ve();const mo=new MutationObserver(ve);mo.observe(document.documentElement,{attributes:true,attributeFilter:['class']});if(lay)mo.observe(lay,{attributes:true,attributeFilter:['style']});
 const inp=W.querySelector('input');
 inp.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter'){e.preventDefault();send()}else if(e.key==='Escape'){e.preventDefault();cerrar()}});
 W.querySelector('.cc-say button').onclick=send;
 W.querySelector('.cc-list').addEventListener('click',()=>{if(!ab)abrir()});
 hist.forEach(pon);
 return W}
function pon(m){const w=mk();if(!w)return;const l=w.querySelector('.cc-list'),d=document.createElement('div');
 d.className='cc-m'+(m.me?' me':'');d.style.setProperty('--c',m.c||'var(--ui-icon)');d.innerHTML=`<b>${es(m.n)}</b> ${es(m.t)}`;
 l.prepend(d);while(l.children.length>MAX)l.lastChild.remove();
 const r=VIDA-(Date.now()-m.ts);if(r<=0)d.classList.add('vj');else setTimeout(()=>{d.classList.add('vj');viva()},r);
 viva();l.scrollTop=0}
const viva=()=>{if(W)W.classList.toggle('vivo',!!W.querySelector('.cc-m:not(.vj)'))};
function add(n,t,me,c,o){o=o||{};const ch=o.canal||'casa';if(ch!==canal){canal=ch;hist.length=0;if(W)W.querySelector('.cc-list').innerHTML=''}   // otra sala o vuelta a la casa: lista nueva
 const m={n,t,me:!!me,c:c||col(n),ts:o.viejo?0:Date.now()},ya=W&&W.isConnected;hist.push(m);if(hist.length>MAX)hist.shift();if(ya)pon(m);else mk();   // al montarse ya pone todo hist
if(me||o.viejo)return;if(typeof sfx=='function')sfx('msg');
 if(document.hidden){if(t0==null)t0=document.title;document.title='('+(++nu)+') '+t0}}   // en otra pestaña: "(2) …" en el título
function abrir(){const w=mk();if(!w||w.hidden)return;if(document.pointerLockElement)document.exitPointerLock();
 ab=true;w.classList.add('ab');w.querySelector('.cc-list').scrollTop=0;const i=w.querySelector('input');try{i.focus({preventScroll:true})}catch(e){i.focus()}
 if(window.CHUD&&CHUD.leido)CHUD.leido();if(sala()&&typeof chatUp=='function')chatUp()}
function cerrar(){if(!W||!ab)return;ab=false;W.classList.remove('ab');const i=W.querySelector('input');if(document.activeElement===i)i.blur();viva()}
function send(){const i=W&&W.querySelector('input'),t=i&&i.value.trim().slice(0,80);if(t){i.value='';if(sala()){const ci=$('ci');if(ci&&typeof chatSend=='function'){ci.value=t;chatSend()}}else if(typeof casaSay=='function')casaSay(t)}cerrar()}
document.addEventListener('pointerdown',e=>{if(!ab||!W)return;const t=e.target;if(W.contains(t)||(t.closest&&t.closest('#uiChatB')))return;cerrar()},true);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&t0!=null){document.title=t0;t0=null;nu=0}});
window.CCHAT={add,abrir,cerrar,ab:()=>ab,tog:()=>ab?cerrar():abrir()};
})();
