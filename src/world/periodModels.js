import {CanvasTexture, DoubleSide, MeshLambertMaterial, SRGBColorSpace, Vector3} from 'three'
import {quality} from '../core/quality.js'
import {edges, offset, VenueMesh} from './venueMesh.js'
import {indexApproach} from './approaches.js'
import {floorLevel} from './masonry.js'
import {heightAt} from './elevation.js'

const {PI, cos, sin, hypot} = Math
const limestone = 0xe5cda2, shadow = 0x896849, sill = 0xfae1b9
const slate = 0x485363, metal = 0x323335, timber = 0x92603a, chalk = 0xfff9e5
const oldAngle = .094, fieldAngle = .084
const sideline = 43

// Local coordinates are shared with the player collider and the map.
// The track is open to the south. No invisible obstacle spans the field.
function stadiumArc(radius) {
  const points = [[-radius,64]]
  for (let i = 0; i <= 20; i++) {
    const a = i * PI / 20
    points.push([-radius*cos(a), -sideline-radius*sin(a)])
  }
  return [...points, [radius,64]]
}

export function periodFootprint(id) {
  const old = id === 'old'
  const [x,z,a] = old ? [-23,12,oldAngle] : [652.87,252.57,fieldAngle]
  const ring = old ? [[-18,-11.5],[18,-11.5],[18,11.5],[-18,11.5]] :
    [...stadiumArc(81), ...stadiumArc(44).reverse()]
  const project = ([u,v]) => offset(x,z,a,u,v)
  const [dx,dz] = project(old ? [-9,11.5] : [-81,0])
  const [nx,nz] = old ? [-sin(a),cos(a)] : [-cos(a),-sin(a)]
  return {
    x, z, height: old ? 30 : 22, rings: [ring.map(project)],
    doors: [{x:dx, z:dz, nx, nz, width:5, kind:'main', main:true}]
  }
}

// Each period has one painted atlas. No reference photographs are sampled.
function atlas(founding) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 1024
  const ctx = canvas.getContext('2d')
  const uv = {}
  function tile(name,x,y,w,h,draw) {
    ctx.save()
    ctx.translate(x,y)
    ctx.beginPath()
    ctx.rect(0,0,w,h)
    ctx.clip()
    draw(w,h)
    ctx.restore()
    uv[name] = [(x+1)/1024, 1-(y+h-1)/1024, (x+w-1)/1024, 1-(y+1)/1024]
  }
  function fill(color,x,y,w,h) {
    ctx.fillStyle = color
    ctx.fillRect(x,y,w,h)
  }
  function text(str,font,x,y,width,color='#fff6e2') {
    ctx.font = font
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = color
    ctx.fillText(str,x,y,width)
  }
  tile('blank',976,976,48,48,()=>fill('white',0,0,48,48))
  if (founding) {
    const courses = (base, colors, dy, dx) => {
      fill(base,0,0,512,512)
      for (let row=0; row*dy<512; row++) for(let j=-1; j*dx<512; j++) {
        const index = Math.floor((1+sin(row*479+j*91))*49) % colors.length
        fill(colors[index],j*dx+(row%2)*dx/2,row*dy,dx-.9,dy-1)
      }
    }
    tile('brick',0,0,512,512,()=>courses('#ad7959',['#d9a679','#dfa978','#d3a372','#e4b67f'],5,12))
    tile('slate',0,512,512,512,()=>courses('#252f42',['#49586a','#586275','#49596f','#455261'],11,17))
    for (let i=0; i<4; i++) tile('sash'+i,524+i*120,0,116,296,(w,h)=>{
      fill('#483327',0,0,w,h)
      const g = ctx.createLinearGradient(0,0,0,h)
      g.addColorStop(0,'#475969')
      g.addColorStop(.52,i%2 ? '#395060' : '#263339')
      g.addColorStop(1,'#12191d')
      fill(g,6,6,w-12,h-12)
      if (i>1) fill('#928474',7,7,w-14,52)
      for(const y of [70,144,215]) fill('#76553a',4,y,w-8,y===144 ? 7 : 3)
      fill('#634931',w/2-2,0,4,h)
    })
    tile('door',528,320,320,384,(w,h)=>{
      fill('#352119',0,0,w,h)
      for(const x of [12,168]) for(const y of [12,212]) {
        fill('#73442b',x,y,136,154)
        fill('#4b2b1b',x+7,y+6,122,139)
        fill(y<200?'#364041':'#603822',x+14,y+12,108,125)
      }
      for(const x of [134,176]) fill('#c69545',x,172,8,43)
    })
  } else {
    tile('gate',496,4,520,60,(w,h)=>{
      fill('#963b11',0,0,w,h)
      for(const y of [4,54]) fill('#e7c687',0,y,w,2)
      text('TEXAS MEMORIAL STADIUM','bold 35px Georgia, serif',w/2,31,w-20)
    })
    tile('field',0,0,480,1016,(w,h)=>{
      // 120 yards by 53⅓. The white lines bracket the hash marks and numbers.
      fill('#478346',0,0,w,h)
      ctx.scale(w/(160/3),h/120)
      ctx.translate(80/3,60)
      for (let y=-50; y<=50; y++) {
        if(y%5===0) fill('white',-27,y-.1,54,.2)
        else for(const x of [-25,-6.67,6.67,25]) fill('white',x-.32,y-.07,.64,.14)
      }
      for (let end=0; end<2; end++) {
        ctx.rotate(PI)
        fill('white',-26.5,-60,.29,120)
        fill('white',-27,-59.8,54,.28)
        text('T E X A S','bold 7px Georgia, serif',0,-55,43)
        ctx.save()
        ctx.rotate(PI/2)
        for(let n=-4;n<=4;n++)text(String(50-10*Math.abs(n)),'bold 2.6px sans-serif',n*10,18,3.6)
        ctx.restore()
      }
    })
  }
  const map = new CanvasTexture(canvas)
  map.colorSpace = SRGBColorSpace
  map.anisotropy = 4
  const material = new MeshLambertMaterial({map, side:DoubleSide, vertexColors:true})
  return {uv,material}
}

