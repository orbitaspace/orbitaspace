from playwright.sync_api import sync_playwright
from profile_gate_helper import enter_test_profile
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from functools import partial
root=Path(__file__).resolve().parents[1]
server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(root)))
Thread(target=server.serve_forever,daemon=True).start()
try:
 with sync_playwright() as p:
  browser=p.chromium.launch(executable_path=__import__('os').environ.get('ORBITA_CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox'])
  page=browser.new_page(viewport={'width':1280,'height':800},service_workers='block')
  page.route('https://**/*',lambda r:r.abort())
  page.goto(f'http://127.0.0.1:{server.server_port}/index.html')
  enter_test_profile(page)
  page.wait_for_function('DB.db && State.config && Interface17.groups.length===5')
  q=page.locator('#navModuleSearch')
  q.fill('cronometro')
  assert page.locator('#sidebarNav button[data-view]:visible').count()==1
  q.press('Enter')
  assert page.evaluate("State.currentView")=='station'
  assert q.input_value()==''
  page.evaluate("UI.openModal({title:'Teste de interface',bodyHTML:UI.renderMultiCheckboxes(Array.from({length:12},(_,i)=>({id:'test'+i,htmlLabel:'Livro '+i})), 'testing', ['test2','test9'])})")
  page.locator('.list17-toolbar input').fill('Livro 1')
  assert page.locator('.book-check-item:visible').count()==3
  assert page.evaluate("UI.getCheckedValuesFromModal('testing').sort()")==['test2','test9']
  page.locator('.list17-toolbar input').press('Escape')
  assert page.locator('.book-check-item:visible').count()==12
  page.evaluate('UI.requestCloseModal()')
  assert not page.locator('#genericModal').is_visible()
  page.evaluate("App.navigate('knowledgeMap');HelpCenter.open()")
  assert page.locator('#help17Count').inner_text().startswith('30')
  page.locator('#help17Query').fill('conexão automática')
  assert page.locator('#help17Results summary').first.is_visible()
  assert page.locator('#help17Results').inner_text().find('Mapa do conhecimento')>=0
  page.locator('#help17Query').fill('zzzz')
  assert 'Nenhum guia' in page.locator('#help17Results').inner_text()
  page.locator('#help17Query').fill('revisão de conteúdos')
  topic=page.locator('#help17Results details').filter(has_text='Central de revisões de conteúdos')
  if topic.get_attribute('open') is None: topic.locator('summary').click()
  page.locator('#help17Results details').filter(has_text='Central de revisões de conteúdos').get_by_role('button',name='Abrir área').click()
  assert page.evaluate("State.currentView==='planner' && Planning.tab==='reviews'")
  page.evaluate("HelpCenter.open()")
  page.locator('#help17Area').select_option('3')
  assert page.locator('#help17Results h3').all_text_contents()==['Acervo e produção']
  page.evaluate("UI.requestCloseModal()")
  assert not page.locator('#genericModal').is_visible()
  for width,height in [(320,568),(390,844),(800,1280),(1280,800)]:
   page.set_viewport_size({'width':width,'height':height})
   for theme in ['light','dark']:
    page.evaluate('(t)=>ThemeManager.apply(t)',theme)
    page.evaluate('HelpCenter.open()')
    assert page.locator('.guide17-filters').evaluate('(e)=>e.scrollWidth <= e.clientWidth+1')
    page.evaluate('UI.requestCloseModal()')
    page.evaluate('(t)=>ThemeManager.apply(t)',theme)
    for view in ['dashboard','planner','station','contents','curriculum','flashcards','exercises','mastery','knowledgeMap','library','notebook','projects','research','writing','tools','reports','grades','attendance','automation','settings']:
     page.evaluate('(v)=>App.navigate(v)',view)
     assert page.evaluate('document.querySelector(".content-container").getBoundingClientRect().right <= innerWidth+1'),(width,theme,view)
  print('PASS: busca e teclado, filtro sem perder seleção, 20 módulos, 4 dimensões e 2 temas')
  browser.close()
finally: server.shutdown()
