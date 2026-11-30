// c_toque.js — TOQ: dónde iba el dedo a la hora de cada cuadro.
// El celular entrega los toques a su ritmo (en pantallas de 120 Hz, a destiempo de los cuadros): si el tablero se mueve al llegar cada toque,
// un cuadro avanza doble y otro nada (tirones aunque haya 60 FPS). Aquí se guarda cada toque con su hora y en cada cuadro se interpola
// la posición de hace RET ms: el tablero avanza parejo. TOQ.pon(e) en pointerdown/move; TOQ.en(id,t) → {x,y}; TOQ.falta(t): aún hay
// toques por alcanzar (pedir otro cuadro); TOQ.fin(id) el último real; TOQ.quita(id) al soltar.
(function(){
const S=new Map(),RET=12,MAX=16;
const hora=e=>{const n=performance.now(),t=e.timeStamp;return t>0&&Math.abs(n-t)<400?t:n};
function pon(e){let L=S.get(e.pointerId);if(!L)S.set(e.pointerId,L=[]);
 let es=null;try{es=e.getCoalescedEvents&&e.getCoalescedEvents()}catch(_){}
 (es&&es.length?es:[e]).forEach(c=>{const t=hora(c),u=L[L.length-1];if(u&&t<=u.t){u.x=c.clientX;u.y=c.clientY;return}L.push({t,x:c.clientX,y:c.clientY})});
 if(L.length>MAX)L.splice(0,L.length-MAX)}
function en(id,t){const L=S.get(id);if(!L||!L.length)return null;const u=L[L.length-1],q=t-RET;
 if(q>=u.t||q<L[0].t-100||q>u.t+100)return {x:u.x,y:u.y};if(q<=L[0].t)return {x:L[0].x,y:L[0].y};
 for(let i=L.length-1;i>0;i--){const a=L[i-1],b=L[i];if(q>=a.t){const f=(q-a.t)/Math.max(1e-3,b.t-a.t);return {x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f}}}
 return {x:u.x,y:u.y}}
function falta(t){for(const L of S.values()){const u=L[L.length-1];if(u&&t-RET<u.t)return true}return false}
function fin(id){const L=S.get(id),u=L&&L[L.length-1];return u?{x:u.x,y:u.y}:null}
function quita(id){S.delete(id)}
window.TOQ={pon,en,falta,fin,quita,RET};
})();
