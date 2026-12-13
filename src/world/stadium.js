import { along, center, edges, offset, VenueMesh } from './venueMesh.js'

const { PI, sin, cos, hypot } = Math
const bone = 0xdecfb5
const cream = 0xf5e7ce
const bronze = 0x493c35
const orange = 0xb44c0c
const white = 0xffffff

function pitch(mesh) {
  const width = 24.384
  const length = 54.864
  const turf = [[-34.4, -60], [34.4, -60], [34.4, 63], [-34.4, 63]]
  const field = [[-width, -length], [width, -length], [width, length], [-width, length]]
  mesh.slab(turf, .08, .2, 0x507f40, 0x507f40, [field])
  mesh.quad([-width, .2, length], [width, .2, length],
    [width, .2, -length], [-width, .2, -length], white, 'field')
  for (const side of [-1, 1]) {
    const z = side * length
    const yellow = 0xffc439
    mesh.box(0, z + side, 0, .23, 3.2, .23, yellow)
    mesh.box(0, z + side, 0, .49, 2.2, .49, orange)
    mesh.box(0, z + side / 2, 3.15, .18, .16, 1.2, yellow)
    mesh.box(0, z, 3.15, 5.78, .16, .16, yellow)
    for (const end of [-1, 1]) {
      mesh.box(end * 2.82, z, 3.3, .13, 8.8, .13, yellow)
      mesh.box(end * 27, side * 11, .14, 1, .56, 10, cream)
      mesh.box(end * width, z, .14, .16, .48, .16, 0xff7420)
    }
  }
}

// Match the stadium's long side stands, compact south end and much deeper
// north deck. Equal vertex counts allow aisles to follow the curved corners.
function bowl(halfWidth, north, south, radius) {
  const path = []
  for (let corner = 0; corner < 4; corner++) {
    const x = (corner === 0 || corner === 3 ? 1 : -1) * (halfWidth - radius)
    const z = corner < 2 ? south - radius : -north + radius
    for (let step = 0; step <= 5; step++) {
      const angle = (corner + step / 5) * PI / 2
      path.push([x + cos(angle) * radius, z + sin(angle) * radius])
    }
    const start = path.at(-1)
    const end = corner % 2 === 0
      ? [-start[0], start[1]]
      : [start[0], corner === 1 ? -north + radius : south - radius]
    const segments = corner % 2 === 0 ? 5 : 10
    for (let step = 1; step < segments; step++) path.push(along(start, end, step / segments))
  }
  return path
}

function seats(mesh, front, back, base, rise, sections) {
  // Split each bank into stepped rows of seats and a pale concrete aisle.
  const loop = (t) => front.map((p, i) => along(p, back[i], t))
  for (let j = 0; j < sections; j++) {
    const low = loop(j / sections)
    const high = loop((j + 1) / sections)
    const y = base + j * rise / sections
    const top = y + rise / sections
    mesh.band(low, y, low, y + .31, 0xd9b89b)
    mesh.band(low, y + .31, high, top, white, 'seats')
  }
  front.forEach(([x, z], i) => {
    const j = (i + 1) % front.length
    const inside = along(front[i], front[j], .075)
    const outside = along(back[i], back[j], .075)
    const top = base + rise + .39
    mesh.quad([x, base + .39, z], [inside[0], base + .39, inside[1]],
      [outside[0], top, outside[1]], [back[i][0], top, back[i][1]], bone)
    if (i % 2) return
    const [endX, endZ] = front[j]
    const [tx, tz] = along(front[i], back[i], .7)
    mesh.box(tx, tz, base + rise * .7, 2.5, 1.8, 2.6, 0x343537, Math.atan2(endZ - z, endX - x))
  })
}

