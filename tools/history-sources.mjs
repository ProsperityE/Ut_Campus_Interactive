// Rebuild the source index from the actual cards. Run after npm run convert.
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import data from '../public/campus.json' with {type:'json'}
import {HISTORY,siteCard,storyKey} from '../src/data/history.js'
import {landmarks} from '../src/data/buildings.js'
import {campusAt} from '../src/data/eras.js'
import {featured} from '../src/data/content.js'

for(const key of Object.keys(landmarks))assert(HISTORY[key],key)
const sourceLabel = url => {
  const {hostname}=new URL(url)
  return hostname==='www.tshaonline.org'?'Handbook of Texas':hostname==='utdirect.utexas.edu'?'UT directory':
    hostname==='news.utexas.edu'?'UT News':hostname==='www.openstreetmap.org'?'OSM':
    hostname==='commons.wikimedia.org'?'Commons record':hostname==='github.com'?'Map export':hostname.replace(/^www\./,'')
}
const links = urls => {
  assert(urls.length>0)
  return urls.map(url=>{
    assert.equal(new URL(url).protocol,'https:')
    return '['+sourceLabel(url)+']('+url+')'
  }).join(' · ')
}
const text = ['# Three Moments in History',
  'The [card data](src/data/history.js) generates this index with `node tools/history-sources.mjs`. Sources open only when a reader follows a link. No historical photographs are packaged as game assets.',
  'The first line of each entry covers the description and date tag. Year labels on the timeline identify the event or dated record in that row. A future site previews one of these rows unless a separate preview is listed. Some places share one history, including Jester’s two residence halls.',
  'A **UT record** year is the university directory’s “UT Building Since” value. It can precede occupancy. The cards distinguish a dedication or opening when the sources disagree on completion. In particular the Handbook gives 1974 for PCL construction, while UT records and the library move support a 1977 opening. For Battle Hall UT distinguishes the 1911 opening from 1912 completion.',
  'The earlier [Phase 1 notes](https://github.com/ProsperityE/Ut_Campus_Interactive/blob/d42c4c4aac0426d4882ae66d0fde40c4eb3bebc8/src/data/history.js) remain in the project history for comparison. The current cards use the sources below.']
text.push('## Content pack',
  'These [fact cards](src/data/facts.json) appear in the default game. Each card links to its sources in the history panel. Student conversations with a related card use its ID. The separate timelines follow this list.',
  featured.map(f=>'- **'+f.id+'** · '+f.eras.join(', ')+' · '+links(f.sources)).join('\n'))
const seen = new Set()
for (const [key,card] of Object.entries(HISTORY)){
  if(seen.has(card))continue
  seen.add(card)
  assert.equal(card.moments.length,3,key)
  text.push('## '+card.name)
  const tag=card.built? (key==='ut'?'Founded':key==='old'?'West wing':card.label??'Built')+' '+card.built+' · ':''
  text.push(tag+card.desc+' '+links(card.sources))
  assert(card.hook && card.evidence.length,key)
  text.push('**Did you know?** '+card.hook+' '+links(card.evidence))
  if(card.note)text.push(card.note+' '+links([card.noteSource]))
  const rows=[]
  function row([date,body,...urls],prefix=''){
    assert(date && body,key)
    rows.push('- **'+prefix+date+'** '+body+' '+links(urls))
  }
  for(const fact of card.moments)row(fact)
  for(const [era,variants] of Object.entries(card.variants??{})){
    for(const alt of Object.values(variants))row(alt,era+' visit · ')
  }
  if(card.teaser)row(card.teaser,'Preview · ')
  text.push(rows.join('\n'))
}
const buildings=campusAt(data,'today').buildings.filter(b=>b.name&&!storyKey(b,b.name))
const rows=['| Building | Date shown | Map and directory |','| --- | --- | --- |']
let records=0
for(const b of buildings.sort((a,b)=>a.name.localeCompare(b.name))){
  const card=siteCard(b)
  assert([1,2].includes(card.moments.length))
  for(const [,body,...urls] of card.moments){assert(body);links(urls)}
  if(card.label==='UT record')records++
  rows.push('| '+b.name.replaceAll('|','\\|')+' | '+(card.built?card.label+' '+card.built:'—')+' | '+links(card.sources)+' |')
}
text.push('## Short building cards',
  'All '+buildings.length+' other named buildings have map cards. '+records+' cite matching entries in UT Direct. The rest use the supplied OpenStreetMap export, with a link to each live feature for context. The export is the snapshot used for names, building tags, addresses and the in-game direction and straight-line distance from the Tower. The live features may change. These cards make no claims about historical events.',
  rows.join('\n'))
writeFileSync('HISTORY_SOURCES.md',text.join('\n\n')+'\n')
console.log(seen.size,'distinct histories and',buildings.length,'short cards, including',records,'matched UT directory cards.')
