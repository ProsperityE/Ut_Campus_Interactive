import {block,frame,panel} from './masonry.js'
import {heightAt} from './elevation.js'
import {dining} from '../data/shops.js'

// Colors belong to the block, independent of the business and category.
const fabric=['#365557','#795147','#505561','#5c644c','#8f694a']
const iron='#302f30', linen='#ffefcf', brass='#dfa961', oak='#855940'
const menu=new Set(['cafe','bakery','restaurant','ice_cream','fast_food','pastry'])

function signboard(batch,letters,write,anchor,names,side){
  const {x,z,nx,nz}=anchor
  const wall=frame(x,z,nx,nz)
  const [u,,v]=wall(side,0,side?(anchor.kind==='court'?8.3:3.5):0)
  const at=frame(u,v,nx,nz)
  const y=heightAt(u,v)-batch.level
  const width=side?3.3:2.8
  const bottom=y+.74, h=names.length*.32+.2
  for(const s of [-1,1])block(batch,at,s*(width/2-.21),y+.36,0,.086,1.16,.09,iron)
  block(batch,at,0,bottom+h/2,0,width,h,.14,iron)
  block(batch,at,0,bottom+h,.01,width+.08,.075,.21,brass)
  for(const [i,name] of names.entries()){
    const w=Math.min(width-.18,Math.max(1.6,name.length*.155))
    write(letters,at,name,0,bottom+h-.26-i*.32,.087,w,.27,linen)
  }
}

function bay(batch,letters,write,shop,building){
  const {name,category,door}=shop
  const {x,z,nx,nz,width:w}=door
  const flat=frame(x,z,nx,nz)
  const base=heightAt(x+nx*.46,z+nz*.46)-batch.level+.11
  const scale=building?Math.min(1,(building.height-base)/3.88):shop.kiosk.height/3.88
  const at=(u,y,d)=>flat(u,base+y*scale,d)
  const box=(u,y,d,width,h,depth,color)=>block(batch,at,u,y,d,width,h,depth,color)
  const pane=(u,y,d,width,h,color)=>panel(batch,at,u,y,d,width,h,color)
  const index=Math.abs(Math.round(x*7+z*13))
  const shade=shop.illustrative?['#ae603b','#407e78','#cb994c','#95534c'][index%4]:fabric[index%fabric.length]
  const stall=shop.type==='stall'
  const leaf=Math.min(1.72,w*.31)
  const span=(w-leaf)/2
  if(stall){
    const {depth}=shop.kiosk
    box(0,1.56,-depth/2,w,4.54,depth,shade)
    box(0,3.79,-depth/2,w+.17,.18,depth+.25,linen)
    for(const side of [-1,1]){
      box(side*(w/2-.08),1.86,-depth,.16,3.73,.12,linen)
      box(side*w/2,.6,-depth/2,.12,.19,depth,linen)
    }
    for(let i=0;i<5;i++)box(0,2.26+.1*i,-depth,1.16,.048,.14,iron)
  }
  // A shallow surround seals the display windows to the original wall.
  box(0,1.52,.11,w,4.46,.27,shade)
  box(0,.08,.3,w,.19,.32,linen)
  box(0,3.43,.33,w,.73,.36,shop.illustrative?shade:iron)
  box(0,3.83,.37,w+.08,.09,.47,linen)
  box(0,3.12,.39,w,.045,.3,brass)
  const label=Math.min(w-.32,Math.max(3.5,name.length*.32))
  write(letters,at,name,0,3.47,.53,label,.54,linen)
  if(stall){
    box(0,1.33,-.85,w,3.8,1.86,oak)
    box(0,3.17,-.82,w+.12,.19,2.02,shade)
  }
  // Recessed double door and a pair of contrasting metal pulls.
  box(0,1.38,.28,leaf+.14,2.65,.21,iron)
  for(const s of [-1,1]){
    pane(s*leaf*.25,1.45,.397,leaf/2-.09,2.27,'#365673')
    box(s*.105,1.25,.456,.038,.49,.082,brass)
    const center=s*(leaf+span)/2
    const panes=Math.max(1,Math.round(span/1.55))
    pane(center,1.48,.275,span-.19,2.1,'#476a8b')
    box(center,.37,.345,span,.15,.27,linen)
    box(center,2.31,.34,span,.066,.21,iron)
    for(let j=1;j<panes;j++){
      box(center+s*span*(j/panes-.5),1.48,.325,.054,2.1,.134,iron)
    }
    box(s*(w/2-.078),1.49,.321,.155,2.87,.26,linen)
    if(span<.92)continue
    if(menu.has(category)&&s===1){
      box(center,1.36,.42,.68,.96,.09,oak)
      pane(center,1.36,.47,.59,.86,'#273738')
      for(let i=0;i<5;i++)pane(center,1.62-.13*i,.48,i%2?.28:.42,.022,linen)
    }else if(!dining.has(category)){
      box(center,.81,.37,span*.75,.075,.24,oak)
      for(let i=-1;i<=1;i++)box(center+i*.2,.98,.36,.17,.22+(i+1)*.055,.16,i?linen:brass)
    }
  }
  // Projecting cloth panels and valance, drawn in the near facade batch.
  const bands=shop.illustrative||index%3===1?1:2*Math.ceil(w/.9)+1
  const edge=shop.illustrative?1.98:stall?1.28:1.65
  for(let j=0;j<bands;j++){
    const l=w*(j/bands-.5),r=l+w/bands,color=j%2?linen:shade
    batch.face([at(l,3.06,.25),at(r,3.06,.25),at(r,2.7,edge),at(l,2.7,edge)],color)
    pane((l+r)/2,2.61,edge,r-l,.19,color)
  }
  for(const s of [-1,1]){
    const side=w*s/2
    if(shop.illustrative)box(s*(w*.5-.09),3.4,.53,.12,.84,.1,linen)
    batch.face([at(side,3.06,.25),at(side,2.7,edge),at(side,2.7,.25)],shade)
  }
}

export function storefronts(batch,letters,write,shops,building){
  const indoor=[]
  for(const shop of shops){
    if(shop.type==='inside')indoor.push(shop.name)
    else if(shop.type==='sign'||shop.type==='rack')signboard(batch,letters,write,shop.door,[shop.name],0)
    else bay(batch,letters,write,shop,building)
  }
  if(indoor.length){
    const door=building.doors[0]
    signboard(batch,letters,write,door,indoor,-Math.min(14,door.width*.5+3.7))
  }
}
