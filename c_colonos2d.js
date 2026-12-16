// Colonos 2D (CO2): tablero de hexágonos en SVG sobre una capa fija que no se redibuja (así las animaciones no se cortan con render()).
// Arte propio de los bocetos: terrenos pintados con su diorama, mar enmarcado en madera, fichas con anillo de tu color donde cobras.
// Zoom con pellizco o rueda y arrastrar para mover (arrastrar no gira). Tocar cerca de un lugar válido lo elige (CO2.onTap(tipo,id)).
// API: show(on) · sync(G,me,o) con o={spots:{w,L},ghost:{w,at},col} · fit(ins) · pos(tipo,id) → {x,y} en pantalla · roll(s) · reset()
(function(){
// losetas ilustradas (modelos/colonos/losetas, puntas arriba); el mar sigue en vector
const LOS=["bosque","cerro","pasto","campo","monte","desierto",null,"oro",null];   // 8 niebla: vector
// mar, marco y muelles: el tablero 3D visto desde arriba (blender/colonos_plano.py → modelos/colonos/plano_<forma>.webp); rectángulo en unidades de COLD y dónde va cada tasa
const PLANO={base:{x:-5.981,y:-5.647,w:11.962,h:11.293,t:{"4":[-2.336,-4.191],"15":[2.474,-4.111],"20":[-3.202,-2.691],"27":[3.944,-1.405],"34":[-4.81,-0.065],"46":[4.068,1.221],"65":[-3.078,2.935],"68":[-0.742,4.141],"70":[2.336,4.221]}},grande:{x:-7.713,y:-7.144,w:13.694,h:14.287,t:{"9":[-1.47,-5.691],"15":[1.608,-5.611],"20":[-4.068,-4.191],"34":[-5.676,-1.565],"48":[3.34,-2.611],"51":[-5.938,1.141],"66":[4.81,0.095],"88":[-4.206,4.141],"96":[3.078,3.095],"100":[-1.994,5.721],"107":[1.47,5.721]}}};
const OFF2=/[?&]co=plano/.test(location.search),IC=n=>'modelos/colonos/iconos/'+n+'.webp',RIMG=['madera','ladrillo','lana','trigo','mineral'];
const D=window.COLD;if(!D){console.warn('Colonos 2D: falta colonos_data.js');return}
const U=60,S3=Math.sqrt(3),NS='http://www.w3.org/2000/svg',RM=matchMedia('(prefers-reduced-motion:reduce)').matches;
const f1=v=>Math.round(v*10)/10,FONT='font-family="Nunito,system-ui,sans-serif"';
const pc=k=>D.PCOL[k%D.PCOL.length];
const dk=(c,m)=>{m=m==null?.42:m;const n=parseInt(c.slice(1),16),r=n>>16,g=n>>8&255,b=n&255,f=x=>Math.round(x*(1-m)).toString(16).padStart(2,'0');return '#'+f(r)+f(g)+f(b)};
const pd=k=>k%D.PCOL.length==2?'#7A6646':dk(pc(k));
// colores de los recursos (madera, ladrillo, lana, trigo, mineral) para puertos y cartas
const RCOL=['#3F6E35','#B0552F','#F1EDE2','#E0AE3E','#6E7684'];
// ---------- arte de los terrenos (símbolos de 100×100 con el hexágono recortado) ----------
const DEFS=`<defs>
<radialGradient id="coTk" cx=".42" cy=".38" r=".7"><stop offset="0" stop-color="#FFF7E6"/><stop offset=".65" stop-color="#F3E1BE"/><stop offset="1" stop-color="#D9BC8A"/></radialGradient>
<linearGradient id="coChp" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF8EC"/><stop offset="1" stop-color="#EBD9B8"/></linearGradient>
<clipPath id="coHx"><polygon points="41.57,-24 41.57,24 0,48 -41.57,24 -41.57,-24 0,-48"/></clipPath>
<pattern id="coWh" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(-28)"><rect width="9" height="9" fill="#E3B651"/><rect width="9" height="3.2" fill="#D2A03A"/></pattern>
<g id="coTree"><ellipse cx="0" cy="9" rx="8" ry="2.6" fill="#1d2e1a" opacity=".25"/><path d="M0-13C5-6 9 1 8 6Q0 10-8 6C-9 1-5-6 0-13Z" fill="#2F5E37"/><path d="M0-13C5-6 9 1 8 6Q4 8.5 1 8.6C2.5 0 1.5-7 0-13Z" fill="#244A2B"/></g>
<g id="coSheep"><ellipse cx="0" cy="5" rx="7" ry="2" fill="#2d3a1a" opacity=".2"/><ellipse cx="0" cy="0" rx="7" ry="5" fill="#FBF8F0" stroke="#DCD4C3" stroke-width=".8"/><ellipse cx="-6.5" cy="-1.5" rx="2.4" ry="2.9" fill="#3B3330"/></g>
<g id="coHay"><ellipse cx="0" cy="5" rx="9" ry="2.4" fill="#5a3d10" opacity=".25"/><path d="M-8 4Q-8-8 0-9Q8-8 8 4Z" fill="#D49A2F"/><path d="M-5 0Q0-4 5 0M-6 3Q0-1 6 3" stroke="#B5801F" stroke-width="1" fill="none"/></g>
<symbol id="coT0" viewBox="-50 -50 100 100"><g clip-path="url(#coHx)"><rect x="-50" y="-50" width="100" height="100" fill="#5E8C4F"/><path d="M-50 6C-30-4-10 14 10 4S40-2 50 8V50H-50Z" fill="#557F47"/><use href="#coTree" x="-20" y="-28"/><use href="#coTree" x="3" y="-33"/><use href="#coTree" x="23" y="-21"/><use href="#coTree" x="-33" y="-2"/><use href="#coTree" x="31" y="3"/><use href="#coTree" x="-22" y="22"/><use href="#coTree" x="3" y="29"/><use href="#coTree" x="23" y="23"/></g></symbol>
<symbol id="coT1" viewBox="-50 -50 100 100"><g clip-path="url(#coHx)"><rect x="-50" y="-50" width="100" height="100" fill="#C8744A"/><ellipse cx="-17" cy="-22" rx="19" ry="9" fill="#B6633B"/><ellipse cx="22" cy="18" rx="21" ry="10" fill="#B6633B"/><ellipse cx="-20" cy="22" rx="12" ry="6" fill="#8F4325"/><ellipse cx="-20" cy="21" rx="9" ry="4" fill="#A44E2C"/><g transform="translate(16 -26)" fill="#9B4123" stroke="#EDB896" stroke-width=".7"><rect x="-10" y="6" width="9.5" height="4.5" rx="1"/><rect x=".5" y="6" width="9.5" height="4.5" rx="1"/><rect x="-5" y="1" width="9.5" height="4.5" rx="1"/><rect x="-8" y="-4" width="8" height="4.5" rx="1"/><rect x="1" y="-4" width="8" height="4.5" rx="1"/></g></g></symbol>
<symbol id="coT2" viewBox="-50 -50 100 100"><g clip-path="url(#coHx)"><rect x="-50" y="-50" width="100" height="100" fill="#A9CB6F"/><path d="M-32-8l2-5 2 5M10-32l2-5 2 5M26 0l2-5 2 5M-10 32l2-5 2 5M-36 14l2-5 2 5M14 34l2-5 2 5" stroke="#84AC50" stroke-width="1.6" fill="none" stroke-linecap="round"/><path d="M-44-12L-12-36M-38-16l0-6M-28-23l0-6M-18-30l0-6" stroke="#8A6A45" stroke-width="2" stroke-linecap="round"/><g class="co-sh"><use href="#coSheep" x="-18" y="-16"/></g><use href="#coSheep" x="20" y="-24"/><g class="co-sh b"><use href="#coSheep" x="-24" y="20"/></g><use href="#coSheep" x="24" y="16"/></g></symbol>
<symbol id="coT3" viewBox="-50 -50 100 100"><g clip-path="url(#coHx)"><rect x="-50" y="-50" width="100" height="100" fill="url(#coWh)"/><use href="#coHay" x="-22" y="-20"/><use href="#coHay" x="24" y="22"/><use href="#coHay" x="-26" y="24"/></g></symbol>
<symbol id="coT4" viewBox="-50 -50 100 100"><g clip-path="url(#coHx)"><rect x="-50" y="-50" width="100" height="100" fill="#9298A2"/><path d="M-38 6L-17-30Q-15-33-13-30L8 6Z" fill="#767C88"/><path d="M-15-31L-13-30L8 6L-5 6Z" fill="#636874"/><path d="M-20-24L-16-31Q-15-33-13-30L-9-24L-12-26L-15-23L-17-26Z" fill="#EEF0F3"/><path d="M6-2L21-32Q23-35 25-32L42-2Z" fill="#7D8491"/><path d="M23-33L25-32L42-2L31-2Z" fill="#666C78"/><path d="M-12 44L10 12Q12 9 14 12L36 44Z" fill="#737985"/><path d="M-28 22l6-3 4 4M24 28l5-4 3 3M-4 -6l5-3 3 3" stroke="#C3D3E6" stroke-width="2.2" fill="none" stroke-linecap="round"/><path d="M-34 36v-6a5 5 0 0 1 10 0v6z" fill="#3A3530"/></g></symbol>
<symbol id="coT5" viewBox="-50 -50 100 100"><g clip-path="url(#coHx)"><rect x="-50" y="-50" width="100" height="100" fill="#E6D2A2"/><path d="M-50-8C-30-18-10-4 10-12S40-20 50-12M-50 24C-30 14-10 28 10 20S40 12 50 20" stroke="#D5BB83" stroke-width="3" fill="none"/><path d="M17 8V-14a3.5 3.5 0 0 1 7 0V8Z" fill="#7A9A5C"/><path d="M17-4h-4a3 3 0 0 1-3-3v-5a2.5 2.5 0 0 1 5 0v3h2M24-8h3v-4a2.5 2.5 0 0 1 5 0v5a3 3 0 0 1-3 3h-5" fill="#7A9A5C"/><ellipse cx="-24" cy="-26" rx="5" ry="3" fill="#C9B184"/><ellipse cx="-30" cy="30" rx="6" ry="3.4" fill="#C9B184"/></g></symbol>
<symbol id="coT6" viewBox="-50 -50 100 100"><g clip-path="url(#coHx)"><rect x="-50" y="-50" width="100" height="100" fill="#3B8C9A"/><path d="M-30-10q5-4 10 0t10 0M8 18q5-4 10 0t10 0" stroke="#8CCAD2" stroke-width="2" fill="none" stroke-linecap="round" opacity=".7"/></g></symbol>
<symbol id="coT8" viewBox="-50 -50 100 100"><g clip-path="url(#coHx)"><rect x="-50" y="-50" width="100" height="100" fill="#AFC0C4"/><ellipse cx="-14" cy="-16" rx="30" ry="11" fill="#D6E0E1" opacity=".9"/><ellipse cx="18" cy="4" rx="34" ry="12" fill="#E4EBEB" opacity=".85"/><ellipse cx="-10" cy="24" rx="28" ry="9" fill="#C9D5D7" opacity=".9"/><path d="M-36-2h22M4 20h24M-20 36h18" stroke="#F4F7F6" stroke-width="2.4" stroke-linecap="round" opacity=".7"/></g></symbol>
<symbol id="coT7" viewBox="-50 -50 100 100"><g clip-path="url(#coHx)"><rect x="-50" y="-50" width="100" height="100" fill="#B9A47A"/><path d="M-40 10L-14-24L12 10Z" fill="#9C8760"/><path d="M0 30L22-6L46 30Z" fill="#8E7A55"/><g fill="#E7B93A" stroke="#9A6E12" stroke-width="1"><path d="M-22 22l5-4 6 2-1 5-7 1z"/><path d="M14-20l4-3 5 2-1 4-6 1z"/><path d="M-6 0l4-3 5 2-1 4-6 1z"/></g></g></symbol>
</defs>`;
// ---------- piezas ----------
// poblado y ciudad en vector, vistos de tres cuartos (como el tablero inclinado): frente del color, costado en sombra, techo con luz
function casa(k,city,sombra){const c=pc(k),o=pd(k),F=(d,ov,op)=>`<path d="${d}" fill="${c}" stroke="${o}" stroke-width="1.1" stroke-linejoin="round"/>`+(ov?`<path d="${d}" fill="${ov}" opacity="${op}"/>`:''),
 dark='#1a0f06',sh=sombra===false?'':`<ellipse cx="${city?2:3}" cy="7.6" rx="${city?16:13}" ry="${city?4:3.6}" fill="${dark}" opacity=".35"/>`;
 if(!city)return `<g transform="translate(-3 0)">${sh}${F('M0-9L6-12L14-5L8-2Z','#fff',.3)}${F('M8-2L14-5V4L8 7Z',dark,.28)}${F('M-8 7V-2L0-9L8-2V7Z')}<path d="M-2 7V3.4a2 2 0 0 1 4 0V7Z" fill="${dark}" opacity=".55"/><path d="M-6.6-2.2L0-8" stroke="#fff" stroke-width="1" stroke-linecap="round" opacity=".45"/></g>`;
 return `<g transform="translate(-1 0)">${sh}${F('M-6-7L-1-10L5-4L0-1Z','#fff',.3)}${F('M4.5-17L9.5-20L14-14L9-11Z','#fff',.3)}${F('M9-11L14-14V4L9 7Z',dark,.28)}${F('M0 7V-11L4.5-17L9-11V7Z')}${F('M-12 7V-1L-6-7L0-1V7Z')}<rect x="2.6" y="-8.5" width="3.8" height="4.2" rx=".8" fill="${dark}" opacity=".55"/><rect x="2.6" y="-1.5" width="3.8" height="3.6" rx=".8" fill="${dark}" opacity=".55"/><path d="M-8 7V3.4a2 2 0 0 1 4 0V7Z" fill="${dark}" opacity=".55"/><path d="M-10.6-1.2L-6-5.8M1.2-11.2L4.5-15.6" stroke="#fff" stroke-width="1" stroke-linecap="round" opacity=".45"/></g>`}
function piece(x,y,u,k,w,cls){return `<g transform="translate(${f1(x)} ${f1(y)}) scale(${f1(u*80)/100})"><g class="${cls||''}">${casa(k,w=='u')}</g></g>`}
// ícono suelto de pieza (barra, costos): poblado, ciudad o camino del color del jugador
function pzSvg(w,k){k=((k%6)+6)%6;const c=pc(k),o=pd(k);
 if(w=='b')return `<svg class="co-pz" viewBox="-22 -28 44 40">${BOTE(c,o,'#FBF3E4')}</svg>`;
 if(w=='c')return `<svg class="co-pz" viewBox="-14 -14 28 28"><line x1="-9" y1="8" x2="9" y2="-8" stroke="#1a0f06" stroke-opacity=".3" stroke-width="7" stroke-linecap="round" transform="translate(0 2)"/><line x1="-9" y1="8" x2="9" y2="-8" stroke="${o}" stroke-width="7" stroke-linecap="round"/><line x1="-9" y1="8" x2="9" y2="-8" stroke="${c}" stroke-width="4.4" stroke-linecap="round"/><line x1="-8" y1="6" x2="7.6" y2="-7.6" stroke="#fff" stroke-opacity=".4" stroke-width="1.2" stroke-linecap="round"/></svg>`;
 return `<svg class="co-pz" viewBox="${w=='u'?'-15 -22 32 32':'-14 -15 30 25'}">${casa(k,w=='u')}</svg>`}
// barco en una orilla (siempre derecho, del color de quien lo tiene) y el pirata en el centro de su mar
const BOTE=(c,o,v)=>`<ellipse cy="9" rx="19" ry="4" fill="#0E3A40" opacity=".35"/><path d="M-19 0H19L12 9H-12Z" fill="${c}" stroke="${o}" stroke-width="2.4" stroke-linejoin="round"/><path d="M1-2V-25L15-4Z" fill="${v}" stroke="${o}" stroke-width="1.6" stroke-linejoin="round"/><path d="M-2-2V-19L-13-4Z" fill="${v}" stroke="${o}" stroke-width="1.6" stroke-linejoin="round" opacity=".88"/>`;
function ship(A,B,k,cls){const x=(A[0]+B[0])/2,y=(A[1]+B[1])/2;return `<g transform="translate(${f1(x)} ${f1(y+U*.06)}) scale(${(U/62).toFixed(3)})"><g class="${cls||''}">${BOTE(pc(k),pd(k),'#FBF3E4')}</g></g>`}
function pirata(x,y,cls){return `<g transform="translate(${f1(x)} ${f1(y+U*.1)}) scale(${(U/40).toFixed(3)})"><g class="${cls||''}">${BOTE('#3A302A','#17110D','#2A2420')}</g></g>`}
function road(A,B,k,cls){const f=.17,a=[A[0]+(B[0]-A[0])*f,A[1]+(B[1]-A[1])*f],b=[B[0]+(A[0]-B[0])*f,B[1]+(A[1]-B[1])*f];
 if(!OFF2){const L=(dy,c,w,o)=>`<line x1="${f1(a[0])}" y1="${f1(a[1]+dy)}" x2="${f1(b[0])}" y2="${f1(b[1]+dy)}" stroke="${c}" stroke-width="${f1(U*w)}" stroke-linecap="round"${o?` opacity="${o}"`:''}/>`;
  return `<g class="${cls||''}">${L(U*.07,'#1a0f06',.2,.35)}${L(U*.03,pd(k),.2)}${L(0,pc(k),.14)}${L(-U*.035,'#fff',.045,.35)}</g>`}
 return `<g class="${cls||''}"><line x1="${f1(a[0])}" y1="${f1(a[1]+2)}" x2="${f1(b[0])}" y2="${f1(b[1]+2)}" stroke="${pd(k)}" stroke-width="${f1(U*.24)}" stroke-linecap="round"/><line x1="${f1(a[0])}" y1="${f1(a[1])}" x2="${f1(b[0])}" y2="${f1(b[1])}" stroke="${pc(k)}" stroke-width="${f1(U*.15)}" stroke-linecap="round"/></g>`}
const robber=(x,y,u)=>`<g transform="translate(${f1(x)} ${f1(y)}) scale(${f1(u*100)/100})"><g class="co-rob"><ellipse cy="0" rx="8" ry="2.6" fill="#000" opacity=".3"/><g transform="translate(-11.5 -22) scale(.23)" stroke="#0b0b0b" stroke-width="3.4" stroke-linejoin="round"><path d="M31 50C31 68 20 78 15 88C11 96 16 100 24 100L76 100C84 100 89 96 85 88C80 78 69 68 69 50Z" fill="#3e3e3e" stroke="none"/><path d="M39 51C42 68 32 84 31 100L76 100C84 100 89 96 85 88C80 78 69 68 69 51Z" fill="#1b1b1b" stroke="none"/><path d="M31 50C31 68 20 78 15 88C11 96 16 100 24 100L76 100C84 100 89 96 85 88C80 78 69 68 69 50Z" fill="none"/><circle cx="50" cy="22" r="20" fill="#3e3e3e" stroke="none"/><ellipse cx="54.5" cy="22" rx="15.5" ry="19.6" fill="#1b1b1b" stroke="none"/><circle cx="50" cy="22" r="20" fill="none"/><ellipse cx="50" cy="45" rx="24" ry="8" fill="#424242"/></g></g></g>`;
function token(n,ring,col){if(!n)return '';const red=n==6||n==8,R=U,r=R*.34,c=red?'#B3301C':'#3A2416';let s='';
 if(ring)s+=`<circle r="${f1(r+R*.07)}" fill="none" stroke="${col}" stroke-width="${f1(R*.065)}"/>`+(ring>1?`<circle r="${f1(r+R*.16)}" fill="none" stroke="${col}" stroke-width="${f1(R*.05)}"/>`:'');
 s+=`<ellipse cy="${f1(R*.06)}" rx="${f1(r*1.02)}" ry="${f1(r*.98)}" fill="#1a0f06" opacity=".4"/><circle r="${f1(r)}" fill="url(#coTk)" stroke="#9C7A4C" stroke-width="${f1(R*.03)}"/><circle r="${f1(r*.84)}" fill="none" stroke="#B89466" stroke-opacity=".45" stroke-width="${f1(R*.012)}"/><text y="${f1(R*.08)}" text-anchor="middle" font-size="${f1(R*.34)}" font-weight="900" fill="${c}" ${FONT}>${n}</text>`;
 const p=D.PIP(n),sp=R*.075;for(let i=0;i<p;i++)s+=`<circle cx="${f1((i-(p-1)/2)*sp)}" cy="${f1(R*.2)}" r="1.7" fill="${c}"/>`;return s}
// ---------- estado ----------
let root,svg,cam,gT,gP,gS,shown=false,bkey='',BB={x:0,y:0,w:1,h:1},ins={t:0,r:0,b:0,l:0},prev=null,spots=null,G0=null,me0=-1;
const vw={x:0,y:0,k:1},ptr=new Map();let drag=null,pinch=null,base=1,rollT=0;
const W=()=>innerWidth,H=()=>innerHeight;
const hc=h=>[h.x*U,h.y*U];
function mk(){root=document.createElement('div');root.id='co2d';root.className='co2d-capa';root.setAttribute('aria-hidden','true');
 root.innerHTML=`<svg xmlns="${NS}">${DEFS}<g id="coCam"><g id="coT"></g><g id="coP"></g><g id="coS"></g></g></svg>`;document.body.appendChild(root);
 svg=root.firstChild;cam=svg.querySelector('#coCam');gT=svg.querySelector('#coT');gP=svg.querySelector('#coP');gS=svg.querySelector('#coS');
 svg.addEventListener('pointerdown',down);addEventListener('pointermove',move);addEventListener('pointerup',up);addEventListener('pointercancel',up);
 svg.addEventListener('wheel',e=>{e.preventDefault();zoomAt(e.clientX,e.clientY,Math.exp(-e.deltaY*.0016))},{passive:false});
 addEventListener('resize',()=>{if(shown)apply()})}
// ---------- tablero fijo (cambia solo si cambia la isla) ----------
function hull(P){P=P.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const cr=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]),L=[],R=[];
 for(const p of P){while(L.length>1&&cr(L[L.length-2],L[L.length-1],p)<=0)L.pop();L.push(p)}
 for(let i=P.length-1;i>=0;i--){const p=P[i];while(R.length>1&&cr(R[R.length-2],R[R.length-1],p)<=0)R.pop();R.push(p)}return L.slice(0,-1).concat(R.slice(0,-1))}
