import * as THREE from 'three'
import { quality } from '../core/quality.js'
import { heightAt } from './elevation.js'
import { bounds, closestPoint, pointInPolygon, roadWidth } from '../core/geo.js'
import { Masonry, block, frame } from './masonry.js'
import { canvasTexture } from './towerKit.js'

const iron = '#293633', brass = '#c89244'
const local = frame(0, 0, 0, 1)
const globeHeight = 5.2

function placements(data) {
  const records = []
  const buildings = data.buildings.map(b => ({ ...bounds(b.rings[0]), ...b }))
  const roads = data.lines.filter(({ tags }) => tags.highway && tags.name !== 'South Mall')
    .map(({ points, tags }) => ({ points, radius: roadWidth(tags) / 2, ...bounds(points) }))
  function place(kind, x, z, yaw) {
    const bench = kind === 'bench'
    const radius = bench ? 1.1 : 0.5
    function nearby(b, r) {
      return x >= b.left - r && x <= b.right + r && z >= b.top - r && z <= b.bottom + r
    }
    function close(a, b, r) {
      const [px, pz] = closestPoint(x, z, a, b)
      return (px - x) ** 2 + (pz - z) ** 2 < r * r
    }
    if (data.trees.some(([tx, tz]) => (tx - x) ** 2 + (tz - z) ** 2 < (bench ? 5 : 12))) return
    if (records.some(p => (p.x - x) ** 2 + (p.z - z) ** 2 < 6.25)) return
    for (const road of roads) {
      const r = radius + road.radius
      if (!nearby(road, r)) continue
      if (road.points.some((p, i) => i > 0 && close(road.points[i-1], p, r))) return
    }
    for (const b of buildings) {
      if (!nearby(b, 8)) continue
      if (pointInPolygon(x, z, b.rings)) return
      if (b.rings.some(ring => ring.some((p, i) => close(ring.at(i-1), p, radius + 0.35)))) return
      for (const door of b.doors) {
        const { x: dx, z: dz, nx, nz } = door
        if (close([dx,dz], [dx + 4*nx, dz + 4*nz], radius + 1.7)) return
        if (!door.main) continue
        // Leave room on the right for the freestanding building sign.
        const sign = u => [dx + 2.3*nx + u*nz, dz + 2.3*nz - u*nx]
        if (close(sign(1.4), sign(4.5), radius + 0.2)) return
      }
    }
    const y = heightAt(x, z)
    const matrix = new THREE.Matrix4().makeRotationY(yaw).setPosition(x, y, z)
    // Posts stay vertical. The light footprint and bench feet follow the slope.
    const contact = bench ? matrix : matrix.clone()
    const d = bench ? .84 : 2
    const dx = (heightAt(x + d, z) - heightAt(x - d, z)) / (2*d)
    const dz = (heightAt(x, z + d) - heightAt(x, z - d)) / (2*d)
    const e = contact.elements
    e[1] = dx * e[0] + dz * e[2]
    e[9] = dx * e[8] + dz * e[10]
    records.push({ kind, x, y, z, matrix, contact })
  }

  // Sample the two 5.4 m wide walks and the long edges of Main Mall at
  // matching north/south stations. The lawn between them stays open.
  function along(points, stations, offset) {
    for (const z of stations) {
      for (let i = 1; i < points.length; i++) {
        const [x1, z1] = points[i-1], [x2, z2] = points[i]
        if (Math.min(z1, z2) > z || Math.max(z1, z2) <= z) continue
        const slope = (x2 - x1) / (z2 - z1)
        const x = x1 + (z - z1) * slope
        const side = Math.sign(x)
        const angle = Math.atan(slope)
        const edge = x - side * offset
        place('lamp', edge, z, angle + (side > 0 ? Math.PI : 0))
        place('bench', edge - slope * 4, z - 4, angle + side * Math.PI / 2)
        break
      }
    }
  }
  for (const { points, tags } of data.lines) {
    if (tags.name === 'South Mall' && tags.highway === 'footway') {
      along(points, [135, 155, 179, 205], 3.22)
    }
  }
  // Speedway pairs repeat across OSM segment boundaries at the same station.
  for(const {tags,points} of data.lines) {
    if(tags.name!=='Speedway'||tags.highway!=='pedestrian')continue
    for(let i=1;i<points.length;i++){
      const [ax,az]=points[i-1],[bx,bz]=points[i]
      for(let z=32*Math.ceil((Math.min(az,bz)-6)/32)+6;z<Math.max(az,bz);z+=32){
        const x=ax+(z-az)*(bx-ax)/(bz-az)
        for(const s of [-1,1]){
          place('lamp',x+s*6.52,z,s>0?Math.PI+.09:.09)
          place('bench',x+s*7.43-.43,z+4.8,-s*Math.PI/2-.09)
        }
      }
    }
  }
  const mall = data.areas.find(area => area.tags.name === 'Main Mall')
  if (mall) {
    const ring = mall.rings[0]
    ring.forEach((p, i) => {
      const other = ring.at(i - 1)
      if (Math.abs(p[1] - other[1]) > 25) along([other, p], [72, 93], 0.6)
    })
  }

  for (const b of data.buildings) {
    if (!b.name || !b.landmark || ['capitol', 'mai', 'stadiumWing', 'petal'].includes(b.landmark)) continue
    const {x, z, nx, nz} = b.doors.find(d => d.main)
    const at = frame(x, z, nx, nz)
    const yaw = Math.atan2(nx, nz)
    for (const offset of [-5.9, 5.9]) {
      const [px, , pz] = at(offset, 0, 2.5)
      place('lamp', px, pz, yaw + (offset > 0 ? Math.PI : 0))
    }
    const [px, , pz] = at(-8.9, 0, 2.1)
    place('bench', px, pz, yaw)
  }
  return records
}

