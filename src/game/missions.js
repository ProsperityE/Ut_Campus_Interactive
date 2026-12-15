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
  const list=()=>missions.filter(m=>m.era===g.id)
  let run,starting=false
  const target=()=>run?.m.stops[run.i]
  const score=m=>g.save.records[m.id]
  function place(obj,at){
    obj.position.set(at.x,heightAt(at.x,at.z)+.12,at.z)
  }
  function sync(){
    hud.hidden=!run
    const end=target()
    flags.forEach((f,i)=>{
      f.visible=!run&&missions[i].era===g.id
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
    g.setTarget(null)
    sync()
  }
  async function start(m){
    if(starting)return
    starting=true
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
      sync()
    }finally{starting=false}
  }
  function open(m){
    const best=score(m)
    g.popup(m.name,m.brief+'\n\n'+eraName(m.era)+'  ·  '+modes[m.mode]+'  ·  '+m.medals.map((v,i)=>ranks[i]+' '+v+'s').join('  /  ')+
      (best?'\nPersonal best · '+best.medal+' in '+best.seconds.toFixed(1)+' s':'')+
      '\nStarts at '+m.label+'. Follow the mint flags. Fast travel ends a run.',
      [[run?'Replace run':'Start mission',()=>start(m)]])
  }
  function finish(won){
    const {m,time}=run
    cancel()
    const rank=ranks[m.medals.findIndex(t=>time<=t)]
    if(won&&(!score(m)||score(m).seconds>time)){
      g.save.records[m.id]={medal:rank,seconds:time}
      g.persist()
    }
    g.popup(won?rank+' medal!':'Time’s up',m.name+' · '+time.toFixed(1)+' s\n'+
      (won?'Personal best · '+score(m).seconds.toFixed(1)+' s':'Aim for the mint flag before '+m.medals[2]+' seconds.'),
      [['Retry',()=>start(m)]])
  }
  $('quest-retry').onclick=()=>run&&start(run.m)
  $('quest-cancel').onclick=cancel
  function update(dt){
    if(starting)return
    const {x,z}=g.player.position
    if(!run){
      const m=list().find(m=>Math.hypot(m.x-x,m.z-z)<6)
      if(m)g.offer('Start '+m.name,()=>open(m))
      for(const f of flags)if(f.visible)f.rotation.y=-g.player.heading
      return
    }
    goal.rotation.y=-g.player.heading
    const {m}=run,end=target()
    run.time+=dt
    const rank=ranks[m.medals.findIndex(t=>run.time<=t)]
    if(!rank)return finish(false)
    $('objective-time').textContent=run.time.toFixed(1)+' s · '+rank
    if(end.era!==g.id){
      g.offer('Switch to '+eraName(end.era),()=>g.changeEra(end.era))
      return
    }
    if(g.player.mode!==m.mode){
      $('objective-help').textContent='Choose '+modes[m.mode]+' to continue'
      return
    }
    $('objective-help').textContent=end.label
    if(Math.hypot(x-end.x,z-end.z)>7)return
    if(++run.i===m.stops.length)return finish(true)
    g.notify('Checkpoint · '+(run.i-1)+'/'+(m.stops.length-1))
    sync()
  }
  sync()
  return {sync,update,list,open,start,cancel,get current(){return run},get target(){return target()}}
}
