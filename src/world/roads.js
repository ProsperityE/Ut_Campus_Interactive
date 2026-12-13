import { roadWidth } from '../core/geo.js'

const walks = new Set(['footway', 'path', 'steps', 'pedestrian', 'cycleway'])
const paint = 0xf5eedb
const distance = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1])
const lerp = (a, b, t) => [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]

export function paving(tags) {
  if (tags.name === 'Speedway' && tags.highway === 'pedestrian') return 'mall'
  if (tags.name?.endsWith('Mall')) return 'granite'
  if (['brick', 'paving_stones', 'unhewn_cobblestone'].includes(tags.surface)) return 'pavers'
  if (['fine_gravel', 'gravel', 'dirt', 'unpaved'].includes(tags.surface)) return 'gravel'
  if (tags.surface === 'asphalt') return 'asphalt'
  return 'concrete'
}

// Keep a continuous distance along the centerline, even on tight curves.
// Gaps span any number of short segments surrounding a road junction.
function interrupted(points, gaps, draw) {
  const stops = [0]
  for (let i = 1; i < points.length; i++) stops.push(stops[i - 1] + distance(points[i - 1], points[i]))
  const total = stops.at(-1)
  let cursor = 0
  function drawUntil(end) {
    if (end - cursor < 0.1) return
    const path = []
    for (let i = 1; i < points.length; i++) {
      const a = stops[i - 1], b = stops[i]
      if (a >= end || b <= cursor || b === a) continue
      if (!path.length) path.push(lerp(points[i - 1], points[i], (cursor - a) / (b - a)))
      path.push(b <= end ? points[i] : lerp(points[i - 1], points[i], (end - a) / (b - a)))
    }
    if (path.length > 1) draw(path)
  }
  for (let i = 0; i < gaps.length; i++) {
    if (!gaps[i]) continue
    drawUntil(stops[i] - gaps[i])
    cursor = Math.max(cursor, stops[i] + gaps[i])
  }
  drawUntil(total)
}

function markings(terrain, points, tags, width, y) {
  const oneWay = tags.oneway === 'yes' || tags.oneway === '-1'
  const lanes = Number(tags.lanes) || Math.max(1, Math.round(width / 3.5))
  const center = Math.ceil(lanes / 2)
  for (let line = 1; line < lanes; line++) {
    const offset = (line / lanes - 0.5) * (width - 0.7)
    if (!oneWay && line === center) {
      for (const side of [-1, 1]) {
        terrain.strip(points, 0.11, y, 'plain', 0xe3b352, offset + side * 0.096)
      }
    } else {
      let cursor = 0
      for (let i = 1; i < points.length; i++) {
        const a = points[i - 1], b = points[i]
        const length = distance(a, b)
        for (let start = -cursor; start < length; start += 8) {
          if (start + 3 <= 0) continue
          const from = lerp(a, b, Math.max(0, start / length))
          const to = lerp(a, b, Math.min(1, (start + 3) / length))
          terrain.strip([from, to], 0.12, y, 'plain', paint, offset)
        }
        cursor = (cursor + length) % 8
      }
    }
  }
  if (width > 8 || tags.highway.startsWith('motorway')) {
    for (const side of [-1, 1]) terrain.strip(points, 0.11, y, 'plain', paint, side * (width / 2 - 0.4))
  }
}

function crosswalk(terrain, from, to, style, y) {
  const length = distance(from, to)
  if (length < 1) return
  if (style === 'ladder' || style === 'lines') {
    for (const side of [-1, 1]) terrain.strip([from, to], 0.17, y, 'plain', paint, side * 1.55)
  }
  if (style === 'lines') return
  const count = Math.floor(length / 0.88)
  for (let i = 0; i < count; i++) {
    const a = lerp(from, to, (i + 0.25) / count)
    const b = lerp(from, to, (i + 0.75) / count)
    terrain.strip([a, b], 2.9, y, 'plain', paint)
  }
}