function lamppost(material) {
  const batch = new Masonry()
  // Cast-iron pedestal, shaft, collar and flared cup, turned as one piece.
  const profile = [
    [0, .29], [.15, .29], [.19, .225], [.26, .225, brass], [.31, .19],
    [.78, .16], [.88, .174], [.94, .18, brass], [1.08, .098],
    [4.3, .071], [4.36, .105], [4.43, .105, brass], [4.61, .087],
    [4.79, .19], [4.84, .19, brass], [4.91, .22], [4.93, 0],
  ]
  for (let i = 1; i < profile.length; i++) {
    const [y0, r0] = profile[i-1], [y1, r1, tint] = profile[i]
    for (let j = 0; j < 12; j++) {
      const vertex = (k, y, r) => [r * Math.cos(k*Math.PI/6), y, r * Math.sin(k*Math.PI/6)]
      batch.face([vertex(j,y0,r0), vertex(j,y1,r1), vertex(j+1,y1,r1), vertex(j+1,y0,r0)], tint || iron)
    }
  }
  for (const y of [2.11, 4.39]) {
    block(batch, local, .68, y, 0, 1.41, .055, .056, iron)
    block(batch, local, 1.38, y, 0, .09, .09, .09, brass)
  }
  return batch.mesh(material)
}

function bench(material) {
  const batch = new Masonry()
  // Oiled slats, two iron side frames, armrests and a small dedication plate.
  const wood = ['#90502e', '#a9673b', '#a46034']
  for (let i = 0; i < 5; i++) {
    block(batch, local, 0, .493, .21 - .105*i, 2.02, .061, .095, wood[i%3])
    block(batch, local, 0, .59 + .09*i, -.23 - .018*i, 2.02, .081, .055, wood[(i+1)%3])
  }
  block(batch, local, 0, .866, -.245, .34, .083, .015, brass)
  for (const x of [-.84, .84]) {
    for (const z of [-.22, .22]) {
      block(batch, local, x, .225, z, .066, .45, .068, iron)
      block(batch, local, x, .057, z, .134, .114, .125, iron)
    }
    block(batch, local, x, .423, 0, .074, .078, .58, iron)
    block(batch, local, x, .70, -.333, .066, .602, .069, iron)
    block(batch, local, x, .57, .21, .055, .30, .066, iron)
    block(batch, local, x, .728, -.048, .082, .05, .612, iron)
  }
  return batch.mesh(material)
}

