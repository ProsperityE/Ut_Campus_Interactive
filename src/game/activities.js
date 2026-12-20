import * as T from 'three'
import {activities} from '../data/activities.js'
import {heightAt} from '../world/elevation.js'
import {approachAt} from '../world/approaches.js'
import {arcade} from './arcade.js'

function turtles(scene){
  const group=new T.Group()
  scene.add(group)
  const sphere=new T.SphereGeometry(1,14,10)
  const shell=new T.MeshLambertMaterial({color:0x56652e})
  const green=new T.MeshLambertMaterial({color:0x8ca947})
  const black=new T.MeshBasicMaterial({color:0x172425})
  for(const [x,z] of [[-7,-78],[-5,-80],[-9,-76]]){
    const turtle=new T.Group()
    turtle.position.set(x,heightAt(x,z),z)
    function ball(mat,u,v,w,a,b,c){
      const part=new T.Mesh(sphere,mat)
      part.scale.set(a,b,c);part.position.set(u,v,w)
      turtle.add(part)
    }
    ball(shell,0,0,0,.54,.38,.73)
    ball(green,0,.28,.73,.26,.24,.31)
    for(const i of [-1,1]){
      ball(black,i*.18,.39,.89,.055,.055,.055)
      for(const j of [-1,1])ball(green,i*.5,.01,j*.39,.26,.1,.16)
    }
    group.add(turtle)
  }
  group.visible=false
  return group
}
export function landmarks(g){
  const models=turtles(g.scene),marker=new T.Group()
  const material=new T.MeshBasicMaterial({color:0x36efcc,toneMapped:false})
  const base=new T.Mesh(new T.TorusGeometry(1.3,.085,6,32),material)
  base.rotation.x=-Math.PI/2
  const gem=new T.Mesh(new T.OctahedronGeometry(.64),material)
  gem.scale.y=1.4
  marker.add(gem,base)
  const markers=[]
  let sites=[],end=0
  function sync(){
    end=0
    models.visible=false
    g.data.fountainBeat=0
    sites=[]
    for(const m of markers)m.visible=false
    for(const place of g.catalog.places){
      const spec=activities[place.story]
      if(!spec||place.building?.construction&&place.story!=='old')continue
      const b=place.building,d=b?.doors?.find(d=>d.main)??b?.doors?.[0]
      let x=d?d.x+d.nx*8+d.nz*6:place.x,z=d?d.z+d.nz*8-d.nx*6:place.z
      if(place.story==='fountain'){x=-21;z=264}
      if(place.story==='pond'){x=-7;z=-69}
      const point=g.collision.clearSite(x,z,2.6)
      if(!markers[sites.length]){
        const next=marker.clone()
        markers.push(next)
        g.scene.add(next)
      }
      const obj=markers[sites.length]
      obj.position.set(point.x,(approachAt(g.data,point.x,point.z)??heightAt(point.x,point.z))+.24,point.z)
      sites.push({...point,place,spec,obj})
    }
  }
  function win(site){
    g.save.stamps[site.place.story]=true
    g.persist()
  }
  function play(site){
    const [,kind]=site.spec
    if(kind==='view'){
      g.lookout()
    }else if(kind==='pond'||kind==='fountain'){
      if(kind==='pond')end=g.time+10
      else g.data.fountainBeat=g.time+9
      g.notify(kind==='pond'?'Three turtles surfaced!':'The jets are dancing!')
    }else return arcade(g,site,win)
    win(site)
  }
  function update(){
    const {x,z}=g.player.position
    let nearby,nearest=4.8
    for(const site of sites){
      const d=Math.hypot(site.x-x,site.z-z)
      site.obj.visible=d<68
      if(!site.obj.visible)continue
      const gem=site.obj.children[0]
      gem.visible=d>3.8
      gem.position.y=2.6+.2*Math.sin(g.time*3)
      gem.rotation.y=g.time
      if(d<nearest){nearest=d;nearby=site}
    }
    if(nearby&&!g.missions.current)g.offer(nearby.spec[0],()=>play(nearby))
    models.visible=g.time<end
    if(models.visible){
      models.position.y=.13+Math.sin(3*g.time)*.08-Math.max(0,1-(end-g.time),end-g.time-9)
      models.children.forEach((m,i)=>m.rotation.y=Math.sin(g.time+i)*.62)
    }
  }
  sync()
  return {sync,update,play,get sites(){return sites}}
}
