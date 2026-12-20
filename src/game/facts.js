import facts from '../data/facts.json'
import {missions} from '../data/missions.js'

export const featured=facts.filter(f=>f.verified&&f.sources.length)
export const factFor=(place,era,index=0)=>{
  const choices=featured.filter(f=>f.place===place&&f.era.includes(era))
  return choices[index%choices.length]
}

export function tryIt(g,place,key){
  const mission=missions.find(m=>m.id===key)
  if(mission)return [mission.name,()=>g.missions.open(mission)]
  if(key==='photo')return ['Frame a photo',()=>g.photo.open()]
  if(key==='cheer')return ['Hook ’em!',()=>g.spirit.salute()]
  if(key==='activity'){
    const site=g.activities.sites.find(s=>s.place===place)
    if(site)return [site.spec[0],()=>g.activities.play(site)]
  }
  return []
}
