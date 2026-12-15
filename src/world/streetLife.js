import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { bounds, pointInPolygon, roadWidth } from '../core/geo.js'
import { heightAt } from './elevation.js'

const metal = 0x33413f, tire = 0x232529, silver = 0x979e9f, orange = 0xbe500e
const axis = new THREE.Vector3(0,1,0)

// Combine small components once per prop, then reuse the complete model.
function model(kind) {
  const parts = []
  function add(g,color,x,y,z) {
    g.translate(x,y,z)
    const tint = new THREE.Color(color)
    const rgb = new THREE.BufferAttribute(new Float32Array(g.attributes.position.count*3),3)
    for(let i=0;i<rgb.count;i++) rgb.setXYZ(i,tint.r,tint.g,tint.b)
    g.setAttribute('color',rgb)
    parts.push(g)
  }
  const box=(x,y,z,w,h,d,c)=>add(new THREE.BoxGeometry(w,h,d),c,x,y,z)
  function bar(a,b,r,c) {
    const mid = a.map((v,i)=>(v+b[i])/2)
    const vector = new THREE.Vector3(...b).sub(new THREE.Vector3(...a))
    const geometry = new THREE.CylinderGeometry(r,r,vector.length(),5,1,true)
    geometry.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(axis,vector.normalize()))
    add(geometry,c,...mid)
  }
  if (kind==='rack') {
    for (const z of [-1.26,-.42,.42,1.26]) {
      for(const x of [-.38,.38]) bar([x,0,z],[x,.8,z],.034,silver)
      bar([-.41,.8,z],[.41,.8,z],.038,silver)
    }
    for(const [z,c] of [[-.32,orange],[1.15,0x1a6878]]) {
      const rear=[-.58,.34,z], front=[.58,.34,z]
      for(const [x] of [rear,front]){
        add(new THREE.TorusGeometry(.308,.032,4,16),tire,x,.34,z)
        for (const a of [0,1.05,2.1]) {
          const u=.3*Math.sin(a), v=.3*Math.cos(a)
          bar([x-u,.34-v,z],[x+u,.34+v,z],.007,silver)
        }
      }
      const seat=[-.24,.86,z], crank=[-.08,.31,z], head=[.42,.83,z]
      for(const [a,b] of [[seat,crank],[rear,seat],[crank,rear],[seat,head],[head,crank],[head,front]]) bar(a,b,.025,c)
      bar(head,[.4,1.02,z],.02,silver)
      box(.4,1.02,z,.055,.05,.44,tire)
      box(-.24,.91,z,.26,.084,.14,tire)
      box(-.08,.3,z,.14,.14,.13,metal)
    }
  } else if(kind==='scooter'){
    for(const x of [-.42,.42]) add(new THREE.CylinderGeometry(.12,.12,.07,12).rotateX(Math.PI/2),tire,x,.12,0)
    box(0,.13,0,.83,.075,.17,metal)
    bar([.43,.13,0],[.28,1.12,0],.04,0x95bf41)
    box(.28,1.12,0,.083,.058,.52,tire)
  } else if(kind==='bin'){
    for(const [y,r,h,c] of [[.49,.31,.91,metal],[.13,.34,.13,tire],[.94,.36,.11,metal],[1,.26,.04,tire]])
      add(new THREE.CylinderGeometry(r,r,h,12),c,0,y,0)
    for(let i=0;i<12;i++){
      const a = i*Math.PI/6
      box(.31*Math.cos(a),.53,.31*Math.sin(a),.035,.72,.035,0x58625d)
    }
  } else if(kind==='car'){
    box(0,.49,0,1.82,.53,4.27,0xffffff)
    box(0,.81,0,1.75,.15,4.04,0xffffff)
    add(new THREE.CylinderGeometry(1,1.34,.56,4,1,false,Math.PI/4).scale(.96,1,1.47),0x415f6c,0,1.15,-.12)
    box(0,1.44,-.12,1.41,.085,2.14,0xffffff)
    for(const side of [-1,1]) {
      for(const z of [-1.36,1.36])add(new THREE.CylinderGeometry(.33,.33,.21,10).rotateZ(Math.PI/2),tire,.86*side,.33,z)
      box(.61*side,.61,2.14,.46,.16,.05,0xfffbdc)
      box(.61*side,.61,-2.14,.46,.16,.05,0xa62222)
      box(.9*side,.95,.78,.24,.12,.16,metal)
    }
    box(0,.47,2.14,.68,.22,.025,tire)
  } else {
    box(0,.16,0,1.29,.32,.51,0xa39680)
    box(0,1.39,0,1.23,2.26,.24,metal)
    box(0,2.55,0,1.4,.095,.48,metal)
    box(0,2.34,0,1.25,.33,.25,orange)
  }
  return mergeGeometries(parts)
}

