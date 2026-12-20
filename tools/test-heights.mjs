import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {assignHeights, variedHeight} from './heights.js'
import table from '../src/data/building-heights.json' with {type:'json'}
import campus from '../public/campus.json' with {type:'json'}
import {campusAt} from '../src/data/eras.js'
import {createCollision} from '../src/core/collision.js'
import {pointInPolygon} from '../src/core/geo.js'
import {prepareElevation} from '../src/world/elevation.js'
import {createPlaces} from '../src/ui/places.js'

const byId = new Map(campus.buildings.map(b => [b.id, b]))
assert.equal(new Set(table.map(row => row.id)).size, 60)
for (const row of table) {
  const [id, part] = row.id.split('#')
  const b = byId.get(id)
  assert(b && b.heightSource === 'curated', row.id)
  assert(['official', 'secondary', 'estimate'].includes(row.confidence))
  assert(row.heightMeters > 0 && Number.isInteger(row.floors) && row.floors > 0)
  assert.equal(new URL(row.source).protocol, 'https:')
  if (part) {
    assert.equal(part, 'tower')
    assert.equal(row.floors, 27)
    assert.equal(row.heightMeters, 307 * .3048)
    assert.equal(b.towerHeight, row.heightMeters)
  } else {
    assert.equal(b.floors, row.floors)
    assert.equal(b.height, row.heightMeters)
  }
}

// Exercise competing inputs, including an imperial height and an invalid tag.
const fixtures = [
  {id:table[1].id, tags:{height:'200', 'building:levels':'9'}},
  {id:'way/1', tags:{height:'70 ft', 'building:levels':'2'}},
  {id:'way/2', tags:{height:'unknown', 'building:levels':'4'}},
]
assignHeights(fixtures)
assert.deepEqual(fixtures.map(b => b.height), [table[1].heightMeters, 70*.3048, 15.2])

const defaults = readFileSync(new URL('../data/default-heights.csv', import.meta.url),'utf8').trim().split('\n').slice(1)
assert.equal(defaults.length, campus.buildings.filter(b=>b.heightSource==='default').length)
for (const line of defaults) {
  const id = line.split('"')[1], nominal = Number(line.split(',').at(-1))
  const h = byId.get(id).height
  assert(h >= nominal*.85-1e-8 && h <= nominal*1.15+1e-8, id)
  assert.equal(h, variedHeight(id, nominal))
}
const copy = structuredClone(campus.buildings).reverse()
assignHeights(copy)
for (const b of copy) {
  assert(Number.isFinite(b.height) && b.height > 0, b.id)
  assert.equal(b.height, byId.get(b.id).height)
}
console.log(table.length, 'curated records and', defaults.length, 'bounded defaults passed')

// Probe both sides of a wall, including courtyard walls. Isolate the
// polygon for this test since an adjacent footprint may touch it.
function checkWall(data, building, ring) {
  const scene = createCollision({...data, buildings:[building], areas:[]})
  for (let i=0; i<ring.length; i++) {
    const [ax,az] = ring[i], [bx,bz] = ring.at(i-1)
    const len = Math.hypot(bx-ax, bz-az)
    if (len<1) continue
    const nx = (az-bz)/len, nz = (bx-ax)/len
    const x = (ax+bx)/2, z = (az+bz)/2
    for (const sign of [-1,1]) {
      const dx = sign*nx, dz = sign*nz
      if (!pointInPolygon(x-dx*.1,z-dz*.1,building.rings) || scene.blocked(x+dx*2,z+dz*2,1.15)) continue
      assert(scene.blocked(x-dx*.1,z-dz*.1),building.id)
      assert(scene.cameraDistance(x+dx*2,z+dz*2,-3*dx,-3*dz) < 2,building.id)
      let p = [x+dx*2,z+dz*2]
      for(let j=0;j<10;j++) p=scene.move(...p,-dx*.25,-dz*.25,1.15)
      assert(!scene.blocked(...p,1.149),building.id)
      return
    }
  }
  assert.fail('No testable edge on '+building.id)
}

for (const era of ['1883','1969','today']) {
  const data = campusAt(campus,era)
  prepareElevation(data)
  const collision = createCollision(data)
  const targets = data.buildings.filter(b=>b.heightSource==='curated'||b.landmark==='old'||b.ref==='STD')
  if (era==='1969') assert.equal(targets.find(b=>b.ref==='STD').height,22)
  if (era==='1883') assert(!targets.some(b=>b.ref==='MAI'))
  if (era==='today') assert.equal(targets.length,table.length-1)
  for (const b of targets) for (const ring of b.rings) checkWall(data,b,ring)
  let arrivals=0
  for (const size of [1,2]) {
    const radius=1.15*size
    const {places,arrival}=createPlaces(data,collision,{radius,size})
    for (const b of targets) {
      const place=places.find(p=>p.building===b)
      assert(place,b.id)
      const site=arrival(place)
      assert(site && !collision.blocked(site.x,site.z,radius),era+' '+b.name)
      arrivals++
    }
  }
  console.log(era, targets.length, 'footprints,', targets.flatMap(b=>b.rings).length, 'rings,', arrivals, 'clear arrivals')
}
