import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { bounds, pointInPolygon, roadWidth } from '../core/geo.js'
import { bedAt, heightAt, isChannel, waterAt, southFlights, westFlights } from './elevation.js'
import { Terrain } from './terrain.js'
import { createRoads, paving } from './roads.js'

const chalk = 0xfff6da
const close = ring => [...ring, ring[0]]

function ellipse(x, z, rx, rz = rx, count = 48) {
  return Array.from({ length: count }, (_, i) => {
    const angle = i * 2 * Math.PI / count
    return [x + Math.cos(angle) * rx, z + Math.sin(angle) * rz]
  })
}

// Work in the orientation of the longest edge. Court lines and stalls then
// follow their own surveyed rotation, not a campus-wide approximation.
function frame(ring) {
  let longest = 0, c = 1, s = 0
  for (let i = 0; i < ring.length; i++) {
    const [x, z] = ring[i], [u, v] = ring[(i + 1) % ring.length]
    const length = Math.hypot(u - x, v - z)
    if (length > longest) {
      longest = length
      c = (u - x) / length
      s = (v - z) / length
    }
  }
  const box = bounds(ring.map(([x, z]) => [c * x + s * z, c * z - s * x]))
  return {
    length: box.right - box.left,
    width: box.bottom - box.top,
    at(u, v) {
      const x = u + box.left, z = v + box.top
      return [c * x - s * z, s * x + c * z]
    },
  }
}

function parking(terrain, rings) {
  terrain.polygon(rings, 0.01, 'asphalt', 0xdcdfe2)
  const { length, width, at } = frame(rings[0])
  for (let v = 0.5; v + 4.8 < width; v += 15.6) {
    for (const side of [0, 5]) {
      if (v + side + 4.8 > width) continue
      for (let u = 0.6; u < length; u += 2.7) {
        const a = at(u, v + side)
        const b = at(u, v + side + 4.8)
        if (pointInPolygon(...a, rings) && pointInPolygon(...b, rings)) {
          terrain.strip([a, b], 0.09, 0.011, 'plain', 0xded9c5)
        }
      }
    }
  }
}

function pitch(terrain, rings, sport) {
  const { length, width, at } = frame(rings[0])
  const racket = sport === 'tennis' || sport === 'pickleball'
  if (racket) terrain.polygon(rings, 0.008, 'plain', 0x457798)
  else if (sport === 'basketball') terrain.polygon(rings, 0.008, 'plain', 0xbd7252)
  else terrain.polygon(rings, 0.008, 'grass', 0x98ea9c)
  const stripe = points => terrain.strip(points, 0.11, 0.009, 'plain', chalk)
  stripe(close(rings[0]))
  if (rings[0].length !== 4 || sport === 'athletics') return
  const center = length / 2
  const mid = width / 2
  stripe([at(center, 0), at(center, width)])
  if (racket) {
    const inset = width * 0.125
    for (const v of [inset, width - inset]) stripe([at(0, v), at(length, v)])
    for (const u of [length * 0.23, length * 0.77]) stripe([at(u, inset), at(u, width - inset)])
    stripe([at(length * 0.23, mid), at(length * 0.77, mid)])
  } else if (sport === 'american_football') {
    for (let i = 1; i < 24; i++) {
      const u = length * i / 24
      stripe([at(u, 0), at(u, width)])
    }
  } else {
    const basketball = sport === 'basketball'
    const radius = basketball ? 1.8 : Math.min(9.15, mid * 0.48)
    stripe(close(ellipse(...at(center, mid), radius)))
    for (const end of [0, length]) {
      const u = end + (end ? -1 : 1) * Math.min(basketball ? 5.8 : 16.5, length / 4)
      const half = Math.min(mid * 0.62, basketball ? 2.45 : 20.15)
      stripe([at(end, mid - half), at(u, mid - half), at(u, mid + half), at(end, mid + half)])
      if (basketball) stripe(close(ellipse(...at(u, mid), radius)))
    }
  }
}

