import table from '../src/data/building-heights.json' with {type:'json'}

const curated = new Map(table.map(row => [row.id, row]))

// A stable draw per OSM object keeps adjacent buildings varied without
// changing the skyline on reload, between eras or after an export reorder.
export function variedHeight(id, nominal) {
  let hash = 2166136261
  for (const char of id) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619)
  hash = Math.imul(hash ^ (hash >>> 16), 0x85ebca6b)
  const fraction = ((hash ^ (hash >>> 13)) >>> 0) / 0x100000000
  const cm = Math.round(nominal * (85 + 30 * fraction))
  return Math.max(Math.ceil(85 * nominal), Math.min(Math.floor(115 * nominal), cm)) / 100
}

// Estimates for footprints lacking both a height and an above-ground level
// count. Use net floor plate area so inner courts and angled wings don't
// inflate the size class. The returned audit is build-time data only.
function footprint(rings) {
  let area = 0
  for (const [i, ring] of rings.entries()) {
    let twice = 0, [ax, az] = ring.at(-1)
    for (const [x, z] of ring) {
      twice += ax*z - az*x
      ax = x
      az = z
    }
    area += (i ? -1 : 1) * Math.abs(twice) / 2
  }
  return area
}

// Some West Campus towers and courtyard apartments share equally large
// footprints. Separate the two massing classes before estimating storeys.
const tallHousing = new Set(['Rise at West Campus', 'Union on San Antonio', 'Yugo Austin Waterloo'])
const midHousing = new Set(['The Standard', 'Villas on Rio', 'Torre Student Living', 'Signature 1909'])

function estimate({landmark, tags, x, z, name, ref}, area) {
  const type = tags.building
  // Preserve reference dimensions used by custom geometry.
  if (landmark === 'petal') return [7.6, 'Blanton shade structure']
  if (landmark === 'stadiumWing') return [type === 'university' ? 15.2 : 19, 'DKR adjoining wing']
  if (landmark === 'mca') return [28, 'Moody arena envelope']
  if (landmark === 'pac' || landmark === 'jes') return [15.2, 'Authored podium']

  // Use the midpoint of the type's story range as the baseline. Apply
  // the single ±15% allowance to that baseline after classification.
  function floors(label, min, max, pitch) {
    const count = Math.round((min + max) / 2)
    return [count * pitch, `${label} (${count} × ${pitch} m)`]
  }

  if (type === 'roof' || tags.amenity === 'shelter') return floors('Shelter', 1, 1, area > 60 ? 4.3 : 3.3)
  if (tags['tower:type'] === 'observation') return floors('Observation platform', 2, 3, 3.6)
  if (type === 'bridge') return [6, 'Elevated crossing']
  if (type === 'guardhouse' || /checkpoint/i.test(name)) return floors('Security booth', 1, 1, 3.5)
  if (type === 'greenhouse' || type === 'shed') return floors('Light outbuilding', 1, 1, 3.3)
  if (type === 'grandstand') return floors('Bleachers', 2, 3, 3.6)
  if (type === 'stadium') return floors('Sports stand', 3, 5, 4.1)
  if (type === 'parking' || tags.parking === 'multi-storey' || type === 'garage' && area > 500) {
    return floors('Parking decks', 4, area > 2500 ? 8 : 6, 3.1)
  }
  if (type === 'garage') return floors('Private garage', 1, 1, 3.5)
  if (type === 'fire_station') return floors('Vehicle bay', 1, 1, 6.3)
  if (type === 'church' || tags.amenity === 'place_of_worship') {
    return floors('Worship hall', 1, 1, area > 800 ? 13.6 : 9.1)
  }
  if (tags.tourism === 'hotel') return floors('Hotel', 6, 11, 3.5)
  if (tags.tourism === 'artwork') return [7.6, 'Blanton art pavilion']
  if (type === 'residential' || type === 'apartments') {
    if (tallHousing.has(name)) return floors('West Campus tall housing', 24, 30, 3.2)
    if (midHousing.has(name)) return floors('West Campus student tower', 15, 19, 3.3)
    if (area < 900) return floors('Small apartment block', 2, 4, 3.3)
    return floors('Courtyard housing', 5, 8, 3.3)
  }
  if (type === 'dormitory') return floors('Residence hall', 3, area > 2000 ? 7 : 4, 3.5)
  if (type === 'detached' || type === 'house' || /Wahrenberger House/.test(name)) {
    return floors('House', 2, 2, 3.4)
  }
  if (tags.sport) return floors('Indoor sports hall', 1, 1, area > 3500 ? 17 : 12)
  if (type === 'hospital') return floors('Medical facility', area > 4500 ? 7 : 5, 9, 4.3)
  if (type === 'university') {
    if (['ECJ', 'CPE'].includes(ref)) return floors('Engineering tower', 8, 11, 4.2)
    if (/auditorium|recital|museum/i.test(name)) return floors('Large public rooms', 3, 4, 4.7)
    if (area < 500) return floors('Academic annex', 1, 2, 4)
    if (area < 1200 || /alumni|police|conference|deposit/i.test(name)) return floors('Low hall', 2, 3, 4)
    return floors('Academic block', 3, 5, 3.9)
  }
  if (type === 'office' || type === 'public' || /courts facility/i.test(name)) {
    return floors('Office or civic block', 4, area > 1500 ? 10 : 6, 4.1)
  }
  if (type === 'commercial' || type === 'retail' || tags.shop || tags.amenity ||
      x < -180 && x > -310 && z < 530 && area > 65) {
    return floors('Street frontage', 1, area > 160 ? 2 : 1, 4.3)
  }
  if (area < 85) return floors('Small structure', 1, 1, 3.6)
  if (x < -310 && z < 500 && area < 1200) return floors('West Campus house', 2, 3, 3.3)
  if (area < 500) return floors('Low-rise footprint', 1, 2, 3.8)
  if (area < 1500) return floors('Medium footprint', 2, 4, 3.8)
  return floors('Large footprint', 4, 6, 3.9)
}

