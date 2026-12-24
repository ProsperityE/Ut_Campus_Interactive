import {installShops} from './shops.js'
import {dates, dated} from './dates.js'
import {periodFootprint} from '../world/periodModels.js'
import {isChannel} from '../world/elevation.js'
import {closestPoint} from '../core/geo.js'

export const eras = [
  {id:'1883', year:1883, title:'1883 — The Founding'},
  {id:'1969', year:1969, title:'1969 — Mid-Century'},
  {id:'today', year:new Date().getFullYear(), title:'Today'}
]

// The original campus was still open ground. Only a dirt approach to the
// west wing and walking tracks are drawn. Their precise courses are interpretive.
function foundingPaths(){
  return [
    [[-31,29],[-33,51],[-27,89],[-29,132],[-17,177],[-17,222],[-27,272]],
    [[-184,9],[-130,32],[-67,44],[-33,51],[19,49],[95,60],[206,80]],
    [[-148,-158],[-124,-96],[-92,-52],[-63,-13],[-67,44]],
  ].map((points,i)=>({points,tags:{highway:'path',surface:'dirt',width:i?'2.2':'4.5'}}))
}

function midcenturyLines(lines){
  const result=[]
  const streets=/^(?:Speedway|Guadalupe Street|University Avenue|Inner Campus (?:Drive|Circle)|Whitis Avenue|San Jacinto Boulevard|Red River Street|Congress Avenue|Trinity Street|(?:East|West) (?:21st|23rd|24th|26th) Street)$/
  for(const line of lines){
    const t=line.tags
    if(t.waterway){result.push(line);continue}
    if(t.name==='Speedway'){
      result.push({...line,tags:{name:'Speedway',highway:'tertiary',lanes:'2',width:'9',surface:'asphalt'}})
    }else if(streets.test(t.name)||t.name==='South Mall'||t.name==='West Mall'){
      result.push(line)
    }else if(['steps','footway','path'].includes(t.highway)&&line.points.every(([x,z])=>x>=-200&&x<194&&z>=-195&&z<261)){
      result.push(line)
    }
  }
  return result
}

const oaks=[[-182.6,-165.08,14],[-166.29,-163.91,15],[-173,-153.46,14]]
export function battleOak(x,z) {
  return oaks.some(([u,v])=>x===u && z===v)
}
function foundingTrees(lines){
  let seed=1883
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const trees=[...oaks,[-80,98,12],[18,109,12],[-68,132,14],[35,153,10],[-100,35,11],
    [45,73,10],[-60,17,14],[16,-21,12],[-69,-34,10],[53,-26,12]]
  for(let i=0;i<740;i++){
    const x=random()*1850-590,z=random()*1850-650
    if((x>-58&&x<6&&z>-16&&z<245) || Math.hypot(x+174,z+160)<25)continue
    if(lines.some(l=>l.points.some((p,i)=>{
      if(!i)return false
      const [u,v]=closestPoint(x,z,p,l.points[i-1])
      return Math.hypot(x-u,z-v)<5
    })))continue
    trees.push([x,z])
  }
  return trees
}

export function campusAt(base,id){
  const era=eras.find(e=>e.id===id)
  const today=id==='today', first=id==='1883'
  const buildings=[],future=[]
  for(const raw of base.buildings){
    const date=dated(raw)
    if(date?.yearDemolished<=era.year || today&&date?.yearBuilt>era.year)continue
    const b={...raw,...date}
    if(!today){
      if(!date)continue
      if(b.yearBuilt>era.year+2){
        if(b.name)future.push(b)
        continue
      }
      if(b.yearBuilt>era.year)b.construction=true
      if(b.landmark==='std'){
        delete b.floors
        Object.assign(b,periodFootprint('std'),{name:'Memorial Stadium',eraName:'Memorial Stadium',heightSource:'period'})
      }
    }
    buildings.push(b)
  }
  if(first)buildings.push({
    id:'old-main',ref:'OLD',landmark:'old',name:'Old Main',construction:true,
    tags:{building:'university'},...dates.old,...periodFootprint('old')
  })
  const lines=today?base.lines:first?foundingPaths():midcenturyLines(base.lines)
  const areas=today?base.areas:base.areas.filter(a=>isChannel(a)||!first&&
    ['Main Mall','South Mall','West Mall','Littlefield Fountain','Turtle Pond'].includes(a.tags.name))
  if(first){
    for(const a of base.areas){
      if(!['Turtle Pond','Littlefield Fountain'].includes(a.tags.name))continue
      const date=dated(a)
      if(!date)continue
      const ring=a.rings[0]
      future.push({...a,...date,name:a.tags.name,x:ring[0][0],z:ring[0][1]})
    }
    areas.push({tags:{name:'Battle Oaks',leisure:'park'},rings:[[[-191,-174],[-158,-174],[-158,-144],[-191,-144]]]})
  }
  const trees=today?base.trees:first?foundingTrees(lines):base.trees.filter(([x,z],i)=>
    battleOak(x,z)||(i%3===0||Math.abs(x)<185&&Math.abs(z)<240)&&Math.abs(x+.096*z-217)>6)
  const {shopSites=[],...map}=base
  const data={...map,era,buildings,lines,areas,trees,future,beds:[],furniture:[]}
  installShops(data,shopSites,base.buildings)
  return data
}
