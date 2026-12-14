import * as THREE from 'three'
import './ui/style.css'
import { createCollision } from './core/collision.js'
import { createQuality } from './core/quality.js'
import { createSky } from './world/sky.js'
import { prepareElevation, heightAt } from './world/elevation.js'
import { createGround } from './world/ground.js'
import { createBuildings } from './world/buildings.js'
import { createTower } from './world/tower.js'
import { createVenues } from './world/venues.js'
import { createFurniture } from './world/furniture.js'
import { createStreetLife } from './world/streetLife.js'
import { createVegetation } from './world/vegetation.js'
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
  const data = await response.json()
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

  await progress('Laying out streets and walks…', 22)
  const ground = createGround(scene, data)
  await progress('Building the Forty Acres…', 45)
  const buildings = createBuildings(scene, data)
  const tower = createTower(scene, data)
  const venues = createVenues(scene, data)
  await progress('Planting the live oaks…', 74)
  const furniture = createFurniture(scene, data)
  const streetLife = createStreetLife(scene,data)
  const trees = createVegetation(scene, data, player.position, collision)
  await progress('Lighting the Tower…', 92)
  const hud = createHUD(data, player, collision, sky, render)

  let elapsed = 0, last
  function render(dt,wallTime=dt) {
    elapsed += dt
    player.update(dt, elapsed, sky.clock.night)
    const {hour, night} = sky.update(wallTime, camera, player.position)
    ground(elapsed, night, player.position)
    buildings(camera, night)
    tower(camera, night, hour)
    venues(camera, night)
    furniture(camera, night)
    streetLife(camera,night)
    trees(camera, night, elapsed)
    hud.update(elapsed, hour, night)
    renderer.render(scene, camera)
  }
  render(0)
  loading.remove()
  document.querySelector('#hud').hidden = false

  if (import.meta.env.DEV && new URLSearchParams(location.search).has('debug')) {
    window.campusGame = {data, heightAt, scene, renderer, camera, collision, player, sky, hud, render}
  }
  requestAnimationFrame(function tick(now) {
    requestAnimationFrame(tick)
    if (document.hidden || hud.paused) {
      if (!document.hidden && sky.clock.changed) render(0)
      last = undefined
      return
    }
    const delta = last === undefined ? 0 : (now-last)/1000
    last = now
    quality(delta)
    render(Math.min(delta, 0.1),delta)
  })
}

start().catch(error => {
  document.querySelector('#load-message').textContent =
    'Campus could not load. Enable WebGL 2 and reload the page.'
  loading.querySelector('progress').hidden = true
  console.error(error)
})
