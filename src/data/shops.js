import listings from './shops.json' with {type:'json'}

const byId = new Map(listings.map(s=>[s.id,s]))

export const dining = new Set(['restaurant','cafe','fast_food','ice_cream','bakery','pastry','pub','bar','beverages'])

// Keep the source position and the accessible entrance separate. Only
// the era-local copies of buildings carry tenant lists.
export function installShops(data,sites){
  const buildings=new Map(data.buildings.map(b=>[b.id,b]))
  data.shops=[]
  data.outdoorShops=[]
  if(data.era.id!=='today')return
  for(const {id,host,type,door} of sites){
    const b=buildings.get(host)
    if(host&&!b)continue
    const shop={...byId.get(id),host,type,door}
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
