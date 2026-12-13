import * as THREE from 'three'
import { frame } from './masonry.js'

export const campus = frame(0, 0, -Math.sin(Math.PI/36), Math.cos(Math.PI/36))

function tileFace(batch, color, points) {
  const [a,b] = points
  const length = Math.hypot(b[0]-a[0], b[2]-a[2])
  if (length < 0.001) return
  const cos = (b[0]-a[0])/length, sin = (b[2]-a[2])/length
  const uv = points.flatMap(([x,,z]) => [(x*cos + z*sin)/3.2, (z*cos - x*sin)/3.2])
  batch.face(points, color, 1, uv)
}

function hip(batch, at, box, y, color) {
  const [x1,z1,x2,z2] = box
  const left = x1-0.75, right = x2+0.75, front = z2+0.75, back = z1-0.75
  const run = Math.min(right-left, front-back)/2
  const top = y + Math.min(6.5, run*0.41)
  const a = at(left,y,front), b = at(right,y,front)
  const c = at(right,y,back), d = at(left,y,back)
  const west = at(left+run,top,front-run), east = at(right-run,top,back+run)
  if (right-left >= front-back) {
    tileFace(batch, color, [a,b,east,west])
    tileFace(batch, color, [b,c,east])
    tileFace(batch, color, [c,d,west,east])
    tileFace(batch, color, [d,a,west])
  } else {
    tileFace(batch, color, [a,b,west])
    tileFace(batch, color, [b,c,east,west])
    tileFace(batch, color, [c,d,east])
    tileFace(batch, color, [d,a,west,east])
  }
}

function rectangle(ring) {
  let longest = 0, nx, nz, area = 0
  for (let i = 0; i < ring.length; i++) {
    const [x,z] = ring[i], [x2,z2] = ring[(i+1)%ring.length]
    const length = Math.hypot(x2-x,z2-z)
    if (length > longest) {
      longest = length
      nz = (x2-x)/length
      nx = -(z2-z)/length
    }
    area += x*z2 - x2*z
  }
  const u = ring.map(([x,z]) => x*nz - z*nx)
  const v = ring.map(([x,z]) => x*nx + z*nz)
  const box = [Math.min(...u), Math.min(...v), Math.max(...u), Math.max(...v)]
  const fill = Math.abs(area) / (2 * (box[2]-box[0]) * (box[3]-box[1]))
  return { at: frame(0,0,nx,nz), box, fill }
}

// For irregular roofs, sample a constant pitch from the nearest wall on a
// conforming triangulation. Splits depend only on the shared edge's length.
// This preserves courtyard openings without stretching a single giant roof.
function pitchedSurface(batch, rings, triangles, points, y, color) {
  const walls = rings.flatMap(ring => ring.map(([x,z], i) => {
    const [u,v] = ring[(i+1)%ring.length]
    const dx = u-x, dz = v-z
    return { x,z,dx,dz,inv: 1/(dx*dx + dz*dz) }
  }))
  function midpoint(a, b) {
    const x = (a[0]+b[0])/2, z = (a[2]+b[2])/2
    let nearest = 100
    for (const wall of walls) {
      const sx = x-wall.x, sz = z-wall.z
      const t = Math.max(0, Math.min(1, (sx*wall.dx + sz*wall.dz) * wall.inv))
      nearest = Math.min(nearest, (sx - t*wall.dx)**2 + (sz - t*wall.dz)**2)
    }
    return [x, y + Math.sqrt(nearest)*0.4, z]
  }
  const lengthSq = (a,b) => (b[0]-a[0])**2 + (b[2]-a[2])**2
  function divide(a,b,c) {
    const ab = lengthSq(a,b), bc = lengthSq(b,c), ca = lengthSq(c,a)
    if (Math.max(ab,bc,ca) < 42) {
      tileFace(batch, color, [a,b,c])
      return
    }
    if (bc > ab && bc >= ca) [a,b,c] = [b,c,a]
    else if (ca > ab) [a,b,c] = [c,a,b]
    const m = midpoint(a,b)
    divide(a,m,c)
    divide(m,b,c)
  }
  for (const [a,b,c] of triangles) divide(points[a],points[b],points[c])
}

export function roof(batch, building, spec) {
  const {rings, height} = building
  const shapes = rings.map(ring => ring.map(([x,z]) => new THREE.Vector2(x,z)))
  const triangles = THREE.ShapeUtils.triangulateShape(shapes[0], shapes.slice(1))
  const points = rings.flat().map(([x,z]) => [x,height,z])
  if (spec.roof === 'hip') {
    if (spec.hips) {
      spec.hips.forEach((box,i) => hip(batch, campus, box, height + i*0.032, spec.roofColor))
    } else {
      const { at,box,fill } = rectangle(rings[0])
      if (fill > 0.89 && rings.length === 1) hip(batch, at, box, height, spec.roofColor)
      else {
        pitchedSurface(batch, rings, triangles, points, height, spec.roofColor)
        return
      }
    }
  }
  for (const [a,b,c] of triangles) batch.face([points[a],points[b],points[c]], spec.roofColor)
}
