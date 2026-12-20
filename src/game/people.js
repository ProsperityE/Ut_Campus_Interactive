import * as T from 'three'
import {heightAt} from '../world/elevation.js'
import {approachAt} from '../world/approaches.js'

export const ground=(g,x,z)=>approachAt(g.data,x,z)??heightAt(x,z)

// A single draw per shape for the entire group. Parts use metres relative
// to the feet, face local +Z and share a pose matrix for each person.
export function actors(g,capacity){
  const material=new T.MeshLambertMaterial()
  const meshes=[
    new T.InstancedMesh(new T.BoxGeometry(),material,capacity*19),
    new T.InstancedMesh(new T.SphereGeometry(.5,8,6),material,capacity*8),
    new T.InstancedMesh(new T.CylinderGeometry(.5,.32,1,10),material,capacity*3)
  ]
  // Lanterns and the handheld flame stay luminous at night.
  meshes.push(new T.InstancedMesh(new T.SphereGeometry(.5,10,8),
    new T.MeshBasicMaterial({toneMapped:false}),capacity))
  const color=new T.Color(),size=new T.Matrix4(),frame=new T.Matrix4(),piece=new T.Object3D()
  for(const m of meshes){
    m.count=0
    m.frustumCulled=false
    m.instanceMatrix.setUsage(T.DynamicDrawUsage)
    g.scene.add(m)
  }
  function origin(x,y,z,yaw=0,scale=1){
    frame.makeRotationY(yaw).multiply(size.makeScale(scale,scale,scale)).setPosition(x,y,z)
  }
  function part(col,x,y,z,w,h,d,shape=0,rx=0,rz=0){
    const mesh=meshes[shape]
    piece.rotation.set(rx,0,rz)
    piece.position.set(x,y,z)
    piece.scale.set(w,h,d)
    piece.updateMatrix()
    mesh.setMatrixAt(mesh.count,piece.matrix.premultiply(frame))
    mesh.setColorAt(mesh.count++,color.set(col))
  }
  const skin=[0xd39a69,0xffc594,0x844732,0xc37950,0x613729,0xe2a272]
  const shirts=[0x147480,0xe69523,0x5b427f,0x2c588f,0xb7441b,0x307561,0xf5ddac]
  function person(id,x,z,yaw,{walk=0,wave=false,fan=false,band=false,shirt,load=false}={}){
    const early=g.id==='1883',retro=g.id==='1969',hat=band||early||id%4===0
    const body=skin[id%6],hair=[0x3e2418,0x1b1617,0xb77339,0x302428][id%4]
    const coat=shirt??(band||fan?0xcf5009:early?[0x564840,0x364958,0x7e4935][id%3]:shirts[id%7])
    const pants=band?0xfff2df:early?0x493931:retro?0x526d90:0x273746
    const t=g.time,h=1.02+.026*(id%5-2)
    const lift=(wave?.13:band?.05:.01)*Math.abs(Math.sin(6*t+id))+.044*Math.abs(walk)
    origin(x,ground(g,x,z)+lift,z,yaw,h)
    part(coat,0,1.04,0,.48,.62,.3)
    part(body,0,1.53,.016,.39,.43,.38,1)
    part(hair,0,1.66,-.026,.414,.26,.394,1)
    if(id%3===2)part(hair,0,1.45,-.124,.423,.42,.16)
    if(hat){
      part(coat,0,1.76,0,.43,band?.34:.14,.4)
      part(band||early?pants:coat,0,1.7,.065,early?.59:.46,.04,.52)
      if(band)part(0xfff4de,0,2.04,.08,.114,.42,.16,1,.28)
    }
    if(early&&id%2)part(coat,0,.54,0,.53,.65,.5,2,Math.PI)
    if(!early&&!fan&&!band)part(load?0xffad36:0x633f34,0,1,-.206,.37,.51,.18)
    for(const s of [-1,1]){
      const a=s*walk*.48
      part(0x221819,.087*s,1.55,.188,.043,.052,.024)
      part(pants,s*.126,.43,-.326*Math.sin(a),retro?.208:.19,.73,.216,0,a)
      part(early?hair:0xfff1d9,s*.126,.087+.11*a*a,.048-.69*Math.sin(a),.2,.143,.32)
      const u=band?-1.36:wave?-2.48+.28*Math.sin(t*9+id):a
      const arm=(dist)=>[s*(.296+(wave?.14*dist:0)),1.26-dist*Math.cos(u),-dist*Math.sin(u)]
      part(coat,...arm(.147),.146,.35,.168,0,u)
      part(early?coat:body,...arm(.392),.12,.263,.128,0,u)
      part(body,...arm(.55),.144,.154,.14,1)
    }
    if(band){
      part(0xfff5d1,0,1.15,.16,.084,.59,.038,0,0,.55)
      if(id%3){
        part(0xffc347,0,1.42,.45,.12,.12,.61)
        part(0xfab43a,0,1.42,.771,.39,.26,.39,2,Math.PI/2)
        part(0x864414,0,1.42,.909,.28,.28,.02,1)
      }else{
        part(0xe8ac55,0,1,.49,.61,.38,.61,2)
        part(0xfffce2,0,1.2,.49,.63,.04,.63,2)
      }
    }
  }
  function begin(){for(const m of meshes)m.count=0}
  function end(){
    for(const m of meshes){
      m.visible=m.count>0
      if(m.visible){m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true}
    }
  }
  return {begin,origin,part,person,end}
}
