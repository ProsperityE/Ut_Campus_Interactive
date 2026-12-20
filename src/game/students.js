import {Vector3} from 'three'
import lines from '../data/npc-lines.json'
import {quality} from '../core/quality.js'
import {actors,ground} from './people.js'
import {note} from './music.js'
import './students.css'

const voices={
  inventor:['The inventor','Offer to be a test pilot','My insurance only covers pencils.'],
  poet:['The poet','Recite a single moo','That last stanza gave me goosebumps.'],
  snacker:['The snack scout','Offer a bite of grass','A field salad! Locally sourced.'],
  navigator:['The navigator','Point both horns north','Two arrows! That’s twice as helpful.'],
  optimist:['The optimist','Attempt a hoof five','Perfect form. Let’s try that with all four.']
}
const $=id=>document.getElementById(id)
const limits={low:12,medium:24,high:38}
function paths(g){
  const list=[]
  for(const {tags,points} of g.data.lines){
    if(!['path','pedestrian','footway','living_street'].includes(tags.highway)||tags.footway==='crossing'||tags.access==='private')continue
    for(let j=1;j<points.length;j++){
      const [x,z]=points[j-1],[u,v]=points[j],d=Math.hypot(u-x,v-z)
      if(d<6)continue
      const n=Math.ceil(d/30)
      for(let k=0;k<n;k++){
        const dx=(u-x)/n,dz=(v-z)/n
        const a=x+k*dx,b=z+k*dz,id=list.length
        list.push({id,a,b,dx,dz,x:a+dx/2,z:b+dz/2,length:d/n,
          heading:Math.atan2(dx,dz),key:Object.keys(voices)[id%5],wave:0})
      }
    }
  }
  return list
}
function choose(g,c){
  const hour=g.sky.clock.hour
  const tod=hour<6||hour>=20?'night':hour<11?'morning':hour<17?'day':'evening'
  const o=g.save.outfit,custom=o.hat||o.wrap||o.tips||o.text||o.tag||g.save.blanket
  const places=g.catalog.places.filter(p=>p.story).sort((a,b)=>distance(a,c)-distance(b,c))
  const place=places[0]
  let pick,best=-Infinity
  const heard=new Set(g.save.overheard.map(l=>l.id))
  for(const line of lines){
    if(!line.era.some(e=>String(e)===g.id)||line.spiritMin>g.spirit.tier)continue
    if(line.timeOfDay.length&&!line.timeOfDay.includes(tod))continue
    if(line.places.length&&(!place||distance(place,c)>110||!line.places.includes(place.story)&&!line.places.includes(place.name)))continue
    const voice=line.topics.find(t=>voices[t])
    if(voice&&voice!==c.key)continue
    const gear=line.topics.includes('gear')
    if(gear&&!custom)continue
    const score=Math.random()*2+Number(!!line.places.length)*5+Number(gear)*2+line.spiritMin*.4+
      Number(!!line.timeOfDay.length)*1.7-Number(heard.has(line.id))*10
    if(score>best){pick=line;best=score}
  }
  return pick
}
function distance(a,b){return Math.hypot(a.x-b.x,a.z-b.z)}

