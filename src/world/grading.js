import survey from '../../data/relief.json' with {type:'json'}
import {bounds, closestPoint, pointInPolygon, roadWidth} from '../core/geo.js'

const {nx,nz,x0,z0,dx,dz,cm}=survey
const clamp=(t,hi)=>Math.min(hi,Math.max(0,t))
const datum=read(cm,0,0)
const field=new Float32Array(nx*nz)
const roadMask=new Float32Array(nx*nz)
const correction=new Float32Array(nx*nz)
export const roadAdjustment=(x,z)=>read(correction,x,z)

// The first sample is the centre of the NW GeoTIFF pixel. Match the
// diagonal used to split a ground quad and extend edge samples to the apron.
function read(values,x,z) {
  const u=clamp((x-x0)/dx,nx-1.00001), v=clamp((z-z0)/dz,nz-1.00001)
  const i=Math.floor(u),j=Math.floor(v),k=j*nx+i
  const a=u-i,b=v-j
  if(a+b<=1)return (1-a-b)*values[k]+a*values[k+1]+b*values[k+nx]
  return (a+b-1)*values[k+nx+1]+(1-a)*values[k+nx]+(1-b)*values[k+1]
}
export const measured=(x,z)=>(read(cm,x,z)-datum)/100
export const graded=(x,z)=>read(field,x,z)

function visit(box,pad,fn) {
  const i0=Math.max(0,Math.ceil((box.left-pad-x0)/dx))
  const i1=Math.min(nx-1,Math.floor((box.right+pad-x0)/dx))
  const j0=Math.max(0,Math.ceil((box.top-pad-z0)/dz))
  const j1=Math.min(nz-1,Math.floor((box.bottom+pad-z0)/dz))
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++)fn(i+j*nx,x0+i*dx,z0+j*dz)
}
function ease(t){
  t=clamp(t,1)
  return t*t*(3-2*t)
}

// Accumulate a single elevation at intersections so the order of OSM
// ways cannot leave a ridge across a junction.
function streets(lines) {
  const sums=new Float32Array(field.length), weights=new Float32Array(field.length)
  for(const {points,tags} of lines){
    if(!tags.highway || tags.tunnel || ['footway','cycleway','path','steps','track'].includes(tags.highway))continue
    const half=roadWidth(tags)/2
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i]
      const len=Math.hypot(b[0]-a[0],b[1]-a[1])
      if(!len)continue
      const ux=(b[0]-a[0])/len,uz=(b[1]-a[1])/len
      const at=t=>measured(a[0]+ux*t,a[1]+uz*t)
      const smooth=t=>(at(t-12)+2*at(t-6)+3*at(t)+2*at(t+6)+at(t+12))/9
      const n=Math.ceil(len/6)
      const profile=Array.from({length:n+1},(_,j)=>tags.bridge?
        (at(-2)*(n-j)+at(len+2)*j)/n:smooth(len*j/n))
      visit(bounds([a,b]),half+10,(k,x,z)=>{
        const u=(x-a[0])*ux+(z-a[1])*uz
        const across=Math.abs((x-a[0])*uz-(z-a[1])*ux)
        const w=ease((half+10-across)/9)*ease((Math.min(u,len-u)+6)/6)
        if(w<=0)return
        const t=clamp(u/len,1)*n,j=Math.min(n-1,Math.floor(t))
        if(tags.highway!=='pedestrian' && tags.highway!=='service')roadMask[k]=Math.max(roadMask[k],w)
        sums[k]+=w*(profile[j]+(profile[j+1]-profile[j])*(t-j))
        weights[k]+=w
      })
    }
  }
  for(let i=0;i<field.length;i++){
    if(weights[i]>0)field[i]+=(sums[i]/weights[i]-field[i])*Math.min(1,weights[i])
  }
}

// Grade pedestrian polygons to surveyed landings, easing back to the
// adjacent paths outside the paving. Large sites keep several levels.
function plazas(areas) {
  for(const {rings,tags} of areas){
    if(tags.highway!=='pedestrian'||['Main Mall','West Mall'].includes(tags.name))continue
    const box=bounds(rings[0])
    const w=box.right-box.left,d=box.bottom-box.top
    if(w*d<55)continue
    const x=(box.left+box.right)*.5, z=(box.top+box.bottom)*.5
    const count=Math.ceil(Math.max(w,d)/66)
    const span=Math.max(w,d)/count
    const levels=Array.from({length:count},(_,j)=>measured(
      w>d?box.left+span*(j+.5):x,w>d?z:box.top+span*(j+.5)))
    visit(box,14,(k,u,v)=>{
      let distance=0
      if(!pointInPolygon(u,v,rings)){
        distance=14
        for(const ring of rings){
          let a=ring.at(-1)
          for(const b of ring){
            const [px,pz]=closestPoint(u,v,a,b)
            distance=Math.min(distance,Math.hypot(u-px,v-pz))
            a=b
          }
        }
      }
      const station=(w>d?u-box.left:v-box.top)/span
      const j=Math.min(count-1,Math.max(0,Math.floor(station)))
      const level=levels[j]
      const weight=ease((14-distance)/11)
      field[k]+=(level-field[k])*weight
    })
  }
}

export function gradeSurvey(data) {
  for(let i=0;i<cm.length;i++)field[i]=(cm[i]-datum)*.01
  roadMask.fill(0)
  correction.fill(0)
  plazas(data.areas)
  streets(data.lines)
}

// Ease abrupt changes at the edges of level pads and bridge approaches.
// Relax only the road corridor, retaining the survey away from streets.
export function softenRoads(ground) {
  const profile=new Float32Array(cm.length)
  const pairs=[]
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
    const k=i+j*nx
    if(!roadMask[k])continue
    profile[k]=ground(x0+i*dx,z0+j*dz)
    if(i && roadMask[k-1])pairs.push([k,k-1,dx*.076])
    if(j && roadMask[k-nx])pairs.push([k,k-nx,dz*.076])
  }
  for(let pass=0;pass<20;pass++)for(const [a,b,limit] of pairs){
    const delta=profile[a]+correction[a]-profile[b]-correction[b]
    if(Math.abs(delta)<=limit)continue
    const change=(delta-Math.sign(delta)*limit)*.5
    correction[a]-=change
    correction[b]+=change
  }
  for(let k=0;k<correction.length;k++)correction[k]*=roadMask[k]
}
