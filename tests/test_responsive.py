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
  page=browser.new_page(service_workers='block')
  page.route('https://**/*',lambda r:r.abort())
  page.goto(f'http://127.0.0.1:{server.server_port}/index.html')
  enter_test_profile(page)
  page.wait_for_function('DB.db && State.config')
  for width,height in [(320,568),(390,844),(600,800),(800,1280),(960,600),(1280,800),(1920,1080)]:
   page.set_viewport_size(dict(width=width,height=height))
   for theme in ['light','dark']:
    page.evaluate('(t)=>document.documentElement.dataset.theme=t',theme)
    for view in ['dashboard','curriculum','planner','contents','library','notebook','grades','attendance','projects','settings']:
     page.evaluate('(v)=>App.navigate(v)',view)
     page.wait_for_timeout(100)
     assert page.evaluate('document.querySelector(".topbar-actions").getBoundingClientRect().right <= innerWidth + 1'),(width,theme,view,'header')
     assert page.evaluate('document.querySelector(".content-container").getBoundingClientRect().right <= innerWidth + 1'),(width,theme,view,'main')
   print('PASS',width,height)
  browser.close()
finally: server.shutdown()
