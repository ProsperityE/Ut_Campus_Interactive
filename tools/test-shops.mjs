import assert from 'node:assert/strict'
import base from '../public/campus.json' with {type:'json'}
import shops from '../src/data/shops.json' with {type:'json'}
import {campusAt} from '../src/data/eras.js'
import {createCollision} from '../src/core/collision.js'
import {pointInPolygon} from '../src/core/geo.js'
import {prepareElevation} from '../src/world/elevation.js'
import {createPlaces,normalize} from '../src/ui/places.js'

const data=campusAt(base,'today')
prepareElevation(data)
const collision=createCollision(data)
const player={size:1,radius:1.15}
const catalog=createPlaces(data,collision,player)
assert.equal(catalog.shops.length,shops.length)
assert.equal(new Set(data.shops.map(s=>s.id)).size,shops.length)
const hosts=new Map(data.buildings.map(b=>[b.id,b]))
let maxDistance=0
for(const p of catalog.shops){
  const {shop,name}=p
  assert.ok(name.trim()&&p.search.includes(normalize(name)))
  const {x,z,nx,nz}=shop.door
  if(shop.type==='stall')assert.ok(collision.blocked(x-nx,z-nz),name)
  if(shop.type==='store'){
    assert.ok(pointInPolygon(x-nx*.15,z-nz*.15,hosts.get(shop.host).rings),name)
    assert.ok(!collision.blocked(x+nx*.9,z+nz*.9),name)
  }
  for(const size of [1,1.5,2]){
    Object.assign(player,{size,radius:size*1.15})
    for(const dest of [catalog.destination(p),catalog.arrival(p)]){
      assert.ok(dest&&!collision.blocked(dest.x,dest.z,player.radius),name)
      maxDistance=Math.max(maxDistance,Math.hypot(dest.x-x,dest.z-z))
    }
  }
}
console.log(shops.length,'searchable sites with clear waypoints and arrivals at all sizes. Furthest approach',maxDistance.toFixed(1),'m')
for(const era of ['1969','1883']){
  const world=campusAt(base,era)
  assert.equal(world.shops.length,0)
  assert.equal(world.outdoorShops.length,0)
  const strip=world.buildings.flatMap(b=>b.shops??[])
  assert.deepEqual([...new Set(strip.map(s=>s.name))].sort(),
    era==='1969'?['Bookstore','Cafe','Drugstore','Record Shop']:[])
  assert.ok(strip.every(s=>s.illustrative&&!s.id&&!s.osmId))
  console.log(era,strip.length,'illustrative shop fronts')
}
