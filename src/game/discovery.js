import {factFor,placeForFact} from '../data/content.js'
import {archiveFor,factDeck} from './facts.js'
import {campusAt,eras} from '../data/eras.js'
import {createPlaces} from '../ui/places.js'
import {bounds,pointInPolygon,closestPoint} from '../core/geo.js'

export const placeId=p=>p.building?.id??p.story
export const cardFor=archiveFor
export const eraName=id=>id==='today'?'Today':id
export const eligible=p=>p.building||p.story

export function range(p,x,z,margin=20){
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
  const visits=new Map(),deck=card.querySelector('.fact-deck'),brief=card.querySelector('.archive-brief')
  let selected,linked=false
  function reveal(p,fresh,fact){
    const c=archiveFor(p)
    current=p
    linked=!!fact
    card.toggleAttribute('data-linked',linked)
    card.scrollTop=0
    const key=g.id+p.story,n=visits.get(key)??0
    selected=fact??factFor(p.story,g.id,n)
    if(!linked)visits.set(key,n+1)
    expires=g.time+8
    card.style.opacity=1
    card.hidden=false
    card.querySelector('b').hidden=!fresh
    const dateLabel=p.story==='ut'?'Founded':p.story==='old'?'West wing':c.label??(p.building?.construction?'Opens':'Built')
    const year=c.built?' · '+dateLabel+' '+c.built:''
    const tag=c.category??p.building?.tags.building?.replaceAll('_',' ').replace(/^yes$/,'Building')??'Campus'
    card.querySelector('small span').textContent=selected?p.name+year:tag+year
    brief.hidden=!!selected
    brief.querySelector('strong').textContent=p.name
    brief.querySelector('.blurb').textContent=c.desc
    factDeck(deck,g,p,g.id,{selected:selected?.id,change:(f,open)=>{
      selected=f
      expires=g.time+(open?22:8)
    }})
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches)card.animate([{transform:'translateX(-40px)',opacity:0},{transform:'none',opacity:1}],250)
  }
  function read(){
    if(current)g.history.show(current,g.id,selected?.id)
  }
  function showFact(fact){
    const place=placeForFact(g.catalog,fact,g.id)
    if(place)reveal(place,false,fact)
  }
  // An arrow redraws its deck before the click reaches the card.
  // The original event path still distinguishes navigation from Open history.
  card.onclick=e=>{if(!e.composedPath().includes(deck))read()}
  function update(){
    if(current){
      if(!linked&&range(current,g.player.position.x,g.player.position.z,60)>60)expires=Math.min(expires,g.time+.5)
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
    if(pick&&!(current&&linked))reveal(pick.p,pick.fresh)
  }
  function reset(){
    within.clear()
    card.hidden=true
    current=null
    last=-1
    score()
  }
  reset()
  return {all,total,reset,update,visited,read,showFact,get current(){return current},get linked(){return current&&linked}}
}
