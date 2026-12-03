const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),crypto=require('node:crypto').webcrypto;
const root='https://orbitaspace.github.io/orbitaspace/', handlers={}, stores=new Map();
let network=true, fail='', corrupt='', calls=[], claimed=false, skipped=false, windows=[{id:'a',url:root}];
const caches={has:async k=>stores.has(k),keys:async()=>[...stores.keys()],open:async k=>{if(!stores.has(k))stores.set(k,new Map());const m=stores.get(k);return {match:async u=>m.get(u)?.clone(),put:async(u,r)=>m.set(u,r.clone())}},delete:async k=>stores.delete(k)};
const ctx={URL,Response,crypto,caches,fetch:async u=>{u=typeof u==='string'?u:u.url;calls.push(u);if(!network||fail&&u.includes(fail))throw Error('network');return new Response(u.startsWith(root)&&! (corrupt&&u.includes(corrupt))?fs.readFileSync(new URL(u).pathname.slice(new URL(root).pathname.length)): 'resource '+u)},self:{registration:{scope:root},addEventListener:(k,v)=>handlers[k]=v,skipWaiting:async()=>{skipped=true},clients:{claim:async()=>{claimed=true},matchAll:async()=>windows}}};
vm.createContext(ctx);vm.runInContext(fs.readFileSync('sw.js','utf8'),ctx);
const lifecycle=async k=>{let p;handlers[k]({waitUntil:v=>p=v});await p};
const request=(url,mode='cors',method='GET',auth=false)=>{let p;handlers.fetch({request:{url,mode,method,headers:new Headers(auth?{Authorization:'Bearer test'}:{})},respondWith:v=>p=v});return p};
const message=async(type='ORB_OFFLINE_STATUS',id='a')=>{let p,result;handlers.message({data:{type},source:{id},ports:[{postMessage:v=>result=v}],waitUntil:v=>p=v});await p;return result};
const old='orbita-shell-042-v1', current='orbita-shell-043-v1';
(async()=>{
 await (await caches.open(old)).put(root+'core/app.js',new Response('old app'));await caches.open('orbita-shell-041-v1');await caches.open('unrelated');
 fail='pdf.worker.min.js';await assert.rejects(lifecycle('install'));assert(!stores.has(current));assert(stores.has(old));assert(!skipped);
 fail='';corrupt='core/app.js';await assert.rejects(lifecycle('install'));assert(!stores.has(current));assert(stores.has(old));corrupt='';
 await lifecycle('install');assert(!skipped);assert((await message()).ready);assert.equal((await message()).version,'04.3');
 windows.push({id:'b',url:root});assert.equal((await message('ORB_ACTIVATE_UPDATE')).reason,'clients');assert(!skipped);windows.pop();assert.equal((await message('ORB_ACTIVATE_UPDATE','b')).reason,'clients');
 const m=stores.get(current);m.delete(root+'assets/vendor/jszip.min.js?v=043');assert.equal((await message('ORB_ACTIVATE_UPDATE')).reason,'cache');assert(!skipped);assert((await message('ORB_OFFLINE_REPAIR')).ready);
 assert((await message('ORB_ACTIVATE_UPDATE')).accepted);assert(skipped);await lifecycle('activate');assert(claimed);assert(stores.has(old));assert(stores.has('unrelated'));assert(!stores.has('orbita-shell-041-v1'));
 const html=fs.readFileSync('index.html','utf8');for(const [,u] of html.matchAll(/(?:src|href)="([^"#]+)"/g)){if(u.startsWith('https:')&&!u.includes('pdf.min.js'))continue;if(u.startsWith('data:'))continue;assert((await request(new URL(u,root).href)).ok,u);}
 network=false;const before=calls.length;assert((await (await request(root,'navigate')).text()).includes('04.3'));assert((await request(root+'assets/vendor/jszip.min.js?v=043')).ok);assert((await request('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js')).ok);assert.equal((await request(root+'assets/vendor/pdf.worker.offline.js')).headers.get('Content-Type'),'application/javascript; charset=utf-8');assert.equal(await (await request(root+'core/app.js')).text(),'old app');assert.equal((await request(root+'core/app.js?v=999')).status,503);assert.equal(calls.length,before);
 for(const u of ['https://accounts.google.com/gsi/client','https://www.googleapis.com/drive/v3/files',root+'private.json'])assert.equal(request(u),undefined);assert.equal(request(root+'index.html','cors','POST'),undefined);assert.equal(request(root+'index.html','cors','GET',true),undefined);
 m.set(root+'core/app.js?v=043',new Response('corrupted'));assert.equal((await message()).ready,false);assert.equal((await message('ORB_OFFLINE_REPAIR')).ready,false);network=true;assert((await message('ORB_OFFLINE_REPAIR')).ready);assert((await message()).ready);
 console.log('PASS: instalação interrompida, hash incorreto, espera sem skipWaiting, versão, múltiplas janelas, origem da autorização, cache incompleto, reparo, ativação autorizada, limpeza seletiva, cobertura HTML, abertura offline, JSZip, PDF.js, worker, cache anterior, isolamento de versão, isolamento privado, corrupção e recuperação');
})().catch(e=>{console.error(e);process.exitCode=1});
