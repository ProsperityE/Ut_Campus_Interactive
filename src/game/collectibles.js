import * as T from 'three'
import {stars} from '../data/stars.js'
import {heightAt} from '../world/elevation.js'
import {approachAt} from '../world/approaches.js'

function shape(){
  const path=new T.Shape()
  for(let i=0;i<10;i++){
    const a=i*Math.PI/5,r=i%2?.4:.88
    path[i?'lineTo':'moveTo'](Math.sin(a)*r,Math.cos(a)*r)
  }
  path.closePath()
  return new T.ExtrudeGeometry(path,{depth:.18,bevelSize:.05,bevelThickness:.04,bevelSegments:1}).center()
}

export function collectibles(g){
  const counter=document.createElement('span')
  counter.id='star-score'
  document.querySelector('#scores').append(counter)
  const geo=shape()
  const orange=new T.MeshBasicMaterial({color:0xbf5700,toneMapped:false})
  const gold=new T.MeshBasicMaterial({color:0xffdc75,toneMapped:false})
  const pieces=stars.map(s=>{
    const item=new T.Mesh(geo,orange)
    const rim=new T.Mesh(geo,gold)
    rim.scale.set(1.14,1.14,.78)
    item.add(rim)
    g.scene.add(item)
    return {...s,item}
  })
  let audio
  function unlock(){
    if(!window.AudioContext)return
    audio??=new AudioContext()
    if(audio.state==='suspended')audio.resume().catch(()=>{})
  }
  for(const event of ['pointerdown','keydown'])window.addEventListener(event,unlock,{once:true})
  function chime(){
    if(!audio)return
    for(const [i,hz] of [660,990,1320].entries()){
      const t=audio.currentTime+i*.067,osc=audio.createOscillator(),gain=audio.createGain()
      osc.frequency.value=hz
      gain.gain.setValueAtTime(.0001,t)
      gain.gain.exponentialRampToValueAtTime(.08,t+.01)
      gain.gain.exponentialRampToValueAtTime(.0001,t+.37)
      osc.connect(gain).connect(audio.destination)
      osc.start(t);osc.stop(t+.38)
    }
  }
  const dust=new T.InstancedMesh(new T.OctahedronGeometry(.1),gold,160)
  dust.frustumCulled=false
  g.scene.add(dust)
  let active=[],burst
  function sync(){
    counter.textContent='★ '+g.save.stars.length+'/'+stars.length
    active=[]
    for(const s of pieces){
      s.item.visible=false
      if((s.era!==g.id&&s.era!=='all')||g.save.stars.includes(s.id))continue
      s.base=approachAt(g.data,s.x,s.z)??heightAt(s.x,s.z)
      active.push(s)
    }
  }
  function hints(ctx,screen,zoom){
    if(g.save.stars.length<30)return
    ctx.save()
    ctx.fillStyle='#f98b215c'
    ctx.textAlign='center'
    ctx.textBaseline='middle'
    ctx.font='bold 13px "DM Sans", sans-serif'
    for(const s of active){
      const [u,v]=screen({x:Math.round(s.x/24)*24,z:Math.round(s.z/24)*24})
      ctx.beginPath();ctx.arc(u,v,Math.max(11,19*zoom),0,7)
      ctx.fill()
      ctx.strokeStyle='#fff6d9';ctx.lineWidth=4;ctx.stroke()
      ctx.save()
      ctx.setLineDash([4,3])
      ctx.strokeStyle='#a34107';ctx.lineWidth=2;ctx.stroke()
      ctx.restore()
      ctx.strokeText('?',u,v,20)
      ctx.save()
      ctx.fillStyle='#853406'
      ctx.fillText('?',u,v,20)
      ctx.restore()
    }
    ctx.restore()
  }
  const mat=new T.Matrix4()
  function update(){
    const t=g.time,{x,z}=g.player.position
    let count=0
    for(const s of active){
      const d=Math.hypot(s.x-x,s.z-z)
      s.item.visible=d<84
      if(!s.item.visible)continue
      const y=s.base+1.65+.22*Math.sin(t*3+s.x)
      s.item.position.set(s.x,y,s.z)
      // Turn toward the chase camera so a star never vanishes edge-on.
      s.item.rotation.y=Math.atan2(g.camera.position.x-s.x,g.camera.position.z-s.z)+.46*Math.sin(t*2)
      s.item.rotation.z=.15*Math.sin(t*2.5)
      if(d<3.6){
        g.save.stars.push(s.id)
        burst={x:s.x,y,z:s.z,t}
        sync()
        g.persist()
        chime()
        g.notify(g.save.stars.length===30?'Star 30 · Map hints unlocked!':'★ Star found · '+g.save.stars.length+'/60')
        continue
      }
      for(let i=0;i<3;i++){
        const a=t*2+i*2.094
        dust.setMatrixAt(count++,mat.makeTranslation(s.x+Math.sin(a),y+Math.sin(2*a),s.z+Math.cos(a)))
      }
    }
    if(burst&&t-burst.t<.82){
      const f=(t-burst.t)/.82
      for(let i=0;i<28;i++){
        const a=i*2.4,r=3.5*f
        dust.setMatrixAt(count++,mat.makeScale(1-f,1-f,1-f).setPosition(
          burst.x+r*Math.sin(a),burst.y+f*(4+3*Math.sin(i))-5*f*f,burst.z+r*Math.cos(a)))
      }
    }
    dust.count=count
    dust.instanceMatrix.needsUpdate=true
  }
  sync()
  return {update,sync,hints,get active(){return active}}
}
