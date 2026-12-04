// MGEO: geometría del tablero de Mérida para cualquier mapa (32, 40, 48... casillas). El tablero mide 12×12: esquinas de 1.5 y L-1 casillas de 9/(L-1) por lado.
// Lo usan c_merida3d.js, c_merida2d.js y c_merida_poli.js; lee window.MERD (D.use ya armó el mapa de la partida).
(function(){
const D=()=>window.MERD,NB=()=>D().board.length,L=()=>NB()/4,w=()=>9/(L()-1);
const CO=[[5.25,5.25],[-5.25,5.25],[-5.25,-5.25],[5.25,-5.25]];
function cpos(i){const l=L(),s=Math.floor(i/l)%4,j=i%l;if(!j)return CO[s].slice();const t=4.5-(j-.5)*w();return s==0?[t,5.25]:s==1?[-5.25,t]:s==2?[-t,-5.25]:[5.25,-t]}
const side=i=>Math.floor(i/L())%4,cor=i=>i%L()==0,tw=i=>cor(i)?1.5:w();
// casilla bajo un punto del tablero (−1 si cae en el centro o fuera)
function sqAt(x,z){const a=Math.abs(x),b=Math.abs(z),l=L(),q=w(),c=v=>Math.min(l-1,Math.max(1,Math.floor(v/q)+1));if(a>6||b>6||(a<4.5&&b<4.5))return -1;
 if(z>4.5)return x>4.5?0:x<-4.5?l:c(4.5-x);if(z<-4.5)return x<-4.5?2*l:x>4.5?3*l:2*l+c(x+4.5);return x<0?l+c(4.5-z):3*l+c(z+4.5)}
window.MGEO={NB,L,w,cpos,side,cor,tw,sqAt,k:()=>Math.min(1,w()),jail:()=>D().jail,gtj:()=>D().gtj};
})();
