"""Fictitious data only; no real feedback is submitted."""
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
        page.evaluate('UI.closeModal()')
        page.evaluate("App.navigate('contents')")
        assert page.locator('#a27Query').is_visible()
        page.locator('#a27Query').fill('exemplo não existente')
        page.get_by_role('button',name='Aplicar filtros').click()
        assert page.locator('#a27Query').input_value()=='exemplo não existente'
        page.evaluate("App.navigate('settings');Experience25.feedback()")
        page.locator('#e25_fb_type').select_option('Reclamação')
        page.locator('#e25_fb_title').fill('Exemplo')
        page.locator('#e25_fb_desc').fill('Mensagem fictícia; não enviar.')
        page.locator('form.e25-form button[type=submit]').click()
        assert 'iimunizz002@gmail.com' in page.get_by_role('link',name='Abrir aplicativo de e-mail').get_attribute('href')
        assert 'iimunizz002%40gmail.com' in page.get_by_role('link',name='Abrir Gmail').get_attribute('href')
        page.wait_for_function("document.querySelector('#f27RelayStatus').textContent.includes('ainda não configurado')")
        assert page.locator('#f27Send').is_hidden()
        browser.close()
        print('PASS: navegação, filtros, prévia, destinatário e configuração vazia, sem enviar.')
finally:
    server.shutdown()
