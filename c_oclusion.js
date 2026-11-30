// c_oclusion.js — OCL: culling por oclusión de lo de afuera (cielo y barrio) detrás de una mesa de juego (CASA3D.fondo).
// Desde la mesa casi nunca se ve afuera, pero se dibujaba completo cada cuadro (~1.6 ms de GPU en PC, varias veces más en celular).
// Tras dibujar la casa (con la profundidad de afuera ya borrada) se pregunta a la GPU si un rectángulo de pantalla completa pegado al
// fondo pasa por algún píxel: solo pasa por los huecos (ventanas, patio). 3 respuestas seguidas en cero → afuera no se dibuja hasta
// que vuelva a asomar algo (se sigue preguntando cada cuadro: reaparece al siguiente). ?noocl lo apaga.
(function(){
if(typeof THREE==='undefined')return;
const off=/[?&]noocl\b/.test(location.search);
let gl=null,q=null,vis=true,cero=0,S=null,CAM=null,mal=false;
function init(R){gl=R.getContext();if(typeof WebGL2RenderingContext==='undefined'||!(gl instanceof WebGL2RenderingContext))return !(mal=true);
 S=new THREE.Scene();CAM=new THREE.Camera();const m=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({vertexShader:'void main(){gl_Position=vec4(position.xy,.9999,1.);}',
  fragmentShader:'void main(){gl_FragColor=vec4(0.);}',depthWrite:false,depthTest:true,colorWrite:false}));m.frustumCulled=false;S.add(m);return true}
// ¿dibujar afuera este cuadro?
function ve(){return off||mal||vis}
// después de dibujar la casa; ok=false si la profundidad de afuera no se borró (cámara fuera de la casa): entonces no se puede saber
function prueba(R,ok){if(off||mal)return;if(!ok){vis=true;cero=0;return}if(!gl&&!init(R))return;
 if(q){if(!gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE))return;const n=gl.getQueryParameter(q,gl.QUERY_RESULT);gl.deleteQuery(q);q=null;if(n){vis=true;cero=0}else if(++cero>=3)vis=false}
 const ac=R.autoClear,sa=R.shadowMap.autoUpdate,sn=R.shadowMap.needsUpdate;R.autoClear=false;R.shadowMap.autoUpdate=false;
 q=gl.createQuery();gl.beginQuery(gl.ANY_SAMPLES_PASSED_CONSERVATIVE,q);R.render(S,CAM);gl.endQuery(gl.ANY_SAMPLES_PASSED_CONSERVATIVE);
 R.autoClear=ac;R.shadowMap.autoUpdate=sa;R.shadowMap.needsUpdate=sn}
// al salir de la mesa: la próxima vez empieza dibujando afuera
function suelta(){vis=true;cero=0;if(q&&gl){gl.deleteQuery(q);q=null}}
window.OCL={ve,prueba,suelta};
})();
