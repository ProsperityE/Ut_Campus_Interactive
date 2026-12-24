import listings from './shops.json' with {type:'json'}

const byId = new Map(listings.map(s=>[s.id,s]))

export const dining = new Set(['restaurant','cafe','fast_food','ice_cream','bakery','pastry','pub','bar','beverages'])

// The west curb runs roughly north–south with a small westward bend.
export const alongDrag=(x,z)=>Math.abs(x+222+.087*z)<36 && z>-475 && z<300

const periodTypes=[
  ['Drugstore','pharmacy'],['Record Shop','music'],['Cafe','cafe'],['Bookstore','books']
]

// Illustrative scenery only. Reuse block outlines and door positions without
// attaching a present-day name, business ID, date, or claim to the past.
function periodStrip(data,sites,footprints){
  const walls=new Map(footprints.map(b=>[b.id,b]))
  const used=new Set(data.buildings.map(b=>b.id))
  const fronts=sites.filter(({type,door:d})=>type==='store'&&d.nx>.85&&
    alongDrag(d.x,d.z)&&d.x<-222-.087*d.z).sort((a,b)=>a.door.z-b.door.z)
  for(const [i,{door,host}] of fronts.entries()){
    if(used.has(host))continue
    used.add(host)
    const {x,z,rings}=walls.get(host)
    const [name,category]=periodTypes[i%periodTypes.length]
    const floors=i%3===0?1:2
    data.buildings.push({
      id:'illustrative-shop-'+i,periodShop:true,x,z,rings,ref:'',name:'',
      tags:{building:'retail'},floors,height:floors===1?4.8:8.1,
      doors:[{...door,kind:'store',main:true}],
      shops:[{name,category,type:'store',door,illustrative:true}]
    })
  }
  // Continuous west sidewalk, drawn below the intersecting streets.
  if(fronts.length){
    const path=z=>[-235-.087*z,z]
    data.lines.push({tags:{highway:'footway',surface:'concrete',width:'16'},
      points:[path(fronts[0].door.z-12),path(fronts.at(-1).door.z+12)]})
  }
}

// Freestanding stalls have a shallow, solid shell. The collision grid
// and the renderer use the same dimensions and outward-facing normal.
function kiosk(door){
  const {x,z,nx,nz,width}=door
  const depth=2.2, height=3.4
  const corner=(u,v)=>[x+nz*u+nx*v,z-nx*u+nz*v]
  const r=width/2
  return {depth,height,rings:[[corner(-r,0),corner(r,0),corner(r,-depth),corner(-r,-depth)]]}
}

// Keep the source position and the accessible entrance separate. Only
// the era-local copies of buildings carry tenant lists.
export function installShops(data,sites,footprints){
  data.shops=[]
  data.outdoorShops=[]
  data.kiosks=[]
  if(data.era.id==='1969')return periodStrip(data,sites,footprints)
  if(data.era.id!=='today')return
  const buildings=new Map(data.buildings.map(b=>[b.id,b]))
  for(const {id,host,type,door} of sites){
    const b=buildings.get(host)
    if(host&&!b)continue
    const shop={...byId.get(id),host,type,door}
    if(type==='stall'){
      shop.kiosk=kiosk(door)
      data.kiosks.push(shop.kiosk)
    }
    data.shops.push(shop)
    if(b)(b.shops??=[]).push(shop)
    else data.outdoorShops.push(shop)
  }
  for(const b of buildings.values()){
    const fronts=b.shops?.filter(s=>s.type==='store')
    if(!fronts?.length)continue
    // The same cutouts inform wall bays, planted areas and fast travel.
    const doors=fronts.map((s,i)=>({...s.door,kind:'store',main:i===0}))
    const secondary=b.doors.filter(d=>!d.main&&doors.every(p=>Math.hypot(p.x-d.x,p.z-d.z)>p.width*.5+1))
    b.doors=[...doors,...secondary]
  }
}
