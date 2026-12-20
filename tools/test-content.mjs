// npm run convert first. Check the pack against real era catalogs.
import assert from 'node:assert/strict'
import campus from '../public/campus.json' with {type:'json'}
import {campusAt,eras} from '../src/data/eras.js'
import {createPlaces} from '../src/ui/places.js'
import {missions} from '../src/data/missions.js'
import * as game from '../src/data/content.js'

globalThis.location={search:'?unverified=0'}
const off=await import('../src/data/content.js?off')
globalThis.location.search='?debug&unverified=1'
const review=await import('../src/data/content.js?review')
delete globalThis.location
for(const pack of [game,off]){
  assert.deepEqual([pack.featured.length,pack.dialogue.length],[48,164])
  assert(!pack.factById('old-main-razed','today'))
  assert(!pack.factById('jester-big','1969'))
  assert(!pack.lineById('s69-jester','1969'))
}
assert.deepEqual([review.featured.length,review.dialogue.length],[50,165])
assert.equal(review.lineById('s69-jester','1969').factId,'jester-big')
assert.equal(review.dialogue.filter(l=>l.followUp).length,21)
assert.equal(review.featured.filter(f=>f.type==='myth-vs-truth').length,3)
for(const list of [review.featured,review.dialogue]){
  assert.equal(new Set(list.map(item=>item.id)).size,list.length)
  for(const item of list){
    assert(!('note' in item))
    for(const url of item.sources??item.source??[])assert.equal(new URL(url).protocol,'https:')
  }
}
const catalogs=Object.fromEntries(eras.map(({id})=>[id,createPlaces(campusAt(campus,id))]))
for(const fact of review.featured){
  assert(fact.sources.length)
  for(const {id} of eras){
    if(!fact.eras.includes(id)){
      assert(!review.factById(fact.id,id))
      continue
    }
    const place=review.placeForFact(catalogs[id],fact,id)
    assert(place && review.factsFor(place.story,id).includes(fact),fact.id+' in '+id)
  }
}
const mid=catalogs['1969']
assert.equal(mid.places.find(p=>p.story==='std').name,'Memorial Stadium')
assert(mid.places.find(p=>p.story==='lbj').building.construction)
assert(mid.future.some(p=>p.story==='pcl'))
assert(!review.factsFor('tmm','1969').length)
assert(!review.lineById('rd-gallop1','1883'))
assert.equal(game.formatLine('Hello {playerName}!','TEX'),'Hello TEX!')
assert.deepEqual([0,6,11,14,18,21].map(game.timeOfDay),
  ['night','morning','midday','afternoon','evening','night'])

const mismatched=[]
for(const l of review.dialogue){
  for(const era of l.era){
    if(!review.lineById(l.id,era))continue
    if(l.factId&&!review.factById(l.factId,era))mismatched.push([l.id,era])
    const nearby=new Set(['campus-wide',...catalogs[era].places.map(p=>game.slugFor(p.story??p.name))])
    const context={era,tier:l.spiritMin,places:nearby,period:l.timeOfDay[0]??'morning',
      triggers:new Set(l.trigger?[l.trigger]:[])}
    assert(review.matches(l,context),l.id+' in '+era)
    if(l.spiritMin)assert(!review.matches(l,{...context,tier:l.spiritMin-1}))
    if(l.trigger)assert(!review.matches(l,{...context,triggers:new Set()}))
    if(l.places.length)assert(!review.matches(l,{...context,places:new Set()}))
    if(l.timeOfDay.length)assert(!review.matches(l,{...context,period:'other'}))
    if(era==='1883')assert(!/\bBevo\b|Hook .em/i.test(l.text))
  }
}
assert.deepEqual(mismatched,[['ob-party','1969'],['s69-bevo','1969']])
const triggers=new Set(['hookem','gallop-near','tower-lit','ride:bike','ride:scooter','ride:scooter-boost'])
for(const hat of [1,2,3,4,5]){
  const outfit={hat,trail:hat%2+1,tag:'TEX',wrap:1}
  for(const event of game.outfitTriggers(outfit,1,'today'))triggers.add(event)
}
for(const [id,slug] of Object.entries(game.missionSlugs)){
  assert(missions.some(m=>m.id===id))
  triggers.add('mission-complete:'+slug)
}
assert.deepEqual(new Set(review.dialogue.map(l=>l.trigger).filter(Boolean)),triggers)
console.log('Content OK · 50 cards, 165 lines, 23 triggers, era catalogs and verification gates')
