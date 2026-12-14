import { gradeSurvey, graded, measured, softenRoads, roadAdjustment } from './grading.js'
import {bounds,roadWidth} from '../core/geo.js'

const clamp = (t,a,b) => Math.max(a,Math.min(b,t))
function ease(t) {
  t=clamp(t,0,1)
  return t*t*(3-2*t)
}
const mix = (a,b,t) => a+t*(b-a)

// Surveyed landing elevations. Keep the long lawn on a gentle grade
// between the flat upper court and the lower approaches to the fountain.
const crown=measured(-4,55), court=measured(-9,106)
const grass=measured(-12,142), toe=measured(-20,218), basin=measured(-21,245)
export const southFlights=[
  {start:55.48,end:62.67,high:crown,low:court,width:29},
  {start:112.54,end:119.65,high:court,low:grass,width:29},
  {start:220,end:234,high:toe,low:basin,width:5.4}
]
const westX=[52,110,194]
const westY=[crown,measured(-86,31),measured(-154,27),measured(-201,26)]
export const westFlights=westX.map((start,i)=>({
  start,end:start+5,high:westY[i],low:westY[i+1],width:17
}))
function run(s,a,b){return clamp((s-a)/(b-a),0,1)}
function profile(flights,t){
  let y=flights[0].high
  for(const {start,end,high,low} of flights)y+=(low-high)*run(t,start,end)
  return y
}
function south(z) {
  return profile(southFlights,z)+(toe-grass)*run(z,134,218)
}

// Level sports surfaces and major sites without flattening the valley.
const pads = [
  [0,9,45,46,18,crown],[-20,-88,23,18,19],[-21,248,24,14,14,basin],
  [653,251,122,154,40],[842,568,92,93,48],[973,27,56,53,43],
  [946,128,18,18,18],[191,564,73,64,48],[-91,1265,107,62,71],
].map(([x,z,w,d,m,y])=>({x,z,w,d,m,y:y??measured(x,z)}))

let founding=false
function grade(x,z) {
  if(founding)return measured(x,z)
  let y=graded(x,z)
  for (const p of pads) {
    const gap=Math.max(Math.abs(x-p.x)-p.w, Math.abs(z-p.z)-p.d)
    if (gap<p.m) y=mix(p.y,y,ease(gap/p.m))
  }
  const dx=x-973,dz=z-23
  const edge=Math.max(Math.abs(dx*.968+dz*.251)-29,Math.abs(dz*.968-dx*.251)-39)
  if(edge<7)y+=.95*ease((7-edge)/7)
  const across=Math.abs(x+.094*z-1.75)
  if(z>46 && z<270 && across<63){
    const weight=ease((62-across)/34)*ease((z-46)/9)*ease((270-z)/15)
    y=mix(y,south(z),weight)
  }
  if(x < -41 && x > -224){
    const fromWalk=Math.abs(z-43-.085*x)
    y=mix(y,profile(westFlights,-x),ease((28-fromWalk)/15)*ease((-x-41)/10)*ease((224+x)/17))
  }
  return y
}

// Rasterise short-range bank and bridge masks once. This keeps the height
// function constant time even while subdividing the street geometry.
const left=-150, top=-1050, width=710, depth=1160, pitch=2
const cut=new Uint8Array(width*depth), deck=new Uint8Array(width*depth)
export const isChannel = a => ['river','stream'].includes(a.tags.water)
function stroke(points, radius, target) {
  for(let k=1;k<points.length;k++){
    const [x,z]=points[k-1], [u,v]=points[k]
    const dx=u-x,dz=v-z,len2=dx*dx+dz*dz||1
    const margin=radius+5
    const x1=Math.max(0,Math.floor((Math.min(x,u)-left-margin)/pitch))
    const z1=Math.max(0,Math.floor((Math.min(z,v)-top-margin)/pitch))
    const x2=Math.min(width-1,Math.ceil((Math.max(x,u)-left+margin)/pitch))
    const z2=Math.min(depth-1,Math.ceil((Math.max(z,v)-top+margin)/pitch))
    for(let j=z1;j<=z2;j++) for(let i=x1;i<=x2;i++) {
      const a=i*pitch+left-x,b=j*pitch+top-z
      const t=clamp((a*dx+b*dz)/len2,0,1)
      const r=Math.hypot(a-t*dx,b-t*dz)
      const idx=i+j*width
      target[idx]=Math.max(target[idx],Math.round(255*ease((margin-r)/5)))
    }
  }
}

export function prepareElevation(data) {
  founding=data.era?.id==='1883'
  gradeSurvey(data)
  cut.fill(0)
  deck.fill(0)
  for (const channel of data.areas.filter(isChannel)) {
    const ring=channel.rings[0]
    stroke([...ring,ring[0]],1.4,cut)
    const box=bounds(ring)
    // Fill wider pools using even-odd scanlines.
    for(let j=0;j<depth;j++){
      const z=j*pitch+top
      if(z<box.top||z>box.bottom)continue
      const crossings=[]
      let [ax,az]=ring.at(-1)
      for (const [bx,bz] of ring) {
        if ((az>z)!==(bz>z)) crossings.push(ax+(bx-ax)*(z-az)/(bz-az))
        ax=bx;az=bz
      }
      crossings.sort((a,b)=>a-b)
      for(let k=1;k<crossings.length;k+=2){
        const start=Math.max(0,Math.ceil((crossings[k-1]-left)/pitch))
        const end=Math.min(width,Math.ceil((crossings[k]-left)/pitch))
        cut.fill(255,j*width+start,j*width+end)
      }
    }
  }
  for(const line of data.lines) if(line.tags.bridge==='yes')stroke(line.points,roadWidth(line.tags)/2+1,deck)
  if(!founding)softenRoads((x,z)=>grade(x,z)-channelDepth(x,z,true))
}
function channelDepth(x,z,bridge) {
  const u=(x-left)/pitch,v=(z-top)/pitch
  if(u<0||v<0||u>=width-1||v>=depth-1)return 0
  const i=Math.floor(u),j=Math.floor(v),k=i+j*width
  if(!(cut[k]|cut[k+1]|cut[k+width]|cut[k+width+1]))return 0
  const mask=m=>mix(mix(m[k],m[k+1],u-i),mix(m[k+width],m[k+width+1],u-i),v-j)/255
  return 2.3*mask(cut)*(bridge?1-mask(deck):1)
}
export const heightAt=(x,z)=>grade(x,z)+roadAdjustment(x,z)-channelDepth(x,z,true)
export const bedAt=(x,z)=>grade(x,z)+roadAdjustment(x,z)-channelDepth(x,z,false)
export const waterAt=(x,z)=>grade(x,z)+roadAdjustment(x,z)-1.32