function banner() {
  const map = canvasTexture(256, 512, ctx => {
    const fold = ctx.createLinearGradient(0, 0, 256, 0)
    for (const [stop, color] of [[0,'#ad390a'], [.33,'#da560b'], [.6,'#ba3d07'], [1,'#d25610']]) {
      fold.addColorStop(stop, color)
    }
    ctx.fillStyle = fold
    ctx.fillRect(0, 0, 256, 512)
    ctx.fillStyle = '#fff4d9'
    ctx.fillRect(0, 12, 256, 7)
    ctx.fillRect(0, 493, 256, 7)
    // Match the timepiece on the start screen.
    ctx.translate(128,0)
    ctx.strokeStyle=ctx.fillStyle
    ctx.lineWidth=9
    ctx.lineCap='round'
    ctx.stroke(new Path2D('M-44 42H44M-44 144H44M-31 42Q-31 73 0 93Q31 113 31 144M31 42Q31 73 0 93Q-31 113 -31 144'))
    ctx.fill(new Path2D('M-20 134L0 113L20 134ZM-20 62H20L0 82Z'))
    ctx.textAlign = 'center'
    ctx.font = 'bold 84px Georgia, serif'
    for (const [i, letter] of [...'TEXAS'].entries()) ctx.fillText(letter, 0, 221 + 64*i)
  })
  // Both faces are readable from the adjacent walk. The reverse uses the
  // same artwork, with its u axis flipped to follow the viewing direction.
  const batch = new Masonry()
  const point = (u, y) => [.14 + 1.16*u, y, .048 * Math.sin(2*Math.PI*u)]
  for (let i = 0; i < 8; i++) {
    const a = i / 8, b = (i+1) / 8
    for (const [u, v] of [[a,b], [1-a,1-b]]) {
      batch.face([point(u,2.11), point(v,2.11), point(v,4.39), point(u,4.39)],
        '#ffffff', 0, [a,0, b,0, b,1, a,1])
    }
  }
  return batch.mesh(new THREE.MeshLambertMaterial({map, emissiveMap: map, emissive: '#ffffff'}))
}

// Perch the blond squirrel on a planter cap, in the same geometry batch.
function squirrel(batch,at) {
  const fur=0xffefcd,shade=0xe0bc84,dark=0x30271e
  const part=(x,y,z,w,h,d,color=fur)=>block(batch,at,x,y+.555,z+.54,w,h,d,color)
  for(const side of [-1,1]){
    part(0,.03,side*.072,.19,.06,.061,shade)
    part(.115,.21,side*.071,.1,.047,.036)
    part(.085,.46,side*.057,.044,.087,.048,shade)
    part(.158,.381,side*.08,.027,.033,.019,dark)
  }
  part(-.038,.144,0,.232,.23,.17)
  part(.038,.254,0,.142,.153,.143)
  part(.124,.36,0,.175,.135,.164)
  part(.222,.34,0,.051,.044,.062,shade)
  part(.252,.354,0,.023,.025,.03,dark)
  part(.179,.216,0,.073,.09,.085,0x955029)
  for(const [x,y,w] of [[-.17,.095,.116],[-.255,.159,.16],[-.3,.25,.17],
    [-.315,.342,.18],[-.284,.443,.19],[-.225,.521,.18],[-.134,.55,.116]]){
    part(x,y,0,w,.135,.148)
  }
}

