import {contest} from './contest.js'
import {prizes} from '../data/activities.js'
// A single animation loop lives only while the arcade is open.
const $=id=>document.getElementById(id)
export function arcade(g,site,win){
  const {spec,place}=site,[name,kind,hint,verb]=spec
  const dialog=$('arcade'),canvas=$('playfield'),ctx=canvas.getContext('2d')
  $('arcade-name').textContent=name
  $('arcade-site').textContent=place.name
  const status=$('arcade-status'),controls=$('arcade-input')
  const game=contest(kind,ctx,finish),memory=kind==='memory'
  let frame,over=false,time=0,step=0,last,position=.5
  const sequence=Array.from({length:5},()=>Math.floor(Math.random()*3))
  const speed=1.8+site.place.name.length%5*.22
  function buttons(labels){
    controls.replaceChildren()
    labels.forEach((label,i)=>{
      const b=document.createElement('button')
      b.textContent=label
      b.onclick=()=>press(i)
      controls.append(b)
    })
  }
  function finish(ok){
    over=true
    const fresh=!g.save.stamps[place.story]
    if(ok)win(site)
    const bonus=prizes[place.story]
    status.textContent=ok?'You did it! '+(fresh?'+6 Spirit · Stamp earned':'Stamp collected')+(bonus?' · '+bonus+' unlocked':''):'So close! Give it another try.'
    buttons(['Try again','Done'])
  }
  function press(i){
    if(over){
      if(i===1)return dialog.close()
      cancelAnimationFrame(frame)
      return arcade(g,site,win)
    }
    if(game)return game.press(i,time)
    if(memory){
      if(time<4)return
      if(i!==sequence[step])return finish(false)
      if(++step===5)return finish(true)
      status.textContent=step+' / 5 correct'
    }else finish(Math.abs(position-.5)<.105)
  }
  dialog.onkeydown=e=>{
    if(over||e.repeat)return
    const action=game?.labels.length===3||memory?['ArrowLeft','ArrowUp','ArrowRight'].indexOf(e.code):e.code==='Space'?0:-1
    if(action>=0){e.preventDefault();press(action)}
  }
  function text(value,x,y,size=20,color='#fff4d9'){
    ctx.fillStyle=color;ctx.font='bold '+size+'px sans-serif';ctx.textAlign='center';ctx.fillText(value,x,y)
  }
  function dot(x,y,r,color){
    ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fillStyle=color;ctx.fill()
  }
  function draw(now){
    const dt=Math.min(.1,(now-(last??now))/1000)
    time+=dt
    last=now
    ctx.fillStyle='#203342'
    ctx.fillRect(0,0,520,280)
    if(game)game.draw(time,dt)
    else if(memory){
      const k=Math.floor(time/.72)
      text(time<4?'Watch the sequence':'Repeat the sequence',260,62,24)
      spec.slice(2).forEach((word,i)=>{
        const on=k<5&&time%.72<.55&&i===sequence[k]
        dot(102+i*158,155,on?67:57,on?'#c9510c':'#354e60')
        text(word,102+i*158,162,19)
      })
      for(let i=0;i<5;i++)dot(204+28*i,249,6,i<step?'#ffaf4d':'#68868c')
    }else{
      position=.5+.46*Math.sin(time*speed-1.57)
      ctx.fillStyle='#b8c9cb';ctx.fillRect(60,235,400,6)
      ctx.fillStyle='#60dabb';ctx.fillRect(218,228,84,20)
      ctx.fillStyle='#fff1c8';ctx.fillRect(56+position*400,218,8,40)
      text(verb.toUpperCase(),260,93,32,'#ffb857')
      text('Stop inside the green band',260,149)
    }
    if(!over)frame=requestAnimationFrame(draw)
  }
  status.textContent=game?.hint??(memory?'Watch, then tap the five notes in order.':hint+'. Use Space or tap.')
  buttons(game?.labels??(memory?spec.slice(2):[verb]))
  canvas.hidden=false
  dialog.onclose=()=>{cancelAnimationFrame(frame);g.player.setEnabled(!g.paused())}
  dialog.querySelector('.close').onclick=()=>dialog.close()
  g.player.setEnabled(false)
  if(!dialog.open)dialog.showModal()
  frame=requestAnimationFrame(draw)
}
