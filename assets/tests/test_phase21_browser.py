"""End-to-end UI, IDB and SW fixture; requires a real Chromium binary."""
import os,threading,http.server
from playwright.sync_api import sync_playwright
from profile_gate_helper import enter_test_profile
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',8765),Quiet)
threading.Thread(target=server.serve_forever,daemon=True).start()
try:
 with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('ORBITA_CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox','--disable-dev-shm-usage'])
    context=browser.new_context(viewport={'width':390,'height':844},accept_downloads=True)
    context.route('https://**/*',lambda r:r.abort())
    page=context.new_page()
    page.goto('http://127.0.0.1:8765/index.html')
    enter_test_profile(page)
    page.wait_for_function('DB.db && State.config && CalendarPopups.started')
    page.wait_for_function('navigator.serviceWorker.controller!==null',timeout=120000)
    page.evaluate("""async()=>{const day=Utils.todayISO(),title='Prazo importante <x>',v={id:'planning_test21',kind:'task',title,date:day,start:'23:59',repeat:'none',popupEnabled:'on',popupLead:10080};await Planning.commit(null,v);await Planning.commit(null,{...v,id:'planning_not21',title:'Sem popup',popupEnabled:'off'});Planning.day=day;App.navigate('planner');}""")
    assert page.get_by_text('Lembrete importante',exact=False).count()>0
    page.evaluate("""()=>{localStorage.setItem(CalendarPopups.key,JSON.stringify({...CalendarPopups.defaults(),enabled:true,mode:'inside'}));return CalendarPopups.refresh()}""")
    page.wait_for_selector('.cal21-popup')
    assert 'Prazo importante <x>' in page.locator('.cal21-popup').inner_text()
    page.locator('.cal21-popup button',has_text='Dispensar').click()
    page.evaluate('CalendarPopups.refresh()')
    assert page.locator('.cal21-popup').count()==0
    with page.expect_download() as dl:
        page.get_by_role('button',name='Adicionar ao calendário do dispositivo (.ics)').first.click()
    assert dl.value.suggested_filename.endswith('.ics')
    page.evaluate("""async()=>{const d=WritingModel.init('blank','Teste pontuação');d.blocks=[WritingModel.block('paragraph',{html:'No entanto a pesquisa ,com dados ( teste ) foi realizada.'})];const saved=await ScientificWriting.persistNew(d);await ScientificWriting.open(saved.id)}""")
    page.wait_for_selector('#swRich0')
    page.locator('#swRich0').scroll_into_view_if_needed()
    page.wait_for_selector('.pun21-button')
    page.get_by_role('button',name='Revisar pontuação',exact=True).click()
    page.get_by_role('button',name='Aplicar sugestão',exact=True).first.click()
    assert page.evaluate("ScientificWriting.session.draft.blocks[0].html.startsWith('No entanto,')")
    print('PASS: calendário, seleção de popup, deduplicação e .ics, pontuação no editor real')
    browser.close()
finally:server.shutdown()
