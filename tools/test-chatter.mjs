// Focused checks for the same dialogue rules used by the walking students.
import assert from 'node:assert/strict'
import {changedItems,outfitComments} from '../src/game/chatter.js'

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
