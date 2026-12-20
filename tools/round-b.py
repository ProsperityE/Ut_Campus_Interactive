"""Run a Round B browser check by step number with Vite on port 5173."""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

step=int(sys.argv[1])
out=Path('screenshots/round-b')
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=[
        '--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
    pg=browser.new_page(viewport={'width':1360 if step>=7 else 950,'height':860 if step>=7 else 660})
    err=[]
    pg.on('console',lambda m: err.append(m.text) if m.type=='error' else None)
    pg.on('pageerror',lambda e: (print(e,flush=True),err.append(str(e))))
    pg.on('response',lambda r:err.append((r.url,r.status)) if r.status>=400 else None)
    pg.add_init_script("""const raf=requestAnimationFrame
        window.requestAnimationFrame=fn=>raf(t=>{if(fn.name!=='tick')fn(t)})""")
    pg.goto('http://localhost:5173/?debug'+('&welcome' if step in (4,6,7) else ''))
    pg.wait_for_function('!!window.campusGame',timeout=100000)
    pg.set_default_timeout(12000)
    def js(code):
        return pg.evaluate("""()=>{const c=window.campusGame,g=c.hud.game,p=c.player,
            go=(x,z,yaw=0)=>{p.teleport({x,z,yaw});c.render(.22,0)}
            """+code+"}")
    key=pg.keyboard.press
    click=pg.click
    def selected(*ids):
        return len(sys.argv)==2 or any(f'{i:02d}' in sys.argv[2:] for i in ids)
    def shot(name):
        if len(sys.argv)>2 and name[:2] not in sys.argv[2:]: return
        pg.wait_for_timeout(600)
        pg.screenshot(path=str(out/(name+'.jpg')),quality=92)
        print(name,flush=True)
    def tower_fact():
        js("""const deck=document.querySelector('#discovery .fact-deck')
              for(let i=0;i<15&&deck.dataset.fact!=='tower-lighting';i++)
                  deck.querySelector('[aria-label="Next fact"]').click()
              deck.querySelector('.fact-expand').click()""")
        assert not pg.is_visible('#story[open]')
        assert pg.is_visible('#discovery .try-fact')
    if step==1:
        key('q')
        assert js("return g.spirit.value>=2")
        js("g.save.stamps.gre=true;go(-4,48)")
        assert js("return g.spirit.tier>=1")
        for i,value in enumerate([40,90,160]):
            assert js(f"g.save.bonus={value};go(-10,120);return g.spirit.tier")==i+2
        js("go(-6,68);g.spirit.showLights('1',true);c.render(.1)")
        key('j')
        assert 'spirit' in pg.inner_text('#journal').lower()
        click('#journal-tabs button:nth-child(4)')
        assert 'Things you hear' in pg.inner_text('#journal-body')
        click('#reset-progress')
        click('#do-reset')
        assert js("return g.spirit.value===0")
    if step==2:
        def start(id):
            js("return g.missions.start(g.missions.list().find(m=>m.id==='"+id+"'))")
        start('lights')
        js("""for(let n=0;n<3;n++){
            const plan=document.querySelector('#blueprint'),switches=document.querySelector('#switches')
            const first=plan.firstChild
            for(let i=plan.children.length-1;i>=0 && plan.firstChild===first;i--){
                if(switches.children[i].getAttribute('aria-pressed')!==plan.children[i].getAttribute('aria-pressed'))switches.children[i].click()
            }
        }""")
        assert js("return !!g.save.records.lights&&c.data.illumination==='1'")
        for mission in ['hex','gone','bell']:
            start(mission)
            js("""for(let j=0;j<16&&g.missions.current;j++){
              const {x,z}=g.missions.target
              p.teleport({x,z,yaw:0})
              g.time+=2
              g.spirit.salute()
              for(let k=0;k<100&&g.missions.target?.x===x;k++)g.missions.update(.1)
            }""")
            assert js("return !!g.save.records."+mission),mission
        js("document.querySelector('#challenge').close();c.setEra('1883')")
        start('opening')
        js("""for(const label of ['September 15','West wing','221 students']){
           const {x,z}=g.missions.target;p.teleport({x,z,yaw:0});g.missions.update(.1)
           Array.from(document.querySelectorAll('#typeset button')).find(b=>b.textContent===label).click()
        }""")
        assert js("g.missions.update(130);return !g.missions.current&&document.querySelector('#challenge').open")
        js("document.querySelector('#challenge').close()")
        start('parcel')
        assert js("""for(let j=0;j<16&&g.missions.current;j++){
          const {x,z,era}=g.missions.target
          if(g.id!==era)c.setEra(era)
          p.teleport({x,z,yaw:0});g.missions.update(.05);g.action?.()
        }return !!g.save.records.parcel""")
    if step==3:
        for site,needle in [('std','downs'),('gre','aim'),('pond','sliders'),('pac','gold line')]:
            js("g.activities.play(g.activities.sites.find(s=>s.place.story==='"+site+"'))")
            assert needle.lower() in pg.inner_text('#arcade-status').lower()
            pg.wait_for_timeout(250)
            if site=='gre':
                for i in range(3):
                    key('Space')
                    key('Space')
                    pg.wait_for_timeout(1030)
                assert 'Try again' in pg.inner_text('#arcade-input')
                click('#arcade-input button:first-child')
            else:
                key('ArrowRight')
                key('ArrowUp')
            key('Escape')
            pg.wait_for_timeout(100)
    if step==4:
        click('#intro-wardrobe')
        click('#random')
        click('[data-item=hat1]')
        click('[data-item=wrap2]')
        click('[data-item=trail1]')
        assert pg.is_disabled('[data-item=hat3]')
        pg.fill('#patch-text','sh1t')
        assert pg.is_disabled('#wear')
        pg.fill('#patch-text','Hook em')
        pg.fill('#name-tag','Pickles')
        click('#wear')
        assert js("return JSON.parse(localStorage.getItem('bevo.campus.progress.v1')).outfit.tag==='PICKLES'")
        click('#play')
        js('g.save.records.gone={medal:"Gold",seconds:61}')
        click('#pause')
        click('#pause-wardrobe')
        click('[data-item=hat3]')
        click('#wear')
        click('#resume')
        js("c.render(.1)")
        key('p')
        assert js("return g.save.outfit.hat===3&&document.querySelector('#photo').open")
    if step==5:
        for era in ['today','1969','1883']:
            assert js("""if(g.id!=='"""+era+"""')c.setEra('"""+era+"""')
                c.render(1.3)
                for(const npc of g.students.active){
                    p.teleport({x:npc.x,z:npc.z+3,yaw:0})
                    g.update(g.time+.2,0)
                    if(!g.action||!document.querySelector('#action span').textContent.includes('Chat'))continue
                    return true
                }"""),era
            key('q')
            assert js("g.update(g.time+.05,0);return g.students.near.line.trigger==='hookem'")
            key('e')
            assert pg.is_visible('#chat')
            assert js("return document.querySelector('#quip-text').textContent===g.students.near.line.text")
            click('#leave')
            pg.wait_for_timeout(120)
        assert js("return g.save.overheard.length===3&&g.students.active.length<=24")
        key('j')
        click('#journal-tabs button:nth-child(4)')
        assert pg.locator('#journal-body .entry').count()==4
    if step==6:
        assert pg.get_attribute('#trivia','aria-expanded')=='false'
        click('#trivia')
        assert pg.get_attribute('#trivia','aria-expanded')=='true'
        assert pg.inner_text('#trivia small')
        click('#play')
        js('go(-4,48)')
        assert 'cornerstone' in pg.inner_text('#discovery')
        click('#read-fact')
        assert pg.is_visible('#story[open]')
        key('Escape')
        pg.wait_for_timeout(160)
        tower_fact()
        click('#discovery .try-fact')
        assert 'Tower' in pg.inner_text('#challenge')
        key('Escape')
        js("go(-15,176);go(-4,48)")
        assert '56 bells' in pg.inner_text('#discovery')
    if step==7:
        def esc():
            key('Escape')
            pg.wait_for_timeout(150)
        def move(x,z,yaw=0):
            js(f"go({x},{z},{yaw});c.render(.18,0)")
        def start(id):
            js("return g.missions.start(g.missions.list().find(m=>m.id==='"+id+"'))")
        def close_run():
            js("g.missions.cancel();document.querySelector('#challenge').close()")
        def spirit(n):
            js(f"g.save.bonus=Math.max(0,{n}-(g.spirit.value-g.save.bonus));g.spirit.refresh()")
        def era(e):
            js("c.setEra('"+e+"');c.render(.25)")
        def clear():
            js("document.querySelector('#notices').replaceChildren()")
        pg.wait_for_timeout(500)
        shot('01-welcome')
        click('#intro-wardrobe')
        click('#turn')
        for option in ['blanket5','style2','wrap1','tips2','hat1','trail1']:
            click('[data-item='+option+']')
        pg.fill('#patch-text','GO TIME')
        pg.fill('#name-tag','Pickles')
        shot('02-wardrobe')
        click('#wear')
        click('#play')
        js("c.render(.3)")
        clear()
        shot('03-spirit')
        if selected(4):
            key('j')
            shot('04-journal')
            esc()
        if selected(5,6,7,8,9):
            move(-4,48)
            clear()
            tower_fact()
            shot('05-fact')
            click('#discovery .try-fact')
            shot('06-briefing')
            click('#challenge .primary')
            pg.wait_for_function("document.getElementById('offices').open")
            js("""const panel=document.querySelector('#switches'),first=panel.firstChild
                for(let i=14;i>=0&&first===panel.firstChild;i--) {
                    if(panel.children[i].getAttribute('aria-pressed')!==document.querySelector('#blueprint').children[i].getAttribute('aria-pressed'))panel.children[i].click()
                }""")
            shot('07-windows')
            js("""for(let n=0;n<2;n++){
                const plan=document.querySelector('#blueprint'),switches=document.querySelector('#switches')
                const first=plan.firstChild
                for(let i=plan.children.length-1;i>=0 && plan.firstChild===first;i--){
                    if(switches.children[i].getAttribute('aria-pressed')!==plan.children[i].getAttribute('aria-pressed'))switches.children[i].click()
                }
            }""")
            js('c.render(.2);c.render(.2)')
            clear()
            shot('08-number')
            move(-6,68)
            key('e')
            shot('09-controls')
            if pg.is_visible('#challenge'): esc()
        if selected(10,11):
            start('hex')
            # The group can hear Q here even though Bevo is outside the flag ring.
            move(-11,196,.1)
            key('q')
            js("g.missions.update(.2)")
            assert js("return g.missions.current.i===2")
            move(-18,158,.05)
            js("g.missions.update(8);c.render(.4,0)")
            clear()
            shot('10-candle')
            for x,z in [(-20,143),(-16,107)]:
                js('c.render(1.35,0)')
                move(x,z)
                key('q')
                js("c.render(.12,0)")
            move(-5,65)
            js("c.render(.46,0)")
            clear()
            assert js("return !!g.save.records.hex&&!g.missions.current && Math.abs(p.position.z-65)<2")
            shot('11-rally')
            js('c.render(16,0)')
            close_run()
        if selected(12):
            start('gone')
            move(-12,185)
            js('g.missions.update(.2)')
            move(-20,143)
            js("for(let i=0;i<90;i++)g.missions.update(.1);c.render(.1,0)")
            clear()
            shot('12-herd')
            close_run()
        js("c.sky.setHour(11)")
        if selected(13,14):
            start('bell')
            move(190,303,.09)
            clear()
            shot('13-crosswalk')
            move(191,286)
            move(202,171,.09)
            clear()
            shot('14-crowds')
            close_run()
        if selected(15,16):
            spirit(42)
            move(-11,115,.18)
            clear()
            shot('15-band')
            spirit(93)
            move(-10,164,1.28)
            clear()
            shot('16-tailgate')
        spirit(165)
        if selected(17):
            move(-5,67,.1)
            key('e')
            click('#challenge button:nth-child(2)')
            pg.wait_for_timeout(120)
            js("c.render(.33,0);c.render(.35,0)")
            assert js("return c.data.illumination==='29'")
            clear()
            shot('17-fireworks')
            js("c.sky.setHour(11);c.render(16,0)")
        if selected(18,19,20,21):
            move(-14,174,.1)
            for site,name in [('std','18-stadium'),('gre','19-gregory'),('pac','20-rhythm'),('pond','21-rescue')]:
                js("g.activities.play(g.activities.sites.find(s=>s.place.story==='"+site+"'))")
                if site=='pac':pg.wait_for_timeout(1060)
                if site=='std':pg.wait_for_timeout(1000)
                if site=='pond':key('ArrowUp')
                shot(name)
                esc()
        if selected(22,23,24,25):
            move(209,68)
            js("""for(const npc of g.students.active){
                p.teleport({x:npc.x,z:npc.z+5,yaw:0})
                g.update(g.time+.05,0)
                if(g.students.near&&document.querySelector('#action span').textContent.includes('Chat'))break
            }c.render(.05,0)""")
            clear()
            shot('22-students')
            pg.evaluate("""async()=>{
                const {talk}=await import('/src/game/dialogue.js')
                const {lineById}=await import('/src/data/content.js')
                talk(window.campusGame.hud.game,{line:lineById('t-squirrel-omen','today')})
            }""")
            shot('23-choice')
            click('#answers button:first-child')
            shot('24-chat')
            click('#leave')
            key('j')
            click('#journal-tabs button:nth-child(4)')
            shot('25-overheard')
            esc()
        if selected(26,27):
            click('#pause')
            click('#pause-wardrobe')
            click('#turn')
            click('[data-item=hat5]')
            shot('26-outfit')
            click('#wear')
            click('#resume')
            move(-14,174)
            key('p')
            pg.mouse.move(1080,410)
            pg.mouse.down()
            pg.mouse.move(666,437)
            pg.mouse.up()
            js("document.querySelector('#photo-view').dispatchEvent(new WheelEvent('wheel',{deltaY:-300}))")
            shot('27-photo')
            esc()
        if selected(33,34):
            move(204,159,.09)
            js("""g.spirit.salute()
                for(const a of document.querySelector('#salute').getAnimations()){
                    a.pause();a.currentTime=490
                }
                c.render(.15,0)""")
            clear()
            shot('33-cheer')
            js("document.querySelector('#salute').getAnimations().forEach(a=>a.finish())")
            pg.keyboard.down('Shift')
            pg.keyboard.down('w')
            # Let the main clock advance with the particle system.
            assert js("for(let i=0;i<10;i++)c.render(.055,0);return p.speed>7&&g.save.outfit.trail===1")
            pg.keyboard.up('w')
            pg.keyboard.up('Shift')
            clear()
            shot('34-trail')
        if selected(28):
            era('1969')
            move(-55,42,1.77)
            clear()
            shot('28-1969')
        if selected(29,30,31,32,35):
            era('1883')
            move(-13,155,.1)
            clear()
            shot('29-hill')
            start('opening')
            move(-14,173,0)
            clear()
            shot('30-typeset')
            close_run()
            start('parcel')
            move(-174,-138,3.1)
            move(-171,32,1.73)
            clear()
            shot('31-letter')
            js("g.interact();c.render(.1,0)")
            assert js("return g.missions.target.era==='today'")
            shot('35-handoff')
            js("g.missions.update(122)")
            shot('32-retry')
    # More cases
    pg.wait_for_timeout(100)
    assert not err,err
    print('Step',step,'passed without console, script or HTTP errors.')
    browser.close()