function csvField(value) {
  return typeof value === 'string' ? '"' + value.replaceAll('"', '""') + '"' : value
}

export function assignHeights(buildings) {
  const audit = ['osm_id,ref,name,building,x_east_m,z_south_m,area_m2,height_m,estimate_basis,nominal_m']
  for (const b of buildings) {
    const height = parseFloat(b.tags.height)
    const levels = parseFloat(b.tags['building:levels'])
    const row = curated.get(b.id)
    if (row) {
      b.height = row.heightMeters
      b.floors = row.floors
      b.heightSource = 'curated'
      const tower = curated.get(b.id + '#tower')
      if (tower) b.towerHeight = tower.heightMeters
    } else if (height > 0) {
      b.heightSource = 'height'
      const metres = height * (/'|ft|feet/i.test(b.tags.height) ? .3048 : 1)
      b.height = metres
    } else if (levels > 0) {
      b.heightSource = 'levels'
      b.height = levels * 38 / 10
    } else if (b.tags.underground === 'yes' || (levels === 0 && b.tags['building:levels:underground'])) {
      // Only the lip projects above the ground.
      b.heightSource = 'underground'
      b.height = .35
    } else {
      const area = footprint(b.rings)
      const [nominal, basis] = levels === 0 && b.tags.building === 'grandstand'
        ? [7, 'Open bleachers'] : estimate(b, area)
      b.heightSource = 'default'
      b.height = variedHeight(b.id, nominal)
      const fields = [b.id, b.ref, b.name, b.tags.building, b.x, b.z, Math.round(area), b.height, basis, +nominal.toFixed(2)]
      audit.push(fields.map(csvField).join(','))
    }
  }
  return audit.join('\n') + '\n'
}
