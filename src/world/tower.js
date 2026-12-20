import {pattern} from '../data/lights.js'
import {quality} from '../core/quality.js'
import * as THREE from 'three'
import { dressMain } from './limestone.js'
import { heightAt } from './elevation.js'
import { batch, canvasTexture, plaque } from './towerKit.js'
import { landmarks } from '../data/buildings.js'

const stone = landmarks.mai.wall, trim = landmarks.mai.trim
const shade = 0xbe9873, inset = 0x826044, glass = 0x374954, bronze = 0x745033
const tile = landmarks.mai.roofColor, gold = 0xd4a043, dark = 0x332e2d
const quarter = Math.PI / 2
const gridAngle = -5 * Math.PI / 180
const cx = 1.75

function inscription(text, ink, size = 74, width = 2048) {
  return canvasTexture(width, 128, (ctx, w, h) => {
    ctx.font = 'bold ' + size + 'px Georgia, serif'
    ctx.textBaseline = 'middle'
    ctx.textAlign = 'center'
    ctx.letterSpacing = '6px'
    ctx.fillStyle = '#6e5034'
    ctx.fillText(text, w/2 + 1, h/2 + 5, w - 44)
    ctx.fillStyle = '#fff2cd'
    ctx.fillText(text, w/2 - 1, h/2 - 2, w - 44)
    ctx.fillStyle = ink
    ctx.fillText(text, w/2, h/2, w - 44)
  })
}

