const widths = {
  motorway: 13, trunk: 13, primary: 14, secondary: 11, tertiary: 9,
  motorway_link: 6, trunk_link: 6, primary_link: 6, secondary_link: 5.5,
  tertiary_link: 5, residential: 7.2, unclassified: 7, living_street: 5.5,
  service: 4.5, cycleway: 2.8, pedestrian: 5, footway: 2.2, steps: 3, path: 1.8,
}

export function roadWidth(tags) {
  // Clear width between the mapped landscape and seating edges.
  if (tags.highway === 'pedestrian' && tags.name === 'Speedway') return 11.3
  if (tags.name === 'South Mall') return 5.4
  const width = parseFloat(tags.width)
  if (width > 0) return width * (/ft|feet|'/.test(tags.width) ? 0.3048 : 1)
  const lanes = parseInt(tags.lanes, 10)
  if (lanes > 0) return lanes * 3.25 + 0.8
  if (tags.service === 'parking_aisle') return 5.5
  return widths[tags.highway] ?? 4
}

// A ring often includes coplanar points for entrances and path ends.
// Combine adjacent straight runs so that a bay repeats evenly across them.
export function wallCorners(ring, courtyard=false) {
  let twiceArea = 0
  const corners = ring.filter(([x,z], i) => {
    const [a,b] = ring[(i+ring.length-1)%ring.length]
    const [c,d] = ring[(i+1)%ring.length]
    twiceArea += a*z - b*x
    return Math.abs((x-a)*(d-b) - (z-b)*(c-a)) > Math.hypot(c-a,d-b)*0.032
  })
  const pts = corners.length > 2 ? corners : ring.slice()
  if ((twiceArea > 0) !== courtyard) pts.reverse()
  return pts
}

export function pointInRing(x, z, ring) {
  let inside = false
  let [ax, az] = ring[ring.length - 1]
  for (const [bx, bz] of ring) {
    if ((az > z) !== (bz > z) && x < ax + (bx - ax) * (z - az) / (bz - az)) inside = !inside
    ax = bx
    az = bz
  }
  return inside
}

export function pointInPolygon(x, z, rings) {
  if (!pointInRing(x, z, rings[0])) return false
  for (let i = 1; i < rings.length; i++) {
    if (pointInRing(x, z, rings[i])) return false
  }
  return true
}

export function closestPoint(x, z, [ax, az], [bx, bz]) {
  const dx = bx - ax, dz = bz - az
  const t = ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)
  const u = Math.max(0, Math.min(1, t))
  return [ax + u * dx, az + u * dz]
}

export function bounds(points) {
  let left = Infinity, right = -Infinity, top = Infinity, bottom = -Infinity
  for (const [x, z] of points) {
    left = Math.min(left, x)
    right = Math.max(right, x)
    top = Math.min(top, z)
    bottom = Math.max(bottom, z)
  }
  return {left, right, top, bottom}
}

// Distance to a campus site, with a fast rejection outside the query margin.
export function distanceToSite(p,x,z,margin=20){
  const rings=(p.building??p.area)?.rings
  if(!rings)return Math.hypot(p.x-x,p.z-z)
  const b=p.box??=bounds(rings[0])
  if(x<b.left-margin||x>b.right+margin||z<b.top-margin||z>b.bottom+margin)return Infinity
  if(pointInPolygon(x,z,rings))return 0
  let min=Infinity
  for(const ring of rings){
    let a=ring.at(-1)
    for(const b of ring){
      const [u,v]=closestPoint(x,z,a,b)
      min=Math.min(min,Math.hypot(x-u,z-v))
      a=b
    }
  }
  return min
}
