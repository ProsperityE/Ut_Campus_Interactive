import * as THREE from 'three'
import { heightAt } from './elevation.js'

// Each house has one horizontal structural datum, even when the street falls
// several metres along its frontage. Stadium annexes share the field level.
export function floorLevel(building, data) {
  const {landmark, x, z} = building
  if (landmark === 'mai') return heightAt(0,0)
  if (landmark === 'stadiumWing') {
    const stadium = data.buildings.find(b => b.landmark === 'std')
    if (stadium) return heightAt(stadium.x,stadium.z)
  }
  if (['std','mca','lbj'].includes(landmark)) return heightAt(x,z)
  let level = -Infinity
  for (const ring of building.rings) {
    let [a,b] = ring.at(-1)
    for (const [u,v] of ring) {
      const count = Math.max(1, Math.ceil(Math.hypot(u-a,v-b) / 2.5))
      for (let i=0; i<count; i++) {
        level = Math.max(level, heightAt(a+(u-a)*i/count, b+(v-b)*i/count))
      }
      a = u
      b = v
    }
  }
  // Raise the floor above the uphill edge. A low service shed or a
  // shelter needs only a curb, while a hall gets a full stone base.
  return level + (building.height<5 ? .1 : building.ref ? .52 : .34)
}

const palette = new Map()
function rgb(color) {
  if (!palette.has(color)) palette.set(color, new THREE.Color(color))
  return palette.get(color)
}

const plainUV = [0,0, 1,0, 1,1, 0,1]

// Write already-transformed faces directly into a spatial batch. The same
// representation works for a full wall, a tile sill and lettering.
export class Masonry {
  level = 0
  positions = []
  colors = []
  tiles = []
  uvs = []
  indices = []

  face(points, color, tile = 0, uv = plainUV, seed = 0) {
    const start = this.positions.length / 3
    const { r, g, b } = rgb(color)
    for (let i = 0; i < points.length; i++) {
      const [x,y,z] = points[i]
      this.positions.push(x,y + this.level,z)
      this.uvs.push(uv[2*i], uv[2*i+1])
      this.tiles.push(tile, seed)
      this.colors.push(r, g, b)
    }
    this.indices.push(start, start+1, start+2)
    if (points.length === 4) this.indices.push(start+2, start+3, start)
  }

  mesh(material) {
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(this.positions, 3))
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(this.uvs, 2))
    geometry.setAttribute('tile', new THREE.Float32BufferAttribute(this.tiles, 2))
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(this.colors, 3))
    geometry.setIndex(this.indices)
    geometry.computeVertexNormals()
    geometry.computeBoundingSphere()
    const mesh = new THREE.Mesh(geometry, material)
    mesh.castShadow = mesh.receiveShadow = true
    return mesh
  }
}

// Local x runs right when facing a wall, local z extends toward the street.
export function frame(x, z, nx, nz) {
  return (u, y, depth = 0) => [x + nz*u + nx*depth, y, z - nx*u + nz*depth]
}

export function block(batch, at, x, y, z, w, h, d, color, wallMounted = false) {
  const left = x - w / 2, right = x + w / 2
  const bottom = y - h / 2, top = y + h / 2
  const front = z + d / 2, back = z - d / 2
  const a = at(left,bottom,front), b = at(right,bottom,front)
  const c = at(right,top,front), e = at(left,top,front)
  const f = at(left,bottom,back), g = at(right,bottom,back)
  const i = at(right,top,back), j = at(left,top,back)
  batch.face([a,b,c,e], color)
  batch.face([b,g,i,c], color)
  batch.face([f,a,e,j], color)
  batch.face([e,c,i,j], color)
  batch.face([a,f,g,b], color)
  if (!wallMounted) batch.face([g,f,j,i], color)
}

export function panel(batch, at, x, y, depth, w, h, color, tile = 0, u = 1, v = 1) {
  const a = x - w / 2, b = x + w / 2
  const bottom = y - h / 2, top = y + h / 2
  const corner = at(a,bottom,depth)
  // Stable per-wall seed for the lit-window pattern, even across LOD changes.
  const seed = corner[0] + 2.3*corner[2] + 5.31*bottom
  batch.face([corner,at(b,bottom,depth),at(b,top,depth),at(a,top,depth)],
    color, tile, [0,0, u,0, u,v, 0,v], seed)
}
