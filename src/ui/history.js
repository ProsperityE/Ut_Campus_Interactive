import {Vector3} from 'three'
import {archiveFor,factDeck} from '../game/facts.js'
import {heightAt} from '../world/elevation.js'
import {bounds} from '../core/geo.js'
import {approachAt} from '../world/approaches.js'
import './history.css'

const $=id=>document.getElementById(id)
const names={'1883':'1883 · The Founding','1969':'1969 · Mid-Century',today:'Today'}

function element(tag,text){
  const node=document.createElement(tag)
  node.textContent=text
  return node
}

function populate(place,era,game,selected){
  const key=place.story
  const card=archiveFor(place)
  const preview=!!place.future
  const underWay=place.building?.construction
  const year=card.built
  const title=place.building?.eraName || card.names?.[era] || (key==='jcd'?place.name:card.name) || place.name
  $('story-era').textContent=names[era]
  $('story-title').textContent=title
  const tag=$('story-built')
  tag.hidden=!year && !preview && !underWay
  const dateKind=card.label==='UT record'?'UT record ':card.label==='Dedicated'?'dedication in ':'coming in '
  if(preview)tag.textContent='Not built yet'+(year?' — '+dateKind+year:'')
  else if(underWay)tag.textContent='Under construction'+(year?' · '+(key==='old'?'West wing ':card.label?'UT record ':'Opens ')+year:'')
  else tag.textContent=(key==='ut'?'Founded':card.label??'Built')+': '+year
  const more=$('story-more')
  more.hidden=preview||!card.desc
  more.open=false
  more.querySelector('p').textContent=card.desc
  more.querySelector('p+p').textContent=card.note??''
  $('story-description').textContent=preview?card.desc:'Did you know? '+(card.hook??card.moments.at(-1)?.[1]??'')

  const list=$('moments'), links=$('story-sources')
  links.open=false
  links.querySelector('ul').replaceChildren()
  list.replaceChildren()
  const moments=preview?[card.teaser??card.moments[0]]:card.moments.map((fact,i)=>card.variants?.[era]?.[i]??fact)
  $('story-heading').textContent=preview?'A look ahead':key==='ut'?'Three Moments in UT History':
    moments.length===3?'Three Moments in History':key?'From the archive':'On the campus map'
  const sources=new Map()
  for(const url of [...card.sources,...(card.evidence??[])])sources.set(url,new Set())
  if(card.noteSource)sources.set(card.noteSource,new Set())
  for(const [date,body,...urls] of moments){
    const li=element('li','')
    if(date)li.append(element('strong',date))
    li.append(element('p',body))
    list.append(li)
    for(const url of urls){
      if(!sources.has(url))sources.set(url,new Set())
      if(date)sources.get(url).add(date)
    }
  }
  const deck=$('story').querySelector('.fact-deck')
  $('story-heading').hidden=!moments.length
  list.hidden=!moments.length
  function showSources(fact){
    const merged=new Map(sources)
    for(const url of fact?.sources??[])merged.set(url,new Set([...(sources.get(url)??[]),'Card']))
    links.querySelector('ul').replaceChildren()
    for(const [url,dates] of merged){
      const host=new URL(url).hostname
      const source=host.endsWith('utexas.edu')?'UT Austin':host.includes('tshaonline')?'Handbook of Texas':
        host.includes('wikidata')?'Wikidata':host.includes('commons.wikimedia')?'Wikimedia Commons':
        host.includes('openstreetmap')?'OpenStreetMap':host.replace(/^www\./,'')
      const a=element('a',source+(dates.size?' · '+[...dates].join(', '):'')+' ↗')
      a.href=url
      a.target='_blank'
      a.rel='noopener noreferrer'
      const li=element('li','')
      li.append(a)
      links.querySelector('ul').append(li)
    }
  }
  factDeck(deck,game,place,era,{selected,expanded:!!selected,change:showSources})
  $('story-description').hidden=!deck.hidden
  if(deck.hidden)showSources()
}

function anchor(place,data){
  const b=place.building
  const door=b?.doors?.find(d=>d.main)??b?.doors?.[0]
  const x=door?door.x+door.nx*2.8:place.x
  const z=door?door.z+door.nz*2.8:place.z
  const y=approachAt(data,x,z)??heightAt(x,z)
  return new Vector3(x,y+(place.future?4.9:3.7),z)
}

