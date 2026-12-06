// Mérida en Venta: el menú de la sala (MRLOB). Se abre solo al entrar a la sala (SALA, g.abre): ficha de cada quien (o al azar),
// y para el host edición, tablero y reglas. Las básicas a la vista; las demás en «Más reglas». Cada regla con «?» que la explica corto.
// La renta doble con grupo completo siempre va prendida (no sale aquí). c_merida.js lo llama desde lobby().
(()=>{
const css=document.createElement('style');css.textContent=`
.mrl{display:flex;flex-direction:column;gap:14px;color:var(--ui-text);font-family:var(--ui-font)}
.mrl>section,.mrl>details{animation:mrlIn .5s cubic-bezier(.3,1.4,.5,1) both}
.mrl>:nth-child(2){animation-delay:.06s}.mrl>:nth-child(3){animation-delay:.12s}.mrl>:nth-child(4){animation-delay:.18s}.mrl>:nth-child(5){animation-delay:.24s}
.mrl h4{margin:0 0 8px;font-size:13px;font-weight:800;letter-spacing:.04em;text-transform:uppercase;color:var(--ui-sub)}
.mrl .ui-seg{display:flex;flex-wrap:wrap;gap:6px}
.mrl .mrl-s{flex:1 1 0;min-height:44px;min-width:62px;border:1px solid var(--ui-line);background:var(--ui-sheet);color:var(--ui-text);border-radius:14px;padding:6px 10px;font:700 14px var(--ui-font);cursor:pointer;transition:transform .15s}
.mrl .mrl-s small{display:block;font-weight:600;font-size:11px;color:var(--ui-sub)}
.mrl .mrl-s.on{background:var(--ui-accent);border-color:var(--ui-accent);color:var(--ui-on)}.mrl .mrl-s.on small{color:var(--ui-on);opacity:.85}
.mrl .mrl-s:active{transform:scale(.95)}
@media (hover:hover){.mrl .mrl-s:not(.on):hover{transform:translateY(-2px)}}
.mrl-tb{display:flex;align-items:center;gap:12px}.mrl-tb .mmini{margin:0;flex:0 0 auto;width:96px;height:96px;--ms:.64}.mrl-tb .ui-seg{flex:1;flex-direction:column}
.mrl-r{display:flex;align-items:center;gap:8px;min-height:44px;border-bottom:1px solid var(--ui-line)}
.mrl-r:last-of-type{border-bottom:0}
.mrl-n{flex:1;font-weight:700;font-size:15px}
.mrl-q{width:28px;height:28px;flex:0 0 28px;border-radius:50%;border:1px solid var(--ui-line);background:var(--ui-chip);color:var(--ui-icon);font:800 14px var(--ui-font);cursor:pointer;padding:0}
.mrl-q.on{background:var(--ui-icon);color:var(--ui-on)}
.mrl-ex{font-size:13px;line-height:1.35;color:var(--ui-sub);padding:2px 2px 10px;animation:mrlIn .3s ease-out both}
.mrl-ex[hidden]{display:none}
.mrl details>summary{list-style:none;cursor:pointer;display:flex;align-items:center;gap:8px;min-height:44px;font-weight:800;font-size:15px}
.mrl details>summary::-webkit-details-marker{display:none}
.mrl details>summary small{font-weight:700;color:var(--ui-sub)}
.mrl details>summary i{margin-left:auto;transition:transform .25s}.mrl details[open]>summary i{transform:rotate(180deg)}
.mrl-v{display:flex;flex-wrap:wrap;gap:6px}.mrl-v span{background:var(--ui-chip);border-radius:999px;padding:6px 12px;font-weight:700;font-size:13px}
/* aire para el anillo de elegido (5.5px + sube 2px + sombra): que el desplazable nunca lo recorte */
.mrl .sl-fi{display:flex;gap:10px;overflow-x:auto;scrollbar-width:none;padding:10px 10px 16px;margin:-6px -10px -10px;scroll-padding-inline:10px;scroll-snap-type:x proximity}
.mrl .sl-fi::-webkit-scrollbar{display:none}
.mrl .sl-fi .sl-caja{flex:0 0 74px;height:74px;min-height:0;aspect-ratio:auto;scroll-snap-align:start}
.mrl .sl-fi .sl-caja .ic .sl-spr{width:56px;height:56px}
.mrl .sl-fi .sl-caja.azar .ic svg{width:34px;height:34px;color:#fff}
.mrl .sl-fi .sl-caja b{font-size:11px;bottom:4px}
.mrl .sl-fi .sl-caja.on b,.mrl .sl-fi .sl-caja.azar b{opacity:1;transform:none}
@keyframes mrlIn{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){.mrl>section,.mrl>details,.mrl-ex{animation:none}}`;document.head.appendChild(css);
const abiertos=new Set();
const H=(o,D)=>{const free=(D.board.find(s=>s.t=='free')||{}).n||'Vacaciones',ed=o.ed||'merida',RX=D.RX,n=x=>RX.n(x,ed),hn=n(RX.hac);
 return {
  mort:['Hipotecas','Pide al banco la mitad del precio de una propiedad. Mientras esté hipotecada no cobra renta; la recuperas pagando un poco más.'],
  even:['Construcción pareja','Las casas van parejas en el grupo: no pones la segunda en una hasta que todas tengan una.'],
  auc:['Subasta','Si quien cae no la compra, todos pujan por ella.'],
  pot:['Bote de vacaciones',`La mitad de impuestos y multas se junta en el centro; quien cae en ${free} se lo lleva.`],
  jr:['Sin renta en la cárcel','Si el dueño está en la cárcel, no cobra renta.'],
  qa:['Abandono a subasta','Si alguien se va, sus propiedades se subastan en vez de volver al banco.'],
  tri:['Dado Express','Un tercer dado: 1 a 3 suma pasos; la flecha te lleva a la siguiente propiedad sin dueño.'],
  hac:[hn,ed=='clasica'?'Con hoteles en todo el grupo, levanta un Rascacielos encima de un hotel: cuesta dos casas y cobra 1.5 veces la renta del hotel.':'Con hoteles en todo el grupo, convierte un hotel en Hacienda: cuesta dos casas y cobra 1.5 veces la renta del hotel.'],
  via:[ed=='clasica'?'Viajar entre estaciones':'Viajar entre rutas',`Si caes en una ${ed=='clasica'?'estación':'ruta'} tuya, pagas $${RX.VIA} y saltas a otra.`],
  eve:['Eventos','Cada ronda puede pasar algo: renta a la mitad en un grupo, o fiesta en la que su dueño cobra $'+RX.FIE+' a cada quien.'],
  pre:['Préstamo del banco',`Te prestan $${RX.PRE} y pagas $${RX.PREP} al pasar por la Salida. Uno a la vez.`],
  mis:['Misiones secretas',`Cada quien recibe un objetivo que solo ve él; cumplirlo da $${RX.MIS$}.`],
  eq:['Equipos','Con 4 o 6 jugadores: asientos alternos hacen equipo, no se cobran renta y gana el último equipo en pie.']}};
const BAS=['mort','even','auc','pot'],MAS=['jr','qa','tri','hac','via','eve','pre','mis','eq'];
function fila(k,o,T,host){const [nm,ex]=T[k],on=!!o[k],ab=abiertos.has(k);
 return `<div class="mrl-r"><span class="mrl-n">${nm}</span><button class="mrl-q${ab?' on':''}" onclick="MRLOB.q('${k}',this)" aria-label="Qué es ${nm}">?</button>`
  +`<label class="ui-sw"><input type="checkbox"${on?' checked':''}${host?'':' disabled'} onchange="send({t:'opts',o:{${k}:this.checked}})"><i></i></label></div><div class="mrl-ex"${ab?'':' hidden'}>${ex}</div>`}
const seg=(L,host)=>`<div class="ui-seg">${L.map(([on,cl,t,s])=>`<button class="mrl-s${on?' on':''}"${host?` onclick="${cl}"`:' disabled'}>${t}${s?`<small>${s}</small>`:''}</button>`).join('')}</div>`;
// h: {host,o,D,ficha,$m,players}
function html(h){const {host,o,D,$m}=h,T=H(o,D),ed=o.ed||'merida',mapa=o.mapa||'clasico',pre=[];
 pre.push(`<section><h4>Tu ficha</h4>${h.fichas}</section>`);
 if(!host){const act=[...BAS,...MAS].filter(k=>o[k]);
  pre.push(`<section><h4>Partida</h4><div class="mrl-v"><span>${D.ED[ed].n}</span><span>${D.MAPAS[mapa].n} · ${D.MAPAS[mapa].d}</span><span>${$m(o.cash)}</span><span>${o.tl?o.tl+' min':'Sin límite'}</span></div></section>`);
  if(act.length)pre.push(`<section><h4>Reglas</h4>${act.map(k=>fila(k,o,T,0)).join('')}</section>`);
  return `<div class="mrl">${pre.join('')}</div>`}
 pre.push(`<section><h4>Edición</h4>${seg(Object.keys(D.ED).map(x=>[ed==x,`send({t:'opts',o:{ed:'${x}',tema:'${D.ED[x].tema}'}})`,D.ED[x].n,D.ED[x].d]),1)}</section>`);
 pre.push(`<section><h4>Tablero</h4><div class="mrl-tb">${window.MMINI?MMINI.html(D,mapa,o.tema||'merida'):''}${seg(Object.keys(D.MAPAS).map(x=>[mapa==x,`send({t:'opts',o:{mapa:'${x}'}})`,D.MAPAS[x].n,D.MAPAS[x].d]),1)}</div></section>`);
 pre.push(`<section><h4>Reglas</h4>${BAS.map(k=>fila(k,o,T,1)).join('')}`
  +`<h4 style="margin-top:12px">Dinero inicial</h4>${seg([1000,1500,2000,2500].map(v=>[o.cash==v,`send({t:'opts',o:{cash:${v}}})`,$m(v)]),1)}`
  +`<h4 style="margin-top:12px">Duración</h4>${seg([0,30,45,60].map(v=>[(o.tl||0)==v,`send({t:'opts',o:{tl:${v}}})`,v?v+' min':'Sin límite']),1)}<div class="mrl-ex">${o.tl?'Al acabarse el tiempo gana quien tenga más dinero y propiedades.':'Gana el último que no quiebre.'}</div></section>`);
 const na=MAS.filter(k=>o[k]).length;
 pre.push(`<details class="mrl-mas"${na||abiertos.has('_mas')?' open':''} ontoggle="MRLOB.mas(this.open)"><summary>Más reglas <small>${na?na+' prendida'+(na>1?'s':''):''}</small><i>${window.UI?UI.ico('abajo'):''}</i></summary>${MAS.map(k=>fila(k,o,T,1)).join('')}</details>`);
 return `<div class="mrl">${pre.join('')}</div>`}
window.MRLOB={html,q(k,b){const r=b.closest('.mrl-r'),e=r&&r.nextElementSibling;if(!e)return;const on=e.hidden;e.hidden=!on;b.classList.toggle('on',on);if(on)abiertos.add(k);else abiertos.delete(k)},
 mas(on){if(on)abiertos.add('_mas');else abiertos.delete('_mas')}};
})();
