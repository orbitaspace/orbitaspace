"""Real-browser entry gate regression. Requires working Chromium."""
import http.server,threading,os
from playwright.sync_api import sync_playwright
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',8765),Quiet)
threading.Thread(target=server.serve_forever,daemon=True).start()
try:
 with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('ORBITA_CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox','--disable-dev-shm-usage'])
    ctx=browser.new_context(viewport={'width':1280,'height':800})
    page=ctx.new_page()
    page.goto('http://127.0.0.1:8765/index.html')
    page.get_by_role('heading',name='Quem vai estudar?').wait_for()
    assert page.evaluate('DB.db') is None
    page.get_by_role('button',name='Criar perfil').click()
    page.locator('[name=name]').fill('Perfil de teste')
    page.locator('[name=pin]').fill('0123')
    page.locator('[name=repeat]').fill('0123')
    page.get_by_role('button',name='Criar e entrar').click()
    page.wait_for_function('DB.db && State.config && Profile23.entryAllowed')
    pid=page.evaluate('Profile23.id')
    page.evaluate("async()=>{UI.closeModal();await DB.put('semesters',{id:'private',name:'Privado'})}")
    page.reload()
    page.get_by_role('heading',name='Quem vai estudar?').wait_for()
    assert page.evaluate('DB.db') is None
    page.get_by_role('button',name='Perfil de teste').click()
    page.locator('[name=pin]').fill('9999')
    page.get_by_role('button',name='Entrar',exact=True).click()
    page.get_by_text('PIN incorreto. Tente novamente.').wait_for()
    assert page.evaluate('DB.db') is None
    page.locator('[name=pin]').fill('0123')
    page.get_by_role('button',name='Entrar',exact=True).click()
    page.wait_for_function('DB.db && State.config && Profile23.entryAllowed')
    assert page.evaluate("DB.get('semesters','private')")['name']=='Privado'
    page.evaluate("Profile23.exitProfiles()")
    page.get_by_role('heading',name='Quem vai estudar?').wait_for()
    page.get_by_role('button',name='Meu espaço original').click()
    page.wait_for_function("DB.db && Profile23.id==='legacy'")
    assert page.evaluate("DB.get('semesters','private')") is None
    page.goto('http://127.0.0.1:8765/index.html?orbitaProfile='+pid)
    page.get_by_role('heading',name='Quem vai estudar?').wait_for()
    assert page.evaluate('DB.db') is None
    page.set_viewport_size({'width':390,'height':844})
    assert page.locator('#profileGate233').is_visible()
    browser.close()
    print('PASS: actual browser fresh entry, creation, optional PIN, no URL bypass, data isolation and mobile.')
finally:
 server.shutdown()
