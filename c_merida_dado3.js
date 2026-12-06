// MDR: el Dado Express (regla tri) en el tablero 3D: rojo con puntos blancos; caras 1, 2, 3 y tres con la flecha del taxi (G.d3 = 4).
// c_merida3d.js lo agrega a sus dados (MDR.mesh) y pone la cara de arriba con MDR.cara(d,G.d3).
const MDR=(()=>{let M=null;
 function tex(v){const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');
  g.fillStyle='#d7261e';g.fillRect(0,0,128,128);g.fillStyle='#fff';g.strokeStyle='#fff';
  if(v<4){const P={1:[[64,64]],2:[[36,36],[92,92]],3:[[32,32],[64,64],[96,96]]}[v];P.forEach(([x,y])=>{g.beginPath();g.arc(x,y,13,0,7);g.fill()})}
  else{g.lineWidth=13;g.lineCap=g.lineJoin='round';g.beginPath();g.moveTo(28,64);g.lineTo(82,64);g.moveTo(64,40);g.lineTo(88,64);g.lineTo(64,88);g.moveTo(102,36);g.lineTo(102,92);g.stroke()}
  const t=new THREE.CanvasTexture(c);t.anisotropy=4;if('colorSpace' in t)t.colorSpace=THREE.SRGBColorSpace;return t}
 const mats=()=>M||(M=[1,2,3,4].map(v=>new THREE.MeshStandardMaterial({map:tex(v),roughness:.4})));
 // caras de la caja: [+x,-x,+y(arriba),-y,+z,-z]
 function mesh(){const m=mats(),d=new THREE.Mesh(new THREE.BoxGeometry(.5,.5,.5),[m[1],m[3],m[0],m[3],m[2],m[3]]);d.castShadow=true;d.userData.r=1;return d}
 function cara(d,v){const m=mats(),n=v>=1&&v<=4?v:1,o=[0,1,2,3].filter(x=>x!==n-1);d.material[2]=m[n-1];d.material[0]=m[o[0]];d.material[4]=m[o[1]];d.material[1]=d.material[3]=d.material[5]=m[o[2]]}
 return{mesh,cara}})();
window.MDR=MDR;
