import {quality} from '../core/quality.js'
import * as THREE from 'three'
import { bedAt, heightAt, waterAt } from './elevation.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// A texture array lets walks, planting beds, streets and their markings share
// a draw call without bleeding across atlas cells at oblique viewing angles.
const SIZE = 512
const textures = {
  plain: { repeat: 1, base: '#ffffff', grain: 0 },
  grass: { repeat: 9, base: '#92af55', grain: 28 },
  asphalt: { repeat: 5, base: '#555965', grain: 23 },
  concrete: { repeat: 6, base: '#cec8bb', grain: 15 },
  granite: { repeat: 5.6, base: '#ddc6ae', grain: 21 },
  pavers: { repeat: 2.8, base: '#bb7a5c', grain: 18 },
  gravel: { repeat: 3, base: '#c4ae8b', grain: 48 },
  mall: { repeat: 4, base: '#c28264', grain: 26 },
  tactile: { repeat: 1, base: '#b96d37', grain: 9 },
  water: { repeat: 7, base: '#419fa4', grain: 5 },
}
const textureIndex = Object.keys(textures)
const campusAngle = 0.094
const cos = Math.cos(campusAngle)
const sin = Math.sin(campusAngle)

function paving(ctx, random, columns, rows, bond) {
  const w = SIZE / columns
  const h = SIZE / rows
  const joint = bond ? 2 : 1.4
  for (let row = 0; row < rows; row++) {
    for (let column = -1; column < columns; column++) {
      const x = (column + (bond && row % 2 ? 0.5 : 0)) * w
      const y = row * h
      const variations = bond ? ['#6e321518', '#fffde320'] : ['#6e32150a', '#fffde313']
      ctx.fillStyle = variations[Math.floor(random() * variations.length)]
      ctx.fillRect(x, y, w, h)
      ctx.fillStyle = '#5b493c88'
      ctx.fillRect(x, y, w, joint)
      ctx.fillRect(x, y, joint, h)
      ctx.fillStyle = '#fff8db9c'
      ctx.fillRect(x + joint, y + joint, w - joint, joint)
      ctx.fillRect(x + joint, y + joint, joint, h - joint)
    }
  }
}

function textureArray() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = SIZE
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  const pixels = new Uint8Array(SIZE * SIZE * 4 * textureIndex.length)
  let seed = 1883
  const random = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296
  for (const [layer, name] of textureIndex.entries()) {
    const { base, grain } = textures[name]
    ctx.fillStyle = base
    ctx.fillRect(0, 0, SIZE, SIZE)
    if (name === 'grass') {
      for (let i = 0; i < 14000; i++) {
        const x = random() * SIZE
        const y = random() * SIZE
        ctx.strokeStyle = i % 2 ? '#45642f50' : '#f6e68352'
        ctx.beginPath()
        ctx.moveTo(x, y)
        ctx.lineTo(x + random() * 5 - 2, y - 2 - random() * 4)
        ctx.stroke()
      }
      const shading = ctx.createLinearGradient(0, 0, SIZE, 0)
      for (const [t, opacity] of [[0,'0e'],[0.02,'1c'],[0.48,'1c'],[0.52,'00'],[0.98,'00'],[1,'0e']]) {
        shading.addColorStop(t, '#3e6822' + opacity)
      }
      ctx.fillStyle = shading
      ctx.fillRect(0, 0, SIZE, SIZE)
    }
    if (name === 'asphalt' || name === 'grass') {
      // Layering low-frequency staining over the fine aggregate keeps both
      // close and grazing views legible. Wrap marks at the texture edges.
      for(let i=0;i<210;i++){
        const px=random()*SIZE,py=random()*SIZE,r=6+random()*74
        for(const a of [-SIZE,0,SIZE]) for(const b of [-SIZE,0,SIZE]){
          const x=px+a,y=py+b
          if(x+r<0||x-r>SIZE||y+r<0||y-r>SIZE)continue
          const g=ctx.createRadialGradient(x,y,0,x,y,r)
          g.addColorStop(0,i%2?'#24180f13':'#fff7c512')
          g.addColorStop(1,'#52472d00')
          ctx.fillStyle=g
          ctx.fillRect(x-r,y-r,2*r,2*r)
        }
      }
    }
    if(name==='asphalt'){
      for(let j=0;j<5;j++){
        let x=random()*SIZE,y=random()*SIZE
        ctx.beginPath()
        ctx.moveTo(x,y)
        for(let k=0;k<12;k++)ctx.lineTo(x+=random()*9-4,y+=random()*11)
        ctx.strokeStyle='#24222655'
        ctx.lineWidth=1
        ctx.stroke()
      }
    }
    if(name==='tactile'){
      for(let i=0;i<16;i++)for(let j=0;j<16;j++){
        ctx.fillStyle='#7c452a';ctx.fillRect(i*32,j*32,17,17)
        ctx.fillStyle='#efb476';ctx.fillRect(i*32,j*32,14,12)
      }
    }
    if(name==='mall'){
      paving(ctx,random,16,32,true)
      for(let i=0;i<32;i++) for(let j=-1;j<16;j++){
        const x=32*j+(i%2)*16
        ctx.fillStyle=['#67301f32','#f4bc8340','#e9b48d5c','#58332833'][Math.floor(random()*4)]
        ctx.fillRect(x+1,i*16+1,30,14)
      }
    }
    if (name === 'granite') paving(ctx, random, 4, 5, false)
    if (name === 'concrete') paving(ctx, random, 3, 3, false)
    if (name === 'pavers') paving(ctx, random, 8, 16, true)
    if (name === 'water') {
      for (let i = 0; i < 380; i++) {
        ctx.fillStyle = i % 2 ? '#18526240' : '#ddf8fa54'
        ctx.beginPath()
        ctx.ellipse(random() * SIZE, random() * SIZE, 4 + random() * 16, 1.5, -0.08, 0, Math.PI * 2)
        ctx.fill()
      }
    }
    const image = ctx.getImageData(0, 0, SIZE, SIZE).data
    for (let i = 0; i < image.length && grain; i += 4) {
      const delta = grain * (random() - 0.5)
      image[i] += delta
      image[i + 1] += delta
      image[i + 2] += delta
    }
    pixels.set(image, layer * image.length)
  }
  const texture = new THREE.DataArrayTexture(pixels, SIZE, SIZE, textureIndex.length)
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping
  texture.colorSpace = THREE.SRGBColorSpace
  texture.minFilter = THREE.LinearMipmapLinearFilter
  texture.magFilter = THREE.LinearFilter
  texture.generateMipmaps = true
  texture.anisotropy = 4
  texture.needsUpdate = true
  return texture
}

