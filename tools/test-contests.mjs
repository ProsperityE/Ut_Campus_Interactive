// Drive the four games from the same painted cues a player sees.
import assert from 'node:assert/strict'
globalThis.window={addEventListener(){}}
const {contest}=await import('../src/game/contest.js')
for(const kind of ['football','band','hoop','rescue']){
  const marks=[],rects=[]
  const ctx={
    fillRect(x,y,w,h){rects.push({x,y,w,h,color:this.fillStyle})},
    fillText(value,x,y){marks.push({value,x,y})},
    fill(){},beginPath(){},ellipse(){}
  }
  let result,lane=2,aim=true,release=0,lastStroke=0,depth=0
  const game=contest(kind,ctx,ok=>{result=ok})
  for(let frame=1;frame<=60*45&&result==null;frame++){
    const t=frame/60
    marks.length=rects.length=0
    game.draw(t,1/60)
    if(result!=null)break
    if(kind==='football'){
      const gap=marks.find(m=>m.value==='↑'&&m.y>150)
      if(!gap)continue
      const direction=Math.sign((gap.x-80)/90-lane)
      if(direction){lane+=direction;game.press(1+direction,t)}
    }else if(kind==='band'){
      const cue=marks.find(m=>'←↑→'.includes(m.value)&&Math.abs(m.y-220)<4)
      if(cue)game.press('←↑→'.indexOf(cue.value),t)
    }else if(kind==='hoop'&&t>=release){
      const y=aim?221:255
      const target=rects.find(r=>r.y===y-6),bar=rects.find(r=>r.y===y-12)
      if(!target||!bar||Math.abs(bar.x+3-target.x-target.w*.5)>target.w*.38)continue
      game.press(0,t)
      if(!aim)release=t+.9
      aim=!aim
    }else if(kind==='rescue'&&t-lastStroke>.115){
      const obstacle=rects.find(r=>r.h===16&&r.y===242-(depth+1)*39)
      if(obstacle&&Math.abs(obstacle.x+53-260)<93)continue
      game.press(1,t)
      depth=(depth+1)%5
      lastStroke=t
    }
  }
  assert.equal(result,true,kind)
  console.log(kind,'cleared')
}
