import {quality} from '../core/quality.js'
import { DoubleSide, MeshLambertMaterial } from 'three'
import { createVenueAtlas } from './venueAtlas.js'
import { circle, edges, offset, outward, VenueMesh } from './venueMesh.js'
import { stadium } from './stadium.js'
import { floorLevel } from './masonry.js'
import { heightAt } from './elevation.js'

const { PI, cos, sin } = Math
const white = 0xffffff
const cream = 0xefe1c9
const stone = 0xd9c9ab
const glass = 0x374f59
const bronze = 0x4a3b32
const copper = 0xb57343

function arena(uv, building) {
  const mesh = new VenueMesh(uv, building.x, building.z, PI / 4)
  const ring = outward(mesh.ring(building))
  const top = building.height
  mesh.slab(ring, 0, top, glass, 0x807a70)
  // Moody's timber canopy projects farthest over the NW entrance terrace.
  const rim = ring.map(([x, z]) => [x * 1.055 - 10 * Math.max(0, -x / 70) ** 2, z * 1.054])
  mesh.band(ring, top - 7, rim, top - 5, 0xb77946)
  mesh.band(rim, top - 5, rim, top - 1.5, 0x464443)
  mesh.band(rim, top - 1.5, rim, top - 1.1, 0xd7caad)
  mesh.band(rim, top - 1.1, ring, top, 0x807a70)

  mesh.closeUp(() => edges(ring, (x, z, angle, length, index) => {
    const bays = Math.max(1, Math.round(length / 8))
    const width = length / bays
    const [cx, cz] = offset(x, z, angle, length / 2, .18)
    mesh.box(cx, cz, .1, length, .65, .44, stone, angle)
    mesh.box(cx, cz, 9, length, .85, .87, bronze, angle)
    for (let i = 0; i < bays; i++) {
      const [px, pz] = offset(x, z, angle, width * (i + .5), .08)
      mesh.panel(px, pz, .75, width, 8.2, angle, white, 'glazing')
      mesh.panel(px, pz, 9.85, width, top - 17, angle, white, 'slits')
      const [postX, postZ] = offset(px, pz, angle, -width / 2, .14)
      mesh.box(postX, postZ, .14, .34, top - 7, .78, 0x5e554d, angle)
    }
    for (let i = 0; i < length; i += 1.36) {
      const [bx, bz] = offset(x, z, angle, i, .47)
      mesh.box(bx, bz, 9.82, .22, top - 16.7, .79, copper, angle + .26)
    }

    const [rx, rz] = rim[index]
    const [tx, tz] = rim[(index + 1) % rim.length]
    const run = Math.hypot(tx - rx, tz - rz)
    const a = Math.atan2(tz - rz, tx - rx)
    for (let i = .26; i < run; i += .74) {
      const [sx, sz] = offset(rx, rz, a, i, .1)
      mesh.box(sx, sz, top - 4.95, .12, 3.46, .23, 0x75614e, a)
      const [lx, lz] = offset(x, z, angle, length * i / run, .1)
      mesh.quad([lx, top - 7.08, lz], [lx + cos(angle) * .13, top - 7.08, lz + sin(angle) * .13],
        [sx + cos(a) * .13, top - 5.09, sz + sin(a) * .13], [sx, top - 5.09, sz], 0xe7b478)
    }
  }))
  for (const side of [-1, 1]) {
    const x = side === -1 ? -82.2 : 75
    mesh.box(x, 0, top - 6.6, 1, 5.8, 41, 0x292c2e)
    mesh.panel(x + side * .6, 0, top - 6.3, 40, 5.2, -side * PI / 2, white, 'arena')
  }
  // Deep entrance soffit with timber ribs at the public terrace.
  for(let z=-22;z<15;z+=1.65) mesh.box(-68.8,z,6.06,7.34,.28,.14,0x815437)
  mesh.box(-68.8, -4, 6.3, 7.2, .52, 39, 0xb67a50)
  mesh.box(-72.45, -4, 6.3, .15, .53, 39, 0x383432)
  mesh.box(0, 0, top, 83, .75, 54, 0x9d9688)
  for (let z = -22; z <= 22; z += 11) {
    mesh.box(0, z, top + .75, 74, .55, 4, 0x747779)
  }
  return mesh
}

