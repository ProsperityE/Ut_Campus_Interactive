import {actors,ground} from './people.js'
import {press} from '../data/missions.js'
import {note} from './music.js'

const distance=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z)
const cream=0xffedbb,red=0xf02415
export function missionEvents(g){
  const cast=actors(g,64),{origin,part,person}=cast
  const typeset=document.getElementById('typeset')
  const p=g.player.position
  let now
  function hide(){
    typeset.hidden=true
    cast.begin();cast.end()
  }
  function clear(){
    now=null
    hide()
  }
  function setup(run,advance){
    clear()
    const {m}=run
    const crowd=[]
    const rally=m.id==='hex',herd=m.id==='gone'
    if(rally||herd){
      for(let i=1;i<=3;i++)for(const offset of [-2,2]){
        const {x,z}=m.stops[i]
        crowd.push({x:x+offset,z,group:i})
      }
    }
    now={run,advance,crowd,rally,herd,lit:true,called:-1,penalty:-1}
    if(m.id==='lights'||rally)g.sky.setHour(21)
    if(herd)g.sky.setHour(17.7)
  }
  function penalty(s,reason){
    now.run.time+=s
    now.penalty=g.time+1.8
    g.notify(reason+' · +'+s+' s')
    note(185,.36,.05,'triangle',70)
  }
  function cheer(){
    if(!now||now.run.m.era!==g.id)return
    now.called=g.time+1.5
    if(now.rally&&now.lit){
      let joined=0
      for(const c of now.crowd)if(!c.follow&&distance(p,c)<12){
        c.follow=true
        joined++
      }
      if(joined)g.notify('+'+joined+' voices · Keep that candle lit!')
    }
  }
  // Ambient walkers can join the procession in addition to the six
  // waiting students. They never raise the minimum needed to finish.
  function recruit(c){
    if(!now||(!now.rally&&!now.herd)||!now.lit||g.id!=='today')return false
    const {crowd}=now
    if(crowd.length>=14||crowd.some(a=>a.walker===c.id))return false
    crowd.push({x:c.x,z:c.z,group:1+(crowd.length%3),follow:true,walker:c.id})
    return true
  }
  function followers(dt){
    const {run,herd,crowd,called}=now
    const gallop=g.player.speed>6.5,t=g.time
    for(const [j,c] of crowd.entries()){
      const side=j%2?1:-1,angle=g.player.yaw
      const d=distance(c,p)
      if(herd){
        if(gallop&&c.follow){
          c.follow=false
          c.scatter=t+.95
          if(now.penalty<t){now.penalty=t+1.6;g.notify('Stampede! Slow down and call with Q.')}
        }
        if(!gallop&&d<(called>t?24:8)&&!(t<c.scatter))c.follow=true
      }
      let walking=false
      const mx=p.x-Math.cos(angle)*side*1.85-Math.sin(angle)*(3+c.group*1.3)
      const mz=p.z-Math.sin(angle)*side*1.85+Math.cos(angle)*(3+c.group*1.3)
      const a=Math.atan2(mx-c.x,mz-c.z),behind=Math.hypot(mx-c.x,mz-c.z)
      if(c.follow&&behind>.2){
        const step=Math.min(behind,(herd?6:16)*dt)
        c.x+=Math.sin(a)*step;c.z+=Math.cos(a)*step
        walking=true
      }else if(t<c.scatter){
        c.x+=dt*side*5;c.z+=dt*2
        walking=true
      }
      person(c.walker??j+6,c.x,c.z,c.follow?a:Math.atan2(p.x-c.x,p.z-c.z),{
        wave:!walking||t<called,fan:!herd,load:true,walk:walking?Math.sin(t*11+j):0
      })
      if(!c.follow){
        origin(c.x,ground(g,c.x,c.z),c.z)
        part(herd?0xffcd28:0xff6521,0,2.5+.1*Math.sin(t*5+j),0,.37,.37,.37,0,t,.8)
      }
    }
    const missing=crowd.find(c=>c.walker==null&&!c.follow&&c.group<run.i)
    if(missing&&!now.recover){
      now.recover=missing
      g.setTarget({...missing,name:'Call the straggler with Q',mission:true})
    }
    if(now.recover?.follow){
      now.recover=null
      g.setTarget({...run.m.stops[run.i],name:run.m.stops[run.i].label,mission:true})
    }
    return crowd.filter(c=>c.follow&&c.walker==null).length
  }
  function candle(){
    const {run}=now
    const phase=run.time%10,gust=phase>=7
    if(gust&&g.player.speed>6&&now.lit){
      now.lit=false
      g.notify('Blown out! Stop by a gold lantern.')
    }
    for(const stop of run.m.stops){
      const {x,z}=stop
      origin(x+2,ground(g,x+2,z),z)
      part(0x785035,0,1.15,0,.13,2.3,.13)
      part(0xffc225,0,2.45,0,.7,.78,.7,3)
      part(0x833416,0,2.91,0,.87,.2,.87)
      if(!now.lit&&distance(stop,p)<7&&g.player.speed<1){
        now.lit=true;g.notify('Candle relit!')
      }
    }
    origin(p.x,p.y,p.z,-g.player.yaw,g.player.size)
    part(0x785035,.83,1.44,-.38,1.08,.09,.1)
    part(red,1.31,2.04,-.38,.27,1.18,.27)
    part(cream,1.31,1.48,-.38,.58,.076,.58)
    if(now.lit)part(0xffbd28,1.31,2.83,-.38,.31,.59+.09*Math.sin(25*g.time),.31,3,0,gust?.64:.1)
    return !now.lit?'Stop at a lantern':gust?'Wind! Walk now':'Gust in '+Math.ceil(7-phase)+' s'
  }
  function traffic(){
    const {time,i}=now.run
    const stop=time%9<5
    for(const s of [-1,1]){
      const x=191+s*6
      origin(x,ground(g,x,286),286)
      part(0x223034,0,1.96,0,.31,3.92,.3)
      part(0x1c2d31,0,3.55,0,1.32,2.28,.61)
      part(stop?red:0x6c4545,0,4,.37,.92,.92,.22,1)
      part(stop?0x235549:0x19ff91,0,3,.37,.92,.92,.22,1)
    }
    for(let j=0;j<22;j++){
      const x=j<10?201+j*.68+4*Math.sin(time*1.6+j*.7):45+(j%4)*2.15
      const z=j<10?131+j*4:25+j%7+3*Math.sin(time+j)
      person(j+12,x,z,1.57,{walk:Math.sin(8*time+j)})
      if(now.penalty<g.time&&Math.hypot(x-p.x,z-p.z)<1.6)penalty(3,'Backpack traffic')
    }
    if(i===1){
      if(Math.abs(p.x-191)>11&&p.z<283&&p.z>258){now.advance();return 'Took the side crossing!'}
      if(distance(p,now.run.m.stops[1])<=7&&stop)penalty(5,'Red light')
      return stop?'Red · wait or cross 12 m east':'Green · go!'
    }
    if(i===3){
      if(p.x>145&&p.x<159&&Math.abs(p.z-57)<4&&!g.player.jumping&&now.penalty<g.time)penalty(3,'Stair climb')
      return 'Space to jump · skirt the steps'
    }
    return ''
  }
  function print(){
    const {run,advance}=now
    const [title,right,...wrong]=press[run.i-1]
    typeset.hidden=false
    typeset.textContent=title
    typeset.append(document.createElement('br'))
    wrong.splice((run.i+1)%3,0,right)
    for(const choice of wrong){
      const b=document.createElement('button')
      b.textContent=choice
      b.onclick=()=>{
        if(choice!==right){b.disabled=true;penalty(8,'Misprint');return}
        typeset.hidden=true
        advance()
      }
      typeset.append(b)
    }
  }
  function update(dt,stop,near){
    const {run,herd,rally,advance}=now
    const id=run.m.id
    let text=stop.label,ready=near
    cast.begin()
    if(herd||rally){
      const n=followers(Math.min(dt,.12))
      const status=rally?candle():'Walk · Q to call back'
      text=(now.recover?'Regroup with Q':stop.label)+'\n'+n+'/6'+(now.crowd.length>6?' +'+now.crowd.filter(c=>c.walker!=null&&c.follow).length:'')+' · '+status
      // A successful call counts at the students' actual response radius,
      // even if the player never walks directly over the flag.
      const joined=now.crowd.every(c=>c.walker!=null||c.group>run.i||c.follow)
      ready=(near||run.i<=3)&&joined&&now.lit
      if(near&&!ready&&now.lit&&rally)g.offer('Cheer with Q or E',()=>g.spirit.salute())
      if(herd&&run.i===4&&near&&n===6&&now.crowd.some(c=>c.walker==null&&distance(c,stop)>15)){
        ready=false;text='Wait for your herd!'
      }
    }
    if(id==='bell'){
      const detail=traffic()
      if(detail)text+='\n'+detail
    }
    if(id==='opening'&&run.i<=3){
      if(near&&typeset.hidden)print()
      if(!near)typeset.hidden=true
      ready=false
    }
    if(id==='parcel'){
      if(run.i>1){
        origin(p.x,p.y,p.z,-g.player.yaw,g.player.size)
        part(cream,0,1.52,.53,.92,.53,.14)
        part(red,0,1.54,.61,.21,.21,.07,1)
      }
      if(stop.label.includes('Stamp')||stop.label.includes('Seal')){
        const phase=run.time%2.6
        ready=false
        const ok=phase<1.45
        text+='\n'+(ok?'Postal desk open':'Opens in '+(2.6-phase).toFixed(1)+'s')
        if(near)g.offer(ok?'Stamp letter':'Wait for green',()=>{
          if(ok){note(515);advance()}else penalty(2,'Desk closed')
        })
      }
    }
    cast.end()
    return {text,ready}
  }
  return {setup,clear,hide,cheer,recruit,update}
}
