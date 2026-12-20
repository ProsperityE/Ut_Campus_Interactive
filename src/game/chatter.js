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

export function chooseAmbient(context,recent){
  let pick,best=-Infinity
  for(const line of ambient){
    if(!matches(line,context))continue
    const score=Math.random()*3+(line.places.length?5:0)+(line.timeOfDay.length?2:0)
      +line.spiritMin*.85-(recent.includes(line.id)?13:0)
    if(score>best){pick=line;best=score}
  }
  return pick
}
