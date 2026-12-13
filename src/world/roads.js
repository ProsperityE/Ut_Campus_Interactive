import { roadWidth } from '../core/geo.js'

const walks = new Set(['footway', 'path', 'steps', 'pedestrian', 'cycleway'])
const paint = 0xf5eedb
const distance = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1])
const lerp = (a, b, t) => [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]

export function paving(tags) {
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
  const gaps = junctions.map(node => {
    if (node.branches > 2) return node.half + 0.6
    if (node.crossing) return 1.7
    return 0
  })
  interrupted(points, gaps, segment => {
    markings(terrain, segment, tags, width, markingLevel)
    if (highway) return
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
