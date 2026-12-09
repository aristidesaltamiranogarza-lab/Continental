// c_av2d_caras.js — AV2D.CARAS: caras de reacción para los retratos 2D (feliz, sorpresa, enojo, triste, aburrido, sospecha). Cada una es {extra} para AV2D.retrato:
// cambia boca, cejas y ojos (AVEMO, igual que el 3D) e inclina la cabeza.
// La usan los asientos de la mesa 2D (c_mesa2d.js: M2D.reac). Probar: AV2D.CARAS.prueba() dibuja todas con tu personaje.
(function(){
if(!window.AV2D)return;
// boca, cejas y ojos: las mismas formas que en 3D (AVEMO de c_av_emo.js, puestas de golpe); aquí solo se suma el ladeo de la cabeza
const cab=(x,z)=>p=>p.traverse(o=>{if(o.isBone&&o.name==='cabeza'){o.rotation.x+=x;o.rotation.z+=z}});
const cara=(k,x,z)=>({extra:p=>{if(window.AVEMO)AVEMO.fija(p,k);cab(x,z)(p)}});
const CARAS={feliz:cara('feliz',-.05,.13),sorpresa:cara('sorpresa',-.1,0),enojo:cara('enojo',.12,0),triste:cara('triste',.2,-.15),
 aburrido:cara('aburrido',.08,.1),sospecha:cara('sospecha',.04,-.1)};
// todas junto a la normal, en una imagen (para revisar)
CARAS.prueba=async(cod)=>{cod=cod||(()=>{try{return localStorage.cont_av}catch(e){}})()||AV.azar();const ks=['',...Object.keys(CARAS).filter(k=>k!='prueba')];
 const cs=[];for(const k of ks)cs.push(await AV2D.retrato(cod,{tam:200,plano:'busto',giro:.35,fondo:'#e9dcc4',...(k?CARAS[k]:{})}));
 const c=document.createElement('canvas');c.width=200*cs.length;c.height=200;const g=c.getContext('2d');cs.forEach((x,i)=>g.drawImage(x,i*200,0,200,200));return c};
AV2D.CARAS=CARAS;
})();
