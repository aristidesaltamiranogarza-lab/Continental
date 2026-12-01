// PAUSA: el anfitrión pausa la partida y decide si un bot juega por quien no está (server.js: t 'pausa' y 'ausbot'; V.pz, V.sb).
// PAUSA.menu(): sección Partida del menú (la pone AJ.bloque). Aviso "En pausa" al centro para todos, con Seguir para el host.
(function(){
const vale=()=>typeof V!='undefined'&&V&&V.G&&V.G.phase!='final'&&!V.watch;
async function manda(m){if(typeof send!='function')return;await send(m);if(typeof render=='function')render();ver()}
function menu(){if(!vale()||!V.host)return '';const sb=!V.sb,I=n=>window.UI?UI.ico(n):'';
 return `<span class="ui-lbl">Anfitrión</span><button class="ui-btn sec full" onclick="PAUSA.pausa(${V.pz?0:1})">${I(V.pz?'jugar':'pausa')}${V.pz?'Seguir jugando':'Pausar partida'}</button>`
  +`<div class="aj-bot"><span>Bot si alguien no está</span><div class="ui-seg" role="group"><button type="button" class="${sb?'on':''}" aria-pressed="${sb}" onclick="PAUSA.bots(1)">Sí</button><button type="button" class="${sb?'':'on'}" aria-pressed="${!sb}" onclick="PAUSA.bots(0)">No</button></div></div>`}
// aviso: nodo propio fuera de render() para que no se reinicie la animación
let el=null,on=false;
function css(){if(document.getElementById('pzCss'))return;const s=document.createElement('style');s.id='pzCss';s.textContent=`
.pz-av{position:fixed;inset:0;z-index:60;display:grid;place-items:center;pointer-events:none}
.pz-av .ui-card{pointer-events:auto;background:var(--ui-sheet);color:var(--ui-text);border:1px solid var(--ui-line);border-radius:var(--ui-r);box-shadow:var(--ui-shadow);padding:18px 22px;display:grid;gap:10px;justify-items:center;min-width:220px;font-family:var(--ui-font);animation:pzIn .45s cubic-bezier(.3,1.4,.5,1) both}
.pz-av b{font-size:20px;font-weight:800}.pz-av .ui-sub{color:var(--ui-sub);font-size:14px}
.pz-av .pz-ic{display:flex;gap:7px}.pz-av .pz-ic i{width:9px;height:30px;border-radius:5px;background:var(--ui-accent);animation:pzLat 1.8s ease-in-out infinite}.pz-av .pz-ic i+i{animation-delay:.15s}
.pz-av.sale .ui-card{animation:pzOut .22s ease-in both}
@keyframes pzIn{from{opacity:0;transform:translateY(24px) scale(.85)}}@keyframes pzOut{to{opacity:0;transform:translateY(-18px) scale(.9)}}
@keyframes pzLat{50%{transform:scaleY(.8);opacity:.75}}
@media (prefers-reduced-motion:reduce){.pz-av .ui-card,.pz-av .pz-ic i{animation:none}}`;document.head.appendChild(s)}
function ver(){const q=vale()&&!!V.pz;if(q===on){if(q&&el)el.querySelector('.pz-bt').style.display=V.host?'':'none';return}on=q;
 if(q){css();if(el)el.remove();el=document.createElement('div');el.className='pz-av ui';
  el.innerHTML=`<div class="ui-card" role="status"><div class="pz-ic"><i></i><i></i></div><b>En pausa</b><span class="ui-sub">El anfitrión pausó la partida</span><button class="ui-btn pz-bt" onclick="PAUSA.pausa(false)">Seguir jugando</button></div>`;
  document.body.appendChild(el);el.querySelector('.pz-bt').style.display=V.host?'':'none'}
 else if(el){const e=el;el=null;e.classList.add('sale');setTimeout(()=>e.remove(),230)}}
setInterval(ver,400);
window.PAUSA={menu,ver,pausa:on=>manda({t:'pausa',on:on?1:0}),bots:on=>manda({t:'ausbot',on:on?1:0})};
})();