function library(uv, building) {
  const mesh = new VenueMesh(uv, building.x, building.z, .255)
  const ring = mesh.ring(building)
  const top = building.height
  mesh.slab(ring, 0, top, 0xe6dbc6, 0xc2b9ac)
  edges(ring, (x, z, angle, length) => {
    const facesPlaza = Math.abs(sin(angle)) > .8
    const span = facesPlaza ? length - 4 : length - 2.2
    const [cx, cz] = offset(x, z, angle, length / 2, .04)
    mesh.box(cx, cz, .2, length, .64, .14, 0xafa596, angle)
    // Large book-matched slabs with fine flush joints. The monumental
    // archive walls are left solid except for the high reading-room band.
    const count = Math.round(length / 3.05)
    for (let i = 1; i < count; i++) {
      const [px, pz] = offset(x, z, angle, length * i / count, .017)
      mesh.panel(px, pz, .88, .021, top - .97, angle, 0xbaa990)
    }
    for (let y = 3; y < top - 1; y += 1.94) {
      mesh.panel(cx, cz, y, length, .022, angle, 0xb7aa97)
    }
    mesh.box(cx, cz, top - 7.5, length, 4.4, .22, 0x201f1e, angle)
    const panes = Math.round(length / 10)
    for (let i = 0; i < panes; i++) {
      const [wx, wz] = offset(x, z, angle, (i + .5) * length / panes, .18)
      mesh.panel(wx, wz, top - 7.32, length / panes - .29, 3.95, angle, 0xb9a68f, 'slits')
    }
    mesh.box(cx, cz, top - 3.15, length+4.8, 3.18, 4.92, cream, angle)
    for (let i=0;i<length;i+=1.35){
      const [sx,sz]=offset(cx,cz,angle,i-length/2,1.12)
      mesh.box(sx,sz,top-3.66,.17,.55,2.61,0xd4c8ad,angle)
    }
    if(!facesPlaza){
      for(const side of [-1,1]){
        const [sx,sz]=offset(cx,cz,angle,side*(length/2-.74),1.6)
        mesh.box(sx,sz,0,1.5,top-3.18,3.4,cream,angle)
      }
      mesh.box(cx,cz,7.3,length,.91,4.46,cream,angle)
      mesh.box(cx,cz,4.3,length,.86,3.2,cream,angle)
    }
    mesh.box(cx, cz, top - 3.32, length+1.62, .19, 1.68, 0x928574, angle)
    mesh.box(cx, cz, top - 7.75, length, .28, .48, 0xbbaa95, angle)
    if(facesPlaza) return
    mesh.box(cx, cz, .8, span, 6.58, .18, 0x4d4139, angle)
    for (let i = -1; i <= 1; i++) {
      const [px, pz] = offset(cx, cz, angle, span * i / 3, .14)
      mesh.panel(px, pz, .12, span / 3 - .12, 6.35, angle, 0xd5c09b, 'slits')
    }
    mesh.box(cx, cz, 6.5, span + .3, .18, 1.2, 0x938876, angle)
    if (length>30) {
      const [px, pz] = offset(cx, cz, angle, 0, .19)
      mesh.panel(px, pz, 8, 27, 1.93, angle, white, 'library')
      for (const side of [-1, 1]) {
        const [fx, fz] = offset(cx, cz, angle, side * 22, 5.7)
        mesh.box(fx, fz, 0, 1.65, 1.28, 1.65, 0x958575, angle)
        mesh.box(fx, fz, 1.28, .22, 15.2, .22, 0xadb0af, angle)
        const [bx, bz] = offset(fx, fz, angle, 1.75, 0)
        mesh.box(bx, bz, 14.2, 3.5, 2.2, .04, side > 0 ? 0x954835 : 0x30455d, angle)
      }
    }
  })
  return mesh
}

