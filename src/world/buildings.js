import { quality } from '../core/quality.js'
import { archetypes, buildingStyle } from '../data/buildings.js'
import { buildingName, entrances, lettering } from './entrances.js'
import { createReveals } from './reveals.js'
import { createFacades } from './facades.js'
import { block, frame, Masonry, panel, floorLevel } from './masonry.js'
import { campus, roof, upperWing } from './roofs.js'
import { heightAt } from './elevation.js'

const bespoke = new Set(['std','mca','lbj','bma','pac','capitol','stadiumWing'])

// A ring often includes coplanar points for entrances and path ends.
// Combine adjacent straight runs so that a bay repeats evenly across them.
function edges(ring, courtyard) {
  let twiceArea = 0
  const corners = ring.filter(([x,z], i) => {
    const [a,b] = ring[(i+ring.length-1)%ring.length]
    const [c,d] = ring[(i+1)%ring.length]
    twiceArea += a*z - b*x
    return Math.abs((x-a)*(d-b) - (z-b)*(c-a)) > Math.hypot(c-a,d-b)*0.032
  })
  const pts = corners.length > 2 ? corners : ring.slice()
  if ((twiceArea > 0) !== courtyard) pts.reverse()
  return pts.map(([x,z], i) => {
    const [u,v] = pts[(i+1)%pts.length]
    const length = Math.hypot(u-x, v-z)
    return { at: frame((x+u)/2,(z+v)/2,(z-v)/length,(u-x)/length), length }
  })
}

function openings(at, length, doors) {
  const [x,,z] = at(0,0)
  const [a,,b] = at(0,0,1)
  const nx = a-x, nz = b-z
  const cuts = []
  for (const door of doors) {
    const dx = door.x - x, dz = door.z - z
    if (Math.abs(dx*nx + dz*nz) > 0.1 || nx*door.nx + nz*door.nz < 0.97) continue
    const u = dx*nz - dz*nx
    if (Math.abs(u) <= length/2 + 0.08) cuts.push({u, margin: door.main ? 1.87 : 0.98})
  }
  return cuts.sort((a,b) => a.u - b.u)
}

function wall(batch, at, length, height, spec, rows, tile, tint, cuts, trim) {
  const bays = Math.round(length / spec.bay)
  if (!bays || height < 2) {
    panel(batch, at, 0, height/2, 0, length, height, spec.wall)
    return 0
  }
  const ground = Math.min(height, Math.max(3.5, height/rows))
  let start = -length/2
  function fill(end, solid) {
    const width = end-start
    if (width <= 0) return
    const count = Math.round(width/spec.bay)
    if (solid || !count) panel(batch,at,(start+end)/2,ground/2,0,width,ground,spec.wall)
    else {
      panel(batch,at,(start+end)/2,ground/2,0,width,ground,tint,tile,count)
      trim.row(at,batch.level,start,width,count,0,ground,spec,true)
    }
    start = end
  }
  for (const {u,margin} of cuts) {
    fill(u-margin, false)
    fill(Math.min(u+margin, length/2), true)
  }
  fill(length/2, false)
  if (rows > 1 && height > ground) {
    const storey=(height-ground)/(rows-1)
    for(let j=0;j<rows-1;j++)trim.row(at,batch.level,-length/2,length,bays,ground+storey*j,storey,spec,false)
    panel(batch, at, 0, (height+ground)/2, 0, length, height-ground, tint, tile+1, bays, rows-1)
  }
  return bays
}

