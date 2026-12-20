import {factFor,tryIt} from './facts.js'
import {campusAt,eras} from '../data/eras.js'
import {createPlaces} from '../ui/places.js'
import {bounds,pointInPolygon,closestPoint} from '../core/geo.js'
import {HISTORY,siteCard} from '../data/history.js'

export const placeId=p=>p.building?.id??p.story
export const cardFor=p=>HISTORY[p.story]??siteCard(p.building)
export const eraName=id=>id==='today'?'Today':id
export const eligible=p=>p.building||p.story

function range(p,x,z,margin=20){
  const rings=(p.building??p.area)?.rings
  if(!rings)return Math.hypot(p.x-x,p.z-z)
  const b=p.box??=bounds(rings[0])
  if(x<b.left-margin||x>b.right+margin||z<b.top-margin||z>b.bottom+margin)return Infinity
  if(pointInPolygon(x,z,rings))return 0
  let min=Infinity
  for(const ring of rings){
    let a=ring.at(-1)
    for(const b of ring){
      const [u,v]=closestPoint(x,z,a,b)
      min=Math.min(min,Math.hypot(x-u,z-v))
      a=b
    }
  }
  return min
}
export function discovery(g,base){
  const all=Object.fromEntries(eras.map(({id})=>[id,createPlaces(campusAt(base,id)).places.filter(eligible)]))
  const total=Object.values(all).flat().length
  const card=document.querySelector('#discovery')
  const visited=id=>g.save.places[id]??=[]
  let current,within=new Set(),expires=0,last=-1
  function score(){
    const count=visited(g.id).length
    const combined=eras.reduce((sum,e)=>sum+visited(e.id).length,0)
    document.querySelector('#places-score').textContent=eraName(g.id)+'  '+count+'/'+all[g.id].length+'  ·  All '+combined+'/'+total
  }
  const visits=new Map(),tryButton=card.querySelector('#try-fact')
  function reveal(p,fresh){
    const c=cardFor(p)
    current=p
    expires=g.time+8
    card.style.opacity=1
    card.hidden=false
    card.querySelector('b').hidden=!fresh
    const dateLabel=p.story==='old'?'West wing':c.label??(p.building?.construction?'Opens':'Built')
    const year=c.built?' · '+dateLabel+' '+c.built:''
    card.querySelector('small span').textContent=(c.category??p.building?.tags.building?.replaceAll('_',' ').replace(/^yes$/,'Building')??'Campus')+year
    const key=g.id+p.story,n=visits.get(key)??0,fact=factFor(p.story,g.id,n)
    visits.set(key,n+1)
    if(fact)card.querySelector('small span').textContent=p.name
    card.querySelector('strong').textContent=fact?.hook??p.name
    card.querySelector('.blurb').textContent=fact?.story??c.desc
    card.querySelector('.hook').textContent=fact?fact.type.replaceAll('-',' '):''
    const [label,fn]=tryIt(g,p,fact?.tryIt)
    tryButton.hidden=!fn
    tryButton.textContent=label??''
    tryButton.onclick=fn?()=>{fn();expires=g.time}:null
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches)card.animate([{transform:'translateX(-40px)',opacity:0},{transform:'none',opacity:1}],250)
  }
  card.onclick=e=>{if(current&&!e.target.closest('#try-fact'))g.history.show(current)}
  function update(){
    if(current){
      if(range(current,g.player.position.x,g.player.position.z,60)>60)expires=Math.min(expires,g.time+.5)
      card.style.opacity=Math.min(1,(expires-g.time)*2)
      if(g.time>=expires){card.hidden=true;current=null}
    }
    if(g.time-last<.18)return
    last=g.time
    const {x,z}=g.player.position,inside=new Set(),seen=visited(g.id)
    let pick,best=Infinity
    for(const p of g.catalog.places){
      if(!eligible(p))continue
      const d=range(p,x,z),id=placeId(p)
      if(d>(p.story?17:10))continue
      inside.add(id)
      if(within.has(id))continue
      const fresh=!seen.includes(id)
      if(fresh){
        seen.push(id)
        g.notify('Discovered '+p.name+' ('+seen.length+'/'+all[g.id].length+')')
        g.persist()
        score()
      }
      const weight=d-(fresh?30:0)-(p.story?15:0)
      if(weight<best){pick={p,fresh};best=weight}
    }
    within=inside
    if(pick)reveal(pick.p,pick.fresh)
  }
  function reset(){
    within.clear()
    card.hidden=true
    current=null
    last=-1
    score()
  }
  reset()
  return {all,total,reset,update,visited,get current(){return current}}
}
