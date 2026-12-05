// 06.2: immutable release cache; no academic data or private network responses.
const VERSION='06.2', CACHE='orbita-shell-062-v1', PREVIOUS='orbita-shell-061-v1';
const ROOT=new URL(self.registration.scope), local=p=>new URL(p,ROOT).href;
const HASHES={
  "assets/icons/orbita-32.png?v=062": "d22442b0c4969a7e3a1c8c5ec2916dec22c13ddf96d334552e553840812fd3e8",
  "manifest.webmanifest": "ed0e68ad0eeb0b1022708a642315d08b247e884d85a59cddd61d4914373a597a",
  "assets/icons/orbita-180.png?v=062": "e21a3eef60dc39636bca96508e4118b8764a3f8110a01123f17eff1afcf8f385",
  "assets/vendor/jszip.min.js?v=062": "acc7e41455a80765b5fd9c7ee1b8078a6d160bbbca455aeae854de65c947d59e",
  "styles/main.css?v=062": "adf2256bf83106bfa8b36770fccc384d89c0fb093c99e413d6318b5753d6bb43",
  "assets/icons/orbita-192.png?v=062": "ad986fb327de2a66153e7d233eb121d047081bf4ede1f2cfaa8372a2846b24bd",
  "core/utils.js?v=062": "f445714af9885c4a24c3a4d2df1871005e86bd5b833787981ffde49968bdb7c6",
  "core/stopwatch.js?v=062": "6d7a74963695dc6b45bfc5a7d7d7a0d12bbca294ce82c3819fe957b707b2756b",
  "core/theme.js?v=062": "c5172f7e60568a150ef7b79fe26c1d3fbcf1f4cbb0cae571bb1b218c28220609",
  "core/database.js?v=062": "644592e76640fd14980025f832545a3f6c9b4221cb1d965c669194331b1a2a06",
  "core/state.js?v=062": "9021ebf97572dee57283669ef040f8f40996d80c8edcc1d5093cc6ecc8e776a3",
  "modules/biophysics-template.js?v=062": "23ef75f48263fabaafd5a5f06962cf401d1a5ac1ec74e978db99a9855d701aa8",
  "core/ui.js?v=062": "2425c1d8ca8aafe27baaf9a42d0ec8ae59826f211bd460be2cfc0697ab0c3510",
  "modules/pdf-reader.js?v=062": "4a24f2cfe2558bb72e64dfeb269fb41c282c28318c4309fb218dbab0692e2233",
  "modules/views.js?v=062": "39d4c53ad234b44a912488c02c7a28f736e5b55bea54086a6076d830ca9fc9ad",
  "modules/actions.js?v=062": "a311c82ea05d40ad60d0334f5bbc8c9778e09aa3de01b97e71383abd32d121c2",
  "services/google-drive.js?v=062": "6d09de893b4fabbf7b9f4092f8470dcdf75405aa9bdbcd4f86dddc49bde3ae64",
  "services/backup.js?v=062": "3cef81cbcc86c7802f017681d8205b843c822dfd88ca9d3d9475da04ce2e6c36",
  "services/integrity.js?v=062": "167cb191ced01a25467819f7385cb6c206bcc05105e63949f26dbda0392b3a9d",
  "services/detached-pdfs.js?v=062": "7c24fca9792ee1150791ccd34d2e993e698dc8d71b6c28239dff6b70171d385c",
  "core/app.js?v=062": "039fbc7648cdaa5acbc6505785790a2653c84cbf746a8c715e8fb444361b4c46",
  "core/pwa.js?v=062": "0510e18f35f71d30a796d5621b8d03c6eed703d83cf881f6843a879285e4d403",
  "index.html": "9f09cb0b8d1c1b30c07fedaf6e79c4ac7f1604c0cc8d78aae215a3b30dab41bd",
  "assets/icons/orbita-32.png": "d22442b0c4969a7e3a1c8c5ec2916dec22c13ddf96d334552e553840812fd3e8",
  "assets/icons/orbita-180.png": "e21a3eef60dc39636bca96508e4118b8764a3f8110a01123f17eff1afcf8f385",
  "assets/icons/orbita-192.png": "ad986fb327de2a66153e7d233eb121d047081bf4ede1f2cfaa8372a2846b24bd",
  "assets/icons/orbita-512.png": "46bb081eb27a89306e625dc9d1d76ba906bf412820de1d2ee170b6fb651cb54a",
  "assets/icons/orbita-maskable.png": "1b6c36518f7cc1a728d2c0c3a0507a92f72629ff94b93e2d0f3954b37c0813eb",
  "modules/notifications.js?v=062": "87c45848c360a6c02239441653fb9b9cf17000339126bcfd46cea5f3faf67c32",
  "modules/planning.js?v=062": "55c4fe89d33411f77b68de5ad2be7867380e4e8d8cf1987f2e0003b5ee1b7bc6",
  "modules/search-help.js?v=062": "0641e134e57d686c48ab09f69c1616eed5c611e5cfb9a13dd53ec844975440e9",
  "modules/learning.js?v=062": "1840edf6717c8c4f1d9e58627795d95fa9437f0486f4ef508f961bdc54774b62",
  "modules/content-learning.js?v=062": "05c70b4d9ca2b96688c5c5035e1bdc70485b6c71d86abf5d829739388922f53f"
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
 if(await ready())for(const k of await caches.keys())if(/^orbita-shell-(?:041|042|043|0431|0432|0441|04411|0442|0443|0444|0445|04451|04452|046|051|052|053|054)-v\d+$/.test(k))await caches.delete(k);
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
