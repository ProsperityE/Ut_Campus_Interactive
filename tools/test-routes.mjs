import data from '../public/campus.json' with {type:'json'}
import {campusAt} from '../src/data/eras.js'
import {createCollision} from '../src/core/collision.js'
import {missions} from '../src/data/missions.js'
import assert from 'node:assert/strict'
const worlds=Object.fromEntries(['1883','1969','today'].map(id=>[id,createCollision(campusAt(data,id))]))
for(const m of missions){
  let meters=0
  for(let i=1;i<m.stops.length;i++){
    const a=m.stops[i-1], b=m.stops[i],length=Math.hypot(b.x-a.x,b.z-a.z)
    meters+=length
    for(let s=0;s<=Math.ceil(length*4);s++){
      const t=s/Math.ceil(length*4),x=a.x+t*(b.x-a.x),z=a.z+t*(b.z-a.z)
      if(worlds[b.era].blocked(x,z,2.31)){
        console.error(m.id,'leg',i,x,z,worlds[b.era].nearest(x,z)?.name)
        process.exitCode=1
        break
      }
    }
  }
  assert(m.medals[2]>meters/[14,13,10][m.mode])
  console.log(m.id,Math.round(meters),'m')
}