function streetHardware(terrain,points,half,paintLevel) {
  let until=12
  for(let i=1;i<points.length;i++){
    const [x,z]=points[i-1], [u,v]=points[i]
    const n=distance(points[i-1],points[i])
    if(n<.01)continue
    const dx=(u-x)/n,dz=(v-z)/n
    for(;until<n;until+=43){
      const point=(along,across)=>[x+(until+along)*dx-across*dz,z+(until+along)*dz+across*dx]
      const side=half-.42, y=paintLevel+.002
      const disc=(r,h,color)=>terrain.polygon([Array.from({length:16},(_,k)=>
        point(Math.sin(k*Math.PI/8)*r,-1.3+r*Math.cos(k*Math.PI/8)))],h,'plain',color)
      disc(.39,y,0x30302c)
      disc(.34,y+.001,0x656059)
      for(let j=-2;j<=2;j++){
        terrain.strip([point(-.22,-1.3+j*.095),point(.22,-1.3+j*.095)],.034,y+.002,'plain',0x414141)
      }
      for(const sign of [-1,1]){
        terrain.strip([point(-.59,sign*side),point(.59,sign*side)],.55,y,'plain',0x302f2f)
        for(let j=-4;j<=4;j++)terrain.strip([point(j*.12,sign*side-.26),point(j*.12,sign*side+.26)],.054,y+.001,'plain',0x786f60)
      }
    }
    until-=n
  }
}

function road(terrain, points, tags, nodes) {
  const width = roadWidth(tags)
  const half = width / 2
  const highway = tags.highway.startsWith('motorway')
  const small = ['living_street', 'service', 'construction'].includes(tags.highway)
  const bridge = tags.bridge === 'yes'
  const level = bridge ? 0.05 : 0.03
  const markingLevel = bridge ? 0.055 : 0.04
  const material = tags.surface === 'concrete' ? 'concrete' : 'asphalt'
  const color = material === 'concrete' ? 0xc9c8c6 : 0xffffff
  terrain.strip(points, width + 0.1, level, material, color)
  // Cover seam wedges at road endpoints with the surface of the junction.
  for (const i of [0, points.length - 1]) {
    const node = nodes.get(points[i].join())
    if (node.branches < 3 || node.rounded) continue
    node.rounded = true
    const [x, z] = points[i]
    const disc = Array.from({ length: 10 }, (_, j) => {
      const angle = j * Math.PI / 5
      return [x + Math.cos(angle) * node.half, z + Math.sin(angle) * node.half]
    })
    terrain.polygon([disc], level, material, color)
  }
  if (small) return
  if (!highway) {
    for (const sign of [-1, 1]) {
      const side = sign < 0 ? 'left' : 'right'
      if (!tags.sidewalk || tags.sidewalk === 'both' || tags.sidewalk === side) {
        terrain.strip(points, 1.85, 0.014, 'concrete', 0xf2f0e9, sign * (half + 1.1))
      }
    }
  }
  const junctions = points.map(point => nodes.get(point.join()))
  if(!highway)junctions.forEach((node,i)=>{
    if(!node.crossing && node.branches<3)return
    const toward=points[i+1]??points[i-1], [x,z]=points[i]
    const len=distance(toward,[x,z])||1
    const dx=(toward[0]-x)/len,dz=(toward[1]-z)/len
    for(const sign of [-1,1]){
      const point=(u,v)=>[x+u*dx-sign*v*dz,z+u*dz+sign*v*dx]
      const u=node.branches>2 ? node.half-.88 : 0
      const run=(v)=>[point(u-1.06,v+half),point(u+1.06,v+half)]
      // Return the sidewalk to grade across a curb-free crossing gap.
      terrain.strip(run(.83),1.74,.034,'concrete',0xf2f1ea)
      terrain.strip(run(.34),.49,.035,'tactile')
    }
  })
  const gaps = junctions.map(node => {
    if (node.branches > 2) return node.half + 0.6
    if (node.crossing) return 1.7
    return 0
  })
  interrupted(points, gaps, segment => {
    markings(terrain, segment, tags, width, markingLevel)
    if (highway) return
    streetHardware(terrain,segment,half,markingLevel)
    for (const sign of [-1, 1]) {
      terrain.strip(segment, 0.34, markingLevel, 'plain', 0x898986, sign * (half - 0.15))
      terrain.curb(segment, 0.2, sign * (half + 0.09))
    }
  })
}

