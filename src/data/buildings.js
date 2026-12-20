// Dimensions in metres. One bay can contain several windows. A null row
// count follows surveyed levels or, when absent, the local storey height.
const historic = {
  material: 'limestone', wall: '#edcf9c', trim: '#ffedc3', glass: '#456575',
  roof: 'hip', roofColor: '#bd4b29', bay: 3.7, columns: 1, rows: null,
  arches: 'ground', cornice: 'carved', entrance: 'arch', opening: 0.54
}
const brick = {
  ...historic, material: 'brick', wall: '#ba7954', trim: '#f0d6ac', bay: 4.3,
  roof: 'flat', roofColor: '#a99786', columns: 2, arches: false,
  cornice: 'stone', entrance: 'portico', opening: 0.68
}
const concrete = {
  ...brick, material: 'concrete', wall: '#c2b6a3', trim: '#e1d6bd', bay: 4.8,
  columns: 1, cornice: 'slab', entrance: 'canopy', opening: 0.52, glass: '#324954'
}
const modern = {
  ...concrete, material: 'panel', wall: '#dfccac', trim: '#eeebe0', bay: 5.8,
  columns: 3, cornice: 'metal', entrance: 'glass', opening: 0.86, glass: '#517d8a'
}
const dorm = {
  ...brick, wall: '#b98764', trim: '#f1dfc1', opening: 0.61, bay: 3.5,
  columns: 2, cornice: 'slab', entrance: 'canopy'
}
const shop = {
  ...brick, material: 'stucco', wall: '#e1b484', trim: '#e6d1b5', bay: 5.2,
  columns: 2, entrance: 'awning', opening: 0.85, cornice: 'metal'
}

export const archetypes = {
  historic, brick, concrete, modern, dorm, shop,
  curtain: { ...modern, material: 'glass', wall: '#658a96', trim: '#8fa6ac', opening: 0.98, bay: 4.5 },
  garage: { ...concrete, material: 'parking', columns: 1, bay: 6.7, opening: 0.88, entrance: 'garage' },
  house: { ...historic, material: 'siding', wall: '#ebddbc', roofColor: '#766556', bay: 3.1, arches: false, cornice: 'eaves', entrance: 'porch' },
  chapel: { ...historic, wall: '#e9c897', roofColor: '#975034', bay: 3.9, arches: 'all', opening: 0.42, columns: 2 },
  workshop: { ...concrete, material: 'metal', wall: '#acb6ae', bay: 7.6, opening: 0.35, entrance: 'garage', cornice: 'metal' },
  medical: { ...modern, material: 'limestone', wall: '#e9dbc1', opening: 0.82, bay: 5.4, columns: 4 },
  canopy: { ...concrete, material: 'metal', wall: '#838c8b', opening: 0, entrance: null, cornice: null }
}