// Timber or steel along an arbitrary vector, packed with the other faces.
function beam(m, a, b, width, tint) {
  const axis = new Vector3().fromArray(b).sub(new Vector3().fromArray(a)).normalize()
  const u = new Vector3(...(Math.abs(axis.y)>.95 ? [1,0,0] : [0,1,0])).cross(axis).normalize()
  const v = axis.clone().cross(u)
  const corners = p => [[1,1],[-1,1],[-1,-1],[1,-1]].map(([s,t]) =>
    new Vector3().fromArray(p).addScaledVector(u,s*width/2).addScaledVector(v,t*width/2).toArray())
  const A = corners(a), B = corners(b)
  for(let i=0;i<4;i++)m.quad(A[i],A[(i+1)%4],B[(i+1)%4],B[i],tint)
}

function rect(x,z,w,d) {
  return [[x-w/2,z-d/2],[x+w/2,z-d/2],[x+w/2,z+d/2],[x-w/2,z+d/2]]
}

// The outer wing on the west (left in a view from the South Mall).
// Commons 01–03 show the completed building. Leave off the 1889 center
// and the east wing. Expose timber framing at the unfinished eastern end.
function oldMain(m, level, data) {
  function roof(x,z,y,w,d,rise,topW,topD) {
    const bottom=rect(x,z,w,d), top=rect(x,z,topW,topD)
    m.box(x,z,y-.23,w,.24,d,0x453325)
    m.band(bottom,y,top,y+rise,0xffffff,'slate')
    m.slab(top,y+rise,y+rise+.14,slate)
    for(let j=0;j<4;j++)beam(m,[bottom[j][0],y,bottom[j][1]],[top[j][0],y+rise,top[j][1]],.13,metal)
  }
  function window(x,z,y,a,w,h,index,arched) {
    const pt = (u,v,d) => {
      const [px,pz] = offset(x,z,a,u,d)
      return [px,y+v,pz]
    }
    const lip=(u,v,d,W,H,D,c)=>{
      const [px,py,pz]=pt(u,v,d)
      m.box(px,pz,py,W,H,D,c,a)
    }
    const [px,py,pz] = pt(0,0,.045)
    m.panel(px,pz,py,w,h,a,0xffffff,'sash'+(index%4))
    lip(0,-.12,.07,w+.38,.15,.28,sill)
    if (arched) {
      const r=w/2
      const cap=(j,R)=>pt(cos(j*PI/8)*R,h+sin(j*PI/8)*R,.055)
      for(let j=0;j<8;j++){
        m.quad(pt(0,h,.055),cap(j,r),cap(j+1,r),pt(0,h,.055),0x212a2e)
        m.quad(cap(j,r),cap(j,r+.16),cap(j+1,r+.16),cap(j+1,r),j%2 ? limestone : sill)
      }
      lip(0,h+r-.04,.07,.21,.28,.19,sill)
    } else lip(0,h,.025,w+.32,.16,.18,limestone)
    m.closeUp(()=>{
      for(const side of [-1,1])lip(side*(w/2+.06),0,.015,.125,h,.21,limestone)
    })
  }
  function facade(x,z,w,d,h,columns,depthCount) {
    const ring=rect(x,z,w,d)
    m.slab(ring,-2.8,1.56,0xa98363)
    m.band(ring,1.56,ring,h,0xffffff,'brick')
    for(const y of [1.46,5.52,9.85,h-.55,h-.19]) {
      m.box(x,z,y,w+.27,.18,d+.27,y===h-.55 ? shadow : sill)
    }
    edges(ring,(x0,z0,a,len,i)=>{
      const n=i%2 ? depthCount : columns
      if(!n)return
      const side=Math.abs(sin(a))>.8
      for(let j=0;j<n;j++) {
        const u=(j+.5)*len/n
        const [px,pz]=offset(x0,z0,a,u,0)
        const front=!side && pz>0
        if(side && w>20 && px<0) continue
        if(side && w<20 && px>-5 && Math.abs(pz)<7.7) continue
        if(side && px<-14 && pz>2 && pz<9)continue
        if(px<-14.3 && !side)continue
        const center=front && w<20 && Math.abs(px+9)<2
        if(!center)window(px,pz,.28,a,.94,.85,j,false)
        for(let floor=0; floor<3; floor++) {
          if(!floor && center)continue
          const arched=floor!==1
          window(px,pz,2.04+floor*4.27,a,1.17,arched ? 2.21 : 2.72,j+floor,arched)
        }
      }
      m.closeUp(()=>{
        for(let u=.39;u<len;u+=.81){
          const [px,pz]=offset(x0,z0,a,u,.23)
          m.box(px,pz,h-.54,.16,.4,.5,shadow,a)
        }
        for(let y=1.8;y<h-.75;y+=.78){
          m.box(x0,z0,y,.51,.32,.51,limestone,a)
        }
      })
    })
  }
  // Stepped outer section, lower connecting range and the small west turret.
  facade(6,0,24,15,14.48,9,5)
  facade(-9,0,13,23,15.35,5,8)
  roof(-9,0,15.38,14.06,23.98,4.25,3.9,14.3)
  roof(3.8,0,14.49,12.8,15.83,3.37,12.79,4.25)
  m.box(14.07,0,14.22,7.85,.19,15,0x64442d)
  for(let x=10.36;x<18.1;x+=1.52){
    for(const s of [-1,1])beam(m,[x,14.37,s*7.65],[x,17.86,s*2.12],.23,timber)
    m.box(x,0,17.63,.21,.24,4.5,timber)
    m.box(x,0,14.38,.2,.22,15,timber)
  }
  for(const s of [-1,1]) m.box(14,2.06*s,17.8,7.83,.21,.2,timber)
  function frontGable(x,z,y,w,rise) {
    const L=[x-w/2,y,z], R=[x+w/2,y,z], apex=[x,y+rise,z]
    m.quad(L,R,apex,apex,limestone)
    for(const p of [L,R]){
      beam(m,p,apex,.25,metal)
      const back=[p[0],p[1],z-3]
      m.quad(p,back,[x,y+rise,z-3],apex,slate)
    }
    const cy=y+rise*.4, r=w*.095
    const point=(j,R)=>[x+cos(j*PI/8)*R,cy+sin(j*PI/8)*R,z+.035]
    for(let j=0;j<16;j++){
      m.quad([x,cy,z+.035],point(j,r),point(j+1,r),[x,cy,z+.035],0x302520)
      m.quad(point(j,r),point(j+1,r),point(j+1,r+.145),point(j,r+.145),shadow)
    }
    m.box(x,z,y+rise,.11,.92,.11,metal)
  }
  frontGable(-9,12.12,15.39,8.1,3.86)
  frontGable(2,7.99,14.53,3.62,1.86)
  for(const [x,z] of [[-7,-5],[6,-1.5]]) {
    m.box(x,z,15.8,1.47,4.6,1.04,0xaa7150)
    m.box(x,z,20.11,1.76,.22,1.34,sill)
    m.box(x,z,20.35,1.59,.18,1.17,shadow)
  }
  const tx=-15.1, tz=5.5
  m.box(tx,tz,-2.8,5.82,3.97,5.82,0xb18e67)
  m.band(rect(tx,tz,5.82,5.82),1.17,rect(tx,tz,5.82,5.82),19.4,0xffffff,'brick')
  for(const y of [1.17,5.5,9.85,14.75,18.65,19.11])m.box(tx,tz,y,6.16,.27,6.16,sill)
  for(const y of [2.2,6.45,10.62,15.34]){
    window(-18.02,tz,y,PI/2,1.28,2.18,0,true)
    if(y<14)window(tx-1.59,tz+2.91,y,0,1.07,2.21,0,true)
    if(y>14)for(const s of [-1,1])window(tx+s*.77,tz+2.91,y,0,1.04,2.01,1,true)
  }
  roof(tx,tz,19.42,6.68,6.68,3.81,2.65,2.65)
  frontGable(tx,tz+3.46,19.53,3,2.2)
  m.box(tx,tz,23.22,2.65,1.73,2.65,0xb28b61)
  for(let j=0;j<4;j++){
    const a=j*PI/2
    for(let i=-2;i<=2;i++){
      const [x,z]=offset(tx,tz,a,i*.47,1.344)
      m.panel(x,z,23.46,.34,1.15,a,0x392e26)
    }
  }
  roof(tx,tz,25.04,3.34,3.34,3.67,.19,.19)
  m.box(tx,tz,28.66,.089,1.78,.089,metal)

  // Raised doorway with a pointed stone arch.
  m.panel(-9,11.55,1.65,2.43,2.86,0,0xffffff,'door')
  for(const s of [-1,1]){
    m.box(-9+s*1.39,11.61,1.66,.39,2.85,.37,limestone)
    const arch=(i,d)=>[-9+s*(1.21*(1-i*i/36)+d),4.51+i*.225,11.87]
    for(let i=0;i<6;i++) {
      m.quad([-9,4.51,11.87],arch(i,0),arch(i+1,0),[-9,4.51,11.87],0x211f1c)
      m.quad(arch(i,0),arch(i,.32),arch(i+1,.32),arch(i+1,0),i%2?sill:limestone)
    }
  }
  const [sx,sz]=offset(m.x,m.z,m.angle,-9,15)
  const foot=heightAt(sx,sz)-level
  const [x,z] = offset(m.x,m.z,m.angle,-9,11.5)
  indexApproach(data,{x,z,nx:-sin(m.angle),nz:cos(m.angle),y:level+1.68,
    rise:1.68-foot,half:2.125,landing:.16,length:3.58})
  for(let j=0;j<11;j++) {
    const y=1.68+(foot-1.68)*j/11
    m.box(-9,11.67+j*.325,foot-.64,4.25,y-foot+.64,.33,limestone)
  }

  // Timber staging is confined to the open end of the wing.
  for(const z of [7.72,9.19]){
    for(let i=0;i<=5;i++){
      const x=2.5+i*3
      m.box(x,z,-1.8,.15,18.64,.15,timber)
      if(i===5)continue
      for(let y=0;y<15;y+=3)beam(m,[x,y,z],[x+3,y+3,z],.099,0xb67e4d)
    }
  }
  for(let y=3;y<=15;y+=3) {
    m.box(10,8.42,y,15.95,.14,1.88,0xb38757)
    m.box(10,9.18,y+.91,15,.11,.09,timber)
  }
}

