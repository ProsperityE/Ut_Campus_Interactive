// A single animation loop lives only while the arcade is open.
const $=id=>document.getElementById(id)
export function arcade(g,site,win){
  const {spec,place}=site,[name,kind,hint,verb]=spec
  const dialog=$('arcade'),canvas=$('playfield'),ctx=canvas.getContext('2d')
  $('arcade-name').textContent=name
  $('arcade-site').textContent=place.name
  const status=$('arcade-status'),controls=$('arcade-input')
  const football=kind==='football',hoops=kind==='hoop',memory=kind==='memory'
  let frame,over=false,time=0,shot=null,lane=1,step=0,last,position=.5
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
    if(ok)win(site)
    status.textContent=ok?(football?'Touchdown!':hoops?'Swish!':'You did it!')+' · Journal stamp earned':'So close! Give it another try.'
    buttons(['Try again','Done'])
  }
  function press(i){
    if(over){
      if(i===1)return dialog.close()
      cancelAnimationFrame(frame)
      return arcade(g,site,win)
    }
    if(memory){
      if(time<4)return
      if(i!==sequence[step])return finish(false)
      if(++step===5)return finish(true)
      status.textContent=step+' / 5 correct'
    }else if(football)lane=i
    else if(!shot) {
      shot={t:time,x:position}
      if(!hoops)finish(Math.abs(position-.5)<.105)
    }
  }
  dialog.onkeydown=e=>{
    if(over||e.repeat)return
    const action=football||memory?['ArrowLeft','ArrowUp','ArrowRight'].indexOf(e.code):e.code==='Space'?0:-1
    if(action>=0){e.preventDefault();press(action)}
  }
  function text(value,x,y,size=20,color='#fff4d9'){
    ctx.fillStyle=color;ctx.font='bold '+size+'px sans-serif';ctx.textAlign='center';ctx.fillText(value,x,y)
  }
  function dot(x,y,r,color){
    ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fillStyle=color;ctx.fill()
  }
  function draw(now){
    time+=Math.min(.06,(now-(last??now))/1000)
    last=now
    ctx.fillStyle=football?'#215945':'#203342'
    ctx.fillRect(0,0,520,280)
    if(football){
      for(let y=-30;y<280;y+=52){
        ctx.fillStyle='#ffffff4d'
        ctx.fillRect(0,y+time*90%52,520,2)
      }
      text('END ZONE',260,36,22,'#ffd999')
      const x=i=>106+154*i
      for(let i=0;i<6;i++){
        const y=time*105-i*149-80
        const gap=[1,0,1,2,1,0][i]
        for(let j=0;j<3;j++)if(j!==gap){
          dot(x(j),y,22,'#142539')
          text('×',x(j),y+8,26)
        }
        if(Math.abs(y-218)<30&&lane!==gap)return finish(false)
      }
      dot(x(lane),218,27,'#cc540b')
      text('❮  T  ❯',x(lane),226)
      if(time>10.35)return finish(true)
    }else if(memory){
      const k=Math.floor(time/.72)
      text(time<4?'Watch the sequence':'Repeat the sequence',260,62,24)
      spec.slice(2).forEach((word,i)=>{
        const on=k<5&&time%.72<.55&&i===sequence[k]
        dot(102+i*158,155,on?67:57,on?'#c9510c':'#354e60')
        text(word,102+i*158,162,19)
      })
      for(let i=0;i<5;i++)dot(204+28*i,249,6,i<step?'#ffaf4d':'#68868c')
    }else{
      position=shot?.x??.5+.46*Math.sin(time*speed-1.57)
      ctx.fillStyle='#b8c9cb';ctx.fillRect(60,235,400,6)
      ctx.fillStyle='#60dabb';ctx.fillRect(218,228,84,20)
      ctx.fillStyle='#fff1c8';ctx.fillRect(56+position*400,218,8,40)
      if(hoops){
        ctx.strokeStyle='white';ctx.lineWidth=4;ctx.strokeRect(178,25,164,86)
        ctx.strokeRect(225,52,70,54)
        for(let i=0;i<6;i++){
          ctx.beginPath();ctx.moveTo(217+i*17,110);ctx.lineTo(233+i*11,158);ctx.stroke()
        }
        ctx.fillStyle='#e56324';ctx.fillRect(214,103,92,9)
        const t=shot?Math.min(1,(time-shot.t)/.87):0
        const x=260+(position-.5)*345*t,y=184-80*t-396*t*(1-t)
        dot(x,y,20,'#ff813a')
        text('⊕',x,y+11,33,'#69331d')
        if(t>=1)return finish(Math.abs(shot.x-.5)<.105)
      }else{
        text(verb.toUpperCase(),260,93,32,'#ffb857')
        text('Stop inside the green band',260,149)
      }
    }
    if(!over)frame=requestAnimationFrame(draw)
  }
  status.textContent=football?'Dodge all six lines. Use ← ↑ → to pick a lane.':memory?'Watch, then tap the five notes in order.':hoops?'Press Space or shoot when the bar reaches green.':hint+'. Use Space or tap.'
  buttons(football?['← Left','↑ Center','Right →']:memory?spec.slice(2):[hoops?'Shoot':verb])
  canvas.hidden=false
  dialog.onclose=()=>{cancelAnimationFrame(frame);g.player.setEnabled(!g.paused())}
  dialog.querySelector('.close').onclick=()=>dialog.close()
  g.player.setEnabled(false)
  if(!dialog.open)dialog.showModal()
  frame=requestAnimationFrame(draw)
}
