import {bounds,closestPoint,pointInPolygon,roadWidth,wallCorners} from '../src/core/geo.js'
import {cm} from './projection.js'

// A point in a food court is not a street address. Keep the surveyed
// coordinates and a separate, reachable sidewalk entrance for travel.
const venue = new Set(['museum','attraction','theatre','cinema'])
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const near=(s,b,r)=>s.x>b.left-r && s.x<b.right+r && s.z>b.top-r && s.z<b.bottom+r

function sidewalk(s,paths) {
  let best=Infinity, approach
  for(const p of paths){
    const [x,z]=closestPoint(s.x,s.z,p.a,p.b)
    const dx=x-s.x, dz=z-s.z, d=Math.hypot(dx,dz)
    if(d<.1 || (s.nx!==undefined && (dx*s.nx+dz*s.nz)<.45*d))continue
    const score=d+(p.walk?0:12)
    if(score<best){best=score;approach={nx:dx/d,nz:dz/d}}
  }
  return {cost:Math.min(45,best),...approach}
}

// Bike stations can be surveyed on the curb or inside a transit office.
// Place the dock parallel to the nearest clear sidewalk.
function dock(s,paths,boxes){
  let best=Infinity, door
  const roads=paths.filter(p=>!p.walk)
  for(const {a,b,tags} of paths){
    if(tags.highway!=='footway'||tags.footway==='crossing')continue
    const [u,v]=closestPoint(s.x,s.z,a,b)
    const len=Math.hypot(b[0]-a[0],b[1]-a[1])
    if(len<3)continue
    for(const dir of [-1,1]){
      const nx=dir*(b[1]-a[1])/len,nz=dir*(a[0]-b[0])/len
      const x=u-nx*.82,z=v-nz*.82
      const score=distance({x,z},s)
      if(score>=best)continue
      if(roads.some(p=>{
        const [a,b]=closestPoint(x,z,p.a,p.b)
        return Math.hypot(a-x,b-z)<roadWidth(p.tags)*.5+1.1
      }))continue
      if(boxes.some(box=>near({x,z},box,4)&&[-2,0,2].some(d=>pointInPolygon(x+nx*d,z+nz*d,box.b.rings))))continue
      best=score
      door={x:cm(x-nx*.96),z:cm(z-nz*.96),nx,nz,width:3}
    }
  }
  return door
}

function wallSlots(b,sides,neighbors,paths,shops) {
  const taken=[], result=[]
  const onDrag=b.x < -222-.087*b.z && b.x > -287-.087*b.z
  for(const s of shops){
    let best=Infinity, slot
    for(const wall of sides){
      const {a,b:end,nx,nz,width}=wall
      if(width<3.4)continue
      const max=Math.min(16,width-.36)
      const n=2*Math.floor(width/9)+1
      for(let i=0;i<n;i++){
        const offset=width*(i+.5)/n
        const x=cm(a[0]+(end[0]-a[0])*offset/width), z=cm(a[1]+(end[1]-a[1])*offset/width)
        const pos={x,z,nx,nz}
        let span=Math.min(max,2*Math.min(offset,width-offset)-.35)
        for(const used of taken)span=Math.min(span,2*distance(pos,used)-used.width-.4)
        if(span<3)continue
        if([.9,3.2].some(d=>neighbors.some(other=>pointInPolygon(x+nx*d,z+nz*d,other.rings))))continue
        const main=b.doors[0]
        const mapped=main.kind!=='inferred' && nx*main.nx+nz*main.nz>.96
        const drag=onDrag && nx>.85 && Math.abs(x+222+.087*z)<32
        const score=sidewalk(pos,paths).cost + distance(s,pos)*(shops.length>1?1:.27)
          -span*.65 - (drag?19:0) - (mapped&&shops.length===1?9:0)
        if(score<best){
          best=score
          slot={...pos,width:cm(span)}
        }
      }
    }
    if(slot)taken.push(slot)
    result.push({id:s.id,host:b.id,type:slot?'store':'inside',door:slot??b.doors[0]})
  }
  return result
}

export function planStores(shops,buildings,paths,walls){
  const hosts=new Map(),sites=[]
  const boxes=buildings.map(b=>({...bounds(b.rings[0]),b}))
  const nearby=(pos,r)=>paths.filter(p=>near(pos,p,r))
  for(const s of shops){
    const host=buildings.find(b=>b.id===s.osmId) ??
      boxes.find(box=>near(s,box,.05)&&pointInPolygon(s.x,s.z,box.b.rings))?.b
    if(!host || s.category==='bicycle_rental'){
      const {nx=1,nz=0,cost}=sidewalk(s,nearby(s,45))
      const type=s.category==='bicycle_rental'?'rack':venue.has(s.category)?'sign':'stall'
      const anchor=type==='rack'?dock(s,nearby(s,35),boxes):null
      const door=anchor??{x:s.x,z:s.z,nx,nz,width:3.65}
      if(type==='stall')door.apron=cm(Math.max(1.5,Math.min(5,cost)))
      sites.push({id:s.id,type,door})
      continue
    }
    if(!hosts.has(host))hosts.set(host,[])
    hosts.get(host).push(s)
  }
  for(const [b,items] of hosts){
    // Academic buildings keep their authored main entrances. A directory
    // beside the door identifies indoor tenants without replacing the facade.
    if((/^[A-Z]/.test(b.ref)&&b.ref!=='D21') || items.some(s=>venue.has(s.category))){
      for(const s of items)sites.push({id:s.id,host:b.id,type:'inside',door:b.doors[0]})
      continue
    }
    const r=Math.max(...b.rings[0].map(([x,z])=>Math.hypot(x-b.x,z-b.z)))
    const neighbors=boxes.filter(box=>near(b,box,r+5)).map(box=>box.b)
    sites.push(...wallSlots(b,walls(wallCorners(b.rings[0])),neighbors,nearby(b,r+40),items))
  }
  return sites
}
