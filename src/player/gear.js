import * as T from 'three'

// A pair of moving joints carries the horn fittings and the saddle patches.
const ink=0x182840,gold=0xf3b438,ivory=0xfff2da,red=0xcb3929
function plaque(word,cloth){
  const canvas=document.createElement('canvas')
  canvas.width=512;canvas.height=160
  const c=canvas.getContext('2d')
  c.fillStyle=cloth?'#fff0ce':'#192f43'
  c.beginPath();c.roundRect(0,0,512,160,34);c.fill()
  c.fillStyle=cloth?'#572613':'#fff2ca'
  c.font='bold 104px "DM Sans",sans-serif'
  c.textAlign='center'
  c.fillText(word,256,116,459)
  const tex=new T.CanvasTexture(canvas)
  tex.colorSpace=T.SRGBColorSpace
  return tex
}
export function fittings(head,body){
  const gear=new T.Group(),patches=new T.Group()
  head.add(gear);body.add(patches)
  function add(geometry,color,x,y,z){
    const obj=new T.Mesh(geometry,new T.MeshStandardMaterial({color,roughness:.57}))
    obj.position.set(x,y,z)
    gear.add(obj)
    return obj
  }
  const box=(c,x,y,z,w,h,d)=>add(new T.BoxGeometry(w,h,d),c,x,y,z)
  function ball(c,x,y,z,w,h,d){
    const o=add(new T.SphereGeometry(1,16,10),c,x,y,z)
    o.scale.set(w,h,d)
    return o
  }
  function tube(c,start,end,w,r=w){
    const a=new T.Vector3(...start),b=new T.Vector3(...end)
    const shape=new T.CylinderGeometry(r,w,a.distanceTo(b),14)
    const obj=add(shape,c,...a.clone().lerp(b,.5).toArray())
    obj.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.sub(a).normalize())
  }
  return ({wrap=0,tips=0,hat=0,text='',tag=''})=>{
    for(const group of [gear,patches]){
      for(const child of group.children){
        if(!child.isSprite)child.geometry.dispose()
        child.material.map?.dispose()
        child.material.dispose()
      }
      group.clear()
    }
    for(const s of [-1,1]){
      if(wrap)for(let i=0;i<6;i++){
        const x=.62+i*.09,z=-.037-i*.014,y=.28-i*.005
        tube(i%2?ivory:[0,red,0x295ab5,0x198b6b,gold][wrap],[x*s,y,z],[(x+.092)*s,y-.006,z-.014],.15-i*.008,.143-i*.008)
      }
      if(tips){
        const tint=[0,ink,0xf34a13,gold][tips]
        tube(tint,[1.87*s,.32,-.35],[2.08*s,.478,-.46],.056,.038)
        tube(tint,[2.08*s,.478,-.46],[2.23*s,.73,-.53],.038,.005)
      }
      if([1,6].includes(hat)){
        ball(ink,s*.285,.008,-.503,.206,.151,.04).rotation.y=-s*.42
        ball(hat===6?0x45dacb:0x314763,s*.289,.008,-.53,.175,.122,.032).rotation.y=-s*.42
        box(ivory,s*.302,.063,-.576,.097,.012,.01).rotation.z=.32
      }
      if([2,7].includes(hat)){
        ball(ink,s*.47,-.012,-.106,.117,.183,.16)
        ball(hat===7?gold:0xe5591c,s*.536,-.01,-.116,.069,.145,.132)
      }
      if(text){
        const patch=new T.Mesh(new T.PlaneGeometry(1.06,.318),
          new T.MeshBasicMaterial({map:plaque(text,true),transparent:true}))
        patch.position.set(s*.648,1.204,.085)
        patch.rotation.set(0,s*Math.PI/2,-s*.13,'YXZ')
        patches.add(patch)
      }
    }
    if(tag){
      const label=new T.Sprite(new T.SpriteMaterial({map:plaque(tag,false),depthWrite:false}))
      label.position.set(0,2.45,.41)
      label.scale.set(1.12,.35,1)
      patches.add(label)
    }
    if([1,6].includes(hat))box(ink,0,.046,-.591,.31,.052,.038)
    if([2,7].includes(hat))add(new T.TorusGeometry(.47,.046,8,32,Math.PI),ink,0,.048,-.096)
    if(hat===3){
      add(new T.CylinderGeometry(.294,.34,.185,18),ink,0,.476,-.045)
      box(ink,0,.581,-.05,.75,.064,.75).rotation.y=.78
      tube(gold,[.01,.63,-.06],[.403,.63,-.165],.014)
      tube(gold,[.4,.63,-.165],[.414,.39,-.164],.018,.033)
    }
    if(hat===4||hat===8){
      const c=hat===8?0x3084af:red
      add(new T.TorusGeometry(.517,.095,9,27),c,0,-.394,.184).rotation.x=1.67
      add(new T.ConeGeometry(.343,.43,3),c,0,-.622,-.268).rotation.x=Math.PI
      ball(ivory,0,-.604,-.468,.042,.042,.04)
    }
    if(hat===5){
      add(new T.ConeGeometry(.274,.7,20),0x3763ba,0,.745,-.04)
      ball(gold,0,1.1,-.04,.084,.084,.084)
      for(let i=0;i<3;i++)add(new T.TorusGeometry(.237-.06*i,.034,8,20),gold,0,.49+i*.155,-.04).rotation.x=1.57
    }
  }
}

export function trail(scene){
  const m=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial({toneMapped:false}),68)
  const particles=[],temp=new T.Object3D(),color=new T.Color()
  m.visible=m.frustumCulled=false
  scene.add(m)
  let last=0
  return (choice,p,t)=>{
    if(!choice){m.visible=false;particles.length=0;return}
    if(!p.mode&&p.speed>7&&t-last>.03){
      last=t
      for(const side of [-1,1])particles.push({x:p.position.x,z:p.position.z,y:p.position.y,t,side,n:Math.random()})
    }
    while(particles.length&&t-particles[0].t>.86)particles.shift()
    m.count=0
    for(const q of particles){
      const dt=t-q.t,scale=1-dt/.86
      temp.rotation.set(q.n+dt*8,dt*4,dt*7)
      temp.position.set(q.x+q.side*(.3+dt*q.n*2),q.y+.19+dt*(2+q.n*3)-3*dt*dt,q.z+.37)
      temp.scale.set(.085*scale,.18*scale,.036)
      temp.updateMatrix()
      m.setColorAt(m.count,color.set(choice===2?(q.n>.3?0xff6711:0xffd357):[0xff8f36,0xffed8e,0x60e1d4,0xff638a][Math.floor(q.n*4)]))
      m.setMatrixAt(m.count++,temp.matrix)
    }
    m.visible=m.count>0
    if(m.visible)m.instanceMatrix.needsUpdate=m.instanceColor.needsUpdate=true
  }
}
