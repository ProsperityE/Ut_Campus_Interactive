import { alongDrag, dining } from '../data/shops.js'
import {slugFor,factsFor} from '../data/content.js'
import {HISTORY,storyKey} from '../data/history.js'
import { heightAt } from '../world/elevation.js'
import { approachAt } from '../world/approaches.js'
import { landmarks } from '../data/buildings.js'
import { bounds, pointInPolygon } from '../core/geo.js'

const aliases = {
  mai: 'UT Tower Clock Tower Main Building library',
  unb: 'Texas Union',
  std: 'Darrell K Royal DKR Texas Memorial Stadium football',
  pma: 'Robert Lee Moore Hall RLM',
  gdc: 'Gates Dell Complex',
  pcl: 'Perry Castaneda Library PCL',
  wcp: 'Student Activity Center SAC',
  lbj: 'LBJ Library',
  pac: 'Bass Concert Hall Texas Performing Arts',
}
const mainNames = {
  mai: 'Main Building & Tower', std: 'DKR Memorial Stadium',
  pma: 'Physics, Math & Astronomy Building',
}
export function nameOf(object) {
  if(object.eraName)return object.eraName
  if(object.construction)return object.name+' (under construction)'
  return mainNames[object.landmark] || landmarks[object.landmark]?.name || object.name
}
export function normalize(text) {
  return text.normalize('NFD').toLowerCase().replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim()
}