// Match the stalls in ground.js using the lot's longest surveyed edge.
function parkCars(rings, random, place) {
  let angle=0, longest=0
  rings[0].forEach(([x,z],i,ring)=>{
    const [u,v]=ring[(i+1)%ring.length], length=Math.hypot(u-x,v-z)
    if(length>longest){ longest=length; angle=Math.atan2(v-z,u-x) }
  })
  const c=Math.cos(angle),s=Math.sin(angle)
  const {left,right,top,bottom}=bounds(rings[0].map(([x,z])=>[c*x+s*z,c*z-s*x]))
  const at=(u,v)=>[u*c-v*s,u*s+v*c]
  for(let v=top+.5;v+4.8<bottom;v+=15.6) for(const side of [0,5]){
    if(v+side+4.8>bottom) continue
    for(let u=left+.6;u+2.7<right;u+=2.7){
      if(random()>.39) continue
      const fits=[u,u+2.7].every(a=>[v+side,v+side+4.8].every(b=>pointInPolygon(...at(a,b),rings)))
      if(fits) place('car',...at(u+1.35,v+side+2.4),-angle+(side?0:Math.PI))
    }
  }
}

export function periodBikes(scene,data){
  const stops=[[-14,169],[190,242],[188,96],[525,241],[-176,29],[176,-113],[-33,-55]]
  const mesh=new THREE.InstancedMesh(model('rack'),new THREE.MeshLambertMaterial({vertexColors:true}),stops.length)
  mesh.castShadow=true
  stops.forEach(([x,z],i)=>{
    mesh.setMatrixAt(i,new THREE.Matrix4().makeTranslation(x,heightAt(x,z)+.04,z))
    data.furniture.push({kind:'rack',x,z})
  })
  scene.add(mesh)
}
export function createStreetLife(scene,data) {
  const random=THREE.MathUtils.seededRandom
  random(516)
  const colors=[0xffffff,0x8b979d,0x436697,0x9f4843,0x464b55,0xe4ddd2]
  const props={bin:[],kiosk:[],scooter:[],rack:[],car:[]}
  const sites=data.furniture
  const panels=[]
  const landmarks=data.buildings.filter(b=>b.landmark && b.name && b.landmark!=='stadiumWing')
  function place(kind,x,z,yaw,label){
    const car=kind==='car'
    if(!car) {
      const radius=kind==='rack'?2:1.05
      const near=([tx,tz])=>(tx-x)**2+(tz-z)**2 < radius**2
      if(data.trees.some(near)||sites.some(p=>near([p.x,p.z])))return
      if(data.buildings.some(b=>Math.abs(b.x-x)<140&&Math.abs(b.z-z)<160&&pointInPolygon(x,z,b.rings)))return
      sites.push({kind,x,z})
    }
    const m=new THREE.Matrix4().makeRotationY(yaw).setPosition(x,heightAt(x,z)+.026,z)
    if(kind!=='kiosk'){
      const e=m.elements
      const slope=(a,b)=>(heightAt(x+a,z+b)-heightAt(x-a,z-b))*.5
      e[1]=slope(e[0],e[2])
      e[9]=slope(e[8],e[10])
    }
    const color=car?colors[Math.floor(random()*colors.length)]:0xffffff
    props[kind].push({x,z,m,color})
    if(kind==='kiosk')panels.push({x,z,m,label})
  }

  const nodes=new Map()
  for(const {points,tags} of data.lines){
    if(!tags.highway||!tags.name||tags.tunnel||tags.bridge)continue
    if(tags.name==='Speedway'&&tags.highway==='pedestrian'){
      for(let i=1;i<points.length;i++){
        const [x,z]=points[i-1], [u,v]=points[i]
        if(z<=v) continue
        for(const [station,side,kind] of [[225,-1,'rack'],[221,-1,'bin'],[219,1,'kiosk'],[229,1,'scooter'],
          [191,1,'rack'],[173,-1,'kiosk'],[181,1,'bin'],[141,1,'scooter'],[104,1,'rack'],[49,-1,'bin'],
          [4,-1,'rack'],[-33,1,'kiosk'],[-91,-1,'scooter'],[268,1,'rack'],[315,1,'bin'],[367,-1,'kiosk']]){
          if(station<v||station>=z) continue
          const axis=x+(u-x)*(z-station)/(z-v)
          place(kind,axis+side*(roadWidth(tags)/2+.65),station,-.11-side*.49,tags.name)
        }
      }
    }
    if(!['residential','tertiary','unclassified','secondary','pedestrian','primary'].includes(tags.highway)) continue
    for(const [x,z] of points){
      const id=x+','+z
      if(!nodes.has(id)) nodes.set(id,{x,z,roads:new Map()})
      nodes.get(id).roads.set(tags.name,roadWidth(tags))
    }
  }
  const used=[]
  for(const {x,z,roads} of nodes.values()){
    if(roads.size<2||x>1100||x< -260||z>670||z< -440||used.some(p=>Math.hypot(p.x-x,p.z-z)<58))continue
    const gap=Math.max(...roads.values())/2+1.8
    place('kiosk',x+gap,z-gap,-.7,[...roads.keys()].slice(0,2).join(' / '))
    place('bin',x-gap,z+gap,0)
    used.push({x,z})
  }
  for(const {doors} of landmarks){
    const {x,z,nx,nz}=doors[0]
    const yaw=Math.atan2(nx,nz)
    place('bin',x-3.7*nz+2.2*nx,z+3.7*nx+2.2*nz,yaw)
    place(random()>.5?'scooter':'rack',x+7*nz+3*nx,z-7*nx+3*nz,yaw+.6)
  }
  for(const a of data.areas) if(a.tags.amenity==='parking') parkCars(a.rings,random,place)
  if(panels.length)signs(scene,panels,landmarks)
  const material=new THREE.MeshLambertMaterial({vertexColors:true})
  const groups=Object.entries(props).filter(([,items])=>items.length).map(([kind,items])=>{
    const mesh=new THREE.InstancedMesh(model(kind),material,items.length)
    mesh.castShadow=mesh.receiveShadow=true
    mesh.frustumCulled=false
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    scene.add(mesh)
    return {mesh,items,range:kind==='car'?210:kind==='rack'?62:105}
  })
  const tint=new THREE.Color(), last=new THREE.Vector3(Infinity,0,0)
  return camera=>{
    if(camera.position.distanceToSquared(last)<4)return
    last.copy(camera.position)
    for(const {mesh,items,range} of groups){
      mesh.count=0
      for(const {x,z,m,color} of items){
        if((last.x-x)**2+(last.z-z)**2>range**2)continue
        mesh.setColorAt(mesh.count,tint.setHex(color))
        mesh.setMatrixAt(mesh.count++,m)
      }
      mesh.visible=mesh.count>0
      mesh.instanceMatrix.needsUpdate=true
      if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
    }
  }
}