function chip(x,y,r){const w=U*1.1,hh=U*.46;return `<g transform="translate(${f1(x)} ${f1(y)})"><rect x="${f1(-w/2)}" y="${f1(-hh/2+U*.05)}" width="${f1(w)}" height="${f1(hh)}" rx="${f1(hh/2)}" fill="#1a0f06" opacity=".3"/><rect x="${f1(-w/2)}" y="${f1(-hh/2)}" width="${f1(w)}" height="${f1(hh)}" rx="${f1(hh/2)}" fill="url(#coChp)" stroke="#7A4A28" stroke-width="${f1(U*.035)}"/>`
  +(r<0?`<text y="${f1(hh*.3)}" text-anchor="middle" font-size="${f1(U*.3)}" font-weight="900" fill="#3A2416" ${FONT}>3:1</text>`:`<image href="${IC(RIMG[r])}" x="${f1(-w/2+hh*.08)}" y="${f1(-hh*.42)}" width="${f1(hh*.84)}" height="${f1(hh*.84)}"/><text x="${f1(hh*.25)}" y="${f1(hh*.3)}" text-anchor="middle" font-size="${f1(U*.3)}" font-weight="900" fill="#3A2416" ${FONT}>2:1</text>`)+'</g>'}
function tiles(G){const g=D.geo(G.hx),pts=[];g.V.forEach(v=>pts.push([v.x*U,v.y*U]));const hl=hull(pts),poly=hl.map(p=>f1(p[0])+','+f1(p[1])).join(' ');
 const xs=hl.map(p=>p[0]),ys=hl.map(p=>p[1]),m=U*1.25;BB={x:Math.min(...xs)-m,y:Math.min(...ys)-m,w:Math.max(...xs)-Math.min(...xs)+2*m,h:Math.max(...ys)-Math.min(...ys)+2*m};
 const nav=(G.ex||[]).includes('nav'),fo=G.hx.length>19?'grande':'base',PL=!OFF2&&!nav&&PLANO[fo];let s;   // Navegantes: tablero vectorial hasta que haya marco 3D de su forma (paso 3)
 if(PL&&G.ports.every(p=>PL.t[p.e])){const IB={x:PL.x*U,y:PL.y*U,w:PL.w*U,h:PL.h*U};
  const hx=g.H.map(h=>'M'+[0,1,2,3,4,5].map(i=>{const a=(60*i-90)*Math.PI/180;return f1(h.x*U+Math.cos(a)*U*1.01)+' '+f1(h.y*U+Math.sin(a)*U*1.01)}).join('L')+'Z').join('');
  s=`<g class="co-mar"><image href="modelos/colonos/plano_${fo}.webp?v=2" x="${f1(IB.x)}" y="${f1(IB.y)}" width="${f1(IB.w)}" height="${f1(IB.h)}" preserveAspectRatio="none"/><path d="${hx}" fill="#2A1C10"/></g>`;
  // encuadre más cerca: las losetas y las tasas de los puertos; el marco puede quedar cortado en la orilla de la pantalla
  const ex=xs.slice(),ey=ys.slice();G.ports.forEach(p=>{const t=PL.t[p.e];s+=chip(t[0]*U,t[1]*U,p.r);ex.push(t[0]*U-U*.6,t[0]*U+U*.6);ey.push(t[1]*U-U*.28,t[1]*U+U*.3)});
  const x0=Math.min(...ex)-U*.12,x1=Math.max(...ex)+U*.12,y0=Math.min(...ey)-U*.12,y1=Math.max(...ey)+U*.12;BB={x:x0,y:y0,w:x1-x0,h:y1-y0}}
 else{s=`<g class="co-mar"><polygon points="${poly}" transform="translate(0 ${f1(U*.22)})" fill="#120B07" opacity=".3" stroke="#120B07" stroke-width="${f1(U*1.9)}" stroke-linejoin="round"/>
 <polygon points="${poly}" fill="#8E5A32" stroke="#8E5A32" stroke-width="${f1(U*1.85)}" stroke-linejoin="round"/><polygon points="${poly}" fill="#3B8C9A" stroke="#3B8C9A" stroke-width="${f1(U*1.45)}" stroke-linejoin="round"/>`;
 const cx=g.H.reduce((a,h)=>a+h.x,0)/g.H.length*U,cy=g.H.reduce((a,h)=>a+h.y,0)/g.H.length*U;
 hl.forEach((p,i)=>{if(i%2)return;const dx=p[0]-cx,dy=p[1]-cy,l=Math.hypot(dx,dy)||1,x=p[0]+dx/l*U*.42,y=p[1]+dy/l*U*.42,w=U*.2;
  s+=`<path class="co-ola" style="--d:${(i*.37%3).toFixed(2)}s" d="M${f1(x-w)} ${f1(y)}q${f1(w/2)} ${f1(-w*.45)} ${f1(w)} 0t${f1(w)} 0" fill="none" stroke="#8CCAD2" stroke-width="${f1(U*.05)}" stroke-linecap="round" opacity=".7"/>`});
 s+='</g>';
 // puertos: dos muelles desde la orilla, un barquito y la tasa
 G.ports.forEach((p,i)=>{const E=g.E[p.e],h=g.H[p.h],ex=E.x*U,ey=E.y*U,ux=(ex-h.x*U),uy=(ey-h.y*U),l=Math.hypot(ux,uy)||1,nx=ux/l,ny=uy/l;
  E.v.forEach(v=>{const a=[g.V[v].x*U,g.V[v].y*U],b=[a[0]+(ex-a[0])*.25,a[1]+(ey-a[1])*.25];s+=`<line x1="${f1(b[0])}" y1="${f1(b[1])}" x2="${f1(b[0]+nx*U*.42)}" y2="${f1(b[1]+ny*U*.42)}" stroke="#7A4A28" stroke-width="${f1(U*.1)}" stroke-linecap="round"/>`});
  const bx=ex+nx*U*.78,by=ey+ny*U*.78,u=U/30,w=U*1.1,hh=U*.46,ly=by-U*.62;
  s+=`<g transform="translate(${f1(bx)} ${f1(by)}) scale(${f1(u*100)/100})"><g class="co-bote" style="--d:${(i*.43%2).toFixed(2)}s"><ellipse cy="4" rx="11" ry="2.6" fill="#1F5A63" opacity=".5"/><path d="M-10 0h20l-4 5h-12z" fill="#6B3F22"/><path d="M1-1V-15L10-3Z" fill="#F4EBDA"/><path d="M-1-1V-12L-8-3Z" fill="#E6D9C2"/></g></g>`;
  s+=chip(bx,ly,p.r)})}
 // terrenos de arriba hacia abajo; entran cayendo desde el centro hacia fuera
 const ord=G.hx.map((x,i)=>i).filter(i=>!(nav&&G.hx[i].t===D.MAR)).sort((a,b)=>g.H[a].y-g.H[b].y||g.H[a].x-g.H[b].x);
 ord.forEach(i=>{const h=g.H[i],[x,y]=hc(h),dl=Math.round(Math.hypot(h.x,h.y)*70+120);
  s+=`<g transform="translate(${f1(x)} ${f1(y)})"><g class="co-t" data-h="${i}" style="--d:${dl}ms"><use href="#coT${G.hx[i].t}" x="${-U}" y="${-U}" width="${2*U}" height="${2*U}"/>${LOS[G.hx[i].t]?`<image href="modelos/colonos/losetas/${LOS[G.hx[i].t]}.webp" x="${f1(-U*.96)}" y="${f1(-U*.96)}" width="${f1(U*1.92)}" height="${f1(U*1.92)}"/>`:""}<g class="co-tk"></g></g></g>`});
 gT.innerHTML=s}
