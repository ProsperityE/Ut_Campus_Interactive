import {frame, block, panel} from './masonry.js'
import {campus, hip} from './roofs.js'
import {heightAt} from './elevation.js'
import {indexApproach} from './approaches.js'

const cream=0xf4e3c4, pale=0xeee8d8, ochre=0xb88b58, iron=0x342f2d
const glass=0x365362, silver=0xacb7b7, rust=0x995029, wood=0x55321f

// A wall's local horizontal coordinate increases to the viewer's right.
function tools(body,at,instance){
  const face=(...a)=>panel(body,at,...a)
  const solid=(...a)=>block(body,at,...a)
  const bar=(...a)=>instance(at,...a)
  function pane(u,y,w,h,d=.06,cols=2,rows=3,c=glass,rim=cream){
    face(u,y,d,w+.24,h+.22,rim)
    face(u,y,d+.02,w,h,c)
    bar(u,y-h/2-.07,d+.11,w+.37,.15,.32,rim)
    for(let j=1;j<cols;j++)bar(u+w*(j/cols-.5),y,d+.065,.045,h,.07,rim)
    for(let j=1;j<rows;j++)bar(u,y+h*(j/rows-.5),d+.065,w,.048,.07,rim)
  }
  function arch(u,base,w,h,d,stone=cream,color=glass,thick=.3){
    const r=w/2, y=base+h-r
    face(u,(base+y)/2,d,w,y-base,color)
    for(const s of [-1,1])solid(u+s*(r+thick/2),(base+y)/2,d,w*.001+thick,y-base,.35,stone)
    for(let i=0;i<16;i++){
      const p=(j,r,z)=>at(u+Math.cos(j*Math.PI/16)*r,y+Math.sin(j*Math.PI/16)*r,z)
      body.face([at(u,y,d),p(i,r,d),p(i+1,r,d)],color)
      const e=r+thick
      body.face([p(i,r,d+.22),p(i,e,d+.22),p(i+1,e,d+.22),p(i+1,r,d+.22)],i%2?stone:0xe4cda6)
      body.face([p(i,r,d),p(i,r,d+.22),p(i+1,r,d+.22),p(i+1,r,d)],ochre)
    }
    bar(u,base+h+thick*.6,d+.29,thick*1.25,thick*1.65,.24,stone)
    bar(u,y,d+.1,w,.12,.12,stone)
  }
  function balcony(x,y,w,depth=1){
    solid(x,y,depth/2,w+.34,.24,depth+.28,cream)
    for(const h of [.22,1,1.13])bar(x,y+h,depth,w,.07,.075,iron)
    for(let u=-w/2;u<=w/2;u+=.16)bar(x+u,y+.57,depth,.04,1.08,.04,iron)
    for(const s of [-1,1]){
      bar(x+s*w/2,y+1.12,depth/2,.06,.07,depth,iron)
      bar(x+s*w*.34,y-.24,.32,.22,.4,.65,ochre)
    }
  }
  return {face,solid,bar,pane,arch,balcony}
}

function doorway(parts,u,y,w){
  const {bar,face}=parts
  for(const s of [-1,1]){
    const x=u+s*w*.25
    face(x,y+1.46,.88,w*.49,2.91,0x674029)
    face(x,y+1.91,.9,w*.38,1.65,0x304653)
    bar(x,y+1.88,.93,.06,1.8,.08,ochre)
    bar(x,y+1.88,.93,w*.41,.06,.08,ochre)
    bar(u+s*.13,y+1.21,.94,.05,.54,.1,0xe7b566)
  }
}