function concertHall(uv, building) {
  const mesh = new VenueMesh(uv, 780.7, 35.05, .085)
  const ring = mesh.ring(building)
  // The overall measurement belongs to the fly tower. Keep the wide
  // podium just above the back windows and the foyer roof at its sill.
  const top = building.height
  mesh.slab(ring, 0, 15.2, 0xc7a789, 0xb69b83)
  mesh.box(0, -50, 14, 49, 9.5, 65, 0xb38b70)
  mesh.box(0, -76, 22, 41, top - 22, 27, 0xb98f72)
  mesh.box(0, -76, top - .79, 42, .79, 28, 0xeadbc5)
  for (const side of [-1, 1]) {
    for (let z = -80; z < -19; z += 5.95) {
      mesh.box(24.8 * side, z, .2, .62, 23.4, .86, 0xd8c0a3)
      mesh.panel(24.95 * side, z + 2.9, 3.5, 4.6, 6.8, -side * PI / 2, white, 'slits')
    }
    for (let z = -87; z <= -64; z += 3.1) {
      mesh.box(20.6 * side, z, 23, .5, top - 23.6, 1.4, 0xdab697)
    }
    mesh.box(24.8 * side, -51, 22.95, 1.3, 1.1, 65, cream)
    mesh.box(24.6 * side, -9, .1, .8, 23.2, 15.6, 0x533c33)
    mesh.panel(25.1 * side, -9, .7, 15.5, 21.1, -side * PI / 2, white, 'glazing')
  }
  // Six-storey glass foyer and projecting sunshades facing the plaza.
  mesh.box(0, -8, 14.8, 49.6, 8.87, 18, glass)
  for (let i = -2; i <= 2; i++) {
    mesh.panel(i * 9.84, 1.39, .27, 9.84, 22.55, 0, white, 'glazing')
    mesh.box(i * 9.84, 1.79, .06, .44, 22.9, .88, bronze)
  }
  for (let row = 0; row <= 5; row++) {
    mesh.box(0, 1.82, 4.8 + row * 3.58, 49.6, .29, 1.54, 0x877361)
  }
  mesh.box(0, 1.82, 23.22, 51.4, .7, 4.53, bronze)
  mesh.box(0, 2.9, 5.55, 41.4, .74, 7.25, 0xd6c0a7)
  mesh.panel(0, 2.75, 18.4, 30, 2.02, 0, white, 'bass')
  for (let i = -2; i <= 2; i++) {
    mesh.box(i * 9.8, 5.1, .1, .28, 5.6, .28, bronze)
  }
  edges(ring, (x, z, angle, length) => {
    if (z > -82 || length < 14) return
    const count = Math.ceil(length / 12)
    const width = length / count
    for (let i = 0; i < count; i++) {
      const [px, pz] = offset(x, z, angle, (i + .5) * width, .05)
      mesh.panel(px, pz, 3.1, width - 1.65, 9.7, angle, white, 'slits')
    }
  })
  return mesh
}

function shade(mesh, building, base) {
  const [x, z] = [building.x - mesh.x, building.z - mesh.z]
  const height = building.height + 1.8
  const stem = circle(.19, 9, x, z)
  mesh.slab(stem, heightAt(building.x,building.z)-base-.18, height - 3, cream)
  const outline = mesh.ring(building)
  const arc = (t) => outline.map(([px, pz]) => [x + (px - x) * t, z + (pz - z) * t])
  // The Blanton's petal shades flare like trumpets around an oculus.
  // Interrupt the bands with narrow slots to let sunlight through.
  for (let row = 0; row < 5; row++) {
    const t = row / 5
    const u = t + .2
    const bottom = arc(.04 + .96 * t * t)
    const top = arc(.04 + .96 * u * u)
    const y = height - 3 + 3 * t
    for (let i = 0; i < outline.length; i++) {
      const j = (i + 1) % outline.length
      const a = bottom[i], b = bottom[j], c = top[j], d = top[i]
      const gap = row < 1 ? 0 : .22
      mesh.quad([a[0], y, a[1]], [b[0] + gap * (a[0] - b[0]), y, b[1] + gap * (a[1] - b[1])],
        [c[0] + gap * (d[0] - c[0]), y + .6, c[1] + gap * (d[1] - c[1])], [d[0], y + .6, d[1]], 0xf2e7ce)
    }
    mesh.band(top, y + .51, top, y + .61, 0xe6d6b9)
  }
}

