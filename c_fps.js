// FPS: limita los cuadros por segundo para ahorrar batería y mide el costo de dibujar.
// Envuelve requestAnimationFrame: en PC sin tope con actividad del jugador; en pantalla táctil 60 mientras tocas; sin tocar nada por 4 s, 30.
// FPS.modo('auto'|'max') (se guarda). Medidor: F4, ?fps en la dirección o FPS.ver(true).
(function(){
const nRAF=window.requestAnimationFrame.bind(window),nCAF=window.cancelAnimationFrame.bind(window);
const mob=matchMedia('(pointer:coarse)').matches,IDLE=4000;
let modo='auto';try{modo=localStorage.getItem('fps_modo')||'auto'}catch(e){}
let cola=new Map(),sig=1,pend=0,ultIn=performance.now(),vivoT=0;   // vivoT: una escena animada pide ritmo activo sin que nadie toque (FPS.vivo)
const toque=()=>{ultIn=performance.now()};
['pointerdown','pointermove','keydown','wheel','touchstart'].forEach(e=>addEventListener(e,toque,{passive:true,capture:true}));
function tope(t){if(modo==='max')return 0;const act=t-ultIn<IDLE||t<vivoT||!!document.pointerLockElement;return act?(mob?1000/60:0):1000/30}   // celular: 60 mientras tocas (tope 60 aunque la pantalla sea de 120), 30 en reposo
// medidor
let ver=false,box=null,nCu=0,tCpu=0,t1=0,luces=0,tLuz=0,ren=null;
let est=1000/60,acc=0,tN=0,tEj=0,mAct=1000/60,nAct=0;   // mAct: promedio de los cuadros con jugador activo (FPS.lento)   // tope por refrescos de pantalla (cada 2 a 60 Hz): parejo aunque las marcas de tiempo bailen
// ritmo parejo: si los cuadros no caben en un refresco (PC de 144 Hz con cuadros de 9 ms, celular de 120 Hz a 60 con cuadros de 18 ms) quedan
// alternados 1-2 o 2-3 refrescos y la cámara da tirones aunque el medidor marque muchos FPS. div = refrescos por cuadro mientras juegas: sube
// cuando 5 de 40 cuadros llegan tarde y cada 6 s (más si falla) prueba bajar uno. Nunca menos de 30 FPS. est solo aprende de cuadros a tiempo.
let div=1,vN=0,vMal=0,tDiv=0,esp=6000,prb=0,up=0;
function ritmo(t,want){const de=t-tEj;if(!tEj||de>250){vN=vMal=0;return}vN++;if(de>(want+.5)*est)vMal++;if(vN<40&&!(prb&&vMal>=4))return;
 const tope30=Math.max(1,Math.floor(1000/30/est+.2));
 if(vMal>=(prb?4:5)&&want<tope30){div=want+1;tDiv=t;if(prb)esp=Math.min(60000,esp*2);prb=0}
 else if(!vMal&&div>1&&t-tDiv>esp){div--;tDiv=t;prb=1}else if(prb&&vMal<2)prb=0;
 vN=vMal=0}
function tick(t){pend=0;const d=tN?t-tN:est;tN=t;if(d>4&&d<40){if(d<est*1.4){est+=(d-est)*.1;up=0}else if(++up>40){est=d;up=0}}
 const iv=tope(t),act=iv<=1000/60+1,base=iv?Math.max(1,Math.round(iv/est)):1,want=act&&modo!=='max'?Math.max(base,div):base;
 if(want>1){acc+=Math.max(1,Math.round(d/est));if(acc<want){pend=nRAF(tick);return}acc=0}
 if(act&&modo!=='max')ritmo(t,want);else vN=vMal=0;
 if(act&&tEj&&t-tEj<250){mAct+=(t-tEj-mAct)*.02;nAct++}tEj=t;
 const q=cola;cola=new Map();const c0=ver?performance.now():0;
 if(ver){ren=window.CASA3D&&CASA3D.R&&CASA3D.R();if(ren){ren.info.autoReset=false;ren.info.reset()}}
 q.forEach(f=>{try{f(t)}catch(e){console.error(e)}});
 if(ver)med(t,performance.now()-c0);
 if(cola.size&&!pend)pend=nRAF(tick)}
window.requestAnimationFrame=function(f){const id=sig++;cola.set(id,f);if(!pend)pend=nRAF(tick);return id};
window.cancelAnimationFrame=function(id){cola.delete(id)};
function med(t,cpu){nCu++;tCpu+=cpu;if(t-t1<1000)return;
 const fps=nCu*1000/(t-t1),ms=tCpu/nCu;nCu=0;tCpu=0;t1=t;
 if(t-tLuz>3000&&window.CASA3D&&CASA3D.sc){tLuz=t;luces=0;let s=0;const sc=CASA3D.sc();sc&&sc.traverse(o=>{if(o.isLight&&o.visible&&o.intensity>0){luces++;if(o.castShadow)s++}});luces+=' ('+s+' con sombra)'}
 const i=ren&&ren.info,cv=ren&&ren.domElement;
 box.textContent=[
  'FPS '+fps.toFixed(0)+(div>1?' (1 de '+div+')':'')+'  JS '+ms.toFixed(1)+' ms  '+(modo==='max'?'sin tope':(t-ultIn<IDLE?'activo':'en reposo')),
  i?'Dibujos '+i.render.calls+'  Triángulos '+(i.render.triangles/1000).toFixed(0)+'k':'',
  i?'Geometrías '+i.memory.geometries+'  Texturas '+i.memory.textures+'  Shaders '+(i.programs?i.programs.length:0):'',
  'Luces '+luces,
  cv?'Lienzo '+cv.width+'x'+cv.height+'  densidad '+ren.getPixelRatio().toFixed(2)+(ren.shadowMap.enabled?'  sombras':''):'',
  window.CASA3D&&CASA3D.piso?'Piso '+CASA3D.piso():''
 ].filter(Boolean).join('\n')}
function setVer(v){ver=!!v;if(ver&&!box){box=document.createElement('pre');box.style.cssText='position:fixed;left:8px;bottom:8px;z-index:99999;margin:0;padding:6px 8px;font:11px/1.35 ui-monospace,monospace;color:#fff;background:rgba(0,0,0,.65);border-radius:6px;pointer-events:none;white-space:pre';document.body.appendChild(box);t1=performance.now();nCu=0;tCpu=0;tLuz=0}
 if(box)box.style.display=ver?'block':'none';if(!ver&&ren)ren.info.autoReset=true}
addEventListener('keydown',e=>{if(e.key==='F4'){e.preventDefault();setVer(!ver)}});
if(/[?&]fps\b/.test(location.search))addEventListener('DOMContentLoaded',()=>setVer(true));
window.FPS={modo(m){if(m){modo=m;try{localStorage.setItem('fps_modo',m)}catch(e){}}return modo},ver:setVer,
 lento(f){return nAct>90&&1000/mAct<(f||50)},   // cuadros activos promedian menos de f FPS (Ultra de Colonos baja a Alto)
 lentoCero(){nAct=0;mAct=1000/60},
 ritmo:()=>({hz:+(1000/est).toFixed(0),div}),
 vivo:ms=>{vivoT=Math.max(vivoT,performance.now()+(ms||500))},   // animación que se mira sin tocar (intro, creador): 60 como al tocar; no cuenta como toque para quieto()
 quieto:ms=>performance.now()-ultIn>(ms||1500)};   // nadie toca desde hace ms: para trabajo pesado que puede esperar
})();
