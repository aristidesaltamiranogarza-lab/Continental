// Mérida en Venta: resumen al terminar la partida (MFIN). Pantalla propia sobre el tablero que se abre sola al acabar:
// ganador, gráfica de fortuna por ronda (G.sx.h), datos de la partida, tabla de jugadores y tarjetas (renta, cárcel, casilla).
// La tarjeta de acciones solo deja "Ver resumen". Números en G.sx (g_merida.js); partidas viejas sin ellos muestran lo que haya.
(function(){
const RM=()=>{try{return matchMedia('(prefers-reduced-motion: reduce)').matches}catch(_){return false}};
const ease=p=>1-Math.pow(1-p,3),fmt=v=>'$'+Math.round(v).toLocaleString('es-MX');
let el=null,visto='',HH=null,GG=null,vig=0;
function top(a,G){let k=-1,v=0;(a||[]).forEach((x,j)=>{if(x>v&&G.players[j]){v=x;k=j}});return k<0?null:[k,v]}
function valor(G,k,H){let v=G.cash[k]||0;(G.own||[]).forEach((o,i)=>{if(o!==k)return;const s=H.B[i];v+=G.mg&&G.mg[i]?s.p/2:s.p;if(G.hs&&G.hs[i]&&s.t=='p')v+=(G.hs[i]+(G.hd&&G.hd[i]?2:0))*H.D.hc[s.g]});return v}
const pc=k=>window.MR&&MR.pc?MR.pc(k):'#888',ic=n=>window.MIC?MIC.h(n):'';
function dura(X){if(!X.t0)return '';const m=Math.max(1,Math.round(((X.t1||Date.now())-X.t0)/60000));return m<60?m+' min':Math.floor(m/60)+' h '+(m%60?m%60+' min':'')}
const suma=a=>(a||[]).reduce((s,x)=>s+(x||0),0);
function orden(G,H){const bk=k=>G.bk&&G.bk[k],vs=G.players.map((_,k)=>G.vf?G.vf[k]:bk(k)?0:valor(G,k,H)),X=G.sx||{},br=X.bkr||[];
 const ks=G.players.map((_,k)=>k).sort((a,b)=>(b===G.win)-(a===G.win)||(!!bk(a)-!!bk(b))||vs[b]-vs[a]||(br[b]||0)-(br[a]||0));return {ks,vs,bk}}
// ---- tabla: lugar, ficha, nombre, colonias y casas, fortuna o la ronda en que quebró ----
function tabla(G,H){const {ks,vs,bk}=orden(G,H),br=(G.sx&&G.sx.bkr)||[];
 return `<div class="mfo-t">${ks.map((k,j)=>{let c=0,h=0;(G.own||[]).forEach((o,i)=>{if(o===k){c++;h+=(G.hs[i]||0)}});
  return `<div class="mfo-tr${k===G.win?' w':''}${bk(k)?' bk':''}" style="--i:${j}"><em>${j+1}</em>${H.tok(k,'xs')}<span>${H.nm(k)}</span>
   <small>${bk(k)?(br[k]?'ronda '+br[k]:''):c+(c==1?' colonia':' colonias')+(h?' · '+h+(h==1?' casa':' casas'):'')}</small>
   <b${bk(k)?'':` data-cnt="${vs[k]}" data-d="${700+j*120}"`}>${bk(k)?'quebró':fmt(vs[k])}</b></div>`}).join('')}</div>`}
// ---- tarjetas de récords ----
function tarjetas(G,H){const X=G.sx;if(!X)return '';const R=[];
 const best=o=>{let bi=-1,bv=0;Object.keys(o||{}).forEach(i=>{if(o[i]>bv){bv=o[i];bi=+i}});return [bi,bv]};
 const cas=(i,txt)=>{const s=H.B[i],a=window.MIC&&MIC.art?MIC.art(s):'',c=s.t=='p'?H.D.gcol[s.g]:'#9aa59f';
  return a?`<img class="mfo-ci" src="${a}" alt="">${s.n}`:`<i class="mfo-cc" style="background:${c}"></i>${s.n}`};
 let [bi,bv]=best(X.ern);if(bi>=0)R.push(['billete','Mejor compra',cas(bi),'cobró '+H.$m(bv)]);
 const rr=top(X.rr,G);if(rr)R.push(['trofeo','Cobró más renta',H.tok(rr[0],'xs')+H.nm(rr[0]),H.$m(rr[1])]);
 const rp=top(X.rp,G);if(rp)R.push(['recibo','Pagó más renta',H.tok(rp[0],'xs')+H.nm(rp[0]),H.$m(rp[1])]);
 const jl=top(X.jl,G);if(jl)R.push(['carcel','Más veces en la cárcel',H.tok(jl[0],'xs')+H.nm(jl[0]),jl[1]+(jl[1]>1?' veces':' vez')]);
 [bi,bv]=best(X.vis);if(bi>=0)R.push(['mapa','Casilla más visitada',cas(bi),bv+' visitas']);
 const db=top(X.db,G);if(db)R.push(['dado','Más dobles',H.tok(db[0],'xs')+H.nm(db[0]),db[1]+(db[1]>1?' dobles':' doble')]);
 return `<div class="mfo-g">${R.map((r,j)=>`<div class="mfo-r" style="--i:${j}"><i class="mfo-ri">${ic(r[0])}</i><div><small>${r[1]}</small><b>${r[2]}</b><span>${r[3]}</span></div></div>`).join('')}</div>`}
// ---- gráfica: escalones con el color de cada ficha; se mide al abrir y al cambiar de tamaño ----
function grafica(box,G,anima){const X=G.sx,h=X&&X.h;if(!h||h.length<2){box.closest('.mfo-ch').remove();return}
 const W=Math.max(200,box.clientWidth),Hh=Math.max(110,box.clientHeight),L=44,Rr=8,T=8,Bt=20,n=G.players.length;
 let mx=1;h.forEach(r=>{for(let k=1;k<=n;k++)mx=Math.max(mx,r[k]||0)});const st=[1,2,2.5,5,10],e=Math.pow(10,Math.floor(Math.log10(mx/3)));
 let sp=e;for(const s of st)if(mx/(s*e)<=4){sp=s*e;break}const top_=Math.ceil(mx/sp)*sp;
 const r0=h[0][0],r1=Math.max(r0+1,h[h.length-1][0]),x=r=>L+(r-r0)/(r1-r0)*(W-L-Rr),y=v=>T+(1-v/top_)*(Hh-T-Bt);
 const ab=v=>v>=1000?'$'+(v/1000).toLocaleString('es-MX',{maximumFractionDigits:1})+'k':'$'+v;
 let s=`<svg width="${W}" height="${Hh}" viewBox="0 0 ${W} ${Hh}">`;
 for(let v=0;v<=top_;v+=sp)s+=`<line x1="${L}" x2="${W-Rr}" y1="${y(v)}" y2="${y(v)}" class="mfo-gl"/><text x="${L-6}" y="${y(v)+4}" text-anchor="end">${ab(v)}</text>`;
 const nt=Math.min(5,r1-r0);for(let j=0;j<=nt;j++){const r=Math.round(r0+(r1-r0)*j/nt);s+=`<text x="${x(r)}" y="${Hh-4}" text-anchor="middle">${r}</text>`}
 const br=X.bkr||[],ks=G.players.map((_,k)=>k).sort((a,b)=>(a===G.win)-(b===G.win));
 ks.forEach(k=>{let d='',last=null,fin=null;for(const r of h){const v=r[k+1]||0;if(br[k]!=null&&r[0]>br[k]&&!v){fin=last;break}
   const px=x(r[0]),py=y(v);d+=d?`H${px.toFixed(1)}V${py.toFixed(1)}`:`M${px.toFixed(1)} ${py.toFixed(1)}`;last=[px,py]}
  if(!d)return;if(br[k]!=null&&!fin)fin=last;
  s+=`<path d="${d}" pathLength="1" class="mfo-ln${anima?' a':''}${k===G.win?' w':''}" style="stroke:${pc(k)};--d:${(k===G.win?.3:0)}s"/>`;
  if(fin)s+=`<circle cx="${fin[0]}" cy="${fin[1]}" r="3.5" class="mfo-x${anima?' a':''}" style="fill:${pc(k)}"/>`});
 s+=`<line class="mfo-cur" y1="${T}" y2="${Hh-Bt}" x1="-9" x2="-9"/></svg><div class="mfo-tip"></div>`;box.innerHTML=s;
 const cur=box.querySelector('.mfo-cur'),tip=box.querySelector('.mfo-tip');
 const mueve=ev=>{const b=box.getBoundingClientRect(),px=ev.clientX-b.left;let j=0,dm=1e9;h.forEach((r,i)=>{const dd=Math.abs(x(r[0])-px);if(dd<dm){dm=dd;j=i}});
  const r=h[j],cx=x(r[0]);cur.setAttribute('x1',cx);cur.setAttribute('x2',cx);
  tip.innerHTML=`<small>Ronda ${r[0]}</small>`+G.players.map((_,k)=>k).filter(k=>!(br[k]!=null&&r[0]>br[k])).sort((a,b)=>(r[b+1]||0)-(r[a+1]||0))
   .map(k=>`<div><i style="background:${pc(k)}"></i><span>${HH.nm(k)}</span><b>${fmt(r[k+1]||0)}</b></div>`).join('');
  tip.classList.add('on');const tw=tip.offsetWidth;tip.style.left=Math.max(0,Math.min(W-tw,cx+(cx>W/2?-tw-10:10)))+'px'};
 const sale=()=>{tip.classList.remove('on');cur.setAttribute('x1',-9);cur.setAttribute('x2',-9)};
 box.onpointermove=mueve;box.onpointerdown=mueve;box.onpointerleave=sale;box.onpointerup=ev=>{if(ev.pointerType!='mouse')setTimeout(sale,1500)}}
// ---- pantalla ----
function cuenta(t0){const now=performance.now();let more=false;if(!el)return;
 el.querySelectorAll('[data-cnt]').forEach(e=>{const p=RM()?1:Math.max(0,Math.min(1,(now-t0-(+e.dataset.d||0))/1000)),s=fmt(+e.dataset.cnt*ease(p));if(e.textContent!==s)e.textContent=s;if(p<1)more=true});
 if(more)requestAnimationFrame(()=>cuenta(t0))}
function abre(G,H){if(el)return;G=G||GG;H=H||HH;if(!G||!H)return;GG=G;HH=H;const X=G.sx||{},w=G.win,m=V.me;
 const sub=G.tf?(w===m?'¡Tuviste la mayor fortuna!':'Tuvo la mayor fortuna al acabarse el tiempo.'):w===m?'¡Eres el último en pie!':'Fue el último que no quebró.';
 const tit=(window.MREG&&MREG.fin(G,H.nm))||(w>=0?H.nm(w)+' gana':'Se acabó');
 const vw=w>=0?(G.vf?G.vf[w]:valor(G,w,H)):0,rd=G.round||(X.h&&X.h.length?X.h[X.h.length-1][0]:0);
 const ch=[['reloj',dura(X),'duración'],['grafica',rd,rd==1?'ronda':'rondas'],['dado',X.db?suma(X.db):'',  'dobles'],['trato',X.tr!=null?X.tr:'',X.tr==1?'trato':'tratos']].filter(c=>c[1]!==''&&c[1]!=null);
 el=document.createElement('div');el.className='mfo';el.setAttribute('role','dialog');el.setAttribute('aria-label','Resumen de la partida');
 el.innerHTML=`<div class="mfo-c ui-desl"><div class="mfo-l">
  <div class="mfo-h"><i class="mfo-tf">${ic('trofeo')}</i>${w>=0?H.tok(w,'lg'):''}<div class="mfo-hn"><b>${tit}</b><span>${sub}</span></div>${w>=0?`<em data-cnt="${vw}" data-d="300">${fmt(vw)}</em>`:''}</div>
  ${ch.length?`<div class="mfo-k">${ch.map((c,j)=>`<div style="--i:${j}">${ic(c[0])}<b>${c[1]}</b><small>${c[2]}</small></div>`).join('')}</div>`:''}
  ${tabla(G,H)}</div>
  <div class="mfo-rt">${X.h&&X.h.length>1?`<div class="mfo-ch"><small>Fortuna por ronda</small><div class="mfo-gr"></div></div>`:''}${tarjetas(G,H)}</div>
  <div class="mfo-bt">${V.host?`<button class="mu-b pri big" onclick="MFIN.cierra();send({t:'reset'})">Otra partida</button>`:''}<button class="mu-b big" onclick="MFIN.cierra()">Ver tablero</button></div></div>`;
 document.body.appendChild(el);el.onclick=e=>{if(e.target===el)cierra()};
 requestAnimationFrame(()=>{if(!el)return;el.classList.add('on');const g=el.querySelector('.mfo-gr');if(g)grafica(g,G,!RM());const t0=performance.now();cuenta(t0);
  if(window.UI&&UI.desl)try{UI.desl(el.querySelector('.mfo-c'))}catch(_){}});
 addEventListener('resize',rs);vig=setInterval(()=>{if(!document.querySelector('.mfo-vr'))cierra()},800)}
function rs(){const g=el&&el.querySelector('.mfo-gr');if(g&&GG)grafica(g,GG,false)}
function cierra(){clearInterval(vig);if(!el)return;const e=el;el=null;removeEventListener('resize',rs);e.classList.remove('on');e.classList.add('off');setTimeout(()=>e.remove(),RM()?0:380)}
// en la tarjeta de acciones: solo el botón; la pantalla se abre sola una vez por partida
function html(G,H){GG=G;HH=H;const key=(G.sx&&(G.sx.t1||G.sx.t0))+'|'+G.tc+'|'+G.win;
 if(key!==visto){visto=key;setTimeout(()=>abre(G,H),RM()?0:900)}
 return `<button class="mu-b big mfo-vr" onclick="MFIN.abre()">${ic('grafica')} Ver resumen</button>`}
const css=document.createElement('style');css.textContent=`
.mfo{position:fixed;inset:0;z-index:75;display:flex;align-items:center;justify-content:center;padding:max(10px,env(safe-area-inset-top)) max(10px,env(safe-area-inset-right)) max(10px,env(safe-area-inset-bottom)) max(10px,env(safe-area-inset-left));background:rgba(24,20,16,0);transition:background .4s;font-family:var(--mu-f)}
body:has(.mfo) #ccWin{z-index:90}
.mfo.on{background:rgba(24,20,16,.55)}.mfo.off{background:rgba(24,20,16,0);pointer-events:none}
.mfo-c{position:relative;width:min(980px,100%);max-height:100%;overflow:auto;display:grid;grid-template-columns:1fr;gap:10px;padding:14px 14px 70px;border-radius:22px;background:var(--mu-page,#f6ecd9);box-shadow:0 20px 60px rgba(0,0,0,.35);
 opacity:0;transform:translateY(24px) scale(.96);transition:opacity .35s,transform .5s cubic-bezier(.3,1.35,.5,1)}
.mfo.on .mfo-c{opacity:1;transform:none}.mfo.off .mfo-c{opacity:0;transform:translateY(16px) scale(.97);transition:opacity .3s,transform .35s ease-in}
.mfo-l,.mfo-rt{display:flex;flex-direction:column;gap:10px;min-width:0}
@media (min-width:640px) and (min-aspect-ratio:1/1){.mfo-c{grid-template-columns:minmax(0,1fr) minmax(0,1.15fr)}.mfo-bt{grid-column:1/-1}}
.mfo-h{display:flex;align-items:center;gap:10px;padding:12px 14px;border-radius:18px;background:var(--ui-accent,#C2512A);color:var(--ui-on,#fff);animation:mfo-in .55s cubic-bezier(.3,1.4,.5,1) .15s backwards}
.mfo-tf{display:grid;place-items:center;width:44px;height:44px;flex:none;animation:mfo-tf 1s cubic-bezier(.3,1.6,.5,1) .3s backwards}.mfo-tf svg{width:36px;height:36px}
.mfo-hn{flex:1;min-width:0;display:flex;flex-direction:column}.mfo-hn b{font:900 22px/1.1 var(--mu-f);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.mfo-hn span{font:700 13px var(--mu-f);opacity:.85}
.mfo-h em{font:900 22px var(--mu-f);font-style:normal;font-variant-numeric:tabular-nums}
.mfo-k{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}
.mfo-k>div{display:flex;flex-direction:column;align-items:center;gap:1px;padding:8px 4px;border-radius:14px;background:var(--mu-card);color:var(--mu-ink);animation:mfo-in .5s cubic-bezier(.3,1.4,.5,1) calc(.35s + var(--i)*.07s) backwards}
.mfo-k svg{width:18px;height:18px;color:var(--mu-sub)}.mfo-k b{font:900 16px var(--mu-f);font-variant-numeric:tabular-nums;white-space:nowrap}.mfo-k small{font:700 11px var(--mu-f);color:var(--mu-sub)}
.mfo-t{display:flex;flex-direction:column;gap:4px}
.mfo-tr{display:grid;grid-template-columns:18px auto 1fr auto;grid-template-rows:auto auto;column-gap:8px;align-items:center;padding:6px 12px;border-radius:14px;background:var(--mu-card);color:var(--mu-ink);animation:mfo-in .5s cubic-bezier(.3,1.4,.5,1) calc(.5s + var(--i)*.08s) backwards}
.mfo-tr em{grid-row:1/3;font:900 15px var(--mu-f);font-style:normal;color:var(--mu-sub);text-align:center}.mfo-tr .mu-tok{grid-row:1/3}
.mfo-tr span{font:800 14px var(--mu-f);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.mfo-tr small{grid-column:3;font:700 11px var(--mu-f);color:var(--mu-sub)}
.mfo-tr b{grid-column:4;grid-row:1/3;font:900 15px var(--mu-f);font-variant-numeric:tabular-nums}
.mfo-tr.w{box-shadow:inset 0 0 0 2px var(--ui-accent,#C2512A)}.mfo-tr.w em{color:var(--ui-accent,#C2512A)}.mfo-tr.bk{opacity:.6}.mfo-tr.bk b{font-weight:700;color:var(--mu-sub)}
.mfo-ch{display:flex;flex-direction:column;gap:4px;padding:10px 10px 6px;border-radius:16px;background:var(--mu-card);animation:mfo-in .5s cubic-bezier(.3,1.4,.5,1) .4s backwards}
.mfo-ch>small,.mfo-r small{font:800 11px var(--mu-f);text-transform:uppercase;letter-spacing:.06em;color:var(--mu-sub)}
.mfo-gr{position:relative;height:clamp(130px,30vh,240px);touch-action:pan-y}.mfo-gr svg{display:block;overflow:visible}
.mfo-gr text{font:700 10px var(--mu-f);fill:var(--mu-sub)}.mfo-gl{stroke:var(--mu-line);stroke-opacity:.15}
.mfo-ln{fill:none;stroke-width:2.2;stroke-linejoin:round;stroke-linecap:round}.mfo-ln.w{stroke-width:3.2}
.mfo-ln.a{stroke-dasharray:1;stroke-dashoffset:1;animation:mfo-ln 1.6s cubic-bezier(.4,0,.2,1) calc(.6s + var(--d)) forwards}
.mfo-x{stroke:var(--mu-card);stroke-width:1.5}.mfo-x.a{opacity:0;animation:mfo-fade .3s 2.1s forwards}
.mfo-cur{stroke:var(--mu-ink);stroke-opacity:.35;stroke-dasharray:3 3}
.mfo-tip{position:absolute;top:0;min-width:120px;padding:6px 8px;border-radius:10px;background:var(--mu-ink,#222);color:var(--mu-card,#fff);pointer-events:none;opacity:0;transition:opacity .15s}
.mfo-tip.on{opacity:.94}.mfo-tip small{font:800 10px var(--mu-f);opacity:.7}.mfo-tip div{display:flex;align-items:center;gap:5px;font:700 11px var(--mu-f)}.mfo-tip i{width:8px;height:8px;border-radius:50%}.mfo-tip span{flex:1;white-space:nowrap}.mfo-tip b{font-variant-numeric:tabular-nums}
.mfo-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:6px}
.mfo-r{display:flex;align-items:flex-start;gap:8px;padding:8px 10px;border-radius:14px;background:var(--mu-card);color:var(--mu-ink);animation:mfo-in .5s cubic-bezier(.3,1.4,.5,1) calc(.8s + var(--i)*.08s) backwards}
.mfo-ri{flex:none;display:grid;place-items:center;width:28px;height:28px;border-radius:9px;background:var(--mu-card2,#f5e8d3);color:var(--mu-sub)}.mfo-ri svg{width:17px;height:17px}
.mfo-r>div{display:flex;flex-direction:column;gap:1px;min-width:0}.mfo-r b{display:flex;align-items:center;gap:5px;font:900 14px/1.2 var(--mu-f)}.mfo-r span{font:700 12px var(--mu-f);color:var(--mu-sub)}
.mfo-ci{width:22px;height:22px;flex:none;border-radius:6px;object-fit:cover}.mfo-cc{width:12px;height:12px;flex:none;border-radius:4px}
.mfo-bt{display:flex;gap:8px;justify-content:center;animation:mfo-in .5s cubic-bezier(.3,1.4,.5,1) 1.1s backwards}.mfo-bt .mu-b{flex:1;max-width:280px}
.mfo-vr{width:100%;margin:4px 0}.mfo-vr svg{width:18px;height:18px}
@media (max-height:420px){.mfo-c{padding:10px 10px 66px;gap:8px}.mfo-h{padding:8px 12px}.mfo-hn b,.mfo-h em{font-size:18px}.mfo-gr{height:150px}}
@keyframes mfo-in{from{opacity:0;transform:translateY(12px) scale(.96)}}@keyframes mfo-tf{from{opacity:0;transform:scale(.3) rotate(-25deg)}}
@keyframes mfo-ln{to{stroke-dashoffset:0}}@keyframes mfo-fade{to{opacity:1}}
@media (prefers-reduced-motion:reduce){.mfo *{animation:none!important;transition:none!important}}`;
document.head.appendChild(css);
window.MFIN={html,abre,cierra};
})();
