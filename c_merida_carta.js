// MSUE: cartas de Suerte y Comunidad con el diseño aprobado (arte_ref/preview_carcel.html, MERIDA_ARTE.md "Decidido 4 dic").
// MSUE.caras(c,cd) -> html de las dos caras (.fc.mu-back y .fc.mu-front) para cardFx de c_meridaui.js.
// Medidas en px del diseño (carta de 340); --u las escala al ancho real. Ilustración: la cabeza mide CAB px y los ojos quedan a OY.
const MSUE=(()=>{
 const DIR='modelos/merida/cartas/',CAB=76,OY=128,CX=11+(136-11)/2,COL={s:'#e2860c',c:'#2f8fd0'},COLM={s:'#ce6631',c:'#275742'};   // COLM: Mérida, los colores de sus dorsos (merida-mazo-*.webp)
 // por imagen: hx centro de la cabeza, ey altura de los ojos, hw ancho del pelo, w ancho de la imagen original (px de la imagen original)
 const IM={cobrar:{hx:168,ey:255,hw:309,w:337},pagar:{hx:612,ey:515,hw:586},carcel:{hx:682,ey:592,hw:525,fade:1},libre:{hx:650,ey:490,hw:505,cr:14},
  avanzar:{hx:630,ey:372,hw:446,oy:76,cab:57},regresar:{hx:620,ey:370,hw:444,oy:76,cab:57},reparar:{hx:600,ey:370,hw:380,oy:80,cab:54},cumple:{hx:620,ey:455,hw:553,oy:112},tren:{hx:600,ey:540,hw:540,oy:108,cab:80},tren_clasico:{hx:637,ey:530,hw:630,oy:134,cab:71}};
 const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
 const frase=t=>{const i=t.indexOf(':');if(i>0)return t.slice(0,i)+'.';const m=t.match(/^.*?[.!?](?=\s|$)/);return m?m[0]:t};
 const din=(n,l)=>`$${n}<small>${l}</small>`;
 function datos(cd){const t=cd.t||'',M=window.MERD||{},g=M.go||200,ge=M.goExact||300;let im,m,w,p=frase(t),f=0;
  if(cd.get!=null){im='cobrar';m=din(cd.get,'cobra');w='Del banco'}
  else if(cd.pay!=null){im='pagar';m=din(cd.pay,'paga');w='Al banco'}
  else if(cd.each!=null){im='pagar';m=din(cd.each,'paga');w='A cada jugador'}
  else if(cd.all!=null){im='cumple';m=din(cd.all,'cobra');w='De cada jugador'}
  else if(cd.rep){im='reparar';m=din(cd.rep[0],'por casa');w=`$${cd.rep[1]} por hotel`;f=30}
  else if(cd.jail){im='carcel';m='A la cárcel';w='Sin pasar por la Salida';f=30;if(/^ve directo/i.test(p))p='Sin escalas.'}
  else if(cd.jf){im='libre';m='Sal de la cárcel';w='Guárdala hasta que la uses';f=21}
  else if(cd.back){im='regresar';m='Regresa';w=`${cd.back} casillas`;f=30}
  else if(cd.near){im=cd.near=='r'?(M.tema==='merida'?'tren':'tren_clasico'):'avanzar';m='Avanza';w=cd.near=='u'?'Al servicio más cercano':'Si tiene dueño, paga el doble';f=30}
  else{im='avanzar';m='Avanza';f=30;if(cd.go===0){p='Directo a la Salida.';w=`Cobra $${ge}`}else w=/Salida/.test(t)?`Si pasas por la Salida, cobra $${g}`:''}
  return{im,m,w,p,f}}
 function ilus(k){const d=IM[k],s=(d.cab||CAB)/d.hw,W=(d.w||1254)*s,L=CX-d.hx*s,T=(d.oy||OY)-d.ey*s;
  return`<div class="msu-il${d.fade?' fade':''}"${d.cr?` style="clip-path:inset(calc(11*var(--u)) calc(${d.cr}*var(--u)) calc(11*var(--u)) calc(11*var(--u)))"`:''}><img alt="" src="${DIR}${k}.webp" style="width:calc(${W.toFixed(1)}*var(--u));left:calc(${L.toFixed(1)}*var(--u));top:calc(${T.toFixed(1)}*var(--u))"></div>`}
 // dorso = el mismo de los mazos de la mesa (c_merida_mazo.js)
 const dorso=d=>(window.MERD||{}).tema==='clasica'?'modelos/merida/clasico-mazo-'+d+'.png':'modelos/merida/merida-mazo-'+d+'.webp';
 function caras(c,cd){const s=c.d=='s',nom=s?'Suerte':'Comunidad',ix=s?'?':'&#9733;',x=datos(cd);
  return`<div class="fc mu-back msu msu-dz" style="--c:${((window.MERD||{}).tema==='merida'?COLM:COL)[c.d]};background:#fff url(${dorso(c.d)}) center/cover"></div>`+
   `<div class="fc mu-front msu" style="--c:${((window.MERD||{}).tema==='merida'?COLM:COL)[c.d]}"><span class="msu-ix msu-ia">${ix}</span><span class="msu-ix msu-ib">${ix}</span>${ilus(x.im)}`+
   `<div class="msu-tx"><h5>${nom}</h5><p>${esc(x.p)}</p><div class="msu-m"${x.f?` style="font-size:calc(${x.f}*var(--u))"`:''}>${x.m}</div>${x.w?`<span class="msu-w">${esc(x.w)}</span>`:''}</div></div>`}
 // fuentes y estilo, una vez
 const fl=document.createElement('link');fl.rel='stylesheet';fl.href='https://fonts.googleapis.com/css2?family=Alfa+Slab+One&family=Fraunces:opsz,wght@9..144,600&display=swap';document.head.appendChild(fl);
 const AS="'Alfa Slab One',Rockwell,serif",FR="'Fraunces',Georgia,serif";
 const st=document.createElement('style');st.textContent=`
.mu-cf .fc.msu{container-type:inline-size;--u:calc(100cqw/340);--ink:#1a1714;border-radius:8px;padding:0;gap:0;color:var(--ink);text-align:left;box-shadow:0 2px 0 rgba(0,0,0,.25),0 14px 34px rgba(0,0,0,.45)}
.mu-cf .fc.msu::before{content:'';position:absolute;inset:calc(6*var(--u));border:calc(2.5*var(--u)) solid var(--ink);border-radius:calc(4*var(--u));pointer-events:none;z-index:3;background:none!important;height:auto}
.mu-cf .mu-front.msu{flex-direction:row;align-items:stretch;justify-content:flex-start;background:#fffdf7 url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2'/%3E%3CfeColorMatrix values='0 0 0 0 .1 0 0 0 0 .08 0 0 0 0 .05 0 0 0 .07 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")}
.mu-cf .mu-front.msu::after{content:'';position:absolute;inset:calc(11*var(--u));border:1px solid var(--ink);border-radius:calc(2*var(--u));pointer-events:none;opacity:.55;z-index:3}
.msu-ix{position:absolute;font:calc(20*var(--u))/1 ${AS};color:var(--c);z-index:4}.msu-ia{left:calc(17*var(--u));top:calc(15*var(--u))}.msu-ib{right:calc(17*var(--u));bottom:calc(15*var(--u));transform:rotate(180deg)}
.msu-il{position:relative;flex:0 0 40%;clip-path:inset(calc(11*var(--u)) 0 calc(11*var(--u)) calc(11*var(--u)))}
.msu-il::before{content:'';position:absolute;left:calc(${CX}*var(--u));top:calc(${OY+8}*var(--u));width:calc(122*var(--u));height:calc(122*var(--u));transform:translate(-50%,-50%);border-radius:50%;
 background:radial-gradient(circle,var(--c) calc(1.7*var(--u)),transparent calc(2.1*var(--u))) 0 0/calc(7*var(--u)) calc(7*var(--u));-webkit-mask:radial-gradient(circle,#000 35%,transparent 71%);mask:radial-gradient(circle,#000 35%,transparent 71%)}
.msu-il img{position:absolute;height:auto;max-width:none}
.msu-il.fade img{-webkit-mask:linear-gradient(#0000 4%,#000 17%);mask:linear-gradient(#0000 4%,#000 17%)}
.msu-tx{flex:1;display:flex;flex-direction:column;justify-content:center;padding:calc(18*var(--u)) calc(24*var(--u)) calc(18*var(--u)) calc(2*var(--u));gap:calc(3*var(--u));min-width:0}
.mu-cf .msu h5{margin:0 0 calc(4*var(--u));font:calc(13*var(--u))/1 ${AS};letter-spacing:.2em;text-transform:uppercase;color:var(--c);display:flex;align-items:center;gap:calc(8*var(--u))}
.mu-cf .msu h5::after{content:'';flex:1;height:calc(2*var(--u));background:var(--c);opacity:.5}
.mu-cf .msu p{margin:0;font:600 calc(14.5*var(--u))/1.28 ${FR};font-variation-settings:'opsz' 14}
.msu-m{font:calc(44*var(--u))/1 ${AS};letter-spacing:-.01em;margin:calc(6*var(--u)) 0 calc(2*var(--u))}
.mu-cf .msu-m small{display:inline;font:600 calc(13*var(--u)) ${FR};letter-spacing:.06em;text-transform:uppercase;color:var(--c);margin-left:calc(5*var(--u));vertical-align:calc(8*var(--u))}
.msu-w{font:600 italic calc(11.5*var(--u)) ${FR};opacity:.6}
.mu-cf .mu-back.msu{background:var(--c)}
.mu-cf .mu-back.msu::after{content:'';position:absolute;inset:0;background:radial-gradient(circle,rgba(26,23,20,.16) calc(1.6*var(--u)),transparent calc(2*var(--u))) 0 0/calc(8*var(--u)) calc(8*var(--u))}
.mu-cf .mu-back.msu b{position:relative;z-index:1;display:block;font:calc(46*var(--u))/1 ${AS};color:var(--ink);letter-spacing:.06em;text-transform:uppercase;transform:rotate(-6deg);background:#fffdf7;padding:calc(8*var(--u)) calc(20*var(--u)) calc(10*var(--u));border:calc(2.5*var(--u)) solid var(--ink);box-shadow:calc(5*var(--u)) calc(5*var(--u)) 0 var(--ink)}
.mu-cf .mu-back.msu.msu-dz::before,.mu-cf .mu-back.msu.msu-dz::after{display:none}`;
 document.head.appendChild(st);
 // precarga las ilustraciones con la primera carta (o MSUE.pre() al entrar a Mérida)
 let pc=0;const pre=()=>{if(pc++)return;Object.keys(IM).forEach(k=>{const i=new Image();i.src=DIR+k+'.webp'})};
 return{caras:(c,cd)=>{pre();return caras(c,cd)},datos,pre};
})();

window.MSUE=MSUE;   // const no queda en window: sin esto c_meridaui.js nunca usaba las cartas nuevas
