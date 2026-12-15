import {modes,allowed} from '../player/rides.js'
export function riding(g){
  const row=document.querySelector('#modes'),speed=row.querySelector('output'),energy=row.querySelector('meter')
  const buttons=[...row.querySelectorAll('button')]
  const p=g.player
  function choose(i){
    if(!p.setMode(i))return g.notify(modes[i]+' unavailable in '+g.id)
    g.notify(['On hoof · Shift to gallop','Scooter · hold Shift to boost','Bike · Shift to sprint, Space to hop'][i])
    refresh()
  }
  function refresh(){
    buttons.forEach((b,i)=>{
      b.disabled=!allowed(g.id,i)
      b.setAttribute('aria-pressed',p.mode===i)
    })
    energy.hidden=!p.mode
    energy.title=p.mode===1?'Boost':'Stamina'
  }
  buttons.forEach((b,i)=>b.onclick=()=>{b.blur();choose(i)})
  refresh()
  return {refresh,
    key(e){
      if(e.shiftKey&&e.code!=='Tab')return
      const i=['Digit1','Digit2','Digit3'].indexOf(e.code)
      if(i>=0)choose(i)
      if(e.code==='Tab'){
        e.preventDefault()
        let next=p.mode
        do next=(next+(e.shiftKey?2:1))%3
        while(!allowed(g.id,next))
        if(next!==p.mode)choose(next)
        else g.notify('1883 · Explore on hoof')
      }
    },
    update(){
      speed.textContent=Math.round(p.speed*3.6)+' km/h'
      energy.value=p.energy
      energy.classList.toggle('empty',p.recovering)
      const {x,z}=p.position
      for(const item of g.data.furniture){
        const mode=item.kind==='rack'?2:item.kind==='scooter'?1:0
        if(mode&&mode!==p.mode&&Math.hypot(x-item.x,z-item.z)<4.2){
          g.offer('Ride '+modes[mode],()=>choose(mode))
          break
        }
      }
    }
  }
}
