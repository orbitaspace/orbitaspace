"""Browser check; requires actual installed Chromium. Uses fictional local profile."""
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
        page.goto('http://127.0.0.1:8765/index.html')
        page.locator('button.p233-profile[data-p23="legacy"]').click()
        page.wait_for_function('DB.db && State.config && Profile23.entryAllowed')
        page.evaluate('UI.closeModal()')
        page.locator('.u24-dash-grid').wait_for()
        assert page.locator('[data-panel24=calendar]').is_visible()
        page.get_by_role('button',name='Personalizar',exact=True).click()
        page.locator('[data-u24-row=calendar] input[type=checkbox]').uncheck()
        page.locator('[data-u24-row=progress] button[data-u24-ctrl=up]').click()
        page.get_by_role('button',name='Menu lateral',exact=True).click()
        page.locator('[data-u24-row=library] input[type=checkbox]').nth(1).check()
        page.locator('[data-u24-row=writing] input[type=checkbox]').first.uncheck()
        page.get_by_role('button',name='Aparência',exact=True).click()
        page.locator('#u24Dialog select').first.select_option('oled')
        page.get_by_role('button',name='Salvar preferências').click()
        assert page.locator('[data-panel24=calendar]').is_hidden()
        assert page.locator('.u24-dash-grid>[data-panel24]').first.get_attribute('data-panel24')=='progress'
        assert page.locator('[data-nav-group=favorites24] [data-view=library]').count()==1
        assert page.locator('#sidebarNav [data-view=writing]').is_hidden()
        assert page.locator('html').get_attribute('data-appearance24')=='oled'
        page.locator('#navModuleSearch').fill('Escrita científica')
        assert page.locator('#sidebarNav [data-view=writing]').is_visible()
        page.locator('#navModuleClear').click()
        page.keyboard.press('Control+k')
        page.locator('#globalQuery').fill('nova tarefa')
        page.get_by_role('button',name='Nova tarefa',exact=False).first.click()
        assert page.locator('#genericModal').is_visible()
        page.evaluate('UI.closeModal()')
        for width in (1440,800,390):
            page.set_viewport_size({'width':width,'height':840})
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+2')
        page.reload()
        page.locator('button.p233-profile[data-p23="legacy"]').click()
        page.wait_for_function('DB.db && State.config && Profile23.entryAllowed')
        page.evaluate('UI.closeModal()')
        assert page.locator('[data-panel24=calendar]').is_hidden()
        assert page.locator('html').get_attribute('data-appearance24')=='oled'
        browser.close()
        print('PASS: real-browser personalization, search, appearance, viewport and reload.')
finally:
    server.shutdown()