// A sign belongs to the entrance, so don't draw it through intervening walls.
// First cull footprint bounds, then intersect the short camera-to-sign segment.
function obscured(eye,point,walls){
  const dx=point.x-eye.x,dz=point.z-eye.z
  for(const {box,rings} of walls){
    if(box.right<Math.min(eye.x,point.x) || box.left>Math.max(eye.x,point.x) ||
       box.bottom<Math.min(eye.z,point.z) || box.top>Math.max(eye.z,point.z))continue
    for(const ring of rings){
      let [ax,az]=ring.at(-1)
      for(const [bx,bz] of ring){
        const ex=bx-ax, ez=bz-az, det=dx*ez-dz*ex
        if(Math.abs(det)>1e-7){
          const t=((ax-eye.x)*ez-(az-eye.z)*ex)/det
          const u=((ax-eye.x)*dz-(az-eye.z)*dx)/det
          if(t>.001 && t<.999 && u>=0 && u<=1)return true
        }
        ax=bx; az=bz
      }
    }
  }
  return false
}

export function createHistory(camera,player,data,catalog,resume,getGame){
  const dialog=$('story'),layer=$('stories'),prompt=$('near-history')
  const projected=new Vector3()
  let markers=[], walls=[], smaller=[], active, lastUpdate=0
  function show(place,era=data.era.id,selected){
    if(dialog.open || !place)return
    player.setEnabled(false)
    populate(place,era,getGame(),selected)
    dialog.showModal()
    dialog.scrollTop=0
  }
  const close=()=>dialog.close()
  dialog.querySelector('.close').onclick=close
  dialog.addEventListener('click',e=>{
    if(e.target===dialog && e.clientX<dialog.getBoundingClientRect().left)close()
  })
  dialog.addEventListener('close',()=>{document.activeElement?.blur();resume()})
  $('ut-history').onclick=()=>show({story:'ut'})
  const interact=()=>show(active?.place)
  prompt.onclick=interact

  function setWorld(next,places){
    data=next
    layer.replaceChildren()
    walls=data.buildings.filter(b=>b.height>4).map(b=>({rings:b.rings,box:bounds(b.rings[0])}))
    smaller=places.places.filter(p=>p.building&&!p.story).map(place=>({place,point:anchor(place,data)}))
    active=null
    prompt.hidden=true
    markers=[...places.places,...places.future].filter(p=>p.story).map(place=>{
      const point=anchor(place,next)
      const button=element('button','')
      button.className='story-marker'+(place.future?' future':'')
      button.hidden=true
      button.title=(place.future?'Future site · ':'')+place.name
      button.setAttribute('aria-label','History of '+button.title)
      button.append(element('span','i'))
      button.onclick=()=>show(place)
      layer.append(button)
      return {point,button,place}
    })
    lastUpdate=0
  }
  setWorld(data,catalog)

  function update(hidden){
    layer.hidden=hidden
    if(hidden){prompt.hidden=true;lastUpdate=0;return}
    const now=performance.now()
    if(now-lastUpdate<24)return
    lastUpdate=now
    camera.updateMatrixWorld()
    const {x,z}=player.position
    for(const item of markers)item.distance=Math.hypot(item.point.x-x,item.point.z-z)
    const near=markers.filter(m=>m.distance<120).sort((a,b)=>a.distance-b.distance)
    active=near.find(m=>m.distance<=17 && !m.place.future)??near.find(m=>m.distance<=17)
    if(!active){
      let closest=9
      for(const site of smaller){
        const d=(site.point.x-x)**2+(site.point.z-z)**2
        if(d<closest*closest && !obscured(player.position,site.point,walls)){
          active=site
          closest=Math.sqrt(d)
        }
      }
    }
    prompt.hidden=!active
    if(active){
      const title=(active.place.future?'Future · ':'')+active.place.name
      if(prompt.querySelector('span').textContent!==title)prompt.querySelector('span').textContent=title
    }
    const occupied=[]
    for(const {point,button,distance} of near){
      projected.copy(point).project(camera)
      if(projected.z<0 || projected.z>1)continue
      const u=(projected.x+1)*innerWidth/2, v=(1-projected.y)*innerHeight/2
      if(u<20 || v<22 || u>innerWidth-20 || v>innerHeight-22)continue
      if(occupied.some(b=>Math.hypot(b.u-u,b.v-v)<42))continue
      if(distance>17 && obscured(camera.position,point,walls))continue
      occupied.push({u,v,button})
      button.style.transform='translate3d('+(u-22)+'px,'+(v-22)+'px,0)'
      button.style.setProperty('--size',Math.max(.69,1-distance*.0028))
      button.style.opacity=Math.min(1,(120-distance)/16)
    }
    for(const {button} of markers)button.hidden=!occupied.some(b=>b.button===button)
  }
  return {update,setWorld,show,close,interact,get active(){return active?.place},get open(){return dialog.open}}
}
