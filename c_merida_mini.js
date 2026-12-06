// Mérida en Venta: miniatura viva del tablero elegido en la sala (MMINI.html(D,mapa,tema)).
// Casillas del color de su grupo y una ficha que da saltos por la orilla. lobby() rehace el HTML en cada refresco:
// la vuelta usa animation-delay negativo desde un reloj fijo y las casillas solo entran escalonadas al cambiar de mapa.
(function(){
const W=150,C=19,T0=Date.now();let last='',tc=0;
function css(){if(document.getElementById('mminiCss'))return;const s=document.createElement('style');s.id='mminiCss';s.textContent=`
.mmini{position:relative;width:${W}px;height:${W}px;margin:6px auto 10px;filter:drop-shadow(0 4px 8px rgba(58,36,22,.22))}
.mmini svg{display:block;width:100%;height:100%}
.mmini rect.mmq{transform-box:fill-box;transform-origin:center}
.mmini.ent rect.mmq{animation:mmIn .42s cubic-bezier(.3,1.4,.5,1) both}
.mmini .mmc{transform-box:fill-box}
.mmini.ent .mmc{animation:mmCt .5s cubic-bezier(.3,1.4,.5,1) both}
@keyframes mmIn{from{opacity:0;transform:scale(.2)}to{opacity:1;transform:none}}
@keyframes mmCt{from{opacity:0;transform:scale(.6) rotate(-8deg)}to{opacity:1;transform:none}}
.mmini .mml{position:absolute;left:0;top:0;width:${W}px;height:${W}px;transform-origin:0 0;transform:scale(var(--ms,1));pointer-events:none}
.mmini .mmt{position:absolute;left:0;top:0;width:12px;height:12px;margin:-6px 0 0 -6px;offset-rotate:0deg;animation:mmVuelta linear infinite}
.mmini .mmt i{display:block;width:12px;height:12px;border-radius:50%;background:var(--ui-accent);border:2px solid var(--ui-sheet);box-sizing:border-box;animation:mmSalto ease-out infinite}
@keyframes mmVuelta{from{offset-distance:0%}to{offset-distance:100%}}
@keyframes mmSalto{0%,100%{transform:none}45%{transform:translateY(-5px) scale(1.06)}}
@media (prefers-reduced-motion:reduce){.mmini .mmt,.mmini .mmt i,.mmini.ent rect.mmq,.mmini .mmc{transform-box:fill-box}
.mmini.ent .mmc{animation:none}}`;document.head.appendChild(s)}
// rectángulo de la casilla i (0 = Salida abajo a la derecha, avanza a la izquierda como en el tablero)
function caja(i,L){const s=(W-2*C)/(L-1),lado=Math.floor(i/L),j=i%L;
 if(j==0)return [[W-C,W-C],[0,W-C],[0,0],[W-C,0]][lado].concat([C,C]);
 const a=C+(L-1-j)*s,b=C+(j-1)*s;
 return [[a,W-C,s,C],[0,a,C,s],[b,0,s,C],[W-C,b,C,s]][lado]}
function color(q,A){if(q.t=='p')return A.gcol[q.g];if(q.t=='r')return 'var(--ui-text)';if(q.t=='u')return 'var(--ui-sub)';
 if(q.t=='s'||q.t=='c')return 'var(--ui-icon)';return 'var(--ui-sheet)'}
// casilla con franja de color hacia adentro (como en el tablero); rutas y servicios con un punto; esquinas lisas
function celda(q,i,L,A){const [x,y,w,h]=caja(i,L),lado=Math.floor(i/L),j=i%L,g=.5;let o=`<rect class="mmq" x="${(x+g).toFixed(1)}" y="${(y+g).toFixed(1)}" width="${(w-2*g).toFixed(1)}" height="${(h-2*g).toFixed(1)}" rx="1" fill="var(--ui-sheet)" stroke="var(--ui-line)" stroke-width=".5"/>`;
 if(j==0)return o;const b=C*.34;
 if(q.t=='p'){const r=[[x,y,w,b],[x+w-b,y,b,h],[x,y+h-b,w,b],[x,y,b,h]][lado];o+=`<rect class="mmq" x="${(r[0]+g).toFixed(1)}" y="${(r[1]+g).toFixed(1)}" width="${(r[2]-2*g).toFixed(1)}" height="${(r[3]-2*g).toFixed(1)}" fill="${A.gcol[q.g]}"/>`}
 else if(q.t=='r'||q.t=='u'||q.t=='s'||q.t=='c'){const cx=x+w/2,cy=y+h/2;o+=`<circle class="mmq" cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${(Math.min(w,h)*.22).toFixed(1)}" fill="${q.t=='r'?'var(--ui-text)':q.t=='u'?'var(--ui-sub)':'var(--ui-icon)'}" fill-opacity="${q.t=='s'||q.t=='c'?.45:.8}"/>`}
 return o}
// el HTML no cambia entre refrescos (así la sala no lo rehace y la vuelta de la ficha sigue corrida); solo al cambiar de mapa entra escalonado
window.MMINI={html(D,mapa,tema){css();const A=D.armar(mapa,tema),B=A.board,L=A.L,N=B.length,k=mapa+'|'+tema;
 if(k!=last){if(last)tc=Date.now();last=k}const ent=Date.now()-tc<1300,vuelta=N*.42;
 const r=B.map((q,i)=>celda(q,i,L,A)).join(''),m=C/2,p=`M${W-m} ${W-m}H${m}V${m}H${W-m}Z`;
 return `<div class="mmini${ent?' ent':''}" aria-hidden="true"><svg viewBox="0 0 ${W} ${W}"><rect x="0" y="0" width="${W}" height="${W}" rx="6" fill="var(--ui-line)"/>${r}`
  +`<rect class="mmc" x="${C+1}" y="${C+1}" width="${W-2*C-2}" height="${W-2*C-2}" rx="3" fill="var(--ui-chip)"/></svg>`
  +`<div class="mml"><b class="mmt" style="offset-path:path('${p}');animation-duration:${vuelta}s"><i style="animation-duration:${(vuelta/N).toFixed(3)}s"></i></b></div></div>`}};
})();
