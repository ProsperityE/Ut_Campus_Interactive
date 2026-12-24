import * as THREE from 'three'
import { indexApproach } from './approaches.js'
import { heightAt } from './elevation.js'
import { block, frame, panel } from './masonry.js'

const copper = '#6e371f', brass = '#e9bf6a', iron = '#333532', orange = '#c2500d'

// One alpha atlas for all signs. Offset copies of the same cut-out form
// the shaded edges, bronze faces and drop shadows of the raised lettering.
export function lettering(names) {
  const canvas = document.createElement('canvas')
  const keys = [...new Set(names)]
  const columns = 8
  const rows = Math.ceil(keys.length / columns) || 1
  const width = 384
  const height = 40
  canvas.width = width * columns
  canvas.height = height * rows
  const ctx = canvas.getContext('2d')
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = '700 31px Arial, sans-serif'
  ctx.fillStyle = 'white'
  const coords = new Map()
  keys.forEach((name, index) => {
    const row = Math.floor(index / columns)
    const col = index % columns
    ctx.fillText(name.toUpperCase(), width*(col + 0.5), height*(row + 0.54), width - 15)
    const u = col / columns, v = 1 - (row + 1) / rows
    const right = (col + 1) / columns, top = 1 - row / rows
    coords.set(name, [u,v, right,v, right,top, u,top])
  })
  const texture = new THREE.CanvasTexture(canvas)
  texture.anisotropy = 4
  const material = new THREE.MeshBasicMaterial({
    map: texture, vertexColors: true, transparent: true, depthWrite: false, alphaTest: 0.03
  })
  function write(batch, at, name, x, y, depth, w, h, color) {
    const left = x - w/2, right = x + w/2, bottom = y - h/2, top = y + h/2
    batch.face([
      at(left,bottom,depth), at(right,bottom,depth), at(right,top,depth), at(left,top,depth)
    ], color, 0, coords.get(name))
  }
  return { write, material }
}

function carvedArch(batch, at, width, y, trim) {
  const radius = width / 2 + 0.08
  const segments = 15
  for (let i = 0; i < segments; i++) {
    const a = Math.PI * i / segments
    const b = Math.PI * (i + 1) / segments
    const angle = (t, r, depth) => at(r*Math.cos(t), y + r*Math.sin(t), depth)
    const key = i === 7
    const outer = radius + (key ? 0.4 : 0.27)
    const front = key ? 0.51 : 0.43
    batch.face([at(0,y,0.12),angle(a,radius,0.12),angle(b,radius,0.12)], '#283337')
    batch.face([angle(a,radius,front),angle(a,outer,front),angle(b,outer,front),angle(b,radius,front)],
      i % 2 ? trim : '#e6c797')
    batch.face([angle(a,radius,0.12),angle(a,radius,front),angle(b,radius,front),angle(b,radius,0.12)], '#937453')
    batch.face([angle(a,outer,front),angle(a,outer,0),angle(b,outer,0),angle(b,outer,front)], '#dbba8e')
    if (i % 3 === 0) {
      batch.face([at(0,y,0.14),angle(a,radius,0.14),angle(a+0.025,radius,0.14)], brass)
    }
  }
}

function frontSign(batch, letteringBatch, write, at, name, offset, depth) {
  const width = 2.18
  for (const x of [-0.77, 0.77]) block(batch, at, offset+x, 0.42, depth, 0.09, 1.22, 0.09, iron)
  block(batch, at, offset, 1.18, depth, width, 0.66, 0.12, '#40372e')
  block(batch, at, offset, 1.61, depth, width+0.02, 0.24, 0.14, orange)
  panel(batch, at, offset, 1.67, depth+0.076, 0.15, 0.035, '#fff2cf')
  panel(batch, at, offset, 1.60, depth+0.076, 0.041, 0.11, '#fff2cf')
  write(letteringBatch, at, name, offset, 1.19, depth + 0.071, 2.06, 0.31, '#ffefd8')
}

export function buildingName(b, spec) {
  return spec.name || b.name
}