// A single bank around the track. The arcade and open south end follow
// Alfred Ellison's 1932 stadium view, SMU DeGolyer Library, A2014.0020.
// Seating pitch, portals, gate lettering and 1969 turf markings are modeled.
function memorial(m) {
  const stone = 0xdec7a1, concrete = 0xbaac94
  function oval(r) {
    const a=stadiumArc(r).slice(1,-1)
    return [...a,...a.map(([x,z])=>[-x,-z])]
  }
  m.slab(oval(44),-.22,.025,0x618b42)
  m.slab(oval(42.3),.025,.047,0xa4654c)
  for(let i=0;i<=8;i++)m.band(oval(32.58+i*1.18),.061,oval(32.65+i*1.18),.061,chalk)
  m.slab(oval(32.5),.047,.074,0x538840)
  m.quad([-24.38,.097,54.86],[24.38,.097,54.86],[24.38,.097,-54.86],[-24.38,.097,-54.86],0xffffff,'field')
  for(const s of [-1,1]) {
    // In 1969 the goalposts stood at the goal line.
    m.box(0,s*45.72,.16,7.35,.11,.15,chalk)
    for(const x of [-3.56,3.56])m.box(x,s*45.72,.16,.17,10,.17,chalk)
    m.box(0,s*45.72,3.18,7.35,.16,.16,chalk)
    for(const z of [-14,0,14]){
      m.box(s*29,z,.65,1.1,.14,9,0xa05726)
      for(const delta of [-3,3])m.box(s*29,z+delta,.11,.77,.57,.31,metal)
    }
  }
  function strip(a,b,low,high,tint) {
    for(let i=1;i<a.length;i++) {
      m.quad([a[i-1][0],low,a[i-1][1]],[a[i][0],low,a[i][1]],
        [b[i][0],high,b[i][1]],[b[i-1][0],high,b[i-1][1]],tint)
    }
  }
  const inner=stadiumArc(44), outer=stadiumArc(81)
  strip(inner,inner,-.35,1.57,stone)
  strip(inner,outer,1.5,18.94,concrete)
  m.closeUp(()=>{
    for(let row=0;row<48;row++){
      const a=stadiumArc(44+37*row/48)
      const b=stadiumArc(44+37*(row+1)/48)
      const y=1.87+row*.363
      strip(a,a,y-.37,y,0x817970)
      strip(a,b,y,y,row%4 ? 0xc9c0ae : 0xe3dac9)
    }
  })
  strip(outer,outer,18.7,19.96,stone)
  strip(outer,stadiumArc(81.37),19.96,19.96,sill)
  for(const s of [-1,1]){
    m.quad([44*s,-.45,64],[81*s,-.45,64],[81*s,19.21,64],[44*s,1.66,64],stone)
    for(let z=-40;z<64;z+=11.5){
      m.quad([s*44,1.96,z],[s*44,1.96,z+1.4],[s*81,19.4,z+1.4],[s*81,19.4,z],0x985939)
      m.box(s*68,z,11.95,3.54,2.45,3,metal)
      m.box(s*68,z,14.4,3.86,.26,3.42,stone)
    }
    // Tall blind arcades with recessed portals and cast stone piers.
    const a=-s*PI/2
    for(let i=0;i<13;i++){
      const z=-38+8*i
      const p=(u,y,d)=>[s*(81+d),y,z-s*u]
      m.box(s*78.32,z,-1.5,1.4,20.29,8,0x564c43)
      m.box(s*79.91,z,15.68,2.17,3.97,8,stone)
      m.box(s*80.08,z-4,-1.5,2.22,17.7,1.41,stone)
      m.box(s*80.22,z-4,-1.3,2.28,3.4,1.98,limestone)
      m.box(s*80.21,z-4,12.3,2.48,.49,1.92,sill)
      m.panel(s*79.1,z,.13,5.52,4.97,a,0x252422)
      for(let j=0;j<10;j++) {
        const l=j*PI/10,r=(j+1)*PI/10
        const edge=(v,depth)=>p(3.34*cos(v),12.81+3.34*sin(v),depth)
        m.quad(edge(l,.07),edge(r,.07),p(3.34*cos(r),16.45,.07),p(3.34*cos(l),16.45,.07),stone)
        m.quad(edge(l,.07),edge(r,.07),edge(r,-2),edge(l,-2),concrete)
      }
      m.closeUp(()=>{
        m.box(s*81.18,z,16.06,.49,1.13,.68,sill)
        for(let j=-5;j<=5;j++)m.box(s*79.25,z+j*.46,.09,.14,4.9,.07,0x695948)
      })
    }
    m.box(s*81.11,10,19.43,.84,.53,108,sill)
    for(const z of [-43,60]) {
      m.box(s*77.5,z,-1.15,7.1,21.2,8,stone)
      m.box(s*77.5,z,19.84,7.7,.54,8.51,sill)
      m.box(s*77.5,z,20.38,6.55,2.24,7.42,limestone)
      m.band(rect(s*77.5,z,7.45,8.1),22.62,rect(s*77.5,z,4.95,5.5),24,slate)
      m.box(s*77.5,z,24,5,.21,5.6,metal)
      for(const t of [-1,1]){
        m.box(s*81.09,z+t*2.95,.1,.52,19.99,.73,sill)
        m.panel(s*81.09,z+t*1.04,3.1,.91,11.3,a,shadow)
        m.panel(s*80.85,z+t*1.13,20.61,1.15,1.91,a,metal)
      }
    }
  }
  for(let i=1;i<outer.length-2;i++) {
    const [x,z]=outer[i]
    const [u,v]=outer[i+1]
    m.quad([x,-.7,z],[u,-.7,v],[u,19,v],[x,19,z],concrete)
    m.box(x,z,-.7,1.4,20.12,1.2,stone,Math.atan2(v-z,u-x))
    if(i%2===0)m.quad([inner[i][0],1.96,inner[i][1]],[inner[i][0]+1.2,1.96,inner[i][1]],
      [x+1.6,19.4,z],[x,19.4,z],0x985939)
  }
  // Hand-lettered scale and narrow, enclosed press booth, no upper deck.
  m.box(-81.2,0,14.59,.69,4.06,37,limestone)
  m.panel(-81.59,0,14.81,36.6,3.56,PI/2,0xffffff,'gate')
  m.box(-78,0,19.07,5.74,3.39,36,limestone)
  for(let i=-8;i<=8;i++)m.panel(-75.05,i*2,20.29,1.84,1.76,-PI/2,0x39505b)
  m.box(-78,0,22.46,7.52,.39,37.08,metal)
}

