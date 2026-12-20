"""Run against the Vite dev server on port 5173, with Python Playwright."""
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium', args=[
        '--no-sandbox', '--enable-unsafe-swiftshader', '--disable-dev-shm-usage'])
    page = browser.new_page(viewport={'width': 1180, 'height': 790})
    errors = []
    page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('response', lambda r: errors.append((r.url,r.status)) if r.status >= 400 else None)
    # The test advances time explicitly so walking students stay in range.
    page.add_init_script("""const raf=requestAnimationFrame
        window.requestAnimationFrame=fn=>raf(t=>{if(fn.name!=='tick')fn(t)})""")

    def load(query):
        page.goto('http://localhost:5173/?debug' + query)
        page.wait_for_function('!!window.campusGame', timeout=100000)

    def js(code):
        return page.evaluate("""async()=>{
            const c=window.campusGame,g=c.hud.game,p=c.player,
                $=id=>document.getElementById(id),
                tick=()=>g.update(g.time+.21,0),
                visit=story=>{const place=g.catalog.places.find(q=>q.story===story)
                    p.teleport(g.catalog.arrival(place));tick();return place},
                pack=await import('/src/data/content.js'),
                chat=await import('/src/game/dialogue.js'),
                closed=()=>new Promise(done=>$('chat').addEventListener('close',done,{once:true})),
                open=id=>chat.talk(g,{line:pack.lineById(id,g.id)}),
                check=(pass,id)=>{if(!pass)throw Error(id)}
            """ + code + "}")

    def close_chat():
        page.click('#leave')
        page.wait_for_function('!document.querySelector("#chat").open')
        page.wait_for_timeout(60)

    load('&welcome')
    assert js("return [pack.featured.length,pack.dialogue.length]") == [48,164]
    page.click('#trivia')
    assert page.locator('#trivia small').inner_text()
    page.click('#play')
    js("visit('mai')")
    page.click('#read-fact')
    assert page.locator('#story-title').inner_text() == 'Main Building & Tower'
    js("""const deck=$('story').querySelector('.fact-deck')
        for(let i=0;i<12&&deck.dataset.fact!=='tower-owl-myth';i++)
          deck.querySelector('[aria-label="Next fact"]').click()
        check(deck.dataset.fact==='tower-owl-myth'&&deck.querySelector('.fact-story').hidden,'myth hook')""")
    page.click('#story .fact-expand')
    assert js("""const f=pack.factById('tower-owl-myth',g.id)
        return $('story').innerText.includes(f.story)&&f.sources.every(url=>
          [...$('story-sources').querySelectorAll('a')].some(a=>a.href===url))""")
    page.keyboard.press('Escape')
    js("""g.save.outfit.tag='TEX';tick()
        check(g.students.near.line.id==='ob-name','outfit trigger')
        const here=chat.cues(g)
        here.places=new Set(['campus-wide'])
        check(chat.choose(here,[],['ob-name']).id!=='ob-name','rotate recent lines')
        open('ob-name')""")
    assert 'TEX!' in page.inner_text('#quip-text')
    close_chat()
    js("""g.students.completed('bell');tick()
        check(g.students.near.line.id==='mc-class','mission trigger')
        const run=(mode,boosting=false,speed=0)=>chat.cues({...g,player:{mode,boosting,speed}}).triggers
        check(run(1,true).has('ride:scooter-boost')&&run(1).has('ride:scooter')&&
          run(2).has('ride:bike')&&run(0,false,12).has('gallop-near'),'movement')
        g.sky.clock.night=1
        check(run(0).has('tower-lit'),'lights')""")
    # Exercise every authored reply, including zero and two-point deltas.
    assert js("""let replies=0
        for(const line of pack.dialogue.filter(l=>l.followUp)){
          for(const [i,choice] of line.followUp.choices.entries()){
            const before=g.spirit.value
            open(line.id)
            const answers=$('answers').children
            check($('follow-question').innerText===line.followUp.npc&&answers[i].innerText===choice.label,line.id)
            answers[i].click()
            check($('response').innerText===choice.reply,line.id)
            check(g.spirit.value===before+(i===0?4+choice.spirit:0),line.id+' Spirit')
            const done=closed()
            $('leave').click()
            await done
            if(line.factId)check($('discovery').querySelector('.fact-deck').dataset.fact===line.factId,line.id+' link')
            replies++
          }
        }
        return replies""") == 43
    js("g.journal.open(3)")
    assert 'TEX!' in page.inner_text('#journal-body')
    page.locator('#journal-body button').filter(has_text='Read fact').first.click()
    assert page.is_visible('#story[open] .fact-story')
    js("$('story').close();$('journal').close()")
    print('Welcome, discovery, myth, triggers, 43 replies, Spirit, linked cards and journal passed.', flush=True)

    js("""c.setEra('1969')
        const stadium=visit('std')
        check(stadium.name==='Memorial Stadium'&&g.students.active.length,'stadium paths')
        g.history.show(stadium)""")
    assert page.inner_text('#story-title') == 'Memorial Stadium'
    page.keyboard.press('Escape')
    js("""const library=visit('lbj')
        check(g.students.near.line.id==='s69-lbj-library','library paths')
        g.history.show(library)""")
    assert 'Under construction' in page.inner_text('#story-built')
    page.keyboard.press('Escape')
    js("open('s69-bevo')")
    assert 'related fact' not in page.inner_text('#leave')
    close_chat()
    js("c.setEra('1883');visit('old')")
    page.keyboard.press('q')
    assert js("tick();return g.students.near.line.id.startsWith('s83-hookem')&&$('hook').innerText.includes('Wave')")
    assert not errors, errors

    load('&unverified=1')
    js("c.setEra('1969');open('s69-jester')")
    assert 'Unverified' in page.inner_text('#speaker')
    close_chat()
    assert js("return $('discovery').querySelector('.fact-deck').dataset.fact==='jester-big'")
    # Saved review content must stay hidden when the flag is removed.
    load('')
    js("g.journal.open(3)")
    journal = page.inner_text('#journal-body')
    assert 'Biggest dorm' not in journal and 'TEX!' in journal
    assert not errors, errors
    print('Period reactions, Memorial Stadium, saved progress and review mode passed. No browser errors.')
    browser.close()
