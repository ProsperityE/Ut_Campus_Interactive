"""Run a Round A browser check by step number with Vite on port 5173."""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

step=int(sys.argv[1])
out=Path('screenshots/round-a')
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=[
        '--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
    pg=browser.new_page(viewport={'width':1360 if step==10 else 950,'height':860 if step==10 else 660})
    err=[]
    pg.on('console',lambda m: err.append(m.text) if m.type=='error' else None)
    pg.on('pageerror',lambda e: (print(e,flush=True),err.append(str(e))))
    pg.on('response',lambda r:err.append((r.url,r.status)) if r.status>=400 else None)
    pg.add_init_script("""const raf=requestAnimationFrame
        window.requestAnimationFrame=fn=>raf(t=>{if(fn.name!=='tick')fn(t)})""")
    pg.goto('http://localhost:5173/?debug'+('&welcome' if step>=9 else ''))
    pg.wait_for_function('!!window.campusGame',timeout=100000)
    pg.set_default_timeout(12000)
    def js(code):
        return pg.evaluate("""()=>{const c=window.campusGame,g=c.hud.game,p=c.player,
            go=(x,z,yaw=0)=>{p.teleport({x,z,yaw});c.render(.22,0)}
            """+code+"}")
    key=pg.keyboard.press
    click=pg.click
    def shot(name):
        pg.wait_for_timeout(450)
        pg.screenshot(path=str(out/(name+'.jpg')),quality=92)
        print(name,flush=True)
    if step==1:
        js("go(-4,48)")
        assert pg.is_visible('#discovery') and pg.is_visible('#discovery b')
        assert js("return !g.paused() && g.discovery.visited('today').length>0")
        key('e')
        assert pg.is_visible('#story[open]')
        click('#story-more summary')
        assert '1966' in pg.inner_text('#story-more')
        key('Escape')
        pg.wait_for_timeout(100)
        js("g.update(g.time+9)")
        assert not pg.is_visible('#discovery')
    if step==2:
        key('2')
        assert js("p.update(.03,1);return p.mode===1")
        pg.keyboard.down('w')
        pg.keyboard.down('Shift')
        assert js("for(let i=0;i<12;i++)p.update(.05,i*.05);return p.energy<1&&p.speed>13")
        pg.keyboard.up('Shift')
        pg.keyboard.up('w')
        key('Tab')
        assert js("return p.mode===2")
        js("c.setEra('1969');p.setMode(0);go(-14,169)")
        key('e')
        assert js("return p.mode===2&&!p.setMode(1)")
        assert js("c.setEra('1883');return !p.mode&&!p.setMode(2)")
    if step==3:
        key('m')
        js("g.missions.open(g.missions.list()[0])")
        click('#challenge .primary')
        pg.wait_for_function("!!campusGame.hud.game.missions.current")
        js("const r=g.missions;for(const a of r.current.m.stops.slice(1)){p.teleport({...a,yaw:0});g.update(g.time+.1,4)}")
        assert 'Gold' in pg.inner_text('#challenge h2')
        click('#challenge .primary')
        pg.wait_for_function("!!campusGame.hud.game.missions.current")
        js("g.update(g.time+1,100)")
        assert 'Time’s up' in pg.inner_text('#challenge h2')
        key('Escape')
        pg.wait_for_timeout(150)
        js("c.setEra('1883');g.missions.open(g.missions.list().at(-1))")
        click('#challenge .primary')
        pg.wait_for_function("!!campusGame.hud.game.missions.current")
        assert js("go(-171,31);return g.missions.target.era==='today'")
        assert js("c.setEra('today');go(-64,47);go(-5,58);return !!g.save.records.time")
    if step==4:
        assert js("return g.stars.active.length===32")
        key('w')
        js("go(-21,199);c.render(.1)")
        assert js("return g.save.stars.length===1")
        js("for(const s of g.stars.active.slice(0,29)){p.teleport({...s,yaw:0});g.update(g.time+.1)}")
        assert '30/60' in pg.inner_text('#star-score')
        key('m')
        assert pg.is_visible('#atlas')
    if step==5:
        js("""window.visit=code=>{const s=g.activities.sites.find(s=>s.place.story===code);go(s.x,s.z);return s}
            visit('mai')""")
        key('e')
        assert pg.is_visible('#lookout')
        key('ArrowLeft')
        key('Escape')
        pg.wait_for_timeout(80)
        for name in ['pond','fountain','std','gre','unb','wel']:
            js(f"visit('{name}')")
            key('e')
            if name in ['pond','fountain']:
                assert js(f"return g.save.stamps.{name}")
            else:
                assert pg.is_visible('#arcade')
                click('#arcade-input button:first-child')
                key('Escape')
                pg.wait_for_timeout(80)
    if step==6:
        key('m')
        assert pg.locator('#map-layers button').count()==5
        def layer(name):
            return pg.locator(f'#map-layers button[value="{name}"]')
        assert layer('hints').is_disabled()
        for name in ['landmarks','names','missions']:
            layer(name).click()
            assert layer(name).get_attribute('aria-pressed')=='false'
        pg.fill('#query','Gregory Gym')
        pg.locator('#results button').first.click()
        assert pg.is_enabled('#teleport') and pg.is_visible('#mark-activity')
        click('#mark-activity')
        assert pg.is_visible('#navigation')
        js("g.save.stars=Array(30).fill('fixture');c.setEra('1883');c.render(.2)")
        key('m')
        assert layer('hints').is_enabled()
        layer('hints').click()
        layer('future').click()
        pg.fill('#query','Gregory Gym')
        pg.locator('#results button').first.click()
        assert not pg.is_visible('#teleport') and pg.is_visible('#read-place')
    if step==7:
        js("""go(-4,48);go(-21,199);go(-63,72);g.save.stamps.view=true;g.journal.check()""")
        key('j')
        assert pg.is_visible('#journal[open]')
        def tab(name): pg.locator('#journal-tabs button').filter(has_text=name).click()
        tab('Facts')
        pg.locator('#journal-body button').first.click()
        assert pg.is_visible('#story')
        key('Escape')
        for name in ['Collectibles','Missions','Eras','Rewards']:
            tab(name)
            assert pg.locator('#journal-body .entry').count()>0
        pg.locator('#journal-body button').filter(has_text='Wear').last.click()
        assert js("return !!JSON.parse(localStorage.getItem('bevo.campus.progress.v1')).blanket")
        click('#reset-progress')
        click('#do-reset')
        assert js("return !g.save.stars.length&&!g.save.blanket&&!g.save.awards.length")
        key('Escape')
        assert pg.is_visible('#next-goal')
    if step==8:
        key('p')
        assert pg.is_visible('#photo') and pg.is_hidden('#hud') and js('return g.paused()')
        before=js('return c.camera.position.x')
        key('ArrowRight')
        assert js('return c.camera.position.x')!=before
        click('#filters button[value="1969"]')
        with pg.expect_download(timeout=30000) as event:
            click('#take-photo')
        assert event.value.path().read_bytes().startswith(b'\x89PNG')
        key('Escape')
        pg.wait_for_timeout(100)
        js("c.setEra('1883');c.render(.02)")
        assert pg.is_visible('#ghost') and pg.is_visible('#compare')
        click('#compare')
        assert pg.is_hidden('#ghost')
    if step==9:
        assert pg.is_visible('#welcome') and pg.is_hidden('#hud')
        click('#intro-rides button[value="1"]')
        assert js("return p.mode===1")
        key('h')
        assert pg.is_visible('#start-controls')
        key('Escape')
        fact=pg.inner_text('#trivia span')
        click('#trivia')
        assert pg.inner_text('#trivia span')!=fact
        click('#play')
        assert pg.is_visible('#hud') and js("return !g.paused() && p.mode===1")
        key('p')
        key('p')
        assert pg.is_hidden('#photo')
    # More cases
    pg.wait_for_timeout(100)
    assert not err,err
    print('Step',step,'passed without console, script or HTTP errors.')
    browser.close()
