export const origin = { lat: 30.2861, lon: -97.7394 }
const rad = Math.PI / 180
const latitude = origin.lat * rad
// Local WGS84 radii of curvature, evaluated at the Tower.
const eccentricitySq = 0.00669437999014
const w = Math.sqrt(1 - eccentricitySq * Math.sin(latitude) ** 2)
const east = rad * 6378137 * Math.cos(latitude) / w
const south = rad * 6378137 * (1 - eccentricitySq) / w ** 3
export const cm = n => Math.round(n * 100) / 100
export const project = ([lon, lat]) => [cm((lon - origin.lon) * east), cm((origin.lat - lat) * south)]
