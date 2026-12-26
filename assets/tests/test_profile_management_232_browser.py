"""Real-browser lifecycle fixture; requires working Chromium."""
import os,http.server,threading
from playwright.sync_api import sync_playwright
from profile_gate_helper import enter_test_profile
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',8765),Quiet)
threading.Thread(target=server.serve_forever,daemon=True).start()
try:
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=os.environ.get('ORBITA_CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox','--disable-dev-shm-usage'])
        ctx=browser.new_context(viewport={'width':1280,'height':800})
        page=ctx.new_page()
        page.on('dialog',lambda d:d.accept())
        page.goto('http://127.0.0.1:8765/index.html')
        enter_test_profile(page)
        page.wait_for_function('DB.db && State.config')
        page.wait_for_function('navigator.serviceWorker.controller',timeout=120000)
        page.evaluate("async()=>{UI.closeModal();await DB.put('semesters',{id:'original',name:'Original'});Profile23.manage()}")
        page.locator('form[onsubmit="Profile23.create(event)"] input').fill('Espaço descartável')
        page.locator('form[onsubmit="Profile23.create(event)"] button').click()
        enter_test_profile(page)
        page.wait_for_function("DB.db && Profile23.id!=='legacy' && State.config")
        pid=page.evaluate('Profile23.id')
        page.evaluate("async()=>{UI.closeModal();await DB.put('semesters',{id:'other',name:'Outro'});Profile23.manage()}")
        page.evaluate("Profile23.switchTo('legacy')")
        enter_test_profile(page)
        page.wait_for_function("DB.db && Profile23.id==='legacy' && State.config")
        page.evaluate("Profile23.manage()")
        row=page.locator('.p232-row').filter(has_text='Espaço descartável')
        row.get_by_role('button',name='Arquivar').click()
        row.get_by_role('button',name='Reativar').wait_for()
        assert page.evaluate('p=>Profile23.known(p)',pid) is False
        row.get_by_role('button',name='Reativar').click()
        row.get_by_role('button',name='Excluir').wait_for()
        page.wait_for_function('p=>Profile23.known(p)',arg=pid)
        row.get_by_role('button',name='Excluir').click()
        page.locator('[name=spaceName]').fill('Espaço descartável')
        page.locator('[name=accept]').check()
        page.get_by_role('button',name='Confirmar exclusão definitiva').click()
        page.wait_for_function('p=>!Profile23.list().some(x=>x.id===p)',arg=pid)
        assert page.evaluate("DB.get('semesters','original')")['name']=='Original'
        assert page.evaluate('async p=>!(await indexedDB.databases()).some(x=>x.name.endsWith("__profile_"+p))',pid)
        page.set_viewport_size({'width':390,'height':844})
        page.evaluate('Profile23.manage()')
        assert page.locator('#genericModal').is_visible()
        browser.close()
        print('PASS: real browser, archive, reactivate, delete inactive space, original isolated, mobile layout.')
finally:
    server.shutdown()