function westPressBox(mesh) {
  mesh.box(-111, 0, 46, 11.5, 15.9, 105, bone)
  for (const direction of [-1, 1]) {
    for (let z = -45; z <= 45; z += 15) {
      mesh.panel(-111 + direction * 5.79, z, 48, 14.4, 11.9, -direction * PI / 2, white, 'slits')
    }
    mesh.box(-111 + direction * 5.8, 0, 52.7, .75, .95, 105, cream)
  }
  mesh.box(-111, 0, 61.8, 14, 1.2, 108, cream)
  mesh.panel(-118, 0, 55, 71, 4.5, PI / 2, white, 'texas')
  for (const z of [-45, -22.5, 0, 22.5, 45]) {
    mesh.box(-111, z, 63, .17, 6, .17, cream)
    mesh.box(-109.4, z, 67, 3.2, 1.85, .07, orange)
  }
}

function stadiumLights(mesh) {
  for (const side of [-1, 1]) {
    const angle = side * -PI / 2
    const x = side * 98
    for (const z of [-54, -27, 0, 27, 54]) {
      mesh.box(x, z, 48, .5, 12, .5, 0x777771)
      mesh.box(x, z, 58, .64, 2.5, 16, bronze)
      for (let lamp = -7; lamp <= 7; lamp++) {
        mesh.panel(x - side * .36, z + lamp, 58.2, .84, 2, angle, white, 'light')
      }
    }
  }
}

function concourse(mesh, top) {
  // The exposed upper deck projects above the end-zone buildings. Carry
  // it on piers behind the street facade, below a ring of glazed suites.
  const rim = [...top].reverse()
  const lip = rim.map(([x, z]) => [x * 1.015, z * 1.014])
  mesh.band(rim, 51.5, lip, 52, cream)
  mesh.band(lip, 52, lip, 52.54, bronze)
  mesh.band(rim, 39, lip, 39.85, bone)
  mesh.band(lip, 39.85, lip, 40.5, cream)
  mesh.closeUp(() => edges(rim, (x, z, a, length, index) => {
    const [wx, wz] = offset(x, z, a, length / 2, .14)
    const [px, pz] = offset(x, z, a, 0, -2)
    mesh.panel(wx, wz, 41, length - .45, 7.9, a, white, 'slits')
    mesh.box(wx, wz, 48.83, length, .45, 1.28, cream, a)
    mesh.box(x, z, 39, .88, 12.8, 1.4, bone, a)
    if (z > 65 || z < -85) {
      const footingX = px * .92
      const footingZ = pz * .92
      mesh.box(footingX, footingZ, .1, 1.8, 36, 2.6, bone, a)
      mesh.box(footingX, footingZ, 31.8, 2.8, 2.4, 3.5, cream, a)
      mesh.box(footingX, footingZ, 34.2, 3.9, 3.5, 5.2, bone, a)
    }
    if (index % 3 === 1) {
      const [bx, bz] = offset(x, z, a, 0, .77)
      mesh.panel(bx, bz, 41.2, 3.5, 7, a, white, 'banner')
    }
  }))
  mesh.box(0, 108.85, 43.2, 79, 6.25, 1.2, bronze)
  mesh.panel(0, 109.5, 43.48, 78, 5.68, 0, white, 'stadium')
}

function wings(mesh, building) {
  const ring = mesh.ring(building)
  const height = building.height
  mesh.slab(ring, 0, height, bone, 0xbeb8ab)
  mesh.closeUp(() => edges(ring, (x, z, angle, length) => {
    if (length < 3) return
    const [cx, cz] = offset(x, z, angle, length / 2, .05)
    const [nx, nz] = offset(cx, cz, angle, 0, 1)
    if (hypot(nx, nz) < hypot(cx, cz)) return
    const count = Math.max(1, Math.round(length / 7.6))
    const span = length / count
    mesh.box(cx, cz, 5.6, length, .8, 1.2, cream, angle)
    mesh.box(cx, cz, height - 1, length, 1.04, 1.85, cream, angle)
    for (let bay = 0; bay < count; bay++) {
      const [wx, wz] = offset(x, z, angle, (bay + .5) * span, .09)
      mesh.panel(wx, wz, .6, span - .52, 4.7, angle, white, 'slits')
      const [px, pz] = offset(x, z, angle, bay * span, .2)
      mesh.box(px, pz, .1, .72, height - 1, 1, cream, angle)
      const levels = Math.max(1, Math.round((height - 7) / 7.5))
      const floor = (height - 7) / levels
      for (let row = 0; row < levels; row++) {
        mesh.panel(wx, wz, 6.65 + row * floor, span - .93, floor - 1.1, angle, white, 'glazing')
      }
      if ((bay % 3 === 1 || count === 1) && span > 5 && Math.abs(wz) < 114) {
        const [bx, bz] = offset(wx, wz, angle, 0, .2)
        mesh.panel(bx, bz, 6.6, 2.8, 5.9, angle, white, 'banner')
      }
    }
  }))
}