function historicDetail(batch, at, length, h, spec, bays, rows, cuts) {
  const trim = spec.trim
  const feature = spec.feature
  const step = length/bays
  block(batch, at, 0,h-0.36,0.12, length+0.28,0.21,0.48,trim,true)
  block(batch, at, 0,h-0.58,0.08, length+0.16,0.14,0.28,'#af7b50',true)
  // Stop the projecting watertable at door openings.
  let left = -length/2
  for (const {u,margin} of [...cuts, {u:length/2, margin:0}]) {
    const right = u-margin
    if (right>left) block(batch,at,(left+right)/2,0.26,0.06,right-left,0.52,0.16,'#bf9366',true)
    left = u+margin
  }
  for(let x=-length/2+.4; x<length/2; x+=.9) {
    panel(batch,at,x,h-.36,.81,.13,.2,'#74412b')
    batch.face([at(x-.07,h-.46,.8),at(x+.07,h-.46,.8),at(x+.07,h-.6),at(x-.07,h-.6)],'#764331')
  }
  if (spec.feature==='decorated-loggia') {
    // Painted wood outriggers and a two-colour soffit under the deep eave.
    for(let u=-length/2+.46;u<length/2;u+=.88){
      block(batch,at,u,h-.38,.69,.17,.26,1.48,'#63361e',true)
      block(batch,at,u,h-.53,.47,.18,.16,.96,'#9e512c',true)
      panel(batch,at,u,h-.38,1.44,.1,.14,'#dca44f')
    }
    block(batch,at,0,h-.14,.68,length+.4,.19,1.6,'#713421',true)
  }
  if (spec.gallery && length>8) {
    // Project the upper gallery away from the wall. The glass remains
    // visible behind each arch from oblique views on Guadalupe.
    const y=h-h/rows*.83
    block(batch,at,0,y-.08,.78,length,.23,1.75,trim,true)
    for(let i=0;i<bays;i++){
      const u=(i+.5)*step-length*.5
      for(const s of [-1,1]) {
        block(batch,at,u+s*(step-.34)*.5,y+1.07,1.31,.36,2.15,.51,trim)
        block(batch,at,u+s*(step-.34)*.5,y+2.08,1.31,.53,.16,.72,'#bda078')
      }
      for(let j=0;j<12;j++){
        const edge=(v,r,d)=>at(u+Math.cos(v*Math.PI/12)*(step*.5-.33+r),
          y+2.1+Math.sin(v*Math.PI/12)*(h-y-2.72+r),d)
        batch.face([edge(j,0,1.55),edge(j,.26,1.55),edge(j+1,.26,1.55),edge(j+1,0,1.55)],trim)
        batch.face([edge(j,0,1.55),edge(j,0,1.02),edge(j+1,0,1.02),edge(j+1,0,1.55)],'#a77954')
      }
      block(batch,at,u,y+.78,1.24,step-.26,.075,.08,'#554134')
      for(let j=-5;j<=5;j++)panel(batch,at,u+j*step*.078,y+.38,1.25,.05,.79,'#362c22')
    }
  }
  const floorHeight = h / rows
  for (let j = 0; j <= bays; j++) {
    const u = (j-bays/2)*step
    block(batch, at, u,h-0.49,0.34,0.29,0.51,0.54,'#805232',true)
    if ((j === bays || j === 0 || j%3 === 0) && !cuts.some(cut => Math.abs(cut.u-u) < cut.margin)) {
      block(batch, at, u,h/2,0.09,0.4,h-0.5,0.21,trim,true)
      block(batch, at, u,h-0.87,0.15,0.63,0.25,0.34,trim,true)
    }
    if (j === bays) continue
    const mid = u+step/2
    if (feature === 'decorated-loggia' || feature === 'union-balconies') {
      const y = h - floorHeight*0.81
      const railWidth = step*0.74
      block(batch, at, mid,y,0.29,railWidth,0.15,0.62,trim,true)
      block(batch, at, mid,y+0.75,0.54,railWidth,0.07,0.06,'#352a24')
      for (let k = 0; k <= 6; k++) {
        panel(batch, at, mid + (k/6-0.5)*railWidth,y+0.38,0.54,0.045,0.74,'#3f352f')
      }
    }
    if (feature === 'tile-medallions' || feature === 'decorated-loggia') {
      const y = h - 0.95
      const diamond = (r,d) => [at(mid-r,y,d), at(mid,y-r,d), at(mid+r,y,d), at(mid,y+r,d)]
      batch.face(diamond(0.37,0.1),'#a54825')
      batch.face(diamond(0.26,0.11),'#f9c151')
      batch.face(diamond(0.17,0.12),'#2f797c')
    }
  }
}

function balconies(body,detail,at,length,h,spec,bays,rows){
  const size=length/bays, floor=h/rows
  const stride=2+spec.tower%3
  // Group vertical stacks and alternate the open end of each balcony.
  for(let i=0;i<bays;i++){
    const x=size*(i+.5)-length/2
    if(i%stride===0)block(body,at,x-size*.48,h/2,.15,.36,h,.38,spec.trim,true)
    if((i+spec.tower)%stride!==0)continue
    for(let j=2;j<rows;j++){
      const y=floor*j
      const width=size*.94
      block(body,at,x,y,.64,width,.2,1.44,spec.trim,true)
      panel(body,at,x,y+.61,1.28,width,.83,spec.tower%2?'#536064':'#66838c')
      block(detail,at,x,y+1.09,1.31,width+.13,.074,.12,'#393636')
      for(const edge of [-1,1])block(detail,at,x+edge*width*.47,y+.58,.63,.09,1.08,1.36,spec.trim)
    }
  }
  block(body,at,0,floor*2,.33,length+.25,.52,1,spec.trim,true)
}

