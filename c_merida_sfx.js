// c_merida_sfx.js — MSND: el sonido de Mérida en Venta sobre SND (c_snd.js). Grabaciones en modelos/merida/sonidos/ (lista.json; casi todas
// de los paquetes CC0 de Kenney, ver SONIDOS_MERIDA.md); lo que falte se sintetiza aquí. msfx(k) traduce las claves viejas de sfx() de los
// módulos de Mérida; MSND.log(G) suena las jugadas nuevas del registro (dados, cárcel, subasta, quiebra...), una vez cada una.
(function(){
const {sopla,tono,madera,marimba}=SND.h;
const SINT={
 dados(t){for(let i=0;i<7;i++){const ti=t+i*.045+Math.random()*.03;sopla(ti,.03,2600+Math.random()*1800,4,'bandpass',.35);tono(ti,900+Math.random()*700,.03,.05,'triangle')}},
 dado_cae(t){madera(t,240+Math.random()*60,.5)},
 paso(t){tono(t,[1900,1500],.06,.08,'triangle',[[2.3,.3]])},
 paga(t){for(let i=0;i<4;i++)tono(t+i*.05,2600+Math.random()*900,.12,.05,'sine',[[1.6,.5]])},
 cobra(t){[1318.5,1568,2093].forEach((f,i)=>tono(t+i*.06,f,.35,.07,'sine',[[2.76,.2]]))},
 renta(t){this.paga(t)},
 compra(t){sopla(t,.07,[2200,5200],1.3,'bandpass',.3);madera(t+.06,260,.35)},
 casa(t){madera(t,230,.6);sopla(t+.02,.12,[900,500],1,'lowpass',.2)},
 hotel(t){madera(t,170,.75);madera(t+.11,200,.5);sopla(t+.03,.18,[700,300],1,'lowpass',.3)},
 subasta(t){madera(t,200,.6);madera(t+.16,200,.45)},
 martillo(t){madera(t,190,.8);madera(t+.18,190,.6);madera(t+.36,150,.9)},
 carcel(t){tono(t,[180,120],.4,.3,'square');sopla(t,.3,[3000,800],2,'bandpass',.3)},
 sale_carcel(t){tono(t,[600,900],.15,.12,'triangle');sopla(t+.05,.2,[800,2500],1.5,'bandpass',.2)},
 quiebra(t){[392,349.2,311.1,233.1].forEach((f,i)=>marimba(t+i*.16,f,.2,.6));sopla(t+.2,.5,[1200,200],1,'lowpass',.25)},
 carta(t){sopla(t,.12,[1800,5200],1.4,'bandpass',.32)},
 voltea(t){sopla(t,.06,[2500,6000],1.2,'bandpass',.4);sopla(t+.05,.04,4000,3,'highpass',.2)},
 mezcla(t){for(let i=0;i<8;i++)sopla(t+i*.04,.05,[2500,4500],1.5,'bandpass',.18)},
 trato(t){sopla(t,.12,[1800,4500],1.3,'bandpass',.25);marimba(t+.1,659.25,.2,.4);marimba(t+.2,830.6,.2,.5)},
 hipoteca(t){sopla(t,.1,[1500,600],1,'lowpass',.35);madera(t+.04,180,.3)},
 toque(t){sopla(t,.025,3800,3,'bandpass',.16)},
 error(t){madera(t,150,.35);madera(t+.09,130,.3)},
 turno(t){marimba(t,293.66,.22,.5);marimba(t+.13,392,.2,.6)},
 gana(t){[523.25,659.25,783.99,1046.5].forEach((f,i)=>marimba(t+i*.12,f,.24,.6));[523.25,659.25,783.99].forEach(f=>tono(t+.55,f,1.6,.1,'triangle'))}};
const S=window.MSND=SND.crea('modelos/merida/sonidos/',SINT);
// claves viejas de sfx() → nombres de Mérida
const VIEJO={tick:'toque',place:'casa',go:'compra',card:'carta',win:'gana',bad:'error'};
window.msfx=k=>S.p(VIEJO[k]||k);
// jugadas del registro: la primera que coincida
const REG=[[/^tiró|^sacó \d|orden de salida/,'dados'],[/se va a la cárcel|dobles 3 veces/,'carcel'],[/sale de la cárcel|salir de la cárcel|tercer intento/,'sale_carcel'],
 [/^¡Subasta de/,'subasta'],[/ganó la subasta/,'martillo'],[/^quebró/,'quiebra'],[/^hipotecó|^deshipotecó/,'hipoteca'],[/aceptó el trato/,'trato'],[/^barajó/,'mezcla'],
 [/puso hotel/,'hotel'],[/cobra|se lleva el bote/,'cobra'],[/^paga |^pagó/,'renta']];
let ult=-1;
S.log=function(G){if(!G||!G.log||!G.log.length)return;const n=G.log[G.log.length-1].n;if(ult<0||n<ult){ult=n;return}   // al entrar no suena lo viejo
 let d=0;G.log.forEach(e=>{if(e.n<=ult)return;const r=REG.find(([x])=>x.test(e.t));if(r)setTimeout(()=>S.p(r[1]),90*d++)});ult=n};
})();
