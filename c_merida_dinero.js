// Mérida en Venta: el dinero que pasa de un jugador a otro (MDIN). Un billete vuela de la pastilla del que paga a la del que cobra;
// si la renta es muy cara sale un aviso grande ("¡Ay! $1,100"). Lo llama effects() de c_meridaui.js cuando la ficha ya llegó.
(function(){
const RM=()=>{try{return matchMedia('(prefers-reduced-motion: reduce)').matches}catch(_){return false}};
const pill=k=>document.querySelector(`.mu-pl[data-seat="${k}"]`);
const mid=e=>{const r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]};
// pagos de este cambio: un pagador a varios (paga a cada jugador) o varios a uno (cobra a cada jugador / renta)
function pares(dc){const N=[],P=[];dc.forEach((d,k)=>{if(d<0)N.push(k);else if(d>0)P.push(k)});const sn=N.reduce((s,k)=>s+dc[k],0),sp=P.reduce((s,k)=>s+dc[k],0);
 if(N.length+P.length==1)return N.length?[[N[0],'B',-dc[N[0]]]]:[['B',P[0],dc[P[0]]]];   /* con el banco (impuesto, compra, Salida) */
 if(!N.length||!P.length||sn+sp!==0||(N.length>1&&P.length>1))return [];return N.length==1?P.map(k=>[N[0],k,dc[k]]):N.map(k=>[k,P[0],-dc[k]])}
// billete de papel tintado (arte_ref/preview_billetes.html, opción B): el color del papel sigue la denominación más alta que cabe en el monto
const PAP=[[500,'#f7a24a'],[100,'#f4e1b8'],[50,'#e1d5ea'],[20,'#d6e8d3'],[10,'#d3e1ef'],[5,'#f6d7cf'],[1,'#f6f1e6']];
const OND=(()=>{let p='';for(let j=0;j<3;j++){let d='';const y=20+80*j;for(let x=0;x<=420;x+=12)d+=(x?'L':'M')+x+' '+(y+5*Math.sin(x/22+j)).toFixed(1);p+=`<path d="${d}" fill="none" stroke="#1a1714" stroke-width="2.4" opacity=".23"/>`}return p})();
function papel(v,fmt){const c=(PAP.find(q=>v>=q[0])||PAP[6])[1],t=fmt(v),fs=t.length>5?12:t.length>4?13:16;
 return`<svg viewBox="0 0 420 200" preserveAspectRatio="none">${OND}<rect x="5" y="5" width="410" height="190" rx="3" fill="none" stroke="#1a1714" stroke-width="7"/><rect x="16" y="16" width="388" height="168" rx="1.5" fill="none" stroke="#1a1714" stroke-width="3"/></svg><i style="background:${c}"></i><b style="font-size:${fs}px;background:${c}">${t}</b>`}
function billete(a,b,v,fmt,j){if(RM())return;const bk=window.M3&&M3.bankAt?M3.bankAt():null,A=a=='B'?null:pill(a),Bp=b=='B'?null:pill(b);
 if((a=='B'||b=='B')&&!bk||a!='B'&&!A||b!='B'&&!Bp)return;const [x0,y0]=A?mid(A):bk,[x1,y1]=Bp?mid(Bp):bk,e=document.createElement('div');
 e.className='mdin-b';e.innerHTML=papel(v,fmt);e.style.left=x0+'px';e.style.top=y0+'px';document.body.appendChild(e);const dx=x1-x0,dy=y1-y0,up=Math.min(90,40+Math.abs(dx)*.15);
 e.animate([{transform:'translate(-50%,-50%) scale(.5) rotate(-8deg)',opacity:0},{transform:'translate(-50%,-50%) scale(1.1) rotate(-4deg)',opacity:1,offset:.15},
  {transform:`translate(calc(-50% + ${dx/2}px),calc(-50% + ${dy/2+up}px)) scale(1) rotate(6deg)`,offset:.55},{transform:`translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px)) scale(.6) rotate(0)`,opacity:.9}],
  {duration:900,delay:j*110,easing:'cubic-bezier(.4,0,.3,1)',fill:'backwards'}).onfinish=()=>{e.remove();if(Bp)Bp.animate([{scale:1},{scale:1.12},{scale:1}],{duration:260});else if(M3.bankHit)M3.bankHit()};
 if(!A&&M3.bankHit)M3.bankHit()}
// aviso grande cuando una sola renta cuesta mucho
function ay(v,fmt,ins){const e=document.createElement('div');e.className='mdin-ay';e.innerHTML=`<div><small>¡Ay!</small><b>${fmt(v)}</b></div>`;
 if(ins)e.style.cssText=`top:${ins.t}px;bottom:${ins.b}px;right:${ins.r}px`;document.body.appendChild(e);setTimeout(()=>e.remove(),1700)}
// big(pagador) = true si el que paga acaba de caer (renta): solo entonces sale el aviso
function pasa(dc,fmt,ins,big){const L=pares(dc);L.forEach((p,j)=>billete(p[0],p[1],p[2],fmt,j));
 if(window.MPT&&L.length==1&&L[0][2]>=20&&L[0][0]!='B'&&L[0][1]!='B'){const [a,b,v]=L[0];setTimeout(()=>{MPT.reac(a,v>=400?'enojo':'triste');MPT.reac(b,'feliz')},700)}   /* caras: cuando llega el billete */if(L.length==1&&L[0][2]>=400&&L[0][1]!='B'&&big&&big(L[0][0]))ay(L[0][2],fmt,ins);return L}
const css=document.createElement('style');css.textContent=`
.mdin-b{position:fixed;z-index:69;pointer-events:none;width:104px;height:50px;border-radius:3px;overflow:hidden;color:#1a1714;box-shadow:2px 2px 0 rgba(0,0,0,.5),0 6px 14px rgba(0,0,0,.3)}
.mdin-b svg{position:absolute;inset:0;width:100%;height:100%}.mdin-b i{position:absolute;inset:0;z-index:-1}
.mdin-b b{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);min-width:34px;height:34px;padding:0 4px;box-sizing:border-box;border-radius:17px;border:2px solid #1a1714;display:flex;align-items:center;justify-content:center;font-family:'Alfa Slab One',Rockwell,serif;line-height:1;white-space:nowrap}
.mdin-ay{position:fixed;left:0;top:0;right:0;bottom:0;z-index:67;display:flex;align-items:center;justify-content:center;pointer-events:none}
.mdin-ay>div{display:flex;flex-direction:column;align-items:center;background:#d7261e;color:#fff;border-radius:22px;padding:10px 26px 14px;box-shadow:0 8px 0 #9c1a14,0 22px 44px rgba(0,0,0,.4);animation:mdinay 1.7s cubic-bezier(.2,1.4,.5,1) forwards}
.mdin-ay small{font:900 20px var(--mu-f,system-ui);text-transform:uppercase;letter-spacing:.08em}.mdin-ay b{font:900 clamp(34px,9vw,52px)/1 var(--mu-f,system-ui)}
@keyframes mdinay{0%{transform:scale(.3) rotate(-6deg);opacity:0}18%{transform:scale(1.1) rotate(2deg);opacity:1}30%{transform:scale(1) rotate(0)}80%{opacity:1;transform:scale(1)}100%{opacity:0;transform:scale(.92) translateY(-26px)}}
@media (prefers-reduced-motion:reduce){.mdin-ay>div{animation-duration:.01s}}`;
document.head.appendChild(css);
window.MDIN={pasa,pares};
})();
