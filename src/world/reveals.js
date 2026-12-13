import {quality} from '../core/quality.js'
import * as THREE from 'three'
import { windowLayout } from './facades.js'
import { Masonry, frame, block } from './masonry.js'

// The pane is on the original wall plane. Stone jambs and an extruded
// arch project in front of it, with darker returns down to the glass.
function surround(arch) {
  const b=new Masonry(), at=frame(0,0,0,1)
  const rim=0xffffff, shade=0x918070
  const line=[[-.5,0],[-.5,arch?.72:1]]
  if (arch) for(let j=1;j<=10;j++){
    const a=Math.PI*j/10
    line.push([-.5*Math.cos(a),.72+.28*Math.sin(a)])
  }
  else line.push([.5,1])
  line.push([.5,0])
  const outer=([x,y])=>[x*1.14,y*1.055]
  for(let i=1;i<line.length;i++){
    const a=line[i-1], c=line[i], d=outer(a), e=outer(c)
    b.face([[...a,0],[...a,1],[...c,1],[...c,0]],shade)
    b.face([[...a,1],[...d,1],[...e,1],[...c,1]],rim)
    b.face([[...d,1],[...d,0],[...e,0],[...e,1]],0xb4a18f)
  }
  block(b,at,0,-.025,.66,1.23,.055,1.42,rim,true)
  return b.mesh(new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}))
}

export function createReveals(scene) {
  const buckets=new Map(), groups=[]
  for(const arch of [false,true]){
    const {geometry,material}=surround(arch)
    const mesh=new THREE.InstancedMesh(geometry,material,2304)
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    mesh.count=0
    mesh.receiveShadow=true
    mesh.frustumCulled=false
    scene.add(mesh)
    groups.push(mesh)
  }
  function row(at,level,offset,span,bays,bottom,h,style,ground){
    const {arch,openingRatio,height,y,width,gap}=windowLayout(style,ground)
    if(!openingRatio || style.material==='parking' || width<12 || h<1) return
    const step=span/bays
    const [ax,,az]=at(0,0), [bx,,bz]=at(1,0)
    const angle=Math.atan2(az-bz,bx-ax)
    for(let b=0;b<bays;b++) for(let i=0;i<style.columns;i++){
      const u=(1-openingRatio)/2+(i*(width+gap)+width*.5)/256
      const [x,,z]=at(offset+step*(b+u),0)
      const key=Math.floor(x/64)+Math.floor(z/64)*1000
      if (!buckets.has(key)) buckets.set(key,[])
      buckets.get(key).push({x,z,y:level+bottom+(1-(y+height)/256)*h,angle,
        width:step*width/256,h:height*h/256,arch:arch?1:0,
        depth:style.feature==='concrete-ribbons'?.48:style.cornice==='carved'?.21:.105,
        tint:style.trim})
    }
  }
  const matrix=new THREE.Matrix4(), size=new THREE.Vector3(), tint=new THREE.Color()
  const last=new THREE.Vector3(Infinity,0,0)
  let revision
  function update(camera){
    const pos=camera.position
    if(last.distanceToSquared(pos)<4 && revision===quality.revision) return
    revision=quality.revision
    last.copy(pos)
    for(const g of groups) g.count=0
    const column=Math.floor(pos.x/64), line=Math.floor(pos.z/64)
    for(let i=column-1;i<=column+1;i++) for(let j=line-1;j<=line+1;j++){
      for(const r of buckets.get(i+j*1000)??[]){
        if((r.x-pos.x)**2+(r.z-pos.z)**2+(r.y-pos.y)**2>(49*quality.detail)**2) continue
        const mesh=groups[r.arch]
        if(mesh.count===mesh.instanceMatrix.count) continue
        matrix.makeRotationY(r.angle).scale(size.set(r.width,r.h,r.depth)).setPosition(r.x,r.y,r.z)
        mesh.setMatrixAt(mesh.count,matrix)
        mesh.setColorAt(mesh.count++,tint.set(r.tint))
      }
    }
    for(const g of groups){
      g.visible=g.count>0
      g.instanceMatrix.needsUpdate=true
      if(g.instanceColor)g.instanceColor.needsUpdate=true
    }
  }
  return {row,update}
}
