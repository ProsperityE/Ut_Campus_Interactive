"""Capture the live history drawer in each era. Start the Vite dev server first."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

# File, era, marker label, view position, focus point, hour, expected title.
views = [
    ('06-old-main', '1883', 'Old Main', [-45,75], [-29,17], 10, 'Old Main'),
    ('07-memorial-stadium', '1969', 'Texas Memorial Stadium', [520,241], [572,246], 13, 'Texas Memorial Stadium'),
    ('08-main-building', 'today', 'Main Building', [-12,145], [0,0], 10, 'Main Building'),
    ('09-future-gregory', '1883', 'Gregory Gym', [199,252], [233,256], 16, 'Gregory Gym'),
    ('10-ut-history', 'today', None, [-14.5,173], [0,0], 22, 'University of Texas'),
]
out = Path('screenshots/phase3')
out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=[
        '--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
    page=browser.new_page(viewport={'width':1360,'height':860})
    errors=[]
    page.on('console',lambda m: errors.append(m.text) if m.type=='error' else None)
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.on('response',lambda r: errors.append((r.url,r.status)) if r.status>=400 else None)
    # Render deterministic game frames. Leave the UI, camera and CSS animations intact.
    page.add_init_script("""const raf=requestAnimationFrame
        window.requestAnimationFrame=fn=>raf(t=>{if(fn.name!=='tick')fn(t)})""")
    page.goto('http://localhost:5173/?debug')
    page.wait_for_function('!!window.campusGame',timeout=90000)
    for file,era,label,position,focus,hour,title in views:
        if len(sys.argv)>1 and file[:2] not in sys.argv[1:]:
            continue
        page.evaluate("""([era,[x,z],[tx,tz],hour])=>{
            const g=window.campusGame
            if (era!==g.data.era.id) g.setEra(era)
            g.sky.setHour(hour)
            g.player.teleport({x,z,yaw:Math.atan2(tx-x,z-tz)})
            g.render(.1,0)
        }""",[era,position,focus,hour])
        page.wait_for_timeout(100)
        page.evaluate('window.campusGame.render(0)')
        selector=f'.story-marker[title*="{label}"]:visible' if label else '#ut-history'
        if not page.locator(selector).count():
            page.screenshot(path='/tmp/'+file+'-marker.jpg')
            errors.append('No visible marker for '+title)
            print(errors[-1],flush=True)
            continue
        page.locator(selector).first.click(timeout=15000)
        page.wait_for_selector('#story[open]')
        page.wait_for_timeout(450)
        assert title in page.inner_text('#story-title')
        assert page.evaluate('window.campusGame.hud.paused')
        if file.startswith('09'):
            assert 'Not built yet' in page.inner_text('#story-built')
            assert page.locator('#moments li').count()==1
        else:
            assert page.locator('#moments li').count()==3
        page.screenshot(path=str(out/(file+'.jpg')),quality=92)
        print(file, page.inner_text('#story-built'),flush=True)
        page.keyboard.press('Escape')
        page.wait_for_selector('#story',state='hidden')
        page.wait_for_timeout(100)
    browser.close()
    assert not errors,errors
    print('No console, script or HTTP errors.')
