// Original eight-bar campus march. Pitches are semitone offsets from A3.
const melody=[0,4,7,12,9,4,2,4, 7,7,4,2,0,null,2,4, 9,7,9,14,12,9,7,4, 2,5,4,2,0,null,7,null]
let ctx
function enable(){
  if(!window.AudioContext)return
  ctx??=new AudioContext()
  if(ctx.state==='suspended')ctx.resume().catch(()=>{})
}
for(const key of ['keydown','pointerdown'])window.addEventListener(key,enable,{once:true})
export function note(hz,duration=.17,volume=.04,type='triangle',end=hz){
  if(!ctx||!volume)return
  const t=ctx.currentTime,o=ctx.createOscillator(),a=ctx.createGain()
  o.type=type
  o.frequency.setValueAtTime(hz,t)
  o.frequency.exponentialRampToValueAtTime(end,t+duration)
  a.gain.setValueAtTime(.0001,t)
  a.gain.exponentialRampToValueAtTime(volume,t+.02)
  a.gain.exponentialRampToValueAtTime(.0001,t+duration)
  o.connect(a).connect(ctx.destination)
  o.start(t);o.stop(t+duration+.01)
}
export function measure(i,v,chant=false){
  const p=melody[i%32]
  if(p!=null){
    const hz=220*2**(p/12)
    note(hz,.32,v*.064)
    note(hz*1.504,.22,v*.012,'sawtooth')
  }
  if(i%2===0)note(136,.21,v*.095,'sine',38)
  if(chant&&[5,6,12,14].includes(i%16)){
    for(const f of [142,150,160,245]){
      note(f,.34,v*.02,'sawtooth',f*.77)
      note(3*f,.32,v*.02,'sine',2.6*f)
    }
  }
}
