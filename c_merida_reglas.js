// Mérida en Venta: interfaz de las reglas extra (MREG; reglas en g_merida.js, nombres en D.RX de merida_data.js).
// Tercer dado (G.d3: 1-3 o 4 = taxi), viaje entre rutas (G.st=='via'), evento de la ronda (G.ev), misión secreta (G.mi), préstamo (G.pr),
// equipos (G.eq, G.wt) y la hacienda arriba del hotel (G.hd). c_meridaui.js y c_merida_enfoque.js llaman aquí; sin MREG todo sigue como antes.
(()=>{
const D=()=>window.MR&&MR.D,RX=()=>D()&&D().RX,N=(x,G)=>RX().n(x,G&&G.o&&G.o.ed),$m=v=>'$'+(+v).toLocaleString('en-US');
if(window.HZI)Object.assign(HZI.D,{
 rx_taxi:'M4 12h12M12 7l5 5-5 5M20 5v14',
 rx_nube:'M7 15a4 4 0 0 1 .5-8 5 5 0 0 1 9.5 1.5A3.5 3.5 0 0 1 17 15zM8 18l-1 3M12 18l-1 3M16 18l-1 3',
 rx_fiesta:'M4 4l16 3M6 4.4l1.5 5 2-4.5M11 5.3l1.5 5 2-4.4M16 6.2l1.5 5 2-4.3M12 13v8M9 21h6',
 rx_mision:'M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18M12 7.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 1 0 0-9M12 11.5h.01',
 rx_banco:'M3 9l9-5 9 5zM5 9v8M9.5 9v8M14.5 9v8M19 9v8M3 20h18',
 rx_equipo:'M8 8a3 3 0 1 0 0-.01M16 8a3 3 0 1 0 0-.01M2.5 20c.5-4 3-6 5.5-6s5 2 5.5 6M10.5 20c.5-4 3-6 5.5-6s5 2 5.5 6'});
const ic=n=>window.MIC?MIC.h(n):'';
// estilos chicos sobre los tokens de ui.css; los chips entran con el mismo resorte que el resto de la mesa
const css=document.createElement('style');css.textContent=`
.mr-rx{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
.mr-rx .mu-chip{display:inline-flex;align-items:center;gap:5px;animation:mrIn .42s cubic-bezier(.2,1.4,.4,1) both}
.mr-rx .mu-chip svg{width:16px;height:16px}
.mr-rx .mr-bt{cursor:pointer;font:inherit;color:inherit;font-weight:700}
.mr-rx .mr-ev{border-left:4px solid var(--c,#999)}
.mr-rx .mr-ok{opacity:.65;text-decoration:line-through}
.mu-die.mr-d3 rect{fill:#d7261e;stroke:#7d1410}.mu-die.mr-d3 circle,.mu-die.mr-d3 circle.r{fill:#fff}.mu-die.mr-tx{color:#fff}.mu-die.mr-d3{animation:mrIn .5s cubic-bezier(.2,1.4,.4,1) both}
.mu-die.mr-tx path{fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}
.mr-via{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:6px;margin-top:8px}
.mr-via .mu-b{border-left:4px solid var(--c,transparent)}
@keyframes mrIn{from{opacity:0;transform:translateY(6px) scale(.85)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){.mr-rx .mu-chip,.mu-die.mr-d3{animation:none}}`;document.head.appendChild(css);
// renta mostrada: hacienda al doble, temporada a la mitad (mismo redondeo que el servidor)
function r(G,i,v){const s=D().board[i];if(!s||s.t!='p')return v;if(G.hd&&G.hd[i]&&G.hs[i]==5)v*=2;if(G.ev&&G.ev.t=='nor'&&G.ev.g===s.g)v=Math.round(v/20)*10;return v}
// tercer dado junto a los otros dos
function d3(G,die){if(!G||!G.d3)return '';if(G.d3<4)return die(G.d3).replace('class="mu-die"','class="mu-die mr-d3"');
 return `<svg class="mu-die mr-d3 mr-tx" viewBox="0 0 24 24" aria-label="${N(RX().tri,G)}"><rect x="1.2" y="1.2" width="21.6" height="21.6" rx="5"/><path d="M6 12h9M12 8l4 4-4 4M18 7v10"/></svg>`}
// viajar: elige otra ruta (pagas RX.VIA) o te quedas
function via(G,m,H){const B=D().board,L=B.map((_,i)=>i).filter(i=>B[i].t=='r'&&i!==G.pos[m]),c=RX().VIA,ok=G.cash[m]>=c;
 return `<div class="mu-row"><span class="mu-big">${ic('bus')}</span><div class="mu-f1"><b class="mu-h">¿Viajar a otra ${G.o.ed==='clasica'?'estación':'ruta'}?</b><div class="mu-s">Cuesta ${$m(c)}</div></div>${H.dice()}</div>
  <div class="mr-via">${L.map(i=>{const o=G.own[i];return `<button class="mu-b" style="--c:${o>=0&&H.pc?H.pc(o):'transparent'}" onclick="MRU.a('via',${i})"${ok?'':' disabled'}>${H.esc(B[i].n)}<small>${o<0?'sin dueño':o===m?'tuya':H.nm(o)}</small></button>`}).join('')}</div>
  <div class="mu-acts"><button class="mu-b big2" onclick="MRU.a('novia')">Quedarme</button></div>`}
// chips bajo el panel del turno: evento, misión, préstamo y equipo (solo lo que aplica)
function extra(G,m,H,mio){if(!G||!G.o||G.phase!='play')return '';const X=RX(),B=D().board,o=[];
 if(G.ev){const g=G.ev.g,c=D().gcol[g]||'#999',nm=N(X.ev[G.ev.t],G);o.push(`<span class="mu-chip mr-ev" style="--c:${c}" title="${G.ev.t=='nor'?'Renta a la mitad en este grupo':'El dueño de este grupo cobró a todos'}">${ic(G.ev.t=='nor'?'rx_nube':'rx_fiesta')}${nm}${G.ev.t=='nor'?' · renta ½':''}</span>`)}
 if(m>=0&&!G.bk[m]){
  const mi=G.mi&&G.mi[m];if(mi&&mi.i>=0){const t=N(X.mis[mi.i].t,G);o.push(`<span class="mu-chip${mi.ok?' mr-ok':''}" title="Misión secreta: +${$m(X.MIS$)}">${ic('rx_mision')}${t}</span>`)}
  if(G.o.pre&&G.pr){if(G.pr[m])o.push(`<span class="mu-chip" title="Se paga solo al pasar por la Salida">${ic('rx_banco')}Debes ${$m(G.pr[m])}</span>`);
   else if(mio&&!G.auc)o.push(`<button class="mu-chip mr-bt" onclick="MRU.a('loan')">${ic('rx_banco')}Préstamo ${$m(X.PRE)}</button>`)}
  if(G.eq){const c=G.players.map((_,k)=>k).filter(k=>k!==m&&k%2===m%2&&!G.bk[k]);if(c.length)o.push(`<span class="mu-chip" title="Tu equipo: no se cobran renta">${ic('rx_equipo')}${c.map(H.nm).join(' y ')}</span>`)}}
 return o.length?`<div class="mr-rx">${o.join('')}</div>`:''}
// resultado con equipos
function fin(G,nm){if(G.wt==null)return null;const L=G.players.map((_,k)=>k).filter(k=>k%2===G.wt);return 'Gana el equipo de '+L.map(nm).join(' y ')}
// hacienda: ¿se puede subir esta colonia un nivel más arriba del hotel?
function hac(G,i,m){const s=D().board[i];if(!G.o.hac||s.t!='p'||G.hs[i]!=5||(G.hd&&G.hd[i]))return false;const g=D().GR[s.g];
 if(!g.every(j=>G.own[j]===m&&!G.mg[j]&&G.hs[j]==5))return false;return G.cash[m]>=2*D().hc[s.g]}
window.MREG={r,d3,via,extra,fin,hac,hn:G=>N(RX().hac,G)};
})();
