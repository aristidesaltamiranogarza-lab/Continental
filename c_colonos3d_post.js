// c_colonos3d_post.js — CO3X: miniatura y color de Ultra (U4.3–4 de COLONOS_ULTRA.md). Solo Ultra; ?u=nopost lo apaga.
// Miniatura: la casa de fondo (FONDO.pinta ya la dibujó) se copia, se desenfoca a 1/2 y 1/4 de resolución y se vuelve a poner mezclada según
// la distancia al centro de la isla en pantalla. La máscara es la profundidad: todo lo de la mesa (isla, piezas, personajes, cartas) se dibuja
// después, encima y nítido, así que nunca se desenfoca; la interfaz es HTML y no se toca. Color: curva cálida suave (sin bloom) en el mismo
// pase para la casa y como CustomToneMapping para la escena del juego.
// c_colonos3d.js: tras FONDO.pinta → CO3X.fondo(R,cx,cy,r) (centro y radio de la isla en 0–1 de la altura); antes de R.render → CO3X.tono(R).
(function(){
if(typeof THREE==='undefined')return;
const OFF=/[?&]u=[^&]*nopost/.test(location.search);
// curva en sRGB: S suave, sombras un poco levantadas, tibio (+r, −b)
const CURVA=`vec3 coCurva(vec3 s){s=clamp(s,0.,1.);s=mix(s,s*s*(3.-2.*s),.22);s=s*.97+.025;return clamp(s*vec3(1.035,1.,.95),0.,1.);}`;
const TM=THREE.ShaderChunk.tonemapping_pars_fragment;
if(TM&&/vec3 CustomToneMapping\( vec3 color \) \{ return color; \}/.test(TM))THREE.ShaderChunk.tonemapping_pars_fragment=TM.replace(/vec3 CustomToneMapping\( vec3 color \) \{ return color; \}/,
 CURVA+'\nvec3 CustomToneMapping( vec3 color ) { color*=toneMappingExposure; vec3 s=pow(max(color,0.),vec3(1./2.2)); return pow(coCurva(s),vec3(2.2)); }');
const okTM=THREE.ShaderChunk.tonemapping_pars_fragment!==TM;
const VS='varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,0.,1.);}';
const mat=(fs,u)=>new THREE.ShaderMaterial({uniforms:u,vertexShader:VS,fragmentShader:fs,depthTest:false,depthWrite:false,transparent:false,toneMapped:false});
// 9 muestras gaussianas en una dirección (separable)
const BL=`uniform sampler2D t;uniform vec2 d;varying vec2 vU;void main(){vec4 c=texture2D(t,vU)*.227;
 c+=(texture2D(t,vU+d*1.385)+texture2D(t,vU-d*1.385))*.316;c+=(texture2D(t,vU+d*3.23)+texture2D(t,vU-d*3.23))*.0703;gl_FragColor=c;}`;
const DN=`uniform sampler2D t;uniform vec2 d;varying vec2 vU;void main(){gl_FragColor=.25*(texture2D(t,vU+d*vec2(-.5,-.5))+texture2D(t,vU+d*vec2(.5,-.5))+texture2D(t,vU+d*vec2(-.5,.5))+texture2D(t,vU+d*vec2(.5,.5)));}`;
const MX=`uniform sampler2D t,b1,b2;uniform vec2 c;uniform float a,r;varying vec2 vU;${CURVA}
void main(){vec2 p=(vU-c)*vec2(a,1.);float w=smoothstep(r*.85,r*2.1,length(p));vec3 s=texture2D(t,vU).rgb;
 s=mix(s,texture2D(b1,vU).rgb,smoothstep(0.,.55,w));s=mix(s,texture2D(b2,vU).rgb,smoothstep(.45,1.,w));gl_FragColor=vec4(coCurva(s),1.);}`;
let S=null;const V0=new THREE.Vector2(),DB=new THREE.Vector2();
function arma(){const q=new THREE.Mesh(new THREE.PlaneGeometry(2,2));q.frustumCulled=false;const sc=new THREE.Scene();sc.add(q);
 const rt=()=>new THREE.WebGLRenderTarget(4,4,{depthBuffer:false,generateMipmaps:false,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter});
 S={q,sc,cam:new THREE.Camera(),A:rt(),B:rt(),C:rt(),D:rt(),ft:null,w:0,h:0,
  dn:mat(DN,{t:{value:null},d:{value:new THREE.Vector2()}}),bl:mat(BL,{t:{value:null},d:{value:new THREE.Vector2()}}),
  mx:mat(MX,{t:{value:null},b1:{value:null},b2:{value:null},c:{value:new THREE.Vector2(.5,.5)},a:{value:1},r:{value:.3}})}}
function tam(w,h){if(S.w===w&&S.h===h)return;S.w=w;S.h=h;if(S.ft)S.ft.dispose();S.ft=new THREE.FramebufferTexture(w,h);S.ft.minFilter=S.ft.magFilter=THREE.LinearFilter;
 const w2=Math.max(1,w>>1),h2=Math.max(1,h>>1),w4=Math.max(1,w>>2),h4=Math.max(1,h>>2);S.A.setSize(w2,h2);S.B.setSize(w2,h2);S.C.setSize(w4,h4);S.D.setSize(w4,h4)}
function pase(R,m,src,dst,dx,dy){m.uniforms.t.value=src;if(m.uniforms.d)m.uniforms.d.value.set(dx,dy);S.q.material=m;R.setRenderTarget(dst);R.render(S.sc,S.cam)}
const on=()=>!OFF&&!!(window.coUltra&&coUltra());
const CO3X=window.CO3X={
 on,
 fondo(R,cx,cy,r){if(!on())return false;if(!S)arma();R.getDrawingBufferSize(DB);const w=DB.x|0,h=DB.y|0;if(w<8||h<8)return false;tam(w,h);
  const rt0=R.getRenderTarget(),ac=R.autoClear,tm=R.toneMapping;R.autoClear=false;R.toneMapping=THREE.NoToneMapping;
  R.setRenderTarget(null);R.copyFramebufferToTexture(V0,S.ft);
  pase(R,S.dn,S.ft,S.A,1/w,1/h);pase(R,S.bl,S.A.texture,S.B,1/S.A.width,0);pase(R,S.bl,S.B.texture,S.A,0,1/S.A.height);
  pase(R,S.dn,S.A.texture,S.C,1/S.A.width,1/S.A.height);pase(R,S.bl,S.C.texture,S.D,1.5/S.C.width,0);pase(R,S.bl,S.D.texture,S.C,0,1.5/S.C.height);
  const u=S.mx.uniforms;u.t.value=S.ft;u.b1.value=S.A.texture;u.b2.value=S.C.texture;u.c.value.set(cx,cy);u.a.value=w/h;u.r.value=r;S.q.material=S.mx;R.setRenderTarget(null);R.render(S.sc,S.cam);
  R.setRenderTarget(rt0);R.autoClear=ac;R.toneMapping=tm;return true},
 // tono cálido para la escena del juego; devuelve el toneMapping anterior para dejarlo como estaba
 tono(R){const a=R.toneMapping;if(on()&&okTM){R.toneMapping=THREE.CustomToneMapping;R.toneMappingExposure=1}return a}};
})();
