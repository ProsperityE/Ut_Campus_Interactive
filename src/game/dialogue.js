import {dialogue, factById, formatLine, matches, outfitTriggers, timeOfDay} from '../data/content.js'
import {note} from './music.js'

const $=id=>document.getElementById(id)
const names={
  'stressed-stem':'Stressed STEM student','grad-student':'Grad student',
  professor:'Professor','band-kid':'Band member','scooter-rider':'Scooter rider',
  'lost-freshman':'Lost freshman',superfan:'Superfan','tour-guide':'Tour guide',
  student:'Student','football-fan':'Football fan',townsperson:'Townsperson'
}
export function speaker(line){
  return names[line.archetype.replace(/-(1969|1883)$/,'')]??'Student'
}

export function cues(g,wave,mission){
  const {mode,boosting,speed}=g.player
  const triggers=new Set()
  if(wave)triggers.add('hookem')
  if(mission)triggers.add(mission)
  if(mode===1)triggers.add(boosting?'ride:scooter-boost':'ride:scooter')
  if(mode===2)triggers.add('ride:bike')
  if(!mode&&speed>7)triggers.add('gallop-near')
  if(g.id!=='1883'&&g.sky.clock.night>.5)triggers.add('tower-lit')
  for(const item of outfitTriggers(g.save.outfit,g.save.blanket,g.id))triggers.add(item)
  return {era:g.id,tier:g.spirit.tier,period:timeOfDay(g.sky.clock.hour),triggers}
}

// One-off events take priority. Ongoing conditions (clothing, riding, etc.)
// get a first reaction but leave room for new local and ambient dialogue.
export function choose(context,overheard,recent){
  const heard=new Set(overheard.map(s=>s.id))
  let pick,best=-Infinity
  for(const line of dialogue){
    if(!matches(line,context))continue
    const trigger=line.trigger
    let score=Math.random()*3+line.spiritMin*.85
    if(line.places.length)score+=5
    if(line.timeOfDay.length)score+=2
    if(trigger==='hookem')score+=120
    else if(trigger?.startsWith('mission-complete:'))score+=75
    else if(trigger==='gallop-near'||trigger==='ride:scooter-boost')score+=45
    else if(trigger)score+=trigger==='bevo-outfit:any'?1:12
    if(recent.includes(line.id))score-=13
    if(heard.has(line.id))score-=20
    if(score>best){pick=line;best=score}
  }
  return pick
}

export function talk(g,student){
  const chat=$('chat'),line=student.line,era=g.id
  const voice=speaker(line),playerName=g.save.outfit.tag
  const text=value=>formatLine(value,playerName)
  const fact=factById(line.factId,era)
  $('speaker').textContent=voice+' · '+(era==='today'?'Today':era)+(line.verified?'':' · Unverified')
  $('quip-text').textContent=text(line.text)
  const answers=$('answers'),response=$('response'),question=$('follow-question')
  const follow=line.followUp
  question.hidden=answers.hidden=!follow
  question.textContent=follow?text(follow.npc):''
  answers.replaceChildren()
  response.hidden=true
  response.textContent=''
  const sources=$('chat-sources')
  sources.replaceChildren()
  for(const url of line.source??[]){
    const link=document.createElement('a')
    link.textContent=new URL(url).hostname.replace(/^www\./,'')+' ↗'
    link.href=url
    link.target='_blank'
    link.rel='noopener noreferrer'
    sources.append(link)
  }
  let entry=g.save.overheard.find(s=>s.id===line.id)
  const fresh=!entry
  if(fresh){
    entry={id:line.id,era,voice,playerName}
    g.save.overheard.unshift(entry)
    g.persist()
    g.spirit.refresh()
    note(550)
  }
  $('chat-credit').textContent=fresh?'Saved to Overheard · +4 Spirit':'Saved to Overheard'
  const leave=$('leave')
  leave.textContent=fact?'See related fact →':'See you around!'
  for(const [index,choice] of (follow?.choices??[]).entries()){
    const button=document.createElement('button')
    button.textContent=text(choice.label)
    button.onclick=()=>{
      response.hidden=false
      response.textContent=text(choice.reply)
      question.hidden=answers.hidden=true
      if(entry.choice==null){
        entry.choice=index
        g.save.bonus+=choice.spirit
        g.persist()
        g.spirit.refresh()
        const delta=choice.spirit
        $('chat-credit').textContent+=' · Reply '+(delta>=0?'+':'')+delta+' Spirit'
      }
      leave.focus()
    }
    answers.append(button)
  }
  leave.onclick=()=>chat.close()
  chat.onclose=()=>{
    student.line=null
    student.silent=g.time+5
    $('quip').hidden=true
    g.action=null
    if(fact&&era===g.id)g.discovery.showFact(fact)
    g.player.setEnabled(!g.paused())
  }
  g.player.setEnabled(false)
  chat.showModal()
}
