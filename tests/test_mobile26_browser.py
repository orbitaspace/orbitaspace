"""End-to-end touch fixture, fictional data, requires Chromium."""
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
        ctx=browser.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,service_workers='block')
        page=ctx.new_page()
        page.route('https://**/*',lambda r:r.abort())
        page.goto(f'http://127.0.0.1:{server.server_port}/index.html')
        enter_test_profile(page)
        page.wait_for_function('DB.db && State.config')
        page.evaluate('UI.closeModal()')
        assert page.locator('body').get_attribute('data-mobile26')=='bottom'
        assert page.locator('#m26ContextToggle').is_visible()
        page.locator('#m26ContextToggle').click()
        assert page.locator('#globalSemesterSelect').is_visible()
        page.locator('#m26ContextToggle').click()
        assert page.locator('#globalSemesterSelect').is_hidden()
        page.evaluate("App.navigate('settings')")
        page.get_by_role('button',name='Configurar navegação móvel').click()
        page.locator('#m26Slot0').select_option('station')
        page.locator('#m26Slot1').select_option('flashcards')
        page.locator('#m26Slot2').select_option('settings')
        page.locator('#m26Tablet').select_option('right')
        page.get_by_role('button',name='Salvar preferências').click()
        assert page.locator('.adaptive-nav [data-view=station]').is_visible()
        page.locator('.adaptive-nav [data-view=station]').click()
        assert page.locator('#viewContainer').get_attribute('data-module')=='station'
        page.locator('#navMore').click()
        assert page.locator('#sidebar').is_visible()
        page.locator('#sidebarNav [data-view=planner]').click()
        page.locator('input[aria-label="Ir para data da agenda"]').fill('2027-01-12')
        page.locator('input[aria-label="Ir para data da agenda"]').dispatch_event('change')
        page.wait_for_function("Planning.day==='2027-01-12'")
        for width,height in [(320,568),(390,844),(600,900),(810,1080),(1024,768),(1180,820),(1280,800)]:
            page.set_viewport_size({'width':width,'height':height})
            page.wait_for_timeout(100)
            for theme in ['light','dark']:
                page.evaluate('(t)=>ThemeManager.apply(t)',theme)
                for view in ['dashboard','station','planner','contents','curriculum','library','flashcards','exercises','mastery','knowledgeMap','notebook','projects','research','writing','tools','reports','grades','attendance','automation','settings']:
                    page.evaluate('(v)=>App.navigate(v)',view)
                    assert page.evaluate('document.querySelector(".topbar-actions").getBoundingClientRect().right <= innerWidth + 1'), (width,theme,view,'header')
                    assert page.evaluate('document.querySelector(".content-container").getBoundingClientRect().right <= innerWidth + 1'), (width,theme,view,'main')
            print('PASS viewport',width,height)
        page.set_viewport_size({'width':1024,'height':768})
        page.wait_for_timeout(150)
        assert page.locator('body').get_attribute('data-mobile26')=='right'
        page.evaluate("App.navigate('settings')")
        page.get_by_role('button',name='Configurar navegação móvel').click()
        page.get_by_role('button',name='Restaurar padrão').click()
        assert page.locator('body').get_attribute('data-mobile26')=='left'
        browser.close()
        print('PASS touch navigation + orientation + date + views')
finally:
    server.shutdown()
