const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const root='https://orbitaspace.github.io/orbitaspace/', handlers={}, stores=new Map();
let network=true, fail='', calls=[], claimed=false, skipped=false;
const caches={has:async k=>stores.has(k),open:async k=>{if(!stores.has(k))stores.set(k,new Map());const m=stores.get(k);return {match:async u=>m.get(u)?.clone(),put:async(u,r)=>m.set(u,r.clone())}},delete:async k=>stores.delete(k)};
const ctx={URL,Response,caches,fetch:async u=>{u=typeof u==='string'?u:u.url;calls.push(u);if(!network||u.includes(fail)&&fail)throw Error('network');return new Response('resource '+u)},self:{registration:{scope:root},addEventListener:(k,v)=>handlers[k]=v,skipWaiting:async()=>{skipped=true},clients:{claim:async()=>{claimed=true}}}};
vm.createContext(ctx);vm.runInContext(fs.readFileSync('sw.js','utf8'),ctx);
const lifecycle=async k=>{let p;handlers[k]({waitUntil:v=>p=v});await p};
const request=(url,mode='cors',method='GET',auth=false)=>{let p;handlers.fetch({request:{url,mode,method,headers:new Headers(auth?{Authorization:'Bearer test'}:{})},respondWith:v=>p=v});return p};
const status=async(type='ORB_OFFLINE_STATUS')=>{let p,result;handlers.message({data:{type},ports:[{postMessage:v=>result=v}],waitUntil:v=>p=v});await p;return result.ready};
(async()=>{
fail='pdf.worker.min.js';await assert.rejects(lifecycle('install'));assert.equal(stores.size,0);assert.equal(skipped,false);
fail='';await lifecycle('install');assert(skipped);await lifecycle('activate');assert(claimed);assert(await status());
const html=fs.readFileSync('index.html','utf8');for(const [,u] of html.matchAll(/(?:src|href)="([^"#]+)"/g)){if(u.startsWith('https:')&&!u.includes('pdf.min.js'))continue;if(u.startsWith('data:'))continue;assert(await request(new URL(u,root).href),u);}
network=false;const before=calls.length;assert((await (await request(root,'navigate')).text()).includes('index.html'));assert(await request(root+'assets/vendor/jszip.min.js'));assert(await request('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js'));assert.equal((await request(root+'assets/vendor/pdf.worker.offline.js')).headers.get('Content-Type'),'application/javascript; charset=utf-8');assert.equal(calls.length,before);
for(const u of ['https://accounts.google.com/gsi/client','https://www.googleapis.com/drive/v3/files',root+'private.json'])assert.equal(request(u),undefined);assert.equal(request(root+'index.html','cors','POST'),undefined);assert.equal(request(root+'index.html','cors','GET',true),undefined);
const m=stores.values().next().value;m.delete(root+'assets/vendor/jszip.min.js');assert.equal(await status(),false);network=true;assert(await status('ORB_OFFLINE_REPAIR'));assert(await status());
console.log('PASS: instalação incompleta, instalação completa, ativação, cobertura HTML, navegação offline, JSZip, PDF.js, worker local, isolamento de rede privada, detecção de cache ausente, reparo');
})().catch(e=>{console.error(e);process.exitCode=1});