function walk(terrain, points, tags) {
  const [x, z] = points[0]
  const mainStairs = tags.highway === 'steps' && Math.abs(x + z * 0.095) < 4 && z > 50 && z < 117
  const south = tags.name === 'South Mall' && z < 228
  const width = mainStairs ? 29 : south ? 5.4 : roadWidth(tags)
  const surface = paving(tags)
  const y = tags.bridge === 'yes' ? 0.058 : south ? 0.02 : 0.015
  if (surface === 'mall') {
    terrain.strip(points,width,.025,'mall')
    for(const side of [-1,1]){
      terrain.strip(points,.48,.026,'granite',0xf1e5d5,side*(width/2-.24))
      terrain.strip(points,.17,.027,'pavers',0xc99d87,side*(width/2-.56))
      terrain.strip(points,.088,.027,'granite',0xffffff,side*3.7)
    }
    // Bands continue across fragmented OSM ways on a common station grid.
    for(let i=1;i<points.length;i++){
      const [x1,z1]=points[i-1],[x2,z2]=points[i]
      for(let v=Math.ceil(Math.min(z1,z2)/12)*12;v<Math.max(z1,z2);v+=12) {
        const u=x1+(v-z1)*(x2-x1)/(z2-z1)
        const cross=t=>[u+t,v+t*.094]
        terrain.strip([cross(-5.52),cross(5.52)],.31,.028,'granite',0xfff2dc)
      }
    }
    return
  }
  terrain.strip(points, width, y, surface)
  if (south) {
    for (const side of [-1, 1]) {
      terrain.strip(points, 0.46, 0.022, 'pavers', 0xffffff, side * (width / 2 - 0.23))
      terrain.strip(points, 0.075, 0.023, 'plain', 0x995445, side * (width / 2 - 0.55))
      terrain.strip(points, 0.07, 0.024, 'plain', 0xefd8ae, side * (width / 2 - 0.46))
      terrain.curb(points, 0.21, side * (width / 2 + 0.1), 0.079, 0xe6cfad)
    }
  }
  if (tags.highway !== 'steps') return
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i]
    const count = Math.max(1, Math.round(distance(a, b) / 0.4))
    for (let j = 0; j < count; j++) {
      const from = lerp(a, b, j / count)
      const edge = lerp(a, b, (j + 0.2) / count)
      const to = lerp(a, b, (j + 0.38) / count)
      terrain.strip([from, edge], width, 0.026, 'plain', 0x937f6d)
      terrain.strip([edge, to], width, 0.026, 'plain', 0xf5e4c6)
    }
  }
}

export function createRoads(terrain, lines) {
  const nodes = new Map()
  const roads = []
  const crossings = []
  for (const { points, tags } of lines) {
    if (!tags.highway || tags.tunnel === 'yes' || points.length < 2) continue
    if (tags.footway === 'crossing' || tags.cycleway === 'crossing') {
      crossings.push({ points, tags })
    } else if (walks.has(tags.highway)) {
      walk(terrain, points, tags)
    } else {
      roads.push({ points, tags })
      const half = roadWidth(tags) / 2
      points.forEach((point, i) => {
        const key = point.join()
        const node = nodes.get(key) || { branches: 0, half: 0 }
        node.branches += i === 0 || i === points.length - 1 ? 1 : 2
        node.half = Math.max(node.half, half)
        node.bridge ||= tags.bridge === 'yes'
        nodes.set(key, node)
      })
    }
  }
  // Limit paint to road width. A single OSM crossing may span a median,
  // traffic islands and multiple carriageways.
  for (const { points, tags } of crossings) {
    const start = points[0], end = points.at(-1)
    const length = distance(start, end)
    const style = tags['crossing:markings']
    if (!length) continue
    // Connect the surveyed sidewalk ends to the curb ramps, including gaps
    // on divided streets. The asphalt layer covers the traveled road.
    terrain.strip(points, 2.9, 0.014, tags.name === 'South Mall' ? 'granite' : 'concrete')
    for (const point of points) {
      const node = nodes.get(point.join())
      if (!node || node.crossing) continue
      node.crossing = true
      if (tags.crossing === 'unmarked' || style === 'no') continue
      const from = lerp(point, start, Math.min(1, node.half / (distance(point, start) || 1)))
      const to = lerp(point, end, Math.min(1, node.half / (distance(point, end) || 1)))
      crosswalk(terrain, from, to, style, node.bridge ? 0.055 : 0.045)
    }
  }
  // The two South Mall promenades continue straight through Inner Campus
  // Drive. OSM shares their vertices but doesn't split out crossing ways.
  for (const { points, tags } of roads) {
    if (tags.name !== 'Inner Campus Drive') continue
    for (const [x, z] of points) {
      if (z < 120 || z > 127 || x < -31 || x > 12) continue
      crosswalk(terrain, [x + 0.25, z - 2.6], [x - 0.25, z + 2.6], 'ladder', 0.045)
    }
  }
  for (const { points, tags } of roads) road(terrain, points, tags, nodes)
}
