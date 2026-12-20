// Run after npm run convert. Use real site footprints and the live selection,
// availability and history functions. The walkers are simulated without WebGL.
import assert from 'node:assert/strict'
import campus from '../public/campus.json' with {type:'json'}
import {campusAt} from '../src/data/eras.js'
import {lineById,slugFor} from '../src/data/content.js'
import {createPlaces} from '../src/ui/places.js'
import {contextFor,dialogueSites,spawnVoice,speechMemory} from '../src/game/chatter.js'

const routes={
  '1883':['old','oaks','college-hill'],
  '1969':['mai','std','lbj'],
  today:['pcl','main-mall','gre']
}

function visitPoint(game,key){
  if(key==='college-hill'){
    // The third founding-era stop is on the dirt approach south of Old Main.
    const [x,z]=game.data.lines[0].points.find(([,z])=>z>150)
    return {x,z}
  }
  const site=game.catalog.places.find(p=>p.story===key)
  assert(site,key)
  const door=site.building?.doors.find(d=>d.main)
  return door?{x:door.x+7*door.nx,z:door.z+7*door.nz}:site
}

function simulate(perEra,seed=1883){
  const random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
  const memory=speechMemory()
  const counts=new Map(),byEra={}
  let total=0,leaks=0
  for(const [id,keys] of Object.entries(routes)){
    const data=campusAt(campus,id)
    const game={id,data,catalog:createPlaces(data),spirit:{},sky:{clock:{}}}
    const sites=dialogueSites(game)
    const used=new Set()
    const groups=keys.map(key=>{
      const point=visitPoint(game,key)
      // A low-quality group size. Vary time and Spirit as students spawn.
      return Array.from({length:12},(_,i)=>{
        const student={x:point.x+random()*6-3,z:point.z+random()*6-3}
        game.sky.clock.hour=[8,12,16,19,22][i%5]
        game.spirit.tier=Math.floor(i*5/12)
        const context=contextFor(game,sites,student)
        if(key!=='college-hill')assert(context.places.has(slugFor(key)),key)
        student.voice=spawnVoice(context,random)
        student.tier=context.tier
        return student
      })
    })
    // One pass through each group, then return to those same students.
    for(let n=0;n<perEra;n++){
      const student=groups[n%3][Math.floor(n/3)%12]
      const time=total*10
      assert(memory.available(student,time,id))
      const speaker=memory.newcomer([student])
      const line=memory.start(speaker,time,id)
      assert(line&&line===lineById(line.id,id))
      assert(line.spiritMin<=student.tier)
      assert.equal(line.archetype,student.voice.archetype)
      assert.notEqual(line.archetype,'any')
      if(Object.hasOwn(line,'trigger'))leaks++
      counts.set(line.id,(counts.get(line.id)??0)+1)
      used.add(line.id)
      total++
    }
    byEra[id]=used.size
  }
  const [most,count]=[...counts].sort((a,b)=>b[1]-a[1])[0]
  console.log(total+' encounters · '+counts.size+' distinct · '+most+' '+count+'/'+total+
    ' ('+(100*count/total).toFixed(2)+'%) · '+leaks+' triggered as ambient',byEra)
  assert.equal(total,perEra*3)
  assert(counts.size>=40,'fewer than 40 distinct ambient lines')
  assert(count<=total*.05,'a single line exceeded 5% of the total')
  assert.equal(leaks,0,'triggered line in the ambient pool')
}

simulate(100) // 300 total
simulate(300) // 300 per era