function stairs(b,data,body,instance,w,target,rails=true){
  const {x,z,nx,nz}=b.doors[0],at=frame(x,z,nx,nz)
  const grade=d=>{const [a,,c]=at(0,0,d);return heightAt(a,c)-body.level}
  const landing=2, n=Math.ceil(target/.16), run=.39, length=landing+n*run
  const floor=grade(length)+target
  const {solid,bar}=tools(body,at,instance)
  for(let i=0;i<=n;i++){
    const depth=i?run:landing
    const y=floor-target*i/n
    const d=i?landing+run*(i-.5):landing/2
    solid(0,y-1.7,d,w,3.4,depth+.008,i%2?0xcebba6:0xe0cbb0)
    bar(0,y-.03,d+depth/2,w,.06,.07,pale)
  }
  for(const s of [-1,1]){
    const u=s*(w/2+.1)
    solid(u,floor-.71,landing/2,.43,2.2,landing+.1,cream)
    for(let j=0;j<n;j++)solid(u,floor-target*j/n-.59,landing+(j+.5)*run,.44,2,run+.01,cream)
    if(rails){
      for(let j=0;j<=n;j++)bar(u,floor-target*j/n+.82,landing+run*j,.055,1.06,.055,iron)
      const rail=(a,y,d)=>at(u+d,y,landing+a)
      instance(rail,(length-landing)/2,floor+1.31-target/2,0,Math.hypot(length-landing,target),.1,.09,iron,-Math.atan2(target,length-landing))
    }
  }
  indexApproach(data,{x,z,nx,nz,y:body.level+floor,half:w/2,length,landing,rise:target})
  return {floor,at,...tools(body,at,instance)}
}

