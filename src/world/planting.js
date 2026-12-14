import { bounds, closestPoint, pointInPolygon, roadWidth } from '../core/geo.js'
import { approachAt } from './approaches.js'
import { southFlights, westFlights } from './elevation.js'

// Index actual widths, including unmapped sidewalks created by roads.js.
// A mapped tree can need a grate on the same surface that rejects a new tree.
export function plantingSites(data){
  const buckets=new Map()
  const cell=x=>Math.floor(x/16)
  const key=(i,j)=>i+2048*j
  function insert(box,margin,kind,test){
    const record={kind,test}
    for(let i=cell(box.left-margin);i<=cell(box.right+margin);i++)
      for(let j=cell(box.top-margin);j<=cell(box.bottom+margin);j++){
        const id=key(i,j)
        if(!buckets.has(id))buckets.set(id,[])
        buckets.get(id).push(record)
      }
  }
  function segment(a,b,r,kind='paved'){
    insert(bounds([a,b]),r+3,kind,(x,z,clearance)=>{
      const [u,v]=closestPoint(x,z,a,b)
      return (x-u)**2+(z-v)**2 < (r+clearance)**2
    })
  }
  function polygon(rings,kind){
    insert(bounds(rings[0]),0,kind,(x,z)=>pointInPolygon(x,z,rings))
    for(const ring of rings)ring.forEach((b,i)=>segment(ring.at(i-1),b,0,kind))
  }
  function reserve(x,z,r,kind='prop'){
    insert({left:x,right:x,top:z,bottom:z},r+3,kind,(u,v,margin)=>
      (u-x)**2+(v-z)**2 < (r+margin)**2)
  }

  for(const {rings,doors} of data.buildings){
    polygon(rings,'wall')
    for(const door of doors)reserve(door.x,door.z,door.main?3.5:1.9)
  }
  for(const {tags,rings} of data.areas){
    if(tags.highway || ['parking','parking_space','fountain'].includes(tags.amenity) ||
       tags.leisure==='outdoor_seating')polygon(rings,'paved')
    else if(tags.natural==='water'||['pitch','track','stadium','swimming_pool'].includes(tags.leisure))
      polygon(rings,'excluded')
    else if(['commercial','industrial','residential'].includes(tags.landuse))polygon(rings,'slab')
    else if(['grass','flowerbed'].includes(tags.landuse)||['park','garden'].includes(tags.leisure)||
      ['shrubbery','wood'].includes(tags.natural))polygon(rings,'lawn')
  }
  for(const {tags,points} of data.lines){
    if(!tags.highway||tags.tunnel==='yes')continue
    const walk=['footway','path','steps','pedestrian','cycleway'].includes(tags.highway)
    const sidewalk=!walk && !['service','living_street','construction'].includes(tags.highway)
      && !tags.highway.startsWith('motorway') && (!tags.sidewalk||['both','left','right'].includes(tags.sidewalk))
    const radius=Math.max(roadWidth(tags)/2+(sidewalk?2.05:.16),tags.footway==='crossing'?1.45:0)
    for(let i=1;i<points.length;i++)segment(points[i-1],points[i],radius)
  }
  for(const {start,end,width} of southFlights){
    for(const offset of width===29?[0]:[-20.6,20.6])
      segment([1.75-.094*start+offset,start],[1.75-.094*end+offset,end],width/2+1)
  }
  for(const {start,end,width} of westFlights)
    segment([-start,43-.085*start],[-end,43-.085*end],width/2+1)
  // Additional library paving and the monument apron are not OSM polygons.
  polygon([[[161,362],[180,364],[177,400],[158,399]]],'paved')
  polygon([[[951,-18],[1009,-4],[990,71],[932,56]]],'paved')
  polygon([[[-13.9,128],[-7,128.7],[-8.5,144],[-15.4,143.3]]],'paved')
  for(const {x,z} of data.furniture??[])reserve(x,z,1.55)

  function blocked(x,z,mode='tree'){
    const well=mode==='well', shrub=mode==='shrub'
    if(approachAt(data,x,z,well?.25:shrub?.8:1.6)!==undefined)return true
    const entries=buckets.get(key(cell(x),cell(z)))??[]
    let slab=false,lawn=false
    for(const {kind,test} of entries){
      if(kind==='slab'||kind==='lawn'){
        if(kind==='slab')slab ||= test(x,z,0)
        else lawn ||= test(x,z,0)
        continue
      }
      if(well && kind!=='paved')continue
      if(kind==='spacing' && shrub)continue
      const margin=well?.27:shrub?.72:kind==='wall'?2.9:kind==='spacing'?0:1.14
      if(test(x,z,margin))return true
    }
    return slab&&!lawn
  }
  return {blocked,reserve}
}
