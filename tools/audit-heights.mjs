// Input inventory only. Never classify heights using the rendered geometry.
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import campus from '../public/campus.json' with {type:'json'}
import {campusAt} from '../src/data/eras.js'
import {closestPoint} from '../src/core/geo.js'

const source=b=>parseFloat(b.tags.height)>0?'height':parseFloat(b.tags['building:levels'])>0?'levels':'default'
const today=campusAt(campus,'today').buildings
const count=(all,key)=>all.filter(b=>source(b)===key).length
const stats=all=>[count(all,'height'),count(all,'levels'),count(all,'default'),all.length].join(' | ')
const both=campus.buildings.filter(b=>source(b)==='height'&&parseFloat(b.tags['building:levels'])>0).length
const lines=new Map()
for(const {tags:{name},points} of campus.lines){
  const corridor=name?.replace(/^(East |West )/,'').replace('Martin Luther King Jr Boulevard','MLK')
  if(!['MLK','Speedway','South Mall','Dean Keeton Street','Guadalupe Street','San Jacinto Boulevard'].includes(corridor))continue
  if(!lines.has(corridor))lines.set(corridor,[])
  for(let i=1;i<points.length;i++)lines.get(corridor).push([points[i-1],points[i]])
}
assert.equal(lines.size,6)
function proximity(b){
  const distances=[]
  for(const [corridor,segments] of lines){
    let nearest=Infinity
    for(const [x,z] of b.rings[0])for(const [a,d] of segments){
      const [u,v]=closestPoint(x,z,a,d)
      nearest=Math.min(nearest,Math.hypot(x-u,z-v))
    }
    distances.push([corridor.replace(/ Street| Boulevard/g,''),Math.round(nearest)])
  }
  return distances.sort((a,b)=>a[1]-b[1])[0].join(' · ')+' m'
}

// Editorial priorities. Numeric keys distinguish private buildings without
// UT codes. The two Jester wings share the university's JCD code.
const order='MAI STD D21 PMA JWEST JEAST EER PCL UNB GRE GDC WEL FAC BTL HRC WCP LBJ PAC MCA BMA PAI CBA GSB RRH HMA BAT MEZ BEN PAR CAL HRH GAR SUT JES BEL WAG GOL GEA TMM ECJ CPE ETC NHB GLT MBB RLP KIN SJH ADH N24 CMB BMC UTC ATT 343262781 380922421 1208396284 380922462 1208654798 WMB POB FNT SZB CMA BME TNH RSC MHD UTX BRG NMS ART RMRZ;NEZ SEZ WWH 7480535 16369411 380922419 380922474 516187606'.split(' ')
const keys={JWEST:'1715386',JEAST:'124953720'}
const rows=order.map((key,i)=>{
  const matches=today.filter(b=>b.id.split('/')[1]===(keys[key]??key)||b.ref===key)
  assert.equal(matches.length,1,key)
  const [b]=matches
  const origin=source(b)
  const label=origin==='default'?'Archetype':origin==='height'?b.tags.height+' m':b.tags['building:levels']+' levels'
  const name=b.ref==='MAI'?'Main Building and Tower':b.name
  return '| '+[i+1,name,b.ref||'—','['+b.id+'](https://www.openstreetmap.org/'+b.id+')',proximity(b),label].join(' | ')+' |'
})
assert.equal(new Set(rows.map(row=>row.split('|')[4])).size,80)
const report=`# Campus building height audit

Input to Round C1 at revision e270bba. Each footprint in the [campus export](../data/ut_campus.geojson) counts once. When both tags are positive (${both} cases), the height wins. A level counts as 3.8 m when there is no direct height. These are **source counts**, before curated overrides, including footprints drawn by custom meshes.

| Scope | OSM height | OSM levels only | Default or special treatment | Total |
| --- | ---: | ---: | ---: | ---: |
| Full export | ${stats(campus.buildings)} |
| Today | ${stats(today)} |

The last group includes 354 archetype estimates plus four zero-level records. Three below-grade structures use a 0.35 m lip and one grandstand uses 7 m. Today omits the demolished Frank Erwin Center, which has a height tag. The Tower and the Main Building wings share one mapped polygon. The two levels on that polygon cannot describe the Tower. The earlier renderer already used a separate clock tower mesh.

## 80 priority footprints

This is a visual priority list for the game, based on landmark recognition, the framing of the malls, tower silhouettes and frontage along the six requested corridors. The order is editorial. The corridor column gives the shortest distance from an exterior footprint vertex to a mapped centerline, rounded to metres. It helps locate each building but does not measure visibility through intervening structures. The last column gives the original tag or fallback, independent of the current override table.

| Rank | Building | UT code | Map feature | Nearest corridor | Input |
| ---: | --- | --- | --- | --- | ---: |
${rows.join('\n')}

Run \`npm run convert\` and \`node tools/audit-heights.mjs\` to rebuild this inventory. Map geometry and tags © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL.
`
writeFileSync(new URL('../docs/heights-audit.md',import.meta.url),report)
console.log(stats(campus.buildings),rows.length+' priorities')
