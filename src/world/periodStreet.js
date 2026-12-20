import * as THREE from 'three'
import {Masonry,block,frame} from './masonry.js'
import {heightAt} from './elevation.js'
import {closestPoint,pointInPolygon} from '../core/geo.js'
import {quality} from '../core/quality.js'
import {nameOf} from '../ui/places.js'
import {HISTORY,storyKey} from '../data/history.js'

const at=frame(0,0,0,1)
const lambert=()=>new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide})

function meadow(scene,data){
  const blade=new THREE.BufferGeometry()
  const positions=[]
  for(let j=0;j<7;j++){
    const dx=Math.cos(j*2.4),dz=Math.sin(j*2.4)
    positions.push(dx*.11,dz*.02,dz*.11,dx*.11+.08,0,dz*.11-.06,dx*.35,.3+(j%3)*.09,dz*.35)
  }
  blade.setAttribute('position',new THREE.Float32BufferAttribute(positions,3))
  blade.computeVertexNormals()
  const material=new THREE.MeshLambertMaterial({side:THREE.DoubleSide})
  const tufts=new THREE.InstancedMesh(blade,material,9300)
  tufts.count=0
  const matrix=new THREE.Matrix4(),color=new THREE.Color()
  let seed=531
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  for(let k=0;k<950;k++){
    const cx=480*random()-227,cz=500*random()-180
    const tint=[0xd8b15d,0xa99658,0x749240,0x939935][k%4]
    for(let j=0;j<12;j++){
      const x=cx+14*random()-7,z=cz+12*random()-6
      if(tufts.count>=9300 || pointInPolygon(x,z,data.buildings[0].rings))continue
      if(data.lines.some(l=>l.points.some((p,i)=>{
        if(!i)return false
        const [a,b]=closestPoint(x,z,l.points[i-1],p)
        return Math.hypot(x-a,z-b)<Number(l.tags.width)*.5+.24
      })))continue
      const size=.38+random()*.82
      matrix.makeRotationY(6.28*random()).scale(new THREE.Vector3(size,size,size))
      tufts.setMatrixAt(tufts.count,matrix.setPosition(x,heightAt(x,z),z))
      tufts.setColorAt(tufts.count++,color.setHex(tint))
    }
  }
  tufts.receiveShadow=true
  scene.add(tufts)
}

