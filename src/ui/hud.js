import {createGame} from '../game/game.js'
import { mountIcons, icon } from './icons.js'
import { cartography, marker, pin } from './cartography.js'
import { createPlaces } from './places.js'
import {createHistory} from './history.js'
import { createMap } from './map.js'

const $ = id => document.getElementById(id)

function formatTime(minutes){
  const h=Math.floor(minutes/60)
  return (h%12||12)+':'+String(minutes%60).padStart(2,'0')+(h<12?' AM':' PM')
}

function timeSettings(sky){
  const slider=$('time-of-day'),rates=$('rates')
  function readout(minutes){
    $('clock-readout').textContent=formatTime(minutes)
    slider.setAttribute('aria-valuetext',formatTime(minutes))
  }
  slider.oninput=()=>{
    readout(slider.valueAsNumber)
    sky.setHour(slider.valueAsNumber/60)
  }
  rates.onclick=e=>{
    const choice=e.target.closest('button')
    if(!choice)return
    const speed=sky.clock.speed=Number(choice.value)
    for(const b of rates.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b===choice))
    $('day-length').textContent=speed?(24/speed)+' min per day':'Clock stopped'
  }
  return ()=>{
    slider.value=Math.floor(sky.clock.hour*60+1e-8)%1440
    readout(slider.valueAsNumber)
  }
}

function joystick(player) {
  const pad = $('stick'), knob = pad.querySelector('span')
  function steer(e) {
    const rect = pad.getBoundingClientRect()
    const dx = e.clientX - rect.left - rect.width/2
    const dy = e.clientY - rect.top - rect.height/2
    const scale = Math.max(rect.width*0.34, Math.hypot(dx,dy))
    knob.style.transform = 'translate(' + dx/scale*34 + 'px,' + dy/scale*34 + 'px)'
    player.setTouch(dx/scale, -dy/scale, -dy > rect.width * 0.38)
  }
  pad.onpointerdown = e => {
    pad.setPointerCapture(e.pointerId)
    steer(e)
  }
  pad.onpointermove = e => {
    if (pad.hasPointerCapture(e.pointerId)) steer(e)
  }
  pad.onlostpointercapture = () => {
    knob.style.transform = ''
    player.setTouch(0,0,false)
  }
}