function readingRooms(building, root, masonry, windows, detail) {
  const {box, pillar} = masonry
  // Rotate the survey into the Tower's five-degree street grid.
  const outline = building.rings[0].map(([x,z]) => {
    const v = new THREE.Vector3(x, 0, z).applyAxisAngle(new THREE.Vector3(0,1,0), -gridAngle)
    return new THREE.Vector2(v.x, -v.z)
  })
  const shape = new THREE.Shape(outline)
  const mass = new THREE.ExtrudeGeometry(shape, {depth: 13.6, bevelEnabled: false, steps: 1})
  mass.rotateX(-quarter)
  masonry.add(mass, stone, 0, 0, 0)
  for (let i = 0; i < outline.length; i++) {
    const a = outline[i], b = outline[(i + 1) % outline.length]
    const yaw = Math.atan2(b.y - a.y, b.x - a.x)
    const width = a.distanceTo(b), x = (a.x + b.x)/2, z = -(a.y + b.y)/2
    for (const part of [masonry, windows, detail]) part.orient(yaw, x, z)
    box(shade, 0, 0.17, 0, width, 2.34, 0.26)
    box(trim, 0, 1.4, 0, width, 0.26, 0.5)
    box(trim, 0, 5.1, 0, width, 0.29, 0.5)
    box(shade, 0, 12.62, 0, width, 0.62, 0.26)
    box(trim, 0, 13.05, 0, width + 0.27, 0.3, 0.9)
    box(trim, 0, 13.56, 0, width + 0.9, 0.28, 1.35)
    const count = Math.round(width / 3.25)
    if (z > 37 && z < 39 && Math.abs(x-cx) < 19) continue
    for (let j = 0; j < count; j++) {
      const u = width * ((j + 0.5) / count - 0.5)
      box(shade, u, 8.79, 0, 2.24, 6.3, 0.13)
      windows.box(glass, u, 8.74, 0, 1.73, 5.98, 0.19)
      box(ironColor(j), u, 8.74, 0, 0.09, 6, 0.28)
      for (let k = 0; k < 5; k++) detail.box(bronze, u, 6.72+k, 0, 1.74, 0.08, 0.28)
      windows.box(0x36424a, u, 3.1, 0, 1.42, 2.44, 0.16)
      box(trim, u, 11.95, 0, 2.38, 0.26, 0.44)
      for (const s of [-1,1]) detail.box(inset,u+s*.745,3.1,.125,.082,2.59,.23)
      detail.box(trim,u,1.82,.14,1.85,.19,.52)
      detail.box(bronze,u,3.1,.105,.064,2.46,.13)
      detail.box(bronze,u,3.38,.105,1.51,.074,.13)
      box(trim, u, 5.72, 0, 2.15, 0.22, 0.5)
      for (const sign of [-1, 1]) {
        box(trim, u + sign * 1.06, 8.76, 0, 0.2, 6, 0.37)
        detail.box(trim, u + sign * 0.9, 13.3, 0, 0.26, 0.23, 1.08)
      }
    }
  }
  for (const part of [masonry, windows, detail]) part.orient()

  // Individual barrel tiles follow the pitch of the long reading-room ridges.
  function roof(x, z, width, depth, y) {
    const rise = width * 0.19
    const angle = Math.atan2(rise, width/2)
    const length = Math.hypot(width/2, rise)
    for (const s of [-1,1]) {
      const center = x + s * width/4
      box(tile, center, y + rise/2, z, length + 0.1, 0.3, depth, 0, -s * angle)
      box(0x923e23, x+s*width/2, y - 0.08, z, 0.25, 0.3, depth)
      for (let u = -depth/2; u < depth/2; u += 0.28) {
        detail.box(0xd86a38, center, y+rise/2+0.15, z+u, length, 0.1, 0.11, 0, -s*angle)
      }
    }
    const gable = new THREE.Shape()
    gable.moveTo(-width/2, 0)
    gable.lineTo(0, rise)
    gable.lineTo(width/2, 0)
    const wall = new THREE.ExtrudeGeometry(gable, {depth: depth-1.2, bevelEnabled: false})
    masonry.add(wall, stone, x, y-0.1, z-depth/2+0.6)
    box(0xe47b4c, x, y+rise+0.12, z, 0.46, 0.32, depth)
  }
  roof(-24.25, 10, 15.52, 83.5, 13.8)
  roof(28.6, 19.8, 15.52, 62.7, 13.8)
  roof(32.85, -10, 18, 42, 13.8)
  roof(1.7, -19.2, 23.6, 22, 13.8)
  box(stone, cx, 14.88, 16, 35, 2.56, 44)
  box(trim, cx, 16.35, 16, 36, 0.5, 45)
  box(tile, cx, 16.68, 16, 35.8, 0.32, 44.7)

  // Main entry, aligned with the mapped entrance on the south facade.
  for (let j = 0; j < 7; j++) box(stone, cx, 0.105*j, 43.9-0.46*j, 31-j*0.34, 0.25, 0.54)
  box(trim, cx, 0.38, 39.75, 28.6, 0.82, 2.7)
  box(shade, cx, 6.95, 38.16, 27, 12.1, 0.42)
  for (let i=-3; i<=3; i++) {
    const x = cx+i*3.78
    box(inset, x, 6.77, 38.39, 2.78, 11.74, 0.1)
    windows.box(glass, x, 7, 38.49, 2.36, 11.24, 0.14)
    for (let j=0; j<7; j++) box(bronze, x, 2.1+1.49*j, 38.6, 2.4, 0.09, 0.09)
    box(bronze, x, 6.69, 38.63, 0.13, 11.7, 0.11)
    box(gold, x, 4.64, 38.65, 2.5, 0.25, 0.13)
    if (Math.abs(i) <= 1) {
      for (const side of [-1,1]) {
        const u = x + side*0.61
        box(bronze, u, 2.63, 38.7, 1.17, 3.73, 0.18)
        windows.box(dark, u, 3.11, 38.81, 0.92, 2.47, 0.1)
        box(gold, x + side*0.2, 2.44, 38.91, 0.05, 0.77, 0.06)
      }
    }
  }
  for (let i = -4; i < 4; i++) {
    const x = cx+(i+0.5)*3.78
    for (let k=0;k<9;k++) {
      const y=2.03+k*1.24
      detail.pillar(0xc4a881,x,y,40.16,.786-k*.013,.027,1,20)
    }
    for(const side of [-1,1]) {
      detail.box(shade,x+side*.83,12.72,40.16,.25,.37,1.58)
      for(let j=0;j<6;j++)detail.box(trim,x+side*.83,12.72,39.48+j*.27,.32,.21,.14)
    }
    pillar(trim, x, 7.1, 40.16, 0.78, 11.95, 0.85, 16)
    box(stone, x, 1.24, 40.16, 1.85, 0.88, 1.85)
    for (const [y,r,h] of [[1.64,0.92,0.32],[1.9,0.83,0.18],[12.37,0.78,0.2],[12.72,0.86,0.46],[13,1,0.26]]) {
      pillar(trim, x, y, 40.16, r, h)
    }
    for (let k=0; k<7; k++) {
      const a = k*Math.PI/6
      detail.pillar(stone, x+Math.cos(a)*0.77, 7.1, 40.16+Math.sin(a)*0.77, 0.047, 10.16, 0.86, 5)
    }
  }
  for (const side of [-1,1]) {
    const x=cx+side*15.8
    box(stone,x,.52,42.04,1.16,1.24,4.5)
    box(trim,x,1.2,42.04,1.32,.16,4.66)
    for(let j=0;j<4;j++) detail.box(shade,x,1.4+j*.16,42.12-j*.39,1.02,.16,3.82-j*.75)
  }
  // Stylized cornerstone by the west side of the stairs for the 1882 card.
  box(shade,cx-15.8,.66,44.31,1.07,.71,.13)
  box(trim,cx-15.8,.66,44.39,.96,.61,.08)
  plaque(root, inscription('1882','#634729',105,320), cx-15.8,.66,44.44,.88,.36)
  box(trim, cx, 13.27, 39.68, 29.4, 0.52, 3.48)
  box(stone, cx, 14.48, 39.68, 29.12, 1.9, 3.3)
  box(shade, cx, 15.55, 39.68, 29.5, 0.26, 3.54)
  box(trim, cx, 16.03, 39.68, 30, 0.68, 3.95)
  for (let i=-29; i<=29; i++) detail.box(stone, cx+i*0.49, 15.57, 41.55, 0.23, 0.19, 0.36)
  plaque(root, inscription('YE SHALL KNOW THE TRUTH AND THE TRUTH SHALL MAKE YOU FREE', '#76512e', 68), cx, 14.48, 41.36, 25.8, 1.48)
  // Keep the name within the transom between the two central columns.
  box(dark, cx, 5.26, 38.78, 2.56, .59, .19)
  plaque(root, inscription('MAIN  BUILDING', '#f7d898', 108), cx, 5.26, 38.9, 3.75, .41)
  for (const door of building.doors.slice(1)) {
    const p = new THREE.Vector3(door.x,0,door.z).applyAxisAngle(new THREE.Vector3(0,1,0), -gridAngle)
    masonry.orient(Math.sign(door.nx)*quarter, p.x, p.z)
    box(trim, 0, 2.39, 0, 3.68, 4.76, 0.85)
    box(bronze, 0, 2.09, 0.44, 2.92, 4.18, 0.1)
    for (const x of [-0.7,0.7]) box(glass, x, 2.43, 0.53, 1.13, 2.94, 0.1)
  }
  masonry.orient()
  box(0x59453a, -13.15, 0.95, 49, 3.75, 1.65, 0.28)
  box(0xbf5700, -13.15, 1.72, 49, 3.77, 0.16, 0.31)
  plaque(root, inscription('Main Building', '#fff5de', 102), -13.15, 0.98, 49.17, 3.64, 0.55)
}

