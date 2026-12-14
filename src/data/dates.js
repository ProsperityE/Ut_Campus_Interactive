// First opening or completion of this building at this site. No inferred dates
// from architectural style, the age of an institution, or an era designation.
// The supplied game is a secondary source. Keep its explicit yearBuilt values
// separate from the bibliography in history.js so the provenance stays clear.
function original(yearBuilt, id) {
  return {yearBuilt, source: `Bevos_Campus_Time_Machine_Real_Scale.html, BUILDINGS entry “${id}”, yearBuilt`}
}

const jester = {
  yearBuilt: 1969,
  source: 'Jester Center complex, including East and West. Original game “jester” and https://www.wikidata.org/wiki/Q6187953#P571'
}

export const dates = {
  old: {
    yearBuilt: 1884, yearDemolished: 1935,
    source: 'Old Main west wing opened in January 1884. The center followed in 1889 and the east wing in 1899. See HISTORY.old and UT Tarlton Law Library, Old Main, https://tarlton.law.utexas.edu/ut-law-buildings/old-main',
    demolitionSource: 'Old Main was removed for the 1937 Tower. UT Tower history, https://tower.utexas.edu/history/'
  },
  mai: {yearBuilt: 1937, source: 'HISTORY.mai, Main Building and Tower opening, https://tower.utexas.edu/history/'},
  fountain: {yearBuilt: 1933, source: 'HISTORY.fountain, dedication, https://traviscountyhistory.org/online-exhibits/wwi/'},
  pond: {yearBuilt: 1939, source: 'HISTORY.pond, original botanical ponds, https://biodiversity.utexas.edu/community-engagement/turtle-pond'},
  std: {yearBuilt: 1924, source: 'HISTORY.std, first season, https://texaslonghorns.com/documents/download/2012/10/5/history-dkr-stadium.pdf'},
  gre: {yearBuilt: 1930, source: 'HISTORY.gre, https://www.utrecsports.org/facilities/gregory-gym-history'},
  unb: {yearBuilt: 1933, source: 'HISTORY.unb, https://universityunions.utexas.edu/texas-union/virtual-tour'},
  jes: jester,
  jcd: jester,
  lbj: {yearBuilt: 1971, source: 'HISTORY.lbj, work began in 1967, dedication May 22, 1971, https://www.lbjlibrary.org/history'},
  pcl: {yearBuilt: 1977, source: 'HISTORY.pcl, building opening, https://www.wikidata.org/wiki/Q1647700#P571'},
  bma: {yearBuilt: 2006, source: 'HISTORY.bma, new gallery building, https://utdirect.utexas.edu/apps/campus/buildings/information/nlogon/maps/UTM/BMA/'},
  mca: {yearBuilt: 2022, source: 'HISTORY.mca, https://news.utexas.edu/2022/04/19/multi-purpose-moody-center-opens/'},
  capitol: {yearBuilt: 1888, source: 'Current Texas State Capitol opening, https://www.wikidata.org/wiki/Q2078042#P1619'},

  // Dates checked against Commons building categories or Wikidata statements.
  btl: {yearBuilt: 1911, source: 'Original game “battle” and https://commons.wikimedia.org/wiki/Category:Battle_Hall'},
  gar: {yearBuilt: 1926, source: 'Original game “garrison” and https://www.wikidata.org/wiki/Q5524042#P571'},
  hma: {yearBuilt: 1933, source: 'Hogg Memorial Auditorium, https://www.wikidata.org/wiki/Q5877250#P571'},
  bio: {yearBuilt: 1924, source: 'Biological Laboratories, https://www.wikidata.org/wiki/Q55264838#P571'},
  bat: {yearBuilt: 1953, source: 'Batts Hall, https://commons.wikimedia.org/wiki/Category:Batts_Hall'},
  ben: {yearBuilt: 1952, source: 'Benedict Hall, https://www.wikidata.org/wiki/Q4887273#P571'},
  mez: {yearBuilt: 1953, source: 'Mezes Hall was dedicated in April 1953. https://www.tshaonline.org/handbook/entries/mezes-sidney-edward'},
  par: {yearBuilt: 1955, source: 'Parlin Hall on the UT inventory from 1955. https://utdirect.utexas.edu/apps/campus/buildings/information/nlogon/maps/UTM/PAR/'},
  cal: {yearBuilt: 1968, source: 'Calhoun Hall, https://www.wikidata.org/wiki/Q14710373#P571'},
  bur: {yearBuilt: 1970, source: 'Burdine Hall, https://commons.wikimedia.org/wiki/Category:Burdine_Hall'},
  tmm: {yearBuilt: 1939, source: 'Texas Memorial Museum opening per original “tmm” and https://www.wikidata.org/wiki/Q3519347#P571. The building shell predates opening.'},
  lfh: {yearBuilt: 1894, source: 'UT Direct and Texas Historical Commission marker https://commons.wikimedia.org/?curid=145014573'},
  pma: {yearBuilt: 1972, source: 'Original game “rlm” and https://www.wikidata.org/wiki/Q55233828#P571. Commons lists 1974 for the high-rise.'},
  erc: {
    yearBuilt: 1977, yearDemolished: 2024,
    source: 'Frank Erwin Center opening, https://www.wikidata.org/wiki/Q3082598#P1619',
    demolitionSource: '2024 UT Austin Erwin Center demolition project. The original game flags the site as cleared and https://www.openstreetmap.org/way/27397928 records ruins.'
  },

  sut: original(1918, 'sutton'),
  gol: original(1933, 'goldsmith'),
  hrc: original(1972, 'ransom'),
  fac: original(1963, 'flawn'),
  gea: original(1933, 'gearing'),
  wag: original(1931, 'waggener'),
  hrh: original(1942, 'rainey'),
  wel: original(1931, 'welch'),
  pai: original(1933, 'painter'),
  ahg: original(1931, 'anna-hiss'),
  gdc: original(2013, 'gdc'),
  eer: original(2017, 'eerc'),
  wcp: original(2011, 'sac'),
  kin: original(1958, 'kinsolving'),
  ltd: original(1927, 'littlefield-dorm'),
  cba: original(1962, 'cba'),
  rrh: original(2018, 'rowling'),
  art: original(1963, 'art-building'),
  pac: original(1981, 'bass'),
  utx: original(1965, 'alumni'),
  bel: original(1972, 'bellmont'),
  tsc: original(1977, 'swim'),
  srh: original(1971, 'sid-richardson'),
  hdb: original(2017, 'dell-med-2'),

  // Individual dated elements of larger complexes. Anonymous stadium wings
  // have no verified date of their own and stay in Today's layer only.
  'rmrz;nez': {yearBuilt: 2008, source: 'North end zone expansion, Texas Athletics stadium timeline, https://texaslonghorns.com/documents/download/2012/10/5/history-dkr-stadium.pdf'},
  sez: {yearBuilt: 2021, source: 'South end zone completion, Texas Athletics football record book, https://texaslonghorns.com/documents/download/2025/8/14/Football_Record_Book_-_2025.pdf'},
  petal: {yearBuilt: 2023, source: 'Blanton Museum of Art, New Grounds opening, May 2023. Snøhetta’s petal canopy installation.'}
}

// The export contains single years and ISO dates. A range, a decade or an
// approximate date cannot establish the exact first year.
export function dated(b) {
  const ref = (b.ref || b.tags?.ref || '').toLowerCase()
  const site = ({'Turtle Pond': 'pond', 'Littlefield Fountain': 'fountain'})[b.tags?.name ?? b.name]
  const record = dates[ref] ?? dates[b.landmark?.toLowerCase()] ?? dates[site]
  const start = String(b.tags?.start_date ?? '')
  if (!/^\d{4}(-\d{2}(-\d{2})?)?$/.test(start)) return record
  const iso = start.padEnd(10, start.length === 4 ? '-01-01' : '-01')
  const date = new Date(iso + 'T00:00:00Z')
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== iso) return record
  return {
    ...record, yearBuilt: date.getUTCFullYear(),
    source: `OpenStreetMap start_date=${start}, https://www.openstreetmap.org/${b.id || b.tags['@id']}`
  }
}
