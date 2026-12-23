from playwright.sync_api import sync_playwright
from profile_gate_helper import enter_test_profile
from pathlib import Path
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=__import__('os').environ.get('ORBITA_CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox'])
    page=browser.new_page()
    page.route('https://**/*',lambda r:r.abort())
    page.goto('http://127.0.0.1:8765/index.html')
    enter_test_profile(page)
    page.wait_for_function('DB.db && State.config')
    page.on('dialog',lambda d:d.accept())
    print(page.evaluate('''async () => {
      const original = await DB.snapshot();
      await DB.put('semesters',{id:'test',name:'Teste'});
      const data = await BackupManager.buildMetadataPayload();
      await DB.put('semesters',{id:'other',name:'Outro'});
      await BackupManager.applyRestoredData(data,null);
      if (!(await DB.get('semesters','test')) || await DB.get('semesters','other')) throw Error('restore');
      try { await BackupManager.applyRestoredData({...data,subjects:[{id:'x'},{id:'x'}]},null); throw Error('accepted'); } catch(e) { if(e.message==='accepted') throw e; }
      if (!(await DB.get('semesters','test'))) throw Error('lost data');
      try { await DB.replaceAll({...original,subjects:[{bad:1}]}); throw Error('accepted'); } catch(e) { if(e.message==='accepted') throw e; }
      if (!(await DB.get('semesters','test'))) throw Error('rollback');
      await DB.replaceAll(original);
      return 'PASS: JSON restore, duplicate rejection, transaction rollback';
    }'''))
    browser.close()
