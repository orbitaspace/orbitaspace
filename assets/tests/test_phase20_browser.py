"""Real local Chromium fixture; no user data, third-party network or Google account."""
import os,threading,http.server,io,base64,json
from pathlib import Path
from playwright.sync_api import sync_playwright
from profile_gate_helper import enter_test_profile
from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import A4
# serve same execution environment (isolated local port)
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',8765),Quiet)
threading.Thread(target=server.serve_forever,daemon=True).start()
def pdf_fixture(n):
    out=io.BytesIO()
    c=canvas.Canvas(out,pagesize=A4)
    for i in range(n):
        c.setFont('Helvetica',12)
        c.drawString(60,770,'Este parágrafo contém uma explicação (controle')
        c.drawString(60,756,'experimental) sobre pesquisa científica.')
        c.drawString(60,726,'Segundo parágrafo, com informação complementar.')
        c.drawString(60,696,'Terceiro parágrafo desta página.')
        c.showPage()
    c.save()
    return base64.b64encode(out.getvalue()).decode()
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('ORBITA_CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox','--disable-dev-shm-usage','--no-zygote','--disable-gpu'])
    context=browser.new_context(viewport={'width':1240,'height':880})
    context.route('https://**/*',lambda r:r.abort())
    page=context.new_page()
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto('http://127.0.0.1:8765/index.html')
    enter_test_profile(page)
    page.wait_for_function('DB.db && State.config')
    page.evaluate('navigator.serviceWorker.ready')
    page.wait_for_function('navigator.serviceWorker.controller !== null',timeout=120000)
    print('PASS navegador inicializado e SW ativo',flush=True)
    r=page.evaluate(r'''async()=>{let p=WritingSpelling.prefs();p.language='pt-BR';p.live=true;WritingSpelling.save(p);const pt=await WritingSpell20.check(['pesquisa','pesquiza','necessário','nescessário','biofisica','biofísica','conhecimemto','conhecimento','computacionalmente'],'pt-BR');if(!pt.get('pesquisa')||pt.get('pesquiza')||pt.get('biofisica')||!pt.get('biofísica')||pt.get('conhecimemto')||!pt.get('computacionalmente'))throw Error('PT '+JSON.stringify([...pt]));const sug=await WritingSpell20.suggest('nescessário','pt-BR');if(!sug.includes('necessário'))throw Error('sug PT');p.language='en-US';WritingSpelling.save(p);let en=await WritingSpell20.check(['research','reserach','studying','studing','neccessary','necessary'],'en-US');if(!en.get('research')||en.get('reserach')||en.get('studing')||!en.get('studying'))throw Error('EN');if(!(await WritingSpell20.suggest('reserach','en-US')).includes('research'))throw Error('sug EN');p.language='pt-BR';p.words['pt-BR']=['orbitaespecial'];WritingSpelling.save(p);if(!(await WritingSpell20.check(['orbitaespecial'],'pt-BR')).get('orbitaespecial'))throw Error('personal');return {pt:[...pt],en:[...en],sug}}''')
    print('PASS Hunspell real Web Worker PT/EN e dicionário pessoal',r,flush=True)
    page.evaluate(r'''async()=>{const d=WritingModel.init('blank','Teste do corretor');d.blocks=[WritingModel.block('paragraph',{html:'Pesquisa de biofisica e pesquiza.'})];const saved=await ScientificWriting.persistNew(d);await ScientificWriting.open(saved.id)}''')
    page.wait_for_selector('#swRich0')
    page.locator('#swRich0').scroll_into_view_if_needed()
    page.wait_for_function('WritingSpell20.liveRows.get(document.getElementById("swRich0"))?.some(h=>h.word==="pesquiza")',timeout=30000)
    assert page.evaluate("CSS.highlights.get('orbita-spelling')?.size>=2")
    assert page.evaluate("!ScientificWriting.session.draft.blocks[0].html.includes('highlight')")
    rect=page.evaluate(r'''()=>{const h=WritingSpell20.liveRows.get(document.getElementById('swRich0')).find(h=>h.word==='pesquiza'),r=h.range.getBoundingClientRect();return {x:(r.left+r.right)/2,y:(r.top+r.bottom)/2}}''')
    page.mouse.click(rect['x'],rect['y'])
    page.wait_for_selector('#wsLiveIdeas')
    page.wait_for_function('document.getElementById("wsLiveIdeas")?.textContent.includes("pesquisa")',timeout=30000)
    page.locator('#wsLiveIdeas button',has_text='pesquisa').first.click()
    page.wait_for_function('ScientificWriting.session.draft.blocks[0].html.includes("e pesquisa.")')
    assert page.evaluate("!ScientificWriting.session.draft.blocks[0].html.includes('ws-')")
    print('PASS sublinhado real, clique na palavra e aplicação sem markup salvo',flush=True)
    page.evaluate(r'''async()=>{await ScientificWriting.switchAway();const d=WritingModel.init('blank','Documento longo');d.blocks=Array.from({length:155},(_,i)=>WritingModel.block('paragraph',{html:'Texto do bloco '+(i+1)}));const saved=await ScientificWriting.persistNew(d);await ScientificWriting.open(saved.id)}''')
    page.wait_for_selector('#swRich0')
    assert page.locator('.sw-rich').count()==50
    page.evaluate('ScientificWriting.goPage(2)')
    page.wait_for_selector('#swRich100')
    assert page.locator('.sw-rich').count()==50
    page.evaluate('ScientificWriting.jumpBlock(154)')
    page.wait_for_selector('#swRich154')
    assert page.locator('.sw-rich').count()==5
    print('PASS navegação 155 blocos (50 por página de edição)',flush=True)
    pdf=pdf_fixture(55)
    result=page.evaluate(r'''async b64=>{const bytes=Uint8Array.from(atob(b64),c=>c.charCodeAt(0)),r=await WritingImport.parse(new File([bytes],'importar.pdf',{type:'application/pdf'}),{visuals:false});const text=r.blocks.filter(b=>b.type==='paragraph').map(b=>WritingModel.plain(b.html));if(r.blocks.length<150||!text[0].includes('(controle experimental)')||text[0].includes('\n')||!text.some(x=>x.includes('Segundo parágrafo')))throw Error(JSON.stringify({count:r.blocks.length,first:text.slice(0,4)}));return {blocks:r.blocks.length,first:text[0]}}''',pdf)
    print('PASS PDF.js real 55 páginas, parágrafos e parênteses',result,flush=True)
    full=page.evaluate(r'''async b64=>{const f=new File([Uint8Array.from(atob(b64),c=>c.charCodeAt(0))],'300.pdf');const r=await WritingImport.parse(f,{visuals:false});return r.blocks.length}''',pdf_fixture(300))
    assert full==900,full
    too_many=page.evaluate(r'''async b64=>{try{await WritingImport.parse(new File([Uint8Array.from(atob(b64),c=>c.charCodeAt(0))],'301.pdf'),{visuals:false});return false}catch(e){return e.message.includes('300 páginas')}}''',pdf_fixture(301))
    assert too_many
    print('PASS PDF real no limite de 300 páginas (900 blocos) e rejeição de 301',flush=True)
    result=page.evaluate(r'''async()=>{const z=await WritingImport.parse(new File(['<h1>Artigo</h1><p style="text-align:justify">Um texto <strong>em negrito</strong> (com\nparênteses), H<sub>2</sub>O, x<sup>2</sup>.</p><p>Outro parágrafo.</p>'],'formatacao.html'));const b=z.blocks.filter(x=>x.type==='paragraph');if(b.length!==2||!b[0].html.includes('(com parênteses)')||!b[0].html.includes('<sub>2</sub>')||!b[0].html.includes('<sup>2</sup>')||b[0].align!=='justify')throw Error(JSON.stringify(b));return b[0].html}''')
    print('PASS dois parágrafos HTML, alinhamento, negrito, índices e parênteses',result,flush=True)
    result=page.evaluate(r'''async()=>{const r=await WritingImport.parse(new File([Array.from({length:1200},(_,i)=>'Parágrafo de teste número '+(i+1)+'.').join('\n\n')],'mil.txt'));if(r.blocks.length!==1200)throw Error(r.blocks.length);let bad=false;try{await WritingImport.parse(new File([Array.from({length:1201},(_,i)=>'Parágrafo de teste '+i+'.').join('\n\n')],'excesso.txt'))}catch(e){bad=e.message.includes('1.200')}if(!bad)throw Error('limite');return r.blocks.length}''')
    print('PASS importação real de 1200 blocos e rejeição de 1201',result,flush=True)
    # Recovery of large draft in actual IndexedDB, then clear only that temporary draft.
    assert page.evaluate(r'''async()=>{const s=ScientificWriting.session;s.dirty=true;s.generation++;await WritingDraft20.save(s);const row=await WritingSource.op('readonly',o=>o.get(WritingDraft20.key(s)));if(!row||row.draft.blocks.length!==155)throw Error('draft');await ScientificWriting.flush(s);await new Promise(r=>setTimeout(r,200));return !(await WritingSource.op('readonly',o=>o.get(WritingDraft20.key(s))));}''')
    print('PASS recuperação IndexedDB e remoção após salvamento',flush=True)
    # Offline load, real Service Worker resource bytes, local spelling and PDF reader.
    status=page.evaluate(r'''async()=>{const reg=await navigator.serviceWorker.ready;return await new Promise((resolve,reject)=>{const ch=new MessageChannel();ch.port1.onmessage=e=>resolve(e.data);reg.active.postMessage({type:'ORB_OFFLINE_STATUS'},[ch.port2]);setTimeout(()=>reject(Error('status timeout')),60000)})}''')
    assert status=={'version':'22.0','ready':True},status
    context.set_offline(True)
    page.reload(wait_until='domcontentloaded')
    enter_test_profile(page)
    page.wait_for_function('DB.db && State.config',timeout=45000)
    result=page.evaluate(r'''async b64=>{const pt=await WritingSpell20.check(['pesquisa','pesquiza'],'pt-BR');const p=await WritingImport.parse(new File([Uint8Array.from(atob(b64),c=>c.charCodeAt(0))],'offline.pdf'),{visuals:false});return {word:pt.get('pesquisa'),error:pt.get('pesquiza'),blocks:p.blocks.length,pdf:pdfjsLib.version}}''',pdf_fixture(1))
    assert result['word'] and result['error'] is False and result['pdf']=='3.11.174' and result['blocks']>=3,result
    print('PASS abertura offline, dicionário e PDF.js reais',result,flush=True)
    print('Erros JS capturados:',errors,flush=True)
    browser.close()
server.shutdown()