// Authored multi-wing roof ridges are in the campus street grid, rotated
// about five degrees clockwise relative to true north, [left,north,right,south].
export const landmarks = {
  d21: { ...concrete, wall:'#dbd4c6', trim:'#c2bab1', glass:'#364247', bay:4.2,
    opening:.46, entrance:'glass', feature:'dobie-podium' },
  mai: { ...historic, name: 'Main Building', rows: 2, columns: 2, feature: 'clock tower, lantern colonnade and observation deck' },
  gea: {
    ...historic, name: 'Mary E. Gearing Hall', wall:'#ebd1a5', arches:false,
    columns:2, rows:4, bay:4.4, feature:'gearing-court',
    hips:[[-24,-196,28,-180],[-24,-182,-10,-163],[14,-182,28,-164]]
  },
  unb: {
    ...historic, name: 'Texas Union', wall: '#eaca94', trim: '#f6e1be', columns: 2,
    bay: 5, rows: 3, arches: 'all', feature: 'union-balconies', gallery: false,
    hips: [[-189,-87,-155,22],[-183,-118,-166,-71],[-203,-59,-171,-35],[-182,6,-135,24]]
  },
  gre: {
    ...historic, name: 'Gregory Gymnasium', material: 'brick', wall: '#ca9162', trim: '#ffe3b4',
    columns: 2, rows: 2, arches: 'all', bay: 5.7, opening: 0.64, feature: 'field-house',
    hips: [[264,160,326,214],[321,164,376,203]]
  },
  btl: {
    ...historic, name: 'Battle Hall', wall: '#f4d99e', trim: '#fff0c1', bay: 4.9, columns: 2,
    rows: 2, arches: 'upper', opening: 0.7, feature: 'decorated-loggia',
    hips: [[-86,62,-67,105],[-101,70,-76,97]]
  },
  sut: {
    ...historic, name: 'Sutton Hall', wall: '#e9c388', roofColor: '#aa4127',
    bay: 5.7, columns: 3, rows: 3, arches: 'upper', opening: 0.77,
    entrance: 'portico', feature: 'decorated-loggia'
  },
  gar: {
    ...historic, name: 'Garrison Hall', wall: '#efcf99', bay: 4, columns: 2, rows: 4,
    arches: 'ground', feature: 'tile-medallions', hips: [[71,84,122,105],[71,93,92,115]]
  },
  wel: {
    ...historic, name: 'Welch Hall', material:'brick', wall: '#bb7754', bay: 4.6, columns: 2, rows: 4, arches:false,
    cornice: 'stone', entrance: 'portico', feature: 'lab-lanterns',
    hips: [[97,-132,192,-108],[98,-117,121,-59],[107,-77,184,-59],[169,-121,192,25],[145,-32,178,-6]]
  },
  pai: {
    ...historic, name: 'Painter Hall', wall: '#e2ba87', bay: 3.7, rows: 4,
    roofColor: '#b95334', arches: 'upper', feature: 'observatory',
    hips: [[19,-132,83,-109],[62,-124,81,-70],[50,-90,81,-70]]
  },
  pcl: {
    ...concrete, name: 'Perry-Castañeda Library', wall: '#ccb996', bay: 5.2, rows: 6,
    columns: 2, opening: 0.6, glass: '#273b42', entrance: 'portico', feature: 'concrete-ribbons'
  },
  fac: {
    ...concrete, name: 'Flawn Academic Center', material: 'limestone', wall: '#e8c695',
    glass: '#42676c', rows: 5, bay: 4.3, columns: 2, opening: 0.73,
    entrance: 'glass', feature: 'sun-screen'
  },
  hrc: {
    ...concrete, name: 'Harry Ransom Center', material: 'ribbed', wall: '#d3bfaa', trim: '#dfd4b9',
    rows: 3, columns: 3, bay: 6.1, opening: 0, entrance: 'glass', feature: 'etched-glass'
  },
  gdc: {
    ...modern, name: 'Gates Dell Complex', wall: '#edd1a8', rows: 6, columns: 4, bay: 7.1,
    glass: '#4b8293', opening: 0.81, feature: 'atrium-bridge'
  },
  eer: {
    ...modern, name: 'Engineering Education and Research Center', wall: '#e9d2ad',
    columns: 4, rows: 8, bay: 7.6, opening: 0.91, feature: 'glass-spine'
  },
  pma: {
    ...concrete, name: 'Physics, Math & Astronomy', wall: '#d1bb96', rows: 14,
    bay: 3, opening: 0.58, columns: 1, entrance: 'portico', feature: 'service-core'
  },
  jes: {
    ...dorm, name: 'Jester Center', wall: '#bc8463', columns: 2, rows: 3,
    opening: 0.74, bay: 4.6, feature: 'jester-arcade'
  },
  jcd: {
    ...dorm, wall: '#bd875d', columns: 2, bay: 3.9, opening: 0.68,
    feature: 'jester-arcade'
  },
  wcp: {
    ...historic, name: 'Student Activity Center', wall: '#e7d7b7', glass: '#49777f',
    rows: 4, columns: 1, arches:false, opening:.32, bay: 4, feature: 'roof-court',
    hips:[[236,101,291,125],[318,65,348,144]]
  },
  std: { ...concrete, name: 'Darrell K Royal–Texas Memorial Stadium', bay: 8, rows: 9, feature: 'decked bowl and video board' },
  mca: { ...modern, name: 'Moody Center', wall: '#b98859', roofColor: '#78756c', rows: 3, feature: 'ribbed arena canopy' },
  lbj: { ...concrete, name: 'LBJ Presidential Library', opening: 0, material: 'travertine', wall: '#f2e9ce', rows: 10, entrance: 'glass', feature: 'recessed top band' },
  bma: { ...historic, name: 'Blanton Museum of Art', rows: 5, bay: 5, feature: 'vaulted arcade and sculptural shades' },
  pac: { ...modern, name: 'Bass Concert Hall', rows: 5, material: 'glass', wall: '#477483', opening: 0.95, feature: 'glass foyer and fly tower' },
  // Six historic academic halls framing South Mall.
  cal: { ...historic, wall: '#f2d4a1', bay: 4.4, columns: 2, rows: 4, feature: 'tile-medallions', hips: [[-79,148,-60,222],[-86,175,-32,194]] },
  mez: { ...historic, wall: '#ebcc97', columns: 2, bay: 4.6, rows: 3, feature: 'tile-medallions', hips: [[59,149,80,223],[34,176,82,195]] },
  hma: { ...historic, name:'Hogg Memorial Auditorium', bay:4.7, rows:2, columns:2,
    wall:'#efd0a2', arches:'all', feature:'tile-medallions', entrance:'portico' },
  par: { ...historic, columns: 2, rows: 4, bay: 4.1, feature: 'union-balconies' },
  bat: { ...historic, columns: 2, rows: 4, bay: 4.1, feature: 'union-balconies' },
  ben: { ...historic, columns: 2, rows: 3, bay: 4.6, feature: 'decorated-loggia' },
  hrh: { ...historic, columns: 2, rows: 3, bay: 4.6, feature: 'decorated-loggia' }
}

