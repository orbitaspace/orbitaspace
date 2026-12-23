"""Actual browser regression fixture; requires Chromium or ORBITA_CHROMIUM."""
import http.server, threading, os
from playwright.sync_api import sync_playwright
from profile_gate_helper import enter_test_profile
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',8765),Quiet)
threading.Thread(target=server.serve_forever,daemon=True).start()
try:
 with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('ORBITA_CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox','--disable-dev-shm-usage'])
    ctx=browser.new_context()
    page=ctx.new_page()
    page.route('https://**/*',lambda r:r.abort())
    page.goto('http://127.0.0.1:8765/index.html')
    enter_test_profile(page)
    page.wait_for_function('DB.db && State.config')
    assert page.evaluate("Profile23.id")== 'legacy'
    page.evaluate("""async()=>{UI.closeModal();await DB.put('semesters',{id:'old',name:'Original'});Profile23.local.setItem('orbita_search_history','[\\"private\\"]')}""")
    page.evaluate("Profile23.manage()")
    page.locator('form[onsubmit="Profile23.create(event)"] input').fill('Segundo espaço')
    page.locator('form[onsubmit="Profile23.create(event)"] button').click()
    enter_test_profile(page)
    page.wait_for_function("typeof DB!=='undefined' && DB.db && typeof Profile23!=='undefined' && Profile23.id!=='legacy' && State.config")
    assert page.evaluate("DB.get('semesters','old')") is None
    assert page.evaluate("Profile23.local.getItem('orbita_search_history')") is None
    assert page.evaluate("DB.db.name.startsWith('orbita_Universal_DB__profile_')")
    pid=page.evaluate('Profile23.id')
    page.evaluate("DB.put('semesters',{id:'new',name:'Novo'})")
    page.goto('http://127.0.0.1:8765/index.html?orbitaProfile=legacy')
    enter_test_profile(page)
    page.wait_for_function("DB.db && State.config")
    assert page.evaluate("DB.get('semesters','old')")['name']=='Original'
    assert page.evaluate("DB.get('semesters','new')") is None
    page.goto('http://127.0.0.1:8765/index.html?orbitaProfile='+pid)
    enter_test_profile(page)
    page.wait_for_function("DB.db && State.config")
    assert page.evaluate("DB.get('semesters','new')")['name']=='Novo'
    page.set_viewport_size({'width':390,'height':844})
    page.evaluate("Profile23.manage()")
    assert page.locator('#genericModal').is_visible()
    browser.close()
    print('PASS: browser real, IDB independente, troca de espaço, viewport móvel.')
finally:
 server.shutdown()