export function createPlaces(data, collision, player) {
  const places = []
  const zones = []
  for (const area of data.areas) {
    const {name} = area.tags
    if (!name || !/Battle Oaks|Mall$|park|plaza|pond|fountain|field|stadium|quad/i.test(name)) continue
    const {left, right, top, bottom} = bounds(area.rings[0])
    const x = (left+right)/2, z = (top+bottom)/2
    const place = {name, x, z, area, search: normalize(name)}
    zones.push(place)
    places.push(place)
  }

  if(!places.some(p=>p.name==='Battle Oaks')){
    places.push({name:'Battle Oaks',x:-174,z:-160,search:'battle oaks'})
  }
  for (const building of data.buildings) {
    if (!building.name) continue
    const {x, z, ref, landmark, tags, name} = building
    const story=storyKey(building,name)
    const display = HISTORY[story]?.names?.[data.era.id]??nameOf(building)
    const search = normalize([ref, display, name, HISTORY[story]?.names?.[data.era.id]?nameOf(building):'', tags.alt_name, tags.loc_name, building.eraName?'':aliases[landmark]].join(' '))
    places.push({name: display, x, z, ref, search, building, landmark})
  }
  // Guadalupe between 21st and 24th is a corridor rather than an OSM building.
  if(data.era.id!=='1883'){
    const drag={name:'The Drag',x:-226,z:57,search:'the drag guadalupe street',
      area:{rings:[[[-224,-163],[-195,-160],[-233,272],[-262,270]]]}}
    places.push(drag)
    zones.push(drag)
  }
  for(const place of places){
    place.story=storyKey(place.building,place.name)
    if(!place.story&&place.area&&factsFor(place.name,data.era.id).length)place.story=slugFor(place.name)
  }
  // Keep tenants out of discovery and history totals. A single shop can
  // have both a named footprint and a POI, so show it only once on the map.
  const hosts=new Map(data.buildings.map(b=>[b.id,b]))
  const shops=(data.shops??[]).map(shop=>{
    const {name,category,host,door:{x,z}}=shop
    const b=hosts.get(host)
    const drag=alongDrag(x,z)
    const type=category.replaceAll('_',' ')
    const info=[type, b?.ref || (drag?'The Drag':'')].filter(Boolean).join(' · ')
    const search=normalize([name,type,'shop',b?.name,b?.ref,drag?'drag guadalupe':'',
      dining.has(category)?'food dining':'',category==='bicycle_rental'?'bike rental':''].join(' '))
    return {shop,name,x,z,search,info}
  }).sort((a,b)=>a.name.localeCompare(b.name))
  const future=[]
  for(const building of data.future){
    const name=nameOf(building)
    const story=storyKey(building,name)
    if(!story)continue
    const {x,z,ref,landmark}=building
    future.push({name,story,x,z,ref,landmark,building,future:true,
      search:normalize([name,ref,building.name,aliases[landmark]].join(' '))})
  }
  future.sort((a,b)=>a.name.localeCompare(b.name))
  const priorities = ['mai','South Mall','Turtle Pond','Littlefield Fountain','unb','pcl','std','mca','lbj','bma']
  function order(place) {
    const n = priorities.indexOf(place.landmark || place.name)
    if (n !== -1) return n
    return place.landmark ? 10 : place.ref ? 15 : 20
  }
  places.sort((a,b) => order(a) - order(b) || a.name.localeCompare(b.name))

  const mapPlaces=places.filter(p=>p.story||!p.building?.shops?.some(s=>normalize(p.name)===normalize(s.name)))

  function location(x,z) {
    if(data.era.id==='1969' && alongDrag(x,z) && z<98 && x+222+.087*z<5)
      return 'The Drag · Illustrative storefronts'
    const building = collision.nearest(x,z,19)
    if (building) return nameOf(building)
    const zone = zones.find(p => pointInPolygon(x,z,p.area.rings))
    if (zone) return zone.name
    if(data.era?.id==='1883')return 'College Hill'
    if (z > 642) return 'Capitol District'
    if (x < -250) return 'West Campus'
    if (x > 525) return 'East Campus'
    if (z < -310) return 'North Campus'
    return 'UT Austin'
  }

  const water = data.areas.filter(area => area.tags.natural === 'water' || area.tags.leisure === 'swimming_pool')
  function accessible(x,z) {
    const {left, right, top, bottom} = data.limits
    return x >= left && x <= right && z >= top && z <= bottom &&
      !collision.blocked(x,z,player.radius+.05) && !water.some(area => pointInPolygon(x,z,area.rings))
  }

  function destination(place) {
    const {building,name} = place
    const doors = place.shop ? [place.shop.door] : building?.doors ?? []
    for (const {x,z,nx,nz} of doors) {
      for (const d of [3,5,8]) {
        const px = x+nx*d, pz = z+nz*d
        if (accessible(px,pz)) return {x: px, z: pz, name}
      }
    }
    // A canopy or neighboring footprint can cover the entire approach.
    // Search around the entrance, or around the bank of a pond or fountain.
    const {x,z} = doors[0] ?? place
    if (accessible(x,z)) return {x,z,name}
    for (let r = 2; r <= 120; r += 2) {
      for (let i = 0; i < 24; i++) {
        const angle = i*Math.PI/12
        const px = x + r*Math.sin(angle), pz = z - r*Math.cos(angle)
        if (accessible(px,pz)) return {x: px, z: pz, name}
      }
    }
    return {x,z,name}
  }
  function safe(x,z) {
    const span=player.radius+.05
    if(!accessible(x,z) || collision.nearTrunk(x,z,span+.2) || approachAt(data,x,z,span+.1)!==undefined)return false
    if(data.furniture?.some(p=>(p.x-x)**2+(p.z-z)**2<(span+1.2)**2))return false
    const here=heightAt(x,z)
    return [[span,0],[-span,0],[0,span],[0,-span]].every(([a,b])=>
      Math.abs(heightAt(x+a,z+b)-here)<.29 && !water.some(area=>pointInPolygon(x+a,z+b,area.rings)))
  }

  // Face the door from the open side. Allow the camera to pull in on a
  // narrow walk, and try another door if the main entrance has no room.
  function arrival(place) {
    const doors=place.shop?[place.shop.door]:place.building?.doors??[]
    const distances=place.shop&&place.shop.type!=='inside'?[4.5,5.5,3.5,7,9]:[10,8,6,13,5,16]
    const facing=(x,z,target)=>({x,z,yaw:Math.atan2(target.x-x,z-target.z)})
    for(const door of doors) {
      const {x,z,nx,nz}=door
      let alternate
      for(const d of distances)for(const side of [0,2,-2,4,-4]){
        const u=x+nx*d+nz*side,v=z+nz*d-nx*side
        if(!safe(u,v))continue
        const point=facing(u,v,door)
        const length=Math.hypot(d,side)
        if(collision.cameraDistance(u,v,x-u,z-v)<length-1.2)continue
        const reach=10*player.size/length
        if(collision.cameraDistance(u,v,(u-x)*reach,(v-z)*reach)>6*player.size)return point
        alternate??=point
      }
      if(alternate)return alternate
    }
    const target=doors[0]??place
    // Find dry ground outside fountains and ponds, or along another
    // facade if an OSM entrance lies inside a second footprint.
    for(let r=5;r<=120;r+=2)for(let i=0;i<24;i++){
      const a=i*Math.PI/12
      const x=target.x+r*Math.sin(a), z=target.z+r*Math.cos(a)
      if(safe(x,z))return facing(x,z,target)
    }
    return null
  }
  return {places, mapPlaces, shops, future, location, destination, arrival}
}
