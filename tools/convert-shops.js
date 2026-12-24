import {readFileSync, writeFileSync} from 'node:fs'
import {project} from './projection.js'

const source = JSON.parse(readFileSync(new URL('../data/shops.geojson', import.meta.url)))
const shops = [], addresses = new Map()
let unnamed = 0, duplicates = 0
// Keep an enclosing way in preference to a duplicate point. It identifies
// the actual building in the campus export, even when its centroid is inset.
const rank = f => Number(f.id.startsWith('node/'))
for (const f of source.features.sort((a,b) => rank(a)-rank(b))) {
  const tags = f.properties
  const name = tags.name?.trim().replace(/\s+/g,' ')
  if (!name) { unnamed++; continue }
  if (f.geometry.type !== 'Point') throw Error('Export OSM points and feature centers for '+f.id)
  const [x,z] = project(f.geometry.coordinates)
  if (!Number.isFinite(x+z)) throw Error('Invalid coordinates for '+f.id)
  const osmId = f.id
  const kind = tags.amenity || tags.shop || tags.tourism || tags.leisure
  const category = !kind || kind === 'yes' ? 'retail' : kind
  const address = tags['addr:housenumber'] && tags['addr:street']
    ? [tags['addr:housenumber'], tags['addr:street'], tags['addr:unit']].join(' ').toLowerCase() : null
  const key = name.normalize('NFKC').toLowerCase()
  const duplicate = shops.some(s => {
    if (s.osmId === osmId) return true
    if (s.name.normalize('NFKC').toLowerCase() !== key || s.category !== category) return false
    const distance = Math.hypot(s.x-x,s.z-z)
    return distance < 3 || (address && address === addresses.get(s.osmId) && distance < 35)
  })
  if (duplicate) { duplicates++; continue }
  addresses.set(osmId,address)
  shops.push({id:'shop-'+osmId.replace('/','-'), name, category, x, z, osmId})
}
writeFileSync(new URL('../src/data/shops.json',import.meta.url),
  '[\n  '+shops.map(s=>JSON.stringify(s)).join(',\n  ')+'\n]\n')
console.log(`Converted ${shops.length} listings, skipped ${unnamed} unnamed and ${duplicates} duplicates.`)
