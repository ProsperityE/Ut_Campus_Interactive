// A small spatial index shared by hoof support, planting and travel.
// Collision still uses the mapped walls. The ramp follows the stair nosings.
const key=(x,z)=>Math.floor(x/12)+Math.floor(z/12)*2048
export function indexApproach(data, flight) {
  const grid=data.approaches??=new Map()
  const {x,z,half,length}=flight
  const radius=half+length+1
  const ids=new Set()
  for(const u of [x-radius,x,x+radius])for(const v of [z-radius,z,z+radius])ids.add(key(u,v))
  for(const k of ids){
    if(!grid.has(k))grid.set(k,[])
    grid.get(k).push(flight)
  }
}

export function approachAt(data,x,z,margin=0){
  const flights=data.approaches?.get(key(x,z))
  if(!flights)return
  for(const f of flights){
    const u=x-f.x,v=z-f.z
    const d=u*f.nx+v*f.nz
    if(d< -margin||d>f.length+margin||Math.abs(u*f.nz-v*f.nx)>f.half+margin)continue
    return f.y-f.rise*Math.max(0,(d-f.landing)/(f.length-f.landing))
  }
}
