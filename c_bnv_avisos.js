// c_bnv_avisos.js — BAVI: los primeros avisos en la casa 3D, uno a la vez, que se van al hacerlos: "Tú estás aquí" (sobre tu personaje,
// se va al caminar), "Toca una mesa" (la mesa más cercana en pantalla, se va al abrir una) e "Invita aquí" (el botón de gente, se va al
// tocarlo). Tocar el aviso también lo quita. Cada uno se guarda hecho (bav_<k>); BAVI.reset() los vuelve a poner.
(function(){
const css=document.createElement('style');css.textContent=`
.bav{position:fixed;left:0;top:0;z-index:60;pointer-events:auto;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:2px;translate:-50% -100%;transition:opacity .3s;-webkit-tap-highlight-color:transparent}
.bav.ar{translate:-50% 0;flex-direction:column-reverse}
.bav b{padding:7px 14px;border-radius:999px;background:var(--ui-accent);color:var(--ui-on);font:800 14px/1.2 var(--ui-font);white-space:nowrap;box-shadow:var(--ui-shadow);animation:bavIn .55s cubic-bezier(.3,1.6,.5,1) both}
.bav i{width:0;height:0;border:8px solid transparent;border-top-color:var(--ui-accent);border-bottom:0;animation:bavBob 1.1s .6s ease-in-out infinite}
.bav.ar i{border-top:0;border-bottom:8px solid var(--ui-accent)}
.bav.va{opacity:0}.bav.va b{animation:bavOut .3s ease-in both}
@keyframes bavIn{from{opacity:0;transform:scale(.4) translateY(10px)}}@keyframes bavOut{to{opacity:0;transform:scale(.7)}}
@keyframes bavBob{50%{transform:translateY(4px)}}.bav.ar i{animation-name:bavBobA}@keyframes bavBobA{50%{transform:translateY(-4px)}}
@media (prefers-reduced-motion:reduce){.bav b,.bav i{animation:none}}`;
document.head.appendChild(css);
const ls={get:k=>{try{return localStorage.getItem(k)}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}}};
const MESAS=['continental','uno','monopolydeal','merida','colonos','ruleta'];
const v3=()=>new THREE.Vector3();
// pantalla(x,y,z): punto del mundo en px de la ventana (null si queda detrás o fuera)
function pantalla(x,y,z){const C=CASA3D,cam=C.cam(),R=C.R&&C.R();if(!cam||!R)return null;const v=v3().set(x,y,z).project(cam);if(v.z>1)return null;
 const b=R.domElement.getBoundingClientRect(),px=b.left+(v.x+1)/2*b.width,py=b.top+(1-v.y)/2*b.height;
 return px<16||px>innerWidth-16||py<40||py>innerHeight-10?null:[px,py]}
let p0=null;
const AVISOS=[
 {k:'yo',tx:'Tú estás aquí',ini:()=>{const y=CASA3D.yo();p0=y?{x:y.x,z:y.z}:null},
  donde:()=>{const y=CASA3D.yo();return y&&pantalla(y.x,(y.y||0)+2.55,y.z)},
  hecho:()=>{const y=CASA3D.yo();return y&&p0&&Math.hypot(y.x-p0.x,y.z-p0.z)>1.5}},
 {k:'mesa',tx:'Toca una mesa',
  donde:()=>{const y=CASA3D.yo();let m=null,d=1e9;for(const g of MESAS){const a=CASA3D.ancla&&CASA3D.ancla(g);if(!a)continue;const s=pantalla(a.x,a.y+.25,a.z);if(!s)continue;const e=y?Math.hypot(a.x-y.x,a.z-y.z):0;if(e<d){d=e;m=s}}return m},
  hecho:()=>window.CMESA&&CMESA.abierta&&CMESA.abierta()},
 {k:'inv',tx:'Invita aquí',arriba:true,
  donde:()=>{const b=document.querySelector('.gen-b');if(!b||!b.offsetParent)return null;const r=b.getBoundingClientRect();return [r.left+r.width/2,r.bottom+4]},
  hecho:()=>toco}];
let toco=false,cur=null,el=null,raf=0,espera=0;
addEventListener('click',e=>{if(e.target.closest&&e.target.closest('.gen-b'))toco=true},true);
let cuT=0;   // la cortina de carga (c_cortina.js): nada hasta 1.5 s después de que se va
const cortina=()=>{const c=document.getElementById('cort'),n=performance.now();if(c&&c.classList.contains('on'))cuT=n;return n-cuT<1500};
const libre=()=>!cortina()&&window.CASA3D&&CASA3D.on&&CASA3D.on()&&CASA3D.yo&&CASA3D.yo()&&!document.getElementById('port')&&!(window.BQUE&&BQUE.abierto())&&!(window.BCREA&&BCREA.abierto())&&!(window.MIPJ&&MIPJ.abierto());
const falta=()=>AVISOS.find(a=>!ls.get('bav_'+a.k));
function quita(hecho){if(!cur)return;if(hecho)ls.set('bav_'+cur.k,'1');const e=el;el=null;cur=null;if(e){e.classList.add('va');setTimeout(()=>e.remove(),320)}espera=performance.now()+1400}
function muestra(a){cur=a;if(a.ini)a.ini();el=document.createElement('div');el.className='bav'+(a.arriba?' ar':'');el.setAttribute('role','status');el.innerHTML=`<b>${a.tx}</b><i></i>`;
 el.style.opacity='0';el.onclick=()=>quita(true);document.body.appendChild(el)}
function cuadro(){raf=requestAnimationFrame(cuadro);if(!window.THREE)return;
 if(!cur){if(performance.now()<espera||!libre())return;const a=falta();if(!a){cancelAnimationFrame(raf);raf=0;return}if(a.k==='mesa'&&a.hecho()){ls.set('bav_mesa','1');return}muestra(a);return}
 if(cur.hecho()){quita(true);return}
 const s=libre()&&!(cur.k!=='mesa'&&window.CMESA&&CMESA.abierta&&CMESA.abierta())?cur.donde():null;
 if(!s){el.style.opacity='0';el.style.pointerEvents='none';return}
 el.style.opacity='';el.style.pointerEvents='';el.style.transform=`translate(${s[0].toFixed(1)}px,${s[1].toFixed(1)}px)`}
function arranca(){if(!raf&&falta())raf=requestAnimationFrame(cuadro)}
window.BAVI={arranca,reset(){AVISOS.forEach(a=>{try{localStorage.removeItem('bav_'+a.k)}catch(e){}});toco=false;arranca()}};
if(/[?&]avisos/.test(location.search))AVISOS.forEach(a=>{try{localStorage.removeItem('bav_'+a.k)}catch(e){}});   // ?avisos: los vuelve a poner
if(document.readyState==='loading')addEventListener('DOMContentLoaded',arranca);else arranca();
})();