function crane(m,x,z,h,reach) {
  const yellow=0xd79732, edge=0xecc66b, cable=0x413e36
  m.box(x,z,-.32,4.6,1.7,4.6,0xaaa296)
  for (const s of [-1,1]) {
    for(const t of [-1,1])m.box(x+s,z+t,0,.19,h+6,.19,yellow)
    for(let y=0;y<h;y+=3) {
      const side = y%2 ? 1 : -1
      beam(m,[x+s,y,z-side],[x+s,y+3,z+side],.11,edge)
      beam(m,[x-side,y,z+s],[x+side,y+3,z+s],.11,yellow)
      m.box(x+s,z,y,.13,.13,2.22,yellow)
      m.box(x,z+s,y,2.22,.13,.13,edge)
    }
  }
  m.box(x,z,h-2,3.67,1.65,2.3,yellow)
  m.box(x+1.86,z,h-1.97,1.82,1.56,1.87,0x404b50)
  m.box(x+1.86,z,h-.42,2.11,.23,2.15,edge)
  m.box(x-9,z,h-1.52,3.1,3.32,2.11,0x77746a)
  for(const side of [-1,1]) {
    m.box(x+(reach-10)/2,z+side*.77,h,reach+10,.2,.2,yellow)
    for(let i=-10;i<reach-1;i+=2){
      beam(m,[x+i,h,z+side*.77],[x+i+1,h+1.35,z],.13,yellow)
      beam(m,[x+i+1,h+1.35,z],[x+i+2,h,z+side*.77],.13,edge)
    }
  }
  m.box(x+(reach-10)/2,z,h+1.35,reach+10,.19,.19,edge)
  for(const end of [-10,reach*.46,reach*.89])beam(m,[x,h+6,z],[x+end,h+1.39,z],.078,cable)
  const hook=x+reach*.76
  for(const dz of [-.23,.23])m.box(hook,z+dz,h-13,.064,13,.064,cable)
  m.box(hook,z,h-13.5,1.02,.67,.75,yellow)
}

