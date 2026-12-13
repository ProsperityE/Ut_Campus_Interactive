import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { bounds, closestPoint, pointInRing } from '../src/core/geo.js'

const source = JSON.parse(readFileSync(new URL('../data/ut_campus.geojson', import.meta.url)))
const origin = { lat: 30.2861, lon: -97.7394 }
const rad = Math.PI / 180
const latitude = origin.lat * rad
// Local WGS84 radii of curvature, evaluated at the Tower.
const eccentricitySq = 0.00669437999014
const w = Math.sqrt(1 - eccentricitySq * Math.sin(latitude) ** 2)
const east = rad * 6378137 * Math.cos(latitude) / w
const south = rad * 6378137 * (1 - eccentricitySq) / w ** 3
const cm = n => Math.round(n * 100) / 100
const project = ([lon, lat]) => [cm((lon - origin.lon) * east), cm((origin.lat - lat) * south)]
const same = (a, b) => a[0] === b[0] && a[1] === b[1]

function projectLine(coords, closed = false) {
  const points = coords.map(project).filter((p, i, all) => !i || !same(p, all[i - 1]))
  if (closed && points.length > 1 && same(points.at(-1), points[0])) points.pop()
  return points
}

const landmarks = new Set('MAI UNB GRE BTL SUT GAR WEL PAI PCL FAC HRC GDC EER PMA JES JCD WCP STD MCA LBJ BMA PAC'.split(' '))
const stadiumParts = new Set([126030906, 126030913, 1419045023, 1419045025, 1419901606, 1419901607])
function lookupLandmark(id, ref) {
  const number = Number(id.split('/')[1])
  if (number === 25758443) return 'capitol'
  if (stadiumParts.has(number)) return 'stadiumWing'
  if ((number >= 1528925710 && number <= 1528925719) || [1569579210, 1569579211].includes(number)) return 'petal'
  if (landmarks.has(ref)) return ref.toLowerCase()
}

