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
    mesh.band(low, y, low, top, 0x646462)
    mesh.band(low, top, high, top, white, 'seats')
  }
  front.forEach(([x, z], i) => {
    const j = (i + 1) % front.length
    const inside = along(front[i], front[j], .075)
    const outside = along(back[i], back[j], .075)
    const top = base + rise + .52
    mesh.quad([x, base + .52, z], [inside[0], base + .52, inside[1]],
      [outside[0], top, outside[1]], [back[i][0], top, back[i][1]], 0xba7246)
    if (i % 2) return
    const [endX, endZ] = front[j]
    const [tx, tz] = along(front[i], back[i], .7)
    const angle = Math.atan2(endZ - z, endX - x)
    const lintel = base + rise * .7
    mesh.box(tx, tz, lintel, 2.5, 1.8, 2.6, 0x343537, angle)
    mesh.box(tx, tz, lintel + 1.8, 3.1, .19, 2.87, bone, angle)
    for(const sign of [-1,1]){
      const [px,pz] = offset(tx,tz,angle,1.31*sign,0)
      mesh.box(px,pz,lintel-.5,.19,2.32,2.75,bone,angle)
    }
  })
}

function westPressBox(mesh, top) {
  mesh.box(-115, 0, 49.9, 12.5, top - 51.1, 105, bone)
  for (const direction of [-1, 1]) {
    for (let z = -45; z <= 45; z += 15) {
      mesh.panel(-115 + direction * 6.29, z, 50.2, 14.4, top - 52, -direction * PI / 2, white, 'slits')
    }
    mesh.box(-115 + direction * 6.3, 0, 52.7, .75, .95, 105, cream)
  }
  mesh.box(-115, 0, top - 1.2, 14, 1.2, 108, cream)
  mesh.panel(-121.4, 0, 55, 71, 4.5, PI / 2, white, 'texas')
  for (const z of [-45, -22.5, 0, 22.5, 45]) {
    mesh.box(-115, z, top, .17, 6, .17, cream)
    mesh.box(-113.4, z, top + 4, 3.2, 1.85, .07, orange)
  }
}

