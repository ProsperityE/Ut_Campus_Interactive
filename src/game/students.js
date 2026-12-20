import {Vector3} from 'three'
import {dialogue,formatLine,missionSlugs,slugFor} from '../data/content.js'
import {speaker,talk} from './dialogue.js'
import {dialogueDebug} from './dialogueDebug.js'
import {bubbleSeconds,changedItems,contextFor,movement,outfitComments,reaction,spawnVoice,speechMemory} from './chatter.js'
import {range as distanceToSite} from './discovery.js'
import {quality} from '../core/quality.js'
import {actors,ground} from './people.js'
import './students.css'

const $=id=>document.getElementById(id)
const limits={low:12,medium:24,high:38}
function paths(g,sites){
  const list=[]
  function add(a,b,dx,dz){
    list.push({id:list.length,a,b,dx,dz,x:a+dx/2,z:b+dz/2,length:Math.hypot(dx,dz),
      heading:Math.atan2(dx,dz),wave:0})
  }
  for(const {tags,points} of g.data.lines){
    if(!['path','pedestrian','footway','living_street'].includes(tags.highway)||tags.footway==='crossing'||tags.access==='private')continue
    for(let j=1;j<points.length;j++){
      const [x,z]=points[j-1],[u,v]=points[j],d=Math.hypot(u-x,v-z)
      if(d<6)continue
      const n=Math.ceil(d/30)
      for(let k=0;k<n;k++){
        const dx=(u-x)/n,dz=(v-z)/n
        add(x+k*dx,z+k*dz,dx,dz)
      }
    }
  }
  // In 1969 the surviving paths stop in the historic core. Give students
  // outside it short walks across the door apron, subject to select's checks.
  if(g.id==='1969')for(const site of sites){
    const door=site.building?.doors?.find(d=>d.main)
    if(!door||list.some(c=>distance(c,door)<40))continue
    const {x,z,nx,nz}=door
    for(const d of [7,13]){
      add(x+nx*d-6*nz,z+nz*d+6*nx,nz*12,-nx*12)
    }
  }
  return list
}
function distance(a,b){return Math.hypot(a.x-b.x,a.z-b.z)}