function modernDetail(batch, at, length, h, spec, bays, rows) {
  const { feature, trim } = spec
  const storey = h/rows
  if (['concrete-ribbons','sun-screen','jester-arcade'].includes(feature) || spec.material === 'parking') {
    for (let i = 1; i < rows; i++) {
      const depth = feature === 'concrete-ribbons' ? 0.92 : 0.45
      block(batch,at,0,storey*i,depth/2-0.025,length+depth,0.53,depth,trim,true)
    }
  }
  if (['sun-screen','service-core','orange-fins','atrium-bridge','glass-spine','jester-arcade'].includes(feature)) {
    const spacing = feature === 'orange-fins' ? bays*2 : bays
    for (let i = 0; i <= spacing; i++) {
      const x = length*(i/spacing-0.5)
      const color = feature === 'orange-fins' ? '#c45922' : trim
      const thick = feature === 'service-core' ? 0.59 : 0.22
      block(batch,at,x,(h+storey)/2,0.32,thick,h-storey,0.76,color,true)
    }
  }
}

function observatory(batch, y) {
  const center = frame(62,-115,0,1)
  const r = 4.25
  block(batch, center, 0,y+1.82,0,10,4.4,10,'#e7cd9b')
  block(batch, center, 0,y+4.05,0,10.3,0.42,10.3,'#fce4c1')
  const top = y+5.15
  const segments = 32
  for (let j = -1; j < 8; j++) {
    const point = (i,j) => {
      const a = Math.PI*2*i/segments
      const b = Math.max(0,j)*Math.PI/16
      return center(r*Math.sin(a)*Math.cos(b), top+(j < 0 ? -1 : r*Math.sin(b)),r*Math.cos(a)*Math.cos(b))
    }
    for (let i = 0; i < segments; i++) {
      const shutter = [0,15,16,31].includes(i)
      const color = j < 0 ? '#787d7c' : shutter ? '#4c555a' : i%2 ? '#c7d3d4' : '#dce5e5'
      batch.face([point(i,j), point(i+1,j), point(i+1,j+1), point(i,j+1)], color)
    }
  }
}

function signature(batch, b, spec, glass) {
  const h = b.height
  switch (spec.feature) {
    case 'observatory':
      observatory(batch,h)
      break
    case 'field-house':
      block(batch,campus,299,h+2.75,235,59,5.6,34,'#d89d6a')
      // Raised athletic hall with a clerestory and low pitched clay roof.
      for(const s of [-1,1]){
        for(let j=-5;j<=5;j++){
          const x=299+5.25*j, z=235+s*17.06
          block(batch,campus,x,h+3.78,z,4.11,2.78,.18,'#41616d')
          for(let k=-2;k<=2;k++) block(batch,campus,x+k,h+3.78,z,.086,2.76,.38,'#e5c697')
          block(batch,campus,x,h+3.79,z,4.16,.1,.36,'#fff0ce')
        }
        const a=235+18*s
        batch.face([campus(268,h+5.58,a),campus(330,h+5.58,a),campus(313,h+8,235),campus(285,h+8,235)],'#bd552e')
        const edge=299+31*s
        batch.face([campus(edge,h+5.58,217),campus(edge,h+5.58,253),campus(299+14*s,h+8,235)],'#a23c26')
      }
      break
    case 'lab-lanterns':
      for (const x of [124,145,166]) {
        block(batch,campus,x,h+3.6,-120,12,3.1,5,'#6e9598')
        block(batch,campus,x,h+5.2,-120,12.5,0.36,5.5,'#ca7142')
      }
      break
    case 'service-core':
      block(batch,campus,255,h+2.4,-348,25,4.8,24,'#c3b295')
      block(batch,campus,255,h+4.9,-348,26,0.32,25,'#eed8b2')
      break
    case 'atrium-bridge':
      // Glazed multi-storey bridges spanning the gap between Gates and Dell.
      for (const x of [248,287]) {
        const [cx,,cz] = campus(x,0,-39.5)
        const at = frame(cx,cz,-Math.cos(Math.PI/36),-Math.sin(Math.PI/36))
        block(batch,at,0,14,0,14,12,6,'#456975')
        panel(batch,at,0,14,3.03,14,12,'#ffffff',glass,4,3)
        for(let i=-3;i<=3;i++)block(batch,at,i*2.24,14,3.14,.14,12,.32,'#f2efe4')
        for(const y of [8.3,12.2,16.2,19.6])block(batch,at,0,y,3.2,14,.34,.48,'#ac683a')
        block(batch,at,0,20.2,0,15,0.46,7,'#e6dbc6')
        block(batch,at,0,7.8,0,15,0.46,7,'#d9c6a5')
      }
      break
    case 'glass-spine': {
      const at=frame(413.81,-203.49,-.08662,.99624)
      panel(batch,at,-6,15.7,.35,21,22,'#edfaff',glass,4,6)
      for(let i=0;i<=9;i++)block(batch,at,-16.5+i*2.33,15.7,.5,.16,22.4,.47,'#cddce0')
      block(batch,at,-6,4.8,2.1,24,.48,5.2,'#c4bcb2')
      block(batch,campus,368,h+0.65,-273,55,1.3,14,'#708d92')
      for (let i = 0; i < 10; i++) block(batch,campus,344+i*5.3,h+1.44,-273,0.34,0.33,15,'#f5ebd6')
      break
    }
    case 'orange-fins':
      block(batch,campus,265,h+0.12,113,61,0.4,26,'#b64f22')
      break
    case 'sun-screen':
      block(batch,campus,-89,h+1.1,-13,34,2.2,30,'#beac95')
      break
    case 'concrete-ribbons':
      block(batch,campus,150,h+1.6,367,32,3.2,39,'#c6b89e')
      break
  }
}

