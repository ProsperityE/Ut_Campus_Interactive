import { marker, pin } from './cartography.js'
import { normalize } from './places.js'
import { pointInPolygon } from '../core/geo.js'
import { icon } from './icons.js'

const $ = id => document.getElementById(id)
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x))

export function createMap(data, player, catalog, paint, select, travel, showStory) {
  const dialog = $('atlas'), canvas = $('map'), input = $('query'), results = $('results')
  const ctx = canvas.getContext('2d')
  const {left,right,top,bottom} = data.limits
  const labels = [], missionPins=[]
  function markMissions(){
    missionPins.length=0
    if(!filters.missions)return
    const spots=openMap.game.missions.list()
    ctx.save()
    for(const m of spots){
      const [u,v]=screen(m)
      missionPins.push({u,v,m})
      ctx.translate(u,v)
      ctx.fillStyle='#21303c'
      ctx.strokeStyle='#fff7db'
      ctx.lineWidth=2.5
      ctx.beginPath();ctx.arc(0,0,13,0,2*Math.PI);ctx.fill();ctx.stroke()
      ctx.fillStyle='#ffbd46'
      ctx.beginPath();ctx.moveTo(-4,-7);ctx.lineTo(8,-3);ctx.lineTo(-3,1);ctx.fill()
      ctx.fillRect(-5,-7,2,15)
      ctx.translate(-u,-v)
    }
    ctx.restore()
  }
  const actions=$('place-actions')
  const layers=$('map-layers'), read=$('read-place')
  const filters={missions:true,landmarks:true,names:true,future:false,hints:true,shops:true}
  let selected,landing
  const placesInView=()=>[
    ...(filters.future?catalog.future:[]), ...catalog.mapPlaces,
    ...(filters.shops?catalog.shops:[])
  ]
  let x, z, width, height, zoom, minimum, waypoint, hover, matches, drag

  function screen(pos) {
    return [width/2 + (pos.x-x)*zoom, height/2 + (pos.z-z)*zoom]
  }

  function draw() {
    if (!dialog.open) return
    x = clamp(x, left, right)
    z = clamp(z, top, bottom)
    paint(ctx,width,height,x,z,zoom)
    if(filters.hints)openMap.game.stars.hints(ctx,screen,zoom)
    if (selected || waypoint) pin(ctx,...screen(selected??waypoint))
    const [px,py] = screen(player.position)
    markMissions()
    marker(ctx,px,py,player.heading)
    labels.length = 0
    ctx.font = 'bold 12px "DM Sans", sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.lineJoin = 'round'
    ctx.lineWidth = 3.8
    const active = selected ?? hover ?? (input.value ? matches[0] : undefined)
    const visible=placesInView()
    const places = active ? [active, ...visible.filter(p=>p!==active)] : visible
    for (const place of places) {
      const focused = place === active
      const landmark=!!(place.landmark||place.story)
      if(!focused && !place.future && landmark && !filters.landmarks)continue
      if(!focused && !place.shop && !filters.names && !landmark)continue
      if (!focused && !place.shop && zoom < 0.7 && !place.landmark && !place.area && !place.story) continue
      if (!focused && !place.shop && zoom < 1.65 && !place.ref && !place.landmark && !place.area && !place.story) continue
      const [u,v] = screen(place)
      const text = (!filters.names || place.shop && zoom<2) && !focused ? '':zoom < 1.3 && place.ref && !place.landmark && !focused ? place.ref : place.name
      if (u < 0 || v < 0 || u > width || v > height) continue
      const badge=place.shop || place.story || place.future || (place.building && (focused || zoom>=1.65))
      const half = text?Math.min(115,ctx.measureText(text).width/2) + (badge ? 14 : 5):9
      if(!focused&&missionPins.some(p=>Math.abs(p.u-u)<half+14&&Math.abs(p.v-v)<24))continue
      if (!focused && (u < half || u > width-half || v < 15 || v > height-12)) continue
      if (Math.abs(px-u) < 15+half && Math.abs(py-v) < 24) continue
      if (labels.some(l => Math.abs(u-l.u) < half+l.half && Math.abs(v-l.v) < 22)) continue
      labels.push({u,v,half,place,badge})
      if(place.shop){
        // A shop pin is selectable even with the place names layer off.
        ctx.save()
        ctx.translate(u-half+9,v)
        ctx.fillStyle='#146c65'
        ctx.strokeStyle='#fff9ed'
        ctx.lineWidth=1.6
        ctx.beginPath()
        ctx.arc(0,0,8,0,Math.PI*2)
        ctx.fill()
        ctx.stroke()
        ctx.strokeRect(-3,0,6,4)
        ctx.fillStyle='#fff9ed'
        ctx.fillRect(-4.6,-3.6,9.2,2.6)
        ctx.restore()
      }else if(badge){
        ctx.save()
        ctx.fillStyle=place.future?'#705686':'#b84502'
        ctx.beginPath()
        ctx.arc(u-half+9,v,9,0,Math.PI*2)
        ctx.lineWidth=2
        ctx.strokeStyle='#fff9ed'
        ctx.fill()
        ctx.stroke()
        ctx.font='bold 14px Georgia, serif'
        ctx.fillStyle='white'
        ctx.fillText(place.future?'◷':'i',u-half+9,v+.5)
        ctx.restore()
      }
      ctx.strokeStyle = '#fff9ed'
      ctx.fillStyle = focused ? '#c24603' : place.shop ? '#135d57' : place.area ? '#375b42' : '#453934'
      ctx.strokeText(text,u+(badge?10:0),v,230)
      ctx.fillText(text,u+(badge?10:0),v,230)
    }
    const metres = [500,200,100,50,20,10].find(n => zoom*n <= 105) ?? 10
    $('scale').style.width = (metres*zoom) + 'px'
    $('scale').textContent = metres + ' m'
  }

  function resize() {
    if (!dialog.open) return
    const ratio = Math.min(2,devicePixelRatio)
    width = canvas.clientWidth
    height = canvas.clientHeight
    canvas.width = width*ratio
    canvas.height = height*ratio
    ctx.setTransform(ratio,0,0,ratio,0,0)
    minimum = Math.min(width/(right-left),height/(bottom-top))
    zoom = clamp(zoom,minimum,5)
    draw()
  }
  function zoomAt(factor, u = width/2, v = height/2) {
    const old = zoom
    zoom = clamp(old*factor,minimum,5)
    x += (u-width/2)*(1/old - 1/zoom)
    z += (v-height/2)*(1/old - 1/zoom)
    draw()
  }
  function clear(){
    selected=landing=null
    actions.hidden=true
    $('tip').hidden=false
  }
  function choose(place) {
    if(place.mission)return openMap.game.missions.open(place.mission)
    const site=openMap.game.activities.sites.find(s=>s.place===place)
    const action=$('mark-activity')
    action.hidden=!site
    if(site){
      action.textContent='◆  Pin activity · '+site.spec[0]
      action.onclick=()=>{select({x:site.x,z:site.z,name:site.spec[0]});dialog.close()}
    }
    selected=place
    landing=place.future?null:catalog.arrival(place)
    read.hidden=!(place.story||place.building)
    read.querySelector('span').textContent=place.future?'Preview future site':place.story?'View history':'About this building'
    $('set-waypoint').parentElement.hidden=!!place.future
    $('selected-place').textContent=place.name
    $('shop-kind').hidden=!place.shop
    $('shop-kind').textContent=place.info??''
    $('teleport').disabled=!landing
    $('teleport').title=landing?'':'No clear arrival point nearby'
    $('tip').hidden=true
    actions.hidden=false
    x=place.x
    z=place.z+Math.min(height*.13,57)/zoom
    draw()
    const focus=place.future?read:$('set-waypoint')
    focus.focus({preventScroll:true})
  }
  read.onclick=()=>showStory(selected)
  function refreshLayers(){
    const count=openMap.game.save.stars.length
    if(!catalog.future.length)filters.future=false
    for(const b of layers.children){
      const hints=b.value==='hints'
      b.disabled=(b.value==='shops'&&!catalog.shops.length)||(hints&&count<30)||(b.value==='future'&&!catalog.future.length)
      if(hints)b.querySelector('small').textContent=count<30?count+' / 30 ★':''
      b.setAttribute('aria-pressed',String(!b.disabled&&filters[b.value]))
    }
    input.placeholder=filters.future?'Search campus and future sites':
      filters.shops&&catalog.shops.length?'Search campus & shops':'Search campus'
  }
  layers.onclick=e=>{
    const b=e.target.closest('button')
    if(!b||b.disabled)return
    filters[b.value]=!filters[b.value]
    refreshLayers()
    if(['future','missions','shops'].includes(b.value))list()
    draw()
  }
  $('dismiss-place').onclick=()=>{clear();draw()}
  $('set-waypoint').onclick=()=>{
    select(catalog.destination(selected))
    dialog.close()
  }
  $('teleport').onclick=()=>travel(landing)
  function list() {
    clear()
    hover = null
    const query = normalize(input.value)
    const tokens = query.split(' ')
    const starts=filters.missions?openMap.game.missions.list().map(m=>({
      ...m,search:normalize(m.name+' mission '+m.label),mission:m
    })):[]
    matches = [...starts,...placesInView()].filter(p => tokens.every(t => p.search.includes(t)))
    if (query) {
      const score = p => {
        if (p.ref?.toLowerCase() === query || normalize(p.name) === query) return 0
        if (normalize(p.name).startsWith(query)) return 1
        return p.search.includes(query) ? 2 : 3
      }
      matches.sort((a,b) => score(a)-score(b))
      if (matches.length) {
        x = matches[0].x
        z = matches[0].z
      }
    }
    results.replaceChildren()
    results.scrollTop = 0
    results.scrollLeft = 0
    if (!matches.length) results.textContent = 'No places found'
    for (const place of matches) {
      const button = document.createElement('button')
      button.innerHTML = place.mission?'<i class="history-badge flag">⚑</i>':place.story?'<i class="history-badge" aria-hidden="true">i</i>':icon(place.shop?'shop':'pin')
      const name = document.createElement('span')
      name.textContent = place.name
      if(place.shop){
        button.className='shop-result'
        const sub=document.createElement('small')
        sub.textContent=place.info
        name.append(sub)
      }
      button.append(name)
      if (place.ref || place.mission || place.future) {
        const ref = document.createElement('small')
        ref.textContent = place.future?'Future':place.mission?'Mission':place.ref
        button.append(ref)
      }
      button.addEventListener('click',() => choose(place))
      button.addEventListener('mouseenter',() => {
        hover = place
        draw()
      })
      results.append(button)
    }
  }
  results.addEventListener('mouseleave',() => {
    hover = null
    draw()
  })
  input.addEventListener('input', () => {
    list()
    draw()
  })
  input.addEventListener('keydown',event => {
    if (event.key !== 'Enter' || event.isComposing || !matches.length) return
    // Closing the dialog restores focus to its opener. Avoid triggering
    // that button again with the same Enter key.
    event.preventDefault()
    choose(matches[0])
  })
  canvas.addEventListener('wheel',event => {
    event.preventDefault()
    zoomAt(Math.exp(-event.deltaY*0.0016),event.offsetX,event.offsetY)
  },{passive:false})
  canvas.addEventListener('pointerdown',event => {
    if (event.button !== 0 || drag) return
    canvas.setPointerCapture(event.pointerId)
    drag = {id:event.pointerId,u:event.offsetX,v:event.offsetY,x,z,moved:false}
  })
  canvas.addEventListener('pointermove',event => {
    if (event.pointerId !== drag?.id) return
    const du = event.offsetX-drag.u, dv = event.offsetY-drag.v
    if (Math.hypot(du,dv) < 4 && !drag.moved) return
    drag.moved = true
    x = drag.x - du/zoom
    z = drag.z - dv/zoom
    draw()
  })
  canvas.addEventListener('lostpointercapture',() => { drag = null })
  canvas.addEventListener('pointerup',event => {
    if (event.pointerId !== drag?.id || drag.moved) return
    const u = event.offsetX, v = event.offsetY
    const start=missionPins.find(p=>Math.hypot(p.u-u,p.v-v)<15)
    if(start)return openMap.game.missions.open(start.m)
    const label = labels.find(l => Math.abs(u-l.u) < l.half && Math.abs(v-l.v) < 10)
    if (label) {
      if(label.badge && !label.place.shop && u<label.u-label.half+19)return showStory(label.place)
      return choose(label.place)
    }
    const tx = clamp(x+(u-width/2)/zoom,left,right)
    const tz = clamp(z+(v-height/2)/zoom,top,bottom)
    const building = data.buildings.find(b => pointInPolygon(tx,tz,b.rings))
    if (building) {
      if(filters.shops&&building.shops){
        const dist=p=>Math.hypot(tx-p.x,tz-p.z)
        const front=catalog.shops.filter(p=>p.shop.host===building.id&&p.shop.type==='store')
          .sort((a,b)=>dist(a)-dist(b))[0]
        if(front)return choose(front)
      }
      const place = catalog.mapPlaces.find(p => p.building === building)
      if(place)return choose(place)
      select(catalog.destination({building, name:'Waypoint'}))
      dialog.close()
      return
    }
    const area=catalog.places.find(p=>p.area && pointInPolygon(tx,tz,p.area.rings))
    if(area)return choose(area)
    select(catalog.destination({x:tx,z:tz,name:'Waypoint'}))
    dialog.close()
  })
  $('zoom-in').onclick = () => zoomAt(1.5)
  $('zoom-out').onclick = () => zoomAt(1/1.5)
  $('recenter').onclick = () => {
    clear()
    x = player.position.x
    z = player.position.z
    zoom = Math.max(zoom,1)
    draw()
  }
  dialog.querySelector('.close').onclick = () => dialog.close()
  window.addEventListener('resize',resize)
  function openMap(target) {
    waypoint = target
    input.value = ''
    x = 385
    z = 95
    dialog.showModal()
    zoom = Math.min(canvas.clientWidth/1480,canvas.clientHeight/1450)
    refreshLayers()
    list()
    resize()
    input.blur()
  }
  openMap.setWorld=(next,places,painter)=>{
    data=next
    catalog=places
    filters.future=false
    paint=painter
    hover=waypoint=undefined
    clear()
    results.replaceChildren()
    labels.length=0
  }
  return openMap
}
