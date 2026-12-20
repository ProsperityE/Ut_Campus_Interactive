import {MathUtils,Vector3} from 'three'
import {heightAt} from '../world/elevation.js'
import {eraName} from './discovery.js'
import './photo.css'

const $=id=>document.getElementById(id)
const filters={
  '1883':'sepia(.86) contrast(1.09) brightness(.96)',
  '1969':'saturate(.75) sepia(.24) contrast(.92) brightness(1.09)',
  today:'none'
}
export function photography(g){
  const bar=$('photo'),view=$('photo-view'),canvas=g.renderer.domElement,ghost=$('ghost')
  const {camera,player}=g
  const center=new Vector3(),offset=new Vector3()
  let saved,origin,yaw,pitch,radius,tilt,style,drag,pending=false,until=0
  const here=()=>saved&&saved.era!==g.id&&Math.hypot(saved.x-player.position.x,saved.z-player.position.z)<9
  const capturePose=()=>({position:camera.position.clone(),rotation:camera.quaternion.clone(),fov:camera.fov})
  function applyPose(pose){
    camera.position.copy(pose.position)
    camera.quaternion.copy(pose.rotation)
    camera.fov=pose.fov
    camera.updateProjectionMatrix()
  }
  function frame(){
    center.copy(player.position)
    center.y+=1.12*player.size
    const reach=radius*Math.cos(pitch)
    const dx=reach*Math.sin(yaw),dz=reach*Math.cos(yaw)
    const distance=g.collision.cameraDistance(center.x,center.z,dx,dz)
    const x=center.x+distance*Math.sin(yaw),z=center.z+distance*Math.cos(yaw)
    const y=Math.max(heightAt(x,z)+.7,center.y+radius*Math.sin(pitch))
    camera.position.set(x,y,z)
    camera.rotation.set(tilt-Math.atan2(y-center.y,distance),yaw,0,'YXZ')
    g.redraw(0)
  }
  function orbit(dx,dy,zoom=1){
    yaw+=dx
    pitch=MathUtils.clamp(pitch+dy,-.08,1.32)
    radius=MathUtils.clamp(radius*zoom,3*player.size,35)
    frame()
  }
  function filter(id){
    style=id
    canvas.style.filter=filters[id]
    for(const b of $('filters').children)b.setAttribute('aria-pressed',String(b.value===id))
  }
  function open(){
    if(g.paused())return
    origin=capturePose()
    stopGhost()
    player.setEnabled(false)
    $('hud').hidden=true
    bar.showModal()
    $('photo-message').textContent='Drag to orbit · Scroll to zoom · Esc to leave'
    center.copy(player.position)
    center.y+=1.12*player.size
    offset.subVectors(camera.position,center)
    radius=offset.length()
    yaw=Math.atan2(offset.x,offset.z)
    pitch=Math.atan2(offset.y,Math.hypot(offset.x,offset.z))
    tilt=MathUtils.clamp(camera.rotation.x+pitch,0,.32)
    filter(g.id)
    frame()
  }
  function take(){
    // Read the back buffer in the same event turn as the WebGL draw.
    g.redraw(0)
    const out=document.createElement('canvas')
    out.width=canvas.width
    out.height=canvas.height
    const ctx=out.getContext('2d')
    ctx.filter=filters[style]
    ctx.drawImage(canvas,0,0)
    ctx.filter='none'
    const {x,z}=player.position
    saved={era:g.id,x,z,pose:capturePose()}
    ghost.src=out.toDataURL('image/png')
    const caption=eraName(g.id)+'  ·  '+g.catalog.location(x,z)
    const unit=Math.max(12,Math.round(out.width/74))
    ctx.font='600 '+unit+'px "DM Sans", sans-serif'
    const width=Math.min(out.width-4*unit,ctx.measureText(caption).width)
    ctx.fillStyle='#172735db'
    ctx.fillRect(unit,out.height-3*unit,width+2*unit,2*unit)
    ctx.fillStyle='#ffb156'
    ctx.fillRect(unit,out.height-3*unit,unit*.2,2*unit)
    ctx.fillStyle='#fff7de'
    ctx.fillText(caption,2*unit,out.height-1.68*unit,width)
    const a=document.createElement('a')
    a.download='Bevo-'+caption.replace(/[^a-z0-9]+/gi,'-')+'.png'
    a.href=out.toDataURL('image/png')
    a.click()
    $('photo-message').textContent='Photo captured · switch eras here to compare'
  }
  function stopGhost(){
    until=0
    ghost.hidden=true
    $('compare').hidden=true
  }
  function beforeRender(){
    if(g.paused())return
    if(pending){
      pending=false
      if(here()){
        until=g.time+8
        ghost.hidden=false
        $('compare').hidden=false
        $('compare').textContent='Then · '+eraName(saved.era)+'   ×'
      }
    }
    if(!until)return
    if(!here()||g.time>=until||player.speed>.1)return stopGhost()
    // Keep the exact original lens and position where the new era permits it.
    const p=saved.pose.position
    if(!g.collision.blocked(p.x,p.z,.45)&&p.y>heightAt(p.x,p.z)+.3)applyPose(saved.pose)
    ghost.style.opacity=.26*Math.min(1,until-g.time)
  }
  $('compare').onclick=stopGhost
  canvas.addEventListener('pointerdown',stopGhost)
  canvas.addEventListener('wheel',stopGhost)
  bar.onclose=()=>{
    drag=null
    canvas.style.filter=''
    $('hud').hidden=false
    applyPose(origin)
    player.setEnabled(!g.paused())
    g.redraw(0)
  }
  bar.onkeydown=e=>{
    if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.code)){
      e.preventDefault()
      orbit((e.code==='ArrowRight'?1:e.code==='ArrowLeft'?-1:0)*.12,(e.code==='ArrowUp'?1:e.code==='ArrowDown'?-1:0)*.07)
    }
    if(e.code==='KeyP'&&!e.repeat){
      e.stopPropagation()
      bar.close()
    }
  }
  view.onpointerdown=e=>{
    view.setPointerCapture(e.pointerId)
    drag={x:e.clientX,y:e.clientY}
  }
  view.onpointermove=e=>{
    if(!drag||!view.hasPointerCapture(e.pointerId))return
    orbit((drag.x-e.clientX)*.006,(e.clientY-drag.y)*.005)
    drag={x:e.clientX,y:e.clientY}
  }
  view.onlostpointercapture=()=>{drag=null}
  view.onwheel=e=>{e.preventDefault();orbit(0,0,Math.exp(MathUtils.clamp(e.deltaY*.001,-.3,.3)))}
  window.addEventListener('resize',()=>{if(bar.open)frame()})
  $('filters').onclick=e=>{if(e.target.value)filter(e.target.value)}
  $('take-photo').onclick=take
  $('leave-photo').onclick=()=>bar.close()
  $('open-photo').onclick=open
  return {open,beforeRender,changed(){stopGhost();pending=true}}
}
