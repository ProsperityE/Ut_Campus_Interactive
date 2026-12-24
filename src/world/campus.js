import {Group} from 'three'
import {createGround} from './ground.js'
import {createBuildings} from './buildings.js'
import {createTower} from './tower.js'
import {createVenues} from './venues.js'
import {createFurniture} from './furniture.js'
import {createStreetLife,periodBikes} from './streetLife.js'
import {createVegetation} from './vegetation.js'
import {createPeriodModels} from './periodModels.js'
import {periodStreet} from './periodStreet.js'

const idle=()=>{}

// Keep the pre-1970 fabric in its own draw batches so it stays put between
// 1969 and Today. Only structures absent from the other era move.
export function buildCampus(scene,data,collision,position){
  const root=new Group(),land=new Group(),shared=new Group(),changing=new Group()
  root.name=data.era.title
  root.add(land,shared,changing)
  scene.add(root)
  const first=data.era.id==='1883',today=data.era.id==='today'
  const ground=createGround(land,data)
  const persistent=data.buildings.filter(b=>b.yearBuilt<=1969&&!b.construction&&b.landmark!=='std')
  const ordinary=first?idle:createBuildings(shared,data,persistent)
  const eraBuildings=today?data.buildings.filter(b=>!persistent.includes(b)):data.buildings.filter(b=>b.periodShop)
  const eraStructures=first?idle:createBuildings(changing,data,eraBuildings,data.outdoorShops)
  const tower=first?idle:createTower(shared,data)
  const venues=first?idle:createVenues(changing,data)
  const models=today?idle:createPeriodModels(changing,data)
  const furniture=first?idle:createFurniture(land,data,collision)
  if(data.era.id==='1969')periodBikes(land,data)
  const street=today?createStreetLife(land,data):periodStreet(land,data)
  const trees=createVegetation(land,data,position,collision)
  function update(camera,night,hour,t){
    ground(t,night,position)
    ordinary(camera,night)
    eraStructures(camera,night)
    tower(camera,night,hour)
    venues(camera,night)
    models(camera,night)
    furniture(camera,night)
    if(today)street(camera,night)
    else street(t,night,position)
    trees(camera,night,t)
  }

  function movingParts(includeShared){
    const parts=includeShared?[changing,shared]:[changing]
    const materials=new Map()
    for(const part of parts)part.traverse(o=>{
      if(!o.material || materials.has(o.material))return
      const {opacity,transparent}=o.material
      materials.set(o.material,{opacity,transparent})
    })
    return amount=>{
      for(const part of parts){
        part.visible=amount>0
        part.position.y=-54*(1-amount)
      }
      for(const [m,original] of materials){
        m.transparent=amount<1||original.transparent
        m.opacity=amount*original.opacity
      }
    }
  }
  return {root,land,shared,data,collision,update,movingParts}
}
