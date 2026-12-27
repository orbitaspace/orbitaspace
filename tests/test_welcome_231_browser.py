"""Browser fixture for the introductory tour. Requires a working Chromium."""
import http.server,threading,os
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
        page.route('https://**/*',lambda r:r.abort())
        page.goto('http://127.0.0.1:8765/index.html')
        enter_test_profile(page)
        page.get_by_role('button',name='Conhecer as funções').wait_for()
        page.get_by_role('button',name='Conhecer as funções').click()
        assert page.locator('#p231Title').inner_text()=='Organize sua graduação'
        page.get_by_role('button',name='Ver guia').first.click()
        assert 'Central de ajuda' in page.locator('#modalTitle').inner_text()
        page.get_by_role('button',name='Rever ou continuar o tour inicial').click()
        assert 'Etapa 2 de 8' in page.locator('.p231-progress').inner_text()
        page.get_by_role('button',name='Voltar',exact=True).click()
        assert 'Etapa 1 de 8' in page.locator('.p231-progress').inner_text()
        page.get_by_role('button',name='Pular tour').click()
        page.locator('#sidebarNav [data-view=settings]').click()
        page.get_by_role('button',name='Central de Ajuda',exact=True).click()
        page.get_by_role('button',name='Rever ou continuar o tour inicial').click()
        page.set_viewport_size({'width':390,'height':844})
        for _ in range(7):
            page.get_by_role('button',name='Conhecer as funções' if _==0 else 'Próxima etapa').click()
        assert 'Etapa 8 de 8' in page.locator('.p231-progress').inner_text()
        page.get_by_role('button',name='Começar a usar a Órbita').click()
        assert not page.locator('#genericModal').is_visible()
        browser.close()
        print('PASS: navigation, guide, skip, resume and mobile viewport.')
finally:
    server.shutdown()
