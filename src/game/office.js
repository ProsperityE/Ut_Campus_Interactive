import {pattern} from '../data/lights.js'
import {note} from './music.js'

export function officePuzzle(g,run,finish,cancel){
  const box=document.getElementById('offices')
  const plan=box.querySelector('#blueprint'),switches=box.querySelector('#switches')
  const codes=['1',g.id==='1969'?'69':'29','1']
  let round=0,deadline=performance.now()+run.m.medals[2]*1000,timer
  function close(){
    clearInterval(timer)
    box.close()
    g.player.setEnabled(true)
  }
  function tick(){
    const remaining=(deadline-performance.now())/1000
    run.time=run.m.medals[2]-remaining
    if(remaining<=0){close();finish(false);return}
    box.querySelector('small').textContent='Night shift · '+(round+1)+' / 3 · '+Math.ceil(remaining)+' s'
  }
  function board(){
    const bits=pattern(codes[round])
    plan.replaceChildren();switches.replaceChildren()
    box.querySelector('p').textContent=round===2?'Final shift! A switch flips its whole row.':'Click each office that needs changing. Match the gold windows.'
    const nodes=[]
    function flip(i){
      const b=nodes[i]
      b.setAttribute('aria-pressed',b.getAttribute('aria-pressed')!=='true')
    }
    function count(){
      const errors=nodes.filter((b,i)=>(b.getAttribute('aria-pressed')==='true')!==(bits[i]==='1')).length
      box.querySelector('output').textContent=errors+' offices left to fix'
      return errors
    }
    for(let i=0;i<bits.length;i++){
      const b=document.createElement('button'),light=document.createElement('span')
      b.setAttribute('aria-label','Floor '+(bits.length/3-Math.floor(i/3))+' switch '+(1+i%3))
      light.setAttribute('aria-pressed',bits[i]==='1')
      plan.append(light)
      b.setAttribute('aria-pressed',round===2?bits[i]==='0':(i+round)%3===0)
      nodes.push(b)
      switches.append(b)
      b.onclick=()=>{
        if(round===2)for(let k=0;k<3;k++)flip(i-i%3+k)
        else flip(i)
        note(330+(i%3)*85)
        if(count())return
        g.data.illumination=codes[round]
        g.redraw(0)
        tick()
        if(!box.open)return
        if(++round===codes.length){close();finish(true)}
        else board()
      }
    }
    count()
  }
  box.querySelector('.close').onclick=()=>{close();cancel()}
  box.oncancel=e=>{e.preventDefault();close();cancel()}
  g.player.setEnabled(false)
  box.showModal()
  board();tick()
  timer=setInterval(tick,100)
}
