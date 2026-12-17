// c_colonos3d_niebla.js — CO3N: niebla volumétrica de Navegantes sobre los hex tapados (t 8), sin loseta: flota sobre el agua.
// Raymarching en una caja por hex con ruido 3D Perlin-Worley (32³, se hace una vez): bordes que se deshilachan y se juntan con el hex
// vecino, más espesa al ras del agua (bruma), cimas que varían y deriva con el viento. Ultra: 30 pasos y luz propia (sombra dentro
// de la nube); Alto: 14 pasos; Medio: 7. CO3N.hex(h,i) lo llama CO3K.terreno; CO3N.vete(g) la disuelve al revelar (retile, la
// niebla sube y se abre); CO3N.paso(now) en cada cuadro. ?u=noniebla vuelve a las nubes de código.
(function(){
if(typeof THREE==='undefined')return;
const OFF=/[?&]u=[^&]*noniebla/.test(location.search),RMo=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const Y0=.125,Y1=1.05,RB=1.5;   // del agua (Z_AGUA) a por encima de los árboles; RB: la caja deja que se desborde un poco
const cal=()=>window.coCal?coCal():'alto',PAS={ultra:36,alto:16,medio:8};
const UT={value:0},UL={value:new THREE.Vector3(.35,.85,.4).normalize()},col=h=>new THREE.Color(h);
const UC={uA:{value:col('#FBF8F1')},uB:{value:col('#66737F')},uW:{value:col('#B9C5CA')}};   // luz, sombra, bruma al ras del agua
let TX=null,GEO=null,luzOk=false;const vivos=new Set(),idas=[];
// ruido periódico: value noise fbm + Worley invertido (cimas en coliflor), en un solo canal
function ruido(){const N=32,d=new Uint8Array(N*N*N);
 const h=(x,y,z,s)=>{let n=(Math.imul(x,73856093)^Math.imul(y,19349663)^Math.imul(z,83492791)^Math.imul(s,668265263))>>>0;n=Math.imul(n^(n>>>13),1274126177)>>>0;return((n^(n>>>16))&65535)/65535};
 const sm=t=>t*t*(3-2*t),lp=(a,b,t)=>a+(b-a)*t;
 const vn=(x,y,z,P,s)=>{const X=Math.floor(x),Y=Math.floor(y),Z=Math.floor(z),fx=sm(x-X),fy=sm(y-Y),fz=sm(z-Z),c=(i,j,k)=>h((X+i)%P,(Y+j)%P,(Z+k)%P,s);
  return lp(lp(lp(c(0,0,0),c(1,0,0),fx),lp(c(0,1,0),c(1,1,0),fx),fy),lp(lp(c(0,0,1),c(1,0,1),fx),lp(c(0,1,1),c(1,1,1),fx),fy),fz)};
 const wor=(C,s)=>{const P=[];for(let i=0;i<C*C*C;i++)P.push([h(i,1,2,s),h(i,3,4,s),h(i,5,6,s)]);
  return(x,y,z)=>{x*=C;y*=C;z*=C;const X=Math.floor(x),Y=Math.floor(y),Z=Math.floor(z);let m=9;
   for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k++){const a=X+i,b=Y+j,c=Z+k,q=P[((a%C+C)%C)+C*(((b%C+C)%C)+C*((c%C+C)%C))],
    dx=a+q[0]-x,dy=b+q[1]-y,dz=c+q[2]-z,e=dx*dx+dy*dy+dz*dz;if(e<m)m=e}return Math.sqrt(m)}};
 const w4=wor(4,7),w8=wor(8,9);
 for(let z=0;z<N;z++)for(let y=0;y<N;y++)for(let x=0;x<N;x++){const u=x/N,v=y/N,w=z/N;
  const f=vn(u*4,v*4,w*4,4,1)*.55+vn(u*8,v*8,w*8,8,2)*.3+vn(u*16,v*16,w*16,16,3)*.15,
   wo=1-Math.min(1,w4(u,v,w)*.95)*.65-Math.min(1,w8(u,v,w)*.95)*.35,
   r=Math.min(1,Math.max(0,(f-(1-wo)*.55)/(1-(1-wo)*.55)*.75+wo*.25));   // remapeo Perlin-Worley
  d[x+N*(y+N*z)]=Math.round(r*255)}
 const t=new THREE.Data3DTexture(d,N,N,N);t.format=THREE.RedFormat;t.type=THREE.UnsignedByteType;t.minFilter=t.magFilter=THREE.LinearFilter;
 t.wrapS=t.wrapT=t.wrapR=THREE.RepeatWrapping;t.unpackAlignment=1;t.needsUpdate=true;return t}
const VS=`varying vec3 vL,vC;void main(){vL=position;vC=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const FS=`precision highp sampler3D;uniform sampler3D uN;uniform float uT,uV;uniform vec3 uL,uA,uB,uW,uO,uM0,uM1;varying vec3 vL,vC;
const float Y0=${Y0},Y1=${Y1},RB=${RB},RZ=${(RB/Math.cos(Math.PI/6)).toFixed(4)};
// borde por lado (k·60° desde +x): sin vecino de niebla se deshilacha hacia el agua; con vecino corta justo en la orilla y el vecino sigue
float lado(vec2 p,vec2 n,float r,float v,float sh){float e=dot(p,n)-.8660254+r;return mix(1.-smoothstep(-.5,.32,e),mix(1.-step(0.,e-r),1.,sh),v);}   // sh: muestra de sombra, ve la niebla del vecino
float dens(vec3 p,float sh,out float hy){p.y-=uV*.35;hy=clamp((p.y-Y0)/(Y1-Y0),0.,1.);
 vec3 w=vec3(uT*.03,-uT*.004,uT*.018),q=p+uO;   // ruido en coordenadas del tablero: continuo entre hex
 vec2 a=mat2(.8,-.6,.6,.8)*q.xz,b=mat2(.34,.94,-.94,.34)*q.xz;   // ejes girados y escalas que no cuadran con el hex: sin patrón que se repita
 float n=texture(uN,vec3(a.x*.23,q.y*.55,a.y*.23)+w).r,m=texture(uN,vec3(b.x*1.07,q.y*1.4,b.y*1.07)-w*1.8+.37).r,g=texture(uN,vec3(b.x*.071,.31,b.y*.071)+w*.3).r,f=n*.68+m*.32;
 float r=(m-.5)*.55+(n-.5)*.35;vec2 x=p.xz;float bor=lado(x,vec2(1,0),r,uM0.x,sh)*lado(x,vec2(.5,.8660254),r,uM0.y,sh)*lado(x,vec2(-.5,.8660254),r,uM0.z,sh)*lado(x,vec2(-1,0),r,uM1.x,sh)*lado(x,vec2(-.5,-.8660254),r,uM1.y,sh)*lado(x,vec2(.5,-.8660254),r,uM1.z,sh);
 float top=.34+.4*smoothstep(.25,.85,n*.55+g*.45);   // lomas anchas y bajas (cúmulo), nunca torres; g: bancos grandes                                         // cima de cada bulto
 float alt=smoothstep(0.,.04,hy)*(1.-smoothstep(top-.4,top,hy));   // caída ancha: la cima se redondea
 float d=max(smoothstep(.4,.7,f+.2*(1.-hy))*alt,(1.-smoothstep(.05,.22,hy))*1.1)*bor;            // más espesa abajo: bruma sobre el agua
 return max(0.,d-uV*(1.1-.5*f));}
void main(){vec3 ro=vC,rd=normalize(vL-vC),iv=1./rd,t0=(vec3(-RB,Y0,-RZ)-ro)*iv,t1=(vec3(RB,Y1,RZ)-ro)*iv,a3=min(t0,t1),b3=max(t0,t1);
 float a=max(max(a3.x,a3.y),max(a3.z,0.)),b=min(min(b3.x,b3.y),b3.z);if(b<=a)discard;
 float ds=(b-a)/float(PAS),j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),T=1.,hy,h2;vec3 C=vec3(0);
 for(int i=0;i<PAS;i++){vec3 p=ro+rd*(a+(float(i)+j)*ds);float d=dens(p,0.,hy);if(d<.004)continue;
  #ifdef LUZ
  float li=exp(-(dens(p+uL*.12,1.,h2)+dens(p+uL*.3,1.,h2)*.7)*3.6);li=mix(li,1.,.12*hy);
  #else
  float li=.5+.5*smoothstep(0.,.8,hy);
  #endif
  vec3 c=mix(uB,uA,li);c=mix(uW,c,smoothstep(0.,.3,hy))*mix(.82,1.,smoothstep(0.,.6,hy));
  float ab=1.-exp(-d*11.*ds);C+=T*ab*c;T*=1.-ab;if(T<.015)break;}
 float al=1.-T;if(al<.002)discard;gl_FragColor=vec4(C/al,al);   // sin premultiplicar: a sRGB se pasa el color, no color·alfa (si no, brillan las uniones)
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
const def=()=>{const q=cal(),D={PAS:PAS[q]||14};if(q==='ultra'&&!RMo())D.LUZ=1;return D};
function mat(i){if(!TX)TX=ruido();const m=new THREE.ShaderMaterial({vertexShader:VS,fragmentShader:FS,defines:def(),transparent:true,depthWrite:false,
 side:THREE.FrontSide,blending:THREE.NormalBlending,
 uniforms:{uN:{value:TX},uT:UT,uL:UL,uV:{value:0},uO:{value:new THREE.Vector3()},uM0:{value:new THREE.Vector3()},uM1:{value:new THREE.Vector3()},...UC}});return m}
function hex(h,i){if(!GEO){GEO=new THREE.CylinderGeometry(RB,RB,Y1-Y0,6,1);GEO.scale(1/Math.cos(Math.PI/6),1,1/Math.cos(Math.PI/6));GEO.translate(0,(Y0+Y1)/2,0)}
 const m=new THREE.Mesh(GEO,mat(i));m.renderOrder=2;m.frustumCulled=true;m.onBeforeRender=luz;vivos.add(m);
 const g=new THREE.Group();g.add(m);return{g,mat:{color:new THREE.Color(1,1,1)},i,niebla:true}}
// la luz de la escena (la primera direccional) da la dirección de la sombra dentro de la nube
function luz(r,sc){if(luzOk)return;luzOk=true;sc.traverse(o=>{if(o.isDirectionalLight&&luzOk===true){luzOk=2;UL.value.copy(o.position).sub(o.target.position).normalize()}})}
function vete(g){const m=g.children[0];if(!m||!m.material||!m.material.uniforms){if(g.parent)g.parent.remove(g);return}idas.push({g,m,t0:performance.now(),dur:RMo()?300:1700})}
// vecinos: hex de niebla a √3 en cada uno de los 6 lados; su lado vale 1-uV del vecino (al revelarse uno, el borde se abre poco a poco)
const DIR=[0,1,2,3,4,5].map(k=>[Math.cos(k*Math.PI/3),Math.sin(k*Math.PI/3)]);let vT=0;
function vecinos(){vivos.forEach(m=>{if(!m.parent||!m.parent.parent){vivos.delete(m);m.material.dispose()}});const L=[...vivos];L.forEach(m=>{const a=m.parent.position;m.userData.v=DIR.map(([dx,dz])=>
 L.find(o=>o!==m&&o.parent.parent===m.parent.parent&&Math.hypot(o.parent.position.x-a.x-dx*1.7320508,o.parent.position.z-a.z-dz*1.7320508)<.15)||null)})}
function paso(now){UT.value=RMo()?0:now/1000;if(now-vT>500){vT=now;vecinos()}
 vivos.forEach(m=>{const u=m.material.uniforms,g=m.parent;if(!g)return;u.uO.value.set(g.position.x,0,g.position.z);const v=m.userData.v||[],s=k=>v[k]?1-v[k].material.uniforms.uV.value:0;
  u.uM0.value.set(s(0),s(1),s(2));u.uM1.value.set(s(3),s(4),s(5))});
 for(let k=idas.length-1;k>=0;k--){const a=idas[k],x=Math.min(1,(now-a.t0)/a.dur);a.m.material.uniforms.uV.value=1-Math.pow(1-x,2);
  if(x>=1){idas.splice(k,1);if(a.g.parent)a.g.parent.remove(a.g);a.m.material.dispose();vivos.delete(a.m)}}}
addEventListener('co-cal',()=>{const D=def();vivos.forEach(m=>{if(!m.parent){vivos.delete(m);return}m.material.defines=D;m.material.needsUpdate=true})});
window.CO3N={on:()=>!OFF,hex,vete,paso,vivos};
})();
