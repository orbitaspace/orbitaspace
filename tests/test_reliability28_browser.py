"""Browser smoke test with fictional profile, no real mail or backup restore."""
import os, threading, http.server
from playwright.sync_api import sync_playwright
from profile_gate_helper import enter_test_profile
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),Quiet)
threading.Thread(target=server.serve_forever,daemon=True).start()
try:
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=os.environ.get('ORBITA_CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox','--disable-dev-shm-usage'])
        ctx=browser.new_context(viewport={'width':390,'height':844},has_touch=True,service_workers='block')
        page=ctx.new_page()
        page.route('https://**/*',lambda r:r.abort())
        page.goto(f'http://127.0.0.1:{server.server_port}/index.html')
        enter_test_profile(page)
        page.wait_for_function('DB.db && State.config')
        page.evaluate("UI.closeModal();App.navigate('settings');Reliability28.diagnose()")
        page.wait_for_function("document.querySelector('#r28Health').textContent.includes('Armazenamento do navegador')")
        page.evaluate('Reliability28.verifyDialog()')
        data=page.evaluate('async()=>JSON.stringify(await BackupManager.buildMetadataPayload())')
        page.locator('#r28File').set_input_files({'name':'ficcional.json','mimeType':'application/json','buffer':data.encode()})
        page.wait_for_function("document.querySelector('#r28FileResult').textContent.includes('Nenhum dado local')")
        page.evaluate('Experience25.feedback()')
        page.locator('#e25_fb_type').select_option('Reclamação')
        page.locator('#e25_fb_title').fill('Teste')
        page.locator('#e25_fb_desc').fill('Mensagem fictícia; não enviar.')
        page.locator('form.e25-form button[type=submit]').click()
        page.wait_for_function("document.querySelector('#f28Status').textContent.includes('endereço publicado')")
        assert page.locator('#f28Send').is_disabled()
        page.locator('.f28-feedback summary').click()
        assert 'iimunizz002%40gmail.com' in page.get_by_role('link',name='Abrir Gmail').get_attribute('href')
        browser.close()
        print('PASS: diagnostic, ZIP/JSON preview UI, feedback preview and blocked local relay.')
finally:
    server.shutdown()
