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
    pg.goto('http://localhost:5173/?debug')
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
    # More cases
    pg.wait_for_timeout(100)
    assert not err,err
    print('Step',step,'passed without console, script or HTTP errors.')
    browser.close()
