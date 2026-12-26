const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),crypto=require('node:crypto').webcrypto;
const stores=['meta','semesters','subjects','contents','books','bookBlobs','notes','grades','attendance','projects'];
const snapshot={schemaVersion:'2.2',...Object.fromEntries(stores.filter(n=>n!=='bookBlobs').map(n=>[n,[]]))};
snapshot.meta=[{id:'course_config',gDriveSyncEnabled:true},{id:'student_profile',preferredName:'Ana',photo:'data:image/jpeg;base64,YWJj'}];
snapshot.semesters=[{id:'sem'}];snapshot.subjects=[{id:'bio',semesterId:'sem'}];snapshot.books=[{id:'book',title:'Livro',hasBinary:true,fileSize:1000}];
const root='root-ab',folder='data-ab',account='account-1',records=new Map(),requests=[];
function file(id,data,props,shared=false){const body=JSON.stringify(data);records.set(id,{id,name:id,mimeType:'application/json',size:String(Buffer.byteLength(body)),shared,trashed:false,appProperties:props,body,createdTime:'2026-12-23T12:00:00Z'});}
file('snap',snapshot,{orbitaSnapshot:'academic-v1'});
const row=(id)=>({id,shared:false,trashed:false,mimeType:'application/vnd.google-apps.folder'});
let currentAccount=account,omitEmpty=true,posts=0;
const response=(v)=>new Response(JSON.stringify(v),{headers:{'Content-Type':'application/json'}});
async function fetchMock(url,options){
 requests.push({url,method:options.method||'GET'});assert.equal(options.headers.Authorization,'Bearer test-token');const u=new URL(url);
 if(u.pathname.endsWith('/about'))return response({user:{permissionId:currentAccount,displayName:'Conta Ana'}});
 if(u.pathname.includes('/upload/')){
  assert.equal(options.method,'POST');const parts=(await options.body.text()).split('\r\n\r\n');const meta=JSON.parse(parts[1].split('\r\n--')[0]),policy=JSON.parse(parts[2].split('\r\n--')[0]);assert.deepEqual(meta.parents,[folder]);assert.equal(meta.appProperties.orbitaAccess,'portable-v1');const id='access-'+(++posts);file(id,policy,meta.appProperties);return response({id,shared:false});
 }
 const q=u.searchParams.get('q');
 if(q){if(q.includes("value='root-v1'"))return response({files:[row(root)]});if(q.includes("value='data-v1'"))return response({files:[row(folder)]});const k=q.includes('orbitaAccess')?'orbitaAccess':'orbitaSnapshot',files=[...records.values()].filter(f=>f.appProperties[k]).reverse().map(({body,...x})=>x);return response(files.length||!omitEmpty?{files}:{});}
 const f=records.get(u.pathname.split('/').pop());return f?new Response(f.body):new Response('missing',{status:404});
}
const localData=new Map(),sessData=new Map(),dbs=new Map();
const storage=m=>({get length(){return m.size},key:i=>[...m.keys()][i]??null,getItem:k=>m.get(String(k))??null,setItem:(k,v)=>m.set(String(k),String(v)),removeItem:k=>m.delete(String(k))});
const local=storage(localData),session=storage(sessData);
const indexedDB={open(name){const r={};setImmediate(()=>{let db=dbs.get(name),fresh=!db;if(fresh){db={stores:new Map()};dbs.set(name,db)}r.transaction={abort(){r.aborted=true;dbs.delete(name)}};r.result={objectStoreNames:[...db.stores.keys()],createObjectStore(n){const m=new Map();db.stores.set(n,m);return {add(v){m.set(v.id,v)}}},close(){},transaction(n){const store=db.stores.get(n),tx={},changes=new Map(store),queue=[];tx.abort=()=>{tx.aborted=true;setImmediate(()=>tx.onabort?.())};tx.objectStore=()=>({get(k){const q={};queue.push(()=>{q.result=changes.get(k);q.onsuccess?.()});return q},put(v,k){changes.set(k,v)},delete(k){changes.delete(k)}});setImmediate(()=>{for(const f of queue){if(tx.aborted)return;f()}if(!tx.aborted){store.clear();for(const [k,v] of changes)store.set(k,v);tx.oncomplete?.()}});return tx}};
 if(fresh)r.onupgradeneeded?.({oldVersion:0});if(r.aborted)r.onerror?.();else r.onsuccess?.()});return r},deleteDatabase(n){const r={};setImmediate(()=>{dbs.delete(n);r.onsuccess?.()});return r}};
