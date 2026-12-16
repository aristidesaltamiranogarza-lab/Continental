// node blender/colonos_tablero/forma.js → forma.json: las islas de COLD (base, grande y los 4 tableros de Navegantes) para blender/colonos_tablero.py.
// Por escenario: centros, contorno de la costa (en orden), puertos (orilla e, su loseta), centro c como CO3K.isla y el tamaño de la mesa (hx,hz) como c_colonos3d.js.
const D=require('../../colonos_data.js'),fs=require('fs'),HS=.62,out={};
function hull(P){P=P.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const cr=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]),L=[],R=[];
 for(const p of P){while(L.length>1&&cr(L[L.length-2],L[L.length-1],p)<=0)L.pop();L.push(p)}
 for(let i=P.length-1;i>=0;i--){const p=P[i];while(R.length>1&&cr(R[R.length-2],R[R.length-1],p)<=0)R.pop();R.push(p)}return L.slice(0,-1).concat(R.slice(0,-1))}
function rodea(P,d,seg){let A=0;const n=P.length;for(let i=0;i<n;i++){const a=P[i],b=P[(i+1)%n];A+=a[0]*b[1]-b[0]*a[1]}const s=A>0?1:-1,o=[];
 const nr=(a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1;return s>0?[dy/l,-dx/l]:[-dy/l,dx/l]};
 for(let i=0;i<n;i++){const p=P[i],n1=nr(P[(i-1+n)%n],p),n2=nr(p,P[(i+1)%n]),a1=Math.atan2(n1[1],n1[0]),da=Math.atan2(n1[0]*n2[1]-n1[1]*n2[0],n1[0]*n2[0]+n1[1]*n2[1]);
  for(let j=0;j<=seg;j++){const a=a1+da*j/seg;o.push([p[0]+Math.cos(a)*d,p[1]+Math.sin(a)*d])}}return o}
for(const k of ['base','grande','islas','islas6','niebla','niebla6']){const b=D.board(k,k=='base',(s=>()=>(s=(s*16807)%2147483647)/2147483647)(7)),g=D.geo(b.hx),P=hull(g.V.map(v=>[v.x,v.y]));
 const xs=P.map(p=>p[0]),ys=P.map(p=>p[1]),c=[(Math.min(...xs)+Math.max(...xs))/2,(Math.min(...ys)+Math.max(...ys))/2];
 const box=rodea(P.map(p=>[p[0]-c[0],p[1]-c[1]]),1.27,2),ax=Math.max(...box.map(p=>Math.abs(p[0])))*HS,az=Math.max(...box.map(p=>Math.abs(p[1])))*HS;
 const hx=Math.max(4.2,ax+.75),hz=Math.max(hx+1,az+1.5);
 // contorno: orillas de costa encadenadas por sus esquinas
 const ce=g.coast.map(x=>g.E[x.e].v.slice()),loop=[ce[0][0],ce[0][1]],used=new Set([0]);
 while(used.size<ce.length){const last=loop[loop.length-1];const i=ce.findIndex((v,j)=>!used.has(j)&&v.includes(last));if(i<0)break;used.add(i);const n=ce[i][0]==last?ce[i][1]:ce[i][0];if(n===loop[0])break;loop.push(n)}
 out[k]={c,hx:hx/HS,hz:hz/HS,H:g.H.map(h=>[h.x,h.y]),costa:loop.map(v=>[g.V[v].x,g.V[v].y]),
  ...(D.ESC[k].mapa?{islas:D.costas(b.hx).map(L=>L.map(v=>[g.V[v].x,g.V[v].y]))}:{}),   // Navegantes: costa de cada isla (la niebla cuenta como tierra); costa = borde del tablero
  puertos:b.ports.map(p=>({e:p.e,h:[g.H[p.h].x,g.H[p.h].y],m:[g.E[p.e].x,g.E[p.e].y],v:g.E[p.e].v.map(v=>[g.V[v].x,g.V[v].y])}))}}
fs.writeFileSync(__dirname+'/forma.json',JSON.stringify(out));for(const k in out)console.log(k,'costa',out[k].costa.length,'puertos',out[k].puertos.length,'mesa',out[k].hx.toFixed(2),out[k].hz.toFixed(2),'c',out[k].c)
