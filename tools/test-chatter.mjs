// Focused checks for the same dialogue rules used by the walking students.
import assert from 'node:assert/strict'
import {dialogue} from '../src/data/content.js'
import {nearShop,shopTopic,canSpeak,changedItems,outfitComments,reaction,spawnVoice,speak,speechMemory,weight} from '../src/game/chatter.js'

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

const memory=speechMemory()
const actor=x=>({x,z:0,voice:spawnVoice(here,()=>0)})
const a=actor(0),b=actor(2)
const lineA=memory.start(a,0,'today')
const lineB=memory.start(b,1,'today')
assert.notEqual(lineA.id,lineB.id)
assert(!memory.start(actor(5),2,'today'))
assert(!memory.start(actor(30),2,'today'))
assert(memory.start(actor(36),2,'today'))
assert(memory.start(actor(5),8,'today'))
assert(!memory.start(a,89,'today'))
for(let i=0;i<45;i++)memory.start(actor(0),90+i*10,'today')
assert.equal(memory.entries.length,40)
assert.equal(memory.recent.length,40)
assert.equal(memory.entries[0].time,140)
assert.deepEqual(memory.entries.map(e=>e.id),memory.recent)
for(let i=3;i<memory.recent.length;i++)assert.equal(memory.recent[i],memory.recent[i-3])
console.log('Variety checks passed · recent 40, oldest first fallback, 30 m and 8 s boundaries')

const stem={...here,archetype:'stressed-stem'}
const fan={...here,archetype:'superfan'}
assert.equal(reaction('mission-complete:late-for-class',stem,[]).id,'mc-class')
assert.equal(reaction('mission-complete:late-for-class',fan,[]),undefined)
assert.equal(reaction('hookem',fan,[],()=>0).archetype,'any')
assert.equal(reaction('hookem',{...fan,era:'1883',archetype:'townsperson-1883'},[]),undefined)
assert.equal(reaction('hookem',{...fan,era:'1883',archetype:'professor-1883'},[]).id,'s83-hookem-2')
const professor=spawnVoice({...here,era:'1883'},()=>.99)
const wrong=reaction('mission-complete:late-for-class',stem,[])
assert.equal(speak(professor,1,wrong),undefined)
assert(canSpeak(professor,1))
console.log('Archetypes passed · specific reactions, wildcard events and mismatched speaker rejection')

const shops={shops:[{door:{x:35,z:0}}]}
assert(nearShop(shops,{x:5,z:0}))
assert(!nearShop(shops,{x:4,z:0}))
const lunch=dialogue.filter(l=>l.id.startsWith('t-lunch-'))
assert.equal(lunch.length,6)
for(const l of lunch){
  assert(l.verified&&!Object.hasOwn(l,'trigger')&&shopTopic(l))
  assert.deepEqual(l.era,['today'])
  assert.equal(weight(l,{...here,byShop:true}),2.5*weight(l,here))
}
const study=dialogue.find(l=>l.id==='t-cooked')
const diner={voice:{lines:[lunch[0]],turn:0}}
const reader={voice:{lines:[study],turn:0}}
const local=speechMemory()
assert.equal(local.newcomer([reader,diner],false),reader)
assert.equal(local.newcomer([reader,diner],true),diner)
local.recent.push(lunch[0].id)
assert.equal(local.newcomer([diner,reader],true),reader)

function topicalDraws(byShop){
  let total=0,seed=431
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const block={...context(),places:new Set(['the-drag']),byShop}
  for(let i=0;i<1000;i++)if(shopTopic(spawnVoice(block,random).lines[0]))total++
  return total
}
const away=topicalDraws(false),close=topicalDraws(true)
assert(close>away&&close<750)
console.log('Food and Drag opening lines per 1,000 with location held constant ·',away,'without shop bias,',close,'with bias')
