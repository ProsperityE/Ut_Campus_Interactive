import { MathUtils } from 'three'
import { heightAt } from '../world/elevation.js'

const { clamp, damp, degToRad, lerp, smoothstep } = MathUtils
const { atan2, sin, cos, hypot, tan } = Math

// Aiming just below the top of a landmark keeps the skyline in frame as
// Bevo approaches. Feather the correction near a wall or when looking away.
function landmarkPitch(position, heading, landmarks) {
  let angle = -0.106
  const base = heightAt(position.x, position.z)
  for (const { x, z, height } of landmarks) {
    const dx = x - position.x, dz = z - position.z
    const range = hypot(dx, dz)
    if (range < 12 || range > 340) continue
    const alignment = (dx * sin(heading) - dz * cos(heading)) / range
    const front = smoothstep(alignment, 0.8, 0.98)
    const rise = atan2(height + heightAt(x, z) - base - 3, range + 10)
    const pitch = clamp(rise - 0.405, -0.106, 0.15)
    angle = Math.max(angle, lerp(-0.106, pitch, front * smoothstep(range, 12, 55)))
  }
  return angle
}

export function createChaseCamera(camera, spawn, collision, buildings) {
  const landmarks = buildings.filter(b => b.landmark === 'mai' || b.height >= 48)
    .map(b => b.landmark === 'mai' ? { x: 0, z: 0, height: b.towerHeight } : b)
  let heading = spawn.yaw
  let chaseYaw = spawn.yaw
  let pitch = landmarkPitch(spawn, heading, landmarks)
  let zoom = 1, idle=0, running=0
  let arm = 10, hillLift = 0
  let anchorX = spawn.x, anchorZ = spawn.z

  function update(position, yaw, speed, look, dt, size) {
    camera.userData.bevoScale = size
    const shoulder = 1.12 * size
    chaseYaw = damp(chaseYaw, yaw, 8, dt)
    heading = chaseYaw + look.yaw
    anchorX = damp(anchorX, position.x, 14, dt)
    anchorZ = damp(anchorZ, position.z, 14, dt)
    zoom = damp(zoom, look.zoom, 10, dt)
    pitch = damp(pitch, landmarkPitch(position, heading, landmarks), 3, dt)

    idle=damp(idle,1-smoothstep(Math.abs(speed),.08,2),1.6,dt)
    running=damp(running,smoothstep(Math.abs(speed),5,14),4,dt)
    const run=running
    const fov = 58 + Math.max(0, 0.95 - camera.aspect) * 23 + run * 3
    if (camera.fov !== fov) {
      camera.fov = fov
      camera.updateProjectionMatrix()
    }

    // Orbit around the shoulders. Leave space above for the campus during
    // normal play and center the animal when zooming in to see the details.
    const offset = Math.atan(0.44 * tan(degToRad(fov) / 2))
    const framing = offset * lerp(0.2, 1, smoothstep(zoom, 0.46, 0.96))
    const elevation = clamp(offset - pitch - look.pitch + run*.054, -0.04, 1.24)
    const length = (10.1 + .89 * run + 1.06 * idle) * zoom * size
    const reach = length * cos(elevation)
    const dx = anchorX - position.x - sin(heading) * reach
    const dz = anchorZ - position.z + cos(heading) * reach
    const distance = hypot(dx, dz)
    const safe = collision.cameraDistance(position.x, position.z, dx, dz)
    arm = safe < arm ? safe : damp(arm, safe, 5.6, dt)

    // Snap inward as soon as the arm hits a wall. Raise the camera to avoid
    // clipping into the animal, then ease back out once the view clears.
    const scale = arm / (distance || 1)
    const close = 1 - smoothstep(arm, size, Math.min(6 * size, reach))
    const desired = lerp(length * sin(elevation), Math.max(5.6 * size, length * sin(elevation)), close)
    // Raise the whole sightline over intervening crests. Immediately clear
    // uphill terrain, then ease back to the preferred height on the descent.
    const samples = Math.max(1, Math.ceil(arm / .75))
    let needed = 0
    for (let i = 1; i <= samples; i++) {
      const t = i / samples
      const ground = heightAt(position.x + dx * scale * t, position.z + dz * scale * t)
      needed = Math.max(needed, (ground + .56 - position.y - shoulder) / t - desired)
    }
    hillLift = Math.max(needed, damp(hillLift, needed, 8, dt))
    const rise = desired + hillLift
    camera.position.set(position.x + dx * scale, position.y + shoulder + rise, position.z + dz * scale)
    const back = reach * scale
    camera.rotation.set(framing * (1 - close) - atan2(rise, back), -heading, 0, 'YXZ')
  }

  function reframe(position) {
    anchorX = position.x
    anchorZ = position.z
    hillLift = 0
    arm = Infinity // snap to the first safe distance, even if it is longer
  }

  // A new destination is a camera cut. The zero-time update that follows
  // still checks the new sightline against walls, trees and the terrain.
  function reset(position, yaw) {
    heading = chaseYaw = yaw
    reframe(position)
    pitch = landmarkPitch(position, yaw, landmarks)
    running = 0
    idle = zoom = 1
  }

  return { update, reset, reframe, get heading() { return heading } }
}