// Execute instead of generic windows on elevations visible in the source views.
export function elevation(b,body,at,w,h,instance){
  const [x,,z]=at(0,0),[a,,c]=at(0,0,1),nx=a-x,nz=c-z
  const {face,solid,bar,pane,arch,balcony}=tools(body,at,instance)
  const row=(count,draw)=>{for(let i=0;i<count;i++)draw(w*((i+.5)/count-.5),w/count,i)}
  const fill=(color)=>face(0,h/2,0,w,h,color)
  switch(b.ref){
    case 'EER': {
      const v=.9962*z-.08716*x
      if(Math.abs(nx)>.96 && Math.abs(v+272)<5 && w>18){
        const top=h-2.2
        face(0,top/2,0,w,top,0x243844)
        for(let i=0;i<6;i++){
          const y=(i+.5)*top/6
          face(0,y,.015,w,top/6-.22,i%2?0x516674:0x3e5867)
          solid(0,y+top/12,.72,w,.39,1.56,0x494f54)
          for(let j=-2;j<2;j++){
            const span=w/4
            bar((j+.5)*span,y,.78,Math.hypot(span,top/6),.34,.35,pale,Math.atan2(top/6,span)*(j%2?1:-1))
          }
        }
        for(let i=-10;i<=10;i++)bar(w*i/20,top/2,.13,.083,top,.15,silver)
        solid(0,4.5,2.25,w,.39,4.7,0x76828b)
        for(let i=0;i<8;i++)bar(0,4.23,.6*i,w,.13,.18,iron)
      } else {
        fill(0xe3d9c6)
        const n=Math.max(1,Math.round(w/4.2))
        if(w>2.8) row(n,(u,step,i)=>{
          for(let j=0;j<8;j++){
            const y=(j+.5)*h/8
            const shift=((Math.floor(j/2)+i)%3-1)*step*.115
            const width=step*(i%3===0?.4:.23)
            face(u+shift,y,.035,width,h/8-.08,j%3?0x365273:0x546d84)
            bar(u+shift-width/2,y,.13,.085,h/8,.23,0x685d51)
            bar(u-step/2,y,.033,.026,h/8,.04,0x917c65)
          }
        })
        for(let j=1;j<24;j++)bar(0,h*j/24,.017,w,.025,.025,0xab9885)
        solid(0,h,.1,w+.4,.36,.75,silver)
      }
      return true
    }
    case 'GEA':
      if(w<3)return false
      fill(0xe6c99a)
      row(Math.round(w/4.3),(u,step)=>{
        const stepY=h/b.floors
        for(let j=0;j<b.floors;j++){
          if(!j&&Math.abs(u)<2.7&&nz>.9&&w>18)continue
          pane(u,(j+.5)*stepY,step*.48,stepY*.57)
        }
        if(Math.abs(nx)>.9&&w<20)balcony(u,4.51,2.5,.75)
      })
      solid(0,h/2,.12,w,.24,.37,cream)
      for(let u=-w/2+.4;u<w/2;u+=.85)bar(u,h-.29,.35,.17,.46,1.45,wood)
      return true
    case 'UNB':
      if(nz<.95 || w<30)return false
      fill(cream)
      row(8,(u,step)=>{
        pane(u,2.1,1.5,2.55)
        arch(u,4.6,2.26,h-7.7,.16)
        for(let j=-1;j<=1;j++)bar(u+.56*j,(h+.6)/2,.24,.055,h-8.6,.06,cream)
        pane(u,h-1.52,1.35,1.28,.04,2,1)
      })
      solid(0,4.2,.15,w,.33,.55,0xd8c19f)
      return true
    case 'GRE':
      if(nx>-.9||w<40)return false
      fill(0xc59062)
      return true
    case 'PCL':{
      fill(0xd4c4ad)
      if(w<9)return true
      const n=Math.max(1,Math.round((w-5)/3.7))
      for(let i=0;i<n;i++){
        const step=(w-5)/n, u=step*(i-(n-1)/2)
        if(i%6===5)continue
        const pitch=(h-2.1)/b.floors
        for(let j=0;j<b.floors;j++){
          const y=.3+(j+.5)*pitch
          face(u,y,.03,step-.47,pitch-.53,0x433f3b)
          face(u+.23,y-.37,.048,step-1.16,pitch-.94,0x605f58)
          solid(u-step*.5,y,.42,.64,pitch+.04,.94,0xe4d6bf)
          solid(u,y+pitch/2-.2,.37,step,.46,.85,0xe0ceb4)
        }
      }
      for(let i=0;i<2;i++)solid(0,h-1.2+i*.78,.14,w,.15,.38,pale)
      return true
    }
    case 'BTL':
      if(nx<.9||w<32)return false
      fill(0xedd7b4)
      row(7,(u,step,i)=>{
        if(i!==3)pane(u,1.93,1.7,2.36,.075,2,4)
        const rise=h-5.73
        arch(u,4.25,3.06,rise,.08,cream,0x43565b,.39)
        for(let j=-2;j<=2;j++)bar(u+j*.51,4.25+(rise-1.2)/2,.21,.06,rise-1.2,.07,cream)
        for(let j=1;j<9;j++)bar(u,4.25+j*(rise-1.2)/9,.21,3.06,.062,.08,cream)
        balcony(u,4.22,3.35,.64)
        for(const [size,color] of [[.84,cream],[.58,0x31677b],[.31,ochre]])
          bar(u+step/2,h-1.9,.3-size*.14,size,size,.09,color,Math.PI/4)
      })
      for(let u=-w/2;u<w/2;u+=1.3){
        bar(u,h-.33,.77,.2,.48,2.12,wood)
        bar(u+.65,h-.15,1.05,1.02,.09,1.53,0x296871)
        bar(u+.65,h-.25,1.37,.46,.15,.48,ochre)
      }
      solid(0,h-.06,1.67,w+.55,.37,.28,wood)
      return true
    case 'GDC':
      if(w<3)return false
      fill(0x945e38)
      for(let j=0;j<6;j++){
        const y=(j+.5)*h/6
        face(0,y,.09,w,3.76,0x344b53)
        solid(0,y+2.01,.65,w+.55,.4,1.58,cream)
        row(Math.max(1,Math.round(w/5.7)),(u,step)=>{
          solid(u-step/2+.4,y,.53,.88,h/6,1.32,0xb68452)
          for(let i=-1;i<=1;i++)bar(u+i*step/4,y,.18,.11,3.78,.2,0x978f7d)
          if(j>0&&j<5)for(let i=0;i<6;i++)
            bar(u,y+.64+i*.23,.94,step,.13,.36,rust)
        })
      }
      solid(0,h+.07,.83,w+3.65,.33,2.9,pale)
      return true
    case 'FAC':
      if(w<10||nz<.9&&nx>-.9)return false
      fill(0xe6d7b7)
      face(0,2.25,.018,w,4.5,0x5492bb)
      face(0,h-1.13,.02,w,2.18,iron)
      row(Math.max(1,Math.round(w/8)),(u,step)=>{
        solid(u-step/2+.32,2.16,.4,.59,4.4,1.03,0x9c9483)
        solid(u,10.7,.03,2.15,9.6,.16,0x564f42)
        for(let i=0;i<15;i++)for(const s of [-1,1]){
          bar(u+s*.46,6.27+i*.63,.25,1.16,.079,.14,cream,s*.58)
          bar(u+s*.46,6.27+i*.63,.26,1.16,.079,.14,cream,-s*.58)
        }
        for(let j=-1;j<=1;j++)bar(u+step*j/3,2.3,.08,.076,4.6,.11,pale)
      })
      solid(0,4.57,.41,w+.6,.36,1.04,cream)
      solid(0,h,.71,w+2.75,.37,2.15,pale)
      return true
    case 'HRC':
      if(w<5)return false
      fill(0xd4ccba)
      face(0,5,.035,w,10,0x42535c)
      row(Math.ceil(w/6.8),(u,step,i)=>{
        solid(u-step/2+.55,5,.8,1.06,10,1.8,pale)
        for(let j=-2;j<=2;j++){
          bar(u+j*step/5,5,.14,.063,10,.13,silver)
          bar(u+j*step/5,20,.08,.13,19.7,.2,0xab9c87)
          for(let k=1;k<6;k++){
            const v=Math.sin(i*31+j*17+k*k)
            bar(u+j*step/5,k*1.52,.23,.6+v*.4,.31,.038,0x889896,v)
          }
        }
      })
      for(const y of [5.1,10.1])solid(0,y,.7,w,.66,1.66,pale)
      return true
  }
  return false
}