// All the distinct destinations fit on one two-sided panel atlas.
function signs(scene,records,landmarks) {
  const canvas=document.createElement('canvas')
  const n=Math.ceil(Math.sqrt(records.length))
  const w=Math.min(224,Math.floor(2048/n)), h=Math.floor(w*1.6)
  canvas.width=n*w
  canvas.height=n*h
  const ctx=canvas.getContext('2d'), parts=[]
  records.forEach(({x,z,m,label},i)=>{
    const col=i%n,row=Math.floor(i/n)
    const distance=b=>Math.hypot(b.x-x,b.z-z)
    const nearby=landmarks.slice().sort((a,b)=>distance(a)-distance(b)).slice(0,4)
    ctx.save()
    ctx.translate(col*w,row*h)
    ctx.scale(w/224,h/360)
    ctx.fillStyle='#303a3d'
    ctx.fillRect(0,0,224,360)
    ctx.fillStyle='#bf5700'
    ctx.fillRect(0,0,224,69)
    ctx.fillStyle='#fffbe8'
    ctx.textAlign='center'
    ctx.font='bold 26px serif'
    ctx.fillText('T E X A S',112,45)
    ctx.font='bold 19px sans-serif'
    ctx.fillText(label,112,106,207)
    for (const [j,b] of nearby.entries()){
      const y=142+49*j
      ctx.fillStyle='#e9ceb4'
      ctx.fillRect(9,y-15,206,1)
      ctx.fillStyle='#fff'
      ctx.font='bold 16px sans-serif'
      ctx.fillText(b.name,112,y+4,204)
      ctx.fillStyle='#eab680'
      ctx.font='14px sans-serif'
      const direction=['N','NE','E','SE','S','SW','W','NW'][(8+Math.round(Math.atan2(b.x-x,z-b.z)*4/Math.PI))%8]
      ctx.fillText(direction+'   '+Math.round(distance(b))+' m',112,y+23)
    }
    ctx.restore()
    for(const side of [-1,1]) {
      const p=new THREE.PlaneGeometry(1.17,1.94).rotateY(side<0?Math.PI:0).translate(0,1.48,side*.13).applyMatrix4(m)
      const uv=p.attributes.uv
      for(let k=0;k<uv.count;k++)uv.setXY(k,(col+.01+.98*uv.getX(k))/n,1-(row+.99-.98*uv.getY(k))/n)
      parts.push(p)
    }
  })
  const map=new THREE.CanvasTexture(canvas)
  map.colorSpace=THREE.SRGBColorSpace
  map.anisotropy=4
  scene.add(new THREE.Mesh(mergeGeometries(parts),new THREE.MeshLambertMaterial({map})))
}