// ---------- lo que cambia: fichas con anillo, caminos, poblados, ciudades, ladrón, lugares válidos ----------
function pieces(G,me,o){const g=D.geo(G.hx),u=U*.034,col=o.col||pc(Math.max(0,me));
 const ring=G.hx.map(()=>0);if(me>=0)G.vo.forEach((k,v)=>{if(k===me)g.V[v].h.forEach(h=>ring[h]=Math.max(ring[h],G.vt[v]=='u'?2:1))});
 gT.querySelectorAll('.co-t').forEach(e=>{const i=+e.dataset.h,x=G.hx[i],key=x.n+'|'+ring[i]+'|'+(G.rob===i);if(e.dataset.k===key)return;e.dataset.k=key;
  e.querySelector('.co-tk').innerHTML=token(x.n,ring[i],col)+(G.rob===i?`<polygon points="41.6,-24 41.6,24 0,48 -41.6,24 -41.6,-24 0,-48" transform="scale(${f1(U/50*100)/100})" fill="#241C18" opacity=".38"/>`:'')});
 const nw=(a,b,i)=>prev&&a&&(prev[b][i]!==a[i]),P=prev;let s='';
 G.eo.forEach((k,e)=>{if(k<0)return;const E=g.E[e],A=[g.V[E.v[0]].x*U,g.V[E.v[0]].y*U],B=[g.V[E.v[1]].x*U,g.V[E.v[1]].y*U];s+=(G.et[e]=='b'?ship:road)(A,B,k,P&&(P.eo[e]!==k||P.et[e]!==G.et[e])?'co-drop':'')});
 const vs=[];G.vo.forEach((k,v)=>{if(k>=0)vs.push(v)});vs.sort((a,b)=>g.V[a].y-g.V[b].y);
 vs.forEach(v=>{const k=G.vo[v];s+=piece(g.V[v].x*U,g.V[v].y*U+u*2,u*(G.vt[v]=='u'?1.05:1),k,G.vt[v],P&&(P.vo[v]!==k||P.vt[v]!==G.vt[v])?'co-drop':'')});
 if(G.rob>=0&&G.hx[G.rob]){const h=g.H[G.rob],[x,y]=hc(h);s+=`<g class="${P&&P.rob!==G.rob?'co-drop':''}">`+robber(G.hx[G.rob].n?x-U*.5:x,y+U*.14,U/26)+'</g>'}
 if(G.pir>=0&&G.hx[G.pir]){const[x,y]=hc(g.H[G.pir]);s+=pirata(x,y,P&&P.pir!==G.pir?'co-drop':'')}
 gP.innerHTML=s;prev={eo:G.eo.slice(),et:G.et.slice(),vo:G.vo.slice(),vt:G.vt.slice(),rob:G.rob,pir:G.pir};
 // lugares válidos: se levantan como pegs con sus puntitos; el elegido muestra la pieza fantasma
 spots=o.spots&&o.spots.L&&o.spots.L.length?o.spots:null;root.classList.toggle('pick',!!spots);let t='';
 if(spots){const w=spots.w,gh=o.ghost&&o.ghost.at;spots.L.forEach((id,j)=>{const dl=`style="--d:${Math.min(j*25,400)}ms"`;
  if(w=='h'){const[x,y]=hc(g.H[id]);t+=`<g transform="translate(${f1(x)} ${f1(y)})"><g class="co-peg h${gh===id?' on':''}" ${dl}><g class="co-olp" style="--s:1.12;--o:${(Math.hypot(x,y)/U*.42).toFixed(2)}s"><circle r="${f1(U*.62)}" fill="rgba(253,246,233,.22)" stroke="#FDF6E9" stroke-width="${f1(U*.06)}" stroke-dasharray="${f1(U*.16)} ${f1(U*.1)}"/></g></g></g>`}
  else if(w=='c'||w=='b'||w=='m'){const E=g.E[id],A=g.V[E.v[0]],B=g.V[E.v[1]],a=Math.atan2(B.y-A.y,B.x-A.x)*180/Math.PI;
   t+=`<g transform="translate(${f1(E.x*U)} ${f1(E.y*U)}) rotate(${f1(a)})"><g class="co-peg${gh===id?' on':''}" ${dl}><g class="co-olp" style="--s:1.25;--o:${(Math.hypot(E.x,E.y)*.42).toFixed(2)}s"><rect x="${f1(-U*.36)}" y="${f1(-U*.15)}" width="${f1(U*.72)}" height="${f1(U*.3)}" rx="${f1(U*.15)}" fill="#FDF6E9" stroke="#C2512A" stroke-width="${f1(U*.08)}"/></g></g></g>`}
  else{const V=g.V[id];   // sin número: punto suave que la ola enciende desde el centro
   t+=`<g transform="translate(${f1(V.x*U)} ${f1(V.y*U)})"><g class="co-peg${gh===id?' on':''}" ${dl}><g class="co-olp" style="--o:${(Math.hypot(V.x,V.y)*.42).toFixed(2)}s"><circle r="${f1(U*.26)}" fill="#FFF4DE" opacity=".35"/><circle r="${f1(U*.13)}" fill="#FFF8EA" stroke="#3A2416" stroke-opacity=".35" stroke-width="${f1(U*.03)}"/></g></g></g>`}});
  if(o.ghost&&o.ghost.at!=null){const id=o.ghost.at,w2=o.ghost.w;
   if(w2=='b'||w2=='m'){const E=g.E[id];t+=ship([g.V[E.v[0]].x*U,g.V[E.v[0]].y*U],[g.V[E.v[1]].x*U,g.V[E.v[1]].y*U],me,'co-gh')}
   else if(w2=='c'){const E=g.E[id];t+=road([g.V[E.v[0]].x*U,g.V[E.v[0]].y*U],[g.V[E.v[1]].x*U,g.V[E.v[1]].y*U],me,'co-gh')}
   else if(w2=='p'||w2=='u')t+=piece(g.V[id].x*U,g.V[id].y*U+u*2,u*1.1,me,w2,'co-gh')
   else if(w2=='h'){const[x,y]=hc(g.H[id]);t+=`<g opacity=".7">`+(G.hx[id].t===D.MAR?pirata(x,y):robber(G.hx[id].n?x-U*.5:x,y+U*.14,U/26))+'</g>'}}}
 gS.innerHTML=t}
