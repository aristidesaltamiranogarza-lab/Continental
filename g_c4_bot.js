// Bot del Conecta 4 de la casa: minimax con poda a poca profundidad (gana si puede, tapa si debe, prefiere el centro).
// Tablero g.b de 42 casillas, fila 0 abajo; 1 = fichas de p[0], 2 = de p[1].
const ORD=[3,2,4,1,5,0,6],DEP=5;
const fila=(b,c)=>{for(let r=0;r<6;r++)if(!b[r*7+c])return r;return -1};
function gana(b,x){const r=x/7|0,c=x%7,v=b[x];
 for(const [dr,dc] of [[0,1],[1,0],[1,1],[1,-1]]){let n=1;
  for(const s of [1,-1]){let rr=r+dr*s,cc=c+dc*s;while(rr>=0&&rr<6&&cc>=0&&cc<7&&b[rr*7+cc]==v){n++;rr+=dr*s;cc+=dc*s}}if(n>=4)return true}return false}
// valor de las ventanas de 4 para v (sin ganador todavía)
function eval4(b,v){const o=3-v;let s=0;
 for(let r=0;r<6;r++)for(let c=0;c<7;c++)for(const [dr,dc] of [[0,1],[1,0],[1,1],[1,-1]]){const r3=r+dr*3,c3=c+dc*3;if(r3<0||r3>5||c3<0||c3>6)continue;
  let m=0,t=0;for(let k=0;k<4;k++){const x=b[(r+dr*k)*7+c+dc*k];if(x==v)m++;else if(x==o)t++}
  if(!t)s+=m==3?5:m==2?2:0;else if(!m)s-=t==3?6:t==2?2:0}
 for(let r=0;r<6;r++)s+=(b[r*7+3]==v)-(b[r*7+3]==o)*1;return s}
function nega(b,v,d,a,bt){let best=-1e9,any=false;
 for(const c of ORD){const r=fila(b,c);if(r<0)continue;any=true;const x=r*7+c;b[x]=v;
  const s=gana(b,x)?1e6+d:d<=1?eval4(b,v):-nega(b,3-v,d-1,-bt,-a);b[x]=0;
  if(s>best)best=s;if(s>a)a=s;if(a>=bt)break}
 return any?best:0}
function pick(g,me){const b=g.b.slice(),v=me+1;let best=-1e9,cs=[];
 for(const c of ORD){const r=fila(b,c);if(r<0)continue;const x=r*7+c;b[x]=v;
  const s=gana(b,x)?1e7:-nega(b,3-v,DEP-1,-1e9,1e9)+Math.random()*1.5;b[x]=0;if(s>best){best=s;cs=[c]}}
 return cs[0]}
module.exports={pick};
