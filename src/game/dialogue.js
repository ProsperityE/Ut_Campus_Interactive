import {factById,formatLine} from '../data/content.js'
import {note} from './music.js'

const $=id=>document.getElementById(id)
const names={
  'stressed-stem':'Stressed STEM student','grad-student':'Grad student',
  professor:'Professor','band-kid':'Band member','scooter-rider':'Scooter rider',
  'lost-freshman':'Lost freshman',superfan:'Superfan','tour-guide':'Tour guide',
  student:'Student','football-fan':'Football fan',townsperson:'Townsperson'
}
export function speaker(line,archetype=line.archetype){
  return names[archetype.replace(/-(1969|1883)$/,'')]??'Student'
}

export function talk(g,student){
  const chat=$('chat'),line=student.line,era=g.id
  const voice=speaker(line,student.voice?.archetype),playerName=g.save.outfit.tag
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
    $('quip').hidden=true
    g.action=null
    if(fact&&era===g.id)g.discovery.showFact(fact)
    g.player.setEnabled(!g.paused())
  }
  g.player.setEnabled(false)
  chat.showModal()
}
