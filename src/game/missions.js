import {missionEvents} from './events.js'
import {officePuzzle} from './office.js'
import * as T from 'three'
import {missions} from '../data/missions.js'
import {heightAt} from '../world/elevation.js'
import {eraName} from './discovery.js'
import {modes} from '../player/rides.js'

const ranks=['Gold','Silver','Bronze']
const $=id=>document.getElementById(id)
function flag(color){
  const group=new T.Group()
  const material=new T.MeshBasicMaterial({color,side:T.DoubleSide})
  function part(geo,x,y,z){
    const mesh=new T.Mesh(geo,material)
    mesh.position.set(x,y,z)
    group.add(mesh)
    return mesh
  }
  part(new T.TorusGeometry(2.6,.115,6,36),0,.21,0).rotation.x=Math.PI/2
  part(new T.CylinderGeometry(.065,.085,5,8),0,2.5,0)
  part(new T.ConeGeometry(.93,2.4,3),1.2,4.15,0).rotation.z=-Math.PI/2
  return group
}

export function missionBoard(g){
  const hud=$('objective'),flags=missions.map(()=>flag(0xffb037)),goal=flag(0x36f5ca)
  g.scene.add(...flags,goal)
  const events=missionEvents(g)
  const available=m=>m.era===g.id||m.id==='lights'&&g.id==='1969'
  const list=()=>missions.filter(available)
  let run,starting=false
  const target=()=>run?.m.stops[run.i]
  const score=m=>g.save.records[m.id]
  function place(obj,at){
    obj.position.set(at.x,heightAt(at.x,at.z)+.12,at.z)
  }
  function orient(marker){
    marker.rotation.y=-g.player.heading
    // Keep the ring, lower the pole before it crosses the chase camera.
    const range=pos=>Math.hypot(marker.position.x-pos.x,marker.position.z-pos.z)
    const d=Math.min(range(g.camera.position),range(g.player.position))
    const height=T.MathUtils.smoothstep(d,4.7,8)
    marker.scale.y=Math.max(.001,height)
    marker.children[1].visible=marker.children[2].visible=height>.05
  }
  function sync(){
    hud.hidden=!run
    const end=target()
    flags.forEach((f,i)=>{
      f.visible=!run&&available(missions[i])
      if(f.visible)place(f,missions[i])
    })
    goal.visible=!!end&&end.era===g.id
    if(!run)return
    const text=goal.visible?end.label:'Switch to '+eraName(end.era)
    if(goal.visible)place(goal,end)
    g.setTarget({...end,name:text,mission:true})
    $('objective-title').textContent=run.m.name+' · '+run.i+'/'+(run.m.stops.length-1)
    $('objective-help').textContent=text
    $('objective-time').textContent='0.0 s'
  }
  function cancel(){
    run=null
    g.action=null
    events.clear()
    g.setTarget(null)
    sync()
  }
  async function start(m){
    if(starting)return
    starting=true
    if(m.id==='lights')m={...m,era:g.id==='1969'?'1969':'today'}
    try{
      cancel()
      if(g.id!==m.era)await g.changeEra(m.era)
      if(g.id!==m.era)return
      const next=m.stops[1]
      g.player.setMode(m.mode)
      g.player.refuel()
      g.rides.refresh()
      await g.travel({...m,yaw:Math.atan2(next.x-m.x,m.z-next.z)})
      run={m,i:1,time:0}
      events.setup(run,advance)
      sync()
      if(m.id==='lights'){
        g.redraw(0)
        officePuzzle(g,run,finish,cancel)
      }
    }finally{starting=false}
  }
  function open(m){
    const best=score(m)
    g.popup(m.name,(m.story?m.story+'\n\n':'')+m.brief+'\n\n'+(m.id==='lights'?'1969 / Today':eraName(m.era))+'  ·  '+modes[m.mode]+'  ·  '+m.medals.map((v,i)=>ranks[i]+' '+v+'s').join('  /  ')+
      (best?'\nPersonal best · '+best.medal+' in '+best.seconds.toFixed(1)+' s':'')+
      '\nReward · '+m.reward+' + 20 Spirit on first clear.'+(m.id==='lights'?'':'\nStarts at '+m.label+'. Fast travel ends a run.'),
      [[run?'Replace run':'Start mission',()=>start(m)]])
  }
  function finish(won){
    const {m,time}=run
    const fresh=!score(m)
    cancel()
    const rank=ranks[m.medals.findIndex(t=>time<=t)]
    if(won&&(!score(m)||score(m).seconds>time)){
      g.save.records[m.id]={medal:rank,seconds:time}
      g.persist()
    }
    if(won){
      g.students.completed(m.id)
      g.spirit.refresh()
      if(['gone','hex','lights'].includes(m.id)){
        g.spirit.showLights(m.id==='gone'?'29':'1',m.id==='hex')
      }
    }
    const show=()=>g.popup(won?rank+' medal!':'Time’s up',m.name+' · '+time.toFixed(1)+' s\n'+
      (won?(fresh?'+20 Spirit · '+m.reward+' unlocked':'Personal best · '+score(m).seconds.toFixed(1)+' s'):'Beat '+m.medals[2]+' seconds. Try again with the route in mind.'),
      [['Retry',()=>start(m)]])
    if(won&&['hex','gone','lights'].includes(m.id)){
      g.notify(rank+' · '+m.name+'! '+(fresh?'+20 Spirit':''))
      g.redraw(0)
      g.notify('J · Traditions restored to replay')
      return
    }
    show()
  }
  function advance(){
    if(!run)return
    g.action=null
    if(++run.i===run.m.stops.length)return finish(true)
    g.notify(run.m.id==='parcel'&&run.i===2?'Letter picked up!':'Checkpoint · '+(run.i-1)+'/'+(run.m.stops.length-1))
    sync()
  }
  $('quest-retry').onclick=()=>run&&start(run.m)
  $('quest-cancel').onclick=cancel
  function update(dt){
    if(starting||run?.m.id==='lights')return
    const {x,z}=g.player.position
    if(!run){
      const m=list().find(m=>Math.hypot(m.x-x,m.z-z)<6)
      if(m)g.offer('Start '+m.name,()=>open(m))
      for(const [i,f] of flags.entries()){
        const m=missions[i]
        f.visible=available(m)&&Math.hypot(x-m.x,z-m.z)<112
        if(f.visible)orient(f)
      }
      return
    }
    orient(goal)
    const {m}=run,end=target()
    run.time+=dt
    const rank=ranks[m.medals.findIndex(t=>run.time<=t)]
    if(!rank)return finish(false)
    $('objective-time').textContent=run.time.toFixed(1)+' s · '+rank
    if(end.era!==g.id){
      events.hide()
      g.offer('Switch to '+eraName(end.era),()=>g.changeEra(end.era))
      return
    }
    if(g.player.mode!==m.mode){
      events.hide()
      $('objective-help').textContent='Choose '+modes[m.mode]+' to continue'
      return
    }
    const i=run.i
    const {text,ready}=events.update(dt,end,Math.hypot(x-end.x,z-end.z)<=7)
    if(!run||i!==run.i)return
    $('objective-help').textContent=text
    if(ready)advance()
  }
  sync()
  return {recruit:events.recruit,cheer:events.cheer,sync,update,list,open,start,cancel,get current(){return run},get target(){return target()}}
}
