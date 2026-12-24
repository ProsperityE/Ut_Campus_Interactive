import { bounds, closestPoint, pointInPolygon } from './geo.js'

const cell = 32
// Include the longest camera arm at 2× size and 1.8× zoom, plus a trunk radius.
const padding = 46
const key = (a, b) => a + 1024 * b
const index = n => Math.floor(n / cell)
const clamp = (x, lo, hi) => Math.max(lo, Math.min(x, hi))

// Use exactly the same polygons as rendering, including their interior rings.
// Expand the spatial index so collision, chase arm and proximity share a lookup.
export function createCollision(data) {
  const grid = new Map()
  const pedestal = {height: 5, rings: [[[-13.4,135.2],[-9.6,135.2],[-9.6,138.8],[-13.4,138.8]]]}
  const obstacles = [...data.buildings, ...(data.kiosks??[]), ...(data.era?.id==='1883'?[]:[pedestal]), ...data.areas.filter(a => a.tags.amenity === 'fountain')]
  for (const obstacle of obstacles) {
    const {left, right, top, bottom} = bounds(obstacle.rings[0])
    const item = {obstacle, left, right, top, bottom}
    for (let i = index(left-padding); i <= index(right+padding); i++) {
      for (let j = index(top-padding); j <= index(bottom+padding); j++) {
        const id = key(i,j)
        if (!grid.has(id)) grid.set(id, [])
        grid.get(id).push(item)
      }
    }
  }
  function nearby(x,z) {
    return grid.get(key(index(x),index(z))) ?? []
  }
  function within(x,z,b,r) {
    return x > b.left-r && x < b.right+r && z > b.top-r && z < b.bottom+r
  }
  function nearestWall(x,z,rings) {
    let distance = Infinity, wx, wz
    for (const ring of rings) {
      let a = ring.at(-1)
      for (const b of ring) {
        const [px,pz] = closestPoint(x,z,a,b)
        const d = (px-x)**2 + (pz-z)**2
        if (d < distance) {
          wx = px
          wz = pz
          distance = d
        }
        a = b
      }
    }
    return {distance: Math.sqrt(distance), wx, wz}
  }

  function nearest(x,z,range = 22) {
    let found
    for (const item of nearby(x,z)) {
      if (!item.obstacle.name || !within(x,z,item,range)) continue
      const {distance} = nearestWall(x,z,item.obstacle.rings)
      if (distance < range) {
        found = item.obstacle
        range = distance
      }
    }
    return found
  }

  function blocked(x,z,r = 0) {
    return nearby(x,z).some(item => within(x,z,item,r) &&
      (pointInPolygon(x,z,item.obstacle.rings) || (r > 0 && nearestWall(x,z,item.obstacle.rings).distance < r)))
  }

  const {left,top,right,bottom} = data.limits
  function move(startX,startZ,dx,dz,radius) {
    let x = clamp(startX+dx,left,right), z = clamp(startZ+dz,top,bottom)
    // Player steps are shorter than the radius. Project out along the local
    // normal to slide smoothly against diagonal or concave walls.
    for (const item of nearby(x,z)) {
      if (!within(x,z,item,radius)) continue
      const {distance, wx, wz} = nearestWall(x,z,item.obstacle.rings)
      if (distance >= radius) continue
      if (distance < 1e-6) return [startX,startZ]
      x = wx + (x-wx) * (radius+0.001)/distance
      z = wz + (z-wz) * (radius+0.001)/distance
    }
    if (blocked(x,z,radius-0.001)) return [startX,startZ]
    return [x,z]
  }

  // Only the camera sweeps against trunks. The vegetation shader feathers
  // the wider branches and any tree closer to the player than the near plane.
  const trunks=new Map()
  function indexTrunks(records){
    trunks.clear()
    for(const {x,z,kind} of records) {
      if(kind==='shrub')continue
      const trunk={x,z,r:kind==='oak'?1.12:.78}
      for(let i=index(x-padding);i<=index(x+padding);i++)for(let j=index(z-padding);j<=index(z+padding);j++){
        const id=key(i,j)
        if(!trunks.has(id))trunks.set(id,[])
        trunks.get(id).push(trunk)
      }
    }
  }
  function cameraDistance(x,z,dx,dz) {
    const length = Math.hypot(dx,dz)
    let distance = length
    if (length<.01) return distance
    for(const t of trunks.get(key(index(x),index(z)))??[]){
      const u=t.x-x,v=t.z-z,d=(u*dx+v*dz)/length
      if(d<3 || d>distance+t.r)continue
      const overlap=t.r*t.r-(u*u+v*v-d*d)
      if(overlap>0)distance=Math.min(distance,d-Math.sqrt(overlap))
    }
    for (const item of nearby(x,z)) {
      if (!within(x,z,item,length) || !item.obstacle.height) continue
      for (const ring of item.obstacle.rings) {
        let [ax,az] = ring.at(-1)
        for (const [bx,bz] of ring) {
          const ex = bx-ax, ez = bz-az
          const det = dx*ez - dz*ex
          if (Math.abs(det) > 1e-7) {
            const t = ((ax-x)*ez - (az-z)*ex) / det
            const u = ((ax-x)*dz - (az-z)*dx) / det
            if (t >= 0 && t <= 1 && u >= 0 && u <= 1) distance = Math.min(distance,t*length-0.52)
          }
          ax = bx
          az = bz
        }
      }
    }
    return Math.max(0,distance)
  }
  function nearTrunk(x,z,margin) {
    return trunks.get(key(index(x),index(z)))?.some(t=>(t.x-x)**2+(t.z-z)**2<(t.r+margin)**2)
  }
  // Keep the exact coordinates across eras unless the destination has a
  // solid wall or closed building there. Search expanding circles in metres.
  function clearSite(x,z,margin){
    if(!blocked(x,z,margin))return {x,z}
    for(let r=.5;r<200;r+=.5){
      const n=Math.ceil(Math.min(120,8*r))
      for(let i=0;i<n;i++){
        const angle=2*Math.PI*i/n
        const u=x+r*Math.cos(angle),v=z+r*Math.sin(angle)
        if(u<left||u>right||v<top||v>bottom||blocked(u,v,margin)||nearTrunk(u,v))continue
        return {x:u,z:v}
      }
    }
    return {x,z}
  }
  return {clearSite,indexTrunks, move, nearest, cameraDistance, blocked, nearTrunk}
}
