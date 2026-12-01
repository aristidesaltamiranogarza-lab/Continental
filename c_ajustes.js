// AJ: ajustes comunes de todos los menús de juego (mismo orden en GHUD, M2D, Mérida y la casa).
// Orden: Partida (solo host: PAUSA) · filas del juego · Tema (Automático/Día/Noche, como la casa) · Sonido (música y efectos por separado).
// Efectos: todo AudioContext manda a una ganancia propia (destination); la música sale directo por AJ.real(ctx) (music.js).
(function(){
let sv=1;try{const x=localStorage.getItem('cont_sfxv');if(x!=null)sv=Math.max(0,Math.min(1,+x||0))}catch(e){}
const G=[],N=window.AudioContext||window.webkitAudioContext;
if(N){const W=class extends N{get destination(){let g=this.__sg;if(!g){g=this.__sg=this.createGain();g.gain.value=sv*sv;g.connect(super.destination);G.push(g)}return g}get salida(){return super.destination}};
 if(window.AudioContext)window.AudioContext=W;if(window.webkitAudioContext)window.webkitAudioContext=W}
const real=c=>c.salida||c.destination;
const sync=()=>{try{mute=sv<=0}catch(e){}};   // mute: el de game.js (sfx() lo revisa primero)
function sfxVol(v){v=Math.max(0,Math.min(1,+v||0));if(v>0)su=v;sv=v;try{localStorage.setItem('cont_sfxv',v)}catch(e){}sync();
 G.forEach(g=>{try{g.gain.setTargetAtTime(v*v,g.context.currentTime,.03)}catch(e){}});
 const p=Math.round(v*100);document.querySelectorAll('.ui-vol.sfx').forEach(e=>{e.classList.toggle('off',!p);e.style.setProperty('--v',p+'%');const i=e.querySelector('input'),b=e.querySelector('b');if(i&&document.activeElement!==i)i.value=p;if(b)b.textContent=p})}
let su=sv||1;
const ico=n=>window.UI?UI.ico(n):'';
function sfxSlider(){const p=Math.round(sv*100);return `<div class="ui-vol sfx${p?'':' off'}" style="--v:${p}%"><button class="ui-rb" onclick="AJ.sfxMute()" aria-label="Quitar o poner los efectos">${ico('sonido')}</button><input type="range" min="0" max="100" step="1" value="${p}" aria-label="Volumen de los efectos" oninput="AJ.sfxVol(this.value/100)" onchange="AJ.oye()"><b aria-hidden="true">${p}</b></div>`}
function oye(){if(typeof sfx=='function')sfx('tick')}
function tema(k){UI.setTema(k);if(typeof render=='function')render()}
const TEMAS=[['auto','Automático'],['dia','Día'],['noche','Noche']];
function temaSeg(){const t=UI.tema();return `<div class="ui-seg full" role="group">${TEMAS.map(([v,n])=>`<button type="button" class="${v===t?'on':''}" aria-pressed="${v===t}" onclick="AJ.tema('${v}')">${n}</button>`).join('')}</div>`}
function sonido(){css();const m=window.musSlider?`<div class="aj-vol"><span>Música</span>${musSlider()}</div>`:'';return `${m}<div class="aj-vol"><span>Efectos</span>${sfxSlider()}</div>`}
function css(){if(document.getElementById('ajCss'))return;const s=document.createElement('style');s.id='ajCss';s.textContent=`
.aj{display:grid;gap:4px}.aj>.ui-lbl{margin:12px 0 4px}.aj>.ui-lbl:first-child{margin-top:0}
.aj-vol{display:grid;grid-template-columns:72px 1fr;align-items:center;gap:6px}.aj-vol>span{font-weight:700;color:var(--ui-text)}.aj-vol .ui-vol{min-height:44px}
.aj-rows .ui-row:last-child{border-bottom:0}
.aj-bot{display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:48px}.aj-bot>span{font-weight:700}.aj-bot .ui-seg button{min-width:52px}`;document.head.appendChild(s)}
// bloque completo: filas = HTML de las filas propias del juego (vista, ayudas…)
function bloque(filas){const p=window.PAUSA?PAUSA.menu():'';
 return `<div class="aj">${p}${filas?`<span class="ui-lbl">Juego</span><div class="aj-rows">${filas}</div>`:''}<span class="ui-lbl">Tema</span>${temaSeg()}<span class="ui-lbl">Sonido</span>${sonido()}</div>`}
addEventListener('DOMContentLoaded',sync);
window.AJ={bloque,sonido,sfxSlider,temaSeg,tema,real,oye,sfxVol,sfxMute:()=>{sfxVol(sv>0?0:su);oye()},sv:()=>sv,TEMAS};
})();
