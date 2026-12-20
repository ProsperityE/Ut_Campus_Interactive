// Focused checks for the same dialogue rules used by the walking students.
import assert from 'node:assert/strict'
import {canSpeak,changedItems,outfitComments,spawnVoice,speak,weight} from '../src/game/chatter.js'

const look={trail:1,wrap:1}
const context=()=>({era:'today',tier:0,period:'morning',places:new Set()})
const trail=changedItems({wrap:1},look)
const wrap=changedItems({trail:1},look)
assert.deepEqual(trail,['bevo-outfit:trail-confetti'])
assert.deepEqual(wrap,['bevo-outfit:horn-wrap'])
assert.deepEqual(changedItems(look,{...look}),[])
assert.deepEqual(changedItems(look,{wrap:1}),[])
assert.deepEqual(changedItems(look,{...look,tag:'TEX'}),['bevo-outfit:name-tag'])

const comment=outfitComments(()=>0)
const student={archetype:'superfan'}
const tryItem=(items,t)=>comment(items,[student],t,context,[])?.line.id
assert.equal(tryItem(trail,0),'ob-trail-confetti')
assert.equal(tryItem(wrap,59.99),undefined)
assert.equal(tryItem(wrap,60),'ob-horns')
assert.equal(tryItem(trail,179.99),undefined)
assert.equal(tryItem(trail,180),'ob-trail-confetti')
assert.equal(tryItem(trail,360),undefined) // no consecutive repeats even after cooldown
let comments=0
for(let bin=0;bin<1000;bin++){
  const draw=outfitComments(()=>(bin+.5)/1000)
  if(draw(trail,[student],0,context,[]))comments++
}
assert.equal(comments,100)
const draws=[.18,.08,.1]
const volunteer=outfitComments(()=>draws.shift())(wrap,[{},student],0,context,[])
assert.equal(volunteer.student,student)
console.log('Outfit rules passed · 100 / 1,000 uniform draws, 60 s global and 180 s per item')

const here={...context(),tier:2,places:new Set(['pcl'])}
const sample={places:['pcl'],timeOfDay:['morning'],spiritMin:2}
assert.equal(weight(sample,here),9)
assert.equal(weight(sample,{...here,period:'midday'}),4.5)
assert.equal(weight(sample,{...here,tier:3,period:'night',places:new Set()}),1)
for(const era of ['1883','1969','today']){
  for(let i=0;i<150;i++){
    const tier=i%5
    const voice=spawnVoice({...here,era,tier},()=>i/150)
    assert.equal(new Set(voice.lines.map(l=>l.id)).size,3)
    for(const l of voice.lines){
      assert(l.era.includes(era)&&l.spiritMin<=tier&&!l.trigger)
      assert.equal(l.archetype,voice.archetype)
    }
    const first=speak(voice,0)
    assert(!canSpeak(voice,89.99))
    assert.equal(speak(voice,75),undefined)
    assert.equal(speak(voice,90),voice.lines[1])
    assert.equal(speak(voice,180),voice.lines[2])
    assert.equal(speak(voice,270),first)
  }
}
console.log('Ambient draws passed · weights, uniqueness, rotation and speaker cooldown')
