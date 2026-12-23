const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const src=fs.readFileSync('core/profiles23.js','utf8'),reg='orbita23_profiles_registry:',pre='orbita23_profile:',a='a'.repeat(32),b='b'.repeat(32),c='c'.repeat(32);
const stor=m=>({get length(){return m.size},key:i=>[...m.keys()][i]??null,getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)});
const l=new Map(),ss=new Map(),dbs=new Map(),deleted=[],held=new Set(),notes=[];
const local=stor(l),session=stor(ss);
const names=['orbita_Universal_DB','orbita_writing_sources_19','orbita-calendar-popup-ledger-21','orbita_pdf_index_18'];
const dbName=(n,p)=>p==='legacy'?n:n+'__profile_'+p;
const put=(id,name,drive='')=>local.setItem(reg+id,JSON.stringify({id,name,drive,createdAt:1}));
const state=p=>JSON.parse(local.getItem(reg+p)||'null');
for(const [p,name,drive] of [[a,'Aluno A','account-a'],[b,'Aluno B','account-b'],[c,'Aluno C','account-c']]){
 put(p,name,drive);local.setItem(pre+p+':key',name);session.setItem(pre+p+':draft',name);
 for(const n of names)dbs.set(dbName(n,p),new Map([['data',name]]));
}
for(const n of names)dbs.set(n,new Map([['data','original']]));
l.set('originalKey','original');ss.set('originalSession','original');
dbs.set('orbita23_drive_bindings',new Map([['profile:'+a,'account-a'],['account:account-a',a],['profile:'+b,'account-b'],['account:account-b',b],['profile:'+c,'account-c'],['account:account-c',c]]));
dbs.set('orbita23_push_owner',new Map());
let failName='',swSafe=true,confirmYes=true,backup=0,originalDownloads=0;
const indexedDB={
 open(n){const r={};setImmediate(()=>{let fresh=!dbs.has(n);if(fresh)dbs.set(n,new Map());const rows=dbs.get(n);r.result={createObjectStore(){},close(){},transaction(){const tx={error:null},q=[],working=new Map(rows),store={get(k){const req={};q.push(()=>{req.result=working.get(k);req.onsuccess?.()});return req},delete(k){working.delete(k)},put(v,k){working.set(k,v)}};tx.objectStore=()=>store;setImmediate(()=>{for(const fn of q)fn();rows.clear();for(const [k,v] of working)rows.set(k,v);tx.oncomplete?.()});return tx}};if(fresh)r.onupgradeneeded?.();r.onsuccess?.()});return r},
 deleteDatabase(n){const r={};deleted.push(n);setImmediate(()=>{if(failName===n){r.onblocked?.();return}dbs.delete(n);r.onsuccess?.()});return r}
};
class MessageChannel{constructor(){this.port1={close(){}};this.port2={send:(data)=>this.port1.onmessage?.({data})}}}
const navigator={locks:{request(name,opts,fn){if(held.has(name))return Promise.resolve(fn(null));held.add(name);return Promise.resolve(fn({name})).finally(()=>held.delete(name))}},serviceWorker:{controller:{postMessage(data,[port]){assert.equal(data.type,'ORB_PROFILE_MANAGEMENT_CHECK');setImmediate(()=>port.send({version:'23.2',safe:swSafe}))}},getRegistration:async()=>({getNotifications:async()=>[{data:{profile:a},close(){notes.push(a)}},{data:{profile:b},close(){notes.push(b)}}]})}};
function boot(p='legacy'){
 let modal,warning;
 const ctx={URL,Blob,MessageChannel,setTimeout,clearTimeout,indexedDB,navigator,window:{localStorage:local,sessionStorage:session},location:{href:'https://orbitaspace.github.io/orbitaspace/?orbitaProfile='+p,assign(){}},history:{state:null,replaceState(){}},Utils:{escapeHTML:s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;'),todayISO:()=> '2026-12-23'},UI:{openModal(x){modal=x},toast(m){warning=m},closeModal(){}},document:{getElementById(){return null}},State:{subjects:[]},confirm:()=>confirmYes,FormData:class{constructor(x){this.x=x}get(k){return this.x[k]??null}},JSZip:class{file(n,f){assert(!n.includes('/'));assert(f instanceof Blob)}async generateAsync(){return new Blob(['zip'])}},BackupManager:{async exportZIP(){backup++},triggerDownload(){originalDownloads++}},WritingSource:{async op(){return [{name:'../arquivo.docx',file:new Blob(['original'])}]}}};
 vm.createContext(ctx);vm.runInContext(src,ctx);return {p:ctx.Profile23,modal:()=>modal,warning:()=>warning}
}
function ev(p,name,accept='on'){return {preventDefault(){},currentTarget:{dataset:{p23:p},spaceName:name,accept}}}
(async()=>{
 const {p,modal,warning}=boot();p.manage();assert.match(modal().bodyHTML,/Arquivar/);assert.match(modal().bodyHTML,/Excluir/);assert.match(modal().bodyHTML,/Backup ZIP/);
 await p.backupCurrent();await p.backupCurrent(true);assert.equal(backup,1);assert.equal(originalDownloads,1);
 await p.deleteSpace(ev('legacy','Meu espaço original'));assert.equal(deleted.length,0);
 await boot(a).p.deleteSpace(ev(a,'Aluno A'));assert.equal(deleted.length,0);
 p.confirmDelete(a);assert.match(modal().bodyHTML,/Confirme|Confirmar exclusão definitiva/);
 await p.deleteSpace(ev(a,'errado'));await p.deleteSpace(ev(a,'Aluno A',''));assert.equal(deleted.length,0);
 confirmYes=false;await p.archive(a);assert.equal(state(a).status,undefined);confirmYes=true;
 swSafe=false;await p.archive(a);assert.match(warning(),/Feche todas/);assert.equal(state(a).status,undefined);swSafe=true;
 held.add('orbita23-space:'+a);await p.deleteSpace(ev(a,'Aluno A'));assert.match(warning(),/outra aba/);assert.equal(deleted.length,0);held.delete('orbita23-space:'+a);
 // An open space acquires its shared lifetime guard, so management cannot take it.
 const other=boot(c).p;assert(await other.acquire());await p.archive(c);assert.match(warning(),/outra aba/);held.delete('orbita23-space:'+c);
 local.setItem(pre+a+':orbita_webpush_private_22',JSON.stringify({active:true}));await p.archive(a);assert.match(warning(),/Web Push/);assert.equal(state(a).status,undefined);local.removeItem(pre+a+':orbita_webpush_private_22');
 dbs.get('orbita23_push_owner').set('current',{profile:a});await p.deleteSpace(ev(a,'Aluno A'));assert.match(warning(),/Web Push/);assert.equal(deleted.length,0);dbs.get('orbita23_push_owner').set('current',{profile:b});
 await p.archive(a);assert.equal(state(a).status,'archived');assert(!p.known(a));assert(boot(a).p.invalidRoute);assert.equal(deleted.length,0);assert(dbs.has(dbName(names[0],a)));assert.equal(l.get(pre+a+':key'),'Aluno A');
 await p.archive(a,true);assert(p.known(a));assert.equal(state(a).status,'active');
 // Failure mid transaction leaves an irreversible marker and retry only.
 failName=dbName(names[1],a);await p.deleteSpace(ev(a,'Aluno A'));assert.equal(state(a).status,'deleting');assert(!dbs.has(dbName(names[0],a)));assert(dbs.has(failName));assert(!p.known(a));await p.archive(a,true);assert.equal(state(a).status,'deleting');
 failName='';p.confirmDelete(a);assert.match(modal().title,/Retomar/);await p.deleteSpace(ev(a,'Aluno A'));
 assert.equal(state(a),null);assert(!p.known(a));assert.equal(l.get(pre+a+':key'),undefined);assert.equal(ss.get(pre+a+':draft'),undefined);
 for(const n of names){assert(!dbs.has(dbName(n,a)));assert(dbs.has(dbName(n,b)));assert(dbs.has(dbName(n,c)));assert(dbs.has(n))}
 assert(deleted.every(n=>n.endsWith('__profile_'+a)));assert.equal(l.get(pre+b+':key'),'Aluno B');assert.equal(ss.get(pre+b+':draft'),'Aluno B');assert.equal(l.get('originalKey'),'original');assert.equal(ss.get('originalSession'),'original');
 const binding=dbs.get('orbita23_drive_bindings');assert(!binding.has('profile:'+a));assert(!binding.has('account:account-a'));assert.equal(binding.get('account:account-b'),b);assert.equal(dbs.get('orbita23_push_owner').get('current').profile,b);assert(notes.every(n=>n===a));
 // Cannot delete without current worker or lock support; does not touch data.
 swSafe=false;await p.deleteSpace(ev(b,'Aluno B'));assert.equal(state(b).name,'Aluno B');swSafe=true;
 const previous=navigator.locks;delete navigator.locks;await p.deleteSpace(ev(c,'Aluno C'));assert.match(warning(),/bloqueios seguros/);assert(state(c));navigator.locks=previous;
 console.log('PASS: confirmation, protection, backup buttons, archived data, locks, other tabs, Web Push guard, interrupted deletion/retry, exact four DBs, local keys, Drive bindings, isolation (VM/mocked IDB, locks, SW).');
})().catch(e=>{console.error(e);process.exitCode=1});