// ---------- cámara: encaja el tablero en el hueco que deja la interfaz; zoom y arrastre encima ----------
const TA=0,SN=Math.sin(TA),CSN=Math.cos(TA),TP=()=>Math.max(W(),H())*1.8;let DY=0;
function tilt(x,y){if(!TA)return [x,y];const[ox,oy]=ctr(),P=TP(),X=x-ox,Y=y-oy,s=P/(P-Y*SN);return [ox+X*s,oy+Y*CSN*s-DY]}
function untilt(x,y){if(!TA)return [x,y];const[ox,oy]=ctr(),P=TP(),Ys=y+DY-oy,Y=Ys*P/(P*CSN+Ys*SN),s=P/(P-Y*SN);return [ox+(x-ox)/s,oy+Y]}
function apply(){const aw=Math.max(80,W()-ins.l-ins.r),ah=Math.max(80,H()-ins.t-ins.b);base=Math.min(aw/BB.w,ah/BB.h);
 if(TA){const P=TP();let k=Math.min(aw/BB.w,ah/(BB.h*CSN));for(let i=0;i<4;i++){const h=BB.h*k/2,sb=P/(P-h*SN),st=P/(P+h*SN);k*=Math.min(aw/(BB.w*k*sb),ah/(h*CSN*(st+sb)))}
  base=k;const h=BB.h*k/2;DY=h*CSN*(P/(P-h*SN)-P/(P+h*SN))/2;const[ox,oy]=ctr();svg.style.transformOrigin=`${f1(ox)}px ${f1(oy)}px`;svg.style.transform=`translateY(${f1(-DY)}px) perspective(${f1(P)}px) rotateX(${(TA*180/Math.PI).toFixed(1)}deg)`}
 const k=base*vw.k,mx=Math.max(0,(BB.w*k-aw)/2+aw*.25),my=Math.max(0,(BB.h*k-ah)/2+ah*.25);vw.x=Math.max(-mx,Math.min(mx,vw.x));vw.y=Math.max(-my,Math.min(my,vw.y));
 const cx=ins.l+aw/2+vw.x,cy=ins.t+ah/2+vw.y;cam.setAttribute('transform',`translate(${f1(cx)} ${f1(cy)}) scale(${k.toFixed(4)}) translate(${f1(-(BB.x+BB.w/2))} ${f1(-(BB.y+BB.h/2))})`)}
