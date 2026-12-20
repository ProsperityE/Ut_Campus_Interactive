import * as THREE from 'three'
import { pointInPolygon } from '../core/geo.js'
import { styleSeed } from '../data/buildings.js'
import { block, frame, panel } from './masonry.js'

export const campus = frame(0, 0, -Math.sin(Math.PI/36), Math.cos(Math.PI/36))

function tileFace(batch, color, points) {
  const [a,b] = points
  const length = Math.hypot(b[0]-a[0], b[2]-a[2])
  if (length < 0.001) return
  const cos = (b[0]-a[0])/length, sin = (b[2]-a[2])/length
  const uv = points.flatMap(([x,,z]) => [(x*cos + z*sin)/3.2, (z*cos - x*sin)/3.2])
  batch.face(points, color, 1, uv)
}

// A half-round ridge casting gives the diagonal hip seams a highlight.
function ridge(batch, a, b, color) {
  const x = b[0]-a[0], z = b[2]-a[2]
  const len = Math.hypot(x,z)
  if (len < .35) return
  const edge = (p,i) => {
    const angle = Math.PI*i/4
    const r = .17*Math.cos(angle)/len
    return [p[0]-z*r, p[1]+.025+.15*Math.sin(angle), p[2]+x*r]
  }
  for (let i=0; i<4; i++) {
    batch.face([edge(a,i),edge(b,i),edge(b,i+1),edge(a,i+1)],color)
  }
}

