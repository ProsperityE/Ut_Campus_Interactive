import d from '../public/campus.json' with {type:'json'}
import {campusAt} from '../src/data/eras.js'
import {stars} from '../src/data/stars.js'
import {createCollision} from '../src/core/collision.js'
import {pointInPolygon} from '../src/core/geo.js'
import assert from 'node:assert/strict'
assert.equal(new Set(stars.map(s=>s.id)).size,60)
for(const id of ['1883','1969','today']){
  const data=campusAt(d,id), c=createCollision(data)
  const water=data.areas.filter(a=>a.tags.natural==='water')
  const {left,top,right,bottom}=data.limits
  // Flood dry ground from spawn. Exclude enclosed courtyards.
  const step=2, w=Math.ceil((right-left)/step), h=Math.ceil((bottom-top)/step)
  const index=(x,z)=>Math.floor((z-top)/step)*w+Math.floor((x-left)/step)
  const queue=[index(-14,173)], seen=new Uint8Array(w*h)
  for(let j=0;j<queue.length;j++){
    const i=queue[j]
    for(const k of [i-1,i+1,i-w,i+w]){
      if(k<0||k>=seen.length||seen[k]||Math.abs(k%w-i%w)>1)continue
      const x=left+k%w*step,z=top+Math.floor(k/w)*step
      if(c.blocked(x,z,2.35)||water.some(a=>pointInPolygon(x,z,a.rings))){seen[k]=1;continue}
      seen[k]=2
      queue.push(k)
    }
  }
  for(const s of stars.filter(s=>s.era==='all'||s.era===id)){
    if(seen[index(s.x,s.z)]!==2){console.error('Unreachable',id,s);process.exitCode=1}
  }
}
