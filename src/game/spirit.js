import * as T from 'three'
import {actors,ground} from './people.js'
import {measure,note} from './music.js'
import {quality} from '../core/quality.js'

export const tiers=[
  [10,'Flying colors','Orange pennants line the mall.'],
  [40,'Strike up the band','The Longhorn Band plays on Main Mall.'],
  [90,'Game day','Tailgates and cheering fans fill the lawn.'],
  [160,'Light the sky','Run the Tower lights and fireworks from the plaza.']
]
export function points(s){
  return Object.values(s.places).reduce((n,v)=>n+v.length,0)*2+
    s.stars.length*3+Object.keys(s.stamps).length*6+Object.keys(s.records).length*20+
    s.overheard.length*4+s.cheers.length*2+s.bonus
}
const $=id=>document.getElementById(id)
export function spirit(g){
  const players=actors(g,125)
  const fireworks=new T.InstancedMesh(new T.SphereGeometry(.58,5,4),
    new T.MeshBasicMaterial({toneMapped:false,fog:false}),360)
  fireworks.frustumCulled=false
  fireworks.visible=false
  g.scene.add(fireworks)
  const mat=new T.Matrix4(),col=new T.Color()
  let tier=-1,value=-1,lastBeat=-1,until=-1,lastDraw=-1,lastEra,cheer=-2
  function refresh(){
    const n=points(g.save)
    if(n===value)return
    const next=tiers.filter(([min])=>n>=min).length
    if(value>=0&&n>value){
      $('spirit-gain').textContent='+'+(n-value)
      $('spirit-gain').animate([{opacity:1,transform:'translateY(0)'},{opacity:0,transform:'translateY(-22px)'}],1500)
      if(next>tier)g.notify('Spirit '+next+' · '+tiers[next-1][1]+' unlocked!')
    }
    tier=next;value=n
    $('spirit-label').textContent='Campus Spirit · '+tier+'/4'
    $('spirit-score').textContent=n+(tiers[tier]?' / '+tiers[tier][0]:' ★')
    $('spirit-bar').max=tiers[tier]?.[0]??n
    $('spirit-bar').value=n
    lastDraw=-1
  }
  $('spirit').onclick=()=>g.journal.open(0)
  function salute(){
    if(g.paused()||g.time-cheer<1.2)return
    cheer=g.time
    const id=g.id+'-'+Math.floor((g.player.position.x+25)/50)+'-'+Math.floor((g.player.position.z+25)/50)
    if(!g.save.cheers.includes(id)){
      g.save.cheers.push(id)
      g.persist()
    }
    $('salute').animate([{opacity:0,transform:'translateY(10px) scale(.75)'},{opacity:1,offset:.2},{opacity:1,offset:.72},{opacity:0,transform:'translateY(-35px)'}],1200)
    note(330,.42,.065,'triangle',660)
    g.missions.cheer?.()
    g.students?.cheer()
    refresh()
  }
  $('hook').onclick=salute
  // Show the whole display from the mall without moving the player.
  let show
  function showLights(code,fireworks){
    g.data.illumination=code
    g.sky.setHour(21)
    if(fireworks){
      until=g.time+15
      lastDraw=-1
    }
    if(code||fireworks)show={end:g.time+8,origin:g.player.position.clone(),era:g.id}
  }
  function view(){
    if(!show)return
    const hud=document.getElementById('hud')
    if(g.time>=show.end||g.id!==show.era||g.player.position.distanceTo(show.origin)>.45){
      show=null
      hud.classList.remove('sky-show')
      return
    }
    if(g.paused())return
    hud.classList.add('sky-show')
    const early=g.id==='1883'
    g.camera.position.set(-11,heightAtPlaza()+6,early?98:122)
    g.camera.lookAt(1.75,heightAtPlaza()+(early?22:42),0)
    g.camera.updateMatrixWorld()
  }
  function sparks(t,early){
    fireworks.visible=t<until
    if(!fireworks.visible)return
    let count=0
    const plazaY=heightAtPlaza()
    for(let j=0;j<5;j++){
      const age=(t+j*.41)%2,r=age*(26-7*age)
      const center=(j%2?-1:1)*(17+8*j)
      for(let k=0;k<64;k++){
        const a=k*2.4,u=Math.sin(k*8.82),v=Math.sqrt(1-u*u)
        const size=(1-age*.46)*(1+.25*Math.sin(t*21+k))
        mat.makeScale(size,size,size).setPosition(center+Math.cos(a)*v*r,
          plazaY+(early?22:56)+j*6.4+u*r-age*age*5,Math.sin(a)*v*r)
        fireworks.setMatrixAt(count,mat)
        fireworks.setColorAt(count++,col.set([0xff8137,0xffefb3,0xffbe33,0x82ffeb,0xff692d][j]))
      }
    }
    fireworks.count=count
    fireworks.instanceMatrix.needsUpdate=fireworks.instanceColor.needsUpdate=true
  }
  function heightAtPlaza(){return ground(g,-5,60)}
  function draw(level,t,early){
    players.begin()
    const {origin,part,person}=players,orange=0xd94b06,cream=0xffedc1
    if(level){
      for(let j=0;j<(early?5:10);j++)for(const s of [-1,1]){
        const z=55+j*19,x=-.09*z+s*10
        origin(x,ground(g,x,z),z,-.09)
        part(0x543824,0,2.58,0,.086,5.16,.086)
        part(cream,0,5.22,0,.24,.24,.24,1)
        part(orange,s*.71,3.88,0,1.42,2.4,.08)
        for(const a of [-1,1])part(cream,s*.71,3.88+a*.86,0,1.43,.102,.1)
        part(cream,s*.71,3.88,0,.65,.65,.1,0,0,.785)
        part(orange,s*.71,3.88,0,.4,.4,.11,0,0,.785)
      }
    }
    const rally=t<until
    if(level>=2){
      const count=early?9:quality.name==='low'?16:28
      for(let j=0;j<count;j++){
        const side=j%2?1:-1
        const x=side*(5+Math.floor(j/2)%7*1.35)-8
        const z=(rally?54:104)-Math.floor(j/14)*2.2+.09*x
        person(j,x,z,-side*.43,{band:!early,fan:!early,wave:early})
      }
      const size=early?9:level<3?18:Math.round(66*quality.detail)
      for(let j=0;j<size;j++){
        const z=(rally?58:110)+(j*.618%1)*(rally?24:42)
        const x=(j%2?1:-1)*(4.4+j*3.36%10)-.09*z
        person(j+50,x,z,Math.PI+x*.03,{fan:!early&&level>=3,wave:j%3===0||t-cheer<1.5})
      }
    }
    if(level>=3)for(const s of [-1,1])for(let j=0;j<(early?1:3);j++){
      const z=134+j*22,x=-.09*z+s*20
      origin(x,ground(g,x,z),z,-.09)
      part(0x8b4b23,0,.82,0,3,.18,1.2)
      part(cream,0,1.11,0,.8,.42,.74)
      for(const d of [-1,1]){
        part(0x714524,d,.42,0,.15,.84,1)
        if(early)continue
        for(const k of [-1,1])part(cream,d*2.58,1.42,k*2.4,.088,2.84,.088)
        part(j===1?cream:orange,d*1.49,3.25,0,3.36,.23,5.7,0,0,-d*.34)
        part(j===1?orange:cream,d*3,2.57,0,.1,.36,5.7)
      }
      if(!early)person(j+17,x-s*2,z+1.2,-s*1.1,{fan:true})
    }
    players.end()
  }
  function update(){
    refresh()
    const {x,z}=g.player.position,t=g.time,early=g.id==='1883'
    const distance=Math.hypot(x+8,z-(until>t?65:108))
    const level=distance>335?0:Math.max(tier,until>t?3:0)
    if(lastEra!==g.id||lastDraw<0||t-lastDraw>.063){
      draw(level,t,early)
      lastDraw=t;lastEra=g.id
    }
    const beat=Math.floor(t*3.6)
    if(level>=2&&!early&&distance<70&&beat!==lastBeat){
      lastBeat=beat
      measure(beat,1-distance/70,level>=3)
    }
    sparks(t,early)
    if((tier===4||(!early&&g.save.records.lights))&&!g.missions.current&&Math.hypot(x+5,z-64)<16){
      g.offer(early?'Launch fireworks':'Tower lights'+(tier===4?' & fireworks':''),()=>{
        if(early)return showLights(null,true)
        const light=code=>showLights(code,!!code&&tier===4)
        g.popup('Light the Tower','Set all four faces for tonight.'+(tier===4?' Pick a number for fireworks.':' Reach 160 Spirit for fireworks.'),
          [['No. 1',()=>light('1')],['Class of ’'+(g.id==='1969'?'69':'29'),()=>light(g.id==='1969'?'69':'29')],['Clear',()=>light(null)]])
      })
    }
  }
  refresh()
  return {get tier(){return tier},get value(){return value},refresh,update,salute,showLights,view,
    reset(){document.getElementById('hud').classList.remove('sky-show');show=null;until=cheer=lastDraw=-2;g.data.illumination=null;refresh()}}
}
