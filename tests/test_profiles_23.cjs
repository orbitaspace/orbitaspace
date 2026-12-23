const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),crypto=require('node:crypto').webcrypto;
const data=new Map(),session=new Map(),dbs=new Map();
function storage(m){return {get length(){return m.size},key(i){return [...m.keys()][i]??null},getItem(k){return m.get(String(k))??null},setItem(k,v){m.set(String(k),String(v))},removeItem(k){m.delete(String(k))}}}
// Model the IDB API for unit tests; this is not a browser or real IDB implementation.
const indexedDB={open(name){const r={};setImmediate(()=>{let db=dbs.get(name),fresh=!db;if(fresh){db={stores:new Map()};dbs.set(name,db)}r.result={createObjectStore(n){db.stores.set(n,new Map())},close(){},transaction(n){const store=db.stores.get(n),tx={error:null},queue=[],changes=new Map(store),abort=()=>{tx.aborted=true;setImmediate(()=>tx.onabort?.())};tx.abort=abort;const object={get(k){const q={};queue.push(()=>{q.result=changes.get(k);q.onsuccess?.()});return q},put(v,k){changes.set(k,v)},delete(k){changes.delete(k)}};tx.objectStore=()=>object;setImmediate(()=>{for(const f of queue){if(tx.aborted)return;f()}if(!tx.aborted){store.clear();for(const [k,v] of changes)store.set(k,v);tx.oncomplete?.()}});return tx}};if(fresh)r.onupgradeneeded?.();r.onsuccess?.()});return r}};
const local=storage(data),sess=storage(session),src=fs.readFileSync('core/profiles23.js','utf8');
function boot(profile=null){
 const u=new URL('https://orbitaspace.github.io/orbitaspace/');if(profile!==null)u.searchParams.set('orbitaProfile',profile);
 let assigned,modal,closed=0,warning;const ctx={URL,crypto,indexedDB,localStorage:local,sessionStorage:sess,window:{localStorage:local,sessionStorage:sess},history:{state:null,replaceState(st,t,url){ctx.location.href=url}},location:{href:u.href,assign(v){assigned=v}},structuredClone,confirm:()=>true,FormData:class{constructor(e){this.e=e}get(k){return this.e[k]}},Utils:{escapeHTML(s){return s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')}},UI:{openModal(x){modal=x},closeModal(){closed++},toast(m){warning=m}},document:{getElementById(){return null}},State:{subjects:[],contents:[]},navigator:{},console};
 vm.createContext(ctx);vm.runInContext(src,ctx);return {c:ctx,p:ctx.Profile23,assigned:()=>assigned,modal:()=>modal,warning:()=>warning}
}
(async()=>{
 local.setItem('orbita_v2_active_sem','old-sem');local.setItem('draft:original','original secret');sess.setItem('auto','old-auto');
 const old=boot();assert.equal(old.p.id,'legacy');assert.equal(old.p.local.getItem('orbita_v2_active_sem'),'old-sem');assert.equal(old.p.dbName('orbita_Universal_DB'),'orbita_Universal_DB');
 old.p.create({preventDefault(){},currentTarget:{name:'Pessoa <A>'}});const aId=new URL(old.assigned()).searchParams.get('orbitaProfile');assert.match(aId,/^[a-f0-9]{32}$/);
 const a=boot(aId);assert.equal(a.p.local.getItem('orbita_v2_active_sem'),null);assert.equal(a.p.session.getItem('auto'),null);
 a.p.local.setItem('orbita_v2_active_sem','new-sem');a.p.local.setItem('draft:original','my secret');a.p.session.setItem('auto','new-auto');assert.equal(old.p.local.getItem('orbita_v2_active_sem'),'old-sem');assert.equal(old.p.session.getItem('auto'),'old-auto');
 assert.equal(a.p.local.length,2);assert.deepEqual(Array.from({length:a.p.local.length},(_,i)=>a.p.local.key(i)).sort(),['draft:original','orbita_v2_active_sem']);assert(!Array.from({length:old.p.local.length},(_,i)=>old.p.local.key(i)).some(k=>k?.startsWith('orbita23_profile:')));
 for(const n of ['orbita_Universal_DB','orbita-calendar-popup-ledger-21','orbita_writing_sources_19','orbita_pdf_index'])assert.equal(a.p.dbName(n),n+'__profile_'+aId);
 const legacyAgain=boot('legacy');assert.equal(legacyAgain.p.local.getItem('draft:original'),'original secret');
 a.p.manage();assert(a.modal().bodyHTML.includes('Pessoa &lt;A&gt;'));
 a.p.rename({preventDefault(){},currentTarget:{name:'Aluno A'}});assert.equal(a.p.list().find(x=>x.id===aId).name,'Aluno A');
 legacyAgain.p.create({preventDefault(){},currentTarget:{name:'Aluno B'}});const bId=new URL(legacyAgain.assigned()).searchParams.get('orbitaProfile'),b=boot(bId);assert.notEqual(aId,bId);assert.equal(b.p.local.length,0);assert.equal(b.p.list().length,3);
 // Unknown links don't silently select a new unknown workspace; app guard prevents DB opening.
 const unknown=boot('c'.repeat(32));assert(unknown.p.invalidRoute);unknown.p.boot();assert(unknown.modal().title.includes('não encontrado'));
 await old.p.bindDrive('account-one','Conta original');await a.p.bindDrive('account-two','Conta A');assert.equal(old.p.list().find(x=>x.id==='legacy').driveName,'Conta original');assert.equal(a.p.list().find(x=>x.id===aId).driveName,'Conta A');await assert.rejects(()=>b.p.bindDrive('account-one'),/outro espaço/);await assert.rejects(()=>a.p.bindDrive('account-three'),/outra conta/);assert(await a.p.bindDrive('account-two'));
 // A single Web Push registration is owned by one profile at a time.
 assert(await old.p.owner('claim','dev1'));assert(old.p.pushOwned());assert.equal(await a.p.owner('claim','dev2'),false);assert(await old.p.owner('check'));assert(await old.p.owner('release'));assert(await a.p.owner('claim','dev2'));assert(a.p.pushOwned());assert(!old.p.pushOwned());assert.equal(await b.p.owner('claim','dev3'),false);assert(await a.p.owner('release'));assert(await b.p.owner('claim','dev3'));
 // No source data removed during route switch or profile creation.
 assert.equal(old.p.local.getItem('draft:original'),'original secret');assert.equal(a.p.local.getItem('draft:original'),'my secret');assert.equal(b.p.local.getItem('draft:original'),null);a.p.clearPreferences();assert.equal(a.p.local.length,0);assert.equal(old.p.local.getItem('draft:original'),'original secret');assert.equal(b.p.list().length,3);
 console.log('PASS: original keys unchanged, local/session namespacing, DB names, independent registry, escaped labels, unknown route, Drive account binding, exclusive push ownership and preserved previous data (VM/IDB simulated).');
})().catch(e=>{console.error(e);process.exitCode=1});