export function hip(batch, detail, at, box, y, color) {
  const [x1,z1,x2,z2] = box
  const left = x1-0.75, right = x2+0.75, front = z2+0.75, back = z1-0.75
  const run = Math.min(right-left, front-back)/2
  const top = y + Math.min(6.5, run*0.41)
  const a = at(left,y,front), b = at(right,y,front)
  const c = at(right,y,back), d = at(left,y,back)
  const west = at(left+run,top,front-run), east = at(right-run,top,back+run)
  const wide = right-left >= front-back
  ridge(detail,west,east,color)
  ridge(detail,a,west,color)
  ridge(detail,c,east,color)
  ridge(detail,b,wide ? east : west,color)
  ridge(detail,d,wide ? west : east,color)
  if (wide) {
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

function flatDetails(detail, building, spec, triangles, points) {
  const {height:y, rings} = building
  if (y < 3 || !spec.cornice) return
  for (const ring of rings) {
    let [ax,az] = ring.at(-1)
    for (const [bx,bz] of ring) {
      const dx = bx-ax, dz = bz-az, w = Math.hypot(dx,dz)
      if (w > .01) {
        const at = frame((ax+bx)/2,(az+bz)/2,-dz/w,dx/w)
        const t = y + (spec.material === 'parking' ? 1.04 : .53)
        detail.face([at(-w/2,y),at(w/2,y),at(w/2,t),at(-w/2,t)],spec.wall)
        detail.face([at(-w/2-.08,t,.14),at(w/2+.08,t,.14),
          at(w/2+.08,t,-.14),at(-w/2-.08,t,-.14)],spec.trim)
      }
      ax=bx
      az=bz
    }
  }
  if (spec.material === 'parking' || y < 5.5) return
  // A triangle's inscribed circle is wholly on the roof, even on a narrow
  // wing with a courtyard. Orient equipment along its longest edge.
  const fits = []
  const length = (a,b) => Math.hypot(a[0]-b[0],a[2]-b[2])
  for (const tri of triangles) {
    const [a,b,c] = tri.map(i=>points[i])
    const u=length(b,c), v=length(c,a), w=length(a,b)
    const perimeter=u+v+w
    const radius=Math.abs((b[0]-a[0])*(c[2]-a[2])-(c[0]-a[0])*(b[2]-a[2]))/perimeter
    if (!(radius > 3.2)) continue
    const center = i => (a[i]*u+b[i]*v+c[i]*w)/perimeter
    const [p,q] = u>=v && u>=w ? [b,c] : v>=w ? [c,a] : [a,b]
    const d=length(p,q)
    fits.push({radius, at:frame(center(0),center(2),(p[2]-q[2])/d,(q[0]-p[0])/d)})
  }
  fits.sort((a,b)=>b.radius-a.radius)
  for (const {radius,at} of fits.slice(0,3)) {
    const w=Math.min(6,radius*1.15)
    block(detail,at,0,y+.13,0,w+.35,.26,2.52,'#575551')
    block(detail,at,0,y+.88,0,w,1.25,2.2,'#a4a59d')
    block(detail,at,0,y+1.54,0,w+.1,.1,2.32,'#d1d0c8')
    for (let i=0;i<4;i++) panel(detail,at,0,y+.51+i*.22,1.105,w-.42,.15,'#495154')
    for (const x of [-w/4,w/4]) {
      const rim = i => at(x+.69*Math.cos(i*Math.PI/4),y+1.6,.69*Math.sin(i*Math.PI/4))
      for(let i=1;i<7;i++) detail.face([rim(0),rim(i+1),rim(i)],'#434749')
    }
  }
}

// Dobie's map polygon describes the retail center. Estimate a separate
// glass shaft over its Guadalupe side from the two cited exterior views.
export function dobieTower(batch, building, glass) {
  const {x,z,height,floors} = building
  const base = height * 3/floors
  const rise = height - base
  const trim = '#23323d', roof = '#7d8b8b'
  const at = frame(x-11,z+6,-Math.sin(Math.PI/36),Math.cos(Math.PI/36))
  block(batch,at,0,base+rise/2,0,27,rise,27,trim)
  block(batch,at,0,height,0,27,.34,27,roof)
  for (let i = 0; i < 4; i++) {
    const angle = i*Math.PI/2 - Math.PI/36
    const side = frame(x-11,z+6,Math.sin(angle),Math.cos(angle))
    // Narrow returns at each corner sit behind the main glazed bays.
    block(batch,side,0,base+rise/2,15,21,rise,3,trim)
    block(batch,side,0,height,15,21.22,.34,3,roof)
    for (const [u,width,depth,bays] of [[-12,3,13.5,1],[0,21,16.5,7],[12,3,13.5,1]]) {
      panel(batch,side,u,base+rise/2,depth+.025,width-.25,rise-.3,'#8fc0c6',glass,bays,floors-3)
      for (let n=0; n<=bays; n++) {
        block(batch,side,u+width*(n/bays-.5),base+rise/2,depth+.12,.23,rise,.32,trim)
      }
    }
  }
  block(batch,at,0,height+1.1,0,8.4,2.2,6.8,trim)
  block(batch,at,0,height+2.2,0,8.9,.22,7.3,roof)
  return base
}

// Fit a recessed upper wing inside a flat roof. Test a lattice aligned
// with its longest edge so L-shaped wings and open courtyards stay clear.
export function upperWing(batch, building, spec, tile, rows) {
  const {rings,height:h}=building
  if(spec.roof!=='flat'||spec.feature||rows<3||h<11||spec.material==='parking')return h
  const seed=styleSeed(building)
  if(!spec.tower && seed%4===0)return h
  const {at,box:[l,n,r,s]}=rectangle(rings[0])
  const stepX=(r-l)/16, stepZ=(s-n)/16
  if(Math.min(stepX,stepZ)<.6)return h
  const runs=Array(16).fill(0)
  let best=0, rect
  for(let j=1;j<16;j++){
    for(let i=1;i<16;i++){
      const [x,,z]=at(l+stepX*i,0,n+stepZ*j)
      runs[i]=pointInPolygon(x,z,rings)?runs[i]+1:0
      let depth=runs[i]
      for(let a=i;a>0 && depth>0;a--){
        depth=Math.min(depth,runs[a])
        const area=(i-a)*(depth-1)
        if(area>best && (i-a)*stepX>=6 && (depth-1)*stepZ>=5){
          best=area
          rect=[l+(a+i)*stepX/2,n+(2*j-depth+1)*stepZ/2,(i-a)*stepX,(depth-1)*stepZ]
        }
      }
    }
  }
  if(!rect)return h
  const [cx,cz,width,depth]=rect
  // The upper volume consumes whole floors from the same envelope.
  const floors=Math.min(spec.tower ? 1+seed%3 : 1, Math.max(1,Math.floor(rows/4)))
  const rise=h*floors/rows, base=h-rise
  const w=width*(spec.tower?.88:.74),d=depth*(seed%2?.85:.68)
  const x=cx+(seed%2?1:-1)*(width-w)/2
  block(batch,at,x,base+rise/2,cz,w,rise,d,spec.wall)
  for(const sign of [-1,1]){
    panel(batch,at,x,base+rise/2,cz+sign*(d/2+.025),w-.2,rise,spec.trim,tile,Math.max(1,Math.round(w/spec.bay)),floors)
    const side=(u,y,v)=>at(x+sign*(w/2+v),y,cz+u)
    panel(batch,side,0,base+rise/2,.025,d-.2,rise,spec.trim,tile,Math.max(1,Math.round(d/spec.bay)),floors)
  }
  block(batch,at,x,h-.1,cz,w+.5,.27,d+.5,spec.trim)
  // Stair core and screened mechanical penthouse. Vary the cap silhouette.
  const u=x+(seed%2?1:-1)*w*.26
  const top=spec.tower?2.6+(seed%5)*.54:1.7
  const a=Math.min(w*.4,9),b=Math.min(d*.68,6)
  block(batch,at,u,h+top/2,cz,a,top,b,seed%2?spec.trim:spec.wall)
  for(const sign of [-1,1])for(let i=0;i<4;i++)
    panel(batch,at,u,h+.44+i*.26,cz+sign*(b/2+.03),a*.8,.16,'#465154')
  block(batch,at,u,h+top,cz,a+.48,.23,b+.48,spec.trim)
  if(spec.tower && seed%2){
    for(let i=-1;i<=1;i++)block(batch,at,u+i*a*.37,h+top+.97,cz,.14,1.94,.14,'#757879')
    block(batch,at,u,h+top+1.97,cz,a,.16,b*.91,'#596264')
  }
  return base
}

export function roof(batch, building, spec, detail) {
  const {rings, height} = building
  const shapes = rings.map(ring => ring.map(([x,z]) => new THREE.Vector2(x,z)))
  const triangles = THREE.ShapeUtils.triangulateShape(shapes[0], shapes.slice(1))
  const points = rings.flat().map(([x,z]) => [x,height,z])
  if (spec.roof === 'hip') {
    if (spec.hips) {
      spec.hips.forEach((box,i) => hip(batch, detail, campus, box, height + i*0.032, spec.roofColor))
    } else {
      const { at,box,fill } = rectangle(rings[0])
      if (fill > 0.89 && rings.length === 1) hip(batch, detail, at, box, height, spec.roofColor)
      else {
        pitchedSurface(batch, rings, triangles, points, height, spec.roofColor)
        return
      }
    }
  } else flatDetails(detail,building,spec,triangles,points)
  for (const [a,b,c] of triangles) batch.face([points[a],points[c],points[b]], spec.roofColor)
}
