import {dialogue,matches,outfitTriggers,timeOfDay} from '../data/content.js'

// Never mix the two pools. A failed event is not a reason to try other events.
const ambient=dialogue.filter(l=>!Object.hasOwn(l,'trigger')&&l.archetype!=='any')
const reactions=new Map()
for(const line of dialogue){
  if(!line.trigger)continue
  if(!reactions.has(line.trigger))reactions.set(line.trigger,[])
  reactions.get(line.trigger).push(line)
}

export function contextFor(g,places){
  return {era:g.id,tier:g.spirit.tier,period:timeOfDay(g.sky.clock.hour),places}
}

export function movement({mode,boosting,speed}){
  if(mode===1)return boosting?'ride:scooter-boost':'ride:scooter'
  if(mode===2)return 'ride:bike'
  return speed>7?'gallop-near':null
}

export function reaction(trigger,context,recent,random=Math.random){
  const triggers=new Set([trigger])
  const eligible=(reactions.get(trigger)??[]).filter(l=>matches(l,{...context,triggers}))
  const fresh=eligible.filter(l=>!recent.includes(l.id))
  const pool=fresh.length?fresh:eligible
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
export function weight(line,{places,period,tier}){
  return (line.places.some(p=>places.has(p))?3:1)*
    (line.timeOfDay.includes(period)?2:1)*(line.spiritMin===tier?1.5:1)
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
// replacement from that same role. Keep the hand across render-distance culls.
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
export function speak(voice,time,eventLine){
  if(!canSpeak(voice,time))return
  voice.last=time
  if(eventLine)return eventLine
  const line=voice.lines[voice.turn]
  voice.turn=(voice.turn+1)%voice.lines.length
  return line
}
