"""Test history, map and player interaction on the production build."""
import functools
import http.server
import threading
from playwright.sync_api import sync_playwright

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args):
        pass

def run(page):
    page.goto('http://127.0.0.1:'+str(server.server_port))
    page.click('#play')
    page.wait_for_selector('#hud:not([hidden])')
    press=page.keyboard.press
    click=page.click
    def opened(title,count=3):
        page.wait_for_selector('#story[open]')
        assert title in page.inner_text('#story-title'),page.inner_text('#story-title')
        assert page.locator('#moments li').count()==count
        assert page.locator('#story-sources a').count()>0
    click('#ut-history')
    opened('University of Texas')
    assert '2016' in page.inner_text('#moments')
    press('m')
    assert not page.locator('#atlas').is_visible()
    page.mouse.click(35,270)
    page.wait_for_selector('#story',state='hidden')
    press('t')
    page.locator('#stops button').filter(has_text='Main Building').click()
    page.wait_for_selector('#travel-fade',state='hidden')
    page.wait_for_selector('#near-history')
    click('.story-marker[title*="Main Building"]')
    opened('Tower')
    press('Escape')
    press('e')
    opened('Tower')
    press('Escape')
    press('m')
    page.fill('#query','Roberts Hall')
    page.locator('#results button').first.click()
    click('#read-place')
    opened('Roberts Hall',2)
    press('Escape')
    assert page.locator('#atlas').is_visible()
    press('Escape')
    press('Shift+1')
    page.wait_for_function("document.querySelector('#eras button[aria-pressed=true]').value==='1883' && !document.querySelector('#hud').inert")
    press('m')
    assert page.locator('#map-layers').is_visible()
    click('#map-layers button[value=future]')
    page.fill('#query','Gregory')
    page.locator('#results button').first.click()
    assert not page.locator('#teleport').is_visible()
    click('#read-place')
    opened('Gregory',1)
    assert 'Not built yet — coming in 1930' in page.inner_text('#story-built')
    press('Escape')
    press('Escape')
    press('t')
    page.locator('#stops button').filter(has_text='Old Main').click()
    page.wait_for_selector('#travel-fade',state='hidden')
    press('e')
    opened('Old Main')
    press('Escape')
    press('Shift+2')
    page.wait_for_function("document.querySelector('#eras button[aria-pressed=true]').value==='1969' && !document.querySelector('#hud').inert")
    press('t')
    page.locator('#stops button').filter(has_text='Texas Memorial Stadium').click()
    page.wait_for_selector('#travel-fade',state='hidden')
    press('e')
    opened('Texas Memorial Stadium')
    assert 'artificial turf' in page.inner_text('#moments')
    press('Escape')
    print('History, marker, era and map interaction checks passed.')

if __name__=='__main__':
    with http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory='dist')) as server, sync_playwright() as pw:
        threading.Thread(target=server.serve_forever,daemon=True).start()
        browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
        page=browser.new_page(viewport={'width':1024,'height':640})
        page.set_default_timeout(90000)
        errors=[]
        def error(message):
            print(message,flush=True)
            errors.append(str(message))
        page.on('pageerror',error)
        page.on('console',lambda m:error(m.text) if m.type=='error' else None)
        page.on('response',lambda r:error([r.url,r.status]) if r.status>=400 else None)
        try:
            run(page)
            assert not errors,errors
        except Exception:
            page.screenshot(path='/tmp/history-error.png')
            raise
        finally:
            browser.close()
            server.shutdown()
        print('No console, script or HTTP errors.')
