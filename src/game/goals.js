import {placeId} from './discovery.js'

// Keep the suggestion separate from the waypoint the player chose.
export function nextGoal(g){
  const goal=document.querySelector('#next-goal')
  let last=-1,lastEra,lastX=Infinity,lastZ=Infinity
  return function update(){
    goal.hidden=!!g.missions.current
    const {x,z}=g.player.position
    if(goal.hidden)return
    if(g.id===lastEra && g.time-last<.45 && Math.hypot(x-lastX,z-lastZ)<10)return
    last=g.time
    lastEra=g.id
    lastX=x
    lastZ=z
    let best=Infinity,suggestion
    function offer(target,label,priority,action){
      const d=Math.hypot(target.x-x,target.z-z)
      if(d+priority>=best)return
      best=d+priority
      suggestion={target,label,d,action}
    }
    for(const site of g.activities.sites){
      if(!g.save.stamps[site.place.story])offer(site,site.spec[0],0)
    }
    for(const m of g.missions.list()){
      if(!g.save.records[m.id])offer(m,'Mission · '+m.name,12,()=>g.missions.open(m))
    }
    const visited=g.discovery.visited(g.id)
    for(const p of g.catalog.places){
      if(!(p.story||p.building)||visited.includes(placeId(p)))continue
      offer(p,'Discover '+p.name,p.story?4:19,()=>g.setTarget(g.catalog.destination(p)))
    }
    const includeDistantStars=!suggestion||g.save.stars.length>=30
    for(const s of g.stars.active){
      const dx=s.x-x,dz=s.z-z
      if(dx*dx+dz*dz<52*52||includeDistantStars){
        offer(s,'Look for a star',10,()=>{
          const scale=g.save.stars.length>=30?20:45
          g.setTarget({x:Math.round(s.x/scale)*scale,z:Math.round(s.z/scale)*scale,name:'Star search area'})
        })
      }
    }
    if(!suggestion){
      const m=g.missions.list().sort((a,b)=>Math.hypot(a.x-x,a.z-z)-Math.hypot(b.x-x,b.z-z))[0]
      offer(m,'Beat your time · '+m.name,0,()=>g.missions.open(m))
    }
    const {target,label,d,action}=suggestion
    const angle=Math.atan2(target.x-x,z-target.z)-g.player.heading
    goal.querySelector('i').style.transform='rotate('+angle+'rad)'
    goal.querySelector('span').textContent=label
    goal.querySelector('small').textContent='Next goal · '+Math.round(d)+' m'
    goal.onclick=action??(()=>g.setTarget({x:target.x,z:target.z,name:label}))
  }
}