function area(terrain, { tags, rings }) {
  const { amenity, highway, leisure, natural, landuse, name, sport } = tags
  const ring = rings[0]
  if (amenity === 'parking') parking(terrain, rings)
  else if (amenity === 'parking_space') terrain.strip(close(ring), 0.1, 0.012, 'plain', chalk)
  else if (amenity === 'fountain') {
    terrain.polygon([ellipse(-21.2, 247, 21.2, 15.7)], 0.013, 'granite')
    terrain.polygon(rings, 0.43, 'water')
    terrain.curb(close(ring), 0.56, 0, 0.59, 0xe5c49d)
  } else if (natural === 'water' || leisure === 'swimming_pool') {
    if (isChannel({tags})) {
      terrain.strip(close(ring), 5.2, .003, 'gravel', 0xa79e86)
      terrain.polygon(rings, .0135, 'water', 0x7aa7a0, true)
      return
    }
    const pool = leisure === 'swimming_pool'
    terrain.polygon(rings, 0.007, 'water', pool ? 0xcaffff : 0xb7dbbf)
    if (pool || name === 'Turtle Pond') {
      terrain.curb(close(ring), 0.31, 0, 0.2, pool ? 0xe0d5bf : 0x948673)
    }
  } else if (leisure === 'pitch') {
    // DKR has custom endzones, lettering and a separately modelled field.
    if (tags['@id'] !== 'way/187012995') pitch(terrain, rings, sport)
  } else if (leisure === 'track') {
    terrain.polygon(rings, 0.006, 'plain', 0xa54b38)
    terrain.strip(close(ring), 0.09, 0.007, 'plain', chalk)
  } else if (highway === 'pedestrian' || leisure === 'outdoor_seating') {
    const stone = name?.endsWith('Mall') || tags['@id'] === 'way/129733864'
    terrain.polygon(rings, 0.018, stone ? 'granite' : paving(tags))
    if (stone) {
      terrain.strip(close(ring), 0.62, 0.019, 'pavers')
      terrain.strip(close(ring), 0.12, 0.02, 'plain', 0xe2b989)
    }
  } else if (natural === 'shrubbery' || landuse === 'flowerbed') {
    terrain.polygon(rings, 0.004, 'gravel', 0xac8269)
  } else if (landuse === 'grass' || leisure === 'park' || leisure === 'garden' ||
             landuse === 'recreation_ground' || leisure === 'stadium') {
    terrain.polygon(rings, 0, 'grass', name === 'South Mall' ? 0xe8ffed : 0xf5fff5)
  } else if (['wood', 'heath', 'scrub'].includes(natural)) {
    terrain.polygon(rings, 0.002, 'grass', 0xadc6a0)
  } else if (landuse === 'construction' || natural === 'sand') {
    terrain.polygon(rings, 0.001, 'gravel')
  } else if (['residential', 'commercial', 'retail', 'industrial'].includes(landuse)) {
    terrain.polygon(rings, -0.005, 'concrete', 0xd5d1c7)
  }
}

function mall(terrain) {
  // Inlaid stone bands, a central Texas star and the apron below the statue.
  terrain.polygon([[[-13.9, 128], [-7, 128.7], [-8.5, 144], [-15.4, 143.3]]], 0.014, 'granite')
  for (const side of [-1, 1]) {
    const axis = [[-4.4, 64], [-9.4, 118.9]]
    terrain.strip(axis, 0.72, 0.021, 'pavers', 0xffffff, side * 13.7)
    terrain.strip(axis, 0.15, 0.022, 'plain', 0x9d5844, side * 13)
  }
  const x = -8.34, z = 106.8
  terrain.polygon([ellipse(x, z, 5.1)], 0.021, 'pavers')
  terrain.polygon([ellipse(x, z, 4.45)], 0.022, 'plain', 0x98513d)
  terrain.strip(close(ellipse(x, z, 4.25)), 0.1, 0.023, 'plain', 0xe6bd81)
  const star = Array.from({ length: 10 }, (_, i) => {
    const angle = i * Math.PI / 5 + 0.094
    const r = i % 2 ? 1.63 : 4.08
    return [x + Math.sin(angle) * r, z - Math.cos(angle) * r]
  })
  terrain.polygon([star], 0.024, 'granite')
}

