import {quality} from '../core/quality.js'
import * as THREE from 'three'
import {flowerBeds,hedgeRows} from './beds.js'
import { heightAt } from './elevation.js'
import { bounds, closestPoint, pointInPolygon, roadWidth } from '../core/geo.js'

const tau = Math.PI * 2
const species = {
  oak: { width: 1.04, height: .93, arms: 7, bark: '#786653', leaf: '#71924c' },
  elm: { width: .69, height: 1.36, arms: 7, bark: '#7a5c48', leaf: '#99b944' },
  myrtle: { width: .48, height: .57, arms: 5, bark: '#b58362', leaf: '#67973d' },
}

function randomSource(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

// The same leaf silhouettes cut holes in the crown and in its sun shadow.
function paintTexture(size, draw, width = size) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = size
  draw(canvas.getContext('2d'))
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

function leafMap() {
  const random = randomSource(422)
  return paintTexture(512, ctx => {
    for (let i = 0; i < 116; i++) {
      const angle = i * 2.4
      const radius = Math.sqrt(random()) * (163 + random() * 34)
      const x = 256 + Math.cos(angle) * radius
      const y = 256 + Math.sin(angle) * radius
      for (let j = 0; j < 18; j++) {
        const direction = random() * tau
        const spread = Math.sqrt(random()) * 40
        const shade = Math.floor(181 + random() * 74)
        ctx.fillStyle = 'rgb(' + shade + ',' + shade + ',' + shade + ')'
        ctx.beginPath()
        ctx.ellipse(x + spread * Math.cos(direction), y + spread * Math.sin(direction),
          8 + random() * 10, 3 + random() * 5, direction, 0, tau)
        ctx.fill()
      }
    }
    // Use the right half of the atlas for fine irregular bark striations.
    ctx.fillStyle = '#efe8e4'
    ctx.fillRect(512, 0, 512, 512)
    for (let i = 0; i < 3200; i++) {
      const x = 520 + random() * 506, y = random() * 550
      const span = 2 + random() * 108
      ctx.strokeStyle = random() < .3 ? '#ffffff73' : '#302d2842'
      ctx.lineWidth = 1 + 5 * random()
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.lineTo(x + random() * 14 - 7, y - span * .7)
      ctx.lineTo(x, y - span)
      ctx.stroke()
    }
  }, 1024)
}

function shadeMap() {
  return paintTexture(128, ctx => {
    const shade = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
    shade.addColorStop(0, '#261c10ef')
    shade.addColorStop(.12, '#432513be')
    shade.addColorStop(.16, '#301d0b60')
    shade.addColorStop(.52, '#17150740')
    shade.addColorStop(1, '#0e170300')
    ctx.fillStyle = shade
    ctx.fillRect(0, 0, 128, 128)
  })
}

// Build one shared, indexed mesh per species and distance. Twisted tapered
// limbs, layered leaf sprays and roots all use the same local coordinates.
function treeGeometry(kind, detail, isShrub = false, variant=0) {
  const { bark, leaf, width, height } = species[kind]
  const live=kind==='oak'
  const arms=species[kind].arms+variant%3
  const random = randomSource(arms * 47 + variant * 12313)
  const bend=live ? (random()-.5)*1.36 : 0
  const lean=live ? (random()-.5)*1.14 : 0
  const position = [], normal = [], color = [], uv = [], index = []

  function vertex(p, n, c, u, v) {
    position.push(p.x, p.y, p.z)
    normal.push(n.x, n.y, n.z)
    color.push(c.r, c.g, c.b)
    uv.push(u, v)
  }

  function join(a, b, c, d) {
    index.push(a, b, c, a, c, d)
  }

  const wood = new THREE.Color(bark)
  function limb(nodes, sides) {
    const points = nodes.map(([x, y, z]) => new THREE.Vector3(x, y, z))
    let tangent = new THREE.Vector3(1, 0, 0)
    points.forEach((point, i) => {
      const axis = (points[i + 1] || point).clone().sub(points[i - 1] || point).normalize()
      const binormal = axis.clone().cross(tangent).normalize()
      tangent = binormal.clone().cross(axis)
      const start = position.length / 3
      for (let j = 0; j < sides; j++) {
        const a = tau * j / sides
        const direction = tangent.clone().multiplyScalar(Math.cos(a)).addScaledVector(binormal, Math.sin(a))
        const radius = nodes[i][3] * (1 + .084 * Math.sin(13 * j + i))
        const light = (.78 + .21 * Math.cos(j * 73)) * Math.min(1, .52 + .5 * point.y)
        vertex(point.clone().addScaledVector(direction, radius), direction, wood.clone().multiplyScalar(light),
          .54 + (j % 2) * .4, .04 + (i % 2) * .92)
        if (i > 0) {
          const current = start + j, next = start + (j + 1) % sides
          join(current - sides, next - sides, next, current)
        }
      }
    })
  }

  // Bend normals over the crown to give the layered leaves a shared lighting
  // gradient. The card planes themselves have no visible hard edges.
  function spray(x, y, z, w, h, yaw, tilt, tint) {
    const start = position.length / 3
    const center = new THREE.Vector3(x, y, z)
    const right = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw))
    const up = new THREE.Vector3(-Math.sin(yaw) * Math.sin(tilt), Math.cos(tilt), -Math.cos(yaw) * Math.sin(tilt))
    for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
      const side = right.clone().multiplyScalar(2 * u - 1)
      const p = center.clone().addScaledVector(side, w).addScaledVector(up, h * (2 * v - 1))
      const n = new THREE.Vector3(x * .09, .5 + (v - .5) * .9, z * .09).addScaledVector(side, .44).normalize()
      const albedo = tint.clone().multiplyScalar(v ? 1.35 : .46)
      vertex(p, n, albedo, u * .495, v)
    }
    join(start, start + 1, start + 2, start + 3)
  }

  let clusterCount = 0
  function crown(x, y, z, radius) {
    // Separate random sequence keeps the boughs identical across LODs.
    const sample = randomSource(++clusterCount * 133 + variant*911)
    const angle = sample() * tau
    const tint = new THREE.Color(leaf).multiplyScalar(.6 + (y - 5) * .133 + sample() * .33)
    const depth = radius * (kind === 'elm' ? 1.11 : .71)
    spray(x, y, z, radius * 1.15, depth, angle, .28, tint)
    spray(x, y, z, radius * 1.12, depth, angle + Math.PI / 2, -.3, tint)
    const layers = [0, 2, 7][detail]
    for (let j = 0; j < layers; j++) {
      const a = j * 2.4 + angle
      const rim = radius * (.45 + sample() * .26)
      const offset = (sample() - .5) * depth
      const petals = kind === 'myrtle' && j % 3 === 0
      const shade = petals ? new THREE.Color('#f27893') : tint.clone().multiplyScalar(1 + offset * .41)
      const size = petals ? .47 : .42 + sample() * .33
      const tilt = (sample() - .5) * 1.65
      spray(x + rim * Math.sin(a), y + offset + (petals ? .8 : 0), z + rim * Math.cos(a),
        radius * size, depth * size, a, tilt, shade)
    }
  }

  const fork = kind === 'myrtle' ? .9 : 1.62+.17*variant
  const thickness = kind === 'oak' ? .49 : .37
  if (isShrub) {
    crown(0, 7.4, 0, 4.4)
  } else if (detail) {
    limb([[0, -.21, 0, thickness * 1.62], [bend*.18, .46, lean*.34, thickness*1.12],
      [bend*.37, fork * .69, lean*.83, thickness * .99], [bend, fork, lean, thickness*1.07],
      [bend*1.63, 3.8, lean+.25, .32], [bend*.7, 5.3, lean+.61, .23],
      [1.6*bend, 7.82, lean, .045]], detail === 2 ? 11 : 5)
  } else limb([[0, 0, 0, thickness], [0, 7, .3, .2]], 4)

  for (let i = 0; !isShrub && i < arms; i++) {
    const a = i * tau / arms + .49 * random()
    const point = (r, y, angle, radius) => [r * Math.cos(angle), y, r * Math.sin(angle), radius]
    const reach = live ? 3.5+random()*3.34+.42*Math.sin(a*2+variant) : 3.25+random()*2.55
    const elevation = live ? 5.5+random()*2.7-.27*(reach-4) : 5.65+random()*2.6
    const swing = (random()-.5)*.86
    const elbow = point(1.28 + random() * 1.12, fork+.84+random()*1.1, a + swing, .215)
    const joint = point(reach * .72, elevation - 1.63, a - .16, .119)
    const tip = point(reach, elevation, a, .03)
    const secondary = point(reach * .77, elevation + 1.05, a + .54, .035)
    if (detail) {
      const low=point(reach*.56,elbow[1]+.22*Math.cos(i+variant),a+swing*.27,.17)
      const trunk=[bend,fork+.31*Math.sin(i),lean,.275]
      limb(detail===2?[trunk,elbow,low,joint,tip]:[trunk,elbow,joint,tip],detail===2?6:3)
    }
    if (detail === 2) {
      limb([elbow, point(2.96, elevation - 1, a + .45, .105), secondary], 5)
      limb([joint, point(reach + .06, elevation - 1, a - .25, .06),
        point(reach + .46, elevation, a - .14, .012)], 4)
      const length = 1.1 + Math.cos(i * 14) * .48
      limb([[0, .57, 0, .24], point(.64, .15, a, .19), point(length, -.09, a + .36, .04)], 5)
    }
    crown(tip[0], tip[1], tip[2], 1.9 + random() * .75)
    crown(secondary[0], secondary[1], secondary[2], 2.13)
  }
  if (!isShrub) crown(bend, 7.92+lean, lean, 3.32)
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3))
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3))
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(color, 3))
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  geometry.setIndex(index)
  geometry.scale(width, height, width)
  return geometry
}

