import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

export const modes=['Walk','Scooter','Bike']
export const allowed=(era,i)=>i===0 || era==='today' || era==='1969'&&i===2

// Bevo needs a longer deck and a very wide set of handlebars.
function vehicle(bike){
  const group=new T.Group(),parts=[],wheels=[]
  const accent=bike?0x22afb3:0xf9b433, black=0x172631,chrome=0xdce4da
  function add(geo,color){
    const c=new T.Color(color),a=new Float32Array(geo.attributes.position.count*3)
    for(let i=0;i<a.length;i+=3)c.toArray(a,i)
    geo.setAttribute('color',new T.BufferAttribute(a,3))
    parts.push(geo)
  }
  const box=(x,y,z,w,h,d,color)=>add(new T.BoxGeometry(w,h,d).translate(x,y,z),color)
  function rod(a,b,r,c){
    const u=new T.Vector3(...a),v=new T.Vector3(...b),mid=u.clone().lerp(v,.5)
    const m=new T.CylinderGeometry(r,r,u.distanceTo(v),10)
    m.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.sub(u).normalize()))
    add(m.translate(...mid),c)
  }
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.56})
  function bake(){
    const mesh=new T.Mesh(mergeGeometries(parts),mat)
    mesh.castShadow=true
    group.add(mesh)
    parts.length=0
    return mesh
  }
  const radius=bike?.57:.29
  for(const side of [-1,1]){
    add(new T.TorusGeometry(radius-.07,.07,8,32).rotateY(Math.PI/2),black)
    add(new T.TorusGeometry(radius-.13,.025,5,28).rotateY(Math.PI/2),accent)
    for(let i=0;i<6;i++)add(new T.BoxGeometry(.035,.028,radius*1.75).rotateX(i*Math.PI/6),chrome)
    const tire=bake()
    tire.position.set(0,radius,side*1.39)
    wheels.push(tire)
  }
  const rear=[0,radius,1.39],front=[0,radius,-1.39]
  if(bike){
    const hub=[0,.53,.09],post=[0,1.23,.48],neck=[0,1.25,-1.22]
    for(const [a,b] of [[hub,post],[post,rear],[rear,hub],[hub,neck],[neck,post],[neck,front]])rod(a,b,.075,accent)
    box(0,1.32,.47,.6,.18,.68,black)
    box(0,.47,0,1.1,.08,.2,chrome)
    for(const sign of [1,-1])box(.39*sign,.55,0,.34,.08,1.95,accent)
  }else{
    box(0,.29,0,1.04,.2,2.55,accent)
    box(0,.4,0,.96,.055,2.31,black)
    for(const side of [1,-1])box(.38*side,.36,1.29,.22,.09,.04,0xfa4627)
  }
  const bars=bike?1.68:1.48
  rod(front,[0,bars,-2.19],.074,accent)
  box(0,bars,-2.19,1.72,.09,.1,chrome)
  for(const s of [-1,1])box(s*.78,bars,-2.19,.36,.13,.13,black)
  box(0,bars-.15,-2.18,.26,.17,.15,0xfff3bc)
  bake()
  return {group,spin(distance){for(const w of wheels)w.rotation.x-=distance/radius}}
}

export function mountRides(root){
  const rider=new T.Group()
  rider.add(...root.children.slice())
  root.add(rider)
  const rides=[null,vehicle(false),vehicle(true)]
  for(const r of rides.slice(1)){r.group.visible=false;root.add(r.group)}
  return (mode,speed,dt,time)=>{
    rider.position.y=[0,.39,.59][mode]
    rider.rotation.z=mode===1?Math.sin(time*8)*.038*Math.min(1,Math.abs(speed)/8):0
    for(let i=1;i<3;i++)rides[i].group.visible=mode===i
    rides[mode]?.spin(speed*dt)
  }
}
