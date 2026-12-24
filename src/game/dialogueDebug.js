import {shopTopic,weight} from './chatter.js'

// This is independent of Vite's developer mode, so a production playtest
// only needs the query parameter. No HUD elements are created by default.
export function dialogueDebug(){
  if(new URLSearchParams(location.search).get('debugdialogue')!=='1')return
  const panel=document.createElement('details')
  panel.id='dialogue-debug'
  panel.open=true
  const title=document.createElement('summary')
  title.textContent='Student dialogue · last 10'
  const rows=document.createElement('ol')
  panel.append(title,rows)
  document.getElementById('hud').append(panel)

  function add(entry,line,context,item){
    const row=document.createElement('li')
    row.dataset.id=entry.id
    const id=document.createElement('strong')
    id.textContent=entry.id
    const who=document.createElement('span')
    who.textContent=entry.archetype+' · '+entry.era
    const why=document.createElement('small')
    if(line.trigger){
      const gear=item&&item!==line.trigger?' for '+item.split(':')[1]:''
      why.textContent='Event · '+line.trigger+gear
    }else{
      const place=line.places.find(p=>context.places.has(p))
      const factors=[place,context.byShop&&shopTopic(line)&&'near shop',line.timeOfDay.includes(context.period)&&context.period,
        line.spiritMin===context.tier&&'tier '+context.tier].filter(Boolean)
      const odds='×'+weight(line,context)+(factors.length?' ('+factors.join(', ')+')':'')
      why.textContent='Ambient '+entry.slot+'/3 · '+odds+' · '+(entry.recent?'oldest available':'fresh')
    }
    row.append(id,who,why)
    rows.prepend(row)
    if(rows.children.length>10)rows.lastChild.remove()
    rows.scrollTop=0
  }
  return {add,clear:()=>rows.replaceChildren()}
}
