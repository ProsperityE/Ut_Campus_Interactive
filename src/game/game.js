import {students} from './students.js'
import {wardrobe} from './wardrobe.js'
import {spirit} from './spirit.js'
import {welcome} from './welcome.js'
import {photography} from './photo.js'
import {journal} from './journal.js'
import {landmarks} from './activities.js'
import {lookout} from './lookout.js'
import {collectibles} from './collectibles.js'
import {missionBoard} from './missions.js'
import {riding} from './riding.js'
import {discovery} from './discovery.js'
import './game.css'

const storageKey='bevo.campus.progress.v1'
const defaults=()=>({outfit:{},archive:{},overheard:[],cheers:[],bonus:0,places:{},records:{},stars:[],stamps:{},eras:[],awards:[],rides:[],blanket:0,welcomed:false})
export function createGame(context,base){
  let saved
  try {saved=JSON.parse(localStorage.getItem(storageKey))} catch {}
  const save=defaults()
  for(const key in save){
    const value=saved?.[key]
    if(value!=null&&typeof value===typeof save[key]&&Array.isArray(value)===Array.isArray(save[key]))save[key]=value
  }
  for(const era of ['1883','1969','today'])if(!Array.isArray(save.places[era]))save.places[era]=[]
  // Retired race times still count toward Spirit, without pre-awarding the new stories.
  for(const id of ['class','time','shade','reel','errand','future']){
    if(save.records[id]){
      save.archive??={}
      save.archive[id]=save.records[id]
      delete save.records[id]
      save.bonus+=20
    }
  }
  const g={...context,save,time:0,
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
  const modal=document.querySelector('#challenge')
  g.popup=(title,text,choices=[])=>{
    document.querySelector('#atlas').close()
    modal.querySelector('h2').textContent=title
    modal.querySelector('p').textContent=text
    const actions=modal.querySelector('div')
    actions.replaceChildren()
    for(const [label,fn] of [...choices,['Close']]){
      const b=document.createElement('button')
      b.textContent=label
      if(fn)b.className='primary'
      b.onclick=()=>{modal.close();fn?.()}
      actions.append(b)
    }
    g.player.setEnabled(false)
    modal.showModal()
  }
  const overlays=['chat','wardrobe','challenge','offices','arcade','lookout','journal','reset-confirm','photo','welcome'].map(id=>document.getElementById(id))
  Object.defineProperty(g,'modal',{get:()=>overlays.some(el=>el.open)})
  modal.onclose=()=>g.player.setEnabled(!g.paused())
  const prompt=document.querySelector('#action')
  g.offer=(label,perform)=>{
    g.action=perform
    prompt.querySelector('span').textContent=label
  }
  prompt.onclick=()=>g.action?.()
  g.discovery=discovery(g,base)
  g.rides=riding(g)
  g.missions=missionBoard(g)
  g.stars=collectibles(g)
  lookout(g)
  g.activities=landmarks(g)
  g.spirit=spirit(g)
  g.journal=journal(g,defaults)
  g.wardrobe=wardrobe(g)
  g.students=students(g)
  g.photo=photography(g)
  g.intro=welcome(g)
  window.addEventListener('keydown',e=>{
    if(e.repeat||e.metaKey||e.ctrlKey||e.altKey||g.paused()||e.target.closest?.('input,textarea,select'))return
    if(e.code==='KeyQ')return g.spirit.salute()
    if(e.code==='KeyJ')return g.journal.open()
    if(e.code==='KeyP')return g.photo.open()
    g.rides.key(e)
  })
  g.update=(elapsed,wallTime)=>{
    const dt=Math.max(0,elapsed-g.time)
    g.time=elapsed
    if(g.paused())return
    g.action=null
    g.stars.update()
    g.wardrobe.update()
    g.discovery.update()
    g.rides.update()
    g.activities.update()
    g.spirit.update()
    g.missions.update(wallTime??dt)
    g.students.update()
    g.journal.update()
    if(g.missions.current)document.getElementById('tour-tip').hidden=true
    prompt.hidden=!g.action
  }
  g.setWorld=(data,catalog,collision)=>{
    Object.assign(g,{data,catalog,collision})
    g.discovery.reset()
    g.action=null
    prompt.hidden=true
    g.rides.refresh()
    g.missions.sync()
    g.stars.sync()
    g.activities.sync()
    g.students.sync()
    g.photo.changed()
  }
  g.interact=()=>{
    if(g.action)return g.action()
    const active=g.history.active
    if(!g.discovery.linked&&active&&!active.future&&active!==g.discovery.current)return g.history.interact()
    if(g.discovery.current)return g.discovery.read()
    g.history.interact()
  }
  return g
}