export function stadium(uv, building, data) {
  const courtyard = building.rings[1]
  const [cx, cz] = center(courtyard)
  const field = data.areas.find(area => area.tags.sport === 'american_football' &&
    Math.hypot(area.rings[0][0][0] - cx, area.rings[0][0][1] - cz) < 70)
  const [x, z] = field ? center(field.rings[0]) : [cx, cz]
  const [a, b] = courtyard
  const angle = Math.atan2(b[1] - a[1], b[0] - a[0])
  const mesh = new VenueMesh(uv, x, z, angle)
  const outside = mesh.ring(building)
  mesh.slab(outside, 0, 2.5, bone, bronze, [mesh.ring(building, 1)])
  pitch(mesh)
  const inner = bowl(34.5, 60, 64, 10)
  const middle = bowl(68, 93, 82, 42)
  const club = bowl(61, 90, 80, 40)
  const top = bowl(99, 126, 108, 56)
  mesh.band(inner, .05, inner, 2.5, orange, 'texas')
  seats(mesh, inner, middle, 2.5, 18.6, 5)
  mesh.band(middle, 21, club, 22, cream)
  mesh.band(club, 22, club, 30, white, 'slits')
  mesh.band(club, 30, club, 32.5, white, 'texas')
  seats(mesh, club, top, 32.5, 17.9, 5)
  mesh.band(top, 50.4, top, 51.5, cream)
  mesh.band(top, 51.5, top, 38.5, 0xbaa387)
  mesh.band(top, 38.5, club, 25, 0x8e7866)
  mesh.band(middle, 21, middle, 2.4, 0xb39c81)
  concourse(mesh, top)
  for (const wing of data.buildings) {
    if (wing.landmark === 'stadiumWing') wings(mesh, wing)
  }

  mesh.closeUp(() => edges(outside, (px, pz, a, length) => {
    if (length < 4) return
    const count = Math.ceil(length / 9)
    const [wx, wz] = offset(px, pz, a, length / 2, -.5)
    const levels = wz > 61 && Math.abs(wx) < 75 ? 2 : 5
    for (let i = 0; i < count; i++) {
      const [x, z] = offset(px, pz, a, i * length / count, -.85)
      mesh.box(x, z, 2.48, 1.24, levels * 8 - 1.5, 1.7, bone, a)
      const [wx, wz] = offset(px, pz, a, (i + .5) * length / count, -1.15)
      mesh.panel(wx, wz, 2.5, length / count, levels * 8 - 2.2, a, 0xc4b9a6, 'slits')
    }
    for (let row = 1; row <= levels; row++) mesh.box(wx, wz, row * 8, length, 1.1, 1.3, bone, a)
  }))
  westPressBox(mesh)
  stadiumLights(mesh)

  // South end zone, screen facing north with its steel frame and reverse sign.
  for (const u of [-28, 28]) mesh.box(u, 88, 15, 2.5, 44, 2.5, bronze)
  mesh.box(0, 87, 32, 66, 30, 3.6, 0x282c30)
  mesh.panel(0, 85.1, 33, 64, 27, PI, white, 'video')
  mesh.panel(0, 88.91, 53, 62, 7, 0, white, 'longhorns')
  mesh.panel(0, -128, 43, 64, 5.6, PI, white, 'stadium')
  mesh.panel(0, -145.6, 10, 63, 3.6, PI, white, 'stadium')
  mesh.panel(0, 116.8, 10, 65, 4.2, 0, white, 'austin')
  return mesh
}
