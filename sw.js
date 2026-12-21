// 08.2: immutable release cache; no academic data or private network responses.
const VERSION='12.2', CACHE='orbita-shell-122-v1', PREVIOUS='orbita-shell-121-v1';
const ROOT=new URL(self.registration.scope), local=p=>new URL(p,ROOT).href;
const HASHES={
  "assets/icons/orbita-32.png?v=122": "d22442b0c4969a7e3a1c8c5ec2916dec22c13ddf96d334552e553840812fd3e8",
  "manifest.webmanifest": "ed0e68ad0eeb0b1022708a642315d08b247e884d85a59cddd61d4914373a597a",
  "assets/icons/orbita-180.png?v=122": "e21a3eef60dc39636bca96508e4118b8764a3f8110a01123f17eff1afcf8f385",
  "assets/vendor/jszip.min.js?v=122": "acc7e41455a80765b5fd9c7ee1b8078a6d160bbbca455aeae854de65c947d59e",
  "styles/main.css?v=122": "b14504800eabf321101d5910389eec8b2718cd6ca99308334011fcb8dda632f3",
  "assets/icons/orbita-192.png?v=122": "ad986fb327de2a66153e7d233eb121d047081bf4ede1f2cfaa8372a2846b24bd",
  "core/utils.js?v=122": "f445714af9885c4a24c3a4d2df1871005e86bd5b833787981ffde49968bdb7c6",
  "core/stopwatch.js?v=122": "0d0b72c3086f89d53099375bcd4e5676f8adbbabd77ceefcf977d659e7aef456",
  "core/theme.js?v=122": "c5172f7e60568a150ef7b79fe26c1d3fbcf1f4cbb0cae571bb1b218c28220609",
  "core/database.js?v=122": "644592e76640fd14980025f832545a3f6c9b4221cb1d965c669194331b1a2a06",
  "core/state.js?v=122": "9a24a11e9f52aeaa5c4d1bf31cc868bfde9dfd7630e560907bdff460c3fd3f7d",
  "modules/biophysics-template.js?v=122": "23ef75f48263fabaafd5a5f06962cf401d1a5ac1ec74e978db99a9855d701aa8",
  "core/ui.js?v=122": "2425c1d8ca8aafe27baaf9a42d0ec8ae59826f211bd460be2cfc0697ab0c3510",
  "modules/pdf-reader.js?v=122": "4a24f2cfe2558bb72e64dfeb269fb41c282c28318c4309fb218dbab0692e2233",
  "modules/views.js?v=122": "7822fde998ad7715c838ee09bcff8377f0d6c0511cedd6b2d32ab898c021301e",
  "modules/actions.js?v=122": "a311c82ea05d40ad60d0334f5bbc8c9778e09aa3de01b97e71383abd32d121c2",
  "services/google-drive.js?v=122": "6d09de893b4fabbf7b9f4092f8470dcdf75405aa9bdbcd4f86dddc49bde3ae64",
  "services/backup.js?v=122": "3cef81cbcc86c7802f017681d8205b843c822dfd88ca9d3d9475da04ce2e6c36",
  "services/integrity.js?v=122": "167cb191ced01a25467819f7385cb6c206bcc05105e63949f26dbda0392b3a9d",
  "services/detached-pdfs.js?v=122": "7c24fca9792ee1150791ccd34d2e993e698dc8d71b6c28239dff6b70171d385c",
  "core/app.js?v=122": "0cb6f307d286faac0914fe6c6fe91275f91459cde21cf100f73670e0bce99d45",
  "core/pwa.js?v=122": "41eef921403a40892ff697f88384558724904361703960019f80f5b9a5234ee1",
  "index.html": "40b825b8185409d33e488e50dcc9ed613527da9c4d479ba40ff05544062e47c1",
  "assets/icons/orbita-32.png": "d22442b0c4969a7e3a1c8c5ec2916dec22c13ddf96d334552e553840812fd3e8",
  "assets/icons/orbita-180.png": "e21a3eef60dc39636bca96508e4118b8764a3f8110a01123f17eff1afcf8f385",
  "assets/icons/orbita-192.png": "ad986fb327de2a66153e7d233eb121d047081bf4ede1f2cfaa8372a2846b24bd",
  "assets/icons/orbita-512.png": "46bb081eb27a89306e625dc9d1d76ba906bf412820de1d2ee170b6fb651cb54a",
  "assets/icons/orbita-maskable.png": "1b6c36518f7cc1a728d2c0c3a0507a92f72629ff94b93e2d0f3954b37c0813eb",
  "modules/notifications.js?v=122": "66255a6c1fbe688e7100a9426ca50b0695e3a4664af8ea1289473dafc696125e",
  "modules/planning.js?v=122": "beb2d88858fd56fbcc3655ad6090b25655831341ea35c6eae7845d15a6ccf261",
  "modules/search-help.js?v=122": "88a71e9372bcdecb30be6a35f84709ebded09d55e89d30d84412c4fb217fd8a1",
  "modules/learning.js?v=122": "1840edf6717c8c4f1d9e58627795d95fa9437f0486f4ef508f961bdc54774b62",
  "modules/content-learning.js?v=122": "8848eca5495573472e65d796115063623ca629b72a27165485b1f05e897bbb43",
  "modules/study-station.js?v=122": "ff413dc3cb835f4f9bc1e601309ca237c06ea88c11d40e7772567b99c28f9b41",
  "modules/productivity.js?v=122": "9aa13a86befd249539ff6876e8a0727071592d0f0de1227dafc182808c1dc525",
  "modules/flashcards.js?v=122": "5f009aad6f45b0442cd9b298cd9839c8d2fbf6eb8f154937f5d4811227247e6a",
  "modules/fsrs.js?v=122": "d2f12a575d9be312b0d2f08a92674c33071dd532d8c7999bae4d23e386e484ff",
  "modules/review-center.js?v=122": "ebbf1eb78c9160524f5735277f07e1c2292504da014c942e58fb2c76ba643f19",
  "modules/exercises.js?v=122": "fdf8a0c530702d69246ef27946440d546d8c948c28b19023addba49b6435ceb0",
  "modules/math-local.js?v=122": "25ee587deec687a769a4eada201b0abd859bdbdb2ac765110add67953ef9fb90",
  "assets/vendor/mathjax-tex-svg.js?v=122": "87d82f5c3b1fe8c1e0c95379a881204a4c7077fee45602414a11850266728e12",
  "modules/equation-editor.js?v=122": "62c838afe957e0b1962aa8b4150cfa5dff4912b986e4ef25c4f018d57ea82e15",
  "modules/mastery.js?v=122": "6385272aa22a3de7b92bd7147b11afe7febaf7b4a3712c66ff057060f733675d",
  "modules/mastery-analytics.js?v=122": "0e3e1ce2052be86124524efceffa4c254c435cf6b33642fe6aa913d841542c8b",
  "modules/adaptive.js?v=122": "33fc7106de46524efd25cdeb16d4d2b390fa13b7f7919d469ee48114511ecd82",
  "modules/knowledge-map.js?v=122": "7299d1edd31f0c5d62bd988430fde7402e7c1deac188356be0bfabf9c2e9c883",
  "modules/interdisciplinary.js?v=122": "d3048d71b45a6fed315eae30f86ab2ccf8be61a5be88c1fa52836191e95a4a9c",
  "modules/adaptive-review.js?v=122": "961adfc333929390efd34bd18052b65a408135fcb760b4d69f4db101cc294175"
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
   if(!await valid(r,h))throw Error('Recurso inválido: '+u+' (HTTP '+r.status+')');
   await c.put(u,r.clone());
   if(u===WORKER)await c.put(VIRTUAL,new Response(await r.arrayBuffer(),{headers:{'Content-Type':'application/javascript; charset=utf-8'}}));
  }));
  const failures=results.flatMap((r,i)=>r.status==='rejected'?[jobs[i][0]+': '+String(r.reason)]:[]);
  if(failures.length)throw Error('Falha na preparação: '+failures.join(' | '));
  if(!await ready())throw Error('Cache incompleto ou versão incompatível após download');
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
