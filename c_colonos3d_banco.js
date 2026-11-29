// c_colonos3d_banco.js — CO3B: el banco de Colonos sobre la mesa 3D. Cinco montones de cartas de recurso (su ilustración arriba) a un lado de la
// rosa de los vientos de la cabecera y el mazo de desarrollo (de espaldas) al otro. Su alto sigue lo que queda en el banco y en el mazo;
// las cartas que se pagan, se cambian o se compran vuelan de aquí y hacia acá (COFX pregunta CO3.banco(r) y CO3.mazo()).
// En unidades de la isla (dentro de IS.g, como el tablero horneado). CO3B.pon(IS) · CO3B.sync(G) · CO3B.pos(r) (r = 0..4 o 'd' el mazo) → Vector3 del mundo.
(function(){
if(typeof THREE==='undefined')return;
const CART='modelos/colonos/cartas/chica/',RN=['madera','ladrillo','lana','trigo','mineral'],GR=.0125,CW=.6,CH=.9,ORL=.55/.62;
let g=null,mon=[],TL=null,GT=null,GB=null,MS=null;
const tex=n=>{TL=TL||new THREE.TextureLoader();const t=TL.load(CART+n+'.webp');t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t};
function monton(img,x,z,ry){const o=new THREE.Group();o.position.set(x,0,z);o.rotation.y=ry;
 GB=GB||new THREE.BoxGeometry(CW,1,CH).translate(0,.5,0);GT=GT||new THREE.PlaneGeometry(CW*.995,CH*.995).rotateX(-Math.PI/2);   // arriba de la carta hacia la cabecera: se lee desde tu lado
 MS=MS||new THREE.MeshStandardMaterial({color:'#E6D6B5',roughness:.9});
 const b=new THREE.Mesh(GB,MS),t=new THREE.Mesh(GT,new THREE.MeshStandardMaterial({map:tex(img),roughness:.75}));b.castShadow=b.receiveShadow=true;t.receiveShadow=true;
 o.add(b,t);o.userData={b,t};g.add(o);return o}
function alto(o,n){const h=Math.max(GR,n*GR);o.visible=n>0;o.userData.b.scale.y=h;o.userData.t.position.y=h+.002}
const CO3B=window.CO3B={
 // IS: CO3K.isla; hz: medio largo de la mesa en unidades de la mesa; HS: escala de la isla
 pon(IS,hz,HS){if(!IS||!IS.g)return;if(g&&g.parent)g.parent.remove(g);g=new THREE.Group();g.name='banco';mon=[];
  const by=hz/HS+ORL-.45+.03,ymar=Math.max(...IS.box.map(p=>Math.abs(p[1])))+1.3,yb=by-.58,R=Math.min(1.25,(yb-ymar)/2-.1),zc=-(ymar+yb)/2;   // como la rosa de blender/colonos_pano.py
  RN.forEach((n,i)=>mon.push(monton(n,-(R+.62)-(4-i)*.76,zc+(i%2?.06:-.04),(i*37%7-3)*.012)));
  mon.push(monton('dev_dorso',R+.75,zc,.03));IS.g.add(g)},
 sync(G){if(!g||!G)return;(G.bank||[]).forEach((n,i)=>mon[i]&&alto(mon[i],n));if(mon[5])alto(mon[5],typeof G.deck=='number'?G.deck:(G.deck||[]).length)},
 pos(r){const o=mon[r==='d'?5:r];if(!o||!o.visible)return null;const v=new THREE.Vector3(0,o.userData.t.position.y,0);return o.localToWorld(v)}};
})();
