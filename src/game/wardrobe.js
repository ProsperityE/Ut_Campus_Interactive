import * as T from 'three'
import {makeBevo} from '../player/bevo.js'
import {trail} from '../player/gear.js'
import {blankets} from '../data/rewards.js'
import './wardrobe.css'

const $=id=>document.getElementById(id)
const groups={
  blanket:['Blanket',...blankets.map(b=>b[0])],
  style:['Weave','Solid','Twin stripe','Check','Stadium chevrons'],
  wrap:['Horn wraps','Bare','Ruby','Blue','Pond green','Gold'],
  tips:['Horn tips','Natural','Ink','Flame','Brass'],
  hat:['Accessory','None','Sunglasses','Headphones','Class cap','Bandana','Party hat','Court shades','Band headphones','Courier scarf'],
  trail:['Gallop trail','Off','Confetti','Orange sparks']
}
const locks={
  style3:['Win at the stadium','stamp','std'],style1:['Late for Class','mission','bell'],
  wrap3:['Rescue the sliders','stamp','pond'],wrap4:['Tier 2','tier',2],
  tips3:['Opening Day','mission','opening'],hat3:['Gone to Texas','mission','gone'],
  hat6:['Win at Gregory','stamp','gre'],hat7:['Conduct at Bass','stamp','pac'],
  hat8:['Time Courier','mission','parcel'],trail2:['Hex Rally','mission','hex']
}
function clean(word){
  return String(word??'').normalize('NFKD').replace(/[^a-z0-9 !.-]/gi,'').toUpperCase().trim().slice(0,8)
}
function blocked(s){
  const key=s.replace(/[0-9!]/g,c=>({'0':'O','1':'I','3':'E','4':'A','5':'S','7':'T','8':'B','!':'I'}[c]??c)).replace(/[^A-Z]/g,'')
  return /F+U+C*K|SH+I+T|B+I+T+C+H|C+U+N+T|D+I+C+K|P+U+S+S+Y|N+I+G+([AE]|ER)|F+A+G+|ASSHOLE|^ASS$|PORN|SLUT|WHORE|COCK/.test(key)
}
export function wardrobe(g){
  const dialog=$('wardrobe'),canvas=$('fitting-preview')
  const tracks=trail(g.scene)
  const text=$('patch-text'),tag=$('name-tag')
  let render,scene,cam,bevo,frame,options,spin,angle
  const controls=[]
  function lock(key,i){
    if(key==='blanket'){
      const n=blankets[i][2]
      return i===4?(g.save.stars.length<5?'5 stars':''):g.save.awards.length<n?n+' awards':''
    }
    const rule=locks[key+i]
    if(!rule)return ''
    const [label,type,value]=rule
    const ready=type==='tier'?g.spirit.tier>=value:type==='stamp'?g.save.stamps[value]:g.save.records[value]
    return ready?'':label
  }
  function apply(){
    const opt=g.save.outfit
    for(const [key,items] of Object.entries(groups)){
      const i=key==='blanket'?g.save.blanket:opt[key]
      opt[key]=Number.isInteger(i)&&i>=0&&i<items.length-1&&!lock(key,i)?i:0
    }
    for(const key of ['text','tag']){
      const value=clean(opt[key])
      opt[key]=blocked(value)?'':value
    }
    g.player.dress(opt,blankets[opt.blanket][1])
  }
  function preview(){
    if(!render){
      render=new T.WebGLRenderer({canvas,alpha:true,antialias:true})
      scene=new T.Scene()
      cam=new T.PerspectiveCamera(33,1, .1,40)
      const lamp=new T.DirectionalLight(0xffecd2,2.1)
      lamp.position.set(4,7,-3)
      bevo=makeBevo()
      scene.add(lamp,new T.HemisphereLight(0xfffcee,0xe4b494,1.91),bevo.root)
      const floor=new T.Mesh(new T.CylinderGeometry(2.06,2.14,.13,64),new T.MeshStandardMaterial({color:0xf6c687}))
      floor.position.y=-.072
      scene.add(floor)
    }
    const draw=t=>{
      if(!dialog.open)return
      const w=canvas.clientWidth,h=canvas.clientHeight
      if(w&&h){
        if(canvas.width!==w*2||canvas.height!==h*2){
          render.setSize(w*2,h*2,false)
          cam.aspect=w/h
          cam.position.set(0,3.5,-Math.max(6,10.63/cam.aspect))
          cam.lookAt(0,1.19,-.15);cam.updateProjectionMatrix()
        }
        if(spin)angle+=Math.min(.05,(t-(draw.last??t))/1000)*.62
        draw.last=t
        bevo.root.rotation.y=angle
        bevo.animate(t/1000,0,.016,0)
        render.render(scene,cam)
      }
      frame=requestAnimationFrame(draw)
    }
    frame=requestAnimationFrame(draw)
  }
  function refresh(){
    const issues=blocked(clean(text.value))||blocked(clean(tag.value))
    $('filter-note').textContent=issues?'Please choose different wording.':'Up to 8 letters or digits. Text appears on both sides.'
    $('wear').disabled=issues
    options.text=issues?'':clean(text.value)
    options.tag=issues?'':clean(tag.value)
    for(const {b,key,i} of controls){
      const need=lock(key,i)
      b.disabled=!!need
      b.setAttribute('aria-pressed',options[key]===i)
      b.lastChild.textContent=need
    }
    $('locker').textContent='Spirit '+g.spirit.value+'  ·  '+controls.filter(c=>!c.b.disabled).length+' / '+controls.length+' options'
    bevo.dress(options,blankets[options.blanket][1])
  }
  for(const [key,[label,...items]] of Object.entries(groups)){
    const field=document.createElement('fieldset'),legend=document.createElement('legend')
    legend.textContent=label
    field.append(legend)
    items.forEach((title,i)=>{
      const b=document.createElement('button')
      if(key==='blanket'){
        const dot=document.createElement('i')
        dot.style.background='#'+blankets[i][1].toString(16).padStart(6,'0')
        b.append(dot)
      }
      b.append(title,document.createElement('small'))
      b.onclick=()=>{options[key]=i;refresh()}
      b.dataset.item=key+i
      controls.push({key,i,b})
      field.append(b)
    })
    $('swatches').append(field)
  }
  function open(){
    options={...g.save.outfit,blanket:g.save.blanket}
    angle=.64
    spin=!matchMedia('(prefers-reduced-motion: reduce)').matches
    $('turn').textContent=spin?'Pause spin':'Spin Bevo'
    dialog.showModal()
    text.value=options.text;tag.value=options.tag
    preview()
    refresh()
  }
  text.oninput=tag.oninput=refresh
  $('turn').onclick=()=>{spin=!spin;$('turn').textContent=spin?'Pause spin':'Spin Bevo'}
  $('random').onclick=()=>{
    for(const key of Object.keys(groups)){
      const free=controls.filter(c=>c.key===key&&!c.b.disabled)
      options[key]=free[Math.floor(Math.random()*free.length)].i
    }
    refresh()
  }
  $('wear').onclick=()=>{
    g.save.outfit=options
    g.save.blanket=options.blanket
    apply();g.persist()
    g.students.outfitChanged()
    dialog.close()
    g.redraw(0)
  }
  $('intro-wardrobe').onclick=$('pause-wardrobe').onclick=open
  dialog.querySelector('.close').onclick=()=>dialog.close()
  dialog.onclose=()=>cancelAnimationFrame(frame)
  apply()
  return {get active(){return dialog.open},apply,update:()=>tracks(g.save.outfit.trail,g.player,g.time)}
}