const defaultHeights = {
  university: 15.2, apartments: 15.2, commercial: 9, house: 6, retail: 6, detached: 6.5,
  dormitory: 22.8, church: 14, roof: 3.8, stadium: 28, parking: 15, garage: 4,
  office: 19, hospital: 26, government: 18, shed: 3, service: 4, grandstand: 7, bridge: 6,
}
function heightOf(tags, box) {
  const h = parseFloat(tags.height)
  if (h > 0) return cm(h * (/'|ft|feet/.test(tags.height) ? 0.3048 : 1))
  const levels = parseFloat(tags['building:levels'])
  if (levels > 0) return cm(levels * 3.8)
  const area = (box.right - box.left) * (box.bottom - box.top)
  if (levels === 0 && tags['building:levels:underground']) return 0.35
  return defaultHeights[tags.building] ?? (area < 80 ? 4 : area < 500 ? 7.6 : area < 2000 ? 11.4 : 19)
}

const buildings = [], areas = [], lines = [], trees = [], entrances = []
for (const {id, properties: tags, geometry} of source.features) {
  const {coordinates, type} = geometry
  if (type === 'Point') {
    const p = project(coordinates)
    if (tags.natural === 'tree') trees.push(tags.height ? [...p, parseFloat(tags.height)] : p)
    if (tags.entrance && tags.entrance !== 'no') entrances.push({p, kind: tags.entrance})
  } else if (type === 'LineString' || type === 'MultiLineString') {
    for (const coords of type === 'LineString' ? [coordinates] : coordinates) {
      const points = projectLine(coords)
      if (points.length > 1) lines.push({points, tags})
    }
  } else if (type === 'Polygon' || type === 'MultiPolygon') {
    const polygons = type === 'Polygon' ? [coordinates] : coordinates
    for (const polygon of polygons) {
      const rings = polygon.map(ring => projectLine(ring, true)).filter(ring => ring.length >= 3)
      if (!rings.length) continue
      if (!tags.building || tags.building === 'no') {
        areas.push({rings, tags})
        continue
      }
      const box = bounds(rings[0])
      const ref = tags.ref ?? ''
      buildings.push({
        id, rings, tags, ref, name: tags.name ?? '', landmark: lookupLandmark(id, ref),
        height: heightOf(tags, box), x: cm((box.left + box.right) / 2), z: cm((box.top + box.bottom) / 2),
      })
    }
  }
}

// Snap entrances to walls. For unmapped buildings, score unobstructed, outward
// approaches from walks first and use the nearest street as a fallback.
const paths = []
for (const {points, tags} of lines) {
  if (!tags.highway) continue
  const walk = ['footway', 'pedestrian', 'steps', 'path', 'cycleway'].includes(tags.highway)
  for (let i = 1; i < points.length; i++) {
    const a = points[i-1], b = points[i]
    paths.push({a, b, walk, ...bounds([a, b])})
  }
}
function walls(ring) {
  return ring.map((a, i) => {
    const b = ring[(i + 1) % ring.length]
    const width = Math.hypot(b[0] - a[0], b[1] - a[1])
    const x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2
    let nx = (b[1] - a[1]) / width, nz = (a[0] - b[0]) / width
    if (pointInRing(x + nx * 0.01, z + nz * 0.01, ring)) {
      nx *= -1
      nz *= -1
    }
    return {a, b, width, x, z, nx, nz}
  })
}

const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
function door([x, z], wall, kind) {
  const {nx, nz, width} = wall
  return {x: cm(x), z: cm(z), nx, nz, width: cm(width), kind}
}
function doorsFor(ring) {
  const box = bounds(ring)
  const nearby = (x, z, margin) => x >= box.left - margin && x <= box.right + margin &&
    z >= box.top - margin && z <= box.bottom + margin
  const sides = walls(ring)
  const doors = []
  for (const {p, kind} of entrances) {
    if (!nearby(...p, 1)) continue
    let best = 0.95, mapped
    for (const side of sides) {
      const at = closestPoint(...p, side.a, side.b)
      const d = distance(p, at) - Math.min(side.width, 6) * 0.005
      if (d >= best) continue
      best = d
      mapped = door(at, side, kind)
    }
    if (mapped) doors.push(mapped)
  }
  const rank = {main: 0, yes: 1, secondary: 2}
  doors.sort((a, b) => (rank[a.kind] ?? 3) - (rank[b.kind] ?? 3))
  if (!doors.length || (rank[doors[0].kind] ?? 3) > 2) {
    const local = paths.filter(p => p.right >= box.left - 55 && p.left <= box.right + 55 &&
      p.bottom >= box.top - 55 && p.top <= box.bottom + 55)
    const longest = sides.reduce((a, b) => a.width > b.width ? a : b)
    let entrance = door([longest.x, longest.z], longest, 'inferred')
    let best = Infinity
    for (const {x, z, a, b, nx, nz, width} of sides) {
      if (width < Math.min(2.6, longest.width)) continue
      for (const path of local) {
        const p = closestPoint(x, z, path.a, path.b)
        if ((p[0] - x) * nx + (p[1] - z) * nz < -0.1) continue
        const offset = Math.min(0.5, 2.3 / width)
        const dx = (b[0] - a[0]) * offset, dz = (b[1] - a[1]) * offset
        const at = closestPoint(...p, [a[0] + dx, a[1] + dz], [b[0] - dx, b[1] - dz])
        const score = distance(at, p) + distance(at, [x,z]) * 0.06 + (path.walk ? 0 : 25) + 8 / width
        if (score >= best) continue
        best = score
        entrance = door(at, {nx, nz, width}, 'inferred')
      }
    }
    doors.unshift(entrance)
  }
  doors[0].main = true
  return doors
}
for (const building of buildings) building.doors = doorsFor(building.rings[0])

const limits = bounds(buildings.flatMap(b => b.rings[0]))
const data = {origin, limits, buildings, areas, lines, trees, copyright: source.copyright}
mkdirSync(new URL('../public/', import.meta.url), {recursive: true})
writeFileSync(new URL('../public/campus.json', import.meta.url), JSON.stringify(data))
console.log(`Converted ${buildings.length} buildings, ${areas.length} surfaces, ${lines.length} lines, ${trees.length} trees and ${entrances.length} entrance nodes.`)
