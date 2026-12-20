import {fittings} from './gear.js'
import * as THREE from 'three'

// The original Bevo rig uses small lofted cross-sections. Bake its primitives into
// a single vertex-colored mesh per moving bone, including the markings and tack.
export function makeBevo() {
  const root = new THREE.Group()
  root.name = 'Bevo'
  const parts = []
  const palette = new Map()
  const fur = 0xcc581b, rust = 0xa33b12, cream = 0xfff2d9, dark = 0x3d211b
  const { cos, sin } = Math

  function bone(parent, x = 0, y = 0, z = 0) {
    const joint = new THREE.Group()
    parent.add(joint)
    joint.position.set(x, y, z)
    parts.push({ joint, positions: [], colors: [] })
    return joint
  }

  function triangle(a, b, c, tint) {
    const { positions, colors } = parts.at(-1)
    if (!palette.has(tint)) palette.set(tint, new THREE.Color(tint))
    const { r, g, b: blue } = palette.get(tint)
    positions.push(...a, ...b, ...c)
    colors.push(r, g, blue, r, g, blue, r, g, blue)
  }

  // Cut triangles where the white patch contours meet the burnt orange coat.
  function face(a, b, c, tint) {
    if (typeof tint !== 'function') return triangle(a, b, c, tint)
    const points = [a, b, c]
    const offsets = points.map(point => tint(...point))
    if (offsets.every(value => value >= 0)) return triangle(a, b, c, cream)
    if (offsets.every(value => value < 0)) return triangle(a, b, c, fur)
    for (const side of [-1, 1]) {
      const polygon = []
      for (let i = 0; i < 3; i++) {
        const j = (i + 1) % 3
        if (side * offsets[i] >= 0) polygon.push(points[i])
        if (offsets[i] * offsets[j] < 0) {
          const t = offsets[i] / (offsets[i] - offsets[j])
          polygon.push(points[i].map((v, n) => v + t * (points[j][n] - v)))
        }
      }
      for (let i = 2; i < polygon.length; i++) {
        triangle(polygon[0], polygon[i - 1], polygon[i], side > 0 ? cream : fur)
      }
    }
  }

  // Each row gives the center, radii along the local up and side axes, and
  // optionally the color of the band connecting it to the previous row.
  function sweep(rows, tint, segments = 10, up = [0, 0, -1], fixedAxis) {
    const normal = new THREE.Vector3(...up)
    let previous
    rows.forEach(([x, y, z, radius, width = radius, color = tint], index) => {
      const center = [x, y, z]
      const nextPoint = rows[Math.min(index + 1, rows.length - 1)]
      const lastPoint = rows[Math.max(index - 1, 0)]
      const axis = fixedAxis ? new THREE.Vector3(...fixedAxis)
        : new THREE.Vector3().fromArray(nextPoint).sub(new THREE.Vector3().fromArray(lastPoint)).normalize()
      const across = normal.clone().cross(axis).normalize()
      const above = axis.clone().cross(across)
      const ring = Array.from({ length: segments }, (_, i) => {
        const angle = i * Math.PI * 2 / segments
        return new THREE.Vector3(x, y, z)
          .addScaledVector(above, radius * cos(angle))
          .addScaledVector(across, width * sin(angle)).toArray()
      })
      for (let i = 0; i < segments; i++) {
        const j = (i + 1) % segments
        if (index === 0) {
          face(center, ring[i], ring[j], color)
        } else {
          face(previous[i], ring[i], ring[j], color)
          face(previous[i], ring[j], previous[j], color)
          if (index === rows.length - 1) face(center, ring[j], ring[i], color)
        }
      }
      previous = ring
    })
  }

  function lathe(rows, tint, segments) {
    sweep(rows, tint, segments, [0, 0, -1], [0, 1, 0])
  }

  function oval(x, y, z, rx, ry, rz, tint, segments = 10) {
    const rings = []
    const count = segments < 10 ? 2 : 3
    for (let i = -count; i <= count; i++) {
      const angle = i * 1.38 / count
      rings.push([x, y + ry * sin(angle), z, rz * cos(angle), rx * cos(angle)])
    }
    lathe(rings, tint, segments)
  }

  const body = bone(root)
  // The irregular broken saddle and white hip markings wrap around the rump.
  sweep([
    [0, 1.19, -1.10, 0.29, 0.31], [0, 1.15, -0.93, 0.46, 0.48], [0, 1.12, -0.70, 0.57, 0.57],
    [0, 1.10, -0.38, 0.56, 0.59], [0, 1.09, -0.06, 0.56, 0.59], [0, 1.09, 0.26, 0.56, 0.58],
    [0, 1.11, 0.54, 0.55, 0.58], [0, 1.12, 0.79, 0.57, 0.60], [0, 1.13, 1.00, 0.51, 0.53],
    [0, 1.14, 1.15, 0.36, 0.37], [0, 1.15, 1.21, 0.19, 0.21]
  ], (x, y, z) => Math.max(
    0.28+0.12*cos(7*y+3*x)+0.08*sin(10*x)-Math.abs(z+0.09+0.21*x+0.13*sin(6*y)),
    0.77-y+0.07*sin(8*z), 0.29-Math.hypot(x+0.34, y-1.14, 1.5*(z-1.06)),
    0.26-Math.hypot(x-0.365, 1.5*(y-1.397), 1.1*(z-1.1)),
    0.29-Math.hypot(x-0.51, y-0.98, z-0.64), 0.28-Math.hypot(x+0.38, y-1.43, z+0.62)
  ), 14, [0, 1, 0], [0, 0, 1])
  oval(0, 1.28, -0.94, 0.496, 0.495, 0.49, fur, 12)
  // Recolor only the weave. The original trim stays in place.
  const fabric=[]
  blanket((a,b,c,tint)=>{
    if(tint===0xb23a08)fabric.push([parts.at(-1).colors.length/3,a,b,c])
    triangle(a,b,c,tint)
  })
  // Leather collar with brass hardware.
  sweep([[0, 1.33, -1.13, 0.488, 0.486], [0, 1.30, -0.98, 0.515, 0.516]], 0x6d2c18, 16, [0, 1, 0], [0, 0, 1])
  for (const s of [-1, 1]) {
    oval(0.506*s, 1.30, -1.06, 0.023, 0.035, 0.035, 0xffb443, 6)
    oval(0.435*s, 1.055, -1.06, 0.025, 0.03, 0.032, 0xffb443, 6)
  }
  const bell = bone(body, 0, 0.86, -1.18)
  lathe([[0, -0.21, 0, 0.133], [0, -0.17, 0, 0.133], [0, -0.14, 0, 0.100], [0, -0.055, 0, 0.084], [0, -0.021, 0, 0.033]], 0xffb231, 8)
  oval(0, -0.225, 0, 0.045, 0.044, 0.045, 0x8d431d, 6)
  const tail = bone(body, 0, 1.49, 1.105)
  sweep([[0, 0.007, 0, 0.053], [0.012, -0.09, 0.125, 0.041], [0.036, -0.34, 0.19, 0.039, 0.039, cream], [0.10, -0.58, 0.209, 0.036], [0.144, -0.68, 0.22, 0.043]], cream, 7)
  sweep([[0.101, -0.59, 0.213, 0.034], [0.147, -0.70, 0.222, 0.085], [0.18, -0.80, 0.216, 0.071], [0.26, -0.88, 0.182, 0.005]], 0x692c1a, 7)
  const head = bone(body, 0, 1.54, -1.31), eyes = [], ears = [], legs = []
  // A cream blaze runs from the forehead to the muzzle.
  lathe([[0, -0.51, -0.15, 0.21, 0.245], [0, -0.414, -0.115, 0.334, 0.406], [0, -0.24, -0.085, 0.389, 0.493],
    [0, -0.058, -0.048, 0.421, 0.527], [0, 0.12, -0.025, 0.422, 0.528], [0, 0.275, -0.004, 0.37, 0.484],
    [0, 0.394, 0.014, 0.28, 0.34], [0, 0.435, 0.02, 0.16, 0.17]
  ], (x, y, z) => Math.min(-z+0.06, 0.10+0.105*cos(y*12+1.6)**2+0.042*sin(y*22)-Math.abs(x+0.04*sin(y*11))), 16)
  for (const s of [-1, 1]) {
    // Thick warm bases taper into ivory tips and sweep forward and up.
    sweep([[0.395*s, 0.237, 0.008, 0.15], [0.514*s, 0.262, -0.014, 0.146],
      [0.65*s, 0.279, -0.041, 0.127, 0.127, 0xf1d4a7], [0.932*s, 0.264, -0.075, 0.104, 0.104, 0xffe9c0],
      [1.27*s, 0.230, -0.145, 0.079, 0.079, 0xffefd2], [1.598*s, 0.243, -0.235, 0.060, 0.060, cream],
      [1.876*s, 0.324, -0.356, 0.044, 0.044, cream], [2.079*s, 0.476, -0.458, 0.025, 0.025, 0xeed9b3],
      [2.214*s, 0.704, -0.52, 0.002, 0.002, 0xb89571]], 0xd1a370, 10, [0, 1, 0])
    // Expressive eyebrows and sunspots.
    sweep([[0.194*s, 0.178, -0.382, 0.012], [0.262*s, 0.205, -0.351, 0.026], [0.340*s, 0.172, -0.313, 0.012]], 0x803017, 7)
    for (const [x, y, z, r] of [[0.37, -0.13, -0.352, 0.024], [0.416, -0.096, -0.297, 0.019], [0.424, -0.167, -0.285, 0.014]])
      oval(x*s, y, z, r, r, r, 0xfba56a, 6)
  }
  // Broad muzzle, smile and nostrils.
  oval(0, -0.436, -0.408, 0.341, 0.14, 0.211, cream, 14)
  oval(0, -0.396, -0.498, 0.330, 0.123, 0.159, dark, 14)
  oval(0, -0.309, -0.468, 0.429, 0.213, 0.232, 0xffd1aa, 16)
  for (const s of [-1, 1]) {
    oval(0.182*s, -0.306, -0.661, 0.067, 0.048, 0.024, 0x713623, 10)
    oval(0.181*s, -0.318, -0.678, 0.044, 0.025, 0.011, dark, 8)
  }
  // Small tousled forelock.
  for (let j = 0; j < 3; j++) {
    const x = (j - 1) * 0.103
    const h = j === 1 ? 0.029 : 0
    sweep([[x, 0.338, -0.135, 0.092], [x+0.012, 0.389+h, -0.206, 0.083], [x+0.051, 0.358+h, -0.31, 0.059], [x+0.069, 0.258+h, -0.40, 0.003]], j === 2 ? 0xf4d9ae : cream, 8, [0, 1, 0])
  }
  for (const s of [-1, 1]) {
    const eye = bone(head, s*0.281, 0.009, -0.417)
    eyes.push(eye)
    eye.rotation.y = -s * 0.47
    oval(0, 0, 0, 0.098, 0.127, 0.061, 0x542212, 12)
    oval(0, 0.002, -0.017, 0.086, 0.114, 0.063, 0x1e1213, 12)
    oval(0.026, 0.047, -0.074, 0.027, 0.031, 0.012, 0xfffdf5, 8)
    oval(-0.027, -0.046, -0.074, 0.012, 0.013, 0.008, 0xffeac8, 6)
    const ear = bone(head, 0.413*s, 0.083, 0.009)
    ears.push(ear)
    sweep([[0, 0, 0, 0.073, 0.04], [0.174*s, 0.026, 0.012, 0.126, 0.064], [0.33*s, 0.082, 0.028, 0.084, 0.046], [0.445*s, 0.174, 0.014, 0.006, 0.005]], rust, 8, [0, 1, 0])
    sweep([[0.066*s, 0.004, -0.045, 0.019, 0.01], [0.18*s, 0.018, -0.043, 0.075, 0.017], [0.309*s, 0.074, -0.022, 0.048, 0.013], [0.386*s, 0.128, -0.019, 0.004, 0.004]], 0xf49974, 7, [0, 1, 0])
  }
  for (const z of [-0.728, 0.732]) for (const x of [-0.33, 0.33]) {
    const leg = bone(root, x, 0.846, z)
    legs.push(leg)
    lathe([[0, -0.767, 0, 0.115, 0.115], [0, -0.56, 0.004, 0.117, 0.117], [0, -0.372, 0.026, 0.143, 0.134], [0, -0.26, 0.022, 0.157, 0.152],
      [0, -0.075, 0, 0.201, 0.184], [0, 0.145, 0, 0.243, 0.215], [0, 0.33, 0, 0.17, 0.148]],
      (a, b, c) => -0.455-b+0.035*sin(17*a)+0.058*cos(c*14+x+z), 9)
    lathe([[0, -0.838, -0.022, 0.161, 0.143], [0, -0.796, -0.022, 0.163, 0.146], [0, -0.704, 0.002, 0.124, 0.121]], dark, 9)
  }

  const material = new THREE.MeshLambertMaterial({ vertexColors: true })
  // A cool night fill preserves the pattern and face beyond the streetlights.
  const light = { value: 0 }
  material.onBeforeCompile = shader => {
    shader.uniforms.moonlight = light
    shader.fragmentShader = 'uniform float moonlight;\n' + shader.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      'totalEmissiveRadiance += diffuseColor.rgb * vec3(.15, .17, .23) * moonlight;'
    )
  }
  for (const { joint, positions, colors } of parts) {
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
    geometry.computeVertexNormals()
    const mesh = new THREE.Mesh(geometry, material)
    mesh.castShadow = true
    mesh.receiveShadow = true
    joint.add(mesh)
  }

  let phase = 0
  let motion = 0
  function animate(t, speed, dt, airborne) {
    const pace = Math.abs(speed)
    motion = THREE.MathUtils.damp(motion, Math.min(1, pace * 0.45), 15, dt)
    const run = THREE.MathUtils.clamp((pace - 6) / 5, 0, 1)
    phase += dt * Math.sign(speed) * (5.7 + 1.24 * pace)
    const swing = sin(phase), bob = sin(phase * 2), idle = 1 - motion
    body.position.y = 0.014 * sin(2.46 * t) * idle + motion * (0.027 - 0.029 * bob + run * 0.033 * (1 + swing))
    body.rotation.z = 0.032 * motion * cos(phase)
    body.rotation.x = 0.032 * motion * bob + run * 0.048 * swing
    head.rotation.x = idle * (0.047 + 0.048 * sin(t * 2.46 - 0.6)) + motion * (0.08 + 0.065 * bob)
    head.rotation.y = idle * (0.094 * sin(t * 1.4) + 0.075 * sin(t * 0.67)) + 0.019 * motion * swing
    head.rotation.z = 0.041 * sin(t * 1.14) * idle
    tail.rotation.z = 0.22 * sin(t * 2.43) + 0.68 * Math.max(0, sin(t * 1.32)) ** 8 + 0.22 * motion * swing
    tail.rotation.x = -0.065 - 0.21 * motion - 0.09 * sin(t * 2.1)
    bell.rotation.x = 0.22 * bob * motion + 0.17 * sin(t * 1.9) * idle
    const blink = 1 - 0.92 * Math.max(0, cos(1.77 * t + 1.31)) ** 180
    for (let i = 0; i < 2; i++) {
      eyes[i].scale.y = blink
      const twitch = 0.17 * Math.max(0, sin(t * 1.86 + i * 1.23)) ** 13
      ears[i].rotation.z = (i ? 1 : -1) * (0.04 * sin(t * 3) + twitch + motion * 0.065 * bob)
    }
    for (let i = 0; i < 4; i++) {
      // The diagonal trot becomes a bounding stride as the front feet pair up.
      const leg = legs[i]
      const stride = phase + (i >= 2 ? Math.PI : 0) + (i % 2) * (Math.PI - 2.4 * run)
      const trot = (0.465 + 0.26 * run) * motion * sin(stride)
      leg.rotation.x = THREE.MathUtils.lerp(trot, i < 2 ? 0.53 : -0.61, airborne)
      // Keep the lowest toe on the ground during stance.
      const reach = sin(leg.rotation.x)
      const lift = (0.075 + 0.055 * run) * motion * Math.max(0, cos(stride))
      leg.position.y = 0.008 + 0.838 * cos(leg.rotation.x) + Math.max(0.13 * reach, -0.183 * reach) + lift
    }
  }
  let style=0
  const gear=fittings(head,body)
  function setBlanket(hex){
    const attr=body.children.find(child=>child.isMesh).geometry.attributes.color
    const c=new THREE.Color(hex)
    const edge=new THREE.Color(0xffedcf)
    for(const [start,a,b,d] of fabric){
      const z=(a[2]+b[2]+d[2])/3,y=(a[1]+b[1]+d[1])/3
      const stripe=style===1?Math.abs(z-.57)<.098||Math.abs(z+.35)<.105:
        style===2?(Math.floor(y*8)+Math.floor(z*5))%2===0:
        style===3?Math.abs(z-.55+Math.abs(a[0])*.48)<.105:false
      const swatch=stripe?edge:c
      for(let i=0;i<3;i++)attr.setXYZ(start+i,swatch.r,swatch.g,swatch.b)
    }
    attr.needsUpdate=true
  }
  return { root, animate, light, dress(options,color){style=options.style;gear(options);setBlanket(color)}, setBlanket, resetGait() { phase = motion = 0 } }
}

