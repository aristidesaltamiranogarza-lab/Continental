// COAR: arrastrar cartas en la mesa de Colonos. Arrastrar = tocar, con dirección:
// una carta de tu mano soltada fuera de la mano va al tapete o al descarte; una ficha del tapete ("Das") o del descarte soltada sobre la mano vuelve.
window.COAR=(()=>{
const SAL='.co-pile:not(.z)',VUE='.co-mat .co-das .co-ch.on,.co-dis .co-ch',UMB=9;
let d=null,mute=0;
const red=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
function down(e){if(e.button>0||d)return;const el=e.target.closest(SAL+','+VUE);if(!el||!document.documentElement.classList.contains('coui'))return;
 d={el,x:e.clientX,y:e.clientY,id:e.pointerId,sal:el.matches(SAL),g:null,r:el.getBoundingClientRect()}}
function move(e){if(!d||e.pointerId!==d.id)return;const dx=e.clientX-d.x,dy=e.clientY-d.y;
 if(!d.g){if(Math.hypot(dx,dy)<UMB)return;const g=d.el.cloneNode(true),r=d.r;g.removeAttribute('onclick');g.className+=' co-arr';
  Object.assign(g.style,{position:'fixed',left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px',margin:0,zIndex:9999,pointerEvents:'none'});
  if(d.sal){const b=g.querySelector('b');if(b)b.remove()}document.body.appendChild(g);d.g=g;d.el.classList.add('co-arr-o')}
 d.dx=dx;d.dy=dy;d.g.style.transform=`translate(${dx}px,${dy}px) scale(1.1) rotate(${Math.max(-8,Math.min(8,dx/14))}deg)`;e.preventDefault()}
function fin(g,ok,c){g.style.transition=red()?'none':ok?'transform .2s cubic-bezier(.4,0,.6,1),opacity .2s':'transform .26s cubic-bezier(.2,.8,.3,1.2)';
 g.style.transform=ok?`translate(${c.dx}px,${c.dy-14}px) scale(.5)`:'none';if(ok)g.style.opacity='0';setTimeout(()=>g.remove(),red()?0:280)}
function up(e){if(!d||e.pointerId!==d.id)return;const c=d;if(!c.g){d=null;return}
 mute=Date.now();const m=document.querySelector('.co-mano'),mr=m&&m.getBoundingClientRect(),
  enMano=mr&&e.clientX>=mr.left-12&&e.clientX<=mr.right+12&&e.clientY>=mr.top-12,quiere=c.sal?!enMano:enMano;
 let ok=false;if(quiere&&c.el.isConnected){const n=()=>document.querySelectorAll('.co-pile b').length+[...document.querySelectorAll('.co-pile b,.co-mat .co-ch b,.co-dis .co-ch b')].map(b=>b.textContent).join();
  const a=n();(c.sal?c.el:(c.el.querySelector('.co-mat i')||c.el)).click();ok=n()!==a}
 c.el.classList.remove('co-arr-o');document.querySelectorAll('.co-arr-o').forEach(x=>x.classList.remove('co-arr-o'));
 fin(c.g,ok,c);d=null}
function cancel(e){if(!d||e.pointerId!==d.id)return;if(d.g)fin(d.g,false,d);d.el.classList.remove('co-arr-o');d=null}
addEventListener('pointerdown',down,true);addEventListener('pointermove',move,{passive:false});
addEventListener('pointerup',up);addEventListener('pointercancel',cancel);
// el click que sigue a un arrastre no cuenta (ya se aplicó al soltar)
addEventListener('click',e=>{if(Date.now()-mute<350&&e.isTrusted&&e.target.closest(SAL+','+VUE)){e.stopPropagation();e.preventDefault()}},true);
return {get activo(){return !!(d&&d.g)}};
})();
