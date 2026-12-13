import {
  BufferGeometry, Color, Float32BufferAttribute, Mesh, ShapeUtils, Vector2,
} from 'three'

const { cos, sin, hypot, atan2 } = Math
const white = 0xffffff
const color = new Color()

export function center(points) {
  const xs = points.map(p => p[0])
  const zs = points.map(p => p[1])
  return [(Math.max(...xs) + Math.min(...xs)) / 2, (Math.max(...zs) + Math.min(...zs)) / 2]
}

export function along([x, z], [endX, endZ], t) {
  return [x + (endX - x) * t, z + (endZ - z) * t]
}

// X follows the wall, Z points out of it. Clockwise rings (on a north-up
// map) are reversed so that horizontal labels face outwards on all sides.
export function outward(points) {
  let twiceArea = 0
  points.forEach(([x, z], i) => {
    const next = points[(i + 1) % points.length]
    twiceArea += x * next[1] - z * next[0]
  })
  return twiceArea < 0 ? points : [...points].reverse()
}

export function edges(ring, callback) {
  const points = outward(ring)
  points.forEach(([x, z], i) => {
    const [endX, endZ] = points[(i + 1) % points.length]
    const dx = endX - x
    const dz = endZ - z
    const length = hypot(dx, dz)
    if (length > .01) callback(x, z, atan2(dz, dx), length, i)
  })
}

export function offset(x, z, a, u, v) {
  return [x + cos(a) * u - sin(a) * v, z + sin(a) * u + cos(a) * v]
}

export function circle(r, count = 32, x = 0, z = 0) {
  return Array.from({ length: count }, (_, i) => {
    const angle = i / count * Math.PI * 2
    return [x + cos(angle) * r, z - sin(angle) * r]
  })
}

// A venue is described in its own surveyed frame. Build its vertex buffers
// directly so hundreds of columns, steps, window bands etc. share one draw.
export class VenueMesh {
  constructor(uv, x, z, angle = 0) {
    this.uv = uv
    this.x = x
    this.z = z
    this.angle = angle
    this.positions = []
    this.colors = []
    this.shell = []
    this.detail = []
    this.indices = this.shell
    this.coords = []
  }

  // Pack distant and near-only faces into the same buffer. At a distance
  // reducing the draw range drops mullions, petal perforations, flags, etc.
  closeUp(draw) {
    this.indices = this.detail
    draw()
    this.indices = this.shell
  }

  ring(building, index = 0) {
    return building.rings[index].map(([x, z]) => offset(0, 0, -this.angle, x - this.x, z - this.z))
  }

  quad(a, b, c, d, tint = white, tile = 'blank') {
    const [left, bottom, right, top] = this.uv[tile]
    const i = this.positions.length / 3
    this.positions.push(...a, ...b, ...c, ...d)
    this.indices.push(i, i + 1, i + 2, i, i + 2, i + 3)
    this.coords.push(left, bottom, right, bottom, right, top, left, top)
    const { r, g, b: blue } = color.setHex(tint)
    for (let j = 0; j < 4; j++) this.colors.push(r, g, blue)
  }

  // Connect matching polygons, allowing setbacks, raked seats and hipped roofs.
  band(lower, y1, upper, y2, tint, tile) {
    lower.forEach(([x, z], i) => {
      const j = (i + 1) % lower.length
      this.quad([x, y1, z], [lower[j][0], y1, lower[j][1]], [upper[j][0], y2, upper[j][1]],
        [upper[i][0], y2, upper[i][1]], tint, tile)
    })
  }

  slab(outer, base, top, tint, roof = tint, holes = []) {
    const shell = outward(outer)
    this.band(shell, base, shell, top, tint)
    const rings = holes.map(ring => outward(ring).reverse())
    for (const ring of rings) this.band(ring, base, ring, top, tint)
    const vectors = [shell, ...rings].map(ring => ring.map(([x, z]) => new Vector2(x, z)))
    const triangles = ShapeUtils.triangulateShape(vectors[0], vectors.slice(1))
    const i = this.positions.length / 3
    const { r, g, b } = color.setHex(roof)
    for (const ring of vectors) {
      for (const point of ring) {
        this.positions.push(point.x, top, point.y)
        this.colors.push(r, g, b)
        this.coords.push(this.uv.blank[0], this.uv.blank[1])
      }
    }
    for (const [a, b, c] of triangles) this.indices.push(i + a, i + c, i + b)
  }

  panel(x, z, base, width, height, a, tint, tile = 'blank') {
    const dx = cos(a) * width * .5
    const dz = sin(a) * width * .5
    this.quad([x - dx, base, z - dz], [x + dx, base, z + dz],
      [x + dx, base + height, z + dz], [x - dx, base + height, z - dz], tint, tile)
  }

  box(x, z, base, width, height, depth, tint, a = 0) {
    const left = -width * .5
    const back = -depth * .5
    const ring = [[left, -back], [-left, -back], [-left, back], [left, back]]
      .map(([u, v]) => offset(x, z, a, u, v))
    this.band(ring, base, ring, base + height, tint)
    for (const y of [base, base + height]) {
      const p = ring.map(([px, pz]) => [px, y, pz])
      if (y === base) p.reverse()
      this.quad(...p, tint)
    }
  }

  place(scene, name, material) {
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new Float32BufferAttribute(this.positions, 3))
    geometry.setAttribute('color', new Float32BufferAttribute(this.colors, 3))
    geometry.setAttribute('uv', new Float32BufferAttribute(this.coords, 2))
    geometry.setIndex(this.shell.concat(this.detail))
    geometry.userData.shellCount = this.shell.length
    geometry.computeVertexNormals()
    geometry.computeBoundingSphere()
    const mesh = new Mesh(geometry, material)
    mesh.name = name
    mesh.position.set(this.x, 0, this.z)
    mesh.rotation.y = -this.angle
    mesh.receiveShadow = mesh.castShadow = true
    scene.add(mesh)
    return mesh
  }
}