function blanton(uv, building, data) {
  const mesh = new VenueMesh(uv, building.x, building.z)
  const ring = mesh.ring(building)
  const top = building.height
  mesh.slab(ring, 0, top, 0xe8d3af)
  const eaves = ring.map(([x, z]) => [x * 1.022, z * 1.022])
  const ridge = ring.map(([x, z]) => [x * .68, z * .68])
  mesh.band(eaves, top - .65, eaves, top, 0x8e583d)
  mesh.band(eaves, top, ridge, top + 2.6, 0xb4532b)
  mesh.slab(ridge, top, top + 2.61, stone, 0xbaa78b)
  edges(ring, (x, z, angle, length) => {
    const [cx, cz] = offset(x, z, angle, length / 2, .07)
    mesh.box(cx, cz, .1, length, .7, .33, 0xc1a680, angle)
    mesh.box(cx, cz, top - 1.28, length, .53, .98, cream, angle)
    mesh.box(cx, cz, top - 1.77, length, .16, .68, 0xb59b77, angle)
    if (length < 7) return
    const count = Math.round(length / 6)
    const width = length / count
    const arcade = sin(angle) > .8
    for (let i = 0; i < count; i++) {
      const [px, pz] = offset(x, z, angle, (i + .5) * width, .14)
      if (arcade) {
        const arc=(t,r,d)=>{
          const [u,v]=offset(px,pz,angle,Math.cos(t)*r,d)
          return [u,9.6+Math.sin(t)*r,v]
        }
        for(let j=0;j<12;j++){
          const a=j*PI/12,b=(j+1)*PI/12,r=(width-.82)/2
          mesh.quad(arc(a,r,2),arc(a,r+.4,2),arc(b,r+.4,2),arc(b,r,2),cream)
          mesh.quad(arc(a,r,2),arc(a,r,.2),arc(b,r,.2),arc(b,r,2),stone)
        }
        mesh.panel(px, pz, .2, width, 12.7, angle, 0xb29c81)
        const [wx, wz] = offset(px, pz, angle, 0, .09)
        mesh.panel(wx, wz, .26, width - .82, 9.29, angle, white, 'slits')
        const [ax, az] = offset(px, pz, angle, -width / 2, .92)
        mesh.box(ax, az, .08, .86, 13.3, 2.18, cream, angle)
        mesh.box(ax, az, .1, 1.14, 1.14, 2.39, stone, angle)
        mesh.box(ax, az, 12.45, 1.52, .8, 2.58, 0xe0c69d, angle)
      } else {
        const [wx, wz] = offset(px, pz, angle, 0, .09)
        for (const y of [2.1, top - 7.22]) {
          mesh.panel(px, pz, y - .21, 2.48, 5.11, angle, cream)
          mesh.panel(wx, wz, y, 2.02, 4.59, angle, white, 'slits')
          mesh.box(wx, wz, y - .22, 2.56, .21, .55, stone, angle)
        }
      }
      const [rx, rz] = offset(px, pz, angle, 0, .16)
      mesh.panel(rx, rz, top - 2.14, width - .36, .52, angle, 0xd3b991)
    }
    if (arcade) {
      const [wx, wz] = offset(cx, cz, angle, 0, 1)
      mesh.box(wx, wz, 13, length, 1.02, 2.94, cream, angle)
      mesh.box(wx, wz, 14, length, .26, 3.15, 0xc7aa86, angle)
      const [sx, sz] = offset(wx, wz, angle, 0, 1.61)
      mesh.panel(sx, sz, top - 2, 28, 1.75, angle, white, 'gallery')
    }
  })
  mesh.closeUp(() => {
    const base = floorLevel(building,data)
    for (const petal of data.buildings) {
      if (petal.landmark === 'petal') shade(mesh, petal, base)
    }
  })
  return mesh
}

