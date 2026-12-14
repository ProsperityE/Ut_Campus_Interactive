import * as THREE from 'three'
import {quality} from '../core/quality.js'

// A single unit moulding supplies piers, mullions, beams and ironwork.
// Generate a seamless, shallow stone grain normal map for the near pass.
function grain(){
  const n=64, pixels=new Uint8Array(n*n*4)
  let seed=1903
  for(let i=0;i<pixels.length;i+=4){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    pixels.set([120+(seed&15),120+((seed>>8)&15),255,255],i)
  }
  const t=new THREE.DataTexture(pixels,n,n)
  t.wrapS=t.wrapT=THREE.RepeatWrapping
  t.minFilter=THREE.LinearMipmapLinearFilter
  t.magFilter=THREE.LinearFilter
  t.generateMipmaps=true
  t.needsUpdate=true
  return t
}

export function createTrim(scene){
  const groups=new Map(), active=[]
  const geometry=new THREE.BoxGeometry()
  const material=new THREE.MeshStandardMaterial({roughness:.87,normalMap:grain()})
  function forBuilding(b,level){
    const items=[]
    groups.set(b,items)
    return (at,x,y,z,w,h,d,color,angle=0)=>{
      const p=at(x,y,z),q=at(x+1,y,z)
      const matrix=new THREE.Matrix4().makeRotationY(Math.atan2(p[2]-q[2],q[0]-p[0]))
      if(angle)matrix.multiply(new THREE.Matrix4().makeRotationZ(angle))
      matrix.scale(new THREE.Vector3(w,h,d)).setPosition(p[0],p[1]+level,p[2])
      items.push({matrix,color})
    }
  }
  function finish(){
    const tint=new THREE.Color()
    for(const items of groups.values()){
      if(!items.length)continue
      const mesh=new THREE.InstancedMesh(geometry,material,items.length)
      mesh.name='Landmark trim'
      items.forEach(({matrix,color},i)=>{
        mesh.setMatrixAt(i,matrix)
        mesh.setColorAt(i,tint.set(color))
      })
      mesh.receiveShadow=true
      mesh.computeBoundingSphere()
      active.push(mesh)
      scene.add(mesh)
    }
    groups.clear()
  }
  function update(camera){
    for(const mesh of active)mesh.visible=mesh.boundingSphere.distanceToPoint(camera.position)<130*quality.detail
  }
  return {forBuilding,finish,update}
}