// Irregular paling sections follow the surveyed hill without cutting across
// the two approaches. The gas lights use an amber mantle, no per-lamp lights.
function founding(scene,data){
  meadow(scene,data)
  const mesh=new Masonry(), lamps=[]
  for(const [u,v,ex,ez] of [[-96,54,-37,207],[32,75,7,151],[-109,-55,-155,-139],[-9,192,17,246]]){
    const length=Math.hypot(ex-u,ez-v), n=Math.ceil(length/3.3)
    const site=frame(u,v,(v-ez)/length,(ex-u)/length)
    const ground=(x,h,d)=>{
      const [a,,b]=site(x,0,d)
      return [a,heightAt(a,b)+h,b]
    }
    for(let i=0;i<=n;i++){
      const x=i*length/n
      block(mesh,ground,x,.61,0,.17,1.53+.08*Math.sin(i),.17,0xe3d9bf)
      if(i<n)for(const y of [.48,1.06])
        block(mesh,ground,x+.5*length/n,y,.12,length/n,.14,.085,0xfff6df)
    }
  }
  const black=0x3a352d
  for(const [x,z] of [[-37,32],[-26,32],[-29,57],[-23,86],[-33,124],[-19,155],[-12,192],[-70,48],[20,44]]){
    mesh.level=heightAt(x,z)
    block(mesh,at,x,.37,z,.3,.93,.3,black)
    block(mesh,at,x,1.61,z,.105,3.36,.105,black)
    for(const y of [3,3.68])block(mesh,at,x,y,z,.55,.09,.55,black)
    for(const s of [-1,1])for(const t of [-1,1])
      block(mesh,at,x+s*.193,3.35,z+t*.193,.034,.63,.034,black)
    for(let i=0;i<4;i++)block(mesh,at,x,3.77+i*.085,z,.5-i*.14,.1,.5-i*.14,black)
    lamps.push([x,mesh.level,z])
    data.furniture.push({x,z})
  }
  scene.add(mesh.mesh(lambert()))
  const glass=new THREE.MeshBasicMaterial({color:0xffce77,toneMapped:false})
  const mantles=new THREE.InstancedMesh(new THREE.BoxGeometry(.37,.64,.37),glass,lamps.length)
  const c=document.createElement('canvas')
  c.width=c.height=96
  const ctx=c.getContext('2d'),f=ctx.createRadialGradient(48,48,0,48,48,47)
  f.addColorStop(0,'#ffbd6c')
  f.addColorStop(.3,'#fe9d4244')
  f.addColorStop(1,'#e4942600')
  ctx.fillStyle=f;ctx.fillRect(0,0,96,96)
  const map=new THREE.CanvasTexture(c)
  const glow=new THREE.SpriteMaterial({map,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending})
  const pools=new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending})
  const pool=new THREE.InstancedMesh(new THREE.PlaneGeometry(10,10).rotateX(-Math.PI/2),pools,lamps.length)
  lamps.forEach(([x,y,z],i)=>{
    const halo=new THREE.Sprite(glow)
    halo.scale.set(5,5,1)
    halo.position.set(x,y+3.37,z)
    scene.add(halo)
    mantles.setMatrixAt(i,new THREE.Matrix4().makeTranslation(x,y+3.36,z))
    const m=new THREE.Matrix4().makeTranslation(x,y+.17,z)
    m.elements[1]=(heightAt(x+2,z)-heightAt(x-2,z))/4
    m.elements[9]=(heightAt(x,z+2)-heightAt(x,z-2))/4
    pool.setMatrixAt(i,m)
  })
  scene.add(mantles,pool)
  return (t,night)=>{
    glass.color.setHex(0xc1b59b).lerp(new THREE.Color(0xffdd97),night)
    glow.opacity=night*(.9+.08*Math.sin(t*6))
    pools.opacity=.47*night
  }
}

function traffic(scene,data){
  const sections=[]
  for(const {tags,points} of data.lines)if(tags.name==='Speedway')
    for(let i=1;i<points.length;i++){
      const [p,q]=[points[i-1],points[i]].sort((a,b)=>a[1]-b[1])
      if(q[1]>p[1])sections.push([p,q])
    }
  const m=new Masonry(), chrome=0xe5dcc8
  const part=(...a)=>block(m,at,...a)
  part(0,.67,0,1.96,.75,5.16,0xffffff)
  part(0,1.05,0,1.94,.07,5.17,chrome)
  part(0,1.31,-.16,1.77,.55,2.58,0x254253)
  part(0,1.64,-.16,1.78,.14,2.61,0xf7eddd)
  for(const side of [-1,1]){
    part(side*.92,.92,0,.18,.24,5.31,0xffffff)
    for(const z of [-1.45,-.17,1.14])part(side*.89,1.32,z,.09,.58,.1,chrome)
    part(0,.43,side*2.61,2.03,.16,.19,chrome)
    part(0,.77,side*2.59,1.09,.29,.08,0x242424)
    for(const s of [-1,1])for(const dx of [.64,.84])part(s*dx,.78,side*2.6,.16,.16,.08,side>0?0xfff3bb:0xad3022)
  }
  const sedan=m.mesh(lambert())
  const cars=new THREE.InstancedMesh(sedan.geometry,sedan.material,14)
  const wheels=new THREE.InstancedMesh(new THREE.CylinderGeometry(.36,.36,.19,12).rotateZ(Math.PI/2),
    new THREE.MeshLambertMaterial({color:0x1f1c1b}),56)
  for(const g of [cars,wheels]){
    g.castShadow=true;g.frustumCulled=false
    scene.add(g)
  }
  const colors=[0x9a3934,0xacc4b0,0xf3dbc0,0x609ba3,0x796a56,0xddaa56,0x45566d]
  const matrix=new THREE.Matrix4(),wheel=new THREE.Matrix4(),tint=new THREE.Color()
  return (time,night,eye)=>{
    cars.count=wheels.count=0
    for(let i=0;i<14;i++){
      const side=i%2?1:-1
      const z=-299+((time*side*7.2+i*51+710)%710+710)%710
      if(Math.abs(z-eye.z)>quality.range)continue
      const segment=sections.find(([p,q])=>z>=p[1]&&z<q[1])
      if(!segment)continue
      const [p,q]=segment, slope=(q[0]-p[0])/(q[1]-p[1])
      const x=p[0]+slope*(z-p[1])-side*2.1
      matrix.makeRotationY(Math.atan(slope)+(side<0?Math.PI:0))
      const rise=(heightAt(x+2*slope,z+2)-heightAt(x-2*slope,z-2))*.25
      matrix.multiply(new THREE.Matrix4().makeRotationX(-side*rise)).setPosition(x,heightAt(x,z)+.06,z)
      cars.setColorAt(cars.count,tint.setHex(colors[i%7]))
      cars.setMatrixAt(cars.count++,matrix)
      for(const u of [-.96,.96])for(const v of [-1.64,1.64])
        wheels.setMatrixAt(wheels.count++,wheel.makeTranslation(u,.36,v).premultiply(matrix))
    }
    cars.instanceMatrix.needsUpdate=wheels.instanceMatrix.needsUpdate=true
    if(cars.instanceColor)cars.instanceColor.needsUpdate=true
  }
}

