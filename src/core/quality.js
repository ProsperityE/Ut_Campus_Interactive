const tiers = {
  low:    {dpr:.85, pixels:950000,  shadow:1024, interval:.11,  range:370, detail:.6,  trees:280},
  medium: {dpr:1.1, pixels:1650000, shadow:1536, interval:.055, range:570, detail:.82, trees:390},
  high:   {dpr:1.5, pixels:3000000, shadow:2048, interval:0,    range:790, detail:1,   trees:530},
}

// Keep the same object when switching so the world can apply changes
// without regenerating its static batches or losing the player's position.
export const quality={...tiers.medium, name:'medium', revision:0}
const densities = {low:.38, medium:.70, high:1}
const foliageKey='bevo.foliage.v1'
quality.density=densities.medium

function foliageControl() {
  const controls=document.querySelector('#foliage')
  function apply(name) {
    if(!Object.hasOwn(densities,name))name='medium'
    quality.density=densities[name]
    quality.revision++
    controls.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.value===name)))
  }
  let saved
  try { saved=localStorage.getItem(foliageKey) } catch { /* Private browsing */ }
  apply(saved)
  controls.onclick=e=>{
    if(!Object.hasOwn(densities,e.target.value))return
    apply(e.target.value)
    try { localStorage.setItem(foliageKey,e.target.value) } catch { /* Session only */ }
  }
}

const storageKey='bevo.graphics.v1'

export function createQuality(renderer,camera) {
  foliageControl()
  const controls=document.querySelector('#quality')
  const message=document.querySelector('#quality-state')
  let selected
  try { selected=localStorage.getItem(storageKey) } catch { /* Private browsing */ }
  let automatic=!Object.hasOwn(tiers,selected)
  let pendingResize=false, ratio, maximum, seconds=0, frames=0, warmup=3

  function resize() {
    maximum=Math.min(quality.dpr,devicePixelRatio,Math.sqrt(quality.pixels/(innerWidth*innerHeight)))
    ratio=maximum
    seconds=frames=0
    camera.aspect=innerWidth/innerHeight
    camera.updateProjectionMatrix()
    renderer.setDrawingBufferSize(innerWidth,innerHeight,ratio)
  }

  function apply(name, label, defer=false) {
    Object.assign(quality,tiers[name],{name,revision:quality.revision+1})
    controls.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.value===name)))
    message.textContent=label
    // Resizing clears the back buffer. Keep the last frame behind the menu.
    pendingResize=defer
    if(!defer)resize()
    if(!automatic){
      try { localStorage.setItem(storageKey,name) } catch { /* Session only */ }
    }
  }
  controls.addEventListener('click',event=>{
    const level=event.target.value
    if(!Object.hasOwn(tiers,level))return
    automatic=false
    apply(level,'Selected',true)
  })
  apply(automatic?'medium':selected,automatic?'Measuring…':'Selected')
  window.addEventListener('resize',resize)

  return function sample(delta){
    if(pendingResize){ resize(); pendingResize=false }
    if(delta<=0)return
    if(warmup>0){ warmup--; return }
    frames++
    seconds+=delta
    // Avoid frame-time estimates from just one slow shader compilation.
    if(seconds<1.8 || frames<4)return
    const fps=frames/seconds
    seconds=frames=0
    if(automatic){
      automatic=false
      apply(fps<35?'low':fps>=58?'high':'medium','Auto-selected')
      return
    }
    const step=fps<46?-.12:fps>57?.045:0
    const next=Math.min(maximum,Math.max(.6,ratio+step))
    if(next!==ratio){
      ratio=next
      renderer.setDrawingBufferSize(innerWidth,innerHeight,ratio)
    }
  }
}
