// 04.4.5.2: immutable release cache; no academic data or private network responses.
const VERSION='04.4.5.2', CACHE='orbita-shell-04452-v1', PREVIOUS='orbita-shell-04451-v1';
const ROOT=new URL(self.registration.scope), local=p=>new URL(p,ROOT).href;
const HASHES={
  "assets/icons/orbita-32.png?v=04452": "d22442b0c4969a7e3a1c8c5ec2916dec22c13ddf96d334552e553840812fd3e8",
  "manifest.webmanifest": "ed0e68ad0eeb0b1022708a642315d08b247e884d85a59cddd61d4914373a597a",
  "assets/icons/orbita-180.png?v=04452": "e21a3eef60dc39636bca96508e4118b8764a3f8110a01123f17eff1afcf8f385",
  "assets/vendor/jszip.min.js?v=04452": "acc7e41455a80765b5fd9c7ee1b8078a6d160bbbca455aeae854de65c947d59e",
  "styles/main.css?v=04452": "2672650e82abf9bcc2abac907b718e8a3a8a0cae1e1c6f3b8bbd4632025922ab",
  "assets/icons/orbita-192.png?v=04452": "ad986fb327de2a66153e7d233eb121d047081bf4ede1f2cfaa8372a2846b24bd",
  "core/utils.js?v=04452": "f445714af9885c4a24c3a4d2df1871005e86bd5b833787981ffde49968bdb7c6",
  "core/stopwatch.js?v=04452": "15fb26c065170d3d1457288180e0cb41a1b079bc783d724d84d449e972c3fb21",
  "core/theme.js?v=04452": "c5172f7e60568a150ef7b79fe26c1d3fbcf1f4cbb0cae571bb1b218c28220609",
  "core/database.js?v=04452": "644592e76640fd14980025f832545a3f6c9b4221cb1d965c669194331b1a2a06",
  "core/state.js?v=04452": "d85dc42a4d4eeb95b8df0a0b7d71ca596eaed0367740ef67f11f0c95ff506ce4",
  "modules/biophysics-template.js?v=04452": "23ef75f48263fabaafd5a5f06962cf401d1a5ac1ec74e978db99a9855d701aa8",
  "core/ui.js?v=04452": "7e9a4c937e34c9c074b183bf218ef7d3801307d0968e60c7b48fc36eaed747a8",
  "modules/pdf-reader.js?v=04452": "560821b0ad46eb6668cb75849a2be300da1022d09471424d7ea6b76ed6cad264",
  "modules/views.js?v=04452": "be46c6ffe2f165fed1364816765fcccf891fd91d165fa1e08a331280091500d9",
  "modules/actions.js?v=04452": "6f8f228aecd912342ce5b2a77d9271f9fe4f86f47d9da023705ea66417e890fd",
  "services/google-drive.js?v=04452": "4921a4bc1ddc5e7346296c2364cb560b80d1eba0bd25b50fa299fa86ee009c91",
  "services/backup.js?v=04452": "3163f69de47c16f3f3fbb86391a220f4c31c6ff30547751eaca5cdad84f335e9",
  "services/integrity.js?v=04452": "bb5dbf5fbd1aaa37cc53f76fbbb8b7258d06170d48ca25742178eb767a3565fc",
  "services/detached-pdfs.js?v=04452": "7c24fca9792ee1150791ccd34d2e993e698dc8d71b6c28239dff6b70171d385c",
  "core/app.js?v=04452": "6289710e9bbb241bce2746d7fb613f1a6a14d990572f52da29e5906cc4042749",
  "core/pwa.js?v=04452": "53ae776fc6982610b519d9ad169ebeee36ecb5e9d81c30bf18b58462a140a962",
  "index.html": "48f65232b0b38ae32201379b5d1e5bb57209d20400dfdb5be3fad00f91b2f149",
  "assets/icons/orbita-32.png": "d22442b0c4969a7e3a1c8c5ec2916dec22c13ddf96d334552e553840812fd3e8",
  "assets/icons/orbita-180.png": "e21a3eef60dc39636bca96508e4118b8764a3f8110a01123f17eff1afcf8f385",
  "assets/icons/orbita-192.png": "ad986fb327de2a66153e7d233eb121d047081bf4ede1f2cfaa8372a2846b24bd",
  "assets/icons/orbita-512.png": "46bb081eb27a89306e625dc9d1d76ba906bf412820de1d2ee170b6fb651cb54a",
  "assets/icons/orbita-maskable.png": "1b6c36518f7cc1a728d2c0c3a0507a92f72629ff94b93e2d0f3954b37c0813eb"
};
const PDF='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/', WORKER=PDF+'pdf.worker.min.js';
const VIRTUAL=local('assets/vendor/pdf.worker.offline.js');
const EXTERNAL=[PDF+'pdf.min.js',WORKER];
const REQUIRED=[...Object.keys(HASHES).map(local),...EXTERNAL,VIRTUAL];
async function digest(response){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await response.arrayBuffer())),b=>b.toString(16).padStart(2,'0')).join('');}
async function valid(response,hash){return !!response&&response.ok&&response.type!=='opaque'&&(!hash||await digest(response.clone())===hash);}
async function ready(){if(!await caches.has(CACHE))return false;const c=await caches.open(CACHE);const ok=(await Promise.all(REQUIRED.map(async u=>valid(await c.match(u),HASHES[u.slice(ROOT.href.length)])))).every(Boolean);return ok&&await digest(await c.match(WORKER))===await digest(await c.match(VIRTUAL));}
let preparing;
function prepare(repair=false){if(preparing)return preparing;preparing=(async()=>{
 const c=await caches.open(CACHE);
 try{
  const jobs=[...Object.entries(HASHES).map(([p,h])=>[local(p),h]),...EXTERNAL.map(u=>[u,null])];
  const results=await Promise.allSettled(jobs.map(async([u,h])=>{
   if(repair&&await valid(await c.match(u),h)&&(u!==WORKER||((await c.match(VIRTUAL))&&await digest(await c.match(u))===await digest(await c.match(VIRTUAL)))))return;
   const r=await fetch(u,{cache:'reload',mode:'cors',credentials:'omit'});
   if(!await valid(r,h))throw Error('Recurso inválido: '+u);
   await c.put(u,r.clone());
   if(u===WORKER)await c.put(VIRTUAL,new Response(await r.arrayBuffer(),{headers:{'Content-Type':'application/javascript; charset=utf-8'}}));
  }));
  if(results.some(r=>r.status==='rejected')||!await ready())throw Error('Cache incompleto ou versão incompatível');
 }catch(e){if(!repair)await caches.delete(CACHE);throw e;}
})().finally(()=>{preparing=null;});return preparing;}
self.addEventListener('install',e=>e.waitUntil(prepare())); // no automatic skipWaiting
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 // Keep immediately previous release for any page still transitioning. Never touch other caches.
 if(await ready())for(const k of await caches.keys())if(/^orbita-shell-(?:041|042|043|0431|0432|0441|04411|0442|0443|0444|0445)-v\d+$/.test(k))await caches.delete(k);
 await self.clients.claim();
})()));
self.addEventListener('message',e=>{
 const port=e.ports[0];if(!port)return;
 if(e.data?.type==='ORB_OFFLINE_STATUS')e.waitUntil(ready().then(ok=>port.postMessage({version:VERSION,ready:ok})).catch(()=>port.postMessage({version:VERSION,ready:false})));
 if(e.data?.type==='ORB_OFFLINE_REPAIR')e.waitUntil(prepare(true).then(()=>port.postMessage({ready:true})).catch(()=>port.postMessage({ready:false})));
 if(e.data?.type==='ORB_ACTIVATE_UPDATE')e.waitUntil((async()=>{
  try{if(!await ready()){port.postMessage({accepted:false,reason:'cache'});return;}
   const clients=(await self.clients.matchAll({type:'window',includeUncontrolled:true})).filter(c=>c.url.startsWith(ROOT.href));
   if(clients.length!==1||clients[0].id!==e.source?.id){port.postMessage({accepted:false,reason:'clients'});return;}
   port.postMessage({accepted:true});await self.skipWaiting();
  }catch{port.postMessage({accepted:false,reason:'error'});}
 })());
});
self.addEventListener('fetch',e=>{
 const req=e.request;if(req.method!=='GET'||req.headers.has('Authorization'))return;
 const u=new URL(req.url), nav=req.mode==='navigate'&&u.origin===ROOT.origin&&(u.pathname===ROOT.pathname||u.pathname===new URL('index.html',ROOT).pathname);
 const oldAsset=u.origin===ROOT.origin&&u.href.startsWith(ROOT.href)&&/^(core|modules|services|styles|assets)\//.test(u.href.slice(ROOT.href.length));
 if(!nav&&!REQUIRED.includes(u.href)&&!oldAsset)return;
 e.respondWith((async()=>{
  const c=await caches.open(CACHE), key=nav?local('index.html'):u.href;
  const r=await c.match(key);if(r)return r;
  if(!nav&&oldAsset&&await caches.has(PREVIOUS)){const old=await (await caches.open(PREVIOUS)).match(key);if(old)return old;}
  // Never fetch a potentially newer release under an older release URL.
  if(nav||oldAsset||REQUIRED.includes(u.href))return new Response('Recurso offline indisponível. Reconecte e verifique os recursos.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});
  return fetch(req);
 })());
});
