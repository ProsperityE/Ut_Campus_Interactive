import * as THREE from 'three'
import './ui/style.css'
import { createCollision } from './core/collision.js'
import { createQuality } from './core/quality.js'
import { createSky } from './world/sky.js'
import { prepareElevation, heightAt } from './world/elevation.js'
import { campusAt } from './data/eras.js'
import { buildCampus } from './world/campus.js'
import { timeMachine } from './ui/timeMachine.js'
import { createPlayer } from './player/player.js'
import { createHUD } from './ui/hud.js'

const canvas = document.querySelector('#campus')
const loading = document.querySelector('#loading')
async function progress(message, value) {
  document.querySelector('#load-message').textContent = message
  loading.querySelector('progress').value = value
  await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
}

async function start() {
  const response = await fetch(import.meta.env.BASE_URL + 'campus.json')
  if (!response.ok) throw new Error('Campus data unavailable')
  const base = await response.json()
  const data = campusAt(base,'today')
  const renderer = new THREE.WebGLRenderer({canvas, antialias: true, powerPreference: 'high-performance'})
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = .94
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(58, innerWidth/innerHeight, .17, 2350)
  const quality = createQuality(renderer, camera)
  prepareElevation(data)
  const collision = createCollision(data)
  const spawn = {x: -14.5, z: 173, yaw: Math.atan2(16.25,173)}
  const player = createPlayer(scene, camera, canvas, spawn, collision, data)
  const sky = createSky(scene)

  await progress('Building the Forty Acres…', 38)
  let current=buildCampus(scene,data,collision,player.position)
  const cache=new Map([['today',current]])
  await progress('Lighting the Tower…', 92)
  const hud = createHUD(data, player, collision, sky, render, camera, scene, base, renderer)
  let elapsed = 0, last
  function render(dt,wallTime=dt) {
    elapsed += dt
    player.update(dt, elapsed, sky.clock.night)
    if(hud.game.intro.active)hud.game.intro.frame(elapsed)
    hud.game.spirit.view()
    hud.game.photo.beforeRender()
    const {hour, night} = sky.update(wallTime, camera, player.position)
    current.update(camera,night,hour,elapsed)
    hud.update(elapsed, hour, night,wallTime)
    renderer.render(scene, camera)
  }
  function load(id){
    if(!cache.has(id)){
      const next=campusAt(base,id)
      prepareElevation(next)
      try {
        cache.set(id,buildCampus(scene,next,createCollision(next),player.position))
      } finally {
        prepareElevation(current.data)
      }
    }
    return cache.get(id)
  }
  function activate(next){
    current=next
    prepareElevation(next.data)
    player.setWorld(next.data,next.collision,elapsed,sky.clock.night)
    hud.setWorld(next.data,next.collision)
    last=undefined
  }
  const machine=timeMachine(scene,player,hud,heightAt,{
    current:()=>current,load,activate,draw:()=>render(0),
    prime:next=>next.update(camera,sky.clock.night,sky.clock.hour,elapsed)
  })
  hud.game.changeEra=machine.travel
  render(0)
  loading.remove()
  document.querySelector('#hud').hidden = hud.game.intro.active

  if (import.meta.env.DEV && new URLSearchParams(location.search).has('debug')) {
    window.campusGame = {
      get data(){return current.data}, get collision(){return current.collision},
      heightAt,scene,renderer,camera,player,sky,hud,render,machine,
      setEra(id){
        machine.show(id)
        const next=load(id)
        current.root.visible=false
        next.root.visible=true
        activate(next)
      }
    }
  }
  requestAnimationFrame(function tick(now) {
    requestAnimationFrame(tick)
    if (hud.game.wardrobe.active){last=undefined;return}
    if (document.hidden || (hud.paused && !hud.game.intro.active)) {
      if (!document.hidden && sky.clock.changed) render(0)
      last = undefined
      return
    }
    const delta = last === undefined ? 0 : (now-last)/1000
    last = now
    quality(delta)
    render(Math.min(delta, 0.1),hud.game.intro.active?0:delta)
  })
}

start().catch(error => {
  document.querySelector('#load-message').textContent =
    'Campus could not load. Enable WebGL 2 and reload the page.'
  loading.querySelector('progress').hidden = true
  console.error(error)
})