// Reuse a small set of atlas layers. The massing seed is independent of
// the finish, so even towers sharing a cladding system have different tops.
const brickVariants = [
  brick,
  {...brick,wall:'#9d563b',trim:'#d9bda1',bay:3.75,columns:1,opening:.59},
  {...brick,wall:'#b68160',trim:'#e0c9ac',bay:5.25,columns:3,opening:.78},
  {...brick,wall:'#975948',trim:'#e1d9c6',bay:4.7,columns:2,opening:.56,entrance:'canopy'},
  {...brick,wall:'#ce9872',trim:'#e9d8b7',bay:3.9,columns:1,arches:'ground'},
]
const towerVariants = [
  {...dorm,wall:'#a26648',trim:'#f1debf',glass:'#3c5661',bay:4.4,tower:1},
  {...modern,wall:'#d7cbb4',trim:'#656564',glass:'#598394',bay:5.4,tower:2},
  {...concrete,wall:'#d5d0bf',trim:'#e5d8c1',glass:'#335062',bay:4.1,columns:2,opening:.75,tower:3},
  {...modern,wall:'#52636d',trim:'#c1b296',glass:'#648497',bay:6.3,tower:4},
  {...dorm,wall:'#824338',trim:'#c4ae91',bay:3.6,columns:1,tower:5},
]
const towerNames=new Map([['The Castilian',0],['Skyloft Austin',1],['2400 Nueces',2],
  ['Moontower',3],['Inspire on 22nd',4],['Union on 24th',1]])
export function styleSeed(building) {
  return Math.abs(Math.round(building.x*1373+building.z*3011))
}

export function buildingStyle(building) {
  const { ref, name, tags, height, rings } = building
  const authored = landmarks[building.landmark] ?? landmarks[ref?.toLowerCase()]
  if (authored) return authored

  const type = tags.building
  const [x, z] = rings[0][0]
  const seed=styleSeed(building)
  const masonry=brickVariants[seed%brickVariants.length]
  if (type === 'roof' || type === 'pavilion') return archetypes.canopy
  if (type === 'garage' || type === 'parking' || /garage/i.test(name)) return archetypes.garage
  if(height>=32 && !['hospital','church','service'].includes(type))
    return towerVariants[towerNames.get(name)??seed%towerVariants.length]
  if (type === 'hospital') return archetypes.medical
  if (type === 'service' || /plant|chilling|cooling/i.test(name)) return archetypes.workshop
  if (type === 'church' || type === 'mosque' || /chapel/i.test(name)) return archetypes.chapel
  if (tags['roof:shape'] === 'hipped') return historic
  if (/dormitory|apartments/.test(type) || height > 35 && x < -200) return dorm
  if (/house|detached/.test(type)) return archetypes.house
  if (type === 'university' || ref && x > -190 && z < 650) {
    if (/laborator|engineering|science|computer|medical|technology|media/i.test(name)) return modern
    if (height > 26) return concrete
    if (x < 235 && z > -350 && z < 260 || /hall|memorial|museum/i.test(name)) return historic
    return masonry
  }
  if (height > 38 || type === 'office') return archetypes.curtain
  if (height > 20 || type === 'government' || type === 'public') return concrete
  if (type === 'retail' || type === 'commercial' || (x < -190 && x > -315 && z < 570)) return shop
  if (height < 5) return archetypes.workshop
  if (height < 11 && x < -310) return archetypes.house
  return masonry
}
