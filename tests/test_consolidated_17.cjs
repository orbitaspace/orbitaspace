const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm'),crypto=require('node:crypto').webcrypto;
// Node adapter for the browser Blob input; use the same bundled JSZip implementation.
global.FileReader=class {readAsArrayBuffer(blob){blob.arrayBuffer().then(a=>{this.result=a;this.onload?.({target:this})},e=>this.onerror?.(e))}};
const JSZip=require('../assets/vendor/jszip.min.js');
const stores=['meta','semesters','subjects','contents','books','bookBlobs','notes','grades','attendance','projects'];
let data={meta:[{id:'course_config',schemaVersion:'2.2',courseName:'Biologia'},{id:'student_profile',name:'Teste'},{id:'fcdeck_x',name:'Deck'},{id:'contentreview_a',title:'Histórico'},{id:'knowledge_suggestion_%5B%22x%22%5D',deleted:false}],semesters:[{id:'s',name:'Semestre'}],subjects:[{id:'d',semesterId:'s',name:'Biofísica',topics:[{id:'t',title:'Tópico'}]}],contents:[{id:'c',subjectId:'d',topicId:'t',title:'Célula'}],books:[{id:'b',title:'Livro',hasBinary:true,fileSize:8}],bookBlobs:[{id:'b',blob:new Blob(['%PDF-1.7'],{type:'application/pdf'}),fileName:'b.pdf'},{id:'detached_x',detached:true,originalId:'deleted',blob:new Blob(['%PDF-1.4'],{type:'application/pdf'}),fileName:'d.pdf'}],notes:[],grades:[],attendance:[],projects:[]};
const clone=x=>structuredClone(x), txs=[], notices=[];let confirmHook=()=>true;
const fakeDB={transaction(names,mode){
 const list=Array.isArray(names)?Array.from(names):[names],staged=clone(data);txs.push({names:list,mode});let pending=0,aborted=false,scheduled=false;
 const finish=()=>{if(pending||aborted||scheduled)return;scheduled=true;setImmediate(()=>{scheduled=false;if(aborted||pending)return;if(mode==='readwrite')for(const n of list)data[n]=staged[n];tx.oncomplete?.()})};
 const queue=fn=>{const q={};pending++;setImmediate(()=>{if(aborted)return;try{q.result=fn();q.onsuccess?.()}catch(e){q.error=e;tx.error=e;tx.abort()}finally{pending--;finish()}});return q};
 const tx={error:null,abort(){if(aborted)return;aborted=true;this.onabort?.()},objectStore(n){if(!list.includes(n))throw Error('store not available');return {getAll:()=>queue(()=>clone(staged[n])),clear:()=>queue(()=>{staged[n]=[]}),put:r=>queue(()=>{const arr=staged[n],i=arr.findIndex(x=>x.id===r.id);if(i<0)arr.push(clone(r));else arr[i]=clone(r);return r.id})}}};finish();return tx;
}};
const box={innerHTML:''};
const ctx=vm.createContext({console,Blob,Uint8Array,Uint32Array,structuredClone,crypto,JSZip,localStorage:{getItem:()=>null,setItem(){}},UI:{syncHeaderAndBadges(){},toast:(m,t)=>notices.push([m,t])},App:{renderCurrentView(){}},Utils:{todayISO:()=> '2026-12-22',escapeHTML:s=>String(s)},confirm:()=>confirmHook(),document:{getElementById:()=>box},setTimeout,clearTimeout});
for(const f of ['core/database.js','core/state.js','services/detached-pdfs.js','services/backup.js'])vm.runInContext(fs.readFileSync(f,'utf8'),ctx,{filename:f});
const run=s=>vm.runInContext(s,ctx),DB=run('DB'),S=run('State'),B=run('BackupManager');DB.db=fakeDB;
async function main(){
 const meta=await DB.metadataSnapshot();assert(!('bookBlobs' in meta));assert(!txs.at(-1).names.includes('bookBlobs'));await S.reloadAll();assert.equal(S.subjects[0].name,'Biofísica');assert.equal(S.flashDecks.length,1);assert.equal(S.knowledgeDismissals.length,1);assert.equal(S.contentReviewHistory.length,1);assert.equal(S.getSubjectById('d').name,'Biofísica');
 assert.equal((await B.buildMetadataPayload()).schemaVersion,'2.2');assert(!txs.at(-1).names.includes('bookBlobs'));
 const old=await DB.snapshot();data.notes.push({id:'concurrent',title:'Nova nota'});await assert.rejects(DB.replaceAll(old,old),/Dados locais mudaram/);assert(data.notes.some(x=>x.id==='concurrent'));assert.equal(await data.bookBlobs[0].blob.text(),'%PDF-1.7');
 const bad=clone(data);bad.notes.push({id:'concurrent'});await assert.rejects(DB.replaceAll(bad),/duplicado/);assert.equal(data.notes.length,1);
 const metadata=B.metadata(await DB.snapshot());B.validate(metadata);const injection=clone(metadata);injection.contents[0].id='x" onclick="bad';assert.throws(()=>B.validate(injection),/inválido/);assert(!B.safeId('../file')&&!B.safeId('x\\y')&&!B.safeId('x&y'));assert(B.safeId('knowledge_suggestion_%5B%22x%22%5D'));
 assert.equal(await B.checksum(new Blob(['123456789'])),'cbf43926');
 let output;B.triggerDownload=(blob,name)=>{output=blob;assert(name.endsWith('.zip'))};await B.exportZIP();assert(output instanceof Blob,JSON.stringify(notices));
 const zip=await JSZip.loadAsync(await output.arrayBuffer()),manifest=await B.readManifest(zip);
 assert(manifest.entries.has('database.json')&&manifest.entries.has('pdfs/b.pdf')&&manifest.entries.has('detached/detached_x.pdf'));
 const imported=JSON.parse(await (await B.verifiedEntry(zip,'database.json',manifest)).text());
 assert(await B.applyRestoredData(imported,zip,manifest));assert.equal(await data.bookBlobs.find(x=>x.id==='b').blob.text(),'%PDF-1.7');assert.equal(await data.bookBlobs.find(x=>x.detached).blob.text(),'%PDF-1.4');
 // Same-length mutation must fail integrity checking before replacing data.
 const corrupt=await JSZip.loadAsync(await output.arrayBuffer());corrupt.file('pdfs/b.pdf','%PDF-1.8');const m=await B.readManifest(corrupt),corruptData=JSON.parse(await(await B.verifiedEntry(corrupt,'database.json',m)).text());
 await assert.rejects(B.applyRestoredData(corruptData,corrupt,m),/Integridade do ZIP/);assert.equal(await data.bookBlobs.find(x=>x.id==='b').blob.text(),'%PDF-1.7');
 // Old ZIP without integrity.json is still readable.
 const legacy=await JSZip.loadAsync(await output.arrayBuffer());legacy.remove('integrity.json');assert.equal(await B.readManifest(legacy),null);assert(await B.applyRestoredData(imported,legacy));
 // A concurrent note created during confirmation is not overwritten.
 const restoring=B.metadata(await DB.snapshot());confirmHook=()=>{data.notes.push({id:'new_note',title:'Criada em outra aba'});return true};await assert.rejects(B.applyRestoredData(restoring,null),/Dados locais mudaram/);assert(data.notes.some(x=>x.id==='new_note'));
 // Same-size PDF bytes are not in the metadata signature: JSON preserves the newest local blob.
 confirmHook=()=>{data.bookBlobs.find(x=>x.id==='b').blob=new Blob(['%PDF-1.9'],{type:'application/pdf'});return true};
 assert(await B.applyRestoredData(B.metadata(await DB.snapshot()),null));assert.equal(await data.bookBlobs.find(x=>x.id==='b').blob.text(),'%PDF-1.9');
 const html=fs.readFileSync('index.html','utf8'),views=fs.readFileSync('modules/views.js','utf8');assert(!html.includes('biophysics-template.js'));assert(!views.includes('BiophysicsTemplate.load')&&!views.includes('Carregar Template Biofísica'));assert(data.subjects.some(s=>s.name==='Biofísica'));
 // Check SW bounded parallelism separately, with real asynchronous work.
 const sw=vm.createContext({URL,self:{registration:{scope:'https://test.invalid/'},addEventListener(){}},crypto,setTimeout});vm.runInContext(fs.readFileSync('sw.js','utf8'),sw);
 let count=0,peak=0;const results=await vm.runInContext('boundedSettled',sw)(Array.from({length:25},(_,i)=>i),5,async i=>{count++;peak=Math.max(peak,count);await new Promise(r=>setTimeout(r,2));count--;if(i===5)throw Error('falha simulada');return i});
 assert.equal(peak,5);assert.equal(results.length,25);assert.equal(results[5].status,'rejected');assert.equal(results[24].value,24);
 console.log('PASS: leitura atômica sem PDFs, classificação/índice, segurança de IDs, CRC32 de referência, ZIP real com manifesto, restauração com PDF/desvinculado, ZIP legado, corrupção de mesmo tamanho, conflito em transação, PDF local mais recente em JSON, template removido sem alterar conteúdo, concorrência offline limitada.');
}
main().catch(e=>{console.error(e);process.exitCode=1});