function ironColor(index) {
  return index % 2 ? 0x6b5a43 : 0x78624c
}

function drawClock(ctx, hour) {
  ctx.save()
  ctx.translate(256,256)
  ctx.fillStyle = '#ffde92'
  ctx.beginPath()
  ctx.arc(0,0,254,0,Math.PI*2)
  ctx.fill()
  ctx.strokeStyle = '#47392f'
  ctx.lineWidth = 13
  ctx.stroke()
  for (let i=0; i<60; i++) {
    ctx.fillStyle = '#47392f'
    if (i%5) ctx.fillRect(-2,-229,4,10)
    else ctx.fillRect(-9,-230,18,44)
    ctx.rotate(Math.PI/30)
  }
  for (const [angle,width,length] of [[hour*Math.PI/6,23,136],[hour*Math.PI*2,15,185]]) {
    ctx.save()
    ctx.rotate(angle)
    ctx.fillRect(-width/2,-length,width,length+36)
    ctx.restore()
  }
  ctx.restore()
}

export function createTower(scene, data) {
  const root = new THREE.Group()
  root.rotation.y = gridAngle
  root.position.y = heightAt(0,0)
  scene.add(root)
  const stonework = batch(), shaft = batch(), windows = batch(), detail = batch()
  const building = data.buildings.find(b => b.landmark === 'mai')
  readingRooms(building, root, stonework, windows, detail)
  // The original reading-room roof deck ends at 16.84 m. Fit the whole
  // assembly, including plaques, without stretching the Tower above it.
  const wingScale = building.height / 16.84
  for (const part of [stonework, windows, detail]) part.scaleHeight(wingScale)
  for (const plaque of root.children) {
    plaque.position.y *= wingScale
    plaque.scale.y *= wingScale
  }
  const {box, pillar} = shaft
  function tier(color, y, height, width) {
    box(color, cx, y, 0, width, height, width)
  }
  tier(stone, 40.1, 49, 18.5)
  tier(trim, 18.2, 1, 20.5)
  tier(trim, 19.6, 0.65, 19.62)
  tier(trim, 62.94, 0.56, 19.86)
  tier(shade, 63.54, 0.57, 20.4)
  tier(trim, 64.1, 0.55, 21.12)
  tier(stone, 65.48, 2.36, 19.34)
  tier(trim, 66.73, 0.42, 20.06)
  tier(stone, 72.16, 10.8, 17.74)
  tier(shade, 77.55, 0.5, 18.62)
  tier(trim, 78.12, 0.73, 20.23)
  tier(stone, 78.83, 0.75, 18.23)
  stonework.box(0x524235, cx, 83.68, 0, 12.45, 9.3, 12.45)
  tier(stone, 88.1, 1.68, 16.33)
  tier(trim, 89.05, 0.48, 17.24)
  tier(shade, 89.51, 0.45, 15.48)
  tier(stone, 90.21, 1.07, 14.5)
  tier(trim, 90.87, 0.48, 14)
  const eaves = 91.06, apex = building.towerHeight
  const roof = new THREE.CylinderGeometry(2.68, 9.61, apex - eaves, 4, Math.PI/4)
  stonework.add(roof, tile, cx, (eaves + apex)/2, 0)
  stonework.pillar(gold, cx, apex + 1.29, 0, 0.105, 3.2, 0.52)
  const dial = canvasTexture(512, 512, ctx => drawClock(ctx, 10.1))
  const clocks = []
  for (let i=0; i<4; i++) {
    const angle = i*quarter
    for (const part of [shaft, windows, stonework, detail]) part.orient(angle, cx, 0)
    // Three central window strips leave wide stone shoulders on the shaft.
    for (let j=-1; j<=1; j++) {
      const x = j*2.72
      stonework.box(shade, x, 41.3, 9.29, 1.88, 40.8, 0.16)
      stonework.box(0x866545, x, 41.4, 9.39, 1.53, 40.52, 0.1)
      for (let k=0; k<15; k++) {
        const y = 22.46 + k*2.66
        windows.box((j+k)%3 ? glass : 0x50606b, x, y, 9.48, 1.37, 1.96, 0.13)
        box(trim, x, y-1.1, 9.5, 1.65, 0.16, 0.26)
        detail.box(bronze, x, y+0.16, 9.57, 1.45, 0.09, 0.08)
        detail.box(bronze, x, y, 9.57, 0.06, 2, 0.08)
      }
    }
    for (let j=-2; j<2; j++) {
      box(trim, (j+0.5)*2.72, 41.15, 9.46, 0.54, 42, 0.55)
    }
    for (const side of [-1,1]) {
      for(const u of [4.9,6.8]) {
        box(stone,side*u,41.2,9.28,1.52,42,.16)
        box(trim,side*(u+.8),41.15,9.39,.15,42.1,.35)
      }
      // Clock pediment and stepped shoulders below the belfry.
      box(trim,side*1.95,75.9,9.1,4.15,.41,.95,0,-side*.36)
      box(stone,side*6.45,78.92,6.46,2.1,2.65,2.1)
      box(0x706052,side*6.45,80.36,6.46,2.33,.31,2.33)
      pillar(bronze,side*6.45,81.26,6.46,.46,1.56,.18,8)
      box(trim, side*8.56, 41.27, 9.4, 1.25, 42.56, 0.56)
      box(trim, side*7.74, 72.2, 9, 1.65, 10.2, 0.78)
      box(stone, side*6.56, 72.2, 8.97, 0.84, 10.2, 0.49)
      box(trim, side*7.1, 83.43, 7.09, 1.9, 8.4, 1.9)
      box(trim, side*5.88, 83.43, 7.34, 0.85, 8.4, 1.52)
    }
    for (let j=-15; j<=15; j++) {
      box(trim, j*0.61, 65.33, 9.73, 0.34, 1.46, 0.31)
      detail.box(trim, j*0.61, 77.47, 9.38, 0.29, 0.44, 0.39)
    }
    // Limestone clock surrounds, flagged hour markers and an open bell arcade.
    for (let k = 0; k < 40; k++) {
      const a = k*Math.PI/20
      box(k%5 ? trim : gold, Math.sin(a)*2.38, 72.19+Math.cos(a)*2.38, 9.06, 0.37, 0.42, 0.38, 0, -a)
    }
    const face = plaque(root, dial, cx+Math.sin(angle)*9.25, 72.19, Math.cos(angle)*9.25, 4.48, 4.48, angle)
    clocks.push(face)
    for (let j=-2; j<=2; j++) {
      const x = j*2.28
      pillar(trim, x, 83.43, 7.27, 0.46, 8.15, 0.84, 12)
      box(stone, x, 79.84, 7.28, 1.11, 1.05, 1.12)
      box(trim, x, 86.97, 7.28, 1.19, 0.72, 1.2)
      detail.box(stone, x, 88.05, 8.19, 1.44, 0.68, 0.21)
    }
  }

  const wings = stonework.mesh(root)
  const tower = shaft.mesh(root)
  const lit = windows.mesh(root)
  const fine = detail.mesh(root)
  const darkness=dressMain([wings,tower,fine],lit)
  // Four-face wash fades from the foot of each tier toward its coping.
  const compile = tower.material.onBeforeCompile
  tower.material.customProgramCacheKey=()=> 'floodlit-stone'
  tower.material.onBeforeCompile=shader=>{
    compile(shader)
    shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      float t=vLocal.y<64.? (vLocal.y-18.)/46. : (vLocal.y-64.)/31.;
      float u=min(abs(vLocal.x-1.75),abs(vLocal.z));
      totalEmissiveRadiance*=.60+.56*(1.-t)+.35*exp(-abs(u-5.)*.51);
    `)
  }
  const flood = new THREE.Color('#BF5700')
  const display=new THREE.InstancedMesh(new THREE.BoxGeometry(1.39,2,.08),
    new THREE.MeshBasicMaterial({toneMapped:false}),180)
  const paneColor=new THREE.Color()
  display.visible=false
  display.frustumCulled=false
  root.add(display)
  let last
  function illuminate(code){
    last=code
    display.visible=!!code
    if(!code)return
    const matrix=new THREE.Matrix4(),bits=pattern(code)
    let n=0
    for(let i=0;i<4;i++){
      const a=i*quarter
      // Switch the other offices off so random night lighting can't
      // accidentally fill in the outline of a digit.
      const start=(45-bits.length)/2
      for(let j=0;j<45;j++){
        const u=(j%3-1)*2.72,y=41.08+(7-Math.floor(j/3))*2.66
        display.setColorAt(n,paneColor.set(bits[j-start]==='1'?0xfff9c4:0x2d2027))
        display.setMatrixAt(n++,matrix.makeRotationY(a).setPosition(
          cx+Math.cos(a)*u+Math.sin(a)*9.62,y,-Math.sin(a)*u+Math.cos(a)*9.62))
      }
    }
    display.count=n
    display.instanceMatrix.needsUpdate=display.instanceColor.needsUpdate=true
  }
  let minute = -1
  return (camera, night, hour) => {
    const range = camera.position.length()
    root.visible = range < (data.illumination?1850:850)
    if(last!==data.illumination)illuminate(data.illumination)
    if (!root.visible) return
    fine.visible = range < 150*quality.detail
    for(const mesh of [tower,wings,fine,lit])mesh.castShadow=range<168
    tower.material.emissive.copy(flood).multiplyScalar(night * (data.illumination?2.9:1.2))
    darkness.value=night
    for (const clock of clocks) {
      clock.material.emissiveMap = dial
      clock.material.emissive.setScalar(night)
    }
    if (minute !== Math.floor(hour * 60)) {
      minute = Math.floor(hour * 60)
      drawClock(dial.image.getContext('2d'), hour)
      dial.needsUpdate = true
    }
  }
}