const ctr=()=>{const aw=Math.max(80,W()-ins.l-ins.r),ah=Math.max(80,H()-ins.t-ins.b);return [ins.l+aw/2,ins.t+ah/2]};
function toW(x,y){[x,y]=untilt(x,y);const[cx,cy]=ctr(),k=base*vw.k;return [(x-cx-vw.x)/k+BB.x+BB.w/2,(y-cy-vw.y)/k+BB.y+BB.h/2]}
function toS(x,y){const[cx,cy]=ctr(),k=base*vw.k,[a,b]=tilt(cx+vw.x+(x-BB.x-BB.w/2)*k,cy+vw.y+(y-BB.y-BB.h/2)*k);return {x:a,y:b}}
function zoomAt(x,y,f){[x,y]=untilt(x,y);const k0=vw.k,k1=Math.max(1,Math.min(3.2,k0*f));if(k1===k0)return;const[cx,cy]=ctr(),r=k1/k0;vw.x=x-cx-r*(x-cx-vw.x);vw.y=y-cy-r*(y-cy-vw.y);vw.k=k1;if(k1===1){vw.x=0;vw.y=0}apply()}
function down(e){ptr.set(e.pointerId,{x:e.clientX,y:e.clientY});if(window.TOQ)TOQ.pon(e);try{svg.setPointerCapture(e.pointerId)}catch(_){}
 if(ptr.size==1)drag={x:e.clientX,y:e.clientY,vx:vw.x,vy:vw.y,mv:false,t:Date.now()};
 if(ptr.size==2){const[a,b]=[...ptr.values()];pinch={d:Math.hypot(a.x-b.x,a.y-b.y)||1,mx:(a.x+b.x)/2,my:(a.y+b.y)/2};if(drag)drag.mv=true}}