function construction(m,b) {
  const ring=m.ring(b)
  const levels=Math.max(2,Math.floor(b.height/4.3))
  const high=levels*3.97
  m.slab(ring,-4,.6,0x9a8871)
  for(let k=1;k<=levels;k++)m.slab(ring,k*3.97-.34,k*3.97,0xab9b89,0xcbb89f)
  edges(ring,(x,z,a,length,edge)=>{
    const n=Math.ceil(length/7)
    const w=length/n
    for(let i=0;i<n;i++){
      const point=(u,y,d)=>{
        const [X,Z]=offset(x,z,a,u+i*w,d)
        return [X,y,Z]
      }
      const [px,,pz]=point(0,0,-.24)
      m.box(px,pz,.15,.57,high+2.4,.57,0xb5a189,a)
      // Unfinished concrete core visible behind the scaffolding.
      if ((edge+i)%4===0) {
        const [cx,,cz]=point(w/2,0,-.53)
        m.box(cx,cz,0,w,high*.76,.87,0xb7a48d,a)
      }
      if(length<6)continue
      const [sx,,sz]=point(0,0,.47)
      m.box(sx,sz,0,.16,high+.96,.16,metal)
      for(let k=0;k<levels;k++) {
        const y=k*3.97
        const [cx,,cz]=point(w/2,0,.48)
        m.box(cx,cz,y+.91,w,.11,.12,0xcc8245,a)
        if((i+k)%3===0)beam(m,point(0,y,.46),point(w,y+3.97,.46),.12,metal)
        if((k+i)%5===1)m.box(cx,cz,y+.22,w,.14,1.35,timber,a)
      }
    }
  })
  if (b.landmark==='lbj') crane(m,-15,19,high+19,42)
  else crane(m,0,0,high+13,30)
}

