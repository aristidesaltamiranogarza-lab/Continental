// Mérida en Venta: miniatura viva del tablero elegido en la sala (MMINI.html(D,mapa,tema)).
// Casillas del color de su grupo y una ficha que da saltos por la orilla. lobby() rehace el HTML en cada refresco:
// la vuelta usa animation-delay negativo desde un reloj fijo y las casillas solo entran escalonadas al cambiar de mapa.
(function(){
const W=112,C=17,T0=Date.now();let last='',tc=0;
function css(){if(document.getElementById('mminiCss'))return;const s=document.createElement('style');s.id='mminiCss';s.textContent=`
.mmini{position:relative;width:${W}px;height:${W}px;margin:6px auto 10px;filter:drop-shadow(0 4px 8px rgba(58,36,22,.22))}
.mmini svg{display:block;width:100%;height:100%}
.mmini rect.mc{transform-box:fill-box;transform-origin:center}
.mmini.ent rect.mc{animation:mmIn .42s cubic-bezier(.3,1.4,.5,1) both}
.mmini .mmc{transform-box:fill-box}
.mmini.ent .mmc{animation:mmCt .5s cubic-bezier(.3,1.4,.5,1) both}
@keyframes mmIn{from{opacity:0;transform:scale(.2)}to{opacity:1;transform:none}}
@keyframes mmCt{from{opacity:0;transform:scale(.6) rotate(-8deg)}to{opacity:1;transform:none}}
.mmini .mmt{position:absolute;left:0;top:0;width:12px;height:12px;margin:-6px 0 0 -6px;offset-rotate:0deg;animation:mmVuelta linear infinite}
.mmini .mmt i{display:block;width:12px;height:12px;border-radius:50%;background:var(--ui-accent);border:2px solid var(--ui-sheet);box-sizing:border-box;animation:mmSalto ease-out infinite}
@keyframes mmVuelta{from{offset-distance:0%}to{offset-distance:100%}}
@keyframes mmSalto{0%,100%{transform:none}45%{transform:translateY(-5px) scale(1.06)}}
@media (prefers-reduced-motion:reduce){.mmini .mmt,.mmini .mmt i,.mmini.ent rect.mc,.mmini .mmc{transform-box:fill-box}
.mmini.ent .mmc{animation:none}}`;document.head.appendChild(s)}
// rectángulo de la casilla i (0 = Salida abajo a la derecha, avanza a la izquierda como en el tablero)
function caja(i,L){const s=(W-2*C)/(L-1),lado=Math.floor(i/L),j=i%L;
 if(j==0)return [[W-C,W-C],[0,W-C],[0,0],[W-C,0]][lado].concat([C,C]);
 const a=C+(L-1-j)*s,b=C+(j-1)*s;
 return [[a,W-C,s,C],[0,a,C,s],[b,0,s,C],[W-C,b,C,s]][lado]}
function color(q,A){if(q.t=='p')return A.gcol[q.g];if(q.t=='r')return 'var(--ui-text)';if(q.t=='u')return 'var(--ui-sub)';
 if(q.t=='s'||q.t=='c')return 'var(--ui-icon)';return 'var(--ui-sheet)'}
window.MMINI={html(D,mapa,tema){css();const A=D.armar(mapa,tema),B=A.board,L=A.L,N=B.length,k=mapa+'|'+tema;
 if(k!=last){if(last)tc=Date.now();last=k}
 const ent=Date.now()-tc<1300,dl=ent?-(Date.now()-tc):0,vuelta=N*.42,el=-(((Date.now()-T0)/1000)%vuelta);
 const r=B.map((q,i)=>{const [x,y,w,h]=caja(i,L),f=color(q,A),op=q.t=='p'||q.t=='r'||q.t=='u'?1:q.t=='s'||q.t=='c'?.55:1;
  return `<rect class="mc" x="${(x+.6).toFixed(1)}" y="${(y+.6).toFixed(1)}" width="${(w-1.2).toFixed(1)}" height="${(h-1.2).toFixed(1)}" rx="1.6" fill="${f}" fill-opacity="${op}" stroke="var(--ui-line)" stroke-width=".6"${ent?` style="animation-delay:${dl+i*14}ms"`:''}/>`}).join('');
 const m=C/2,p=`M${W-m} ${W-m}H${m}V${m}H${W-m}Z`;
 return `<div class="mmini${ent?' ent':''}" aria-hidden="true"><svg viewBox="0 0 ${W} ${W}"><rect x="0" y="0" width="${W}" height="${W}" rx="7" fill="var(--ui-chip)"/>${r}`
  +`<g class="mmc" style="transform-origin:50% 50%${ent?`;animation-delay:${dl+N*7}ms`:''}"><rect x="${C+6}" y="${C+6}" width="${W-2*C-12}" height="${W-2*C-12}" rx="5" fill="var(--ui-sheet)" stroke="var(--ui-line)"/>`
  +`<text x="${W/2}" y="${W/2+5}" text-anchor="middle" font-family="var(--ui-font)" font-weight="800" font-size="15" fill="var(--ui-sub)">${N}</text></g></svg>`
  +`<b class="mmt" style="offset-path:path('${p}');animation-duration:${vuelta}s;animation-delay:${el.toFixed(2)}s"><i style="animation-duration:${(vuelta/N).toFixed(3)}s;animation-delay:${el.toFixed(2)}s"></i></b></div>`}};
})();
