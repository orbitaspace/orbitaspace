"""Real browser fixture (requires a working Chromium); never touches personal data."""
import http.server, threading, os
from playwright.sync_api import sync_playwright
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',8765),Quiet)
threading.Thread(target=server.serve_forever,daemon=True).start()
try:
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=os.environ.get('ORBITA_CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox','--disable-dev-shm-usage'])
        ctx=browser.new_context(viewport={'width':1440,'height':900})
        page=ctx.new_page()
        page.goto('http://127.0.0.1:8765/apresentacao.html')
        page.locator('[data-demo-task]').first.check()
        assert page.locator('#demoCount').inner_text()=='1 de 3'
        page.locator('#revealDemo').click()
        assert page.locator('#demoAnswer').is_visible()
        page.locator('#nextDemo').click()
        assert page.locator('#demoAnswer').is_hidden()
        page.locator('#resetDemo').click()
        assert page.locator('#demoCount').inner_text()=='0 de 3'
        page.goto('http://127.0.0.1:8765/index.html')
        page.locator('button.p233-profile[data-p23="legacy"]').click()
        page.wait_for_function('DB.db && State.config && Profile23.entryAllowed')
        page.evaluate('UI.closeModal()')
        assert page.locator('#sidebar #offlineStatus').count()==0
        page.locator('#sidebarNav [data-view=settings]').click()
        for id_ in ('offlineStatus','updateStatus','pwaInstallButton'):
            assert page.locator('#viewContainer #'+id_).is_visible()
        page.locator('[data-theme-choice=dark]').click()
        assert page.locator('html').get_attribute('data-theme')=='dark'
        page.get_by_role('button',name='Acessibilidade',exact=True).click()
        page.locator('#e25_a_contrast').check()
        page.get_by_role('button',name='Salvar preferências').click()
        assert page.locator('html').get_attribute('data-a11y-contrast')=='true'
        page.get_by_role('button',name='Configuração guiada').click()
        page.locator('#e25_institution').fill('Instituição fictícia')
        page.locator('#e25_course').fill('Curso fictício')
        page.locator('#e25_level').select_option('Graduação')
        page.locator('#e25_hours').fill('2.5')
        page.get_by_role('button',name='Salvar configuração').click()
        page.wait_for_function("State.profile?.educationLevel==='Graduação' && State.config?.dailyStudyHours===2.5")
        page.get_by_role('button',name='Central de Ajuda',exact=True).click()
        assert page.locator('#help17Results').is_visible()
        page.evaluate('UI.closeModal()')
        page.set_viewport_size({'width':390,'height':844})
        assert page.locator('#viewContainer #updateStatus').is_visible()
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')
        page.goto('http://127.0.0.1:8765/apresentacao.html#demonstracao')
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')
        browser.close()
        print('PASS: actual browser — demo, controls, guided setup, accessibility, mobile width.')
finally:
    server.shutdown()
