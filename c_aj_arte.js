// c_aj_arte.js — AJA: medidas y dibujo del ajedrez de la casa, compartidos por el 3D (c_aj3d.js) y el 2D (c_aj2d.js).
// Unidades = las de la casa. Casilla (f,r) en x = (f-3.5)·SQ, z = (3.5-r)·SQ: las blancas se sientan en z+ (fila 1 cerca), las negras en z-.
// Diseño propio: casillas de maple y nogal con la veta cruzada (como un tablero de taracea), marco de nogal oscuro con filete de latón y
// coordenadas grabadas; piezas torneadas de boj y ébano, sencillas y redondas. En 2D las mismas piezas en silueta (svg).
(function(){
const SQ=.2,FR=.13,LADO=8*SQ+2*FR,ALTO=.05;   // casilla, marco, lado total del tablero y grueso
const C={claro:'#E6C996',claro2:'#D9B47A',oscuro:'#8E5A33',oscuro2:'#7A4A28',marco:'#3A2114',marco2:'#58331E',laton:'#C9A256',letra:'rgba(242,226,194,.78)',
 blanca:0xEFE0C0,negra:0x2A1D17};
const X=f=>(f-3.5)*SQ,Z=r=>(3.5-r)*SQ;
// generador repetible (veta igual cada vez)
const rnd=s=>{let a=s*9301+49297;return ()=>(a=(a*9301+49297)%233280)/233280};
// vetas en el rectángulo (x,y,w,h), a lo largo de x (vert: a lo largo de y)
function vetas(g,x,y,w,h,c1,c2,sem,vert,u){const r=rnd(sem);g.save();g.beginPath();g.rect(x,y,w,h);g.clip();
 const lg=vert?g.createLinearGradient(x,y,x+w,y):g.createLinearGradient(x,y,x,y+h);lg.addColorStop(0,c1);lg.addColorStop(.5,c2);lg.addColorStop(1,c1);g.fillStyle=lg;g.fillRect(x,y,w,h);
 const L=vert?w:h,n=Math.ceil(L/(u*.9));g.strokeStyle='rgba(40,20,6,.55)';
 for(let k=0;k<n;k++){const o=r()*L,a=u*(.2+r()*.6),f=1+r()*2.5;g.lineWidth=u*(.04+r()*.12);g.globalAlpha=.10+r()*.22;g.beginPath();
  for(let t=0;t<=20;t++){const p=t/20,q=o+Math.sin(p*Math.PI*f+k)*a;const px=vert?x+q:x+p*w,py=vert?y+p*h:y+q;t?g.lineTo(px,py):g.moveTo(px,py)}g.stroke()}
 g.globalAlpha=1;g.restore()}
// el tablero entero en un lienzo de n×n px. flip: visto desde las negras (2D); letras: coordenadas en el marco
function tablero(g,n,flip,letras){const k=n/LADO,fr=FR*k,sq=SQ*k,u=sq/14;
 vetas(g,0,0,n,n,C.marco,C.marco2,3,false,u*1.4);
 // bisel del marco: luz arriba-izquierda, sombra abajo-derecha
 const bv=g.createLinearGradient(0,0,n,n);bv.addColorStop(0,'rgba(255,220,170,.10)');bv.addColorStop(1,'rgba(0,0,0,.22)');g.fillStyle=bv;g.fillRect(0,0,n,n);
 for(let r=0;r<8;r++)for(let f=0;f<8;f++){const cx=flip?7-f:f,cy=flip?r:7-r,x=fr+cx*sq,y=fr+cy*sq,cl=(f+r)%2===1;
  vetas(g,x,y,sq,sq,cl?C.claro:C.oscuro,cl?C.claro2:C.oscuro2,11+r*8+f,(f+r)%4<2,u)}
 // filete de latón y sombra interior junto al marco
 g.strokeStyle=C.laton;g.lineWidth=Math.max(1,u*.7);g.strokeRect(fr-u*.6,fr-u*.6,8*sq+u*1.2,8*sq+u*1.2);
 const sh=u*3;[[fr,fr,8*sq,sh,0,1],[fr,fr,sh,8*sq,1,0]].forEach(([x,y,w,h,a,b])=>{const lg=g.createLinearGradient(x,y,x+a*sh,y+b*sh);lg.addColorStop(0,'rgba(30,14,4,.35)');lg.addColorStop(1,'rgba(30,14,4,0)');g.fillStyle=lg;g.fillRect(x,y,w,h)});
 if(letras){g.fillStyle=C.letra;g.font=`700 ${Math.round(fr*.42)}px Nunito,system-ui,sans-serif`;g.textAlign='center';g.textBaseline='middle';
  for(let i=0;i<8;i++){const L='abcdefgh'[flip?7-i:i],Nn=String(flip?i+1:8-i),c=fr+(i+.5)*sq;g.fillText(L,c,n-fr/2);g.fillText(L,c,fr/2);g.fillText(Nn,fr/2,c);g.fillText(Nn,n-fr/2,c)}}}
// ---------- piezas 3D (las arma c_aj3d.js con THREE): perfiles torneados en metros ----------
// pie común de radio R: base ancha, moldura y cuello
const pie=R=>[[0,0],[R,0],[R*1.02,.006],[R,.015],[R*.88,.021],[R*.92,.027],[R*.82,.034]];
// arco (cabeza redonda) de centro (0,cy) y radio r, de a0 a a1 grados
const arco=(cy,r,a0,a1,n)=>Array.from({length:n+1},(_,i)=>{const a=(a0+(a1-a0)*i/n)*Math.PI/180;return [Math.max(0,Math.cos(a)*r),cy+Math.sin(a)*r]});
const PERF={
 1:pie(.058).concat([[.036,.048],[.029,.072],[.027,.088],[.043,.093],[.043,.1],[.025,.104]],arco(.13,.031,-58,90,10)),
 4:pie(.067).concat([[.052,.05],[.045,.118],[.05,.148],[.063,.153],[.063,.182],[.05,.182],[.05,.172],[0,.172]]),
 3:pie(.063).concat([[.04,.05],[.031,.1],[.028,.138],[.046,.143],[.046,.151],[.026,.155],[.034,.168],[.041,.192],[.037,.218],[.026,.238],[.012,.25],[0,.253]]),
 5:pie(.07).concat([[.044,.054],[.033,.118],[.03,.172],[.05,.177],[.05,.185],[.03,.19],[.036,.212],[.052,.244],[.046,.25],[.032,.238],[0,.242]]),
 6:pie(.074).concat([[.046,.055],[.035,.13],[.032,.19],[.055,.195],[.055,.203],[.032,.208],[.04,.232],[.05,.262],[.04,.272],[0,.274]]),
 2:pie(.066).concat([[.05,.046],[.05,.056],[0,.056]])};
// silueta del caballo (x hacia el hocico, y hacia arriba), se extruye
function caballo(T){const s=new T.Shape();s.moveTo(-.046,.05);s.lineTo(.042,.05);s.quadraticCurveTo(.052,.086,.02,.118);s.quadraticCurveTo(.045,.13,.064,.152);
 s.quadraticCurveTo(.076,.173,.056,.19);s.quadraticCurveTo(.035,.208,.018,.222);s.lineTo(.017,.25);s.lineTo(.002,.233);s.quadraticCurveTo(-.03,.226,-.047,.19);s.quadraticCurveTo(-.064,.13,-.046,.05);return s}
// geometría de cada pieza (tp 1..6) con color por vértice (detalles oscuros y un tono más hondo abajo); THREE en T
function geo(T,tp){const partes=[],lat=(pts,seg)=>new T.LatheGeometry(pts.map(([a,b])=>new T.Vector2(a,b)),seg||28),add=(gm,k)=>partes.push([gm,k==null?1:k]);
 add(lat(PERF[tp]));
 if(tp===4)for(let i=0;i<5;i++){const b=new T.BoxGeometry(.013,.024,.034),a=i/5*Math.PI*2;b.rotateY(-a);b.translate(Math.cos(a)*.0565,.193,Math.sin(a)*.0565);add(b)}
 if(tp===3){const b=new T.BoxGeometry(.008,.04,.09);b.rotateX(.62);b.translate(0,.212,.005);b.rotateY(.0);add(b,.32);const t=new T.SphereGeometry(.012,12,8);t.translate(0,.264,0);add(t)}
 if(tp===5){for(let i=0;i<8;i++){const a=i/8*Math.PI*2,s=new T.SphereGeometry(.0105,10,6);s.translate(Math.cos(a)*.047,.252,Math.sin(a)*.047);add(s)}const t=new T.SphereGeometry(.016,14,10);t.translate(0,.258,0);add(t)}
 if(tp===6){const v=new T.CylinderGeometry(.0075,.0075,.056,10);v.translate(0,.3,0);add(v);const h=new T.CylinderGeometry(.0075,.0075,.04,10);h.rotateZ(Math.PI/2);h.translate(0,.305,0);add(h);const t=new T.SphereGeometry(.012,12,8);t.translate(0,.276,0);add(t)}
 if(tp===2){const e=new T.ExtrudeGeometry(caballo(T),{depth:.05,bevelEnabled:true,bevelThickness:.009,bevelSize:.007,bevelSegments:3,curveSegments:12});e.translate(0,0,-.025);add(e);
  [-1,1].forEach(z=>{const o=new T.SphereGeometry(.0068,8,6);o.translate(.034,.196,z*.0335);add(o,.18)});
  // crin: una cresta torneada a lo largo de la nuca
  for(let i=0;i<5;i++){const s=new T.SphereGeometry(.011,8,6),t=i/4;s.translate(-.038-.012*Math.sin(t*Math.PI),.205-t*.1,0);s.scale(1,1,.9);add(s,.85)}}
 // juntar en una geometría sin índices con color por vértice
 let n=0;const ps=partes.map(([gm,k])=>{const g2=gm.index?gm.toNonIndexed():gm;g2.computeVertexNormals();n+=g2.attributes.position.count;return [g2,k]});
 const pos=new Float32Array(n*3),nor=new Float32Array(n*3),col=new Float32Array(n*3);let o=0;
 ps.forEach(([g2,k])=>{const p=g2.attributes.position,q=g2.attributes.normal;for(let i=0;i<p.count;i++,o++){pos.set([p.getX(i),p.getY(i),p.getZ(i)],o*3);nor.set([q.getX(i),q.getY(i),q.getZ(i)],o*3);
   const y=p.getY(i),sh=k*(.8+.2*Math.min(1,y/.06));col.set([sh,sh,sh],o*3)}});
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('normal',new T.BufferAttribute(nor,3));g.setAttribute('color',new T.BufferAttribute(col,3));g.computeBoundingSphere();return g}
// ---------- piezas 2D: siluetas en un cuadro de 100×100 (la misma familia que las 3D) ----------
const BASE='<path d="M24 84h52a5 5 0 0 1 5 5v3H19v-3a5 5 0 0 1 5-5z"/><path d="M29 78h42l3 6H26z"/>';
const SIL={
 1:BASE+'<path d="M37 78c1-11 5-19 8-26h10c3 7 7 15 8 26z"/><ellipse cx="50" cy="51" rx="14" ry="4.5"/><circle cx="50" cy="34" r="13"/>',
 4:BASE+'<path d="M35 78l3-38h24l3 38z"/><path d="M31 41h38v6H31z"/><path d="M32 24h9v6h5v-6h8v6h5v-6h9v18H32z"/>',
 3:BASE+'<path d="M38 78c2-10 5-18 6-24h12c1 6 4 14 6 24z"/><ellipse cx="50" cy="54" rx="13" ry="4"/><path d="M50 16c11 8 15 18 11 28-2 4-6 6-11 6s-9-2-11-6c-4-10 0-20 11-28z"/><circle cx="50" cy="12" r="5"/><path class="d" d="M55 25l-9 12" stroke-width="3.2" stroke-linecap="round" fill="none"/>',
 5:BASE+'<path d="M37 78c2-11 5-20 6-28h14c1 8 4 17 6 28z"/><ellipse cx="50" cy="50" rx="15" ry="4.5"/><path d="M33 26l7 20h20l7-20-9 8-4-12-4 10-4-10-4 12z"/><circle cx="33" cy="25" r="4"/><circle cx="67" cy="25" r="4"/><circle cx="46" cy="19" r="3.5"/><circle cx="54" cy="19" r="3.5"/><circle cx="50" cy="15" r="4.5"/>',
 6:BASE+'<path d="M36 78c2-12 5-21 6-29h16c1 8 4 17 6 29z"/><ellipse cx="50" cy="48" rx="15" ry="4.5"/><path d="M37 44c-3-10 2-17 13-17s16 7 13 17z"/><path d="M47 8h6v7h7v6h-7v7h-6v-7h-7v-6h7z"/>',
 2:BASE+'<path d="M32 78c0-10 4-18 10-24-6-1-13-5-15-11-2-5 2-9 6-7 4 2 8 2 11-1-5-3-8-10-4-17 5-8 18-10 26-3 8 8 9 24 6 63z"/><circle class="d" cx="49" cy="25" r="2.6"/>'};
// svg de una pieza: tp 1..6, col 0 blancas / 1 negras
function svg(tp,col,cls){const f=col?'url(#ajn)':'url(#ajb)',st=col?'#0d0806':'#5a4630';
 return `<svg class="aj-pz ${col?'pzn':'pzb'} ${cls||''}" viewBox="0 0 100 100" aria-hidden="true"><g fill="${f}" stroke="${st}" stroke-width="2.4" stroke-linejoin="round">${SIL[tp]}</g></svg>`}
// degradados de las siluetas (una vez en la página)
function defs(){if(document.getElementById('aj-defs'))return;const d=document.createElement('div');d.id='aj-defs';d.style.cssText='position:absolute;width:0;height:0;overflow:hidden';
 d.innerHTML='<svg width="0" height="0"><defs><linearGradient id="ajb" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fffaf0"/><stop offset=".55" stop-color="#ecdcbc"/><stop offset="1" stop-color="#cdb084"/></linearGradient>'+
 '<linearGradient id="ajn" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6a5448"/><stop offset=".45" stop-color="#33241d"/><stop offset="1" stop-color="#140d0a"/></linearGradient></defs></svg>';document.body.appendChild(d)}
const NOM=['','Peón','Caballo','Alfil','Torre','Dama','Rey'];
window.AJA={SQ,FR,LADO,ALTO,C,X,Z,tablero,vetas,geo,svg,defs,NOM};
})();
