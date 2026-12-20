// Boundary for the supplied content pack. The original JSON stays verbatim.
// Only publish player-facing fields. Editorial notes stay out of the UI.
import facts from './facts.json' with {type:'json'}
import lines from './npc-lines.json' with {type:'json'}
import professor from './professor-1969.json' with {type:'json'}

const review=new URLSearchParams(globalThis.location?.search).get('unverified')==='1'
const visible=item=>item.verified!==false||review
export const featured=facts.filter(visible).map(({note,...fact})=>fact)
export const dialogue=[...lines,...professor].filter(visible).map(({note,places=[],timeOfDay=[],...line})=>({...line,places,timeOfDay}))
const factIndex=new Map(featured.map(f=>[f.id,f]))
const lineIndex=new Map(dialogue.map(l=>[l.id,l]))
export function factById(id,era){
  const f=factIndex.get(id)
  return f?.eras.includes(era)?f:undefined
}
export function lineById(id,era){
  const line=lineIndex.get(id)
  return line&&inPeriod(line,era)?line:undefined
}

export const slugs={
  ut:'campus-wide',mai:'main-building-tower',old:'old-main',oaks:'battle-oaks',
  btl:'battle-hall',unb:'texas-union',gre:'gregory-gym',pcl:'pcl',fac:'flawn',
  eer:'eer',gdc:'gdc',wel:'welch',std:'dkr-stadium',lbj:'lbj-library',hrc:'harry-ransom-center',
  tmm:'texas-memorial-museum',jes:'jester-center',jcd:'jester-center',fountain:'littlefield-fountain',
  'Main Mall':'main-mall','South Mall':'south-mall','The Drag':'the-drag',Speedway:'speedway'
}
export const slugFor=key=>slugs[key]??key
export function factsFor(key,era){
  const slug=slugFor(key)
  // Old Main and the modern Tower share a site, including the cornerstone.
  const sites=[slug]
  if(era==='1883'&&slug==='old-main')sites.push('main-building-tower')
  if(era==='today'&&slug==='main-building-tower')sites.push('old-main')
  return sites.flatMap(place=>featured.filter(f=>f.place===place&&f.eras.includes(era)))
}
export function factFor(key,era,index=0){
  const choices=factsFor(key,era)
  return choices[index%choices.length]
}
export function placeForFact(catalog,fact,era){
  if(fact.place==='campus-wide')return {story:'ut',name:'The University of Texas at Austin'}
  const site=catalog.places.find(p=>slugFor(p.story)===fact.place)
  return site??catalog.places.find(p=>p.story&&factsFor(p.story,era).includes(fact))
}
export const missionSlugs={
  hex:'hex-rally',gone:'gone-to-texas',lights:'light-the-tower',bell:'late-for-class',
  parcel:'time-courier',opening:'opening-day'
}
export function timeOfDay(hour){
  if(hour<6||hour>=21)return 'night'
  if(hour<11)return 'morning'
  if(hour<14)return 'midday'
  return hour<18?'afternoon':'evening'
}
export function formatLine(text,playerName){
  return text.replaceAll('{playerName}',playerName||'Bevo')
}

const accessories=['','sunglasses','headphones','grad-cap','bandana','party-hat','sunglasses','headphones','bandana']
export function outfitTriggers(outfit,blanket,era){
  const items=[]
  if(accessories[outfit.hat])items.push(accessories[outfit.hat])
  if(blanket||outfit.style||outfit.text)items.push('blanket-custom')
  if(outfit.trail)items.push(outfit.trail===1?'trail-confetti':'trail-sparks')
  if(outfit.tag)items.push('name-tag')
  if(outfit.wrap)items.push('horn-wrap')
  // The time traveller's default saddle blanket is already odd in 1883.
  if(items.length||outfit.tips||era==='1883')items.push('any')
  return items.map(item=>'bevo-outfit:'+item)
}
function inPeriod(line,era){
  if(!line.era.includes(era))return false
  // One shared galloping line calls the steer by a name unknown in 1883.
  return era!=='1883'||line.id!=='rd-gallop1'
}
export function matches(line,{era,tier,period,places,triggers}){
  return visible(line)&&inPeriod(line,era)&&tier>=line.spiritMin&&
    (!line.timeOfDay.length||line.timeOfDay.includes(period))&&
    (!line.places.length||line.places.some(p=>places.has(p)))&&
    (!line.trigger||triggers.has(line.trigger))
}
