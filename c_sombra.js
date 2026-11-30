// c_sombra.js — SOMB: la sombra se vuelve a pintar solo cuando algo que la proyecta se movió (como las sombras "estáticas" de los motores).
// Los juegos de mesa la pintaban en cada cuadro (cientos de llamadas de dibujo: la mitad del costo de su escena). Tras dibujar se saca una
// firma barata (matrices de lo que proyecta sombra, de sus luces y de los huesos de los personajes); si cambió, el siguiente cuadro la pinta.
// Los huesos (los personajes respiran todo el tiempo) van a 30/s en PC y 20/s en celular: no se distingue. Cada 2 s una de repaso por si algo
// cambió sin moverse (material, morph). Uso: SOMB.antes(R,SC) justo antes de R.render(SC,…) y SOMB.despues(R,SC) después de la última pasada.
// ?nosomb lo apaga.
(function(){
const off=/[?&]nosomb\b/.test(location.search),HB=matchMedia('(pointer:coarse)').matches?50:33,REP=2000;
const E=new WeakMap();let fr=0;
function firma(SC){let a=0,b=0,n=0;fr++;
 SC.traverseVisible(o=>{
  if(o.isLight){if(!o.castShadow)return;const m=o.matrixWorld.elements;a+=m[12]*1.1+m[13]*1.3+m[14]*1.7;if(o.target){const t=o.target.matrixWorld.elements;a+=t[12]*.7+t[13]*.9+t[14]*1.9}return}
  if(!o.castShadow||!(o.isMesh||o.isPoints||o.isLine))return;n++;const m=o.matrixWorld.elements,w=n%7+1;let s=0;for(let i=0;i<16;i++)s+=m[i]*(i+1);a+=s*w;
  if(o.isInstancedMesh)a+=o.count*.7+o.instanceMatrix.version*.013;
  const k=o.isSkinnedMesh&&o.skeleton;if(k&&k._sf!==fr){k._sf=fr;const B=k.bones;for(let j=0;j<B.length;j++){const q=B[j].matrixWorld.elements;b+=(q[12]*1.3+q[13]*1.7+q[14]*2.3+q[0]+q[5]*1.1+q[10]*1.2)*(j%5+1)}}});
 return [a+n*.001,b]}
function antes(R,SC){if(off||!R||!SC)return;let e=E.get(SC);if(!e)E.set(SC,e={a:NaN,b:NaN,pa:true,pb:true,t:-1e9,au:true,hecho:false});
 const now=performance.now();e.au=R.shadowMap.autoUpdate;R.shadowMap.autoUpdate=false;
 e.hecho=e.pa||(e.pb&&now-e.t>=HB)||now-e.t>=REP;if(e.hecho)R.shadowMap.needsUpdate=true}
function despues(R,SC){if(off||!R||!SC)return;const e=E.get(SC);if(!e)return;R.shadowMap.autoUpdate=e.au;R.shadowMap.needsUpdate=false;const [a,b]=firma(SC);
 if(e.hecho){e.a=a;e.b=b;e.pa=e.pb=false;e.t=performance.now()}else{if(a!==e.a)e.pa=true;if(b!==e.b)e.pb=true}}
// forzar (p. ej. cambió la calidad o el tamaño del mapa de sombra)
function toca(SC){const e=E.get(SC);if(e)e.pa=true}
window.SOMB={antes,despues,toca};
})();