// Local clearance tests keep generated saplings off roads, walks and steps,
// out of buildings and water, and away from existing mapped trees.
function plantings(data) {
  const random = randomSource(2605)
  const cells = new Map()
  const cell = value => Math.floor(value / 18)
  const cellKey = (column, row) => column + 1000 * row
  function reserve(box, margin, check) {
    for (let x = cell(box.left - margin); x <= cell(box.right + margin); x++) {
      for (let z = cell(box.top - margin); z <= cell(box.bottom + margin); z++) {
        const key = cellKey(x, z)
        if (!cells.has(key)) cells.set(key, [])
        cells.get(key).push(check)
      }
    }
  }
  function avoidSegment(a, b, distance, path=false) {
    const check = (x,z) => {
      const [px, pz] = closestPoint(x, z, a, b)
      return (x - px) ** 2 + (z - pz) ** 2 < distance * distance
    }
    check.path=path
    reserve(bounds([a,b]),distance,check)
  }
  for (const {rings} of data.buildings) {
    reserve(bounds(rings[0]), 0, (x, z) => pointInPolygon(x, z, rings))
    for (const ring of rings) {
      ring.forEach((p, i) => avoidSegment(p, ring[(i + 1) % ring.length], 2.7))
    }
  }
  for (const {tags, rings} of data.areas) {
    if (tags.natural === 'water' || tags.highway || tags.amenity === 'parking' ||
      ['stadium', 'pitch', 'swimming_pool', 'track'].includes(tags.leisure)) {
      reserve(bounds(rings[0]), 0, (x, z) => pointInPolygon(x, z, rings))
    }
  }
  for (const {points, tags} of data.lines) {
    if (!tags.highway) continue
    const distance = roadWidth(tags) * .5 + .85
    for (let i = 1; i < points.length; i++) avoidSegment(points[i - 1], points[i], distance,true)
  }
  for (const {x, z} of data.furniture ?? []) {
    reserve({left: x, top: z, right: x, bottom: z}, 2.5,
      (px, pz) => (px - x) ** 2 + (pz - z) ** 2 < 2.5 ** 2)
  }

  const records = []
  function plant(x, z, mappedHeight) {
    // Frame the long view across the South Mall with mature spreading oaks.
    const mall = Math.abs(x + z * .096) < 40 && z > 50 && z < 225
    const roll = random()
    const kind = mall || roll < .69 ? 'oak' : roll < .9 ? 'elm' : 'myrtle'
    let size = mappedHeight ? mappedHeight / (species[kind].height * 11) : .72 + random() * .46
    if (mall) size = .97 + random() * .24
    // Keep mapped trees, trimming the clearance next to the formal walks.
    const axis=Math.abs(x+.096*z)
    const bellmont = x>522 && x<537 && z>202 && z<317
    const clearance=mall?Math.max(.6,Math.min(1,axis/19)):bellmont?.76:1
    const width = size * (.9 + random() * .28)*clearance
    const tint = new THREE.Color(.76 + random() * .7, .84 + random() * .32, .74 + random() * .46)
    const matrix = new THREE.Matrix4().makeRotationY(random() * tau)
    matrix.scale(new THREE.Vector3(width, size, width)).setPosition(x, heightAt(x, z), z)
    const variant=kind==='oak' ? Math.abs(Math.floor(x*7+z*13))%5 : 0
    records.push({x, z, kind, matrix, tint,variant})
    const spacing = 8 * (kind === 'myrtle' ? .68 : 1) * size
    reserve({left: x, top: z, right: x, bottom: z}, spacing,
      (px, pz) => (px - x) ** 2 + (pz - z) ** 2 < spacing * spacing)
  }
  function fill(x, z) {
    if (z > 20 && z < 257 && Math.abs(x + z * .096) < 28) return
    // Gaps in supplemental planting frame Bellmont and the west loggia.
    if(x>510 && x<549 && z>198 && z<321)return
    if(x>-218 && x<-180 && z>-96 && z<-15)return
    const checks = cells.get(cellKey(cell(x), cell(z)))
    if (!checks?.some(blocks => blocks(x, z))) plant(x, z)
  }
  for (const [x, z, height] of data.trees) plant(x, z, height)

  for (const {rings, tags} of data.areas) {
    if (tags.water === 'river' || tags.water === 'stream') {
      const bank = rings[0]
      for (let i=0; i<bank.length; i+=2) {
        const [x,z] = bank[i], [u,v] = bank[(i+1)%bank.length]
        const d = Math.hypot(u-x,v-z) || 1
        for (const side of [-7,7]) fill(x+side*(z-v)/d,z+side*(u-x)/d)
      }
    }
    const bed = tags.natural === 'shrubbery' || tags.landuse === 'flowerbed'
    const wooded = tags.natural === 'wood'
    if (!bed && !wooded && tags.landuse !== 'grass' && !['park', 'garden'].includes(tags.leisure)) continue
    const {left, right, top, bottom} = bounds(rings[0])
    const spacing = bed ? 1.1 : wooded ? 8 : 13
    for (let col = left; col < right; col += spacing) {
      for (let row = top; row < bottom; row += spacing) {
        const x = col + spacing * random(), z = row + spacing * random()
        if (!pointInPolygon(x, z, rings)) continue
        if (bed) {
          const matrix = new THREE.Matrix4().makeRotationY(random() * tau)
          matrix.scale(new THREE.Vector3(.27, .16 + random() * .06, .27)).setPosition(x, heightAt(x, z) - .4, z)
          const tint = new THREE.Color(tags.landuse === 'flowerbed' ? '#fff0fb' : '#86b75a')
          records.push({x, z, kind: 'shrub', matrix, tint})
        } else fill(x, z)
      }
    }
  }

  const streets = new Set(['primary', 'secondary', 'tertiary', 'residential', 'living_street', 'unclassified'])
  for (const {points, tags} of data.lines) {
    if (!streets.has(tags.highway) || tags.bridge || tags.tunnel) continue
    const offset = roadWidth(tags) * .5 + 3.8
    for (let i = 1; i < points.length; i++) {
      const [ax, az] = points[i - 1], [bx, bz] = points[i]
      const length = Math.hypot(bx - ax, bz - az)
      const ux = (bx - ax) / length, uz = (bz - az) / length
      for (const side of [-offset, offset]) {
        for (let s = 6 + random() * 9; s < length - 3; s += 15 + random() * 9) {
          fill(ax + s * ux - side * uz, az + s * uz + side * ux)
        }
      }
    }
  }
  const paved=(x,z)=>cells.get(cellKey(cell(x),cell(z)))?.some(f=>f.path && f(x,z))
  hedgeRows(data,records,paved,random)
  return records
}