const href='https://orbitaspace.github.io/orbitaspace/index.html';
function boot(url=href){
 let assigned,modal,warning;const host={innerHTML:''},message={textContent:''};
 const ctx={URL,URLSearchParams,TextEncoder,crypto,Date,Blob,Response,AbortSignal,AbortController,setTimeout,clearTimeout,setInterval(){},fetch:fetchMock,indexedDB,console,localStorage:local,sessionStorage:session,
 window:{localStorage:local,sessionStorage:session,addEventListener(){},matchMedia:()=>({matches:false}),google:{accounts:{oauth2:{hasGrantedAllScopes:()=>true,initTokenClient(o){return {requestAccessToken(v){assert.equal(v.prompt,'select_account');o.callback({access_token:'test-token',expires_in:3600})}}}}}}},
 history:{state:null,replaceState(_s,_t,u){ctx.location.href=u}},location:{href:url,origin:new URL(url).origin,assign(v){assigned=v},replace(v){assigned=v}},
 document:{getElementById:id=>id==='profileGate233'?{}:id==='profileGateContent'?host:id==='profileGateMessage'?message:null,body:{classList:{add(){}}},documentElement:{setAttribute(){}},addEventListener(){}},
 navigator:{locks:{request:async(n,o,fn)=>fn({name:n})}},Utils:{escapeHTML:s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')},
 UI:{openModal(x){modal=x},closeModal(){},toast(m){warning=m}},State:{subjects:[],profile:null,config:{}},App:{renderCurrentView(){}},confirm:()=>true,FormData:class{constructor(x){this.x=x}get(k){return this.x[k]??null}}};
 vm.createContext(ctx);for(const f of ['core/database.js','services/backup.js','core/profiles23.js','services/google-drive.js'])vm.runInContext(fs.readFileSync(f,'utf8'),ctx);
 return {p:ctx.Profile23,drive:vm.runInContext('GoogleDrive',ctx),host,message,assigned:()=>assigned,modal:()=>modal,warning:()=>warning};
}
const ev=(data={},dataset={})=>({preventDefault(){},currentTarget:{...data,dataset},submitter:{value:'save'}});
(async()=>{
 const first=boot();let author=await first.drive.authorizePortable(),r=await author.read();assert.equal(r.policy,null);assert.equal(r.snapshotId,'snap');assert.equal(posts,0);
 // Create a genuine verifier using WebCrypto, with a leading zero PIN.
 const salt=crypto.getRandomValues(new Uint8Array(16)),key=await crypto.subtle.importKey('raw',new TextEncoder().encode('0074'),'PBKDF2',false,['deriveBits']),bits=await crypto.subtle.deriveBits({name:'PBKDF2',salt,iterations:210000,hash:'SHA-256'},key,256);
 const verifier={v:1,iterations:210000,salt:Buffer.from(salt).toString('hex'),hash:Buffer.from(bits).toString('hex')};
 r=await author.publish('shared',verifier,null);assert.equal(r.policy.mode,'shared');assert.equal(posts,1);assert(!records.get(r.accessId).body.includes('"0074"'));await assert.rejects(()=>author.publish('none',null,null),/mudou/);
 const head=r.accessId;
 // Duplicate version pointing to the same parent must not be silently selected.
 file('branch',{...r.policy},{orbitaAccess:'portable-v1',orbitaAccessParent:'initial'});await assert.rejects(()=>author.read(),/Conflito/);records.delete('branch');
 // Read existing account, wrong PIN, no write, then import under isolated ID.
 first.p.startGate();await first.p.connectExisting();assert.match(first.host.innerHTML,/Ana/);assert.match(first.host.innerHTML,/PIN compartilhado/);
 await first.p.importExisting(ev({pin:'9999'}));assert.match(first.message.textContent,/incorreto/);assert(!first.assigned());assert.equal(first.p.list().length,1);
 await first.p.importExisting(ev({pin:'0074'}));assert(first.assigned(),first.message.textContent);
 const imported=boot(first.assigned()),id=imported.p.id;assert(imported.p.entryAllowed);assert.equal(imported.p.accessMode(id),'shared');assert.equal(imported.p.list().find(x=>x.id===id).drive,account);
 const db=dbs.get(imported.p.dbName('orbita_Universal_DB'));assert.equal(db.stores.size,10);assert.equal(db.stores.get('subjects').get('bio').semesterId,'sem');assert.equal(db.stores.get('bookBlobs').size,0);assert.equal(db.stores.get('books').get('book').hasBinary,false);assert.equal(db.stores.get('meta').get('course_config').gDriveSyncEnabled,undefined);assert.equal(posts,1);assert(localData.has('orbita23_profile:'+id+':orbita-sync37:'+root));
 assert(![...localData.values(),...sessData.values()].some(v=>v.includes('test-token')));
 let gate=boot();gate.p.startGate();await gate.p.connectExisting();assert.match(gate.message.textContent,/já está vinculada/);
 // Local recovery: wrong code doesn't change; correct one is consumed and retains DB.
 await imported.p.generateRecovery(ev({pin:'0074'}));const code=imported.modal().bodyHTML.match(/class="p234-code" tabindex="0">([^<]+)</)[1];assert.equal(code.replaceAll('-','').length,32);
 const pinKey='orbita233_pin:'+id,original=localData.get(pinKey);gate=boot();gate.p.startGate();await gate.p.choose(id);gate.p.recoverScreen(id);
 await gate.p.recoverPin(ev({method:'code',code:'wrong',pin:'5678',repeat:'5678'},{p23:id}));assert.equal(localData.get(pinKey),original);
 await gate.p.recoverPin(ev({method:'code',code,pin:'5678',repeat:'5678'},{p23:id}));assert.notEqual(localData.get(pinKey),original);assert(!localData.has('orbita234_recovery:'+id));assert.equal(gate.p.accessMode(id),'local');assert.equal(dbs.get(imported.p.dbName('orbita_Universal_DB')),db);
 await gate.p.choose(id);await gate.p.enterPin(ev({pin:'5678'},{p23:id}));assert(gate.assigned());
 // Wrong OAuth account cannot reset or refresh. Actual matching account can refresh.
 gate=boot();gate.p.startGate();await gate.p.choose(id);gate.p.recoverScreen(id);currentAccount='wrong-account';const before=localData.get(pinKey);
 await gate.p.recoverPin(ev({method:'google',pin:'1234',repeat:'1234'},{p23:id}));assert.match(gate.message.textContent,/não é a conta/);assert.equal(localData.get(pinKey),before);
 currentAccount=account;await gate.p.refreshAccess(id);assert.equal(gate.p.accessMode(id),'shared');assert.equal(localData.get(pinKey),original);
 // A new browser's preview is invalidated by a changed remote snapshot.
 localData.clear();sessData.clear();dbs.clear();gate=boot();gate.p.startGate();await gate.p.connectExisting();file('snap2',snapshot,{orbitaSnapshot:'academic-v1',orbitaParent:'snap'});
 await gate.p.importExisting(ev({pin:'0074'}));assert.match(gate.message.textContent,/mudou/);assert.equal(gate.p.list().length,1);
 await gate.p.importExisting(ev({pin:'0074'}));assert(gate.assigned(),gate.message.textContent);
 // Publish none/local without a verifier, validate version chain and reject shared policy from wrong account.
 r=await author.publish('none',null,head);assert.equal(r.policy.verifier,null);assert.equal(r.policy.mode,'none');
 r=await author.publish('local',null,r.accessId);assert.equal(r.policy.mode,'local');assert.equal(r.policy.verifier,null);

 // Fresh browser, PIN per device picked independently of the old shared PIN.
 localData.clear();sessData.clear();dbs.clear();gate=boot();gate.p.startGate();await gate.p.connectExisting();assert.match(gate.host.innerHTML,/Crie um PIN local/);
 await gate.p.importExisting(ev({pin:'1234',repeat:'5432'}));assert.equal(gate.p.list().length,1);
 await gate.p.importExisting(ev({pin:'1234',repeat:'1234'}));assert(gate.assigned(),gate.message.textContent);const different=boot(gate.assigned()),pid=different.p.id;assert.equal(different.p.accessMode(pid),'local');
 // Google recovery from the exact account does not remove academic records.
 gate=boot();gate.p.startGate();await gate.p.choose(pid);gate.p.recoverScreen(pid);await gate.p.recoverPin(ev({method:'google',pin:'4321',repeat:'4321'},{p23:pid}));assert.match(gate.message.textContent,/PIN redefinido/);
 await gate.p.choose(pid);await gate.p.enterPin(ev({pin:'4321'},{p23:pid}));assert(gate.assigned());
 assert.equal(dbs.get(different.p.dbName('orbita_Universal_DB')).stores.get('books').size,1);
 r=await author.publish('none',null,r.accessId);
 localData.clear();sessData.clear();dbs.clear();gate=boot();gate.p.startGate();await gate.p.connectExisting();assert.match(gate.host.innerHTML,/preferência publicada é sem PIN/);
 await gate.p.importExisting(ev());assert(gate.assigned(),gate.message.textContent);const free=boot(gate.assigned());assert.equal(free.p.accessMode(free.p.id),'none');
 currentAccount='wrong-account';author=await first.drive.authorizePortable();await assert.rejects(()=>author.read(),/Preferência de acesso inválida/);
 
 assert(requests.filter(x=>x.method==='POST').every(x=>x.url.includes('/upload/')));
 console.log('PASS: simulated OAuth/Drive, immutable PIN preferences, access conflict and stale preview rejection, shared PIN, isolated ten-store academic import, PDF references, duplicate account, offline code and Google identity recovery, refresh and no token persistence.');
})().catch(e=>{console.error(e);process.exitCode=1})
