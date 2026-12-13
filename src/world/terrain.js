import * as THREE from 'three'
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

function terrainMaterial(time) {
  const surfaces = textureArray()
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

export class Terrain {
  constructor() {
    this.batches = new Map()
    this.color = new THREE.Color()
  }

  // Adjacent layers are only millimeters apart. Draw them in height order
  // with depth testing against buildings, but no writes between layers.
  batch([x, z], y) {
    const cell = y < 0.014 ? 'base' : [Math.round(x / 240), Math.round(z / 240)].join(',')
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
      batch.positions.push(x, batch.y, z)
      batch.colors.push(r, g, b)
      batch.uvs.push((x * cos + z * sin) / repeat, (z * cos - x * sin) / repeat, layer)
    }
    return start
  }

  polygon(rings, y, texture, tint = 0xffffff) {
    const contours = rings.map(ring => ring.map(([x, z]) => new THREE.Vector2(x, z)))
    const faces = THREE.ShapeUtils.triangulateShape(contours[0], contours.slice(1))
    const batch = this.batch(rings[0][0], y)
    const start = this.vertices(batch, rings.flat(), texture, tint)
    for (const [a, b, c] of faces) batch.indices.push(start + c, start + b, start + a)
  }

  strip(points, width, y, texture, tint = 0xffffff, offset = 0) {
    if (points.length < 2) return
    const batch = this.batch(points[0], y)
    const pairs = edges(points, offset - width / 2, offset + width / 2)
    const start = this.vertices(batch, pairs.flat(), texture, tint)
    for (let i = 0; i < pairs.length - 1; i++) {
      const a = start + i * 2
      batch.indices.push(a, a + 1, a + 2, a + 2, a + 1, a + 3)
    }
  }

  curb(points, width, offset, height = 0.15, color = 0xd6cbb7) {
    this.strip(points, width, height, 'plain', color, offset)
    const batch = this.batch(points[0], height)
    const pairs = edges(points, offset - width / 2, offset + width / 2)
    for (const side of [0, 1]) {
      const start = batch.positions.length / 3
      for (const pair of pairs) {
        const position = batch.positions.length
        this.vertices(batch, [pair[side], pair[side]], 'plain', color)
        batch.positions[position + 1] = 0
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
    const cells = new Map()
    for (const batch of [...this.batches.values()].sort((a, b) => a.y - b.y)) {
      // Keep paint and curbs separate so they can be dropped at distance.
      const detail = batch.y >= 0.04 || batch.y === 0.026
      const key = batch.cell + (detail ? ':detail' : ':base')
      if (!cells.has(key)) cells.set(key, { parts: [], base: batch.cell === 'base', detail })
      const geometry = new THREE.BufferGeometry()
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(batch.positions, 3))
      geometry.setAttribute('color', new THREE.Float32BufferAttribute(batch.colors, 3))
      geometry.setAttribute('surfaceUV', new THREE.Float32BufferAttribute(batch.uvs, 3))
      geometry.setIndex(batch.indices)
      cells.get(key).parts.push(geometry)
    }
    this.batches.clear()
    const chunks = []
    for (const { parts, base, detail } of cells.values()) {
      const geometry = parts.length === 1 ? parts[0] : mergeGeometries(parts)
      geometry.computeVertexNormals()
      geometry.computeBoundingBox()
      geometry.computeBoundingSphere()
      const mesh = new THREE.Mesh(geometry, material)
      mesh.renderOrder = base ? 10 : detail ? 12 : 11
      mesh.receiveShadow = true
      scene.add(mesh)
      if (!base) chunks.push({ mesh, range: detail ? 210 : 525 })
    }
    return (elapsed, night, position) => {
      time.value = elapsed
      if (!position) return
      for (const { mesh, range } of chunks) {
        mesh.visible = mesh.geometry.boundingBox.distanceToPoint(position) < range
      }
    }
  }
}