// Low limestone retaining walls with a cap course and inset soil beds.
function planters(scene,data) {
  const batch=new Masonry()
  for(const [x,z,width,yaw] of [
    [-26,65,8,-.09],[18,69,8,-.09],[-29,108,8,-.09],[11,111,8,-.09],
    [-17,139,4,-.09],[-6,140,4,-.09],[169,373,11,1.49],[168,395,10,1.49],
    [188,218,5,1.48],[204,217,5,1.48],[190,183,7,1.48],[208,179,7,1.48],
  ]){
    const at=frame(x,z,Math.sin(yaw),Math.cos(yaw))
    batch.level=heightAt(x,z)
    block(batch,at,0,.12,0,width,.69,1.18,'#af936e')
    block(batch,at,0,.49,0,width+.12,.13,1.32,'#f2deba')
    block(batch,at,0,.57,0,width-.4,.07,.91,'#63402d')
    if(data.era.id==='today'&&x===-29&&z===108)squirrel(batch,at)
    for(let u=-width/2+.39;u<width/2-.28;u+=.38){
      const [px,,pz]=at(u,0)
      data.furniture.push({x:px,z:pz})
      data.beds.push({x:px,z:pz,y:batch.level+.59})
    }
  }
  const model=batch.mesh(new THREE.MeshLambertMaterial({vertexColors:true}))
  scene.add(model)
}

function seating(material){
  const m=new Masonry(),wood='#9c6845'
  block(m,local,0,.38,0,.095,.78,.095,iron)
  block(m,local,0,.045,0,.46,.09,.46,iron)
  for(let i=-2;i<=2;i++)block(m,local,0,.78,i*.153,.8,.068,.143,wood)
  for(const side of [-1,1]){
    block(m,local,side*.71,.455,0,.42,.08,.46,wood)
    for(const z of [-.18,.18]){
      for(const x of [.55,.88])block(m,local,side*x,.21,z,.032,.53,.032,iron)
      block(m,local,side*.9,.7,z,.034,.55,.034,iron)
    }
    for(const y of [.77,.91])block(m,local,side*.9,y,0,.05,.106,.45,wood)
  }
  return m.mesh(material)
}

function bikeDock(material){
  const m=new Masonry()
  for(const x of [-1.3,-.65,0,.65,1.3]){
    for(const z of [-.39,.39]){
      block(m,local,x,.38,z,.062,.94,.062,iron)
      block(m,local,x,.72,z,.068,.092,.068,brass)
    }
    block(m,local,x,.85,0,.062,.062,.84,iron)
  }
  return m.mesh(material)
}

