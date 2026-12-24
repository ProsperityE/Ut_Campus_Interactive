"""With Vite running, python3 tools/bench-drag.py [capture-folder]."""
import base64
import json
import statistics
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

views = {
    'union': [-216,-95,-244,260],
    'crossing': [-227,35,-251,19],
    'south': [-240,195,-256,186],
}
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
    page=browser.new_page(viewport=dict(width=960,height=540))
    errors=[]
    page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('response',lambda r:errors.append(r.url) if r.status>=400 else None)
    page.add_init_script("""localStorage.setItem('bevo.graphics.v1','medium')
    const orig=requestAnimationFrame
    window.requestAnimationFrame=fn=>orig(t=>{if(fn.name!=='tick')fn(t)})""")
    page.goto('http://localhost:5173/?debug')
    page.wait_for_function('!!window.campusGame',timeout=90000)
    assert page.locator('#quality [value=medium]').get_attribute('aria-pressed')=='true'
    for label, pos in views.items():
        img, samples=page.evaluate("""([x,z,u,v])=>{
          const {player,camera,sky,renderer,render,heightAt}=campusGame
          const gl=renderer.getContext(),pixel=new Uint8Array(4)
          sky.setHour(10)
          player.update=()=>{}
          player.position.set(x,heightAt(x,z),z)
          camera.position.set(x,player.position.y+2.5,z)
          camera.lookAt(u,heightAt(u,v)+3,v)
          const samples=[]
          for(let i=-3;i<9;i++){
            const start=performance.now()
            render(1/60,0)
            gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
            if(i>=0)samples.push([performance.now()-start, renderer.info.render.calls, renderer.info.render.triangles])
          }
          return [renderer.domElement.toDataURL('image/jpeg',.93),samples]
        }""",pos)
        if len(sys.argv)>1:
            out=Path(sys.argv[1])
            out.mkdir(exist_ok=True,parents=True)
            (out/(label+'.jpg')).write_bytes(base64.b64decode(img.split(',')[1]))
            (out/(label+'.json')).write_text(json.dumps(samples))
        print(label,'median ms, calls, triangles',list(map(statistics.median,zip(*samples))),flush=True)
    browser.close()
    assert not errors,errors
    print('No console, script or HTTP errors')