// Drape the blanket over the back. Breaks in the grid describe woven borders
// and the new weave, all in the same mesh as the coat.
function blanket(triangle) {
  const angles = [0, 0.16, 0.3, 0.5, 0.66, 0.84, 1.11, 1.35, 1.55, 1.69, 1.80, 1.86, 1.96, 2.01]
  const rows = [-0.74, -0.71, -0.65, -0.61, -0.4, -0.2, -0.07, 0.015, 0.185, 0.27,
    0.4, 0.65, 0.8, 0.96, 1.01, 1.07, 1.11, 1.17, 1.20]
  function point(angle, z) {
    const end = Math.max((z - 0.77) / 0.43, 0)
    const y = 1.12 + (0.627 - 0.248 * end ** 2) * Math.cos(angle)
    return [(0.64 - end * 0.06) * Math.sin(angle), y, z - 0.14 * end * Math.abs(angle)]
  }
  function color(a, z) {
    const hem = Math.min(z + 0.74, 1.2 - z, (2.01 - a) * 0.61)
    if (hem < 0.032) return 0x80280d
    if (hem < 0.086) return 0xffeeca
    if (hem < 0.13) return 0xe99a32

    return 0xb23a08
  }

  for (const sign of [-1, 1]) {
    for (let i = 1; i < angles.length; i++) {
      const left = sign < 0 ? -angles[i] : angles[i - 1]
      const right = sign < 0 ? -angles[i - 1] : angles[i]
      for (let j = 1; j < rows.length; j++) {
        const front = rows[j - 1], rear = rows[j]
        const tint = color(Math.abs(left + right) / 2, (front + rear) / 2)
        triangle(point(left, front), point(left, rear), point(right, rear), tint)
        triangle(point(left, front), point(right, rear), point(right, front), tint)
      }
    }
  }
}
