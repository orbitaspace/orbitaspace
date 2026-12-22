// 08.2: immutable release cache; no academic data or private network responses.
const VERSION='18.0', CACHE='orbita-shell-180-v1', GUIDE='orbita-shell-1701-v1', PREVIOUS='orbita-shell-160-v1', INTERIM='orbita-shell-171-v1', CONSOLIDATED='orbita-shell-170-v1';
const ROOT=new URL(self.registration.scope), local=p=>new URL(p,ROOT).href;
const HASHES={
  "assets/icons/orbita-180.png": "e21a3eef60dc39636bca96508e4118b8764a3f8110a01123f17eff1afcf8f385",
  "assets/icons/orbita-180.png?v=180": "e21a3eef60dc39636bca96508e4118b8764a3f8110a01123f17eff1afcf8f385",
  "assets/icons/orbita-192.png": "ad986fb327de2a66153e7d233eb121d047081bf4ede1f2cfaa8372a2846b24bd",
  "assets/icons/orbita-192.png?v=180": "ad986fb327de2a66153e7d233eb121d047081bf4ede1f2cfaa8372a2846b24bd",
  "assets/icons/orbita-32.png": "d22442b0c4969a7e3a1c8c5ec2916dec22c13ddf96d334552e553840812fd3e8",
  "assets/icons/orbita-32.png?v=180": "d22442b0c4969a7e3a1c8c5ec2916dec22c13ddf96d334552e553840812fd3e8",
  "assets/icons/orbita-512.png": "46bb081eb27a89306e625dc9d1d76ba906bf412820de1d2ee170b6fb651cb54a",
  "assets/icons/orbita-maskable.png": "1b6c36518f7cc1a728d2c0c3a0507a92f72629ff94b93e2d0f3954b37c0813eb",
  "assets/vendor/jszip.min.js?v=180": "acc7e41455a80765b5fd9c7ee1b8078a6d160bbbca455aeae854de65c947d59e",
  "assets/vendor/mathjax-tex-svg.js?v=180": "87d82f5c3b1fe8c1e0c95379a881204a4c7077fee45602414a11850266728e12",
  "assets/vendor/ocr/eng.traineddata.gz": "2a66ec904bc0e7657b27e200a874c01e1bc8a58b756cbbaa9afbae736fa50edc",
  "assets/vendor/ocr/tesseract-core-lstm.js": "6510efc4e8b45c5465df30679b9911ffe0071cd2ee982fa064e6f5136ef2de85",
  "assets/vendor/ocr/tesseract-core-lstm.wasm": "66b17df6e20c5329a17ffa9c202a47eaa3e32500b253d4c7f38e7f2bc01457c3",
  "assets/vendor/ocr/tesseract.min.js?v=180": "000c27d9cd0def655f77b36c72a389c0ab13793aa31cb4d7aab56d09c0afbc7e",
  "assets/vendor/ocr/worker.min.js": "576b7df7e3393e137e51849357c9adb53fe7ac1bb69bfa06cf3d61520f182c6d",
  "core/app.js?v=180": "99c091616b46bc10caa55636858b7e5b172cdc0c6688d759f7d69730d570a69c",
  "core/database.js?v=180": "e8c37dccd89f649574fb3a85c90441ababda2beb726055c19001ba08a42fbba7",
  "core/pwa.js?v=180": "63af5e71c0ac65cbacdee57d4d5f69b9e2e644a99e0ad74dc492702f24421acd",
  "core/refinement.js?v=180": "b47ab2d3a6209ea87895bfd69fa0ffa34184da7833d29051cc432ca936ea807c",
  "core/state.js?v=180": "b3934ad8b09db2d8ee7a2e35dfd03aaa21addada28f11b028d8288bb2f60aef4",
  "core/stopwatch.js?v=180": "02967e9a68251cd41a1fe9cde7a64f8569d2adeeeec3ad059a6cdd86f7b6724d",
  "core/theme.js?v=180": "63d6445a5d4d5049f605d259f607e44f7c12cbb564663b94ef16473a475eced7",
  "core/ui.js?v=180": "91e5668743001f5eca0ac590ddb5beb302eb70c1aed33a408ee5e812b6c1ae95",
  "core/utils.js?v=180": "f445714af9885c4a24c3a4d2df1871005e86bd5b833787981ffde49968bdb7c6",
  "index.html": "7e3146bd5d5a82d9e9db49961f811ae3132cf1c31eb26065b70587aec02688d8",
  "manifest.webmanifest": "bc7903bbce2324f9128b62b0cba2b5125fd4ee37cfab992c6addb4380f1b1c9b",
  "modules/academic-automation.js?v=180": "b1f774a05ecc1285afc78d5a07538412619ec3067b96b174a1009c6ccf66c0cf",
  "modules/academic-math.js?v=180": "3469dae41d46c1d4e511f8b6544d298378842e54745e270fea17eb563418088e",
  "modules/academic-tools-integration.js?v=180": "36bbd8ebcfa5b79574f30c8892762f1c2a0ecda8812374913e660fd2ee2b7b4c",
  "modules/academic-tools.js?v=180": "9988da8d6c1d202eddd90eb6279762ff82d46d094756dd57fade2dd99369fab6",
  "modules/academic-workspace.js?v=180": "74649cb607201b1fcb9c3f5f455244b00bb78fead7ab0798c70ad225bf564755",
  "modules/actions.js?v=180": "a311c82ea05d40ad60d0334f5bbc8c9778e09aa3de01b97e71383abd32d121c2",
  "modules/adaptive-review.js?v=180": "961adfc333929390efd34bd18052b65a408135fcb760b4d69f4db101cc294175",
  "modules/adaptive.js?v=180": "33fc7106de46524efd25cdeb16d4d2b390fa13b7f7919d469ee48114511ecd82",
  "modules/automatic-map.js?v=180": "61ee815139a65b56a6ee64bfb11f7f410309f897810cbfcb8e95be92df16c467",
  "modules/bibliography-integration.js?v=180": "ecc3e21839168abdce5555f2ede3254a79bf3bea7ae28450ca8d7d6bd4f1d987",
  "modules/bibliography.js?v=180": "f9857d466f35f769e0b4e00dca6136f31367a6064afd5fe1df0c8c398ef0e264",
  "modules/consolidation.js?v=180": "535208526b52fae56d58c2886e1ef7ae4e46a7234f015b3e85e2e81ca922b5d7",
  "modules/content-learning.js?v=180": "8848eca5495573472e65d796115063623ca629b72a27165485b1f05e897bbb43",
  "modules/equation-editor.js?v=180": "b05d3f8418f41661e0543c6d14c14ca49952f32d637178b639dce3563085109f",
  "modules/exercises.js?v=180": "fdafa57c6706862c697e563b0351352bab655ed26279915891c49edb69e9eee7",
  "modules/flashcards.js?v=180": "5f009aad6f45b0442cd9b298cd9839c8d2fbf6eb8f154937f5d4811227247e6a",
  "modules/fsrs.js?v=180": "2bd0adb6c6a96f7280f393acd14d4d1e4b72067dcade283025bac377324f5008",
  "modules/help-guides.js?v=180": "fd1f1dccdc820c014d45088e7d4ff5d7b3e3170fdd8b4c8467e29e577eb264ce",
  "modules/history-portability.js?v=180": "e476b2da6ef3b0cd3c07dedaa58a28e97a4e7116c651d7478b502f9d22894340",
  "modules/interdisciplinary.js?v=180": "722dbf7e4c58ba501742d5475098f47dec86ca018901fad24adeab7b797675e1",
  "modules/knowledge-map.js?v=180": "7299d1edd31f0c5d62bd988430fde7402e7c1deac188356be0bfabf9c2e9c883",
  "modules/learning.js?v=180": "1840edf6717c8c4f1d9e58627795d95fa9437f0486f4ef508f961bdc54774b62",
  "modules/library-advanced.js?v=180": "92664f1ed0e213b29854a1304c9d83789085f1b08a3723b1eee4ef89e56926c7",
  "modules/library-research.js?v=180": "0e5877dc4f95bd1a87cab0bdde32df5897949f7f376ee186bc7e0bf170a04123",
  "modules/mastery-analytics.js?v=180": "3a33b66e78db6f8f132227d6222ae70982b5a663e19ddc69f96e60474565512c",
  "modules/mastery.js?v=180": "6385272aa22a3de7b92bd7147b11afe7febaf7b4a3712c66ff057060f733675d",
  "modules/math-local.js?v=180": "25ee587deec687a769a4eada201b0abd859bdbdb2ac765110add67953ef9fb90",
  "modules/notifications.js?v=180": "66255a6c1fbe688e7100a9426ca50b0695e3a4664af8ea1289473dafc696125e",
  "modules/pdf-index.js?v=180": "8150978e94ad46b1893d7b63020ccba4e17a37e8f1a3b6100a776acea83be199",
  "modules/pdf-reader.js?v=180": "c503063fbaf5bc35a72a4047bc49454aee89e3d3a96eb481a7c9d9c31283eb68",
  "modules/planning.js?v=180": "721ae996bdbff4a3e68094a81aee65d6ac47f850caaea2a7aa69964ecc8103df",
  "modules/productivity.js?v=180": "f32c38bf6743c8e67d2bb7474e8e08f2047eb1b16639f2379a4800f07b53c4d8",
  "modules/reader-studio.js?v=180": "fd99085a30f92aa210bd89e43451a350ee7ef6f3333a5d23cfb8cdd4b50f33da",
  "modules/research-archive.js?v=180": "974946de2cf96a517c0d0474bb712a4c1918f8c081202458abc1d336a20a87ea",
  "modules/research-integration.js?v=180": "61e5ca57f19be6a0335260feb1bafec17297bbef0d1e14142ce5001dc6ac980a",
  "modules/research-lab.js?v=180": "0ca4a301dc839a6323f936c226d36d7474d5a056094e2024ab7ded1669a9b3e1",
  "modules/review-center.js?v=180": "ebbf1eb78c9160524f5735277f07e1c2292504da014c942e58fb2c76ba643f19",
  "modules/scientific-writing.js?v=180": "9a3a521156d97a7e7d4c0a39072e6e3f198a9e3cc75ff73c56cf613acd826c9e",
  "modules/search-help.js?v=180": "8b28c1963781bf58dcea70396c47ef82a61ea9db1ab3d25a55443457a4d40e90",
  "modules/study-ledger.js?v=180": "ba6a2c3c6f7dd64e252987b2937f77431dc4d62d885707b3fd544551b77e7180",
  "modules/study-station.js?v=180": "acde2a7ce2f44886712b2a8cec2bafd037d27261112b6ef371ac2a098b948703",
  "modules/technical-audit.js?v=180": "436c8eb6ba0c46de9cfc53596bf0e19b0034780952e54e02b780dd3c44ca4a7c",
  "modules/unified-reports.js?v=180": "02cb68574aaa3ea2dbf101e63294a19d6bdbe76ba6cb216cacf6378df88bb2f5",
  "modules/views.js?v=180": "26f5fd6cfd1bca05ab837194bff547f6d517a8a0a0ee9aff9cc5041be78cef34",
  "modules/word-math.js?v=180": "16bf38bc6d266fd30e93ff839ab99f125d77a083c2241885570c032d45f4942e",
  "modules/writing-export.js?v=180": "ee94ae587ff668fd52c0b186f210cd17d25e2427edfcb56f5c88a8eaecf8dba5",
  "modules/writing-interface.js?v=180": "e168aa4a0182501a6c3b42766a5ebc3378c64bf469de63a0fdc06536648e8d91",
  "modules/writing-model.js?v=180": "51d09139808bdca4af0935abf6b2eeb1b16c45094e33ae36c2816714815a9927",
  "services/backup.js?v=180": "80cc4adf5bc3f739ed76fe629ee175b93538ef7580b9e3408c2e546de5fd9297",
  "services/detached-pdfs.js?v=180": "7c24fca9792ee1150791ccd34d2e993e698dc8d71b6c28239dff6b70171d385c",
  "services/google-drive.js?v=180": "cc8ecbb5df3098299900870b5a7bb6c1257816abff1c70ab8e01912a57c08837",
  "services/integrity.js?v=180": "90ded6b76b7d35afea364f09e74f91fefc88fe17d15fb1bea5ca034a4753f65b",
  "styles/main.css?v=180": "956796d8f39916644861bb993d1b0530d6e156bce8b0d8d0d32999475af206e6"
};
const PDF='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/', WORKER=PDF+'pdf.worker.min.js';
const VIRTUAL=local('assets/vendor/pdf.worker.offline.js');
const EXTERNAL=[PDF+'pdf.min.js',WORKER];
const REQUIRED=[...Object.keys(HASHES).map(local),...EXTERNAL,VIRTUAL];
async function digest(response){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await response.arrayBuffer())),b=>b.toString(16).padStart(2,'0')).join('');}
async function valid(response,hash){return !!response&&response.ok&&response.type!=='opaque'&&(!hash||await digest(response.clone())===hash);}
// Bound network/hash concurrency on low-memory devices without weakening validation.
async function boundedSettled(list,limit,fn){
 const out=new Array(list.length);let next=0;
 const work=async()=>{for(;;){const i=next++;if(i>=list.length)return;try{out[i]={status:'fulfilled',value:await fn(list[i],i)}}catch(reason){out[i]={status:'rejected',reason}}}};
 await Promise.all(Array.from({length:Math.min(limit,list.length)},()=>work()));return out;
}
async function ready(){
 if(!await caches.has(CACHE))return false;const c=await caches.open(CACHE);
 const checks=await boundedSettled(REQUIRED,4,async u=>valid(await c.match(u),HASHES[u.slice(ROOT.href.length)]));
 return checks.every(r=>r.status==='fulfilled'&&r.value===true)&&await digest(await c.match(WORKER))===await digest(await c.match(VIRTUAL));
}
let preparing;
function prepare(repair=false){if(preparing)return preparing;preparing=(async()=>{
 const c=await caches.open(CACHE);
 try{
  const jobs=[...Object.entries(HASHES).map(([p,h])=>[local(p),h]),...EXTERNAL.map(u=>[u,null])];
  const results=await boundedSettled(jobs,5,async([u,h])=>{
   if(repair&&await valid(await c.match(u),h)&&(u!==WORKER||((await c.match(VIRTUAL))&&await digest(await c.match(u))===await digest(await c.match(VIRTUAL)))))return;
   const r=await fetch(u,{cache:'reload',mode:'cors',credentials:'omit'});
   if(!await valid(r,h))throw Error('Recurso inválido: '+u+' (HTTP '+r.status+')');
   await c.put(u,r.clone());
   if(u===WORKER)await c.put(VIRTUAL,new Response(await r.arrayBuffer(),{headers:{'Content-Type':'application/javascript; charset=utf-8'}}));
  });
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
  if(!nav&&oldAsset){for(const release of [GUIDE,CONSOLIDATED,PREVIOUS,INTERIM]){if(await caches.has(release)){const old=await (await caches.open(release)).match(key);if(old)return old;}}}
  // Never fetch a potentially newer release under an older release URL.
  if(nav||oldAsset||REQUIRED.includes(u.href))return new Response('Recurso offline indisponível. Reconecte e verifique os recursos.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});
  return fetch(req);
 })());
});
