import {measure,note} from './music.js'

const ink='#172d40',gold='#ffd17c',cream='#fff6df',orange='#e56825',mint='#62e3c5'
export function contest(kind,ctx,finish){
  function box(x,y,w,h,c){
    ctx.fillStyle=c
    ctx.fillRect(x,y,w,h)
  }
  function ellipse(x,y,w,h,c){
    ctx.fillStyle=c
    ctx.beginPath()
    ctx.ellipse(x,y,w,h,0,0,2*Math.PI)
    ctx.fill()
  }
  function label(s,x,y,size=15,c=cream){
    ctx.fillStyle=c
    ctx.font='bold '+size+'px "DM Sans", sans-serif'
    ctx.textAlign='center'
    ctx.fillText(s,x,y)
  }
  function field(color,headline,line){
    box(0,0,520,280,color)
    box(0,0,520,39,ink)
    label(headline,135,25,16,gold)
    label(line,390,25)
  }
  if(kind==='football'){
    let lane=2,progress=-1.9,downs=4,next=0,burst=-4
    const plays=Array.from({length:10},(_,i)=>({lane:Math.floor(Math.random()*5),at:i*1.43}))
    return {
      labels:['← Cut left','↑ Hurdle','Cut right →'],
      hint:'Gain 100 yards in four downs. Find the gap or hurdle a tackle. Hurdles need three seconds to recharge.',
      press(i,t){
        if(i!==1)lane=Math.max(0,Math.min(4,lane+i-1))
        else if(t-burst>3)burst=t
      },
      draw(t,dt){
        progress+=dt*(.8+next*.063)
        const jump=t-burst<.59
        field('#246750','MEMORIAL STADIUM',next*10+' yards   ·   '+downs+' downs left')
        for(let x=0;x<5;x++)box(x*90+35,39,90,241,x%2?'#317859':'#276d4b')
        for(let i=0;i<5;i++){
          const y=41+((progress+2)*100+i*59)%255
          box(35,y,450,2,'#ffffff67')
          label('▸',21,y,13)
        }
        for(const [i,play] of plays.entries()){
          const y=221+(progress-play.at)*118
          if(y<54||y>264)continue
          for(let k=0;k<5;k++){
            const x=k*90+80
            if(k===play.lane){
              label('↑',x,y+7,26,mint)
              continue
            }
            ellipse(x,y,29,14,'#132f44')
            ellipse(x,y,15,17,'#58728b')
            box(x-3,y-17,6,34,cream)
          }
          if(next===i&&y>=221){
            if(lane!==play.lane&&!jump){
              downs--
              note(145,.3,.06,'sawtooth',70)
            }else note(396+next*25)
            next++
          }
        }
        const x=80+90*lane,y=jump?198:221
        ellipse(x,226,29,13,'#143929')
        ellipse(x,y,27,17,orange)
        label('╰━━╯',x,y+2,17)
        ellipse(x,y,13,11,cream)
        ellipse(x+19,y+4,8,12,'#793215')
        label(jump?'UP!':t-burst>3?'Hurdle ready':'Charging…',260,271,14,gold)
        if(downs===0||next===10)finish(downs>0)
      }
    }
  }
  if(kind==='hoop'){
    let made=0,attempts=0,locked,shot,last='',a=0,power=0
    const aim=()=>[0,-.36,.48,-.58,.18][attempts],force=()=>[.4,.56,.33,.76,.52][attempts]
    return {
      labels:['Space · Lock aim / release'],
      hint:'Make 3 of 5 at Gregory. Tap once for aim and again for power. Hit both green marks.',
      press(i,t){
        if(shot)return
        if(locked==null){locked=a;note(320)}
        else shot={t,dx:(locked-aim())*113,dy:(power-force())*162}
      },
      draw(t){
        field('#c6864f','GREGORY GYM',made+' made   ·   '+(5-attempts)+' balls')
        for(let k=0;k<26;k++)box(k*22,39,1,161,'#855d3966')
        const hoop=260+aim()*150
        box(hoop-58,50,116,58,cream)
        box(hoop-54,54,108,50,'#c8d8d8')
        box(hoop-24,74,48,34,cream)
        for(let j=0;j<6;j++)box(hoop-21+8*j,105,2,28,cream)
        box(hoop-28,100,56,7,'#b44211')
        const f=shot?Math.min(1,(t-shot.t)/.82):0
        const x=260+(hoop-260+(shot?.dx??0))*f,y=171-(62+(shot?.dy??0))*f-314*f*(1-f)
        ellipse(x,y,15,15,ink)
        ellipse(x,y,13,13,orange)
        label('⊕',x,y+7,26,ink)
        if(shot&&f>=1){
          const ok=Math.abs(shot.dx)<28&&Math.abs(shot.dy)<23
          if(ok)made++
          note(ok?660:155)
          last=ok?'Swish!':Math.abs(shot.dx)>=28?shot.dx>0?'Wide right':'Wide left':shot.dy>0?'Too strong':'Too short'
          attempts++
          locked=shot=null
          if(made===3||attempts-made===3)return finish(made===3)
        }
        a=locked??Math.sin(t*(1.95+attempts*.19))
        power=.5+.48*Math.sin(t*3.4)
        box(0,198,520,82,ink)
        label(last,455,184)
        for(const [row,title,target,val,w] of [[0,'Aim',.5+.5*aim(),.5+.5*a,44],[1,'Power',force(),power,51]]){
          const y=221+row*34
          label(title,49,y+5,15,(locked==null?0:1)===row?gold:cream)
          box(100,y-3,360,6,'#788894')
          box(100+target*360-w,y-6,2*w,12,mint)
          box(97+val*360,y-12,6,24,cream)
        }
      }
    }
  }
  if(kind==='band'){
    const notes=[0,1,2,0,2,1,1,0,2,1,0,2,0,1,2,1,0,2]
    const arrows=['←','↑','→']
    const target=i=>2+i*.78-Math.max(0,i-5)*.19-Math.max(0,i-12)*.13
    let beat=-1,next=0,hits=0,combo=0,flash='',last=-1
    function result(t,ok){
      last=t
      flash=ok?'On beat!':'Miss'
      if(ok){hits++;combo++;note([440,554,660][notes[next]])}
      else combo=0
      next++
    }
    return {
      labels:['← Brass','↑ Drum','Winds →'],
      hint:'Hit 12 of 18 on the gold line. Follow the arrows as the march picks up speed. Original music.',
      press(i,t){
        if(next>=notes.length||Math.abs(target(next)-t)>.24)return
        result(t,i===notes[next]&&Math.abs(target(next)-t)<.196)
      },
      draw(t){
        const tick=Math.floor(t*3.85)
        if(tick!==beat){beat=tick;measure(beat,.58)}
        field('#202e49','LONGHORN BAND',hits+' / 18   ·   Combo '+combo)
        if(t>target(next)+.2)result(t,false)
        if(next===notes.length)return finish(hits>=12)
        for(let i=0;i<3;i++){
          box(105+108*i,39,96,241,'#304560')
          label(arrows[i],153+108*i,269,25)
        }
        box(95,210,330,4,gold)
        for(let i=next;i<notes.length;i++){
          const y=212+(t-target(i))*150
          if(y<55)break
          const x=153+108*notes[i]
          ellipse(x,y,23,21,Math.abs(y-212)<29?mint:orange)
          label(arrows[notes[i]],x,y+8,26)
        }
        if(t-last<.42)label(flash,54,215,15,mint)
      }
    }
  }
  if(kind==='rescue'){
    let lane=3,depth=0,lives=4,saved=0,last=-1,safe=true
    function turtle(x,y,k){
      for(const s of [-1,1]){
        ellipse(x+s*15,y,7,9,'#a5c767')
        ellipse(x+s*6,y-14,4,4,'#ed6438')
      }
      ellipse(x,y-15,9,9,'#aaca5c')
      ellipse(x,y,15,16,'#335d44')
      ellipse(x,y,10,12,'#87ae50')
      label(k,x,y+5,13)
    }
    return {
      labels:['← Swim','↑ Forward','Swim →'],
      hint:'Guide three sliders to the far bank before 40 seconds. Tap arrows to dodge drifting branches. Each rescue speeds up the current.',
      press(i,t){
        if(t-last<.105)return
        last=t
        if(i===1)depth++
        else lane=Math.min(6,Math.max(0,lane+i-1))
      },
      draw(t){
        field('#307e85','TURTLE POND',saved+' / 3    ·    '+lives+' hearts   ·   '+Math.max(0,Math.ceil(40-t))+'s')
        box(0,39,520,31,'#6e993c')
        for(let i=0;i<5;i++)ellipse(26+(i*112+t*14)%514,84+i*41,21,9,'#498e68')
        const x=50+70*lane,y=250-depth*39
        safe=true
        for(let i=1;i<5;i++){
          const u=((i*183+t*(64+saved*21+13*i))%670)-75
          const v=i%2?u:520-u
          box(v-53,242-i*39,106,16,'#723e22')
          box(v-50,245-i*39,100,5,'#c68d4c')
          if(depth===i&&Math.abs(v-x)<67)safe=false
        }
        turtle(x,y,saved+1)
        if(!safe||depth===5){
          if(!safe){lives--;note(159)}
          else {saved++;note(679)}
          depth=0;lane=3
        }
        if(lives===0||saved===3||t>40)finish(saved===3)
      }
    }
  }
}
