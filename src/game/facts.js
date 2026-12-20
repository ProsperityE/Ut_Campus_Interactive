import {factsFor,placeForFact} from '../data/content.js'
import {HISTORY,siteCard} from '../data/history.js'
import {missions} from '../data/missions.js'
import './facts.css'

// A timeline can exist without pack entries and vice versa (e.g. The Drag).
export function archiveFor(place){
  return HISTORY[place.story]??(place.building?siteCard(place.building):{
    name:place.name,desc:'',moments:[],sources:[]
  })
}
export function factType(fact){
  const label=fact.type==='myth-vs-truth'?'Myth vs. truth':fact.type.replaceAll('-',' ')
  if(!fact.verified)return 'Unverified · '+label
  if(['tower-8am','tower-bells'].includes(fact.id))return '2018 archive · '+label
  if(fact.id==='tower-restoration')return 'UT News archive · '+label
  return label
}

// Use the submitted call to action as written. Keep effects in the current era.
function tryIt(g,fact,era){
  if(era!==g.id||g.missions.current)return
  if(fact.id==='tower-lighting')return ()=>g.missions.open(missions.find(m=>m.id==='lights'))
  if(fact.id==='hook-em-origin')return ()=>g.spirit.salute()
  if(fact.id==='tower-owl-myth')return ()=>g.photo.open()
  const pin=(name,x,z)=>()=>g.setTarget({name,x,z})
  if(fact.id==='town-cow-fence')return pin('Hilltop fence',29,94)
  if(fact.id==='stadium-memorial'&&era==='today')return pin('Northwest plaza',548,132)
  if(fact.id==='white-squirrels')return pin('White squirrel · Main Mall',-29,110)
  if(fact.id==='cornerstone-1882'&&era!=='1883')return pin('1882 cornerstone',-18,46)
  const place=placeForFact(g.catalog,fact,era)
  if(place&&place.x!=null)return ()=>{
    if(fact.id==='tower-8am')g.sky.setHour(8)
    g.setTarget(g.catalog.destination(place))
  }
}

// The discovery card and the history sidebar share the same deck and reveal.
export function factDeck(host,game,place,era,{selected,expanded=false,change}={}){
  const facts=place.future?[]:factsFor(place.story,era)
  host.replaceChildren()
  host.hidden=!facts.length
  if(!facts.length){
    delete host.dataset.fact
    delete host.dataset.type
    return
  }
  function button(label,fn){
    const b=document.createElement('button')
    b.type='button'
    b.textContent=label
    b.onclick=fn
    return b
  }
  let index=Math.max(0,facts.findIndex(f=>f.id===selected))
  function draw(open){
    const fact=facts[index],myth=fact.type==='myth-vs-truth'
    host.dataset.fact=fact.id
    host.dataset.type=fact.type
    host.replaceChildren()
    const nav=document.createElement('div')
    nav.className='fact-nav'
    const type=document.createElement('span')
    type.textContent=factType(fact)
    nav.append(type)
    if(facts.length>1){
      for(const step of [-1,1]){
        const arrow=button(step===1?'›':'‹',()=>{
          index=(index+step+facts.length)%facts.length
          draw(false)
          host.querySelectorAll('.fact-nav button')[step===1?1:0].focus({preventScroll:true})
        })
        arrow.setAttribute('aria-label',step===1?'Next fact':'Previous fact')
        nav.append(arrow)
        if(step===-1)nav.append((index+1)+' / '+facts.length)
      }
    }
    const hook=document.createElement('strong')
    hook.textContent=fact.hook
    const content=document.createElement('div')
    content.className='fact-story'
    const body=document.createElement('p')
    body.textContent=fact.story
    content.append(body)
    // The current veterans' plaza was dedicated in 2009.
    if(fact.tryIt&&!(fact.id==='stadium-memorial'&&era==='1969')){
      const run=tryIt(game,fact,era)
      const action=run?button(fact.tryIt,()=>{
        for(const id of ['story','atlas','journal'])document.getElementById(id).close()
        run()
      }):document.createElement('span')
      action.textContent=fact.tryIt
      action.className='try-fact'
      content.append(action)
    }
    const toggle=button('',()=>reveal(content.hidden))
    toggle.className='fact-expand'
    function reveal(show){
      toggle.setAttribute('aria-expanded',show)
      toggle.textContent=show?'Show less':myth?'Reveal the truth':'Tell me more'
      content.hidden=!show
      change?.(fact,show)
    }
    host.append(nav,hook,content,toggle)
    reveal(open)
  }
  draw(expanded)
}
