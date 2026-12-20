import {factFor,factById,placeForFact,lineById,formatLine} from '../data/content.js'
import {tiers} from './spirit.js'
import {eraName,placeId,cardFor} from './discovery.js'
import {stars} from '../data/stars.js'
import {missions} from '../data/missions.js'
import {awards,blankets} from '../data/rewards.js'
import {activities} from '../data/activities.js'
import {nextGoal} from './goals.js'
import './journal.css'

const $=id=>document.getElementById(id)
const tabs=['Traditions restored','Field notes','Stars','Overheard','Activities','Rewards']
function element(tag,text,parent){
  const el=document.createElement(tag)
  el.textContent=text
  parent.append(el)
  return el
}
export function journal(g,defaults){
  const dialog=$('journal'),list=$('journal-body'),nav=$('journal-tabs')
  const discover=g.discovery,eras=Object.keys(discover.all)
  const goal=nextGoal(g)
  let page=0,last=-1
  function unlocked(era,p){return discover.visited(era).includes(placeId(p))}
  function metrics(){
    const s=g.save,records=Object.values(s.records)
    const stories=new Set()
    for(const id of eras){
      const seen=new Set(discover.visited(id))
      for(const p of discover.all[id])if(p.story&&seen.has(placeId(p)))stories.add(p.story)
    }
    const count=(...names)=>names.filter(n=>s.stamps[n]).length
    return {
      places:eras.reduce((n,id)=>n+discover.visited(id).length,0),
      founding:discover.visited('1883').length,
      stars:s.stars.length,shared:s.stars.filter(id=>id.startsWith('all-')).length,
      eras:s.eras.length,stories:stories.size,
      missions:records.length,gold:records.filter(r=>r.medal==='Gold').length,
      delivery:Number(!!s.records.parcel),
      stamps:Object.keys(s.stamps).length,sports:count('gre','std'),
      water:count('pond','fountain'),rides:s.rides.length
    }
  }
  function check(){
    const s=g.save
    let dirty=false
    if(!s.eras.includes(g.id)){s.eras.push(g.id);dirty=true}
    if(g.player.speed>1&&g.player.mode&&!s.rides.includes(g.player.mode)){
      s.rides.push(g.player.mode)
      dirty=true
    }
    const values=metrics()
    for(const [name,,key,n] of awards){
      if(s.awards.includes(name)||values[key]<n)continue
      s.awards.push(name)
      const prize=blankets.find(b=>b[2]===s.awards.length)
      g.notify('Achievement · '+name+(prize?' · '+prize[0]+' blanket unlocked':''))
      dirty=true
    }
    if(dirty)g.persist()
    return values
  }
  function row(title,detail,label,fn){
    const el=element('div','',list)
    el.className='entry'
    const left=element('div','',el)
    element('strong',title,left)
    if(detail)element('p',detail,left)
    if(label){
      const button=element('button',label,el)
      button.onclick=fn
      button.disabled=!fn
    }
    return el
  }
  function render(i){
    page=i
    const s=g.save,stats=check()
    g.spirit.refresh()
    const {tier,value}=g.spirit
    $('percent').textContent='Campus Spirit · Tier '+tier+' · '+value+(tiers[tier]?' / '+tiers[tier][0]:' ★')
    $('journal-meter').value=tiers[tier]?value/tiers[tier][0]:1
    const tally=(count,label)=>count+' '+label+(count===1?'':'s')
    $('journal-tally').textContent=[tally(stats.places,'place'),tally(stats.stars,'star'),tally(stats.missions,'medal'),
      tally(stats.stamps,'stamp'),tally(s.awards.length,'award')].join(' · ')
    dialog.querySelector('.journal-foot span').textContent=g.volatile?'Saved for this visit only':'Saved on this device'
    for(const [j,b] of [...nav.children].entries())b.setAttribute('aria-pressed',i===j)
    list.replaceChildren()
    list.scrollTop=0
    if(i===0){
      element('h3','Restore campus spirit',list)
      row('Every first counts','+20 per mission · +6 per landmark stamp · +4 per conversation · +3 per star · +2 per discovery or cheer in a new area.')
      for(const m of missions){
        const r=s.records[m.id]
        row((r?'✓ ':'')+m.name,(m.id==='lights'?'1969 / Today':eraName(m.era))+' · '+(r?r.medal+' in '+r.seconds.toFixed(1)+' s · '+m.reward:m.reward+' · +20 Spirit'),
          r?'Retry':'Details',()=>{dialog.close();g.missions.open(m)})
      }
      element('h3','Campus changes',list)
      for(const [min,name,detail] of tiers)row((value>=min?'✓ ':min+' · ')+name,detail,
        value>=min?'Visit':null,value>=min?()=>{
          dialog.close()
          g.travel(min===160?{x:-5,z:68,yaw:.09}:{x:-12,z:127,yaw:.09})
        }:null)
      element('p','In 1883, look for bunting, a gathering on the hill, picnic tables and fireworks.',list)
    }else if(i===1){
      if(!stats.places)row('Your first stop awaits','Approach a building, visit the pond or find the Battle Oaks. A discovery unlocks a fact.')
      for(const era of [g.id,...eras.filter(id=>id!==g.id)]){
        const found=discover.all[era].filter(p=>unlocked(era,p))
        element('h3',eraName(era)+' · '+found.length+' / '+discover.all[era].length,list)
        for(const p of found){
          const card=cardFor(p)
          const fact=factFor(p.story,era)
          const detail=fact?.hook??card.desc
          row(p.name,detail,'Read',()=>g.history.show(p,era))
        }
      }
    }else if(i===2){
      row('Star gear','Five stars unlock a sunset blanket. Every star gives 3 Spirit.')
      row(stats.stars+' of 60 stars',stats.stars<30?'Find '+(30-stats.stars)+' more to unlock map hints.':'Map hints are available. Look inside the dotted circles.')
      for(const era of [...eras,'all']){
        const items=stars.filter(t=>t.era===era)
        const found=items.filter(t=>s.stars.includes(t.id))
        const group=row(era==='all'?'Shared across eras':eraName(era),found.length+' / '+items.length)
        const band=element('div','',group.firstChild)
        band.className='constellation'
        for(const item of items)element('span',s.stars.includes(item.id)?'★':'☆',band)
      }
    }else if(i===3){
      row('Things you hear on campus','Gain 4 Spirit per new conversation. Your first reply can earn up to 2 more.')
      for(const entry of s.overheard){
        const line=lineById(entry.id,entry.era)
        if(!line)continue
        const fact=factById(line.factId,entry.era)
        const reply=line.followUp?.choices[entry.choice]?.reply
        const get=text=>formatLine(text,entry.playerName)
        const place=fact&&placeForFact({places:discover.all[entry.era]},fact,entry.era)
        row(get(line.text),eraName(entry.era)+' · '+entry.voice+(reply?' — '+get(reply):''),
          place?'Read fact':null,place?()=>g.history.show(place,entry.era,fact.id):null)
      }
    }else if(i===4){
      for(const era of eras){
        row(eraName(era)+(s.eras.includes(era)?' · Visited':' · Unexplored'),
          discover.visited(era).length+' / '+discover.all[era].length+' places',era===g.id?'Here':'Visit',
          era===g.id?null:()=>{dialog.close();g.changeEra(era)})
      }
      element('h3','Landmark stamps · '+stats.stamps+' / '+Object.keys(activities).length,list)
      for(const [key,[name]] of Object.entries(activities)){
        const site=g.activities.sites.find(a=>a.place.story===key)
        const place=site?.place??eras.flatMap(id=>discover.all[id]).find(p=>p.story===key)
        const pin=site&&!g.missions.current
        row((s.stamps[key]?'✓ ':'')+name,place?.name,pin?'Pin':null,pin?()=>{
          g.setTarget({x:site.x,z:site.z,name})
          dialog.close()
        }:null)
      }
    }else{
      element('h3','Bevo’s blankets',list)
      blankets.forEach(([name,color,threshold],id)=>{
        const equipped=s.blanket===id,ready=id===4?s.stars.length>=5:s.awards.length>=threshold
        const item=row(name,ready?'Unlocked':id===4?'5 stars':threshold+' achievements',equipped?'Wearing':ready?'Wear':'Locked',
          ready&&!equipped?()=>{
            s.blanket=id
            g.player.setBlanket(color)
            g.students.outfitChanged()
            g.persist()
            g.redraw(0)
            render(5)
          }:null)
        item.style.borderLeft='7px solid #'+color.toString(16).padStart(6,'0')
      })
      element('h3','Achievements · '+s.awards.length+' / '+awards.length,list)
      for(const [name,task,key,total] of awards){
        row((s.awards.includes(name)?'✓ ':'')+name,task+' · '+Math.min(total,stats[key])+'/'+total)
      }
    }
  }
  for(const [i,name] of tabs.entries())element('button',name,nav).onclick=()=>render(i)
  function open(tab=page){
    g.player.setEnabled(false)
    $('reset-progress').textContent='Reset progress'
    render(tab)
    dialog.showModal()
  }
  $('open-journal').onclick=()=>open()
  $('reset-progress').onclick=()=>{
    $('reset-confirm').showModal()
  }
  $('do-reset').onclick=()=>{
    $('reset-confirm').close()
    g.missions.cancel()
    g.save=defaults()
    g.spirit.reset()
    g.wardrobe.apply()
    g.students.sync(true)
    g.discovery.reset()
    g.stars.sync()
    g.persist()
    last=-1
    $('notices').replaceChildren()
    render(0)
  }
  dialog.querySelector('.close').onclick=()=>dialog.close()
  dialog.onclose=()=>g.player.setEnabled(!g.paused())
  g.player.setBlanket(blankets[g.save.blanket]?.[1]??blankets[0][1])
  return {open,check,update(){
    if(!g.save.eras.includes(g.id)||g.time-last>.38){last=g.time;check()}
    goal()
  }}
}
