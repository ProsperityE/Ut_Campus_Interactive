import * as THREE from 'three'
import {heightAt} from './elevation.js'
import {pointInPolygon} from '../core/geo.js'

// Break facade hedges at entrances and mapped pavements.
export function hedgeRows(data,records,paved,random) {
  for (const b of data.buildings) {
    if (!b.ref || b.height<5 || ['std','stadiumWing'].includes(b.landmark)) continue
    const ring=b.rings[0]
    ring.forEach(([x,z],i)=>{
      const [u,v]=ring.at(i-1), n=Math.hypot(u-x,v-z)
      if(n<12 || (i%2 && !b.landmark))return
      const sign=pointInPolygon((x+u)*.5+(v-z)/n,(z+v)*.5-(u-x)/n,b.rings)?-1:1
      for(let t=1.7;t<n-1;t+=1.22){
        const px=x+(u-x)*t/n+sign*(v-z)*1.15/n, pz=z+(v-z)*t/n-sign*(u-x)*1.15/n
        if(b.doors.some(d=>Math.hypot(d.x-px,d.z-pz)<4.4)||paved(px,pz)||pointInPolygon(px,pz,b.rings)) continue
        const matrix=new THREE.Matrix4().makeRotationY(random()*6.28)
        matrix.scale(new THREE.Vector3(.34,.19+.05*random(),.31)).setPosition(px,heightAt(px,pz)-.39,pz)
        records.push({x:px,z:pz,kind:'shrub',bed:true,matrix,tint:new THREE.Color(0x95b373)})
        if (b.landmark && t%6<1.24) data.beds.push({x:px,z:pz,y:heightAt(px,pz)+.12})
      }
    })
  }
}

export function flowerBeds(scene,beds){
  const pos=[], colors=[]
  function tri(a,b,c,tint){
    pos.push(...a,...b,...c)
    const {r,g,b:blue}=new THREE.Color(tint)
    colors.push(.5*r,.5*g,.5*blue,r,g,blue,r,g,blue)
  }
  for(let i=0;i<40;i++){
    const a=i*2.4,x=Math.cos(a),z=Math.sin(a),h=.43+.2*Math.cos(i*39)
    const r=.23+.12*Math.sin(29*i)
    tri([x*.12,0,z*.12],[x*.14-z*.088,.03,z*.14+x*.088],[x*r,h,z*r],
      i%3?0x749344:0xbbc765)
    if(i%3===0)for(let j=0;j<5;j++){
      const q=j*Math.PI*.4
      const end=t=>[x*r+.076*Math.cos(t),h+.049,z*r+.076*Math.sin(t)]
      tri([x*r,h-.035,z*r],end(q),end(q+1),i%2?0xffc643:0xff6b1e)
    }
  }
  const geo=new THREE.BufferGeometry()
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3))
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3))
  geo.computeVertexNormals()
  const mesh=new THREE.InstancedMesh(geo,new THREE.MeshLambertMaterial({
    vertexColors:true,side:THREE.DoubleSide}),beds.length)
  mesh.receiveShadow=true
  mesh.frustumCulled=false
  scene.add(mesh)
  const m=new THREE.Matrix4()
  return eye=>{
    mesh.count=0
    beds.forEach(({x,y,z},i)=>{
      if((eye.x-x)**2+(eye.z-z)**2<72**2)
        mesh.setMatrixAt(mesh.count++,m.makeRotationY(i*17).setPosition(x,y,z))
    })
    mesh.visible=mesh.count>0
    mesh.instanceMatrix.needsUpdate=true
  }
}