export function createVegetation(scene, data, playerPosition, collision) {
  const records = plantings(data)
  collision.indexTrunks(records)
  const blooms=flowerBeds(scene,data.beds)
  const foliage = new THREE.MeshLambertMaterial({
    map: leafMap(), vertexColors: true, side: THREE.DoubleSide, alphaTest: .43,
  })
  const wind = {value: 0}
  const steer = {value: playerPosition}
  foliage.onBeforeCompile = shader => {
    shader.uniforms.breeze = wind
    shader.uniforms.steer = steer
    // Fade a whole tree as its trunk crosses the chase arm. Keep the ground
    // shadow continuous, even when the camera passes through the trunk.
    shader.fragmentShader = 'varying float coverage;\n' + shader.fragmentShader.replace('#include <alphatest_fragment>', `
      #include <alphatest_fragment>
      if (coverage < 1.) {
        float noise = fract(52.982 * fract(dot(gl_FragCoord.xy, vec2(.0671, .00584))));
        if (noise >= coverage) discard;
      }
    `)
    // Undo the darkening of leaf edges from transparent texels in mipmaps.
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `
      #include <map_fragment>
      diffuseColor.rgb /= max(.4, sampledDiffuseColor.a);
    `)
    shader.vertexShader = 'uniform float breeze; uniform vec3 steer; varying float coverage;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      vec2 arm = steer.xz - cameraPosition.xz;
      vec2 trunk = instanceMatrix[3].xz - cameraPosition.xz;
      float t = clamp(dot(trunk, arm) / max(.01, dot(arm, arm)), 0., 1.);
      float altitude = mix(cameraPosition.y, steer.y + 1., t) - instanceMatrix[3].y;
      float clearance = 1.45 + 5.8 * smoothstep(2.3, 5.5, altitude);
      coverage = smoothstep(clearance, clearance + .78, length(trunk - arm * t));
      float phase = dot(instanceMatrix[3].xz, vec2(.21, .29)) + position.x * .32;
      transformed.x += sin(breeze + phase) * .065 * smoothstep(2.5, 11.0, position.y);
    `)
  }
  const batches = []
  function instanceGroup(geometry, material, capacity, shadow) {
    const group = new THREE.InstancedMesh(geometry, material, capacity)
    group.castShadow = shadow
    group.receiveShadow = material === foliage
    group.frustumCulled = false
    group.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    group.count = 0
    scene.add(group)
    batches.push(group)
    return group
  }
  const levels = {}
  for (const kind of Object.keys(species)) {
    const count = records.filter(record => record.kind === kind).length
    const variants=kind==='oak'?5:1
    levels[kind] = [0,1,2].map(detail =>
      Array.from({length:detail===0?1:variants},(_,variant)=>
        instanceGroup(treeGeometry(kind,detail,false,variant),foliage,count,detail===2)))
  }
  const shrubs = instanceGroup(treeGeometry('myrtle', 2, true), foliage,
    records.filter(record => record.kind === 'shrub').length, false)
  const shadow = instanceGroup(
    new THREE.PlaneGeometry(14, 14).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({map: shadeMap(), transparent: true, depthWrite: false}),
    records.length, false)
  const shadowMatrix = new THREE.Matrix4()
  const heading = new THREE.Vector3()
  const previousHeading = new THREE.Vector3()
  const previous = new THREE.Vector3(Infinity, 0, Infinity)
  let previousAspect, revision

  return (camera, night, elapsed) => {
    wind.value = elapsed * 1.7
    steer.value = playerPosition ?? camera.position
    camera.getWorldDirection(heading)
    if (camera.position.distanceToSquared(previous) < 9 && heading.dot(previousHeading) > .994 &&
      camera.aspect === previousAspect && revision===quality.revision) return
    revision=quality.revision
    blooms(camera.position)
    previous.copy(camera.position)
    previousHeading.copy(heading)
    previousAspect = camera.aspect

    // Keep the shadow-casting ring around the player. Beyond it reject trees
    // behind the camera before submitting the progressively lighter crowns.
    const overview = camera.userData.overview
    const halfAngle = Math.atan(Math.tan(camera.fov * Math.PI / 360) * camera.aspect)
    const limit = Math.cos(halfAngle + .3)
    for (const mesh of batches) mesh.count = 0
    for (const record of records) {
      const {x, z, matrix, tint, kind} = record
      const dx = x - previous.x, dz = z - previous.z
      const distance = Math.sqrt(dx * dx + dz * dz)
      if (!overview && distance > quality.trees) continue
      if (!overview && distance > 65 && dx * heading.x + dz * heading.z < distance * limit - 15) continue
      const shrub = kind === 'shrub'
      if (shrub && (overview || distance > 68*quality.detail)) continue
      const detail = overview ? 0 : distance < 53*quality.detail ? 2 : distance < 132*quality.detail ? 1 : 0
      const mesh = shrub ? shrubs : levels[kind][detail][detail?record.variant:0]
      mesh.setColorAt(mesh.count, tint)
      mesh.setMatrixAt(mesh.count++, matrix)
      if (!shrub && !overview && distance < 150) {
        shadowMatrix.copy(matrix).scale(new THREE.Vector3(species[kind].width, 1, species[kind].width))
        // Align the decal to a tangent across the crown and leave the trunk upright.
        const gx = (heightAt(x + 2, z) - heightAt(x - 2, z)) / 4
        const gz = (heightAt(x, z + 2) - heightAt(x, z - 2)) / 4
        const e = shadowMatrix.elements
        e[1] = gx * e[0] + gz * e[2]
        e[9] = gx * e[8] + gz * e[10]
        e[13] += .09
        shadow.setMatrixAt(shadow.count++, shadowMatrix)
      }
    }
    for (const mesh of batches) {
      mesh.visible=mesh.count>0
      if(!mesh.visible)continue
      mesh.instanceMatrix.clearUpdateRanges()
      mesh.instanceMatrix.addUpdateRange(0,mesh.count*16)
      mesh.instanceMatrix.needsUpdate = true
      if (mesh.instanceColor) {
        mesh.instanceColor.clearUpdateRanges()
        mesh.instanceColor.addUpdateRange(0,mesh.count*3)
        mesh.instanceColor.needsUpdate=true
      }
    }
  }
}