// Anchor each horizontal wall with a continuous buried skirt. The more
// exposed downhill sections get a stepped course and a coping in the near LOD.
function foundation(body, detail, at, length, spec) {
  const grade = u => {
    const [x,,z] = at(u,0)
    return heightAt(x,z) - body.level
  }
  const count = Math.ceil(length / 2.5)
  const span = length / count
  const color = spec.material === 'limestone' ? '#b79874' : '#a79b89'
  let a = grade(-length/2), low = a
  for (let i=0; i<count; i++) {
    const edge = (i+1)*span-length/2
    const b = grade(edge)
    low = Math.min(low,b)
    const exposure = Math.floor(-Math.max(a,b) / .32) * .32
    if (exposure >= .64) {
      const u = edge-span/2
      panel(detail,at,u,-exposure-.14,.018,span,.42,'#8a7b69')
      panel(detail,at,u,-exposure+.1,.024,span,.09,spec.trim)
    }
    a = b
  }
  const drop = Math.max(.3,.55-low)
  panel(body,at,0,-drop/2,0,length,drop,color)
  if(length<1.1)return
  // A continuous cap and stepped ashlar courses read at eye level on slopes.
  block(detail,at,0,-.083,.04,length,.164,.21,spec.trim,true)
  for(let row=1;row*.52<drop-.2;row++){
    const y=-row*.52
    panel(detail,at,0,y,.009,length,.027,'#736352')
    for(let u=-length/2+(row%2?.7:1.65);u<length/2;u+=1.8)
      if(grade(u)<y+.48)panel(detail,at,u,y+.26,.01,.021,.52,'#897864')
  }
  if(drop>2.7 && length>4.5){
    const n=Math.ceil(length/4.5)
    for(let i=0;i<n;i++){
      const u=length*((i+.5)/n-.5)
      const foot=grade(u)
      if(foot> -2.1)continue
      block(detail,at,u,foot/2,.095,.42,.3-foot,.37,spec.trim,true)
      if(grade(u+1)<-1.9){
        panel(detail,at,u+1,-1.1,.034,1.06,.61,'#413c36')
        for(let j=0;j<4;j++)panel(detail,at,u+1,-1.31+j*.14,.05,1,.05,'#86796b')
      }
    }
  }
}

