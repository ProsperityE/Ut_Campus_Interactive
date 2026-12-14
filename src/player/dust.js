import * as THREE from 'three'
import {bounds, pointInPolygon, closestPoint, roadWidth} from '../core/geo.js'
import {heightAt} from '../world/elevation.js'

// Sample the surface only at hoof strikes. Keep the particles in world space
// so a turning steer leaves a short, curved trail.
function surfaceIndex(data) {
  const grid=new Map()
  const index=n=>Math.floor(n/24)
  const key=(i,j)=>i+j*2048
  function insert(points,margin,test) {
    const b=bounds(points)
    for(let i=index(b.left-margin);i<=index(b.right+margin);i++){
      for(let j=index(b.top-margin);j<=index(b.bottom+margin);j++){
        const k=key(i,j)
        if(!grid.has(k)) grid.set(k,[])
        grid.get(k).push(test)
      }
    }
  }
  for(const {rings,tags} of data.areas){
    const lawn=tags.landuse==='grass'||['park','garden'].includes(tags.leisure)
    if(lawn || tags.highway || tags.natural==='water'||tags.amenity==='parking')
      insert(rings[0],0,(x,z)=>pointInPolygon(x,z,rings)?(lawn?1:-1):0)
  }
  for(const {points,tags} of data.lines){
    if(!tags.highway)continue
    const radius=roadWidth(tags)*.5+.21
    const soil=['unpaved','gravel','fine_gravel','dirt','earth'].includes(tags.surface)
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i]
      insert([a,b],radius,(x,z)=>{
        const [u,v]=closestPoint(x,z,a,b)
        return (x-u)**2+(z-v)**2<radius**2 ? (soil?2:-1) : 0
      })
    }
  }
  return (x,z)=>{
    let surface=0
    for(const test of grid.get(key(index(x),index(z)))??[]){
      const value=test(x,z)
      if(value<0)return 0
      surface=Math.max(value,surface)
    }
    return surface
  }
}

export function createDust(scene,data) {
  let surface=surfaceIndex(data)
  const count=36
  const cloud=new THREE.BufferGeometry()
  const xyz=new THREE.BufferAttribute(new Float32Array(count*3),3)
  const alpha=new THREE.BufferAttribute(new Float32Array(count),1)
  cloud.setAttribute('position',xyz)
  cloud.setAttribute('density',alpha)
  const material=new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,
    uniforms:{sun:{value:1}},
    vertexShader:`
      attribute float density;
      varying float opacity;
      void main(){
        opacity=density;
        vec4 p=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*p;
        gl_PointSize=clamp(168./max(.1,-p.z),1.,39.);
      }`,
    fragmentShader:`
      varying float opacity;
      uniform float sun;
      void main(){
        float d=distance(gl_PointCoord,vec2(.5));
        gl_FragColor=vec4(vec3(.81,.62,.32)*sun,opacity*(1.-smoothstep(.05,.5,d)));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  const mesh=new THREE.Points(cloud,material)
  mesh.frustumCulled=false
  scene.add(mesh)
  let stride=0, foot=1, cursor=0
  const motes=Array.from({length:count},()=>({age:1}))
  function draw(position,yaw,speed,dt,airborne,night,size){
    const pace=Math.abs(speed)
    stride+=pace*dt
    if(stride>.91 && airborne<.05 && pace>1.6){
      stride%=.91
      foot*=-1
      const x=position.x+size*(-.72*Math.sin(yaw)+foot*.34*Math.cos(yaw))
      const z=position.z+size*(.72*Math.cos(yaw)+foot*.34*Math.sin(yaw))
      const kind=surface(x,z)
      for(let i=0;i<kind*3;i++){
        const id=cursor++%count
        Object.assign(motes[id],{x,y:heightAt(x,z)+.13,z,age:0,dx:Math.cos(57*cursor)*.38,
          dz:Math.sin(41*cursor)*.38,opacity:.055+.011*pace})
      }
    }
    let active=0
    for(let i=0;i<count;i++){
      const m=motes[i]
      if(m.age>=.51)continue
      active++
      m.age+=dt
      const t=m.age
      xyz.setXYZ(i,m.x+t*m.dx,m.y+t*(.67-t*.5),m.z+t*m.dz)
      alpha.setX(i,m.opacity*Math.max(0,1-t/.51))
    }
    mesh.visible=active>0
    material.uniforms.sun.value=1-.86*night
    if(active)xyz.needsUpdate=alpha.needsUpdate=true
  }
  draw.setWorld = next=>{
    surface=surfaceIndex(next)
    for(const m of motes)m.age=1
    mesh.visible=false
  }
  return draw
}
