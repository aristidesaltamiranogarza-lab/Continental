// c_aj_plano.js — AJL: el ajedrez desde el Plano 2D (modo ligero, sin casa 3D). El plano (c_plano2d.js) lo abre con AJL.abre()
// al tocar "Ir a la mesa". Habla con POST /casa como c_bg_plano.js (piso '2d': nadie lo ve caminar; b.jg con JG3.out) y usa lo mismo
// que en la casa: JG3 (estado y ventanita para retar), AJX (interfaz) y AJ2 (el tablero 2D; aquí siempre en 2D).
// Envuelve home() mientras está abierto. Al cerrar la ventanita o levantarte vuelves al plano.
(function(){
let g=false,tm=0,busy=false,raf=0,hk='';
const ok=()=>!!(window.JG3&&window.AJX&&window.AJ2&&window.CASA3D&&CASA3D.myId);
const tres=()=>window.CASA3D&&CASA3D.on&&CASA3D.on();
const rr=()=>{if(typeof render=='function')render()};
const partida=()=>{const G=JG3.mine('aj');return G&&(G.st=='play'||G.st=='end')?G:null};
async function tick(f){if(!f&&(!g||busy))return;if(tres())return cierra();busy=true;
 const b={id:CASA3D.myId(),name:(typeof pname=='string'&&pname.trim())||'Jugador',av:window.AV&&AV.mio?AV.mio():'',x:0,z:0,yaw:0,w:0,f:'2d'};
 const j=JG3.out();if(j)b.jg=j;
 try{const d=await api('casa',b);if(g&&JG3.sync(d.jg,d.jerr))rr()}catch(e){}
 busy=false}
function cuadro(now){raf=0;if(!g)return;AJ2.paso(now);const k=(JG3.abierto()||'')+'|'+!!partida();if(k!==hk){hk=k;rr()}
 if(!JG3.abierto()){cierra();return}
 raf=requestAnimationFrame(cuadro)}
function pagina(){document.documentElement.classList.add('lbon','ajlon');
 if(!JG3.J())return `<div class="ui lb ajl"></div>${window.LOBBY&&LOBBY.carga?LOBBY.carga('Abriendo la mesa'):''}`;
 return `<div class="ui lb ajl"></div>${partida()?AJX.hud():JG3.hud(false)}`}
function abre(){if(!ok()||g)return;envuelve();g=true;hk='';JG3.open('aj');clearInterval(tm);tm=setInterval(tick,450);tick();if(!raf)raf=requestAnimationFrame(cuadro);rr()}
async function cierra(){if(!g)return;g=false;clearInterval(tm);if(raf)cancelAnimationFrame(raf);raf=0;JG3.close(1);AJ2.paso(performance.now());
 document.documentElement.classList.remove('ajlon');rr();await tick(1)}
window.AJL={abre,cierra,ok:()=>ok()&&!tres(),on:()=>g};
function envuelve(){if(window.home&&window.home._ajl)return;const h0=window.home,f=function(){return g?pagina():h0.apply(this,arguments)};f._ajl=1;window.home=f}
})();
