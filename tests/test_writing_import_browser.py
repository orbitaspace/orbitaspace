"""Real-browser verification (requires Chromium binary and local HTTP server on 8765)."""
from playwright.sync_api import sync_playwright
from profile_gate_helper import enter_test_profile
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=__import__('os').environ.get('ORBITA_CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':390,'height':844})
    page.route('https://**/*',lambda r:r.abort())
    page.goto('http://127.0.0.1:8765/index.html')
    enter_test_profile(page)
    page.wait_for_function('DB.db && State.config')
    page.on('dialog',lambda d:d.accept())
    print(page.evaluate('''async () => {
      const M=WritingModel,I=WritingImport, W=ScientificWriting;
      const base=M.init('article','Documento de teste');
      base.blocks.push(M.block('table',{columns:['X','Y'],rows:[['1','2']],caption:'Dados'}));
      const docx=await WritingExport.docx(base,new JSZip());
      const file=new File([await docx.generateAsync({type:'blob'})],'teste.docx');
      const r=await I.parse(file);
      if(!r.blocks.some(b=>b.type==='table'))throw Error('DOCX');
      const model=M.init('report','Importação'),groups=I.groups(r);
      const saved=await W.persistNew(I.assemble(r,model,groups.map(g=>I.recommend(g,I.targets(model))),'Importação'));
      await WritingSource.put(saved.id,file);
      const original=await WritingSource.op('readonly',s=>s.get(saved.id));
      if(original.file.size!==file.size)throw Error('Original');
      const html=await I.html('teste.html','<h1>Teste</h1><p>Texto</p><script>window.unsafeImport=true</script><img src="https://example.invalid/a.png">');
      if(window.unsafeImport||html.warnings.length!==1)throw Error('HTML');
      await W.open(saved.id);
      if(!document.querySelector('.sw-paper'))throw Error('editor');
      await WritingSpelling.load('pt-BR');
      if(!WritingSpelling.ptMap||WritingSpelling.ptMap.size<1600)throw Error('Português');
      await WritingSpelling.load('en-US');
      if(!WritingSpelling.dicts.get('en-US').has('research'))throw Error('Inglês');
      return 'PASS: navegador real, DOCX, HTML inerte, IDB original, editor e dicionários';
    }'''))
    browser.close()
