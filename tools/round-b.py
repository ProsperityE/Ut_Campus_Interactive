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
    # More cases
    pg.wait_for_timeout(100)
    assert not err,err
    print('Step',step,'passed without console, script or HTTP errors.')
    browser.close()
