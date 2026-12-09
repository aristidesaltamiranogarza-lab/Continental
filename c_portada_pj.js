// c_portada_pj.js — PPJ: en la portada, tu personaje grande frente a la fachada: entra, saluda (clip de AVG) y al tocarlo asiente y abre
// Mi personaje (reemplaza a la flechita "Cambia tu personaje"). Espera a que acaben la intro, el creador y BQUE. PPJ.pon(el) lo llama
// c_portada.js al armar la portada; PPJ.cambia() repinta con tu código nuevo (PTDA.yo). Se apaga solo cuando la portada se va.
(function(){
const css=document.createElement('style');css.textContent=`
#port .ppj{position:absolute;z-index:3;cursor:pointer;background:none;border:0;padding:0;margin:0;opacity:0;transform:translateY(24px);transition:opacity .6s,transform .8s cubic-bezier(.3,1.4,.5,1);-webkit-tap-highlight-color:transparent;touch-action:manipulation}
#port .ppj.ve{opacity:1;transform:none}#port .ppj.va{opacity:0;transform:translateY(16px);transition-duration:.35s}
#port .ppj canvas{position:relative;width:100%;height:100%;display:block}
#port .ppj::after{content:'';position:absolute;left:22%;right:22%;bottom:1%;height:7%;border-radius:50%;background:radial-gradient(closest-side,rgba(10,6,14,.55),transparent);z-index:-1}
#port .ppj:focus-visible{outline:2px solid var(--ui-accent);outline-offset:4px;border-radius:16px}
@media (prefers-reduced-motion:reduce){#port .ppj{transition:opacity .3s}}`;
document.head.appendChild(css);
let S=null;
const ALT=2.82;
function listo(el){return el.isConnected&&!(window.BCREA&&BCREA.abierto())&&!(window.BQUE&&BQUE.abierto())&&!(window.MIPJ&&MIPJ.abierto())&&(!el.classList.contains('bi1')||el.classList.contains('bi-cierra'))}
// lugar: de pie en primer plano, a la izquierda de la fachada (lejos de las opciones), los pies en la orilla de abajo
function lugar(){const f=S.el.querySelector('.pt-fach'),b=f?f.getBoundingClientRect():{left:0,width:innerWidth*.5,bottom:innerHeight,height:innerHeight*.3},P=S.el.getBoundingClientRect();
 const H=Math.round(Math.max(150,Math.min(innerHeight*.4,b.height*1.12,360))),W=Math.round(H*.8),x=Math.min(P.width-W-8,Math.max(8,b.left+b.width*.15-W/2)),y=Math.min(P.height,b.bottom)-H-4;
 S.box.style.cssText=`left:${x-P.left}px;top:${y-P.top}px;width:${W}px;height:${H}px`;return [W,H]}
function arma(){const T=THREE,box=document.createElement('button');box.type='button';box.className='ppj';box.setAttribute('aria-label','Mi personaje');
 box.innerHTML='<canvas></canvas>';S.el.appendChild(box);S.box=box;const cv=box.firstChild;
 const ren=new T.WebGLRenderer({canvas:cv,antialias:true,alpha:true});ren.setPixelRatio(Math.min(1.25,devicePixelRatio||1));if('outputColorSpace' in ren)ren.outputColorSpace=T.SRGBColorSpace;
 const esc=new T.Scene(),cam=new T.PerspectiveCamera(24,.8,.1,40);const N=!window.UI||!UI.noche||UI.noche();esc.add(new T.HemisphereLight(N?0xb9a8d6:0xfff4e6,N?0x3a2630:0x6b4a35,N?1.15:1.6));const d=new T.DirectionalLight(0xffd9a0,1.9);d.position.set(3,3,4);esc.add(d);const rim=new T.DirectionalLight(0x9db4ff,1.1);rim.position.set(-4,3,-3);esc.add(rim);   // noche: luz de farol de un lado, luna atrás
 S.ren=ren;S.esc=esc;S.cam=cam;S.t=0;
 box.onclick=()=>{const p=S&&S.p;if(p&&window.AVG)AVG.pon(p,'Asiente',{hasta:1.1,fade:.15});if(p&&AV.cara)AV.cara(p,{emo:'feliz',ms:900});setTimeout(()=>{if(window.MIPJ&&!MIPJ.abierto())MIPJ.abrir()},280)};
 carga();
 const cuadro=t=>{if(!S||S.ren!==ren)return;S.raf=requestAnimationFrame(cuadro);
  if(!S.el.isConnected)return apaga();
  // el menú de Mi personaje abierto: se esconde (lo ves allá) y vuelve al cerrarse con tu código nuevo
  const oc=window.MIPJ&&MIPJ.abierto();box.classList.toggle('va',!!oc);if(oc)return;if(AV.mio()!==S.cod)carga();
  if(t-S.t<32)return;S.t=t;   // ~30 cuadros: está casi quieto
  const [W,H]=lugar();if(cv.width!==Math.round(W*ren.getPixelRatio())){ren.setSize(W,H,false);cam.aspect=W/H;cam.updateProjectionMatrix()}
  const dist=ALT*.56/Math.tan(cam.fov*Math.PI/360);cam.position.set(0,ALT*.5,dist);cam.lookAt(0,ALT*.5,0);
  ren.render(esc,cam)};S.raf=requestAnimationFrame(cuadro)}
function carga(){const cod=AV.mio(),viejo=S.p;S.cod=cod;
 AV.crear(cod).then(p=>{if(!S||S.cod!==cod)return AV.quita(p);if(viejo){S.esc.remove(viejo);AV.quita(viejo)}S.p=p;p.rotation.y=.35;S.esc.add(p);AV.pose(p,'Reposo',0);
  if(AV.cara)AV.cara(p,{mira:S.cam,cam:S.cam});requestAnimationFrame(()=>S&&S.box.classList.add('ve'));
  if(window.AVG)AVG.carga().then(()=>{if(!S||S.p!==p)return;AVG.fondo(p,'Espera',{fade:.4});setTimeout(()=>{if(S&&S.p===p){AVG.pon(p,'Saluda',{desde:.2,fade:.3});if(AV.cara)AV.cara(p,{emo:'feliz',ms:1500})}},450)})})
 .catch(e=>console.warn('[PPJ]',e))}
function apaga(){if(!S)return;cancelAnimationFrame(S.raf);clearInterval(S.esp);if(S.p){if(window.AVG){AVG.fondo(S.p,null);AVG.pon(S.p,null)}AV.quita(S.p)}
 if(S.ren){S.ren.dispose();S.ren.forceContextLoss&&S.ren.forceContextLoss()}if(S.box)S.box.remove();S=null}
function pon(el){apaga();S={el};   // THREE y AV cargan después de la portada
 S.esp=setInterval(()=>{if(!S)return;if(!el.isConnected)return apaga();if(window.THREE&&window.AV&&AV.mio&&listo(el)){clearInterval(S.esp);S.esp=0;arma()}},400)}
function cambia(){if(S&&S.ren&&AV.mio()!==S.cod)carga()}
window.PPJ={pon,cambia,apaga};
})();