export function createHUD(data, player, collision, sky, redraw, camera, scene, base, renderer) {
  mountIcons()
  joystick(player)
  const menu = $('menu'), atlas = $('atlas')
  const radar = $('radar').getContext('2d')
  let paint = cartography(data)
  let catalog = createPlaces(data, collision, player)
  let waypoint, arrivedAt, lastMap = -1, lastMinute, dark
  function setTarget(target) {
    waypoint = target
    arrivedAt = undefined
    $('compass').hidden = false
    $('navigation').hidden = !target
    $('destination').textContent = target?.name ?? ''
    $('range').textContent = ''
    lastMap = -1
  }
  const history=createHistory(camera,player,data,catalog,()=>player.setEnabled(!paused()),()=>game)
  const openMap = createMap(data, player, catalog, paint, target=>{
    if(game.missions.current)game.missions.cancel()
    setTarget(target)
  }, travel, history.show)
  const showTime=timeSettings(sky)
  let warping=false, traveling=false, playTime=0
  const paused = () => warping || traveling || menu.open || atlas.open || history.open || game.modal

  const game=createGame({data,catalog,collision,player,camera,sky,scene,renderer,history,paused,redraw,setTarget,travel},base)

  openMap.game=game
  async function travel(landing) {
    if(!landing || traveling)return
    if(game.missions.current)game.missions.cancel()
    game.action=null
    traveling=true
    player.setEnabled(false)
    const veil=$('travel-fade')
    const duration=window.matchMedia('(prefers-reduced-motion: reduce)').matches?0:145
    veil.hidden=false
    if(atlas.open)atlas.close()
    if(menu.open)menu.close()
    try {
      await veil.animate([{opacity:0},{opacity:1}],duration).finished
      setTarget(null)
      game.discovery.reset()
      player.teleport(landing,playTime,sky.clock.night)
      redraw(0)
      await veil.animate([{opacity:1},{opacity:0}],duration).finished
    } finally {
      veil.hidden=true
      traveling=false
      history.update(false)
      player.setEnabled(true)
    }
  }

  const stops=['old','Battle Oaks','mai','gea','unb','fac','South Mall','Littlefield Fountain','Turtle Pond',
    'btl','gre','pcl','std','mca','gdc','eer','lbj','bma','pac','wel','pma','wcp','jes','hrc']
  function refreshStops(){
    $('stops').replaceChildren()
    for(const key of stops){
      const place=catalog.places.find(p=>p.landmark===key||p.name===key)
      if(!place)continue
      const button=document.createElement('button')
      button.innerHTML=icon('pin')
      const title=document.createElement('span')
      title.textContent=place.name
      button.append(title)
      if(place.ref){
        const ref=document.createElement('small')
        ref.textContent=place.ref
        button.append(ref)
      }
      button.onclick=()=>travel(catalog.arrival(place))
      $('stops').append(button)
    }
  }
  refreshStops()

  function showPanel(fast){
    $('settings-tab').setAttribute('aria-pressed',String(!fast))
    $('travel-tab').setAttribute('aria-pressed',String(fast))
    $('settings-panel').hidden=fast
    $('travel-panel').hidden=!fast
    menu.scrollTop=0
    if(fast)$('stops').scrollTop=0
  }
  $('settings-tab').onclick=()=>showPanel(false)
  $('travel-tab').onclick=()=>showPanel(true)
  function pause(fast=false) {
    player.setEnabled(false)
    showTime()
    showPanel(fast)
    if(!menu.open)menu.showModal()
    if(fast)$('travel-tab').focus()
  }
  function map() {
    player.setEnabled(false)
    openMap(waypoint)
  }
  for (const dialog of [atlas, menu]) {
    dialog.addEventListener('close', () => {
      player.setEnabled(!paused())
      document.activeElement.blur()
    })
    dialog.addEventListener('click', e => {
      if (e.target === dialog) dialog.close()
    })
  }
  const controls = $('controls')
  function help() {
    if (atlas.open) atlas.close()
    if (menu.open && controls.open && !$('settings-panel').hidden) {
      menu.close()
      return
    }
    pause()
    controls.open = true
    controls.querySelector('summary').focus({preventScroll:true})
    controls.scrollIntoView({block:'nearest'})
  }
  menu.addEventListener('close', () => { controls.open = false })
  $('help').onclick = help
  $('bevo-size').onclick = e => {
    const option = e.target.closest('button')
    if (!option || option.value === String(player.size)) return
    player.setSize(Number(option.value), playTime, sky.clock.night)
    for (const button of $('bevo-size').querySelectorAll('button')) {
      button.setAttribute('aria-pressed', String(option === button))
    }
    lastMap = -1
    redraw(0)
  }
  $('pause').onclick = ()=>pause()
  $('resume').onclick = menu.querySelector('.close').onclick = () => menu.close()
  $('open-map').onclick = $('mini').onclick = map
  $('clock').onclick = e => {
    sky.toggle()
    e.currentTarget.blur()
  }
  $('cancel').onclick = e => {
    e.currentTarget.blur()
    if(game.missions.current)game.missions.cancel()
    else setTarget(null)
  }
  window.addEventListener('keydown', e => {
    if (warping || traveling || e.repeat || e.altKey || e.metaKey || e.ctrlKey) return
    if(game.modal)return
    if(history.open){
      if(e.code==='Escape') { e.preventDefault(); history.close() }
      return
    }
    if(e.code==='KeyE' && !paused())game.interact()
    if (e.code === 'Escape') {
      e.preventDefault()
      if (atlas.open) atlas.close()
      else if (menu.open) menu.close()
      else pause()
    }
    if (e.target.closest?.('input[type=search]')) return
    if (e.code === 'KeyH') {
      e.preventDefault()
      help()
    }
    if (e.code === 'KeyT') {
      e.preventDefault()
      if(atlas.open)atlas.close()
      if(menu.open&&!$('travel-panel').hidden)menu.close()
      else pause(true)
    }
    if (e.code === 'KeyM') {
      e.preventDefault()
      if (atlas.open) atlas.close()
      else {
        if (menu.open) menu.close()
        map()
      }
    }
    if (e.code === 'KeyN' && !paused()) sky.toggle()
  })

  function update(elapsed,hour,night,wallTime) {
    playTime=elapsed
    history.update(warping || traveling)
    game.update(elapsed,wallTime)
    const time = Math.floor(hour*60+1e-8)%1440
    if (lastMinute !== time) {
      document.querySelector('time').textContent = formatTime(time)
      lastMinute = time
    }
    if (dark !== (night > 0.5)) {
      dark = night > 0.5
      $('weather').innerHTML = icon(dark ? 'moon' : 'sun')
    }
    const {x,z} = player.position
    if (waypoint) {
      const dx = waypoint.x - x, dz = waypoint.z - z
      const dist = Math.hypot(dx,dz)
      if (arrivedAt !== undefined) {
        if (elapsed - arrivedAt > 2) setTarget(null)
      } else if (dist < 3.4 && !waypoint.mission) {
        arrivedAt = elapsed
        $('compass').hidden = true
        $('range').textContent = 'Arrived'
      } else {
        $('compass').style.transform = 'rotate('+(Math.atan2(dx,-dz) - player.heading)+'rad)'
        $('range').textContent = Math.round(dist) + ' m'
      }
    }
    if (elapsed-lastMap < 0.07) return
    lastMap = elapsed
    $('where').textContent = catalog.location(x,z)
    const size = 190
    radar.setTransform(2,0,0,2,0,0)
    paint(radar,size,size,x,z,0.77)
    if (waypoint) {
      const dx = waypoint.x-x, dz = waypoint.z-z
      const zoom = Math.min(0.77,68/Math.hypot(dx,dz))
      const u = 95+dx*zoom, v = 95+dz*zoom
      radar.setLineDash([4,3])
      radar.strokeStyle = '#ae420a'
      radar.lineWidth = 2
      radar.beginPath()
      radar.moveTo(95,95)
      radar.lineTo(u,v)
      radar.stroke()
      radar.setLineDash([])
      pin(radar,u,v)
    }
    marker(radar,95,95,player.heading)
  }
  return {update, game, get paused() { return paused() },
    setWarping(value){
      warping=value
      player.setEnabled(!paused())
      $('hud').inert=value
    },
    setWorld(next,obstacles){
      data=next
      collision=obstacles
      catalog=createPlaces(data, collision, player)
      paint=cartography(data)
      openMap.setWorld(data,catalog,paint)
      refreshStops()
      history.setWorld(data,catalog)
      setTarget(null)
      game.setWorld(data,catalog,collision)
      document.querySelector('.era').textContent=data.era.id==='today'?'Today':data.era.id
      document.querySelector('#atlas h2').textContent='Campus map · '+document.querySelector('.era').textContent
    }
  }
}