function capitol(uv, building) {
  const mesh = new VenueMesh(uv, building.x, building.z, .31)
  const granite = 0xd69f83
  const pink = 0xf2bc9a
  const ring = mesh.ring(building)
  mesh.slab(ring, -1, building.height, granite, 0xb78573)
  mesh.closeUp(() => edges(ring, (x, z, angle, length) => {
    const [cx, cz] = offset(x, z, angle, length / 2, .15)
    for (const y of [4, 12.6, 28.6, 33.7]) {
      mesh.box(cx, cz, y, length, .86, 1.24, pink, angle)
    }
    if (length < 4) return
    const bays = Math.round(length / 4.3)
    for (let bay = 0; bay < bays; bay++) {
      const [wx, wz] = offset(x, z, angle, length * (bay + .5) / bays, .2)
      for (let row = 0; row < 3; row++) {
        const base = 5.5 + row * 8
        mesh.panel(wx, wz, base, 2, 5, angle, 0x534648)
        mesh.box(wx, wz, base + 5, 2.6, .65, .76, pink, angle)
      }
    }
  }))

  // High drum, paired colonnade and the sixteen ribs of the sunset-red dome.
  mesh.slab(circle(20), 32, 40, granite)
  mesh.slab(circle(21), 39, 40.6, pink)
  mesh.slab(circle(16), 40, 56, 0x784f43)
  for (let i = 0; i < 16; i++) {
    const a = i * PI / 8
    const x = 18 * cos(a)
    const z = -18 * sin(a)
    for (const step of [-.058, .058]) {
      mesh.slab(circle(.71, 7, 18.6 * cos(a + step), -18.6 * sin(a + step)), 40.6, 55, pink)
    }
    mesh.box(x, z, 54.3, 3.75, 1.21, 3.65, granite, a)
  }
  mesh.slab(circle(20.8), 55, 56.5, pink)
  mesh.slab(circle(19.2), 56.5, 62.3, granite)
  mesh.slab(circle(20.2), 61.8, 63, pink)
  for (let i = 0; i < 9; i++) {
    const a = i * PI / 21
    const b = (i + 1) * PI / 21
    const lower = circle(18.45 * cos(a))
    const upper = circle(18.45 * cos(b))
    mesh.band(lower, 63 + 17.8 * sin(a), upper, 63 + 17.8 * sin(b), 0xcd8f78)
    for (let j = 0; j < 32; j += 2) {
      const [x, z] = lower[j]
      const [u, v] = upper[j]
      const dx = -sin(j * PI / 16) * .43
      const dz = -cos(j * PI / 16) * .43
      const y1 = 63.63 + 17.8 * sin(a)
      const y2 = 63.63 + 17.8 * sin(b)
      mesh.quad([x, y1, z], [x + dx, y1, z + dz], [u + dx, y2, v + dz], [u, y2, v], pink)
    }
  }
  mesh.slab(circle(4.6), 79.5, 81, pink)
  mesh.slab(circle(3.32), 81, 87, granite)
  mesh.slab(circle(4.08), 87, 88, pink)
  mesh.band(circle(4), 88, circle(1.2), 90, granite)
  mesh.band(circle(1.05, 10), 90, circle(.48, 10), 93.6, 0xb8975a)
  mesh.slab(circle(.53, 10), 93.6, 94.5, 0xe9d098)
  return mesh
}

export function createVenues(scene, data) {
  const atlas = createVenueAtlas()
  const material = new MeshLambertMaterial({
    map: atlas.map,
    emissiveMap: atlas.emissiveMap,
    emissive: white,
    side: DoubleSide,
    vertexColors: true,
  })
  const backdrop = material.clone()
  // The ground falls out of view before the Capitol. Let its lower storeys
  // fade with the ground while the drum and dome rise above the haze.
  backdrop.transparent = true
  backdrop.forceSinglePass = true
  backdrop.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader.replace('#include <fog_vertex>', `
      #include <fog_vertex>
      #ifdef USE_FOG
        vFogDepth *= mix(1., .29, smoothstep(16., 62., position.y));
      #endif
    `)
    // Let the sky itself show through at the horizon, where there is
    // no longer a terrain mesh behind the building to receive fog.
    shader.fragmentShader = shader.fragmentShader.replace('#include <fog_fragment>', `
      #include <fog_fragment>
      #ifdef USE_FOG
        gl_FragColor.a *= 1. - smoothstep(.45, .96, fogFactor);
      #endif
    `)
  }
  backdrop.color.setHex(0xe8ded8)
  backdrop.emissiveMap = null
  const makers = { std: stadium, mca: arena, lbj: library, bma: blanton, pac: concertHall, capitol }
  const meshes = []
  for (const building of data.buildings) {
    if(building.construction || building.landmark==='std'&&building.height<30)continue
    const build = makers[building.landmark]
    if (!build) continue
    const model = build(atlas.uv, building, data)
    const isDome = build === capitol
    const mesh = model.place(scene, building.name, isDome ? backdrop : material)
    mesh.position.y = floorLevel(building,data)
    meshes.push(mesh)
  }
  return (camera, night) => {
    material.emissiveIntensity = .065 + night * .86
    backdrop.emissive.setRGB(.035 + .24 * night, .042 + .095 * night, .05 + .03 * night)
    for (const mesh of meshes) {
      const distance = camera.position.distanceTo(mesh.position)
      const geometry = mesh.geometry
      const edge = distance - geometry.boundingSphere.radius
      mesh.visible = mesh.material === backdrop || edge < quality.range
      mesh.castShadow = edge < 130
      geometry.setDrawRange(0, edge < 315*quality.detail ? geometry.index.count : geometry.userData.shellCount)
    }
  }
}
