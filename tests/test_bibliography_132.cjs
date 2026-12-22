const vm=require('vm'),fs=require('fs'),assert=require('node:assert/strict'),storage=new Map(),elements=new Map(),modals=[],toasts=[];
const doc={addEventListener(){},hidden:false,hasFocus:()=>true,querySelector:()=>null,getElementById:id=>elements.get(id)||null};
const ctx=vm.createContext({console,document:doc,localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},navigator:{onLine:true},addEventListener(){},structuredClone,setTimeout,clearTimeout,setInterval(){},clearInterval(){},crypto:require('node:crypto').webcrypto,performance,confirm:()=>true,URL,Blob,queueMicrotask});
ctx.window=ctx;
for(const [,p] of fs.readFileSync('index.html','utf8').matchAll(/<script src="((?:core|modules|services)\/[^"?]+)\?v=1701"/g))vm.runInContext(fs.readFileSync(p,'utf8'),ctx,{filename:p});
const run=s=>vm.runInContext(s,ctx),A=run('AcademicLibrary'),S=run('State');
const baseBook={id:'b',title:'Biologia <teste>',author:'Maria',currentPage:4,totalPages:120,subjectId:'s',bookmarks:[{page:3,label:'original'}],unknownField:'manter',hasBinary:true,fileSize:8};
const maps={books:new Map([['b',structuredClone(baseBook)]]),bookBlobs:new Map([['b',{id:'b',blob:new Blob(['%PDF-1.7']),fileName:'original.pdf'}]]),contents:new Map([['c',{id:'c',title:'Célula',subjectId:'s',bookIds:['b'],bookLearning:{b:{pages:'1–5'}}}],['c2',{id:'c2',title:'DNA',subjectId:'s'}]]),subjects:new Map([['s',{id:'s',name:'Biologia',semesterId:'sem',topics:[{id:'t',title:'Genética'}]}]]),semesters:new Map([['sem',{id:'sem',name:'Semestre'}]]),meta:new Map(),notes:new Map(),grades:new Map(),attendance:new Map(),projects:new Map()};
const reload=()=>{for(const k of ['books','contents','subjects','semesters','notes','grades','attendance','projects'])S[k]=[...maps[k].values()].map(x=>structuredClone(x));S.books=S.books.map(b=>({...b,semesterIds:b.semesterIds||(b.semesterId?[b.semesterId]:[]),subjectIds:b.subjectIds||(b.subjectId?[b.subjectId]:[]),topicIds:b.topicIds||[],contentIds:b.contentIds||[]}));S.libraryCollections=[...maps.meta.values()].filter(r=>r.id.startsWith('libcol_')).map(x=>structuredClone(x));S.libraryAnnotations=[...maps.meta.values()].filter(r=>r.id.startsWith('libann_')).map(x=>structuredClone(x));S.libraryCitations=[...maps.meta.values()].filter(r=>r.id.startsWith('libcite_')).map(x=>structuredClone(x));S.libraryFiches=[...maps.meta.values()].filter(r=>r.id.startsWith('libfic_')).map(x=>structuredClone(x));S.libraryTemplates=[...maps.meta.values()].filter(r=>r.id.startsWith('libtpl_')).map(x=>structuredClone(x));S.libraryReading=[...maps.meta.values()].filter(r=>r.id.startsWith('libread_')).map(x=>structuredClone(x));S.exerciseRecords=[...maps.meta.values()].filter(r=>r.id.startsWith('ex')).map(x=>structuredClone(x));S.config={dailyStudyHours:4};S.masteryHistory=[];S.knowledgeEdges=[];S.knowledgePositions=[];S.knowledgePaths=[];S.flashCards=[];S.flashDecks=[];S.flashReviews=[];S.contentReviewHistory=[];};
const DB=run('DB');DB.db={transaction(names){const tx={aborted:false,writes:[],abort(){this.aborted=true;this.onabort?.()},objectStore(n){return {getAll(){const r={};queueMicrotask(()=>{r.result=[...maps[n].values()].map(x=>structuredClone(x));r.onsuccess?.()});return r},put(r){tx.writes.push([n,structuredClone(r)])}}}};queueMicrotask(()=>queueMicrotask(()=>{if(!tx.aborted){for(const [n,r] of tx.writes)maps[n].set(r.id,r);tx.oncomplete?.()}}));return tx}};
DB.snapshot=async()=>Object.fromEntries(Object.entries(maps).map(([n,m])=>[n,[...m.values()].map(x=>structuredClone(x))]));
S.reloadAll=async()=>reload();reload();
const UI=run('UI');UI.openModal=o=>modals.push(o);UI.closeModal=()=>{};UI.toast=(...a)=>toasts.push(a);UI.getCheckedValuesFromModal=n=>elements.get(n)||[];run('App.renderCurrentView=()=>{};App.navigate=()=>{}');
function form(values,checks={}){elements.clear();for(const k of A.metadata)elements.set('al_'+k,{value:String(values[k]??'')});for(const k of ['currentPage','totalPages'])elements.set('al_'+k,{value:String(values[k])});elements.set('al_favorite',{checked:!!values.favorite});elements.set('al_file',{files:values.file?[values.file]:[]});for(const n of ['col','sem','sub','topic','content'])elements.set('al_'+n,checks[n]||[])}
const B=run('Bibliography'),R=run('LibraryResearch'),RA=run('ReadingAnalytics');
const clone=x=>JSON.parse(JSON.stringify(x));
const set=(id,value)=>elements.set(id,{value:String(value??'')});
(async()=>{
 const book={id:'r',title:'Biologia celular',author:'Silva, Maria; Souza, Ana',referenceType:'Livro',year:'2020',edition:'2',publisher:'Ciência',publicationPlace:'Rio de Janeiro',doi:'10.1000/demo',isbn:'9781234567890',url:'https://example.org/book',accessDate:'2026-12-21',totalPages:100,hasBinary:false,subjectIds:['s'],contentIds:['c']};
 assert.equal(B.format(book,'ABNT'),'SILVA, Maria; SOUZA, Ana. Biologia celular. 2. ed. Rio de Janeiro: Ciência, 2020. Disponível em: https://doi.org/10.1000/demo. Acesso em: 21 dez. 2026.');
 assert.equal(B.format(book,'APA 7'),'Silva, M., & Souza, A. (2020). Biologia celular (2nd ed.). Ciência. https://doi.org/10.1000/demo');
 const art={...book,referenceType:'Artigo científico',title:'Uma experiência',journal:'Revista',volume:'3',issue:'2',sourcePages:'10–15'};
 assert(B.format(art,'APA 7').includes('Revista, 3(2), 10–15.'));
 assert(B.format(art,'ABNT').includes('v. 3, n. 2, p. 10–15'));assert(B.rich(art,'APA 7').includes('<em>Revista, 3</em>'));
 assert(B.format({...book,author:'Universidade Federal',authorMode:'Institucional'},'APA 7').startsWith('Universidade Federal.'));
 assert(B.format({...book,year:''},'APA 7').includes('(n.d.)'));
 assert.equal(B.citation(book,'APA 7','12',false),'(Silva & Souza, 2020, p. 12)');
 assert.equal(B.citation(book,'ABNT','12',true),'Silva e Souza (2020, p. 12)');
 assert(B.citation({...book,author:'Silva, Maria; Souza, Ana; Costa, João'},'APA 7','',false).includes('et al.'));
 assert(B.missing({referenceType:'Livro',title:'Sem dados'}).includes('editora'));
 // Literal BibTeX, nested groups, delimiters, institution and UTF-8.
 const bib=B.bibtex([book,{...art,title:'A {célula} & DNA',doi:'',isbn:''},{...book,title:'Relatório',referenceType:'Outro',author:'Universidade Federal',authorMode:'Institucional',doi:'',isbn:''}]);
 const parsed=B.parse(bib,'BibTeX');assert.equal(parsed.length,3);assert.equal(parsed[0].title,book.title);assert.equal(parsed[0].author,book.author);assert.equal(parsed[1].title,'A {célula} & DNA');assert.equal(parsed[2].authorMode,'Institucional');assert.equal(parsed[2].referenceType,'Outro');assert.equal(parsed[0].publicationPlace,'Rio de Janeiro');
 assert.equal(B.parse('@article{t,title={A {B} C},year=2020}','BibTeX')[0].title,'A {B} C');
 assert.throws(()=>B.parse('@article{x,title=macro}','BibTeX'),/Macros/);
 assert.throws(()=>B.parse('@article{x,title={incomplete}','BibTeX'),/incompleta|Separador/);
 const ris=B.parse(B.ris([book,art,{...book,referenceType:'Dissertação',institution:'UFRJ',publisher:''}]),'RIS');
 assert.equal(ris[0].author,book.author);assert.equal(ris[1].journal,'Revista');assert.equal(ris[1].sourcePages,'10–15');assert.equal(ris[2].institution,'UFRJ');assert.equal(ris[2].referenceType,'Dissertação');
 assert.throws(()=>B.parse('TY  - BOOK\nTI  - Sem ER','RIS'),/incompleta/);
 const json=B.parse(JSON.stringify({format:'orbita-bibliography-1',references:[book]}),'JSON');assert.equal(json.length,1);
 assert.throws(()=>B.parse('{"books":[]}','JSON'),/inválido/);
 const previews=B.preview([book,{...book,title:'Outro DOI igual'}, {title:'<script>',url:'javascript:bad'},null],[]);assert.deepEqual(clone(previews.map(x=>x.status)),['new','duplicate','invalid','invalid']);
 const oldPdf=maps.bookBlobs.get('b').fileName;
 const imported=await B.importSelected([book,book]);assert.equal(imported.created,1);assert.equal(imported.skipped,1);
 const importedId=[...maps.books.keys()].find(x=>x!=='b');assert(importedId);assert.equal(maps.books.get(importedId).hasBinary,false);assert.equal(maps.books.get(importedId).totalPages,0);assert.equal(maps.bookBlobs.get('b').fileName,oldPdf);await B.importSelected([book]);assert.equal(maps.books.size,2);
 // Malformed imports are atomic even after an earlier valid row.
 await assert.rejects(B.importSelected([{title:'Novo',referenceType:'Livro'},{title:'Inválido',url:'javascript:x'}]),/URL/);assert.equal(maps.books.size,2);
 maps.books.set('r',book);reload();
 const src=B.snapshot(book),citation={id:'libcite_test',bookId:'r',source:src,style:'APA 7',kind:'Direta',locator:'12',text:'Trecho <literal>',narrative:false,updatedAt:'2026-12-21T12:00:00Z',deleted:false};
 citation.formatted=B.formatCitation(citation);citation.reference=B.format(src,citation.style);assert(await B.saveRecord(citation,null));assert(!(await B.saveRecord({...citation,text:'Conflito'},null)));assert(B.citationRows(B.citations()).includes('&lt;literal&gt;'));
 const fiche={id:'libfic_test',bookId:'r',source:src,title:'Fichamento de teste',templateId:'Resumo',templateName:'Resumo',locator:'12',subjectId:'s',contentId:'c',citationId:citation.id,sections:B.templates.Resumo.map((label,i)=>({label,text:i===0?'Estrutura da membrana':''})),updatedAt:'2026-12-21T12:00:00Z',deleted:false};
 assert(await B.saveRecord(fiche,null));assert(!(await B.saveRecord({...fiche,id:'libfic_bad',contentId:'missing'},null)));
 assert(B.ficheText(fiche).includes('Fonte: SILVA'));assert(run('GlobalSearch.find("Estrutura da membrana").some(r=>r.cat==="Fichamento estruturado")'));assert(run('GlobalSearch.find("Trecho literal").some(r=>r.cat==="Citação acadêmica")'));assert(run('GlobalSearch.find("Trecho").some(r=>r.cat==="Citação acadêmica")'));
 run('Actions.openNoteModal=()=>{}');await B.toNotebook(fiche.id);await B.toNotebook(fiche.id);assert.equal(maps.notes.size,1);assert.equal([...maps.notes.values()][0].contentId,'c');assert.equal([...maps.notes.values()][0].libraryFicheId,fiche.id);
 await B.removeRecord('fiche',fiche.id);assert.equal(B.fiches().length,0);assert(B.archivedHTML('fiche').includes('Reativar'));await B.reactivate('fiche',fiche.id);assert.equal(B.fiches().length,1);
 B.templateEditor();set('btName','Meu modelo');for(let i=0;i<4;i++)set('btLabel'+i,'Seção '+(i+1));await B.saveTemplate();assert(B.templatesList().some(t=>t.name==='Meu modelo'));
 const tpl=S.libraryTemplates[0];await B.removeTemplate(tpl.id);assert(!B.templatesList().some(t=>t.id===tpl.id));
 const handlers=html=>{const decode=x=>x.replace(/&quot;/g,'"').replace(/&#39;|&#x27;/g,"'").replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&');for(const m of html.matchAll(/\bon(?:click|change|input|keydown)\"?=\"([^\"]*)\"/g))assert.doesNotThrow(()=>new Function('event',decode(m[1])),m[0])};
 for(const t of ['references','fiches','documents','analytics']){A.tab=t;const html=A.render();assert(html.includes('Biblioteca acadêmica'));handlers(html)}
 B.editCitation(citation.id);handlers(modals.at(-1).bodyHTML);handlers(modals.at(-1).footerHTML);B.editFiche(fiche.id);handlers(modals.at(-1).bodyHTML);B.importDialog();handlers(modals.at(-1).bodyHTML);
 A.details('r');assert(modals.at(-1).bodyHTML.includes('Criar citação'));assert(B.context('s','c').includes('Fichamento de teste'));
 const snapshot=await DB.snapshot(),data=run('BackupManager').metadata(snapshot);assert(data.meta.some(x=>x.id===fiche.id));assert(data.meta.some(x=>x.id===citation.id));assert(data.meta.some(x=>x.id===tpl.id));await A.removeBook('r');assert(maps.books.has('r'));
 // Derived reports distinguish unique pages, date activity, editions and visits.
 S.libraryReading=[{bookId:'r',date:'2026-12-19',fingerprint:'old',studied:[1,1,2],visited:[1],manual:[]},{bookId:'r',date:'2026-12-20',fingerprint:'old',studied:[1],visited:[1,2],manual:[]},{bookId:'r',date:'2026-12-20',fingerprint:'manual',studied:[1],visited:[],manual:[1]},{bookId:'r',date:'2026-11-01',fingerprint:'old',studied:[99],visited:[]}];let agg=RA.aggregate({period:7,today:'2026-12-21',subject:'s'});assert.equal(agg.totals.studied,3);assert.equal(agg.totals.activity,4);assert.equal(agg.totals.activeDays,2);assert.equal(agg.totals.visited,2);assert.equal(RA.aggregate({period:7,today:'2026-12-21',version:'manual'}).totals.studied,1);assert.equal(RA.aggregate({period:7,today:'2026-12-21',subject:'missing'}).totals.studied,0);assert.equal(RA.days(3,'2024-03-01')[1],'2024-02-29');
 // Search local fake PDF, no writes or fabricated reading activity.
 DB.get=async(n,id)=>maps[n].get(id);
 const pages=['Célula e membrana plasmática','DNA e núcleo',''], destroyed=[];
 const engine={GlobalWorkerOptions:{},getDocument(opts){assert.equal(opts.isEvalSupported,false);return {promise:Promise.resolve({numPages:pages.length,getPage:async p=>({getTextContent:async()=>({items:[{str:pages[p-1]}]}),cleanup(){}})}),destroy:async()=>destroyed.push(1)}}};
 assert(R.match('célula plasmática','CELULA','phrase'));assert(!R.match('célula','célula DNA','all'));assert(R.match('célula','dna CELULA','any'));
 await R.scan([S.books.find(b=>b.id==='b')],'celula membrana','all',engine);assert.equal(R.results.length,1);assert.equal(R.results[0].page,1);assert(R.logs[0].message.includes('2 com texto'));assert.equal(destroyed.length,1);assert.equal(R.running,false);
 R.maxPages=1;await R.scan([S.books.find(b=>b.id==='b')],'celula','phrase',engine);assert(R.status.includes('parcial'));R.maxPages=4000;
 let unblock;const waiting=new Promise(r=>unblock=r);const engine2={GlobalWorkerOptions:{},getDocument(){return {promise:waiting,destroy:async()=>unblock({numPages:0})}}};const scan=R.scan([S.books.find(b=>b.id==='b')],'dna','phrase',engine2);while(!R.task)await new Promise(r=>setTimeout(r,0));R.cancel();await scan;assert(R.status.startsWith('Pesquisa interrompida'));assert.equal(R.results.length,0);
 console.log('PASS: formatação ABNT/APA, BibTeX/RIS/JSON, prévia e importação atômica sem sobrescrita, citações, fichamentos, modelos, arquivamento, caderno, pesquisa global, backup, análise por período/versão, busca textual local, cobertura, limites e cancelamento (IDB/DOM/PDF.js simulados)');
})().catch(e=>{console.error(e);process.exitCode=1});
