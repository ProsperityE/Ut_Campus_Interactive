import {featured} from './facts.js'
import './welcome.css'
const $=id=>document.getElementById(id)

export function welcome(g){
  const screen=$('welcome'),keys=$('start-controls'),tour=$('tour-tip')
  const p=g.player,cam=g.camera
  const stops=[
    ['1883',-36,38,-33,22,'Visit Old Main','Find the orange i or press E near the entrance.'],
    ['1969',540,243,572,246,'Meet the stadium','The mint diamond marks a game. Move toward it and press E to play.'],
    ['today',194,250,210,60,'Race up Speedway','Try 2 for the scooter. Hold Shift to boost, then use M to find a gold mission flag.']
  ]
  let stop=-1
  async function visit(i){
    tour.hidden=true
    if(i>=stops.length){g.notify('Tour complete · J opens your journal');return}
    stop=i
    const [era,x,z,tx,tz,title,tip]=stops[i]
    if(g.id!==era)await g.changeEra(era)
    if(stop!==i)return
    await g.travel({x,z,yaw:Math.atan2(tx-x,z-tz)})
    tour.querySelector('small').textContent='Quick tour · '+(i+1)+' / 3'
    tour.querySelector('strong').textContent=title
    tour.querySelector('p').textContent=tip
    $('tour-next').textContent=i<2?'Next stop →':'Start exploring'
    tour.hidden=false
  }
  $('tour-next').onclick=()=>visit(stop+1)
  $('tour-end').onclick=()=>{tour.hidden=true;stop=-1}
  const query=new URLSearchParams(location.search)
  if(import.meta.env.DEV&&query.has('debug')&&!query.has('welcome'))return {active:false}
  const facts=['wel','gre','hrh','pma','old','btl','pac','jes','mai','oaks','ut'].map(id=>featured.find(f=>f.place===id))
  let fact=0
  function trivia(){
    const f=facts[fact++%facts.length]
    $('trivia').querySelector('span').textContent=f.hook
    $('trivia').querySelector('small').textContent=f.story
  }
  $('trivia').onclick=trivia
  trivia()
  const rotation=setInterval(trivia,7900)
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  function frame(t){
    const portrait=innerWidth<720
    const a=.086+(reduced?0:.038*Math.sin(t*.29))
    p.preview(t)
    const distance=portrait?9:8.6
    cam.position.set(p.position.x-Math.sin(a)*distance,p.position.y+2.52,p.position.z+distance*Math.cos(a))
    cam.rotation.set(.062,-a,0,'YXZ')
    cam.setViewOffset(innerWidth,innerHeight,portrait?0:-innerWidth*.206,portrait?innerHeight*.07:0,innerWidth,innerHeight)
  }
  p.setEnabled(false)
  screen.oncancel=e=>e.preventDefault()
  screen.showModal()
  $('intro-rides').onclick=e=>{
    const b=e.target.closest('button')
    if(!b)return
    p.setMode(Number(b.value))
    for(const button of $('intro-rides').children)button.setAttribute('aria-pressed',button===b)
    g.redraw(0)
  }
  const controls=$('controls').querySelector('dl').cloneNode(true)
  keys.append(controls)
  keys.querySelector('.close').onclick=()=>keys.close()
  $('intro-help').onclick=()=>keys.showModal()
  screen.onkeydown=e=>{
    if(e.code==='KeyH'&&!e.repeat){e.stopPropagation();keys.showModal()}
  }
  function play(guide){
    clearInterval(rotation)
    screen.close()
    document.activeElement?.blur()
    cam.clearViewOffset()
    $('hud').hidden=false
    p.setEnabled(true)
    g.rides.refresh()
    g.redraw(0)
    if(guide)visit(0)
    else if(!g.save.welcomed)g.notify('M opens the map · Choose a gold flag for a mission')
    g.save.welcomed=true
    g.persist()
  }
  $('play').onclick=()=>play(false)
  $('quick-tour').onclick=()=>play(true)
  return {get active(){return screen.open},frame}
}
