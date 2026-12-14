import * as THREE from 'three'
import { approachAt } from '../world/approaches.js'
import { heightAt } from '../world/elevation.js'
import { createInput } from '../core/input.js'
import { createDust } from './dust.js'
import { makeBevo } from './bevo.js'
import { createChaseCamera } from './camera.js'

const RADIUS = 1.15

// Follow the shallow rise of Main Building’s portico in the local street grid.
function groundAt(data,x,z) {
  const y = Math.max(heightAt(x,z),approachAt(data,x,z)??-Infinity) + .08
  const across = x * 0.996195 + z * 0.087156 - 1.75
  const south = z * 0.996195 - x * 0.087156
  if (data.era?.id==='1883' || south < 37 || south > 44.2 || Math.abs(across) > 15.5) return y
  const up = THREE.MathUtils.clamp((44.2 - south) / 3.1, 0, 1)
  return y + 0.75 * up * THREE.MathUtils.smoothstep(15.5 - Math.abs(across), 0, 1.4)
}

function contactShadow() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const context = canvas.getContext('2d')
  const falloff = context.createRadialGradient(64, 64, 0, 64, 64, 64)
  falloff.addColorStop(0, '#291609')
  falloff.addColorStop(0.5, '#291609ad')
  falloff.addColorStop(1, '#29160900')
  context.fillStyle = falloff
  context.fillRect(0, 0, 128, 128)
  const material = new THREE.MeshBasicMaterial({
    map: new THREE.CanvasTexture(canvas),
    transparent: true,
    depthWrite: false,
  })
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(2.65, 4.3).rotateX(-Math.PI / 2), material)
  return shadow
}

export function createPlayer(scene, camera, canvas, spawn, collision, data) {
  const {buildings}=data
  const dust=createDust(scene,data)
  const input = createInput(canvas)
  const bevo = makeBevo()
  const shadow = contactShadow()
  let chase = createChaseCamera(camera, spawn, collision, buildings)
  const position = bevo.root.position.set(spawn.x, groundAt(data,spawn.x,spawn.z), spawn.z)
  scene.add(bevo.root, shadow)
  let size = 1
  let yaw = spawn.yaw
  let speed = 0
  let verticalSpeed = 0, lift = 0
  let enabled = true

  function update(dt, elapsed, night = 0) {
    if (!enabled) return
    const controls = input.read(dt)
    yaw += controls.turn * dt * (controls.gallop ? 1.97 : 2.24)
    const pace = controls.forward < 0 ? 3.5 : controls.gallop ? 14 : 4
    const target = controls.forward * pace
    speed = THREE.MathUtils.damp(speed, target, target ? 9 : 16, dt)
    if (Math.abs(speed) < 0.025) speed = 0

    // Subdivide long frames so a galloping steer cannot tunnel through a wall.
    const distance = speed * dt
    const steps = Math.ceil(Math.abs(distance) / 0.27)
    const startX = position.x, startZ = position.z
    for (let i = 0; i < steps; i++) {
      const dx = Math.sin(yaw) * distance / steps
      const dz = -Math.cos(yaw) * distance / steps
      const [x, z] = collision.move(position.x, position.z, dx, dz, RADIUS * size)
      position.x = x
      position.z = z
    }
    if (controls.jump && lift === 0) verticalSpeed = 5.3
    verticalSpeed -= dt * 12
    lift = Math.max(0,lift + verticalSpeed * dt)
    if (lift === 0) verticalSpeed = 0
    const traveled = Math.hypot(position.x - startX, position.z - startZ)
    const actualSpeed = dt ? Math.sign(speed) * traveled / dt : 0
    pose(dt, elapsed, night, actualSpeed, controls.look)
  }

  function pose(dt, elapsed, night, actualSpeed, look) {
    // Fit the support plane to the four hoof positions. Averaging over
    // the stance keeps the body steady as it crosses a change of grade.
    const sx = Math.sin(yaw), cz = Math.cos(yaw)
    const hoof = (side, front) => groundAt(data,
      position.x + size * (side * .33 * cz + front * .73 * sx),
      position.z + size * (side * .33 * sx - front * .73 * cz))
    const fl = hoof(-1,1), fr = hoof(1,1), bl = hoof(-1,-1), br = hoof(1,-1)
    const ground = (fl + fr + bl + br) / 4
    const pitch = Math.atan2(fl + fr - bl - br, 2.92 * size)
    const bank = Math.atan2(fr + br - fl - bl, 1.32 * size)
    position.y = ground + lift
    shadow.position.y = ground + 0.015

    const airborne = THREE.MathUtils.smoothstep(lift, 0, 0.65)
    const stance = 1 - airborne
    bevo.root.rotation.set(pitch * stance, -yaw, bank * stance, 'YXZ')
    bevo.animate(elapsed, actualSpeed, dt, airborne)
    bevo.light.value = night
    shadow.position.x = position.x
    shadow.position.z = position.z
    shadow.rotation.set(pitch, -yaw, bank, 'YXZ')
    shadow.material.opacity = 0.46 - airborne * 0.32
    dust(position,yaw,actualSpeed,dt,airborne,night,size)
    chase.update(position, yaw, actualSpeed, look, dt, size)
  }

  function setSize(value, elapsed, night) {
    if (size === value || ![1, 1.5, 2].includes(value)) return
    size = value
    bevo.root.scale.setScalar(size)
    shadow.scale.setScalar(size)
    // Growing beside a wall needs a little more room. Keep the same view
    // direction, zoom, and jump state when adjusting the support points.
    const site = collision.clearSite(position.x, position.z, RADIUS * size)
    position.x = site.x
    position.z = site.z
    chase.reframe(position)
    pose(0, elapsed, night, 0, input.read(0).look)
  }

  // Apply the arrival pose even when the travel dialog has paused input.
  // Keep the position object shared with lighting, vegetation and the HUD.
  function teleport(destination, elapsed = 0, night = 0) {
    const site = collision.clearSite(destination.x, destination.z, RADIUS * size)
    position.x = site.x
    position.z = site.z
    yaw = destination.yaw
    speed = verticalSpeed = lift = 0
    const look = input.reset()
    chase.reset(position, yaw)
    bevo.resetGait()
    pose(0, elapsed, night, 0, look)
  }

  function setEnabled(state) {
    enabled = state
    input.setEnabled(state)
    if (!state) speed = 0
  }

  update(0, 0)
  return {
    update, position, setEnabled, setSize, teleport, setTouch: input.setTouch,
    setWorld(next,obstacles,elapsed,night){
      data=next
      collision=obstacles
      dust.setWorld(data)
      chase=createChaseCamera(camera,{x:position.x,z:position.z,yaw},collision,data.buildings)
      teleport({x:position.x,z:position.z,yaw},elapsed,night)
    },
    get size() { return size },
    get radius() { return RADIUS * size },
    get yaw() { return yaw },
    get heading() { return chase.heading },
  }
}
