import {riding} from './riding.js'
import {discovery} from './discovery.js'
import './game.css'

const storageKey='bevo.campus.progress.v1'
const defaults=()=>({places:{}})
export function createGame(context,base){
  let saved
  try {saved=JSON.parse(localStorage.getItem(storageKey))} catch {}
  const g={...context,save:{...defaults(),...saved},time:0,
    get id(){return this.data.era.id},
    persist(){
      try{localStorage.setItem(storageKey,JSON.stringify(g.save))}
      catch{if(!g.volatile)g.notify('Storage unavailable · progress lasts this visit');g.volatile=true}
    },
    notify(message){
      const box=document.getElementById('notices')
      const item=document.createElement('div')
      item.className='glass'
      item.textContent=message
      box.append(item)
      if(box.children.length>3)box.firstChild.remove()
      setTimeout(()=>item.remove(),3700)
    }
  }
  const prompt=document.querySelector('#action')
  g.offer=(label,perform)=>{
    g.action=perform
    prompt.querySelector('span').textContent=label
  }
  prompt.onclick=()=>g.action?.()
  g.discovery=discovery(g,base)
  g.rides=riding(g)
  window.addEventListener('keydown',e=>{
    if(e.repeat||e.metaKey||e.ctrlKey||e.altKey||g.paused()||e.target.closest?.('input,textarea,select'))return
    g.rides.key(e)
  })
  g.update=elapsed=>{
    const dt=Math.max(0,elapsed-g.time)
    g.time=elapsed
    if(g.paused())return
    g.action=null
    g.discovery.update()
    g.rides.update()
    prompt.hidden=!g.action
  }
  g.setWorld=(data,catalog,collision)=>{
    Object.assign(g,{data,catalog,collision})
    g.discovery.reset()
    g.action=null
    prompt.hidden=true
    g.rides.refresh()
  }
  g.interact=()=>{
    if(g.action)return g.action()
    if(g.history.active&&!g.history.active.future)g.history.interact()
    else if(g.discovery.current)g.history.show(g.discovery.current)
    else g.history.interact()
  }
  return g
}
