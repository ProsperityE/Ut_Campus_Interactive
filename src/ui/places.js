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
  return mainNames[object.landmark] || landmarks[object.landmark]?.name || object.name
}
export function normalize(text) {
  return text.normalize('NFD').toLowerCase().replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim()
}

export function createPlaces(data, collision) {
  const places = []
  const zones = []
  for (const area of data.areas) {
    const {name} = area.tags
    if (!name || !/Mall$|park|plaza|pond|fountain|field|stadium|quad/i.test(name)) continue
    const {left, right, top, bottom} = bounds(area.rings[0])
    const x = (left+right)/2, z = (top+bottom)/2
    const place = {name, x, z, area, search: normalize(name)}
    zones.push(place)
    places.push(place)
  }

  for (const building of data.buildings) {
    if (!building.name) continue
    const {x, z, ref, landmark, tags, name} = building
    const display = nameOf(building)
    const search = normalize([ref, display, name, tags.alt_name, tags.loc_name, aliases[landmark]].join(' '))
    places.push({name: display, x, z, ref, search, building, landmark})
  }
  const priorities = ['mai','South Mall','Turtle Pond','Littlefield Fountain','unb','pcl','std','mca','lbj','bma']
  function order(place) {
    const n = priorities.indexOf(place.landmark || place.name)
    if (n !== -1) return n
    return place.landmark ? 10 : place.ref ? 15 : 20
  }
  places.sort((a,b) => order(a) - order(b) || a.name.localeCompare(b.name))

  function location(x,z) {
    const building = collision.nearest(x,z,19)
    if (building) return nameOf(building)
    const zone = zones.find(p => pointInPolygon(x,z,p.area.rings))
    if (zone) return zone.name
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
      !collision.blocked(x,z,1.2) && !water.some(area => pointInPolygon(x,z,area.rings))
  }

  function destination(place) {
    const {building,name} = place
    const doors = building?.doors ?? []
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
  return {places, location, destination}
}