export function students(g){
  const cast=actors(g,40),pos=new Vector3()
  const bubble=$('quip'),chat=$('chat')
  let routes=[],active=[],near,last=-1,anchor,revision
  function sync(){
    routes=paths(g)
    active=[];last=-1;near=null
    cast.begin();cast.end()
    bubble.hidden=true
  }
  function talk(c){
    const [voice,choice,reply]=voices[c.key],line=c.line
    const response=$('response')
    $('speaker').textContent=voice+' · '+(g.id==='today'?'Today':g.id)
    $('quip-text').textContent=line.text
    response.hidden=true
    $('joke').textContent=choice
    $('answers').hidden=false
    $('leave').hidden=true
    const answer=(joke)=>{
      response.textContent=joke?reply:line.followUp||reply
      response.hidden=false
      $('answers').hidden=true
      $('leave').hidden=false
      $('leave').focus()
      if(!g.save.overheard.some(s=>s.id===line.id)){
        g.save.overheard.unshift({id:line.id,text:line.text,era:g.id,voice,reply:response.textContent})
        g.persist()
        g.spirit.refresh()
        $('leave').textContent='Saved in Overheard · +4 Spirit'
        note(550)
      }else $('leave').textContent='See you around!'
    }
    $('joke').onclick=()=>answer(true)
    $('ask').onclick=()=>answer(false)
    $('leave').onclick=()=>chat.close()
    chat.onclose=()=>{
      c.line=null;c.silent=g.time+5
      bubble.hidden=true
      g.player.setEnabled(!g.paused())
    }
    g.player.setEnabled(false)
    chat.showModal()
  }
  chat.querySelector('.close').onclick=()=>chat.close()
  function cheer(){
    for(const c of active){
      if(distance(c,g.player.position)>14)continue
      c.wave=g.time+2
      if(g.missions.recruit(c))c.joined=g.missions.current
    }
  }
  function select(p){
    anchor={x:p.x,z:p.z};last=g.time;revision=quality.revision
    const possible=[]
    for(const c of routes){
      const dx=c.a+c.dx/2-p.x,dz=c.b+c.dz/2-p.z
      if(Math.abs(dx)>115||Math.abs(dz)>115)continue
      c.range=dx*dx+dz*dz
      possible.push(c)
    }
    active=[]
    for(const c of possible.sort((a,b)=>a.range-b.range)){
      if(c.ok==null){
        c.ok=true
        for(let i=0;i<=c.length;i+=1.6){
          const x=c.a+i*c.dx/c.length,z=c.b+i*c.dz/c.length
          if(g.collision.blocked(x,z,.52)||g.collision.nearTrunk(x,z,.16)){c.ok=false;break}
        }
      }
      if(!c.ok)continue
      active.push(c)
      if(active.length>=limits[quality.name])break
    }
  }
  function update(){
    const p=g.player.position,t=g.time
    if(last<0||revision!==quality.revision||distance(anchor,p)>22||t-last>.85)select(p)
    let closest,range=8
    cast.begin()
    for(const c of active){
      if(c.joined&&c.joined===g.missions.current)continue
      const phase=(.35+c.id*.771+t*(1.06+c.id%6*.092)/c.length)%2
      const u=.04+.92*(1-Math.abs(1-phase))
      c.x=c.a+u*c.dx;c.z=c.b+u*c.dz
      const d=distance(p,c)
      if(d<range&&!(c.silent>t)){closest=c;range=d}
      const wave=c.wave>t
      cast.person(c.id,c.x,c.z,wave?Math.atan2(p.x-c.x,p.z-c.z):c.heading+(phase>=1?Math.PI:0),
        {wave,walk:Math.sin(c.id+t*7.6)})
    }
    cast.end()
    bubble.hidden=true
    if(closest!==near||!near?.line){
      near=closest
      if(near)near.line=choose(g,near)
    }
    if(!near?.line||g.missions.current)return
    const c=near
    if(!g.action)g.offer('Chat · '+voices[c.key][0],()=>talk(c))
    pos.set(c.x,ground(g,c.x,c.z)+2.3,c.z).project(g.camera)
    if(Math.abs(pos.x)>.91||pos.y>.82||pos.y<-.68||Math.abs(pos.z)>1)return
    bubble.textContent=t<c.wave?'Right back at you!':c.line.text
    bubble.hidden=false
    bubble.style.left=(pos.x+1)*innerWidth/2+'px'
    bubble.style.top=(1-pos.y)*innerHeight/2+'px'
    bubble.onclick=()=>talk(c)
  }
  sync()
  return {update,cheer,sync,get active(){return active},get near(){return near}}
}
