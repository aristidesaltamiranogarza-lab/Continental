// c_bg_arte.js — BGA: medidas y dibujo del tablero de Backgammon, compartidos por el 3D (c_bg3d.js) y el 2D (c_bg2d.js):
// el 2D es el mismo tablero visto desde arriba. Unidades = metros de la casa; x a lo largo (p0 tiene su casa en x>0, z>0), z hacia p0.
// Diseño propio: campo de roble miel, puntas de nogal y terracota con filete crema, marco de nogal oscuro y bisagras de latón.
(function(){
const W=3,D=2.3,BAR=.26,RAIL=.13,TR=.36,PW=(W-BAR)/12,R=PW*.455,H=.036,PL=D*.41;
const X0=-W/2-RAIL,X1=W/2+RAIL+TR+RAIL,Z0=-D/2-RAIL,Z1=D/2+RAIL,TX=W/2+RAIL+TR/2;   // contorno y centro de la bandeja
const C={campo:'#b98a55',campo2:'#a9773f',veta:'rgba(90,52,22,.20)',p0:'#4a2616',p1:'#b8492a',filete:'rgba(246,230,200,.85)',marco:'#3b2113',marco2:'#5a3420',bandeja:'#2a1a10',laton:'#c9a256',
 marfil:'#f1e6cf',marfil2:'#d9c7a3',negra:'#2b2320',negra2:'#14100e'};
// centro x de cada punta y su base z (con hacia dónde crece la pila)
function px(i){if(i<12)return W/2-(i+.5)*PW-(i>=6?BAR:0);const j=i-12;return -W/2+(j+.5)*PW+(j>=6?BAR:0)}
const pz=i=>i<12?D/2:-D/2,pd=i=>i<12?-1:1;
// lugar de una ficha: s = {w:'p'|'bar'|'off', i, k} de BGX.slots; p = color. Devuelve {x,z,y (capa),de (de canto en la bandeja)}
function lugar(p,s){if(s.w=='p'){const ly=Math.floor(s.k/5),kk=s.k%5;return {x:px(s.i),z:pz(s.i)+pd(s.i)*(R+kk*2*R+ly*R),y:ly,de:0}}
 if(s.w=='bar'){const ly=Math.floor(s.k/4),kk=s.k%4;return {x:0,z:(p?1:-1)*(R*1.6+kk*2*R+ly*R),y:ly,de:0}}
 return {x:TX,z:(p?-1:1)*(D/2-.06-(s.k+.5)*H*1.12),y:0,de:1}}
// dónde caen los dados: en la mitad derecha de quien tira (p0 mira desde z+, p1 desde z-)
const dadoX=(p,j,n)=>(p?-1:1)*(W/4+BAR/4)+(j-(n-1)/2)*.2*(p?-1:1);
// ---------- dibujo ----------
// vetas de madera en el rectángulo (x,y,w,h) a lo largo de x; s = semilla
function vetas(g,x,y,w,h,base,base2,veta,s,esc){const rnd=(()=>{let a=s*9301+49297;return ()=>(a=(a*9301+49297)%233280)/233280})();
 g.save();g.beginPath();g.rect(x,y,w,h);g.clip();const lg=g.createLinearGradient(x,y,x,y+h);lg.addColorStop(0,base);lg.addColorStop(.5,base2);lg.addColorStop(1,base);g.fillStyle=lg;g.fillRect(x,y,w,h);
 g.strokeStyle=veta;const n=Math.ceil(h/(.012*esc));for(let k=0;k<n;k++){const yy=y+rnd()*h,a=.004*esc+rnd()*.012*esc,f=1+rnd()*3;g.lineWidth=.0015*esc+rnd()*.004*esc;g.globalAlpha=.25+rnd()*.6;
  g.beginPath();for(let t=0;t<=24;t++){const xx=x+w*t/24;const yv=yy+Math.sin(t/24*Math.PI*f+k)*a;t?g.lineTo(xx,yv):g.moveTo(xx,yv)}g.stroke()}
 g.globalAlpha=1;g.restore()}
// campo de juego (dos mitades con sus 12 puntas cada una) en coordenadas del tablero; esc = unidades por metro (para el grosor de vetas)
function campo(g,esc,marco){
 if(marco){vetas(g,X0,Z0,X1-X0,Z1-Z0,C.marco,C.marco2,'rgba(0,0,0,.25)',7,1);g.fillStyle=C.bandeja;g.fillRect(W/2+RAIL,-D/2,TR,D);
  const sb=g.createLinearGradient(W/2+RAIL,0,W/2+RAIL+TR,0);sb.addColorStop(0,'rgba(0,0,0,.45)');sb.addColorStop(.25,'rgba(0,0,0,0)');g.fillStyle=sb;g.fillRect(W/2+RAIL,-D/2,TR,D);
  g.fillStyle='rgba(255,230,190,.10)';g.fillRect(W/2+RAIL,-.006,TR,.012)}
 [-1,1].forEach((sx,h)=>{const x=sx<0?-W/2:BAR/2,w=W/2-BAR/2;vetas(g,x,-D/2,w,D,C.campo,C.campo2,C.veta,h+3,1)});
 for(let i=0;i<24;i++){const x=px(i),z=pz(i),d=pd(i),col=i%2?C.p1:C.p0;g.beginPath();g.moveTo(x-PW*.47,z);g.lineTo(x,z+d*PL);g.lineTo(x+PW*.47,z);g.closePath();
  const lg=g.createLinearGradient(0,z,0,z+d*PL);lg.addColorStop(0,col);lg.addColorStop(1,i%2?'#cf6a40':'#6a3a22');g.fillStyle=lg;g.fill();g.lineWidth=.006;g.strokeStyle=C.filete;g.stroke()}
 // filete crema alrededor de cada mitad y sombra interior junto al marco
 [-1,1].forEach(sx=>{const x=sx<0?-W/2:BAR/2,w=W/2-BAR/2;g.lineWidth=.005;g.strokeStyle='rgba(246,230,200,.55)';g.strokeRect(x+.03,-D/2+.03,w-.06,D-.06);
  [[x,-D/2,w,.06,0,1],[x,D/2-.06,w,.06,0,-1]].forEach(([a,b,c,e,_,s])=>{const lg=g.createLinearGradient(0,s>0?b:b+e,0,s>0?b+e:b);lg.addColorStop(0,'rgba(40,20,8,.35)');lg.addColorStop(1,'rgba(40,20,8,0)');g.fillStyle=lg;g.fillRect(a,b,c,e)})});
 if(marco){vetas(g,-BAR/2,-D/2,BAR,D,C.marco,C.marco2,'rgba(0,0,0,.25)',11,1);
  [-1,1].forEach(s=>{g.fillStyle=C.laton;g.fillRect(-BAR*.32,s*D*.3-.07,BAR*.64,.14);g.fillStyle='rgba(0,0,0,.25)';g.fillRect(-BAR*.32,s*D*.3-.004,BAR*.64,.008)})}}
// una cara del dado (v = 1..6) en un cuadrado de lado s en (x,y)
const PIPS={1:[[2,2]],2:[[1,1],[3,3]],3:[[1,1],[2,2],[3,3]],4:[[1,1],[3,1],[1,3],[3,3]],5:[[1,1],[3,1],[2,2],[1,3],[3,3]],6:[[1,1],[3,1],[1,2],[3,2],[1,3],[3,3]]};
function cara(g,v,x,y,s){g.fillStyle='#f6efe0';g.fillRect(x,y,s,s);const rg=g.createRadialGradient(x+s/2,y+s/2,s*.2,x+s/2,y+s/2,s*.72);rg.addColorStop(0,'rgba(0,0,0,0)');rg.addColorStop(1,'rgba(90,60,30,.22)');g.fillStyle=rg;g.fillRect(x,y,s,s);
 PIPS[v].forEach(([a,b])=>{const cx=x+a*s/4,cy=y+b*s/4,r=s*.085;const pg=g.createRadialGradient(cx-r*.3,cy-r*.3,r*.1,cx,cy,r);pg.addColorStop(0,'#5a1d10');pg.addColorStop(1,'#2a0d06');g.fillStyle=pg;g.beginPath();g.arc(cx,cy,r,0,7);g.fill()})}
window.BGA={W,D,BAR,RAIL,TR,PW,R,H,PL,X0,X1,Z0,Z1,TX,C,px,pz,pd,lugar,dadoX,campo,cara,vetas,PIPS};
})();
