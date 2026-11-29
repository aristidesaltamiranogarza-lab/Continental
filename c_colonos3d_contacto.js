// c_colonos3d_contacto.js — CO3O: oclusión de contacto (U4.2 de COLONOS_ULTRA.md). Sombra difusa bajo poblados, ciudades, caminos y ladrón:
// una sola InstancedMesh de calcomanías (textura radial transparente) en el marco de tbl. Alto y Ultra; Medio no cambia. ?u=nocontacto la apaga.
// Las fichas de número no llevan: en Alto flotan a propósito y ya tienen su sombra. Cada cuadro: CO3O.paso(tbl,piezas,rob,YT,alto).
(function(){
if(typeof THREE==='undefined')return;
const OFF=/[?&]u=[^&]*nocontacto/.test(location.search),N=220,M=new THREE.Matrix4(),Q=new THREE.Quaternion(),Q0=new THREE.Quaternion(),P=new THREE.Vector3(),S=new THREE.Vector3(),E=new THREE.Euler(),B=new THREE.Box3(),Z=new THREE.Vector3();
let im=null,dad=null;
function tex(){const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);
 g.addColorStop(0,'rgba(0,0,0,1)');g.addColorStop(.45,'rgba(0,0,0,.7)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,64,64);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t}
function arma(tbl){const g=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),m=new THREE.MeshBasicMaterial({map:tex(),transparent:true,opacity:.42,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,toneMapped:false});
 im=new THREE.InstancedMesh(g,m,N);im.frustumCulled=false;im.renderOrder=1;im.count=0;im.castShadow=im.receiveShadow=false;tbl.add(im);dad=tbl}
// huella de la pieza sin su giro ni su escala (se calcula una vez; la escala viva hace que crezca con la pieza)
function huella(o){let h=o.userData._co;if(h)return h;Q.copy(o.quaternion);S.copy(o.scale);o.quaternion.copy(Q0);o.scale.set(1,1,1);o.updateMatrixWorld(true);
 B.setFromObject(o);B.getSize(Z);o.quaternion.copy(Q);o.scale.copy(S);o.updateMatrixWorld(true);return o.userData._co={x:Z.x,z:Z.z}}
function pon(o,i,yt){const h=huella(o),k=Math.max(0,1-Math.max(0,o.position.y-yt)/.6);if(k<=0)return i;E.set(0,o.rotation.y,0);Q.setFromEuler(E);
 P.set(o.position.x,yt+.003,o.position.z);S.set((h.x*1.25+.06)*o.scale.x*k,1,(h.z*1.25+.06)*o.scale.z*k);im.setMatrixAt(i,M.compose(P,Q,S));return i+1}
const CO3O=window.CO3O={
 paso(tbl,piezas,rob,yt,alto){if(OFF)return;if(!alto){if(im)im.visible=false;return}if(!im||dad!==tbl){if(im&&im.parent)im.parent.remove(im);arma(tbl)}im.visible=true;
  let i=0;piezas.forEach(p=>{if(i<N&&p.parent&&p.visible)i=pon(p,i,yt)});if(rob&&rob.parent&&rob.visible&&i<N)i=pon(rob,i,yt);im.count=i;im.instanceMatrix.needsUpdate=true}};
})();