function shopFixtures(data,records,collision){
  if(!data.shops.length)return
  const roads=data.lines.filter(l=>['primary','secondary','tertiary','residential','service'].includes(l.tags.highway))
  function road(x,z){
    return roads.some(l=>l.points.some((p,i)=>{
      if(!i)return false
      const [u,v]=closestPoint(x,z,l.points[i-1],p)
      return Math.hypot(x-u,z-v)<roadWidth(l.tags)*.5+1
    }))
  }
  for(const shop of data.shops){
    const {x,z,nx,nz,width}=shop.door
    const at=frame(x,z,nx,nz)
    const insert=(kind,u,v)=>{
      const [a,,b]=at(u,0,v)
      if(collision.blocked(a,b,.94)||road(a,b)||records.some(p=>Math.hypot(a-p.x,b-p.z)<1.85))return
      const y=heightAt(a,b)
      records.push({kind,x:a,y,z:b,matrix:new THREE.Matrix4().makeRotationY(Math.atan2(nx,nz)).setPosition(a,y,b)})
    }
    if(shop.type==='rack')insert('rack',0,.96)
    if((shop.type==='store'||shop.type==='stall')&&['cafe','ice_cream','bakery','pastry'].includes(shop.category)){
      if(shop.type==='stall')insert('cafe',width/2+1.16,1.16)
      if(width>=5.1)insert('cafe',width/2-1.04,1.55)
      if(width>=8)insert('cafe',1.04-width/2,1.55)
    }
  }
}
export function createFurniture(scene, data, collision) {
  const records = placements(data)
  shopFixtures(data,records,collision)
  data.furniture = records.map(({x, z}) => ({x, z}))
  data.beds=[]
  planters(scene,data)
  function instances(template, casts = true, capacity = records.length) {
    const mesh = new THREE.InstancedMesh(template.geometry, template.material, capacity)
    mesh.frustumCulled = false
    mesh.castShadow = mesh.receiveShadow = casts
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    scene.add(mesh)
    return mesh
  }
  const material = new THREE.MeshLambertMaterial({vertexColors: true})
  const posts = instances(lamppost(material))
  const benches = instances(bench(material))
  // Only a handful of shop fixtures can be active. Give each kind one
  // small buffer and update its bounds for the visible instances.
  const capacity=kind=>records.filter(p=>p.kind===kind).length
  const tables = instances(seating(material),false,capacity('cafe'))
  const racks = instances(bikeDock(material),false,capacity('rack'))
  tables.frustumCulled=racks.frustumCulled=true
  tables.name='Cafe tables'
  racks.name='Rental racks'
  const flags = instances(banner())
  const globes = instances(new THREE.Mesh(
    new THREE.SphereGeometry(.345, 14, 8).translate(0, globeHeight, 0),
    new THREE.MeshLambertMaterial({color: '#ffeac0', emissive: '#ffd689'}),
  ), false)

  // Simulate night illumination with two soft additive quads per post,
  // avoiding a separate dynamic light and shadow map for every globe.
  const falloff = canvasTexture(128, 128, ctx => {
    const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
    gradient.addColorStop(0, '#fff2bf')
    gradient.addColorStop(.3, '#ffb75583')
    gradient.addColorStop(1, '#f4983400')
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, 128, 128)
  })
  function glow(geometry) {
    const mat = new THREE.MeshBasicMaterial({
      map: falloff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
    })
    return instances(new THREE.Mesh(geometry, mat), false)
  }
  const pools = glow(new THREE.PlaneGeometry(12, 12).rotateX(-Math.PI/2).translate(0, .087, 0))
  const halos = glow(new THREE.PlaneGeometry(2.8, 2.8))
  const billboard = new THREE.Matrix4()
  const batches = [posts, benches, flags, globes, pools, halos, tables, racks]

  return (camera, night) => {
    flags.material.emissiveIntensity = .09 + night * .2
    globes.material.emissiveIntensity = .1 + 1.7 * night
    pools.material.opacity = .61 * night
    halos.material.opacity = .76 * night
    const eye = camera.position
    for (const mesh of batches) mesh.count = 0
    billboard.makeRotationFromQuaternion(camera.quaternion)
    for (const {kind, x, y, z, matrix, contact} of records) {
      const range = (x - eye.x) ** 2 + (z - eye.z) ** 2
      if (range > 175 ** 2 || range < .9) continue
      if (kind==='cafe'||kind==='rack'){
        const mesh=kind==='rack'?racks:tables
        if(range<(80*quality.detail)**2)mesh.setMatrixAt(mesh.count++,matrix)
        continue
      }
      if (kind === 'bench') {
        if (range < 76 ** 2) benches.setMatrixAt(benches.count++, matrix)
        continue
      }
      posts.setMatrixAt(posts.count++, matrix)
      flags.setMatrixAt(flags.count++, matrix)
      globes.setMatrixAt(globes.count++, matrix)
      if (night < .01) continue
      if (range < 90 ** 2) pools.setMatrixAt(pools.count++, contact)
      billboard.setPosition(x, y + globeHeight, z)
      halos.setMatrixAt(halos.count++, billboard)
    }
    for (const mesh of batches) {
      mesh.visible = mesh.count > 0
      if (mesh.visible) {
        if (mesh.frustumCulled) mesh.computeBoundingSphere()
        mesh.instanceMatrix.needsUpdate = true
      }
    }
  }
}