function mallGrass(scene, lawn) {
  // Three narrow blades per clump, scattered only inside the mapped lawn.
  const blades = new THREE.BufferGeometry()
  blades.setAttribute('position', new THREE.Float32BufferAttribute([
    -0.018,0,0, 0.018,0,0, 0.02,0.084,0.035,
    0,0,-0.018, 0,0,0.018, 0.07,0.05,-0.014,
    -0.02,0,-0.01, -0.04,0,0.01, -0.08,0.065,-0.025,
  ], 3))
  blades.setAttribute('normal', new THREE.Float32BufferAttribute(Array(9).fill([0,1,0]).flat(), 3))
  const material = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide })
  const grass = new THREE.InstancedMesh(blades, material, 4200)
  const box = bounds(lawn[0])
  const matrix = new THREE.Matrix4()
  const color = new THREE.Color()
  let seed = 1969, count = 0
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (let i = 0; i < grass.count; i++) {
    const x = box.left + random() * (box.right - box.left)
    const z = box.top + random() * (box.bottom - box.top)
    if (!pointInPolygon(x, z, lawn)) continue
    matrix.makeRotationY(random() * Math.PI * 2).setPosition(x, heightAt(x,z), z)
    grass.setMatrixAt(count, matrix)
    grass.setColorAt(count++, color.set(random() > 0.4 ? 0x849f3f : 0xb3c959))
  }
  grass.count = count
  grass.receiveShadow = true
  scene.add(grass)
}