// The public stairs share their support profile with Bevo and fast travel.
export function landmarks(b,data,body,detail,instance){
  const h=b.height
  if(b.ref==='EER'){
    const {floor,solid,face}=stairs(b,data,body,instance,12,.55)
    for(let i=-2;i<=2;i++){
      face(i*1.77,floor+1.6,.19,1.7,3.2,0x192833)
      solid(i*1.77+.79,floor+1.6,.26,.09,3.2,.14,silver)
    }
    // Roof lantern sits below the tops of the two wings.
    for(const side of [-1,1]){
      block(body,campus,368,h+1.21,-272+side*22,74,2.48,21.7,0xe5dbc9)
      block(body,campus,368,h+2.54,-272+side*22,75,.3,22.3,silver)
    }
  }
  if(b.ref==='GEA'){
    const {floor,solid,bar,face,balcony}=stairs(b,data,body,instance,9.4,1.6)
    face(0,floor+1.59,.09,4.17,3.21,wood)
    doorway({bar,face},0,floor,4.05)
    for(let j=-2;j<=2;j++)bar(j*.98,floor+1.57,.18,.07,3.2,.1,iron)
    balcony(0,floor+3.3,6.9,1.25)
    for(const s of [-1,1]){
      solid(s*4.9,floor+.63,1.77,.72,1.37,.72,cream)
      bar(s*4.9,floor+1.98,1.77,.11,1.62,.11,iron)
      bar(s*4.9,floor+2.76,1.77,.43,.72,.43,0xffda89)
      for(const v of [2.37,3.15])bar(s*4.9,floor+v,1.77,.58,.13,.58,iron)
      const x=2+s*13
      block(body,campus,x,h+1.57,-182,4.1,6.1,4.25,0xebcea1)
      hip(body,detail,campus,[x-2,-184.1,x+2,-179.9],h+4.61,rust)
      block(body,campus,x,h+4.04,-182,4.35,.26,4.5,cream)
      for(let j=-1;j<=1;j++)instance(campus,x+j*.84,h+3.27,-179.84,.46,.87,.09,wood)
    }
    for(const x of [-20,24]){
      block(body,campus,x,h-.1,-169,1.15,5.58,1.24,cream)
      block(body,campus,x,h+2.73,-169,1.46,.3,1.51,rust)
    }
  }
  if(b.ref==='UNB'){
    const {at,floor,solid,bar,face,arch,balcony,pane}=stairs(b,data,body,instance,12.5,1.97,false)
    solid(0,(floor+18.8)/2,-5.4,13.52,18.8-floor,11.2,cream)
    solid(0,17.3,-5.35,12.7,2.65,11.5,0x46382b)
    hip(body,detail,at,[-7.4,-12.6,7.4,1.4],18.99,0x9b3f22)
    solid(0,18.78,-5.6,16.37,.48,15.34,wood)
    for(let i=-3;i<=3;i++)solid(i*1.93,17.27,.54,.46,2.72,.62,cream)
    for(let i=-9;i<=9;i++)bar(i*.84,18.49,1.18,.16,.31,2.1,ochre)
    solid(0,15.63,.26,13.91,.39,.79,0xd7c19f)
    arch(0,floor,5.34,7.73,.43,cream,0x43281d,.71)
    doorway({bar,face},0,floor,4.2)
    for(let i=-1;i<=1;i++)pane(i*1.59,floor+10.26,1.23,2.78,.38)
    balcony(0,floor+8.92,6.1,1.54)
    for(const s of [-1,1]){
      for(const u of [3.72,4.22]){
        solid(s*u,floor+4,.46,.38,8,.68,pale)
        for(const y of [.44,5.41,7.83])bar(s*u,floor+y,.63,.69,.43,.83,ochre)
      }
      for(let j=0;j<4;j++)bar(s*(3.6-j*.28),floor+8.14+j*.23,.59,.61,.71,.79,cream)
    }
    for(let i=0;i<3;i++)solid(0,floor+11.91+i*.28,.56,6.93-i*1.5,.22,.84,pale)
  }
  if(b.ref==='GRE'){
    const {floor,at,arch,bar,solid,face}=stairs(b,data,body,instance,19,1.94,false)
    body.face([at(-22.2,h-.18,.14),at(22.2,h-.18,.14),at(0,h+8.1,.14)],0xc58e5a)
    solid(0,h+8.31,-43,6.2,1.2,54,pale)
    for(const s of [-1,1]){
      const edge=22.3*s
      body.face([at(edge,h,1),at(0,h+8.1,1),at(0,h+8.1,-86),at(edge,h,-86)],0x864637)
      bar(11.1*s,h+3.99,.47,23.86,.43,.88,0x74503f,-s*.353)
    }
    for(let j=-7;j<=7;j++){
      arch(j*2.31,h+4.02-Math.abs(j)*.85,1.15,1.74,.23,0xdfb784,0x443529,.13)
    }
    for(let j=-1;j<=1;j++){
      arch(j*5.4,floor,4.47,8.14,.25,cream,0x322722,.38)
      doorway({bar,face},j*5.4,floor,3.46)
      bar(j*5.4,floor+1.44,.37,.09,2.86,.14,wood)
      arch(j*1.57,10.15,1.07,1.94,.34,cream,iron,.19)
    }
    for(const s of [-1,1])arch(s*11.9,1.3,1.7,3.5,.2,cream,glass,.21)
  }
  if(b.ref==='WEL'){
    const {floor,arch,face,bar,pane,solid}=stairs(b,data,body,instance,8.5,1.4)
    solid(0,(floor+h)/2,.32,9.46,h-floor,.82,0xf1dbba)
    arch(0,floor,3.48,5.14,.82,cream,iron,.51)
    face(0,floor+1.63,.96,3.38,3.23,0x56717c)
    for(let j=-2;j<=2;j++)bar(.78*j,floor+1.62,1.01,.08,3.21,.12,pale)
    for(const s of [-1,1]){
      for(const u of [2.45,3.09,4.36])solid(u*s,(h+floor)/2,.86,.37,h-floor,1,cream)
      for(let i=0;i<12;i++)bar(s*3.69,floor+.94+i*1.35,.84,.6,.6,.31,i%2?ochre:cream,.785)
    }
    for(const y of [floor+6.2,floor+6.54,floor+10.44,h-.43])
      solid(0,y,.89,9.9,.23,.88,cream)
    for(const y of [floor+8.5,floor+12.64])pane(0,y,3.46,2.79,.86,6,4,0x263338,ochre)
  }
  if(b.ref==='WCP'){
    block(body,campus,265,h+1.9,113,14,4.8,24,0xf1e7d4)
    const ring=Array.from({length:24},(_,i)=>campus(301+5*Math.cos(i*Math.PI/12),h+2,121+5*Math.sin(i*Math.PI/12)))
    ring.forEach((p,i)=>{
      const q=ring[(i+1)%24]
      body.face([p,q,[q[0],h-1,q[2]],[p[0],h-1,p[2]]],0xddd4c6)
    })
  }
}
