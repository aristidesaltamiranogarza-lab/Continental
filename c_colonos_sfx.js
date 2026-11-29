// c_colonos_sfx.js — COSND: el sonido de Colonos. Cada jugada suena distinto: dados que traquetean y caen, madera al poner, carta que se voltea,
// cosecha que sube de tono carta por carta, ladrón, robo, trato, medallas y fanfarria. Si existe modelos/colonos/sonidos/<nombre>.mp3 (listado en
// modelos/colonos/sonidos/lista.json, ver SONIDOS_COLONOS.md) se usa la grabación; si no, se sintetiza aquí mismo con WebAudio (sin archivos).
// API: COSND.p(nombre, {i, v}) — i: índice en una serie (sube el tono), v: volumen 0..1. Respeta mute de game.js.
(function(){
const DIRS='modelos/colonos/sonidos/',A={};let listo=false,ctx=null,out=null,ruido=null,lista=null,buf={},pide={};
function ac(){try{if(typeof AC!=='undefined'){AC=AC||new(window.AudioContext||window.webkitAudioContext)();ctx=AC}else ctx=ctx||new(window.AudioContext||window.webkitAudioContext)();
 if(ctx.state!=='running')ctx.resume();if(!out||out.context!==ctx){out=ctx.createGain();out.gain.value=.7;const k=ctx.createDynamicsCompressor();k.threshold.value=-14;k.ratio.value=4;out.connect(k);k.connect(ctx.destination);ruido=null}}catch(e){return null}return ctx}
const calla=()=>typeof mute!=='undefined'&&mute;
// ---------- grabaciones (si las hay) ----------
function baja(f){if(pide[f]||!ac())return;pide[f]=1;fetch(DIRS+f).then(r=>r.arrayBuffer()).then(a=>ctx.decodeAudioData(a)).then(b=>{buf[f]=b;if(A.q&&lista&&f===lista.mar)COSND.amb(true)}).catch(()=>{pide[f]=0})}
function carga(){if(lista)return;lista={};listo=false;fetch(DIRS+'lista.json',{cache:'no-cache'}).then(r=>r.ok?r.json():{}).then(j=>{lista=j||{};listo=true;Object.values(lista).forEach(v=>[].concat(v).forEach(baja))}).catch(()=>{listo=true})}   // todas de una vez (~0.6 MB): ninguna jugada suena con el sustituto
function graba(n,o){if(lista&&!listo)return true;const v=lista&&lista[n];if(!v)return false;if(n==='mar'&&!o.v&&o.v!==undefined&&buf[v])return true;const L=Array.isArray(v)?v:[v],f=L[(Math.random()*L.length)|0];
 if(buf[f]){const s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=buf[f];s.playbackRate.value=(o.r||1)*(o.r?1:1+(Math.random()-.5)*.06);g.gain.value=o.v==null?1:o.v;s.connect(g);g.connect(out);s.start();return true}
 baja(f);return true}   // con grabación pero aún sin bajar: silencio, no el sustituto
// ---------- síntesis ----------
function nb(){if(ruido)return ruido;const n=ctx.sampleRate,b=ctx.createBuffer(1,n,n),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;return ruido=b}
// ráfaga de ruido filtrado: t0 inicio, d duración, f frecuencia (o [f0,f1] barrido), q, tipo de filtro, v volumen
function sopla(t0,d,f,q,tipo,v){const s=ctx.createBufferSource(),fl=ctx.createBiquadFilter(),g=ctx.createGain();s.buffer=nb();s.playbackRate.value=.8+Math.random()*.4;fl.type=tipo||'bandpass';fl.Q.value=q||1;
 const F=Array.isArray(f)?f:[f,f];fl.frequency.setValueAtTime(F[0],t0);fl.frequency.exponentialRampToValueAtTime(F[1],t0+d);
 g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(v,t0+Math.min(.008,d/4));g.gain.exponentialRampToValueAtTime(.0008,t0+d);s.connect(fl);fl.connect(g);g.connect(out);s.start(t0,Math.random()*.5);s.stop(t0+d+.05)}
// tono con caída: f (o [f0,f1]), d, forma, v; arm: parciales extra [mult, vol]
function tono(t0,f,d,v,forma,arm){const F=Array.isArray(f)?f:[f,f];[[1,1]].concat(arm||[]).forEach(([m,vv])=>{const o=ctx.createOscillator(),g=ctx.createGain();o.type=forma||'sine';
 o.frequency.setValueAtTime(F[0]*m,t0);if(F[1]!==F[0])o.frequency.exponentialRampToValueAtTime(F[1]*m,t0+d*.6);g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(v*vv,t0+.005);
 g.gain.exponentialRampToValueAtTime(.0006,t0+d);o.connect(g);g.connect(out);o.start(t0);o.stop(t0+d+.05)})}
const madera=(t,f,v)=>{tono(t,[f*1.6,f],.09,v*.9,'sine',[[2.7,.25]]);sopla(t,.05,f*5,2.5,'bandpass',v*.7)};          // golpe de madera
const marimba=(t,f,v,d)=>tono(t,f,d||.5,v,'sine',[[4,.12],[10,.03]]);
const PENTA=[523.25,587.33,659.25,783.99,880,1046.5,1174.7,1318.5,1568,1760];
const SINT={
 dados(t){for(let i=0;i<7;i++){const ti=t+i*.045+Math.random()*.03;sopla(ti,.03,2600+Math.random()*1800,4,'bandpass',.35);tono(ti,900+Math.random()*700,.03,.05,'triangle')}},
 dado_cae(t,o){madera(t,240+Math.random()*60,.55*(o.v||1));sopla(t,.04,3200,3,'bandpass',.2)},
 suma(t){marimba(t,659.25,.22,.35);marimba(t+.07,987.8,.18,.4)},
 siete(t){tono(t,[220,150],.5,.25,'triangle');tono(t+.09,[207,140],.5,.18,'triangle')},
 camino(t){madera(t,330,.5);madera(t+.07,300,.3)},
 poblado(t){madera(t,220,.65);sopla(t+.02,.12,[900,500],1,'lowpass',.25)},
 ciudad(t){madera(t,170,.75);madera(t+.11,200,.5);sopla(t+.03,.18,[700,300],1,'lowpass',.3)},
 carta(t){sopla(t,.12,[1800,5200],1.4,'bandpass',.32)},
 voltea(t){sopla(t,.06,[2500,6000],1.2,'bandpass',.4);sopla(t+.05,.04,4000,3,'highpass',.2)},
 paga(t){for(let i=0;i<3;i++)sopla(t+i*.07,.1,[1500,4200],1.3,'bandpass',.25)},
 cobra(t,o){const i=o.i||0;sopla(t,.08,[2000,5000],1.4,'bandpass',.18);marimba(t+.02,PENTA[Math.min(PENTA.length-1,i)],.16,.45)},
 turno(t){marimba(t,783.99,.22,.5);marimba(t+.12,1046.5,.24,.7)},
 ladron(t){tono(t,[130,70],.35,.5,'sine');sopla(t,.25,[600,200],1,'lowpass',.35);tono(t+.15,[311,293],.6,.1,'triangle');tono(t+.15,[466,440],.6,.07,'triangle')},
 roba(t){sopla(t,.18,[5000,1200],1.2,'bandpass',.35);tono(t+.08,[700,420],.18,.08,'triangle')},
 trato(t){sopla(t,.12,[1800,4500],1.3,'bandpass',.25);marimba(t+.1,659.25,.2,.4);marimba(t+.2,830.6,.2,.5)},
 medalla(t){[1046.5,1318.5,1568].forEach((f,i)=>tono(t+i*.06,f,1.1,.12,'sine',[[2.76,.2],[5.4,.06]]))},
 juega_k(t){sopla(t,.35,[2500,9000],.7,'highpass',.3);tono(t+.02,1280,.9,.1,'sine',[[1.51,.6],[2.33,.3]])},
 juega_c(t){madera(t,330,.5);madera(t+.14,300,.5)},
 juega_a(t){marimba(t,659.25,.2,.4);marimba(t+.09,880,.2,.45);marimba(t+.18,1318.5,.18,.6)},
 juega_m(t){for(let i=0;i<5;i++)tono(t+i*.07,2400+Math.random()*600,.18,.06,'sine',[[1.7,.5]])},
 juega_v(t){this.medalla(t)},
 toque(t){sopla(t,.025,3800,3,'bandpass',.16)},
 error(t){madera(t,150,.35);madera(t+.09,130,.3)},
 gana(t){[523.25,659.25,783.99,1046.5].forEach((f,i)=>marimba(t+i*.12,f,.24,.6));[523.25,659.25,783.99].forEach(f=>tono(t+.55,f,1.6,.1,'triangle'))}};
const MAR=.09;   // volumen del mar de fondo
const COSND=window.COSND={
 p(n,o){o=o||{};if(calla()||!ac())return;carga();if(n==='cobra'&&o.i)o.r=Math.pow(2,[0,2,4,7,9,12,14,16,19,21][Math.min(9,o.i)]/12);   // la grabación también sube de tono carta por carta
 if(graba(n,o))return;const f=SINT[n];if(f)try{f.call(SINT,ctx.currentTime+.005,o)}catch(e){}},
 // el mar de fondo (sonidos/mar.mp3) en bucle y bajito mientras estás en Colonos; se apaga con mute o al salir
 amb(on){A.q=on;if(on&&!calla()&&ac()){carga();if(A.s||!lista||!lista.mar)return;const f=lista.mar;if(!buf[f]){graba('mar',{v:0});return}
   const s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=buf[f];s.loop=true;s.loopStart=.05;s.loopEnd=buf[f].duration-.05;g.gain.setValueAtTime(0,ctx.currentTime);g.gain.linearRampToValueAtTime(MAR,ctx.currentTime+2.5);
   s.connect(g);g.connect(out);s.start(0,.05);A.s=s;A.g=g;return}
  if(A.s){const s=A.s,g=A.g,t=ctx.currentTime;g.gain.cancelScheduledValues(t);g.gain.setValueAtTime(g.gain.value,t);g.gain.linearRampToValueAtTime(0,t+.6);s.stop(t+.7);A.s=null}},
 // Ultra: cada ola grande sube un poco el mar y vuelve (f 0..1)
 ola(f){if(!A.s||!ctx)return;const g=A.g.gain,t=ctx.currentTime;g.cancelScheduledValues(t);g.setValueAtTime(g.value,t);g.linearRampToValueAtTime(MAR*(1+.4*(f==null?1:f)),t+.7);g.linearRampToValueAtTime(MAR,t+2.6)},
 nombres:Object.keys(SINT)};
addEventListener('pointerdown',()=>{if(!lista)carga()},{once:true,passive:true});
})();
