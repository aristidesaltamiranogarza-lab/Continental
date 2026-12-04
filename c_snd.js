// c_snd.js — SND: motor de sonido compartido por los juegos (Colonos, Mérida...). Cada juego registra su catálogo:
//   const S=SND.crea('modelos/<juego>/sonidos/', {nombre(t,o){...síntesis...}}, {amb:'mar', ambVol:.09})
//   S.p(nombre,{i,v,r})  S.amb(true|false)  S.ola(f)  S.nombres
// Si <dir>/lista.json trae el nombre, suena la grabación (una al azar si hay variantes); si no, la síntesis del catálogo.
// Ayudas de síntesis en SND.h (sopla, tono, madera, marimba, PENTA): todas usan el mismo AudioContext. Respeta mute de game.js.
(function(){
let ctx=null,out=null,ruido=null;
function ac(){try{if(typeof AC!=='undefined'){AC=AC||new(window.AudioContext||window.webkitAudioContext)();ctx=AC}else ctx=ctx||new(window.AudioContext||window.webkitAudioContext)();
 if(ctx.state!=='running')ctx.resume();if(!out||out.context!==ctx){out=ctx.createGain();out.gain.value=.7;const k=ctx.createDynamicsCompressor();k.threshold.value=-14;k.ratio.value=4;out.connect(k);k.connect(ctx.destination);ruido=null}}catch(e){return null}return ctx}
const calla=()=>typeof mute!=='undefined'&&mute;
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
// ---------- un catálogo por juego ----------
function crea(DIR,SINT,op){op=op||{};const A={},AK=op.amb||'amb',AV=op.ambVol||.09;let listo=false,lista=null;const buf={},pide={};
 function baja(f){if(pide[f]||!ac())return;pide[f]=1;fetch(DIR+f).then(r=>r.arrayBuffer()).then(a=>ctx.decodeAudioData(a)).then(b=>{buf[f]=b;if(A.q&&lista&&f===lista[AK])S.amb(true)}).catch(()=>{pide[f]=0})}
 function carga(){if(lista)return;lista={};listo=false;fetch(DIR+'lista.json',{cache:'no-cache'}).then(r=>r.ok?r.json():{}).then(j=>{lista=j||{};listo=true;Object.values(lista).forEach(v=>[].concat(v).forEach(baja))}).catch(()=>{listo=true})}   // todas de una vez: ninguna jugada suena con el sustituto
 function graba(n,o){if(lista&&!listo)return true;const v=lista&&lista[n];if(!v)return false;if(n===AK&&o.v===0&&buf[v])return true;const L=Array.isArray(v)?v:[v],f=L[(Math.random()*L.length)|0];
  if(buf[f]){const s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=buf[f];s.playbackRate.value=(o.r||1)*(o.r?1:1+(Math.random()-.5)*.06);g.gain.value=o.v==null?1:o.v;s.connect(g);g.connect(out);s.start();return true}
  baja(f);return true}   // con grabación pero aún sin bajar: silencio, no el sustituto
 const S={
  p(n,o){o=o||{};if(calla()||!ac())return;carga();if(op.pre)op.pre(n,o);if(graba(n,o))return;const f=SINT[n];if(f)try{f.call(SINT,ctx.currentTime+.005,o)}catch(e){}},
  // fondo en bucle y bajito mientras estás en el juego; se apaga con mute o al salir
  amb(on){A.q=on;if(on&&!calla()&&ac()){carga();if(A.s||!lista||!lista[AK])return;const f=lista[AK];if(!buf[f]){graba(AK,{v:0});return}
    const s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=buf[f];s.loop=true;s.loopStart=.05;s.loopEnd=buf[f].duration-.05;g.gain.setValueAtTime(0,ctx.currentTime);g.gain.linearRampToValueAtTime(AV,ctx.currentTime+2.5);
    s.connect(g);g.connect(out);s.start(0,.05);A.s=s;A.g=g;return}
   if(A.s){const s=A.s,g=A.g,t=ctx.currentTime;g.gain.cancelScheduledValues(t);g.gain.setValueAtTime(g.gain.value,t);g.gain.linearRampToValueAtTime(0,t+.6);s.stop(t+.7);A.s=null}},
  // sube un poco el fondo y vuelve (f 0..1)
  ola(f){if(!A.s||!ctx)return;const g=A.g.gain,t=ctx.currentTime;g.cancelScheduledValues(t);g.setValueAtTime(g.value,t);g.linearRampToValueAtTime(AV*(1+.4*(f==null?1:f)),t+.7);g.linearRampToValueAtTime(AV,t+2.6)},
  nombres:Object.keys(SINT)};
 addEventListener('pointerdown',()=>{if(!lista)carga()},{once:true,passive:true});
 return S}
window.SND={crea,h:{sopla,tono,madera,marimba,PENTA}};
})();