// Merge the bronze figures, masonry and water jets in their own local frame.
function sculpture(scene, x, z, build) {
  const pieces = []
  function add(geometry, color) {
    const colors = []
    const rgb = new THREE.Color(color)
    for (let i = 0; i < geometry.attributes.position.count; i++) colors.push(rgb.r, rgb.g, rgb.b)
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
    pieces.push(geometry)
  }
  function box(color, x, y, z, w, h, d) {
    add(new THREE.BoxGeometry(w, h, d).translate(x, y, z), color)
  }
  function oval(color, x, y, z, rx, ry, rz, tilt = 0) {
    const shape = new THREE.SphereGeometry(1, 9, 7)
    add(shape.scale(rx, ry, rz).rotateX(tilt).translate(x, y, z), color)
  }
  function shaft(color, a, b, r, end = r) {
    const direction = new THREE.Vector3().subVectors(b, a)
    const shape = new THREE.CylinderGeometry(end, r, direction.length(), 8)
    shape.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize()))
    add(shape.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2), color)
  }
  build({ add, box, oval, shaft })
  const mesh = new THREE.Mesh(mergeGeometries(pieces), new THREE.MeshLambertMaterial({ vertexColors: true }))
  mesh.castShadow = mesh.receiveShadow = true
  if(build===littlefield) {
    mesh.material.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>', `
        #include <color_fragment>
        if(diffuseColor.g>diffuseColor.r*1.25 && diffuseColor.r<.17) {
          float rim=1.-abs(dot(normalize(vNormal),normalize(vViewPosition)));
          float verdigris=.5+.5*sin(17.*vViewPosition.y+7.*sin(vViewPosition.x*4.));
          diffuseColor.rgb*=.8+.35*verdigris;
          totalEmissiveRadiance+=vec3(.07,.127,.101)*rim*rim;
        }
      `)
    }
  }
  mesh.position.set(x, heightAt(x,z), z)
  mesh.rotation.y = -0.094
  scene.add(mesh)
}

const point = (x, y, z) => new THREE.Vector3(x, y, z)
const stone = 0xd7b692, cap = 0xf4dcbc, patina = 0x477568, bronze = 0x28443f

function washington({ box, oval, shaft }) {
  box(stone, 0, 0.17, 0, 4.5, 0.34, 4.6)
  box(cap, 0, 0.44, 0, 3.5, 0.2, 3.6)
  box(stone, 0, 1.49, 0, 2.8, 1.92, 2.9)
  box(bronze, 0, 1.52, 1.46, 1.65, 1.21, 0.03)
  for (const side of [-1, 1]) {
    box(patina, side * 0.82, 1.52, 1.48, 0.05, 1.25, 0.04)
    box(patina, 0, 1.52 + side * 0.6, 1.48, 1.67, 0.05, 0.04)
    box(stone, side * 2.01, 0.18, 2.08, 1.55, 0.36, 1.21)
    box(cap, side * 2.01, 0.38, 2.08, 1.64, 0.15, 1.31)
    oval(0x436324, side * 2.01, 0.5, 2.08, 0.76, 0.39, 0.55)
    for (let i = 0; i < 14; i++) {
      const angle = i * 2.4
      const radius = Math.sqrt(i / 14)
      const x = side * 2.01 + 0.71 * radius * Math.cos(angle)
      const z = 2.08 + 0.52 * radius * Math.sin(angle)
      oval(i % 3 ? 0xe3662b : 0xffe7b9, x, 0.93 - radius * radius * 0.28, z, 0.126, 0.1, 0.124)
    }
  }
  box(cap, 0, 2.54, 0, 3.12, 0.23, 3.22)
  box(bronze, 0, 2.72, 0, 1.85, 0.2, 2.1)
  shaft(bronze, point(0, 3.31, -0.27), point(0, 5.3, -0.04), 0.73, 0.42)
  oval(patina, 0, 4.94, 0.05, 0.56, 0.88, 0.36)
  oval(patina, 0, 6.09, 0, 0.29, 0.39, 0.33)
  oval(bronze, 0, 6.2, -0.1, 0.32, 0.33, 0.33)
  oval(patina, 0, 6.06, 0.32, 0.06, 0.08, 0.07)
  oval(bronze, 0, 5.92, -0.41, 0.15, 0.35, 0.13)
  shaft(patina, point(0, 5.46, 0), point(0, 5.87, 0), 0.31, 0.22)
  for (let i = 0; i < 5; i++) oval(bronze, 0.08, 4.75 + 0.15 * i, 0.39, 0.04, 0.04, 0.036)
  for (const side of [-1, 1]) {
    shaft(patina, point(side * 0.35, 2.8, side * 0.14), point(side * 0.27, 4.3, 0.12), 0.16, 0.26)
    oval(bronze, side * 0.35, 2.89, 0.11 + side * 0.14, 0.19, 0.14, 0.36)
    const elbow = point(side * 0.7, 4.81, 0.22)
    shaft(bronze, point(side * 0.45, 5.39, 0), elbow, 0.21, 0.17)
    shaft(patina, elbow, point(side > 0 ? 0.92 : -0.19, 4.66, 0.63), 0.16, 0.13)
  }
  shaft(bronze, point(0.92, 4.73, 0.63), point(1.1, 2.8, 0.71), 0.06)
}

function plaque(scene) {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 384
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#263f39'
  ctx.fillRect(0, 0, 512, 384)
  ctx.fillStyle = ctx.strokeStyle = '#dbc088'
  ctx.lineWidth = 4
  ctx.strokeRect(15, 15, 482, 354)
  ctx.textAlign = 'center'
  ctx.font = 'bold 50px serif'
  ctx.fillText('GEORGE', 256, 135)
  ctx.fillText('WASHINGTON', 256, 202)
  ctx.fillRect(176, 234, 160, 2)
  ctx.font = '36px serif'
  ctx.fillText('1732 – 1799', 256, 295)
  const map = new THREE.CanvasTexture(canvas)
  map.colorSpace = THREE.SRGBColorSpace
  const face = new THREE.Mesh(new THREE.PlaneGeometry(1.59, 1.16), new THREE.MeshLambertMaterial({ map }))
  face.rotation.y = -0.094
  face.position.set(-11.5, heightAt(-11.5,137)+1.52, 137)
  face.translateZ(1.49)
  scene.add(face)
}

function pond({ oval, shaft }) {
  for (const [x, z, radius] of [[1, 0, 0.59], [0, 0.1, 0.84], [-0.5, 0.8, 0.61], [2, 1, 0.52]]) {
    oval(0x867c64, x, 0.03, z, radius, 0.45 * radius, radius * 0.8)
    for (let i = 0; i < 5; i++) {
      const a = i * 2.36
      const u = x + Math.cos(a) * radius, v = z + Math.sin(a) * radius
      shaft(0x667539, point(u, 0, v), point(u + Math.cos(a) * 0.15, 0.4 + i * 0.11, v), 0.027, 0.01)
    }
  }
  for (const [x, y, z] of [[0, 0.42, 0.12], [1, 0.33, -0.1], [-1, 0.035, -1.5]]) {
    oval(0x445933, x, y, z, 0.15, 0.11, 0.21)
    oval(0x7f893c, x, y + 0.05, z + 0.22, 0.064, 0.051, 0.082)
    for (const offset of [-0.135, 0.135]) {
      oval(0x68753c, x + offset, y - 0.039, z + 0.08, 0.059, 0.043, 0.087)
    }
  }
}

function littlefield({ add, box, oval, shaft }) {
  // Two stepped shelves around the sculptural plinth and a tapering prow.
  for (let i=0; i<2; i++) {
    const basin=new THREE.CylinderGeometry(1,1,.29,40)
    add(basin.scale(8.7-1.7*i,1,3.5-i*.54).translate(0,.48+i*.28,-4.62),cap)
    add(new THREE.CylinderGeometry(1,1,.036,40).scale(8.5-i*1.7,1,3.26-i*.54)
      .translate(0,.64+i*.28,-4.62),0x579f9e)
  }
  for (let i=0;i<8;i++){
    const hull=new THREE.CylinderGeometry(1,1,.27,10)
    add(hull.scale(.9+i*.12,1,1.75+i*.145).translate(0,1.07+i*.25,-4.8+i*.09),i===7?patina:bronze)
  }
  for(const s of [-1,1]){
    const x=s*1.94
    oval(patina,x,2.94,-4.35,.41,.74,.39,.19)
    oval(bronze,x,3.84,-4.23,.26,.33,.29)
    shaft(bronze,point(x,3.25,-4.33),point(s*2.9,2.81,-3.83),.2,.13)
    shaft(patina,point(x,3.27,-4.31),point(s*1.32,4.08,-4.91),.18,.1)
    shaft(bronze,point(x,2.56,-4.36),point(x+s*.31,1.11,-4),.38,.29)
  }
  // Coppini's winged figure and three bronze sea horses face 21st Street.
  box(stone, 0, 1.29, -7, 18, 2.6, 1.5)
  box(cap, 0, 2.73, -7, 18.6, 0.28, 1.74)
  for (const side of [-1, 1]) {
    box(stone, side * 8.7, 1.55, -7, 1.97, 3.12, 2.21)
    box(cap, side * 8.7, 3.26, -7, 2.24, 0.3, 2.42)
    box(bronze, side * 5.4, 1.59, -6.21, 3.37, 1.44, 0.09)
    for (let i = 0; i < 7; i++) {
      shaft(patina, point(0, 3.4, -5.1), point(side * (2.1 + i * 0.17), 4 + i * 0.52, -6), 0.33, 0.13)
    }
    shaft(bronze, point(0, 4.65, -5), point(side * 1.36, 5, -4.39), 0.21, 0.14)
  }
  shaft(bronze, point(0, 0.23, -5), point(0, 3.06, -5), 1.18, 2)
  shaft(patina, point(0, 2.64, -5), point(0, 4.9, -4.92), 0.86, 0.4)
  oval(bronze, 0, 5.44, -4.91, 0.42, 0.53, 0.38)
  for (const n of [-1, 0, 1]) {
    const x = n * 3.17, z = -1.6 - Math.abs(n) * 1.54
    oval(bronze, x, 1.22, z, 0.84, 1.19, 1.78, -0.52)
    shaft(patina, point(x, 1.62, z + 0.4), point(x, 3.23, z + 1.05), 0.83, 0.57)
    oval(bronze, x, 3.46, z + 1.27, 0.51, 0.61, 0.89)
    oval(patina, x, 3.19, z + 1.87, 0.42, 0.42, 0.62, 0.53)
    for (const side of [-1, 1]) {
      oval(0x152f2e, x + side * 0.404, 3.61, z + 1.72, 0.091, 0.094, 0.102)
      oval(0x254034, x + side * 0.192, 3.22, z + 2.31, 0.087, 0.083, 0.074)
      shaft(patina, point(x + side * 0.25, 3.97, z + 1.07), point(x + side * 0.36, 4.46, z + 1.1), 0.16, 0.02)
      const joint = point(x + side * 0.88, 1.73, z + 1.92)
      shaft(bronze, point(x + side * 0.63, 1.88, z + 0.59), joint, 0.28, 0.19)
      shaft(patina, joint, point(x + side * 0.93, 0.74, z + 1.69), 0.16, 0.22)
    }
  }
  for (let i = -10; i <= 10; i++) {
    const angle = i * Math.PI / 16
    const dx = Math.sin(angle), dz = Math.cos(angle)
    const arc = new THREE.QuadraticBezierCurve3(point(12 * dx, 0.43, 7.7 * dz),
      point(9 * dx, 4.8, 5.5 * dz), point(6.5 * dx, 0.42, 3.9 * dz))
    add(new THREE.TubeGeometry(arc, 12, 0.061, 5), 0xb4f4fa)
    oval(0xd3fbff, 6.5 * dx, 0.45, 3.9 * dz, 0.36, 0.12, 0.25)
  }
}

// Group long, narrow features along the creek. An all-campus bounding
// sphere would keep every stone and railing in almost every camera view.
function creekBatches(scene, geometry, instances, groups) {
  const material = new THREE.MeshLambertMaterial({flatShading:true})
  const cells = new Map()
  for(const item of instances){
    const p=item[0].elements
    const key=Math.floor(p[12]/135)+64*Math.floor(p[14]/135)
    if(!cells.has(key))cells.set(key,[])
    cells.get(key).push(item)
  }
  for(const cell of cells.values()){
    const mesh = new THREE.InstancedMesh(geometry,material,cell.length)
    cell.forEach(([matrix,tint],i)=>{
      mesh.setMatrixAt(i,matrix)
      mesh.setColorAt(i,new THREE.Color(tint))
    })
    mesh.computeBoundingBox()
    mesh.receiveShadow=true
    scene.add(mesh)
    groups.push(mesh)
  }
}

// The graded walking surface crosses the cut. Give it a slab edge and
// a pair of metal handrails wherever a mapped footbridge spans the water.
function bridgeDecks(scene, data, groups) {
  const pieces=[]
  for(const {points,tags} of data.lines) {
    if(tags.bridge!=='yes' || !tags.highway)continue
    const walk=['footway','path','pedestrian','cycleway'].includes(tags.highway)
    const width=roadWidth(tags)
    for(let i=1;i<points.length;i++){
      const [x,z]=points[i-1], [u,v]=points[i]
      const dx=u-x, dz=v-z, length=Math.hypot(dx,dz)
      if(!length)continue
      const count=Math.ceil(length/2.4)
      const span=length/count
      const at=(t,s=0)=>[x+(dx*t-dz*s)/length, z+(dz*t+dx*s)/length]
      for(let j=0;j<count;j++){
        const mid=span*(j+.5)
        const [a,b]=at(mid)
        if(heightAt(a,b)-bedAt(a,b)<.15)continue
        function member(offset,y,h,w,d,color) {
          const [px,pz]=at(mid,offset)
          const slope=(heightAt(...at(mid+w/2,offset))-heightAt(...at(mid-w/2,offset)))/w
          const m=new THREE.Matrix4().makeRotationY(-Math.atan2(dz,dx))
          m.elements[1]=slope
          m.scale(new THREE.Vector3(w,h,d)).setPosition(px,heightAt(px,pz)+y,pz)
          pieces.push([m,color])
        }
        member(0,-.25,.47,span+.04,walk?width+.24:width+4.1,0xa39684)
        if(!walk)continue
        for(const side of [-width/2,width/2]){
          member(side,.113,.17,span+.02,.21,0xcdbc9f)
          member(side,.62,1.04,.084,.084,0x37413e)
          for(const y of [.49,.79,1.12])member(side,y,.067,span+.02,.078,0x43504d)
        }
      }
    }
  }
  creekBatches(scene, new THREE.BoxGeometry(), pieces, groups)
}

function riverside(scene, data) {
  const groups=[]
  bridgeDecks(scene,data,groups)
  const rocks = []
  for (const channel of data.areas.filter(isChannel)) {
    const ring=channel.rings[0]
    for (let i=0; i<ring.length; i++) {
      const [px,pz]=ring[i], [u,v]=ring[(i+1)%ring.length]
      const count=Math.ceil(Math.hypot(px-u,pz-v)/2)
      for (let j=0; j<count; j++) {
        const x=px+(u-px)*j/count, z=pz+(v-pz)*j/count
        if (z < -775 || z > 1050 || heightAt(x,z)>waterAt(x,z)) continue
        const a=17*i+3*j
        const r=.38+.22*Math.cos(137*a)
        const matrix=new THREE.Matrix4().makeRotationY(a)
        matrix.scale(new THREE.Vector3(r*1.6,r*.86,r))
        matrix.setPosition(x+Math.sin(a),waterAt(x,z)-r*.21,z+Math.cos(a))
        rocks.push([matrix,[0x918678,0xb8a685,0x827c65][rocks.length%3]])
      }
    }
  }
  creekBatches(scene, new THREE.DodecahedronGeometry(1), rocks, groups)
  return pos=>{
    for(const mesh of groups)mesh.visible=mesh.boundingBox.distanceToPoint(pos)<145
  }
}

// Treads lie just above the continuous support plane used by the hooves.
function terraces(scene) {
  const parts=[]
  function flight({start,end,high,low,width},west,offset=0){
    const n=Math.max(2,Math.round(Math.abs(high-low)/.155))
    const depth=(end-start)/n
    const direction=west?Math.PI/2:0
    function slab(t,u,y,w,h,d){
      const x=west?-t:1.75-.094*t
      const z=west?43-.085*t:t
      const box=new THREE.BoxGeometry(w,h,d).rotateY(-direction)
      parts.push(box.translate(west?x:x+u,y,z+(west?u:0)))
    }
    for(let i=0;i<n;i++){
      const t=start+depth*(i+.5)
      const top=high+(low-high)*i/n+.068
      slab(t,offset,top-.21,width,.42,depth+.015)
      // Solid cheek walls, with stepped coping.
      for(const sign of [-1,1]){
        const side=offset+sign*(width/2+.25)
        slab(t,side,top-.14,.49,1.12,depth+.04)
        slab(t,side,top+.47,.61,.12,depth+.05)
      }
    }
    // Exposed ends of the upper terrace beyond the broad central stair.
    if(!west && !offset)for(const sign of [-1,1]){
      const h=high-low+.64
      slab(start+.07,sign*(width/2+6.6),high+.26-h/2,12.7,h,.72)
      slab(start+.07,sign*(width/2+6.6),high+.31,12.85,.14,.81)
    }
  }
  for(const f of southFlights.slice(0,2))flight(f,false)
  for(const offset of [-20.6,20.6])flight(southFlights[2],false,offset)
  for(const f of westFlights)flight(f,true)
  const steps=new THREE.Mesh(mergeGeometries(parts),new THREE.MeshLambertMaterial({color:0xddc5ab}))
  steps.castShadow=steps.receiveShadow=true
  scene.add(steps)
}

// Ballistic droplets run along the same arcs as the sculpted water jets.
function waterFeatures(scene,data,terrain){
  const pads=[]
  let seed=84
  const random=()=> (seed=seed*16807%2147483647)/2147483647
  const pond=data.areas.find(a=>a.tags.name==='Turtle Pond')
  if(pond) for(let i=0;i<22;i++){
    const cx=-40+random()*39, cz=-103+random()*30
    for(let j=0;j<16;j++){
      const x=cx+random()*4,z=cz+random()*4
      if(pointInPolygon(x,z,pond.rings))pads.push([x,z])
    }
  }
  const leaves=new THREE.InstancedMesh(new THREE.CircleGeometry(1,10,.14,5.98).rotateX(-Math.PI/2),
    new THREE.MeshLambertMaterial(),pads.length)
  pads.forEach(([x,z],i)=>{
    const r=.11+random()*.23
    leaves.setMatrixAt(i,new THREE.Matrix4().makeRotationY(i).scale(new THREE.Vector3(r,1,r))
      .setPosition(x,heightAt(x,z)+.018+random()*.009,z))
    leaves.setColorAt(i,new THREE.Color(i%2?0x557d3a:0x839644))
  })
  scene.add(leaves)
  const points=new THREE.BufferGeometry()
  const pos=new THREE.BufferAttribute(new Float32Array(21*23*3),3)
  points.setAttribute('position',pos)
  const spray=new THREE.Points(points,new THREE.PointsMaterial({size:.093,color:0xe8fbff,
    transparent:true,opacity:.78,depthWrite:false}))
  spray.position.set(-21.2,heightAt(-21.2,247),247)
  spray.rotation.y=-.094
  scene.add(spray)
  const pool=data.areas.find(a=>a.tags['@id']==='way/1134338535')
  if(pool)terrain.curb(close(pool.rings[0]),.65,0,.32,0xb6a586)
  const nozzles=new THREE.InstancedMesh(new THREE.CylinderGeometry(.032,.16,1,6),
    new THREE.MeshLambertMaterial({color:0xa1dadf}),15)
  scene.add(nozzles)
  const matrix=new THREE.Matrix4()
  return (elapsed,position)=>{
    spray.visible=Math.hypot(position.x+21,position.z-247)<135
    if(spray.visible){
      const dance=data.fountainBeat>elapsed
      spray.material.size=dance?.18:.093
      for(let i=0;i<pos.count;i++){
        const a=(Math.floor(i/23)-10)*Math.PI/16
        const t=(elapsed*.77+((i*37)%101)/101)%1
        const scatter=.013+.225*t*t
        pos.setXYZ(i,Math.sin(a)*(12-6*t+.5*t*t)+scatter*Math.cos(i),
          .435+(dance?25+10*Math.sin(a*4+elapsed*5):8.74)*t*(1-t)+scatter*Math.sin(i*3),
          Math.cos(a)*(7.7-4.4*t+.6*t*t)+scatter*Math.sin(i))
      }
      pos.needsUpdate=true
      if(!points.boundingSphere)points.computeBoundingSphere()
    }
    nozzles.visible=pool&&Math.hypot(position.x-946,position.z-128)<250
    if(nozzles.visible){
      for(let i=0;i<15;i++){
        const x=946+((i%5)-2)*3,z=128+(Math.floor(i/5)-1)*4
        const h=1.36+.28*Math.cos(i+elapsed*3)
        nozzles.setMatrixAt(i,matrix.makeScale(1,h,1).setPosition(x,heightAt(x,z)+h/2,z))
      }
      nozzles.instanceMatrix.needsUpdate=true
    }
  }
}

export function createGround(scene, data) {
  const first=data.era?.id==='1883'
  if(!first)terraces(scene)
  const banks=riverside(scene,data)
  const terrain = new Terrain()
  terrain.land()
  for (const feature of data.areas)if(feature.tags.name!=='Battle Oaks')area(terrain,feature)
  if(first){
    for(const {points,tags} of data.lines){
      const w=Number(tags.width)
      terrain.strip(points,w+.45,.001,'gravel',0xdbb382)
      terrain.strip(points,w,.004,'gravel',0xd5a673)
      for(const side of [-1,1])terrain.strip(points,w*.14,.008,'gravel',0xb68b61,side*w*.28)
    }
    const draw=terrain.build(scene)
    return (t,night,pos)=>{draw(t,night,pos);banks(pos)}
  }
  for (const { tags, points } of data.lines) {
    if (tags.leisure === 'track') terrain.strip(points, 1.28, 0.006, 'plain', 0xa54b38)
  }
  // Sparse cuts through the grass at walk junctions. Three nested tones
  // soften their edges into the lawn instead of drawing a paved shortcut.
  for(const [a,b] of [[[-30,152],[-20,142]],[[-4,142],[6,152]],[[-36,204],[-26,219]],[[-8,215],[1,204]]]){
    for(const [w,y,c] of [[1.43,.0011,0xf3ecd4],[.93,.0012,0xf9dda6],[.54,.0013,0xffcd92]])
      terrain.strip([a,b],w,y,'grass',c)
  }
  // Kiosk approaches share the ground batch and tuck beneath the walks.
  for(const {door,kiosk} of data.outdoorShops){
    if(!kiosk)continue
    const {x,z,nx,nz,width,apron}=door
    const at=d=>[x+nx*d,z+nz*d]
    terrain.strip([at(-kiosk.depth-.25),at(apron)],width+.66,.012,'pavers',0xf1d6ae)
  }
  createRoads(terrain, data.lines)
  mall(terrain)
  const lawn = data.areas.find(feature => feature.tags.name === 'South Mall')
  if (lawn) mallGrass(scene, lawn.rings)
  sculpture(scene, -11.5, 137, washington)
  plaque(scene)
  sculpture(scene, -21.2, 247, littlefield)
  sculpture(scene, -5.5, -76.8, pond)
  const water=waterFeatures(scene,data,terrain)
  // The library forecourt and the broad travertine podium are distinct from asphalt walks.
  if(data.era?.id!=='1969')terrain.polygon([[[161,362],[180,364],[177,400],[158,399]]],.019,'granite',0xefe2d0)
  terrain.polygon([[[951,-18],[1009,-4],[990,71],[932,56]]],.019,'granite',0xf8f3eb)
  for(let j=-6;j<=6;j++)for(let i=-8;i<=7;i++){
    const paving = (u,v) => [973+.968*u-.251*v,23+.251*u+.968*v]
    const x=6*i,z=6*j
    if(Math.abs(x)<18&&Math.abs(z)<30)continue
    terrain.polygon([[paving(x,z),paving(x+6,z),paving(x+6,z+6),paving(x,z+6)]],.022,'granite',0xf2e8da)
    terrain.polygon([[paving(x,z),paving(x+5.1,z),paving(x+5.1,z+5.1),paving(x,z+5.1)]],.025,'granite',0xb5b2a6)
  }
  const draw=terrain.build(scene)
  return (elapsed,night,pos)=>{
    draw(elapsed,night,pos)
    banks(pos)
    water(elapsed,pos)
  }
}
