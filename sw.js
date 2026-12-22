// 08.2: immutable release cache; no academic data or private network responses.
const VERSION='16.0', CACHE='orbita-shell-160-v1', PREVIOUS='orbita-shell-152-v1';
const ROOT=new URL(self.registration.scope), local=p=>new URL(p,ROOT).href;
const HASHES={
  "assets/icons/orbita-180.png": "e21a3eef60dc39636bca96508e4118b8764a3f8110a01123f17eff1afcf8f385",
  "assets/icons/orbita-180.png?v=160": "e21a3eef60dc39636bca96508e4118b8764a3f8110a01123f17eff1afcf8f385",
  "assets/icons/orbita-192.png": "ad986fb327de2a66153e7d233eb121d047081bf4ede1f2cfaa8372a2846b24bd",
  "assets/icons/orbita-192.png?v=160": "ad986fb327de2a66153e7d233eb121d047081bf4ede1f2cfaa8372a2846b24bd",
  "assets/icons/orbita-32.png": "d22442b0c4969a7e3a1c8c5ec2916dec22c13ddf96d334552e553840812fd3e8",
  "assets/icons/orbita-32.png?v=160": "d22442b0c4969a7e3a1c8c5ec2916dec22c13ddf96d334552e553840812fd3e8",
  "assets/icons/orbita-512.png": "46bb081eb27a89306e625dc9d1d76ba906bf412820de1d2ee170b6fb651cb54a",
  "assets/icons/orbita-maskable.png": "1b6c36518f7cc1a728d2c0c3a0507a92f72629ff94b93e2d0f3954b37c0813eb",
  "assets/vendor/jszip.min.js?v=160": "acc7e41455a80765b5fd9c7ee1b8078a6d160bbbca455aeae854de65c947d59e",
  "assets/vendor/mathjax-tex-svg.js?v=160": "87d82f5c3b1fe8c1e0c95379a881204a4c7077fee45602414a11850266728e12",
  "core/app.js?v=160": "6a7409bb23592fae18ef5acddaf4722166f5e47677737e33110d678a586984e9",
  "core/database.js?v=160": "644592e76640fd14980025f832545a3f6c9b4221cb1d965c669194331b1a2a06",
  "core/pwa.js?v=160": "d478e5af187c8afca5422bfe1bf1bfcedad42072af94913903937a747534b2c1",
  "core/state.js?v=160": "7d3aa09e4f889da4da94ecd1546f9d6d50bba0cb930a3748d1ce52eea1752a10",
  "core/stopwatch.js?v=160": "02967e9a68251cd41a1fe9cde7a64f8569d2adeeeec3ad059a6cdd86f7b6724d",
  "core/theme.js?v=160": "c5172f7e60568a150ef7b79fe26c1d3fbcf1f4cbb0cae571bb1b218c28220609",
  "core/ui.js?v=160": "f890910a2c4a9107cf6f5b2483fbc2db904d713be6cc0d1d25f2075e2c199244",
  "core/utils.js?v=160": "f445714af9885c4a24c3a4d2df1871005e86bd5b833787981ffde49968bdb7c6",
  "index.html": "b4b73f7b5d005a27aaee7bcaf74326536600e4de8e45045b0e85f6e2dd2075ed",
  "manifest.webmanifest": "ed0e68ad0eeb0b1022708a642315d08b247e884d85a59cddd61d4914373a597a",
  "modules/academic-automation.js?v=160": "b1f774a05ecc1285afc78d5a07538412619ec3067b96b174a1009c6ccf66c0cf",
  "modules/academic-math.js?v=160": "3469dae41d46c1d4e511f8b6544d298378842e54745e270fea17eb563418088e",
  "modules/academic-tools-integration.js?v=160": "36bbd8ebcfa5b79574f30c8892762f1c2a0ecda8812374913e660fd2ee2b7b4c",
  "modules/academic-tools.js?v=160": "9988da8d6c1d202eddd90eb6279762ff82d46d094756dd57fade2dd99369fab6",
  "modules/academic-workspace.js?v=160": "74649cb607201b1fcb9c3f5f455244b00bb78fead7ab0798c70ad225bf564755",
  "modules/actions.js?v=160": "a311c82ea05d40ad60d0334f5bbc8c9778e09aa3de01b97e71383abd32d121c2",
  "modules/adaptive-review.js?v=160": "961adfc333929390efd34bd18052b65a408135fcb760b4d69f4db101cc294175",
  "modules/adaptive.js?v=160": "33fc7106de46524efd25cdeb16d4d2b390fa13b7f7919d469ee48114511ecd82",
  "modules/automatic-map.js?v=160": "61ee815139a65b56a6ee64bfb11f7f410309f897810cbfcb8e95be92df16c467",
  "modules/bibliography-integration.js?v=160": "ecc3e21839168abdce5555f2ede3254a79bf3bea7ae28450ca8d7d6bd4f1d987",
  "modules/bibliography.js?v=160": "98aeda933ffe2fb52c5acaeae4812f9232f2fceee8df38c16c4b215947b6d2ca",
  "modules/biophysics-template.js?v=160": "23ef75f48263fabaafd5a5f06962cf401d1a5ac1ec74e978db99a9855d701aa8",
  "modules/consolidation.js?v=160": "535208526b52fae56d58c2886e1ef7ae4e46a7234f015b3e85e2e81ca922b5d7",
  "modules/content-learning.js?v=160": "8848eca5495573472e65d796115063623ca629b72a27165485b1f05e897bbb43",
  "modules/equation-editor.js?v=160": "b05d3f8418f41661e0543c6d14c14ca49952f32d637178b639dce3563085109f",
  "modules/exercises.js?v=160": "fdafa57c6706862c697e563b0351352bab655ed26279915891c49edb69e9eee7",
  "modules/flashcards.js?v=160": "5f009aad6f45b0442cd9b298cd9839c8d2fbf6eb8f154937f5d4811227247e6a",
  "modules/fsrs.js?v=160": "d2f12a575d9be312b0d2f08a92674c33071dd532d8c7999bae4d23e386e484ff",
  "modules/history-portability.js?v=160": "e476b2da6ef3b0cd3c07dedaa58a28e97a4e7116c651d7478b502f9d22894340",
  "modules/interdisciplinary.js?v=160": "722dbf7e4c58ba501742d5475098f47dec86ca018901fad24adeab7b797675e1",
  "modules/knowledge-map.js?v=160": "7299d1edd31f0c5d62bd988430fde7402e7c1deac188356be0bfabf9c2e9c883",
  "modules/learning.js?v=160": "1840edf6717c8c4f1d9e58627795d95fa9437f0486f4ef508f961bdc54774b62",
  "modules/library-advanced.js?v=160": "92664f1ed0e213b29854a1304c9d83789085f1b08a3723b1eee4ef89e56926c7",
  "modules/library-research.js?v=160": "6c79dab4263c9af945d53de0e93472b477a09f5dff1e25ed0bb3bf9ff8f8a114",
  "modules/mastery-analytics.js?v=160": "0e3e1ce2052be86124524efceffa4c254c435cf6b33642fe6aa913d841542c8b",
  "modules/mastery.js?v=160": "6385272aa22a3de7b92bd7147b11afe7febaf7b4a3712c66ff057060f733675d",
  "modules/math-local.js?v=160": "25ee587deec687a769a4eada201b0abd859bdbdb2ac765110add67953ef9fb90",
  "modules/notifications.js?v=160": "66255a6c1fbe688e7100a9426ca50b0695e3a4664af8ea1289473dafc696125e",
  "modules/pdf-reader.js?v=160": "c503063fbaf5bc35a72a4047bc49454aee89e3d3a96eb481a7c9d9c31283eb68",
  "modules/planning.js?v=160": "721ae996bdbff4a3e68094a81aee65d6ac47f850caaea2a7aa69964ecc8103df",
  "modules/productivity.js?v=160": "f32c38bf6743c8e67d2bb7474e8e08f2047eb1b16639f2379a4800f07b53c4d8",
  "modules/reader-studio.js?v=160": "fd99085a30f92aa210bd89e43451a350ee7ef6f3333a5d23cfb8cdd4b50f33da",
  "modules/research-integration.js?v=160": "61e5ca57f19be6a0335260feb1bafec17297bbef0d1e14142ce5001dc6ac980a",
  "modules/research-lab.js?v=160": "0ca4a301dc839a6323f936c226d36d7474d5a056094e2024ab7ded1669a9b3e1",
  "modules/review-center.js?v=160": "ebbf1eb78c9160524f5735277f07e1c2292504da014c942e58fb2c76ba643f19",
  "modules/scientific-writing.js?v=160": "0d2cd2ebdb10c389298dd7cdddcf3c00a6815b6f220ca0240149dfc1cca884b2",
  "modules/search-help.js?v=160": "974d9278fdc588571fb5ed72dc58903f78df1dd96b9cd777c6d0bab0f36ebeab",
  "modules/study-ledger.js?v=160": "ba6a2c3c6f7dd64e252987b2937f77431dc4d62d885707b3fd544551b77e7180",
  "modules/study-station.js?v=160": "acde2a7ce2f44886712b2a8cec2bafd037d27261112b6ef371ac2a098b948703",
  "modules/unified-reports.js?v=160": "02cb68574aaa3ea2dbf101e63294a19d6bdbe76ba6cb216cacf6378df88bb2f5",
  "modules/views.js?v=160": "60038a606831eda92033a131ba3078b2c0ad2a8755994d68346c2e2c3ce7f26f",
  "modules/writing-export.js?v=160": "cd08de27ce1ff176e7c1282f417eea92bd62ca89b579ebbf34ffba86f97029cf",
  "modules/writing-interface.js?v=160": "9fe1ad8f6bb82acb53ab666b3c76d9f5532f15eb059f2e7bbc830df8f46dc48b",
  "modules/writing-model.js?v=160": "5f69759ed57a5a7648d0193c5bba3f2a399ffdb002ddf79d36ec2a99a781e4ff",
  "services/backup.js?v=160": "3cef81cbcc86c7802f017681d8205b843c822dfd88ca9d3d9475da04ce2e6c36",
  "services/detached-pdfs.js?v=160": "7c24fca9792ee1150791ccd34d2e993e698dc8d71b6c28239dff6b70171d385c",
  "services/google-drive.js?v=160": "cbaebc506eb420e9e28775f09cb04d174a7cf94d27af9f86876527c229424e69",
  "services/integrity.js?v=160": "90ded6b76b7d35afea364f09e74f91fefc88fe17d15fb1bea5ca034a4753f65b",
  "styles/main.css?v=160": "deecd8e3336a55d9068d4738b8007ceb461b5246104b9be084a3a0fde4bad10a"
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
