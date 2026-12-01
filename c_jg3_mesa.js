// c_jg3_mesa.js — JGM: Conecta 4 y Backgammon de la casa con la misma interfaz que los demás juegos (Blackjack, Póker):
// mientras juegas (tu partida en curso o recién terminada, en tu piso) la cámara se acerca al tablero y la ventanita se cambia por
// pastillas arriba (turno, marcador, Levantarse) y botones abajo (Pasar, Rendirse, Revancha). Estilos: .bj-top/.bj-bar de ui_juegos.css.
// c_juegos3d.js: JGM.hud(t) en vez de GHUD.win cuando JGM.on(t); JGM.paso(now,fl) cada cuadro (después de la cámara de la casa).
(function(){
const I=n=>window.UI?UI.ico(n):'',es=s=>typeof esc=='function'?esc(s):String(s);
const CAM={aj:{alto:2.6,atras:2.2,y:1.25},bg:{alto:3.3,atras:2.3,y:1.1},c4:{alto:.6,atras:2.5,y:1.78}},BLEND=900,LEJOS=1.2;
let MC=null,cur=null,p0=null,q0=null,t0=0,ancla=null,errT=0,errV='';
const ease=k=>1-Math.pow(1-k,3);
function partida(t){const g=JG3.mine(t);return g&&(g.st=='play'||g.st=='end')?g:null}
function on(t){const H=window.CASA3D;return !!(t&&JG3.abierto()===t&&partida(t)&&H&&H.piso&&JG3.FLG[t]===H.piso())}
const chip=(t,k)=>t=='c4'?`<i class="c4m ${k?'y':'r'}"></i>`:`<i class="c4m" style="background:${k?'radial-gradient(circle at 35% 30%,#666,#26262b 60%)':'radial-gradient(circle at 35% 30%,#fff,#e8dcc0 60%)'}"></i>`;
// dados: los que quedan por jugar enteros, los ya usados tenues
function dados(g){const L=g.left.slice(),d=g.dice[0]==g.dice[1]?[g.dice[0],g.dice[0],g.dice[0],g.dice[0]]:g.dice.slice();
 return d.map(v=>{const k=L.indexOf(v);if(k>=0){L.splice(k,1);return `<b>${v}</b>`}return `<span style="opacity:.4">${v}</span>`}).join(' ')}
// casillas que le faltan a cada quien para sacar todo
const pip=(g,p)=>g.bar[p]*25+g.pts.reduce((t,v,i)=>t+(p?(v<0?-v*(24-i):0):(v>0?v*(i+1):0)),0);
function hud(t){if(t=='bg'&&window.BGX)return BGX.hud();if(t=='aj'&&window.AJX)return AJX.hud();const g=partida(t),J=JG3.J();if(!g||!J)return '';const mi=g.p.indexOf(J.me),op=g.p[1-mi],nm=k=>{const p=J.pl.find(p=>p.k===k);return es(p?p.n:'Alguien')};
 const my=g.st=='play'&&g.turn==mi,a=(o,x)=>`JG3.a('${t}','${o}'${x!=null?','+x:''})`;let turno,b='';
 if(g.st=='play'){const dc=t=='bg'?dados(g):'';
  turno=my?`${chip(t,mi)} Tu turno${dc?' · '+dc:''}`:`${chip(t,1-mi)} ${nm(op)}${dc?' · '+dc:''}`;
  if(t=='bg'&&my&&!g.mv.length)b+=`<button class="ui-btn go" onclick="${a('pass')}">Pasar turno</button>`;
  b+=`<button class="ui-btn ghost" onclick="if(confirm('¿Rendirte?'))${a('end')}">Rendirse</button>`}
 else{const gx=t=='bg'&&!g.why&&g.x>1?(g.x==3?' · backgammon':' · gammon'):'';turno=g.w==2?'Empate':g.w==mi?`<b>Ganaste${gx}</b>`:`Ganó ${nm(op)}${gx}`;
  b=`<button class="ui-btn" onclick="${a('inv',op)}">Revancha</button><button class="ui-btn sec" onclick="JGM.salir('${t}')">Salir</button>`}
 const mar=t=='bg'?`<span class="ui-pill bj-f"><small>Fuera</small><b>${g.off[mi]} · ${g.off[1-mi]}</b></span><span class="ui-pill bj-f"><small>Faltan</small><b>${pip(g,mi)} · ${pip(g,1-mi)}</b></span>`:'';
 const ya=document.querySelector('.jgm-top')?' ya':'',e=JG3.err();if(e&&e!==errV){errV=e;errT=performance.now()}
 return `<div class="ui bj-top jgm-top${ya}">${mar}<span class="ui-pill gj-turn${my?' me':''}"><span>${turno}</span></span>
  <button class="ui-rb" onclick="JGM.salir('${t}')" title="Levantarse" aria-label="Levantarse">${I('salir')}</button></div>
  ${e?GHUD.toast(es(e),performance.now()-errT,1):''}
  <div class="ui bj-bar jgm-bar${ya}" role="group" aria-label="Jugadas"><div class="bj-bb">${b}</div></div>`}
// Levantarse: a media partida pregunta si te rindes; terminada, cierra
// ya: ya se preguntó (Backgammon pregunta en su propia tarjeta)
function salir(t,ya){const g=partida(t);if(g&&g.st=='play'){if(!ya&&!confirm('¿Te levantas? Cuenta como rendirte.'))return;JG3.a(t,'end')}else if(g)JG3.a(t,'end');if(t=='bg'&&window.BGX)BGX.limpia();if(t=='aj'&&window.AJX)AJX.limpia();JG3.close()}
// cámara: del lado de tu silla mirando el tablero; se mezcla desde donde estaba
function paso(now,fl){const t=['c4','bg','aj'].find(on)||null,H=window.CASA3D,C=H&&H.cam&&H.cam();
 document.documentElement.classList.toggle('jgsit',!!t);
 if(t!==cur){cur=t;p0=null;ancla=null;}
 if(!t||!C)return;const yo=H.yo&&H.yo();if(yo){if(ancla&&Math.hypot(yo.x-ancla.ux,yo.z-ancla.uz)>1)ancla=null;   // un salto (te llevaron a tu lado): se vuelve a anclar
  if(!ancla)ancla={x:yo.x,z:yo.z};ancla.ux=yo.x;ancla.uz=yo.z;if(Math.hypot(yo.x-ancla.x,yo.z-ancla.z)>LEJOS){JG3.close();return}}
 const P=JG3.P[t],K=CAM[t],g=partida(t),J=JG3.J(),lado=g&&J&&(t=='bg'&&g.p.indexOf(J.me)==1||t=='aj'&&g.p.indexOf(J.me)!==g.wi)?-1:1;
 if(!p0){p0=C.position.clone();q0=C.quaternion.clone();t0=now}const k=ease(Math.min(1,(now-t0)/BLEND));
 // Backgammon: la toma que deja ver el tablero entero entre la interfaz de arriba y la de abajo (c_bg3d.js)
 if(t=='aj'&&window.AJ3&&AJ3.on()){const m=AJ3.toma(C,innerWidth,innerHeight,lado);C.position.lerpVectors(p0,m.pos,k);C.quaternion.slerpQuaternions(q0,m.q,k);C.updateMatrixWorld();return}
 if(t=='bg'&&window.BG3&&BG3.on()){const m=BG3.toma(C,innerWidth,innerHeight,lado);C.position.lerpVectors(p0,m.pos,k);C.quaternion.slerpQuaternions(q0,m.q,k);C.updateMatrixWorld();return}
 const to=new THREE.Vector3(P.x,K.y+K.alto,P.z+lado*K.atras),mira=new THREE.Vector3(P.x,K.y,P.z),M=MC||(MC=new THREE.PerspectiveCamera());M.position.copy(to);M.lookAt(mira);
 C.position.lerpVectors(p0,to,k);C.quaternion.slerpQuaternions(q0,M.quaternion,k);
 C.updateMatrixWorld()}
window.JGM={on,hud,paso,salir};
})();