// el dedo se aplica una vez por cuadro, donde iba a esa hora (c_toque.js): sin esto en el iPhone el tablero avanzaba a saltos
let rq=0;function move(e){if(!ptr.has(e.pointerId))return;if(!window.TOQ){ptr.set(e.pointerId,{x:e.clientX,y:e.clientY});return mueve()}TOQ.pon(e);if(!rq)rq=requestAnimationFrame(paso)}
function paso(t){rq=0;ptr.forEach((_,id)=>{const p=TOQ.en(id,t);if(p)ptr.set(id,p)});mueve();if(ptr.size&&TOQ.falta(t))rq=requestAnimationFrame(paso)}
function mueve(){const q0=ptr.values().next().value;if(!q0)return;
 if(pinch&&ptr.size>=2){const[a,b]=[...ptr.values()],d=Math.hypot(a.x-b.x,a.y-b.y)||1,mx=(a.x+b.x)/2,my=(a.y+b.y)/2;   // dos dedos: pellizco acerca y moverlos juntos arrastra, paso a paso (sin saltos)
  if(vw.k>1.001){vw.x+=mx-pinch.mx;vw.y+=my-pinch.my}zoomAt(mx,my,d/pinch.d);apply();pinch.d=d;pinch.mx=mx;pinch.my=my;return}
 if(drag){const dx=q0.x-drag.x,dy=q0.y-drag.y;if(!drag.mv&&Math.hypot(dx,dy)>8)drag.mv=true;if(drag.mv&&vw.k>1.001){vw.x=drag.vx+dx;vw.y=drag.vy+dy;apply()}}}
