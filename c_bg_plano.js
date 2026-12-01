// c_bg_plano.js — BGL: el Backgammon desde el Plano 2D (modo ligero, sin casa 3D). El plano (c_plano2d.js) lo abre con BGL.abre()
// al tocar "Ir a la mesa". Habla con POST /casa como c_casino2d.js (piso '2d': nadie lo ve caminar; b.jg con JG3.out) y usa lo mismo
// que en la casa: JG3 (estado y ventanita para retar), BGX (interfaz) y BG2 (el tablero 2D; aquí siempre en 2D).
// Envuelve home() mientras está abierto. Al cerrar la ventanita o levantarte vuelves al plano.
(function(){
let g=false,tm=0,busy=false,raf=0,hk='';
const ok=()=>!!(window.JG3&&window.BGX&&window.BG2&&window.CASA3D&&CASA3D.myId);
const tres=()=>window.CASA3D&&CASA3D.on&&CASA3D.on();
const rr=()=>{if(typeof render=='function')render()};
const partida=()=>{const G=JG3.mine('bg');return G&&(G.st=='play'||G.st=='end')?G:null};
async function tick(f){if(!f&&(!g||busy))return;if(tres())return cierra();busy=true;
 const b={id:CASA3D.myId(),name:(typeof pname=='string'&&pname.trim())||'Jugador',av:window.AV&&AV.mio?AV.mio():'',x:0,z:0,yaw:0,w:0,f:'2d'};
 const j=JG3.out();if(j)b.jg=j;
 try{const d=await api('casa',b);if(g&&JG3.sync(d.jg,d.jerr))rr()}catch(e){}
 busy=false}
// cada cuadro: el tablero 2D entra o sale, y si cerraste la ventanita sin partida, de vuelta al plano
function cuadro(now){raf=0;if(!g)return;BG2.paso(now);const k=(JG3.abierto()||'')+'|'+!!partida();if(k!==hk){hk=k;rr()}
 if(!JG3.abierto()){cierra();return}   // cerraste la ventanita o te levantaste
 raf=requestAnimationFrame(cuadro)}
function pagina(){document.documentElement.classList.add('lbon','bglon');
 if(!JG3.J())return `<div class="ui lb bgl"></div>${window.LOBBY&&LOBBY.carga?LOBBY.carga('Abriendo la mesa'):''}`;
 return `<div class="ui lb bgl"></div>${partida()?BGX.hud():JG3.hud(false)}`}
function abre(){if(!ok()||g)return;envuelve();g=true;hk='';JG3.open('bg');clearInterval(tm);tm=setInterval(tick,450);tick();if(!raf)raf=requestAnimationFrame(cuadro);rr()}
// sales: a media partida ya preguntó BGX (cuenta como rendirte)
async function cierra(){if(!g)return;g=false;clearInterval(tm);if(raf)cancelAnimationFrame(raf);raf=0;JG3.close(1);BG2.paso(performance.now());
 // manda lo que quedó (rendirse, salir)
 document.documentElement.classList.remove('bglon');rr();await tick(1)}
window.BGL={abre,cierra,ok:()=>ok()&&!tres(),on:()=>g};
// home() se envuelve al abrir (otros módulos la reemplazan después de cargar este)
function envuelve(){if(window.home&&window.home._bgl)return;const h0=window.home,f=function(){return g?pagina():h0.apply(this,arguments)};f._bgl=1;window.home=f}
})();