export function students(g){
  const cast=actors(g,40),pos=new Vector3()
  const bubble=$('quip'),chat=$('chat')
  let routes=[],active=[],near,last=-1,anchor,revision
  let sites=[],mission,ride,tower
  const voices=new Map()
  const events=[]
  const comment=outfitComments()
  const outfit=()=>({...g.save.outfit,blanket:g.save.blanket})
  let worn,changes
  function lights(){
    return g.id!=='1883'&&g.sky.clock.night>.5?(g.data.illumination||'orange'):null
  }
  function outfitChanged(){
    const next=outfit()
    changes=changedItems(worn,next)
    worn=next
  }
  const memory=speechMemory()
  const debug=dialogueDebug()
  function sync(reset=false){
    if(reset){
      voices.clear()
      memory.clear()
      debug?.clear()
    }
    const slugs=new Set(dialogue.filter(l=>l.era.includes(g.id)).flatMap(l=>l.places))
    sites=g.catalog.places.filter(p=>slugs.has(slugFor(p.story??p.name)))
    routes=paths(g,sites)
    mission=null
    worn=outfit()
    changes=[]
    events.length=0
    ride=movement(g.player)
    tower=lights()
    const early=g.id==='1883'
    $('hook').querySelector('span').textContent=early?'Wave':'Hook ’em!'
    $('salute').textContent=early?'Wave!':'🤘 Hook ’em!'
    document.querySelector('#controls .gesture').textContent=early?'Wave':'Hook ’em'
    active=[];last=-1;near=null
    cast.begin();cast.end()
    bubble.hidden=true
  }
  function completed(id){
    if(missionSlugs[id])mission={trigger:'mission-complete:'+missionSlugs[id],until:g.time+90}
  }
  chat.querySelector('.close').onclick=()=>chat.close()
  function cheer(){
    events.unshift('hookem')
    for(const c of active){
      if(distance(c,g.player.position)>14)continue
      c.wave=g.time+3
      if(g.missions.recruit(c))c.joined=g.missions.current
    }
  }
  function select(p){
    anchor={x:p.x,z:p.z};last=g.time;revision=quality.revision
    const possible=[]
    for(const c of routes){
      const dx=c.a+c.dx/2-p.x,dz=c.b+c.dz/2-p.z
      if(Math.abs(dx)>115||Math.abs(dz)>115)continue
      c.range=dx*dx+dz*dz
      possible.push(c)
    }
    const previous=active
    active=[]
    for(const c of possible.sort((a,b)=>a.range-b.range)){
      if(c.ok==null){
        c.ok=true
        for(let i=0;i<=c.length;i+=1.6){
          const x=c.a+i*c.dx/c.length,z=c.b+i*c.dz/c.length
          if(g.collision.blocked(x,z,.52)||g.collision.nearTrunk(x,z,.16)){c.ok=false;break}
        }
      }
      if(!c.ok)continue
      if(!c.voice){
        const key=g.id+'/'+c.id
        if(!voices.has(key)){
          const here=contextAt(c)
          const voice=spawnVoice(here)
          if(debug)voice.context=here
          voices.set(key,voice)
        }
        c.voice=voices.get(key)
      }
      active.push(c)
      if(active.length>=limits[quality.name])break
    }
    for(const c of previous)if(!active.includes(c))c.greeted=false
  }
  function contextAt(c){
    const places=new Set(['campus-wide'])
    for(const site of sites){
      if(distanceToSite(site,c.x,c.z,50)<=50)places.add(slugFor(site.story??site.name))
    }
    return contextFor(g,places,c.voice?.archetype)
  }
  function say(c,line,item){
    c.line=memory.start(c,g.time,g.id,line)
    if(!c.line)return
    debug?.add(memory.entries.at(-1),c.line,c.voice.context,item)
    c.greeted=true
    c.until=g.time+bubbleSeconds
    near=c
  }
  function respond(available,items){
    if(mission)events.push(mission.trigger)
    for(const trigger of events){
      for(const c of available){
        const reply=reaction(trigger,contextAt(c),memory.recent)
        if(!reply)continue
        if(trigger===mission?.trigger)mission=null
        return say(c,reply)
      }
    }
    if(items.length){
      const reply=comment(items,available,g.time,contextAt,memory.recent)
      if(reply)return say(reply.student,reply.line,reply.item)
    }
    if(!near||near.until<=g.time){
      const newcomer=memory.newcomer(available)
      if(newcomer)say(newcomer)
    }
  }
  function update(){
    const p=g.player.position,t=g.time
    if(last<0||revision!==quality.revision||distance(anchor,p)>22||t-last>.85)select(p)
    const nearby=[]
    cast.begin()
    for(const c of active){
      if(c.joined&&c.joined===g.missions.current)continue
      const phase=(.35+c.id*.771+t*(1.06+c.id%6*.092)/c.length)%2
      const u=.04+.92*(1-Math.abs(1-phase))
      c.x=c.a+u*c.dx;c.z=c.b+u*c.dz
      const wave=c.wave>t
      cast.person(c.id,c.x,c.z,wave?Math.atan2(p.x-c.x,p.z-c.z):c.heading+(phase>=1?Math.PI:0),
        {wave,walk:Math.sin(c.id+t*7.6)})
      c.distance=distance(p,c)
      if(c.distance>10)c.greeted=false
      if(c.distance>=8)continue
      pos.set(c.x,ground(g,c.x,c.z)+2.3,c.z).project(g.camera)
      if(Math.abs(pos.x)>.91||pos.y>.82||pos.y<-.68||Math.abs(pos.z)>1)continue
      c.left=(pos.x+1)*innerWidth/2
      c.top=(1-pos.y)*innerHeight/2
      nearby.push(c)
    }
    cast.end()
    bubble.hidden=true
    const next=movement(g.player),lit=lights()
    if(next&&next!==ride&&!(next==='ride:scooter'&&ride==='ride:scooter-boost'))events.push(next)
    if(lit&&lit!==tower)events.push('tower-lit')
    ride=next
    tower=lit
    if(mission&&t>mission.until)mission=null
    const items=changes
    changes=[]
    if(!nearby.length||g.missions.current||$('hud').classList.contains('sky-show')){
      events.length=0
      near=null
      return
    }
    nearby.sort((a,b)=>a.distance-b.distance)
    if(!nearby.includes(near)||!near.line)near=null
    const available=nearby.filter(c=>memory.available(c,t,g.id))
    if(available.length)respond(available,items)
    events.length=0
    const c=near
    if(!c)return
    if(!g.action)g.offer('Chat · '+speaker(c.line,c.voice.archetype),()=>talk(g,c))
    if(t>=c.until)return
    bubble.textContent=formatLine(c.line.text,g.save.outfit.tag)
    bubble.hidden=false
    bubble.style.left=c.left+'px'
    bubble.style.top=c.top+'px'
    bubble.onclick=()=>talk(g,c)
  }
  sync()
  return {update,cheer,sync,completed,outfitChanged,get log(){return memory.entries},get active(){return active},get near(){return near}}
}
