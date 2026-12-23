const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),crypto=require('node:crypto').webcrypto;
const root='https://orbitaspace.github.io/orbitaspace/', handlers={}, stores=new Map();
let network=true, fail='', corrupt='', calls=[], claimed=false, skipped=false, windows=[{id:'a',url:root}];
const caches={has:async k=>stores.has(k),keys:async()=>[...stores.keys()],open:async k=>{if(!stores.has(k))stores.set(k,new Map());const m=stores.get(k);return {match:async u=>{const r=m.get(u);if(!r)return;const copy=r.clone();m.set(u,r.clone());return copy},put:async(u,r)=>m.set(u,r.clone())}},delete:async k=>stores.delete(k)};
const ctx={URL,Response,crypto,caches,fetch:async u=>{u=typeof u==='string'?u:u.url;calls.push(u);if(u.includes('/pdf.js/')&&!u.startsWith('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/'))return new Response('not found',{status:404});if(!network||fail&&u.includes(fail))throw Error('network');return new Response(u.startsWith(root)&&! (corrupt&&u.includes(corrupt))?fs.readFileSync(new URL(u).pathname.slice(new URL(root).pathname.length)): 'resource '+u)},self:{registration:{scope:root},addEventListener:(k,v)=>handlers[k]=v,skipWaiting:async()=>{skipped=true},clients:{claim:async()=>{claimed=true},matchAll:async()=>windows}}};
vm.createContext(ctx);vm.runInContext(fs.readFileSync('sw.js','utf8'),ctx);
const lifecycle=async k=>{let p;handlers[k]({waitUntil:v=>p=v});await p};
const request=(url,mode='cors',method='GET',auth=false)=>{let p;handlers.fetch({request:{url,mode,method,headers:new Headers(auth?{Authorization:'Bearer test'}:{})},respondWith:v=>p=v});return p};
const message=async(type='ORB_OFFLINE_STATUS',id='a')=>{let p,result;handlers.message({data:{type},source:{id},ports:[{postMessage:v=>result=v}],waitUntil:v=>p=v});await p;return result};
const old='orbita-shell-160-v1', current='orbita-shell-220-v1';
(async()=>{
 await (await caches.open(old)).put(root+'core/app.js?v=0722',new Response('old app'));await (await caches.open('orbita-shell-170-v1')).put(root+'core/app.js?v=170',new Response('consolidated app'));await (await caches.open('orbita-shell-1701-v1')).put(root+'core/app.js?v=1701',new Response('guide app'));await caches.open('orbita-shell-043-v1');await caches.open('orbita-shell-041-v1');await caches.open('orbita-shell-042-v1');await caches.open('orbita-shell-044-v1');await caches.open('unrelated');await caches.open('orbita-shell-0432-v1');await caches.open('orbita-shell-0431-v1');
 network=false;await assert.rejects(lifecycle('install'));assert(!stores.has(current));assert(stores.has(old));network=true;fail='pdf.worker.min.js';await assert.rejects(lifecycle('install'));assert(!stores.has(current));assert(stores.has(old));assert(!skipped);
 fail='';corrupt='core/app.js';await assert.rejects(lifecycle('install'));assert(!stores.has(current));assert(stores.has(old));corrupt='';
 await lifecycle('install');assert(!skipped);assert((await message()).ready);assert.equal((await message()).version,'22.0');
 windows.push({id:'b',url:root});assert.equal((await message('ORB_ACTIVATE_UPDATE')).reason,'clients');assert(!skipped);windows.pop();assert.equal((await message('ORB_ACTIVATE_UPDATE','b')).reason,'clients');
 const m=stores.get(current);m.delete(root+'assets/vendor/jszip.min.js?v=220');assert.equal((await message('ORB_ACTIVATE_UPDATE')).reason,'cache');assert(!skipped);assert((await message('ORB_OFFLINE_REPAIR')).ready);
 assert((await message('ORB_ACTIVATE_UPDATE')).accepted);assert(skipped);await lifecycle('activate');assert(claimed);assert(stores.has(old));assert(!stores.has('orbita-shell-0432-v1'));assert(stores.has('unrelated'));assert(!stores.has('orbita-shell-0431-v1'));assert(!stores.has('orbita-shell-041-v1'));assert(!stores.has('orbita-shell-042-v1'));assert(!stores.has('orbita-shell-043-v1'));assert(stores.has('orbita-shell-044-v1'));
 const html=fs.readFileSync('index.html','utf8');for(const [,u] of html.matchAll(/(?:src|href)="([^"#]+)"/g)){if(u.startsWith('https:')&&!u.includes('pdf.min.js'))continue;if(u.startsWith('data:'))continue;assert((await request(new URL(u,root).href)).ok,u);}
 network=false;const before=calls.length;assert.equal(await (await request(root+'core/app.js?v=170')).text(),'consolidated app');assert((await request(root+'modules/help-guides.js?v=220')).ok);assert.equal(await (await request(root+'core/app.js?v=1701')).text(),'guide app');for(const asset of ['tesseract.min.js?v=220','worker.min.js','tesseract-core-lstm.js','tesseract-core-lstm.wasm','eng.traineddata.gz'])assert((await request(root+'assets/vendor/ocr/'+asset)).ok);assert((await (await request(root,'navigate')).text()).includes('22.0'));assert((await request(root+'assets/vendor/jszip.min.js?v=220')).ok);assert((await request('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js')).ok);assert.equal((await request(root+'assets/vendor/pdf.worker.offline.js')).headers.get('Content-Type'),'application/javascript; charset=utf-8');assert.equal(await (await request(root+'core/app.js?v=0722')).text(),'old app');assert.equal((await request(root+'core/app.js?v=999')).status,503);assert.equal(calls.length,before);
 for(const u of ['https://accounts.google.com/gsi/client','https://www.googleapis.com/drive/v3/files',root+'private.json'])assert.equal(request(u),undefined);assert.equal(request(root+'index.html','cors','POST'),undefined);assert.equal(request(root+'index.html','cors','GET',true),undefined);
 m.set(root+'core/app.js?v=220',new Response('corrupted'));assert.equal((await message()).ready,false);assert.equal((await message('ORB_OFFLINE_REPAIR')).ready,false);network=true;assert((await message('ORB_OFFLINE_REPAIR')).ready);assert((await message()).ready);
 m.set(root+'assets/vendor/ocr/tesseract-core-lstm.wasm',new Response('bad wasm'));assert.equal((await message()).ready,false);assert((await message('ORB_OFFLINE_REPAIR')).ready);m.set(root+'assets/vendor/pdf.worker.offline.js',new Response('wrong worker'));assert.equal((await message()).ready,false);assert((await message('ORB_OFFLINE_REPAIR')).ready);assert((await message()).ready);
 // Native notification navigation: simulate the SW click event and existing/new windows.
 let clickWait,closed=false,posted=null,opened=null;
 ctx.self.clients.matchAll=async()=>[{url:root,focused:true,focus:async()=>{},postMessage:v=>posted=v}];
 ctx.self.clients.openWindow=async url=>{opened=url};
 const note={tag:'orbita-calendar-21-test',data:{orbitaCalendar21:true,day:'2026-12-23'},close:()=>closed=true};
 handlers.notificationclick({notification:note,waitUntil:p=>clickWait=p});await clickWait;
 assert(closed&&posted.type==='ORB_CALENDAR_OPEN'&&posted.day==='2026-12-23'&&!opened);
 ctx.self.clients.matchAll=async()=>[];handlers.notificationclick({notification:note,waitUntil:p=>clickWait=p});await clickWait;
 assert.equal(opened,root+'index.html?calendarDay=2026-12-23');
 console.log('PASS: click de popup (Service Worker simulado), foco e abertura da data selecionada');
 let shown,wait;ctx.self.registration.showNotification=async(t,o)=>shown=[t,o];
 handlers.push({data:{json:()=>({orbitaPush22:true,day:'2026-12-23',job:'b'.repeat(64),test:false})},waitUntil:p=>wait=p});await wait;
 assert(shown[0].includes('lembrete importante')&&shown[1].data.day==='2026-12-23'&&shown[1].tag.includes('push-'));
 handlers.push({data:{json:()=>({orbitaPush22:true,day:'2026-12-23',job:'test_'+'a'.repeat(32),test:true})},waitUntil:p=>wait=p});await wait;assert(shown[0].includes('teste em segundo plano'));
 console.log('PASS: evento push do Service Worker, exibição e teste em segundo plano (API simulada)');
 
 console.log('PASS: instalação interrompida, hash incorreto, espera sem skipWaiting, versão, múltiplas janelas, origem da autorização, cache incompleto, reparo, ativação autorizada, limpeza seletiva, cobertura HTML, abertura offline, JSZip, PDF.js, worker, cache anterior, isolamento de versão, isolamento privado, corrupção e recuperação');
})().catch(e=>{console.error(e);process.exitCode=1});
