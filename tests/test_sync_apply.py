from playwright.sync_api import sync_playwright
from profile_gate_helper import enter_test_profile
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=__import__('os').environ.get('ORBITA_CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox'])
    page=browser.new_page()
    page.route('https://**/*',lambda r:r.abort())
    page.goto('http://127.0.0.1:8765/index.html')
    enter_test_profile(page)
    page.wait_for_function('DB.db && State.config')
    print(page.evaluate('''async () => {
      const assert=(v,m)=>{if(!v)throw Error(m)};
      const snapshot=()=>DB.snapshot();
      const apply=async (remote,local,guard)=>GoogleDrive.applyAcademicRemote(remote,GoogleDrive.normalized(local),guard);
      const blocked=async (fn,part)=>{try{await fn();throw Error('unexpected success')}catch(e){assert(e.message.includes(part),e.message)}};
      await DB.put('subjects',{id:'legacy',semesterId:'missing'});
      await DB.put('books',{id:'book',title:'PDF',hasBinary:true});
      await DB.put('bookBlobs',{id:'book',blob:new Blob(['pdf']),fileName:'test.pdf'});
      let local=await snapshot(), remote=structuredClone(BackupManager.metadata(local));
      remote.notes=[{id:'remote-note',title:'Remote'}];
      const warnings=await apply(remote,local);
      assert(warnings.length===1,'legacy warning');
      assert(await DB.get('notes','remote-note'),'received');
      assert(await (await DB.get('bookBlobs','book')).blob.text()==='pdf','PDF preserved');
      local=await snapshot();remote=structuredClone(BackupManager.metadata(local));remote.books=[];
      await apply(remote,local);
      assert(!(await DB.get('books','book')),'deleted book');
      const detached=(await snapshot()).bookBlobs.find(x=>x.detached);
      assert(detached && await detached.blob.text()==='pdf','detached preserved');
      local=await snapshot();
      remote=structuredClone(BackupManager.metadata(local));remote.subjects.push({id:'new',semesterId:'bad'});
      await blocked(()=>apply(remote,local),'Novos vínculos');
      remote=structuredClone(BackupManager.metadata(local));await DB.put('notes',{id:'local-edit'});
      await blocked(()=>apply(remote,local),'locais mudaram');
      assert(await DB.get('notes','local-edit'),'local edit preserved');
      local=await snapshot();await blocked(()=>apply(remote,local,()=>{throw Error('Edição em andamento')}),'Edição em andamento');
      assert(await DB.get('notes','local-edit'),'guard preserved');
      remote=structuredClone(BackupManager.metadata(local));remote.notes.push({id:'local-edit'});
      await blocked(()=>apply(remote,local),'duplicado');
      return 'PASS: inbound apply, legacy warning, PDF preservation, orphan preservation, new invalid link rejection, concurrent edit, editing guard, duplicate rejection';
    }'''))
    browser.close()
