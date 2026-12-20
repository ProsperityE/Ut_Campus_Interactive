import * as THREE from 'three'
import { Masonry, block, frame } from './masonry.js'

const rotatedBox = new THREE.BoxGeometry()
const cylinders = new Map()

// Bake the Tower's structural parts using their local wall frame.
export function batch() {
  const geometry = new Masonry()
  let at
  function orient(angle = 0, x = 0, z = 0) {
    at = frame(x, z, Math.sin(angle), Math.cos(angle))
  }
  orient()

  function add(shape, tint, x, y, z, w = 1, h = 1, d = 1, yaw = 0, roll = 0) {
    const {position} = shape.attributes
    const transform = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0, yaw, roll, 'YXZ'))
    const v = new THREE.Vector3()
    transform.scale(v.set(w, h, d)).setPosition(x, y, z)
    const vertices = []
    for (let i = 0; i < position.count; i++) {
      v.fromBufferAttribute(position, i).applyMatrix4(transform)
      vertices.push(at(v.x, v.y, v.z))
    }
    const index = shape.index?.array
    if (index) {
      for (let i = 0; i < index.length; i += 3) {
        geometry.face([vertices[index[i]], vertices[index[i+1]], vertices[index[i+2]]], tint)
      }
    } else {
      for (let i = 0; i < vertices.length; i += 3) geometry.face(vertices.slice(i,i+3), tint)
    }
  }

  function box(tint, x, y, z, w, h, d, yaw, roll) {
    if (yaw || roll) add(rotatedBox, tint, x, y, z, w, h, d, yaw, roll)
    else block(geometry, at, x, y, z, w, h, d, tint)
  }

  function pillar(tint, x, y, z, radius, height, taper = 1, segments = 10) {
    const key = taper + '/' + segments
    if (!cylinders.has(key)) cylinders.set(key, new THREE.CylinderGeometry(taper, 1, 1, segments))
    add(cylinders.get(key), tint, x, y, z, radius, height, radius)
  }

  function mesh(parent) {
    const object = geometry.mesh(new THREE.MeshLambertMaterial({vertexColors: true}))
    parent.add(object)
    return object
  }

  // Adjust only geometry already in the batch, before adding the shaft.
  function scaleHeight(factor) {
    for (let i = 1; i < geometry.positions.length; i += 3) geometry.positions[i] *= factor
  }

  return {orient, add, box, pillar, mesh, scaleHeight}
}

export function canvasTexture(width, height, draw) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  draw(canvas.getContext('2d'), width, height)
  const map = new THREE.CanvasTexture(canvas)
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = 4
  return map
}

export function plaque(parent, map, x, y, z, width, height, yaw = 0) {
  const material = new THREE.MeshLambertMaterial({map, transparent: true, depthWrite: false})
  const object = new THREE.Mesh(new THREE.PlaneGeometry(width, height), material)
  object.rotation.y = yaw
  object.position.set(x, y, z)
  parent.add(object)
  return object
}
