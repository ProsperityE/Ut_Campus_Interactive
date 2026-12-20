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
    def shot(name):
        if len(sys.argv)>2 and name[:2] not in sys.argv[2:]: return
        pg.wait_for_timeout(600)
        pg.screenshot(path=str(out/(name+'.jpg')),quality=92)
        print(name,flush=True)
    if step==1:
        key('q')
        assert js("return g.spirit.value>=2")
        js("g.save.stamps.gre=true;go(-4,48)")
        assert js("return g.spirit.tier>=1")
        for i,value in enumerate([40,90,160]):
            assert js(f"g.save.bonus={value};go(-10,120);return g.spirit.tier")==i+2
        js("go(-6,68);g.spirit.celebrate();c.render(.1)")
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
            assert js("return g.students.near.wave>g.time")
            key('e')
            assert pg.is_visible('#chat')
            click('#joke' if era=='today' else '#ask')
            assert pg.is_visible('#response')
            click('#leave')
            pg.wait_for_timeout(120)
        assert js("return g.save.overheard.length===3&&g.students.active.length<=24")
        key('j')
        click('#journal-tabs button:nth-child(4)')
        assert pg.locator('#journal-body .entry').count()==4
    if step==6:
        trivia=pg.inner_text('#trivia')
        assert 'spinach' in trivia
        click('#trivia')
        assert pg.inner_text('#trivia')!=trivia
        click('#play')
        js('go(-4,48)')
        assert 'pixel' in pg.inner_text('#discovery')
        click('#read-fact')
        assert pg.is_visible('#story[open]')
        key('Escape')
        pg.wait_for_timeout(160)
        click('#try-fact')
        assert 'Tower' in pg.inner_text('#challenge')
        key('Escape')
        js("go(-15,176);go(-4,48)")
        assert 'blinds' in pg.inner_text('#discovery')
    # More cases
    pg.wait_for_timeout(100)
    assert not err,err
    print('Step',step,'passed without console, script or HTTP errors.')
    browser.close()
