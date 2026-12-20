import {dialogue,matches,timeOfDay} from '../data/content.js'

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
