"""With Vite running, check Help and the scaling of Bevo, collisions and camera."""
from math import isclose
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium', args=[
        '--no-sandbox', '--enable-unsafe-swiftshader', '--disable-dev-shm-usage'])
    page = browser.new_page(viewport={'width':1100,'height':740})
    page.set_default_timeout(90000)
    errors = []
    page.on('console', lambda m: errors.append(m.text) if m.type=='error' else None)
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('response', lambda r: errors.append((r.status,r.url)) if r.status>=400 else None)
    # Use identical frame timing for each camera distance comparison.
    page.add_init_script("""const raf=requestAnimationFrame
        window.requestAnimationFrame=fn=>raf(t=>{if(fn.name!=='tick')fn(t)})""")
    page.goto('http://localhost:5173/?debug')
    page.wait_for_function('!!window.campusGame')
    page.evaluate("""() => {
        const g=window.campusGame
        g.player.teleport({x:-14.5,z:173,yaw:0})
        g.render(.09)
    }""")
    press=page.keyboard.press
    def dimensions(size):
        state=page.evaluate("""() => {
            const {player,camera,scene,collision}=window.campusGame
            const {x,z}=player.position
            return {radius:player.radius, size:player.size, model:scene.getObjectByName('Bevo').scale.x,
                clearance:!collision.blocked(x,z,player.radius-.001), foliage:camera.userData.bevoScale,
                distance:Math.hypot(x-camera.position.x,z-camera.position.z)}
        }""")
        assert state['clearance'] and state['size']==state['model']==state['foliage']==size,state
        assert isclose(state['radius'],1.15*size),state
        assert page.locator('#bevo-size [aria-pressed=true]').get_attribute('value')==str(size)
        return state['distance']

    original=dimensions(1)
    press('h')
    page.wait_for_selector('#controls[open]')
    keys=set(page.locator('#controls kbd').all_text_contents())
    assert {'W','A','S','D','Shift','Space','1','2','3','N','E','T','M','Esc','H'}<=keys
    press('h')
    page.wait_for_selector('#menu',state='hidden')
    page.click('#help')
    page.wait_for_selector('#controls[open]')
    press('Escape')
    page.click('#pause')
    def scale(size):
        page.click(f'#bevo-size button[value="{size}"]')
        return dimensions(size)
    for size in [1.5,2,1]:
        distance=scale(size)
        assert isclose(distance,original*size,rel_tol=1e-5),(size,distance,original)
    page.click('#resume')
    # Stand next to the campus pedestal, where 1× fits and 2× would intersect.
    page.evaluate("""() => {
        const {player,collision}=window.campusGame
        player.teleport({x:-11.5,z:140.3,yaw:0})
        if(!collision.blocked(player.position.x,player.position.z,2.3))throw Error('Missing test wall')
    }""")
    page.click('#pause')
    scale(2)
    press('t')
    page.locator('#stops button').filter(has_text='Gregory Gym').first.click()
    page.wait_for_selector('#travel-fade',state='hidden')
    dimensions(2)
    page.evaluate("""() => {
        const g=window.campusGame
        g.setEra('1969')
        g.render(.09)
    }""")
    dimensions(2)
    assert not errors,errors
    print('Help, size selection, camera scaling, wall clearance, travel and era change passed.')
    print('No console, script or HTTP errors.')
    browser.close()