export function entrances(batch, letteringBatch, write, building, spec, data) {
  if (!spec.entrance || building.height < 2.7) return
  const name = buildingName(building, spec)
  const historic = spec.cornice === 'carved'
  const trim = spec.trim
  const glassOffset = building.landmark === 'lbj' ? 0.22 : 0
  for (const {x, z, nx, nz, main, width, kind} of building.doors) {
    if(kind==='court'||kind==='store')continue
    // Lower entries can open through a daylight basement on steep blocks.
    const flat = frame(x+nx*glassOffset,z+nz*glassOffset,nx,nz)
    const localGrade = (u,v) => {
      const [sx,,sz] = flat(u,0,v)
      return heightAt(sx,sz) - batch.level
    }
    const type = main ? spec.entrance : 'side'
    const grand = main && name && width >= 3.8
    const w = Math.min(Math.max(1,width-.56),type==='garage'?4.5:grand?2.65:main?1.65:1.18)
    const raised=main && type!=='garage' && building.height>=4
    const landing=raised ? (grand?1.6:1.18) : .42
    const stairWidth=raised ? Math.min(width+.25,w+(grand?2.9:1.45)) : w+.67
    const run=grand?.41:.33
    const cap=grand?8:raised?5:2
    // Lower doors on steep streets enter the downhill storey. Keep the
    // threshold above local grade, even if the approach is uphill.
    let steps=raised?3:1, street,rise,length
    for(let pass=0;pass<3;pass++){
      length=landing+run*steps
      street=localGrade(0,length)
      const minimum=Math.max(raised?.33:.12,localGrade(0,0)-street+.13)
      rise=Math.max(minimum,Math.min(-street,cap*.166))
      if(pass<2)steps=Math.min(cap,Math.ceil(rise/.17))
    }
    const at = (u,y,d) => flat(u,y+street+rise,d)
    const h = grand ? 2.94 : 2.38
    const glass = ['glass', 'awning', 'canopy'].includes(type)
    const door = historic ? '#58331f' : glass ? '#365e69' : '#4a4032'
    const leaves = w > 1.5 ? 2 : 1
    panel(batch, at, 0, h/2, 0.09, w + 0.25, h, iron)
    // A pair of inset, panelled doors with separate brass pulls.
    for (let i = 0; i < leaves; i++) {
      const dx = (i + 0.5 - leaves/2) * w/leaves
      const leaf = w/leaves - 0.05
      panel(batch, at, dx, h/2, 0.11, leaf, h - 0.06, door)
      panel(batch, at, dx, h*0.67, 0.12, leaf*0.78, h*0.49, '#314854')
      panel(batch, at, dx, h*0.8, 0.13, leaf*0.74, h*0.19, '#567582')
      panel(batch, at, dx, h*0.25, 0.12, leaf*0.78, h*0.25, glass ? '#30444b' : '#37291f')
      block(batch, at, dx + (i === 0 ? 1 : -1)*leaf*0.31, 1.2, 0.17, 0.046, 0.5, 0.08, brass, true)
    }
    const surround = historic || type === 'portico'
    for (const side of [-1, 1]) {
      const u = side*(w/2 + 0.2)
      block(batch, at, u, h/2, 0.17, 0.3, h, 0.35, surround ? trim : iron, true)
      if (surround && main) {
        block(batch, at, u, 0.28, 0.25, 0.45, 0.56, 0.51, trim, true)
        block(batch, at, u, h-0.13, 0.25, 0.49, 0.26, 0.51, trim, true)
      }
    }
    const slab=(from,to,y,color)=>{
      const bottom=Math.min(localGrade(-stairWidth/2,from),localGrade(stairWidth/2,to),street)-street-rise-.24
      block(batch,at,0,(y+bottom)/2,(from+to)/2,stairWidth,y-bottom,to-from,color,true)
    }
    slab(0,landing,0,'#d7c4a9')
    for(let i=0;i<steps;i++){
      const y=-rise*(i+.5)/steps, start=landing+run*i
      slab(start,start+run,y,i%2?'#c4b59f':'#cebea7')
      panel(batch,at,0,y-.023,start+run+.004,stairWidth,.047,'#eee0c6')
    }
    if(raised){
      const [ax,,az]=flat(0,0,0)
      indexApproach(data,{x:ax,z:az,nx,nz,y:batch.level+street+rise,half:stairWidth/2,length,landing,rise})
      for(const sign of [-1,1]){
        const u=sign*(stairWidth/2-.105)
        for(const d of [.24,landing,length-.08]){
          const y=-rise*Math.max(0,(d-landing)/(length-landing))
          block(batch,at,u,y+.4,d,.062,1.06,.062,iron)
        }
        block(batch,at,u,.92,(landing+.24)/2,.085,.08,landing-.24,iron)
        const rail=(x,y,d)=>at(x,y-rise*(d-landing)/(length-landing),d)
        block(batch,rail,u,.92,(length+landing)/2,.085,.08,length-landing+.1,iron)
      }
    }
    if (type === 'arch') carvedArch(batch, at, w, h, trim)
    else {
      const canopy = ['awning', 'glass', 'canopy', 'porch', 'portico'].includes(type)
      const depth = canopy ? 1.7 : 0.47
      const color = type === 'awning' ? orange : type === 'glass' ? '#688184' : trim
      block(batch, at, 0, h+0.11, depth/2, w + 1.05, 0.22, depth, color, true)
      if (type === 'porch' || type === 'portico') {
        for (const side of [-1,1]) {
          const u = side*(w/2+.28), foot = localGrade(u,1.45)-street-rise-.15
          block(batch,at,u,(h+foot)/2,1.45,.26,h-foot,.26,trim)
        }
      }
    }
    if (!main || !name) continue
    const y = type === 'arch' ? h+w/2+0.86 : h + 0.56
    const labelWidth = Math.max(w + 0.8, Math.min(width - 0.22, 8.5, name.length*0.36 + 1.2))
    const fascia=(u,v,d)=>at(u,v,d+(spec.feature==='sun-screen'?.57:.12))
    block(batch, fascia, 0, y, 0.17, labelWidth, 0.7, 0.35, trim, true)
    block(batch, fascia, 0, y+0.39, 0.22, labelWidth + 0.24, 0.12, 0.45, trim, true)
    write(letteringBatch, fascia, name, 0.018, y-0.04, 0.355, labelWidth-0.2, 0.51, '#977a59')
    write(letteringBatch, fascia, name, 0, y-0.02, 0.38, labelWidth-0.2, 0.51, '#331e14')
    write(letteringBatch, fascia, name, 0, y, 0.41, labelWidth-0.2, 0.51, copper)
    const signLevel = localGrade(w/2+2,2.3)
    const signAt = (u,y,d) => flat(u,y+signLevel,d)
    frontSign(batch, letteringBatch, write, signAt, name, w/2+2, 2.3)
  }
}
