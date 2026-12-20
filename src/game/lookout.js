import {heightAt} from '../world/elevation.js'

export function lookout(g){
  const bar=document.getElementById('lookout')
  g.lookout=()=>{
    let a=0
    const {camera}=g,pos=camera.position.clone(),rot=camera.quaternion.clone()
    const turn=d=>{
      a+=d
      camera.position.set(10*Math.sin(a),heightAt(0,0)+79,10*Math.cos(a))
      camera.rotation.set(-.35,Math.PI+a,0,'YXZ')
      g.redraw(0)
    }
    g.player.setEnabled(false)
    document.getElementById('hud').hidden=true
    bar.showModal()
    bar.onclose=()=>{
      camera.position.copy(pos);camera.quaternion.copy(rot)
      document.getElementById('hud').hidden=false
      g.player.setEnabled(!g.paused())
    }
    bar.onkeydown=e=>{
      if(e.code==='ArrowLeft')turn(.18)
      if(e.code==='ArrowRight')turn(-.18)
    }
    bar.onclick=e=>{
      if(e.target.value==='exit')bar.close()
      else if(e.target.value)turn(Number(e.target.value))
    }
    turn(0)
  }
}
