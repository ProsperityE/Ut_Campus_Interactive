import {distanceToSite} from '../core/geo.js'
import {dialogue,matches,outfitTriggers,slugFor,timeOfDay} from '../data/content.js'

// Never mix the two pools. A failed event is not a reason to try other events.
const ambient=dialogue.filter(l=>!Object.hasOwn(l,'trigger')&&l.archetype!=='any')
const reactions=new Map()
for(const line of dialogue){
  if(!line.trigger)continue
  if(!reactions.has(line.trigger))reactions.set(line.trigger,[])
  reactions.get(line.trigger).push(line)
}

export function dialogueSites(g){
  const slugs=new Set(dialogue.filter(l=>l.era.includes(g.id)).flatMap(l=>l.places))
  return g.catalog.places.filter(p=>slugs.has(slugFor(p.story??p.name)))
}

export function nearShop(data,pos){
  return data.shops.some(({door})=>(pos.x-door.x)**2+(pos.z-door.z)**2<=30**2)
}
export const shopTopic=line=>line.topics?.some(t=>t==='food'||t==='drag')

export function contextFor(g,sites,student){
  const places=new Set(['campus-wide'])
  for(const site of sites){
    if(distanceToSite(site,student.x,student.z,50)<=50)places.add(slugFor(site.story??site.name))
  }
  return {era:g.id,tier:g.spirit.tier,period:timeOfDay(g.sky.clock.hour),places,
    byShop:nearShop(g.data,student),archetype:student.voice?.archetype}
}

export function movement({mode,boosting,speed}){
  if(mode===1)return boosting?'ride:scooter-boost':'ride:scooter'
  if(mode===2)return 'ride:bike'
  return speed>7?'gallop-near':null
}

function hasVoice(line,archetype){
  return line.archetype==='any'?!!line.trigger:line.archetype===archetype
}

export function reaction(trigger,context,recent,random=Math.random){
  const triggers=new Set([trigger])
  const eligible=(reactions.get(trigger)??[]).filter(l=>hasVoice(l,context.archetype)&&matches(l,{...context,triggers}))
  if(!eligible.length)return
  const oldest=Math.min(...eligible.map(l=>recent.lastIndexOf(l.id)))
  const pool=eligible.filter(l=>recent.lastIndexOf(l.id)===oldest)
  return pool[Math.floor(random()*pool.length)]
}

// Only describe pieces Bevo just put on. Removing a piece or opening the
// wardrobe without making changes must not retrigger all the remaining gear.
export function changedItems(before,after){
  const added={}
  for(const key of ['hat','wrap','tips','trail','tag']){
    if(before[key]!==after[key]&&after[key])added[key]=after[key]
  }
  const blanket=['blanket','style','text']
  const changed=blanket.some(k=>before[k]!==after[k])&&blanket.some(k=>after[k])
  const items=outfitTriggers(added,changed).filter(k=>k!=='bevo-outfit:any')
  if(added.tips)items.push('bevo-outfit:horn-tips')
  return items
}

export function outfitComments(random=Math.random){
  const itemTimes=new Map()
  let lastTime=-Infinity,lastId
  return function comment(items,nearby,time,context,recent){
    if(time-lastTime<60)return
    const allowed=items.filter(item=>time-(itemTimes.get(item)??-Infinity)>=180)
    if(!allowed.length)return
    // One draw per nearby student on this change. A single winner can speak.
    const volunteers=nearby.filter(()=>random()<.1)
    for(const student of volunteers){
      const here=context(student)
      for(const item of allowed){
        const line=reaction(item,here,recent,random)??reaction('bevo-outfit:any',here,recent,random)
        if(!line||line.id===lastId||line.id===recent.at(-1))continue
        lastTime=time
        lastId=line.id
        itemTimes.set(item,time)
        return {student,line,item}
      }
    }
  }
}

// Place and clock are preferences for ambient speech. Era and tier are gates.
export function weight(line,{places,period,tier,byShop}){
  return (line.places.some(p=>places.has(p))?3:1)*
    (line.timeOfDay.includes(period)?2:1)*(line.spiritMin===tier?1.5:1)*(byShop&&shopTopic(line)?2.5:1)
}

function draw(pool,context,random){
  let position=random()*pool.reduce((total,l)=>total+weight(l,context),0)
  for(const line of pool){
    position-=weight(line,context)
    if(position<0)return line
  }
  return pool.at(-1)
}

// The first weighted draw establishes a voice. Draw the other two without
// replacement from that same role. Keep the same voice when the player returns.
export function spawnVoice(context,random=Math.random){
  const pool=ambient.filter(l=>l.era.includes(context.era)&&l.spiritMin<=context.tier)
  const first=draw(pool,context,random)
  const peers=pool.filter(l=>l.archetype===first.archetype&&l!==first)
  const second=draw(peers,context,random)
  const third=draw(peers.filter(l=>l!==second),context,random)
  if(!third)throw Error('Need three ambient lines for '+first.archetype)
  return {archetype:first.archetype,lines:[first,second,third],turn:0,last:-Infinity}
}

export const canSpeak=(voice,time)=>time-voice.last>=90
// Preserve a three-line rotation. Within its remaining slots, prefer a line
// outside the last 40, then the one heard longest ago (small historical pools).
function nextIndex(voice,recent){
  let index=voice.turn
  for(let i=index+1;i<voice.lines.length;i++){
    if(recent.lastIndexOf(voice.lines[i].id)<recent.lastIndexOf(voice.lines[index].id))index=i
  }
  return index
}

export function speak(voice,time,eventLine,recent=[]){
  if(!canSpeak(voice,time))return
  if(eventLine&&(!eventLine.trigger||!hasVoice(eventLine,voice.archetype)))return
  voice.last=time
  if(eventLine)return eventLine
  const index=nextIndex(voice,recent)
  const line=voice.lines[index]
  voice.lines[index]=voice.lines[voice.turn]
  voice.lines[voice.turn]=line
  voice.turn=(voice.turn+1)%voice.lines.length
  return line
}

export const bubbleSeconds=8
export function speechMemory(){
  const recent=[],entries=[]
  function available(c,time,era){
    if(!canSpeak(c.voice,time))return false
    let count=0
    for(let i=entries.length-1;i>=0;i--){
      const e=entries[i]
      if(time-e.time>=bubbleSeconds)break
      if(e.era===era&&Math.hypot(c.x-e.x,c.z-e.z)<=30&&++count>=2)return false
    }
    return true
  }
  function start(c,time,era,reply){
    if(!available(c,time,era))return
    const slot=c.voice.turn+1
    const line=speak(c.voice,time,reply,recent)
    if(!line)return
    entries.push({id:line.id,archetype:c.voice.archetype,time,era,x:c.x,z:c.z,
      trigger:line.trigger,slot,recent:recent.includes(line.id)})
    recent.push(line.id)
    if(recent.length>40){
      recent.shift()
      entries.shift()
    }
    return line
  }
  // Voices are assigned before the player reaches the shop. Prefer a
  // topical speaker on arrival, but never override the recent-line guard.
  function newcomer(available,byShop=false){
    let pick,best=Infinity
    for(const c of available){
      if(c.greeted)continue
      const next=c.voice.lines[nextIndex(c.voice,recent)]
      const index=recent.lastIndexOf(next.id)
      const topical=byShop&&shopTopic(next)
      const rank=index-(topical ? .5 : 0)
      if(rank<best){pick=c;best=rank}
      if(index===-1&&(!byShop||topical))break
    }
    return pick
  }
  return {recent,entries,available,start,newcomer,clear(){recent.length=entries.length=0}}
}