function shell(body, detail, building, spec, lookup, reveals) {
  const { rings, tags } = building
  const open=spec===archetypes.canopy
  const tile=lookup.get(spec)
  const h=upperWing(body,building,spec,tile+1)
  const rows = spec.rows || Number(tags['building:levels']) || Math.max(1,Math.round(h/3.8))
  const tint = spec.feature ? '#ffffff' : ['#f4eee7','#fafafa','#fff3ef','#eee3d4'][Math.abs(Math.round(building.x))%4]
  roof(body,h===building.height?building:{...building,height:h},spec,detail)
  if (!spec.feature) {
    const seed=Math.abs(Math.sin(building.x*31+building.z*137))
    spec={...spec,bay:spec.bay*(.89+.24*seed)}
  }
  const carved = spec.cornice === 'carved'
  rings.forEach((ring,index) => {
    for (const {at,length} of edges(ring,index > 0)) {
      if (length < 0.03) continue
      if (open) {
        const [x,,z] = at(-length/2,0)
        const foot = heightAt(x,z)-body.level-.2
        block(body,at,-length/2,(h+foot)/2,0,0.22,h-foot,0.22,'#918875')
        panel(body,at,0,h-0.23,0,length,0.46,spec.wall)
        continue
      }
      foundation(body,detail,at,length,spec)
      const cuts = openings(at,length,building.doors)
      const bays = wall(body,at,length,h,spec,rows,tile,index ? "#ccbbaa" : tint,cuts,reveals)
      if (!bays) continue
      // Continuous skyline trim remains visible even after doors, piers and
      // balcony ironwork have dropped out of the near-detail batches.
      const depth = carved ? 0.83 : spec.cornice === 'slab' ? 0.52 : 0.25
      const trim = spec.roof === 'hip' ? '#89442c' : spec.trim
      panel(body,at,0,h-0.11,depth,length+depth*2,0.26,trim)
      body.face([at(-length/2-depth,h-0.24,depth),at(-length/2-depth,h-0.24),
        at(length/2+depth,h-0.24),at(length/2+depth,h-0.24,depth)],carved ? '#875936' : '#786955')
      if (carved && (building.name || building.ref)) historicDetail(detail,at,length,h,spec,bays,rows,cuts)
      if (!carved) modernDetail(detail,at,length,h,spec,bays,rows)
      if (spec.tower && length>6) balconies(body,detail,at,length,h,spec,bays,rows)
      if (length>=4 && (!spec.opening || spec.feature==='sun-screen')) {
        // Recessed panels and projecting piers break up windowless library
        // walls. The FAC uses deeper vertical fins facing the north walkway.
        for(let i=0;i<bays;i++){
          const u=((i+.5)/bays-.5)*length
          if(!spec.opening)panel(detail,at,u,h*.54,.12,length/bays*.67,h*.59,'#948774')
          block(detail,at,u-length/bays*.45,h*.54,.22,.27,h*.84,.53,spec.trim,true)
        }
      }
    }
  })
  signature(body,building,spec,lookup.get(archetypes.curtain)+1)
}

export function createBuildings(scene,data) {
  const reveals=createReveals(scene)
  const groups = new Map()
  const styles = new Set([archetypes.curtain])
  const names = []
  for (const building of data.buildings) {
    if (building.landmark === 'mai' || building.landmark === 'petal') continue
    const key = Math.floor(building.x/155) + ',' + Math.floor(building.z/155)
    if (!groups.has(key)) groups.set(key,[])
    const spec = buildingStyle(building)
    groups.get(key).push({building,spec})
    if (!bespoke.has(building.landmark)) styles.add(spec)
    const name = buildingName(building,spec)
    if (name) names.push(name)
  }
  const facade = createFacades([...styles])
  const signs = lettering(names)
  const displayed = []
  function add(batch, material, range, shadow) {
    if (!batch.indices.length) return
    const mesh = batch.mesh(material)
    mesh.castShadow = shadow
    mesh.name = 'Campus buildings'
    const {center,radius} = mesh.geometry.boundingSphere
    mesh.userData.shell=shadow
    displayed.push({mesh,center,radius,range,shadow})
    scene.add(mesh)
  }
  for (const group of groups.values()) {
    const body = new Masonry(), detail = new Masonry(), letters = new Masonry()
    for (const {building,spec} of group) {
      body.level = detail.level = letters.level = floorLevel(building,data)
      if (!bespoke.has(building.landmark)) shell(body,detail,building,spec,facade.lookup,reveals)
      else building.rings.forEach((ring,index) => {
        for (const {at,length} of edges(ring,index > 0)) {
          if (length > .03) foundation(body,detail,at,length,spec)
        }
      })
      entrances(detail,letters,signs.write,building,spec,data)
    }
    add(body,facade.material,820,true)
    add(detail,facade.material,125,false)
    add(letters,signs.material,90,false)
  }
  return (camera,night) => {
    reveals.update(camera)
    facade.night.value = night
    for (const {mesh,center,radius,range,shadow} of displayed) {
      const edge=center.distanceTo(camera.position)-radius
      mesh.visible=edge<(shadow?quality.range:range*quality.detail)
      mesh.castShadow=shadow && edge<120
    }
  }
}