let texturesByLayer
function terrainMaterial(time) {
  const surfaces = texturesByLayer ??= textureArray()
  const material = new THREE.MeshLambertMaterial({ vertexColors: true, depthWrite: false })
  material.onBeforeCompile = shader => {
    shader.uniforms.surfaces = { value: surfaces }
    shader.uniforms.seconds = time
    shader.vertexShader = `
      attribute vec3 surfaceUV;
      varying vec3 vSurfaceUV;
    ` + shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      vSurfaceUV = surfaceUV;
    `)
    shader.fragmentShader = `
      varying vec3 vSurfaceUV;
      uniform highp sampler2DArray surfaces;
      uniform float seconds;
    ` + shader.fragmentShader.replace('#include <map_fragment>', `
      vec3 coord = vSurfaceUV;
      if (coord.z > ${textureIndex.indexOf('water') - 0.5}) {
        coord.y += 0.04 * seconds;
        coord.x += sin(coord.y * 30.0 + seconds) * 0.012;
      }
      diffuseColor *= texture(surfaces, coord);
      if(coord.z>.5 && coord.z<1.5){
        float wash=sin(coord.x*1.27+sin(coord.y*1.9))*cos(coord.y*1.32);
        diffuseColor.rgb*=1.+.145*wash;
      }
    `)
  }
  return material
}

// Offset both edges at the same miter so the outside of a bend never opens
// up. Limit the miter for switchbacks and short turning circles.
function edges(points, left, right) {
  let prevX = 0
  let prevZ = 0
  return points.map(([x, z], i) => {
    const next = points[i + 1]
    const length = next ? Math.hypot(next[0] - x, next[1] - z) : 0
    const nx = length ? (z - next[1]) / length : prevX
    const nz = length ? (next[0] - x) / length : prevZ
    const scale = Math.max(0.55, 1 + nx * prevX + nz * prevZ)
    const mx = (prevX + nx) / scale
    const mz = (prevZ + nz) / scale
    prevX = nx
    prevZ = nz
    return [[x + left * mx, z + left * mz], [x + right * mx, z + right * mz]]
  })
}

// More samples along the terraces and the creek than on ordinary streets.
// All edges use the same spacing rule, so shared polygon edges stay welded.
function span(x, z) {
  if (Math.abs(x + 0.094*z) < 60 && z > 25 && z < 260) return 1.4
  if(x<0 && x>-222 && z>0 && z<60)return 1.6
  if (x > 325 && x < 585) return 3
  return 5
}

function drapePairs(points, left, right) {
  const pairs = edges(points, left, right)
  const result = [pairs[0]]
  for (let i = 1; i < pairs.length; i++) {
    const [a,b] = pairs[i-1], [c,d] = pairs[i]
    const step = Math.min(span(...a), span(...c), span((a[0]+c[0])/2,(a[1]+c[1])/2))
    const n = Math.ceil(Math.hypot(c[0]-a[0], c[1]-a[1]) / step)
    for (let k = 1; k < n; k++) {
      const t = k/n
      result.push([[a[0]+(c[0]-a[0])*t,a[1]+(c[1]-a[1])*t],
        [b[0]+(d[0]-b[0])*t,b[1]+(d[1]-b[1])*t]])
    }
    result.push(pairs[i])
  }
  return result
}

export class Terrain {
  constructor() {
    this.batches = new Map()
    this.color = new THREE.Color()
  }

  // Adjacent layers are only millimeters apart. Draw them in height order
  // with depth testing against buildings, but no writes between layers.
  batch([x, z], y) {
    const cell = [Math.round(x / 240), Math.round(z / 240)].join(',') + (y < .014 ? ':landscape' : '')
    const key = cell + ':' + y
    if (!this.batches.has(key)) {
      this.batches.set(key, { cell, y, positions: [], colors: [], uvs: [], indices: [] })
    }
    return this.batches.get(key)
  }

  vertices(batch, points, texture, tint) {
    const layer = textureIndex.indexOf(texture)
    const repeat = textures[texture].repeat
    const { r, g, b } = this.color.set(tint)
    const start = batch.positions.length / 3
    for (const [x, z] of points) {
      const h = batch.channel ? waterAt(x,z) : batch.bed ? bedAt(x,z) : heightAt(x,z)
      batch.positions.push(x, h + batch.y, z)
      batch.colors.push(r, g, b)
      batch.uvs.push((x * cos + z * sin) / repeat, (z * cos - x * sin) / repeat, layer)
    }
    return start
  }

  // The foundation of the map writes depth. It follows the creek bed under
  // bridges. Adjacent chunks agree on every edge via separable grid spacing.
  land() {
    const axis = (origin, spacing) => {
      const n = 240 / spacing
      return Array.from({length:n+1}, (_,i) => origin + spacing*i)
    }
    for (let x = -1200; x < 1920; x += 240) {
      const xs = axis(x, x >= -480 && x < 1200 ? 5 : 12)
      for (let z = -1200; z < 1920; z += 240) {
        const zs = axis(z, z === 0 ? 2 : z>=-720 && z<1200 ? 5 : 12)
        const batch = {bed:true, y:-0.16, positions:[], colors:[], uvs:[], indices:[]}
        this.batches.set('land'+x+','+z, batch)
        for (const v of zs) this.vertices(batch, xs.map(u => [u,v]), 'grass', 0xeef4cd)
        for (let j = 1; j < zs.length; j++) {
          for (let i = 1; i < xs.length; i++) {
            const d = i + j*xs.length, b = d - xs.length
            batch.indices.push(b-1,d-1,b,b,d-1,d)
          }
        }
      }
    }
  }

  polygon(rings, y, texture, tint = 0xffffff, channel = false) {
    const contours = rings.map(ring => ring.map(([x, z]) => new THREE.Vector2(x, z)))
    const faces = THREE.ShapeUtils.triangulateShape(contours[0], contours.slice(1))
    const batch = this.batch(rings[0][0], y)
    batch.channel = channel
    const points = rings.flat()
    const start = this.vertices(batch, points, texture, tint)
    const splits = new Map()
    function length2(a,b) {
      return (points[a][0]-points[b][0])**2 + (points[a][1]-points[b][1])**2
    }
    const triangle = (a,b,c) => {
      const ab = length2(a,b), bc = length2(b,c), ca = length2(c,a)
      if (bc > ab && bc >= ca) [a,b,c] = [b,c,a]
      else if (ca > ab) [a,b,c] = [c,a,b]
      const x = (points[a][0]+points[b][0])/2
      const z = (points[a][1]+points[b][1])/2
      const edge = Math.max(ab,bc,ca)
      // Avoid excessive tessellation of long, narrow grass strips.
      const limit = channel ? 10 : span(x,z) * (texture === 'grass' && edge > 16 ? 1.6 : 1)
      // The mapped lawns include many long thin triangles. Only split
      // short edges when their chords depart from the actual surface.
      const offset=start*3+1
      const chord=(batch.positions[offset+a*3]+batch.positions[offset+b*3])*.5
      const flat=edge<18*18 && Math.abs((channel?waterAt(x,z):heightAt(x,z))+y-chord)<.035
      if (edge <= limit*limit || flat) {
        batch.indices.push(start+a,start+b,start+c)
        return
      }
      const key = Math.min(a,b)*1e7 + Math.max(a,b)
      let mid = splits.get(key)
      if (mid === undefined) {
        mid = points.length
        points.push([x,z])
        this.vertices(batch, [[x,z]], texture, tint)
        splits.set(key,mid)
      }
      triangle(a,mid,c)
      triangle(mid,b,c)
    }
    for (const [a, b, c] of faces) triangle(c,b,a)
  }

  strip(points, width, y, texture, tint = 0xffffff, offset = 0) {
    if (points.length < 2) return
    const batch = this.batch(points[0], y)
    const pairs = drapePairs(points, offset - width / 2, offset + width / 2)
    const start = this.vertices(batch, pairs.flat(), texture, tint)
    for (let i = 0; i < pairs.length - 1; i++) {
      const a = start + i * 2
      batch.indices.push(a, a + 1, a + 2, a + 2, a + 1, a + 3)
    }
  }

  curb(points, width, offset, height = 0.15, color = 0xd6cbb7) {
    this.strip(points, width, height, 'plain', color, offset)
    const batch = this.batch(points[0], height)
    const pairs = drapePairs(points, offset - width / 2, offset + width / 2)
    for (const side of [0, 1]) {
      const start = batch.positions.length / 3
      for (const pair of pairs) {
        const position = batch.positions.length
        this.vertices(batch, [pair[side], pair[side]], 'plain', color)
        batch.positions[position + 1] -= height + 0.08
      }
      for (let i = 0; i < pairs.length - 1; i++) {
        const a = start + i * 2
        if (side) batch.indices.push(a, a + 2, a + 1, a + 2, a + 3, a + 1)
        else batch.indices.push(a, a + 1, a + 2, a + 2, a + 1, a + 3)
      }
    }
  }

  build(scene) {
    const time = { value: 0 }
    const material = terrainMaterial(time)
    const bedMaterial = material.clone()
    bedMaterial.onBeforeCompile = material.onBeforeCompile
    bedMaterial.depthWrite = true
    const cells = new Map()
    for (const batch of [...this.batches.values()].sort((a, b) => a.y - b.y)) {
      // Keep paint and curbs separate so they can be dropped at distance.
      const detail = batch.y >= 0.04 || batch.y === 0.026
      const key = batch.bed ? batch : batch.cell + (detail ? ':detail' : ':base')
      if (!cells.has(key)) cells.set(key, { parts: [], base: batch.cell?.endsWith(':landscape'), detail, bed: batch.bed })
      const geometry = new THREE.BufferGeometry()
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(batch.positions, 3))
      geometry.setAttribute('color', new THREE.Float32BufferAttribute(batch.colors, 3))
      geometry.setAttribute('surfaceUV', new THREE.Float32BufferAttribute(batch.uvs, 3))
      geometry.setIndex(batch.indices)
      cells.get(key).parts.push(geometry)
    }
    this.batches.clear()
    const chunks = []
    for (const { parts, base, detail, bed } of cells.values()) {
      const geometry = parts.length === 1 ? parts[0] : mergeGeometries(parts)
      geometry.computeVertexNormals()
      geometry.computeBoundingBox()
      geometry.computeBoundingSphere()
      const mesh = new THREE.Mesh(geometry, bed ? bedMaterial : material)
      mesh.renderOrder = bed ? 9 : base ? 10 : detail ? 12 : 11
      mesh.receiveShadow = true
      scene.add(mesh)
      chunks.push({mesh, bed, range:base?390:detail?130:355})
    }
    return (elapsed, night, position) => {
      time.value = elapsed
      if (!position) return
      for (const { mesh, range, bed } of chunks) {
        const limit = bed ? quality.range+180 : range*quality.detail
        mesh.visible = mesh.geometry.boundingBox.distanceToPoint(position) < limit
      }
    }
  }
}
