import {landmarks} from '../data/buildings.js'
import {closestPoint} from '../core/geo.js'

// Signed horizontal clearance in metres. Negative values are inside a view.
// Reserve room for the canopy, not just the centre of a trunk.
export function sightlines(data) {
  const walks = []
  if (data.era?.id !== '1883') {
    walks.push([[0, 0], [-22, 244], 10],            // Tower to Littlefield
      [[-69, 103], [51, 114], 9],                    // cross arm of Main Mall
      [[-182, 30], [-31, 43], 5.8])                 // West Mall from the Union
    for (const {points,tags} of data.lines) {
      if (tags.name !== 'Speedway') continue
      for (let i=1; i<points.length; i++) walks.push([points[i-1],points[i],4.3])
    }
  }
  const doors = []
  for (const b of data.buildings) {
    if (!(landmarks[b.landmark] || landmarks[b.ref?.toLowerCase()] || b.landmark==='old')) continue
    const door=b.doors?.find(d=>d.main) ?? b.doors?.[0]
    if (door) doors.push(door)
  }
  return (x,z) => {
    let clearance=Infinity
    for (const [a,b,width] of walks) {
      if (x<Math.min(a[0],b[0])-32 || x>Math.max(a[0],b[0])+32 ||
          z<Math.min(a[1],b[1])-32 || z>Math.max(a[1],b[1])+32) continue
      const [u,v]=closestPoint(x,z,a,b)
      clearance=Math.min(clearance,Math.hypot(x-u,z-v)-width)
    }
    for (const d of doors) {
      const dx=x-d.x, dz=z-d.z
      const along=dx*d.nx+dz*d.nz, across=Math.abs(dx*d.nz-dz*d.nx)
      if (along < -14 || along > 74 || across > 24) continue
      const t=Math.max(0,Math.min(60,along))
      const edge=across-(2.6+t*7.4/60)
      clearance=Math.min(clearance, t===along ? edge : Math.hypot(along-t,Math.max(0,edge)))
    }
    return clearance
  }
}
