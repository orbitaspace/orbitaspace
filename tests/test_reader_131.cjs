const vm=require('node:vm'),fs=require('fs'),assert=require('node:assert/strict');
const nodes=new Map(),feedback={textContent:''};nodes.set('pdfStudioFeedback',feedback);const searchResult={innerHTML:''},searchInput={value:'membrana'},panel={hidden:false,innerHTML:''};nodes.set('pdfSearchResults',searchResult);nodes.set('pdfSearchInput',searchInput);nodes.set('pdfStudioPanel',panel);
const calls=[],book={id:'b',title:'Leitura',pdfFingerprint:'hash',currentPage:1,totalPages:3};let rows=[];
const pages=['Membrana plasmática <script>','Células e tecidos','MEMBRANA e transporte'],pdf={numPages:pages.length,getPage:async n=>({getTextContent:async()=>({items:[{str:pages[n-1],hasEOL:true}]})})};
const lib={e:s=>String(s??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'),a:s=>JSON.stringify(s),button:(l,c)=>'<button>'+l+'</button>',norm:s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim(),hash:async()=> 'hash',markFingerprint:async()=>true,recordReading:async(...args)=>calls.push(args),annotations:()=>rows};
const pdfReader={currentBook:book,pdfDoc:pdf,pageNum:1,generation:1,renderSerial:1,renderBookmarksBar(){}};
const ctx=vm.createContext({AcademicLibrary:lib,PDFReader:pdfReader,State:{books:[book]},document:{getElementById:k=>nodes.get(k)||null},Utils:{todayISO:()=> '2026-12-21',uuid:()=> 'id'},UI:{toast(){}},confirm:()=>true,structuredClone,console,prompt:()=> 'Renomeado'});vm.runInContext(fs.readFileSync('modules/reader-studio.js','utf8')+'\nthis.r=ReaderStudio',ctx);const r=ctx.r;
(async()=>{
 await r.begin('b',new ArrayBuffer(1),1);assert.equal(r.fingerprint,'hash');assert(r.compatible);
 await r.onPage(1,1,1);await r.onPage(1,1,1);assert.equal(calls.length,1);assert.equal(calls[0][2],1);await r.onPage(2,1,1);assert.equal(calls.length,2);await r.onPage(3,2,1);assert.equal(calls.length,2);
 await r.markStudied();assert.equal(calls.at(-1)[3],true);await r.unmarkStudied();assert.equal(calls.at(-1)[5],true);
 await r.search();assert.equal(r.searchResults.length,2);assert.equal(r.searchResults[1].page,3);assert(searchResult.innerHTML.includes('&lt;script&gt;'));assert(!searchResult.innerHTML.includes('<script>'));
 assert.equal(r.textFrom({items:[{str:'A',hasEOL:true},{str:'B'}]}),'A\nB');assert(r.snippets('Ácido nucléico','acido'));assert.equal(r.snippets('A','B'),null);
 const rect=r.rect({x:.8,y:.7},{x:.2,y:.1});assert.equal(rect.x,.2);assert(Math.abs(rect.w-.6)<1e-9);
 rows=[{id:'1',bookId:'b',page:2,fingerprint:'hash'},{id:'2',bookId:'b',page:2,fingerprint:'other'},{id:'3',bookId:'b',page:2,fingerprint:null},{id:'4',bookId:'x',page:2,fingerprint:'hash'}];assert.deepEqual(Array.from(r.pageAnnotations(2),x=>x.id),['1','3']);
 let release;pdfReader.pdfDoc={numPages:2,getPage:()=>new Promise(ok=>release=ok)};searchInput.value='abc';const search=r.search();r.cancelSearch();release({getTextContent:async()=>({items:[{str:'abc'}]})});await search;assert.equal(r.searchResults.length,0);assert(r.searchStatus.includes('interrompida'));
 r.reset();assert.equal(r.fingerprint,null);assert.equal(r.renderedPage,0);assert.equal(r.searchResults.length,0);
 console.log('PASS: identificação do PDF, registro único por página, marcação explícita, pesquisa e escape, cancelamento, extração textual, coordenadas normalizadas, separação de versões e reset (PDF.js/DOM simulados)');
})().catch(e=>{console.error(e);process.exitCode=1});