function up(e){if(!ptr.has(e.pointerId))return;if(window.TOQ){const f=TOQ.fin(e.pointerId);if(f&&(drag||pinch)){ptr.set(e.pointerId,f);mueve()}TOQ.quita(e.pointerId)}ptr.delete(e.pointerId);if(ptr.size<2)pinch=null;
 if(ptr.size==1&&drag){const[q]=[...ptr.values()];drag={x:q.x,y:q.y,vx:vw.x,vy:vw.y,mv:true,t:Date.now()}}   // al soltar un dedo del pellizco, el otro sigue arrastrando desde donde está
 if(!ptr.size&&drag){const d=drag;drag=null;if(!d.mv)tap(e.clientX,e.clientY)}}
function tap(x,y){if(!spots||!G0)return;const g=D.geo(G0.hx),[wx,wy]=toW(x,y),k=base*vw.k;let best=-1,bd=1e9;
 spots.L.forEach(id=>{const p=spots.w=='h'?g.H[id]:'cbm'.includes(spots.w)?g.E[id]:g.V[id],d=Math.hypot(p.x*U-wx,p.y*U-wy);if(d<bd){bd=d;best=id}});
 const lim=Math.max(30/k,U*(spots.w=='h'?.95:.55));if(best>=0&&bd<=lim&&CO2.onTap)CO2.onTap(spots.w,best)}
