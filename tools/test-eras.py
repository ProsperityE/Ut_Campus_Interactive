"""Exercise the production build, including navigation after each warp."""
import functools
import http.server
import threading
from playwright.sync_api import sync_playwright

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

errors=[]
def error(message):
    errors.append(str(message))
    print(message,flush=True)

def switch(page, key, era):
    if key:
        page.keyboard.press(key)
    else:
        page.locator('#eras button[value="1969"]').click()
    page.wait_for_function("""id=>document.querySelector('#eras button[aria-pressed=true]').value===id &&
        document.querySelector('#year-roll').hidden && !document.querySelector('#hud').inert""",arg=era)
    print('Entered',era,flush=True)

def test(page):
    page.goto('http://127.0.0.1:'+str(server.server_port)+'/')
    page.click('#play')
    page.wait_for_function("!document.querySelector('#hud').hidden || document.querySelector('#loading progress')?.hidden")
    assert not errors,errors
    switch(page,'Shift+1','1883')
    page.keyboard.press('t')
    stops=page.locator('#stops').inner_text()
    assert 'Old Main' in stops and 'Battle Oaks' in stops and 'Tower' not in stops,stops
    page.locator('#stops button').filter(has_text='Old Main').click()
    page.locator('#travel-fade').wait_for(state='hidden')
    page.keyboard.press('n')
    page.keyboard.press('m')
    assert '1883' in page.locator('#map-title').inner_text()
    page.locator('#query').fill('Gregory Gym')
    assert not page.locator('#results button').count()
    page.keyboard.press('Escape')
    switch(page,None,'1969')
    page.keyboard.press('m')
    page.locator('#query').fill('Texas Memorial Stadium')
    result=page.locator('#results button').first
    assert 'DKR' not in result.inner_text()
    result.click()
    page.locator('#teleport').click()
    page.locator('#travel-fade').wait_for(state='hidden')
    page.keyboard.press('t')
    stops=page.locator('#stops').inner_text()
    assert 'Texas Memorial Stadium' in stops and 'Jester' in stops and 'under construction' in stops,stops
    assert 'PCL' not in stops and 'Moody' not in stops and 'EER' not in stops
    page.keyboard.press('Escape')
    switch(page,'Shift+3','today')
    page.keyboard.press('t')
    stops=page.locator('#stops').inner_text()
    assert 'DKR' in stops and 'PCL' in stops and 'EER' in stops and 'Old Main' not in stops
    page.keyboard.press('Escape')
    switch(page,'Shift+2','1969')

with http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory='dist')) as server:
    threading.Thread(target=server.serve_forever,daemon=True).start()
    with sync_playwright() as playwright:
        browser=playwright.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
        page=browser.new_page(viewport={'width':800,'height':540})
        page.set_default_timeout(90000)
        page.on('pageerror',error)
        page.on('console',lambda msg:error(msg.text) if msg.type=='error' else None)
        page.on('response',lambda r:error([r.status,r.url]) if r.status>=400 else None)
        test(page)
        browser.close()
    server.shutdown()
assert not errors,errors
print('Era controls, travel and search passed without browser errors.')
