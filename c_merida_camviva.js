// c_merida_camviva.js — MCV: cámara viva de Mérida 3D mientras sigue la ficha (botón "Seguir la ficha"). c_merida3d.js la llama en cada cuadro
// del salto con la vista destino VT (x,z centro, k zoom, a giro, t inclinación), la vista guardada antes de seguir (back) y adónde va la ficha.
// Medio o reducir movimiento: centra la ficha y acerca (como antes). Alto y Ultra: va un poco adelante de la ficha, baja la cámara y gira
// a medias para ver hacia donde avanza; al caer da un pequeño acercón. VW persigue a VT con su propio suavizado, así que los cambios no brincan.
(function(){
const RMo=()=>typeof RM!=='undefined'&&RM,vivo=()=>!RMo()&&(!window.coCal||coCal()!=='medio');
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),K=1.7;
window.MCV={
 sigue(VT,back,p,tx,tz){const k0=back?Math.max(back.k,K):K;
  if(!vivo()){VT.x=p.x;VT.z=p.z;VT.k=Math.max(VT.k,k0);return}
  let dx=tx-p.x,dz=tz-p.z;const l=Math.hypot(dx,dz);if(l>.05){dx/=l;dz/=l;VT._dx=dx;VT._dz=dz}else{dx=VT._dx||0;dz=VT._dz||0}
  VT.x=p.x+dx*.9;VT.z=p.z+dz*.9;VT.k=Math.max(VT.k,k0*1.12);
  if(back){VT.t=Math.min(back.t,.82);if(dx||dz){const a=Math.atan2(-dx,-dz),b=back.a;VT.a=b+wrap(a-b)*.35}}},
 aterriza(VT){if(vivo())VT.k*=1.1}};
})();
