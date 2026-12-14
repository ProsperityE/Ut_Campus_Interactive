// Run after npm run convert. No canvas or browser needed.
import assert from 'node:assert/strict'
import base from '../public/campus.json' with {type:'json'}
import {campusAt, battleOak} from '../src/data/eras.js'
import {prepareElevation} from '../src/world/elevation.js'
import {plantings} from '../src/world/vegetation.js'
import {sightlines} from '../src/world/sightlines.js'

for(const era of ['today','1969','1883']){
  const data=campusAt(base,era)
  prepareElevation(data)
  const plants=plantings(data), room=sightlines(data)
  const oaks=plants.filter(p=>battleOak(p.x,p.z))
  assert.equal(oaks.length,3)
  assert(oaks.every(t=>t.kind==='oak' && t.mapped && t.rank===0))
  assert(plants.every(t=>room(t.x,t.z)>0 || battleOak(t.x,t.z)))
  const extra=plants.filter(t=>t.kind!=='shrub'&&!t.mapped)
  const medium=extra.filter(t=>t.rank<=.70).length
  assert(medium/extra.length>=.65 && medium/extra.length<=.75)
  console.log(era,medium,'of',extra.length,'supplemental trees at medium density')
}