// One indexed mesh per site so the era transition can move them independently.
export function createPeriodModels(scene,data) {
  const sites=data.buildings.filter(b=>b.landmark==='old'||(b.landmark==='std' && b.height<30)||b.construction)
  if (!sites.length) return ()=>{}
  const {uv,material}=atlas(sites.some(b=>b.landmark==='old'))
  const models=sites.map(b=>{
    const old=b.landmark==='old', field=b.landmark==='std'
    const m=new VenueMesh(uv,b.x,b.z,old ? oldAngle : field ? fieldAngle : 0)
    // The west wing's elevated piano nobile allows its basement to be
    // partly buried on the high side without grading the hilltop.
    const level=old ? heightAt(...offset(b.x,b.z,oldAngle,-9,11.5))+.1 : floorLevel(b,data)
    if(old) oldMain(m,level,data)
    else if(field) memorial(m)
    else construction(m,b)
    const mesh=m.place(scene,b.name,material)
    mesh.position.y=level
    mesh.userData.site=b.id
    return mesh
  })
  return camera=>{
    for(const mesh of models){
      const g=mesh.geometry
      const distance=camera.position.distanceTo(mesh.position)-g.boundingSphere.radius
      mesh.visible=distance<quality.range || Boolean(camera.userData.overview)
      mesh.castShadow=distance<130
      g.setDrawRange(0,distance<245*quality.detail ? g.index.count : g.userData.shellCount)
    }
  }
}