// ---------- API ----------
const CO2=window.CO2={onTap:null,pzSvg,
 show(on){if(on&&!root)mk();if(!root)return;if(on===shown)return;shown=on;
  if(on){root.classList.remove('sale','xf');root.classList.add('on');root.style.display=''}
  else{root.classList.add('sale');root.classList.remove('on');setTimeout(()=>{if(!shown){root.style.display='none';bkey='';prev=null;gT.innerHTML='';gP.innerHTML='';gS.innerHTML=''}},380)}},
 sync(G,me,o){if(!root)mk();G0=G;me0=me;const fk=G.hx.map(h=>h.q+','+h.r).join(';')+'|'+G.ports.map(p=>p.e+':'+p.r).join(','),key=fk+'|'+G.hx.map(h=>h.t).join('');
  if(key!==bkey){const nueva=!bkey||bkey.slice(0,fk.length+1)!==fk+'|';bkey=key;prev=null;tiles(G);if(nueva){vw.k=1;vw.x=0;vw.y=0}apply()}pieces(G,me,o||{})},   // la niebla que se voltea no mueve la cámara
 fit(i){if(i.t===ins.t&&i.r===ins.r&&i.b===ins.b&&i.l===ins.l)return;ins=i;if(root)apply()},
 pos(t,id){if(!G0)return null;const g=D.geo(G0.hx),p=t=='h'?g.H[id]:t=='e'?g.E[id]:g.V[id];return p?toS(p.x*U,p.y*U):null},
 // la tirada: los terrenos que pagan se levantan, los demás se apagan; el del ladrón tiembla y se queda gris
 roll(s){if(!root||!G0)return;clearTimeout(rollT);const els=gT.querySelectorAll('.co-t');
  els.forEach(e=>{const x=G0.hx[+e.dataset.h],hit=x.n===s&&(D.prod(x.t)||x.t===D.ORO);e.classList.remove('hit','dim','rob');void e.getBBox;
   e.classList.add(hit?(+e.dataset.h===G0.rob?'rob':'hit'):'dim')});
  rollT=setTimeout(()=>els.forEach(e=>e.classList.remove('hit','dim','rob')),2300)},
 mid(){const[x,y]=ctr(),[a,b]=tilt(x+vw.x,y+vw.y);return {x:a,y:b}},
 reset(){vw.k=1;vw.x=0;vw.y=0;apply()},
 get zoom(){return vw.k}};
})();