function stadiumLights(mesh) {
  for (const side of [-1, 1]) {
    const angle = side * PI / 2
    const x = side < 0 ? -106 : 101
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
  mesh.box(0, 98.15, 43.2, 79, 6.25, 1.2, bronze)
  mesh.panel(0, 98.8, 43.48, 78, 5.68, 0, white, 'stadium')
}

// Bellmont Hall follows the surveyed west arc. Set the enclosed service
// core behind the open concourse so the stand is carried by visible rakers.
function bellmont(mesh, ring, height) {
  const west = westArc(ring)
  mesh.slab(ring, 0, 8.4, bone, 0x948774)
  mesh.box(-88, 0, 8.4, 17, 18, 127, 0x846f59)
  for (let i=1; i<west.length; i++) {
    const [x,z] = west[i-1], [u,v] = west[i]
    const angle = Math.atan2(v-z,u-x)
    const length = hypot(v-z,u-x)
    const bays = Math.ceil(length/8)
    const span = length/bays
    const box = (t,depth,y,w,h,d,color) => {
      const [px,pz] = offset(x,z,angle,t,depth)
      mesh.box(px,pz,y,w,h,d,color,angle)
    }
    const front = (t,depth,y,w,h,tile,tint=white) => {
      const [px,pz] = offset(x,z,angle,t,depth)
      mesh.panel(px,pz,y,w,h,angle,tint,tile)
    }
    for(const y of [8.4,16.4,24.4,32.4]){
      box(length/2,-7,y,length+.12,1,15,0xb59d82)
      box(length/2,.5,y+.06,length+.12,1.07,.38,cream)
      box(length/2,.4,y+2.13,length+.12,.11,.15,bronze)
      if (y<32) front(length/2,-13,y+1,length,7,'blank',0x393435)
    }
    for(let bay=0; bay<bays; bay++){
      const t = bay * span
      const mid = t+span/2
      front(mid,.03,.3,span-.5,6.6,'blank',0x2c2b2b)
      box(t,.17,0,1.3,34.8,1.65,bone)
      box(t,.5,0,1.75,1.6,2.2,cream)
      mesh.closeUp(() => {
        for (let k=1;k<10;k++) box(t+span*k/10,.12,.3,.09,6.6,.12,0x85827d)
        for (const y of [8.4,16.4,24.4,32.4]) {
          for (let k=1;k<=4;k++) box(t+span*k/5,.4,y+1,.07,1.18,.07,bronze)
        }
      })
      // Cast-in-place cantilevers run from the inner core up to the west lip.
      for(const side of [-.61,.61]){
        const pt = (d,y) => {
          const [px,pz]=offset(x,z,angle,t+side,d)
          return [px,y,pz]
        }
        mesh.quad(pt(-25,20),pt(2,42),pt(2,46),pt(-25,24),0xd5c5ab)
      }
      box(t,1.65,42,1.24,4,.81,cream)
      const zMid = z+sin(angle)*mid
      if(Math.abs(zMid)>26 && bay%2===0){
        front(mid,1.26,10.5,Math.min(4.8,span-.28),11.1,'banner')
      }
    }
    box(length/2,.85,7.4,length+.14,.95,2.5,orange)
    box(length/2,1.65,45.6,length+.2,1.7,2.85,cream)
    box(length/2,1.65,47.3,length+.2,.48,2.86,orange)
  }
  // Paired stair towers and a deep entrance canopy frame a pedestrian gate.
  for (const z of [-24,24]) {
    mesh.box(-122.9,z,0,5.4,height - 1.33,6.4,bone)
    mesh.box(-122.9,z,height - 1.63,6.5,1.12,7.4,cream)
    mesh.box(-122.9,z,height - .51,5.55,.51,6.45,orange)
    mesh.panel(-125.67,z,23,5.1,10,PI/2,white,'banner')
    for (let j=0;j<4;j++) mesh.panel(-125.67,z,3+j*4.9,3.8,2.6,PI/2,white,'slits')
  }
  mesh.box(-125,0,12.3,4.6,.96,43,cream)
  mesh.box(-125.7,0,13.25,1.3,5.05,43,bronze)
  mesh.panel(-126.39,0,13.28,42.9,4.96,PI/2,white,'stadium')
  mesh.box(-125.7,0,18.3,1.65,.37,43.5,orange)
  // Carry the ribbon clear of the west arcade so the piers don't cut its lettering.
  mesh.box(-126.09,0,26.85,.84,4.25,43,cream)
  mesh.panel(-126.53,0,27,42.7,3.95,PI/2,white,'texas')
}

function westArc(ring) {
  return ring.filter(([x,z]) => x < -109 && Math.abs(z) < 90).sort((a,b)=>a[1]-b[1])
}

function wings(mesh, building) {
  const ring = mesh.ring(building)
  if (building.ref === 'BEL') return bellmont(mesh, ring, building.height)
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
  // Constrain upper seating to the OSM west arc and north/south limits.
  const west = westArc(outside)
  const top = bowl(103, 127, 97, 45).map(([u,v])=>{
    if (u > -60) return [u,v]
    const j=west.findIndex(p=>p[1]>=v)
    if(j<=0) return [u,v]
    const [ax,az]=west[j-1], [bx,bz]=west[j]
    const edge=ax+(bx-ax)*(v-az)/(bz-az)
    return [u+(edge-u)*Math.min(1,(-u-60)/43),v]
  })
  mesh.band(inner, .05, inner, 2.5, orange, 'texas')
  seats(mesh, inner, middle, 2.5, 18.6, 46)
  mesh.band(middle, 21, club, 22, cream)
  mesh.band(club, 22, club, 30, white, 'slits')
  mesh.band(club, 30, club, 32.5, white, 'texas')
  seats(mesh, club, top, 32.5, 17.9, 43)
  mesh.band(top, 50.4, top, 51.5, cream)
  mesh.band(top, 51.5, top, 38.5, 0xbaa387)
  mesh.band(top, 38.5, club, 25, 0x8e7866)
  mesh.band(middle, 21, middle, 2.4, 0xb39c81)
  concourse(mesh, top)
  for (const wing of data.buildings) {
    if (wing.landmark === 'stadiumWing') wings(mesh, wing)
  }

  mesh.closeUp(() => edges(outside, (px, pz, a, length) => {
    if (length < 4 || px < -107 && Math.abs(pz)<90) return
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
  westPressBox(mesh, building.height)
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
