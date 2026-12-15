import * as THREE from 'three'
import {eras} from '../data/eras.js'

// Drape the expanding front over the active ground surface every frame.
function ripple(scene,heightAt){
  const n=96, geometry=new THREE.BufferGeometry()
  const p=new THREE.BufferAttribute(new Float32Array((n+1)*6),3)
  const index=[]
  for(let i=0;i<n*2;i+=2)index.push(i,i+1,i+2,i+1,i+3,i+2)
  geometry.setAttribute('position',p)
  geometry.setIndex(index)
  const material=new THREE.MeshBasicMaterial({side:THREE.DoubleSide,color:0xbf5700,
    transparent:true,depthWrite:false,toneMapped:false})
  const wave=new THREE.Mesh(geometry,material)
  wave.frustumCulled=false
  wave.visible=false
  scene.add(wave)
  return (pos,t)=>{
    wave.visible=t>0&&t<1
    if(!wave.visible)return
    material.opacity=.82*(1-t*t)
    for(let i=0;i<=n;i++){
      const a=i*2*Math.PI/n
      for(let j=0;j<2;j++){
        const r=t*(44+170*t)+j*(.66+t*3)
        const x=pos.x+r*Math.sin(a),z=pos.z+r*Math.cos(a)
        p.setXYZ(i*2+j,x,heightAt(x,z)+.24,z)
      }
    }
    p.needsUpdate=true
  }
}

export function timeMachine(scene,player,hud,heightAt,options){
  const panel=document.querySelector('#eras'),counter=document.querySelector('#year-roll')
  const wave=ripple(scene,heightAt)
  const buttons=[...panel.querySelectorAll('button')]
  let busy=false
  function show(id){
    for(const b of buttons)b.setAttribute('aria-pressed',String(b.value===id))
  }
  const smooth=t=>THREE.MathUtils.smoothstep(t,0,1)
  async function travel(id){
    const old=options.current()
    if(busy||hud.paused||old.data.era.id===id)return
    busy=true
    hud.setWarping(true)
    counter.hidden=false
    const to=eras.find(e=>e.id===id)
    const from=old.data.era.year
    counter.textContent=from
    counter.style.transform=''
    show(id)
    try {
      await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
      const next=options.load(id)
      const all=id==='1883'||old.data.era.id==='1883'
      const lower=old.movingParts(all),raise=next.movingParts(all)
      const duration=matchMedia('(prefers-reduced-motion: reduce)').matches?160:2060
      let start,switched=false
      next.root.visible=true
      // The incoming scene keeps its own materials and culling state.
      options.prime(next)
      const step=now=>{
        start??=now
        const t=Math.min(1,(now-start)/duration)
        const split=t>=.5
        if(split&&!switched){
          options.activate(next)
          switched=true
        }
        old.land.visible=!split
        next.land.visible=split
        if(!all){
          old.shared.visible=!split
          next.shared.visible=split
        }
        lower(1-smooth((t-.04)/.56))
        raise(smooth((t-.4)/.56))
        wave(player.position,t)
        const year=from+(to.year-from)*smooth(t)
        counter.textContent=Math.round(year)
        counter.style.transform='perspective(360px) rotateX('+(1080*smooth(t))+'deg)'
        options.draw()
        return t===1
      }
      await new Promise((resolve,reject)=>{
        function frame(now){
          try { if(step(now))resolve();else requestAnimationFrame(frame) }
          catch(e){reject(e)}
        }
        requestAnimationFrame(frame)
      })
      old.root.visible=false
      lower(1)
      raise(1)
      old.land.visible=old.shared.visible=true
    } finally {
      wave(player.position,1)
      busy=false
      hud.setWarping(false)
      counter.hidden=true
    }
  }
  for(const b of buttons)b.onclick=()=>{b.blur();travel(b.value)}
  window.addEventListener('keydown',e=>{
    if(e.repeat||e.metaKey||e.ctrlKey||e.altKey||hud.paused||e.target.closest?.('input'))return
    const index=e.shiftKey?['Digit1','Digit2','Digit3'].indexOf(e.code):-1
    if(eras[index]){e.preventDefault();travel(eras[index].id)}
  })
  return {show,travel,get busy(){return busy}}
}