function label(text){
  const c=document.createElement('canvas')
  c.width=896;c.height=96
  const ctx=c.getContext('2d')
  ctx.font='600 38px "DM Sans", sans-serif'
  ctx.fillStyle='#25211bec'
  ctx.beginPath();ctx.roundRect(0,2,896,92,35);ctx.fill()
  ctx.fillStyle='#ffe0b4'
  ctx.textAlign='center'
  ctx.fillText(text,448,61,840)
  const map=new THREE.CanvasTexture(c)
  map.colorSpace=THREE.SRGBColorSpace
  const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map,depthWrite:false,transparent:true}))
  sprite.name=text
  return sprite
}

export function periodStreet(scene,data){
  const street=data.era.id==='1883'?founding(scene,data):traffic(scene,data)
  const sites=[]
  const lineMaterial=new THREE.LineBasicMaterial({color:0xffd5a0,transparent:true,opacity:.55,depthWrite:false})
  for(const b of data.future){
    const vertices=[]
    for(const ring of b.rings){
      let [x,z]=ring.at(-1)
      for(const [u,v] of ring){
        const n=Math.ceil(Math.hypot(x-u,z-v)/2)
        for(let j=0;j<n;j++)for(let k=0;k<2;k++){
          const a=x+(u-x)*(j+k)/n,c=z+(v-z)*(j+k)/n
          vertices.push(a,heightAt(a,c)+.18,c)
        }
        x=u;z=v
      }
    }
    const g=new THREE.BufferGeometry()
    g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3))
    g.computeBoundingBox()
    const line=new THREE.LineSegments(g,lineMaterial)
    scene.add(line)
    const {x,z}=b.doors?.[0]??b
    sites.push({x,z,line,b,y:heightAt(x,z)})
  }
  return (time,night,eye)=>{
    street(time,night,eye)
    const nearest=[]
    for(const site of sites){
      const {x,z,line}=site
      line.visible=line.geometry.boundingBox.distanceToPoint(eye)<82
      site.distance=Math.hypot(x-eye.x,z-eye.z)
      if(site.distance<52)nearest.push(site)
      if(site.tag)site.tag.visible=false
    }
    nearest.sort((a,b)=>a.distance-b.distance)
    for(const s of nearest.slice(0,2)){
      if(!s.tag){
        const story=HISTORY[storyKey(s.b,s.b.name)]
        const year=story?.built??s.b.yearBuilt
        const date=story?.label?story.label+' '+year:year
        s.tag=label('Future site of '+nameOf(s.b)+' ('+date+')')
        s.tag.position.set(s.x,s.y+2.7,s.z)
        scene.add(s.tag)
      }
      const size=Math.max(.47,s.distance*.044)
      s.tag.scale.set(size*9.33,size,1)
      s.tag.material.opacity=Math.min(.89,(52-s.distance)/12)
      s.tag.visible=true
    }
  }
}
