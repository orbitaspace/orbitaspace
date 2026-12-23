// 08.2: immutable release cache; no academic data or private network responses.
const VERSION='20.0', CACHE='orbita-shell-200-v1', LAST='orbita-shell-190-v1', EARLIER='orbita-shell-180-v1', GUIDE='orbita-shell-1701-v1', PREVIOUS='orbita-shell-160-v1', INTERIM='orbita-shell-171-v1', CONSOLIDATED='orbita-shell-170-v1';
const ROOT=new URL(self.registration.scope), local=p=>new URL(p,ROOT).href;
const HASHES={
  "assets/icons/orbita-180.png": "e21a3eef60dc39636bca96508e4118b8764a3f8110a01123f17eff1afcf8f385",
  "assets/icons/orbita-180.png?v=200": "e21a3eef60dc39636bca96508e4118b8764a3f8110a01123f17eff1afcf8f385",
  "assets/icons/orbita-192.png": "ad986fb327de2a66153e7d233eb121d047081bf4ede1f2cfaa8372a2846b24bd",
  "assets/icons/orbita-192.png?v=200": "ad986fb327de2a66153e7d233eb121d047081bf4ede1f2cfaa8372a2846b24bd",
  "assets/icons/orbita-32.png": "d22442b0c4969a7e3a1c8c5ec2916dec22c13ddf96d334552e553840812fd3e8",
  "assets/icons/orbita-32.png?v=200": "d22442b0c4969a7e3a1c8c5ec2916dec22c13ddf96d334552e553840812fd3e8",
  "assets/icons/orbita-512.png": "46bb081eb27a89306e625dc9d1d76ba906bf412820de1d2ee170b6fb651cb54a",
  "assets/icons/orbita-maskable.png": "1b6c36518f7cc1a728d2c0c3a0507a92f72629ff94b93e2d0f3954b37c0813eb",
  "assets/vendor/jszip.min.js?v=200": "acc7e41455a80765b5fd9c7ee1b8078a6d160bbbca455aeae854de65c947d59e",
  "assets/vendor/mathjax-tex-svg.js?v=200": "87d82f5c3b1fe8c1e0c95379a881204a4c7077fee45602414a11850266728e12",
  "assets/vendor/ocr/eng.traineddata.gz": "2a66ec904bc0e7657b27e200a874c01e1bc8a58b756cbbaa9afbae736fa50edc",
  "assets/vendor/ocr/tesseract-core-lstm.js": "6510efc4e8b45c5465df30679b9911ffe0071cd2ee982fa064e6f5136ef2de85",
  "assets/vendor/ocr/tesseract-core-lstm.wasm": "66b17df6e20c5329a17ffa9c202a47eaa3e32500b253d4c7f38e7f2bc01457c3",
  "assets/vendor/ocr/tesseract.min.js?v=200": "000c27d9cd0def655f77b36c72a389c0ab13793aa31cb4d7aab56d09c0afbc7e",
  "assets/vendor/ocr/worker.min.js": "576b7df7e3393e137e51849357c9adb53fe7ac1bb69bfa06cf3d61520f182c6d",
  "assets/vendor/pdfjs-3.11.174/LICENSE.txt": "cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30",
  "assets/vendor/pdfjs-3.11.174/pdf.min.js": "5b5799e6f8c680663207ac5b42ee14eed2a406fa7af48f50c154f0c0b1566946",
  "assets/vendor/pdfjs-3.11.174/pdf.worker.min.js": "feabdf309770ed24bba31a5467836cdc8cf639c705af27d52b585b041bb8527b",
  "assets/vendor/spelling/LICENSE-LibreOffice.txt": "642896bb60b61b728de3cd962f415c2a2729870209933605336256d2f63ab495",
  "assets/vendor/spelling/LICENSE-en-US.txt": "1d7c0128f6c72d2270bf1b271b37a3a21267f759161b68c4dc6c501574c0892e",
  "assets/vendor/spelling/NOTICE-LibreOffice.txt": "8d34210ebbfaee4ba258ef7b30c3044170f356ab82c8259c81b53860bcdeef7b",
  "assets/vendor/spelling/ORIGEM.txt": "628d16181642b2498dbbccf600b31dec8ad7dc8264eaed54bf3489807c77309a",
  "assets/vendor/spelling/en-US.txt": "d61235e97aea095c12ba205c7a996a3c71889187050b7116213c14a576b431ab",
  "assets/vendor/spelling/hunspell/COPYRIGHT-hunspell.txt": "8f5b0b3dbf9cbe743d3156b59a43ade68e80f4ac33bdfc0119581c1a1c28049b",
  "assets/vendor/spelling/hunspell/LICENSE-GPL-2.txt": "edaef632cbb643e4e7a221717a6c441a4c1a7c918e6e4d56debc3d8739b233f6",
  "assets/vendor/spelling/hunspell/LICENSE-GPL-3.txt": "3972dc9744f6499f0f9b2dbf76696f2ae7ad8af9b23dde66d6af86c9dfb36986",
  "assets/vendor/spelling/hunspell/LICENSE-LGPL-2.1.txt": "20e50fe7aae3e56378ebf0417d9de904f55a0e61e4df315333e632a4d3555d95",
  "assets/vendor/spelling/hunspell/LICENSE-LGPL-3.txt": "e3a994d82e644b03a792a930f574002658412f62407f5fee083f2555c5f23118",
  "assets/vendor/spelling/hunspell/LICENSE-MPL-1.1.txt": "f849fc26a7a99981611a3a370e83078deb617d12a45776d6c4cada4d338be469",
  "assets/vendor/spelling/hunspell/LICENSE-MPL-2.0.txt": "fab3dd6bdab226f1c08630b1dd917e11fcb4ec5e1e020e2c16f83a0a13863e85",
  "assets/vendor/spelling/hunspell/LICENSE-hunspell-asm.txt": "344a8d323101396c827b9d3a6314554a6aad476221c12f508e89a4edfbc50e51",
  "assets/vendor/spelling/hunspell/LICENSE-hunspell.txt": "3f7ddd07c296edbfe0a47c7bcc82038ad347a2c4f672345b24f95c624db68513",
  "assets/vendor/spelling/hunspell/ORIGEM.txt": "83d898c15a678c01ad5c92f19d83fb2846ef545c27bd3f70a9fb538ba5520e8a",
  "assets/vendor/spelling/hunspell/README-hunspell-asm.md": "885c299e433d696348811bd55fb35a6296ebf6e3a26fa0b79d72605badc63105",
  "assets/vendor/spelling/hunspell/README_en.txt": "bb064f3db7ba5f5536da7d079773f692c5f928822e8aebc3d78259ff6cceb9e5",
  "assets/vendor/spelling/hunspell/README_pt_BR.txt": "9974ce691fdc1fe731717d7a2dc668244405fdc2bf9bf3367eb9b29e85177c88",
  "assets/vendor/spelling/hunspell/en_US.aff": "70fe5778717d097ce2f3326baaa5c1e4d2206d81a5a81d3ea8e11c4770806dd5",
  "assets/vendor/spelling/hunspell/en_US.dic": "829a043cf078d1e80e886289a13823454977f442a239a859d2133ea61944aa60",
  "assets/vendor/spelling/hunspell/engine-wrapper.js": "6b6b693fd78b2bd5ea00bd6156aa183b0caafc4b7c187a8648d1a4c2e70c7c31",
  "assets/vendor/spelling/hunspell/hunspell-asm.js": "2f8ec28dc88ee0874f043124396debdc2ab9b0b64924aa9dc824a1956095d367",
  "assets/vendor/spelling/hunspell/pt_BR.aff": "21d8ad2a769a60e17e2b5ea4ef11d4d593a58b9e2a82d642ef82d6a4c5523865",
  "assets/vendor/spelling/hunspell/pt_BR.dic": "a38bfb26b68ece2834e79fe83e48d5792652970ace12db89d1b9674bf9933183",
  "assets/vendor/spelling/hunspell/spell-worker.js": "8dce7c7548c5efcc69c09b970893c3f47fa2c83a3d3c0f57bd349b2c92af7b39",
  "assets/vendor/spelling/pt-BR-corrections.json": "6ca3e9d75ebce324fa5180cce3c290417943257512f3f206fef51e6d45b2c046",
  "assets/vendor/spelling/pt-BR-source.xml": "a39ade23442cc5df6814684aab635282aed2b596d39189b8dba1801a1f29aaa3",
  "core/app.js?v=200": "99c091616b46bc10caa55636858b7e5b172cdc0c6688d759f7d69730d570a69c",
  "core/database.js?v=200": "e8c37dccd89f649574fb3a85c90441ababda2beb726055c19001ba08a42fbba7",
  "core/pwa.js?v=200": "81cbc9bdd429516f31937b510d3431c95c96fa66af35c9e766b50a03ee135618",
  "core/refinement.js?v=200": "b47ab2d3a6209ea87895bfd69fa0ffa34184da7833d29051cc432ca936ea807c",
  "core/state.js?v=200": "b3934ad8b09db2d8ee7a2e35dfd03aaa21addada28f11b028d8288bb2f60aef4",
  "core/stopwatch.js?v=200": "02967e9a68251cd41a1fe9cde7a64f8569d2adeeeec3ad059a6cdd86f7b6724d",
  "core/theme.js?v=200": "63d6445a5d4d5049f605d259f607e44f7c12cbb564663b94ef16473a475eced7",
  "core/ui.js?v=200": "91e5668743001f5eca0ac590ddb5beb302eb70c1aed33a408ee5e812b6c1ae95",
  "core/utils.js?v=200": "f445714af9885c4a24c3a4d2df1871005e86bd5b833787981ffde49968bdb7c6",
  "index.html": "165555bcb7f2b1b275554e33aa3d37e3f6328dc43ad14fe3d9cf3a871579f07f",
  "manifest.webmanifest": "bc7903bbce2324f9128b62b0cba2b5125fd4ee37cfab992c6addb4380f1b1c9b",
  "modules/academic-automation.js?v=200": "b1f774a05ecc1285afc78d5a07538412619ec3067b96b174a1009c6ccf66c0cf",
  "modules/academic-math.js?v=200": "3469dae41d46c1d4e511f8b6544d298378842e54745e270fea17eb563418088e",
  "modules/academic-tools-integration.js?v=200": "36bbd8ebcfa5b79574f30c8892762f1c2a0ecda8812374913e660fd2ee2b7b4c",
  "modules/academic-tools.js?v=200": "9988da8d6c1d202eddd90eb6279762ff82d46d094756dd57fade2dd99369fab6",
  "modules/academic-workspace.js?v=200": "74649cb607201b1fcb9c3f5f455244b00bb78fead7ab0798c70ad225bf564755",
  "modules/actions.js?v=200": "a311c82ea05d40ad60d0334f5bbc8c9778e09aa3de01b97e71383abd32d121c2",
  "modules/adaptive-review.js?v=200": "961adfc333929390efd34bd18052b65a408135fcb760b4d69f4db101cc294175",
  "modules/adaptive.js?v=200": "33fc7106de46524efd25cdeb16d4d2b390fa13b7f7919d469ee48114511ecd82",
  "modules/automatic-map.js?v=200": "61ee815139a65b56a6ee64bfb11f7f410309f897810cbfcb8e95be92df16c467",
  "modules/bibliography-integration.js?v=200": "ecc3e21839168abdce5555f2ede3254a79bf3bea7ae28450ca8d7d6bd4f1d987",
  "modules/bibliography.js?v=200": "f9857d466f35f769e0b4e00dca6136f31367a6064afd5fe1df0c8c398ef0e264",
  "modules/consolidation.js?v=200": "535208526b52fae56d58c2886e1ef7ae4e46a7234f015b3e85e2e81ca922b5d7",
  "modules/content-learning.js?v=200": "8848eca5495573472e65d796115063623ca629b72a27165485b1f05e897bbb43",
  "modules/equation-editor.js?v=200": "b05d3f8418f41661e0543c6d14c14ca49952f32d637178b639dce3563085109f",
  "modules/exercises.js?v=200": "fdafa57c6706862c697e563b0351352bab655ed26279915891c49edb69e9eee7",
  "modules/flashcards.js?v=200": "5f009aad6f45b0442cd9b298cd9839c8d2fbf6eb8f154937f5d4811227247e6a",
  "modules/fsrs.js?v=200": "2bd0adb6c6a96f7280f393acd14d4d1e4b72067dcade283025bac377324f5008",
  "modules/help-guides.js?v=200": "95e8d0f930c306cf94de796806b9508c56307848335a10f4e67b728d28db5bba",
  "modules/history-portability.js?v=200": "e476b2da6ef3b0cd3c07dedaa58a28e97a4e7116c651d7478b502f9d22894340",
  "modules/interdisciplinary.js?v=200": "722dbf7e4c58ba501742d5475098f47dec86ca018901fad24adeab7b797675e1",
  "modules/knowledge-map.js?v=200": "7299d1edd31f0c5d62bd988430fde7402e7c1deac188356be0bfabf9c2e9c883",
  "modules/learning.js?v=200": "1840edf6717c8c4f1d9e58627795d95fa9437f0486f4ef508f961bdc54774b62",
  "modules/library-advanced.js?v=200": "92664f1ed0e213b29854a1304c9d83789085f1b08a3723b1eee4ef89e56926c7",
  "modules/library-research.js?v=200": "14119b490b9ecb8bc21bb9366dc80457ee20ad4d98a9fd8fec959d4f01398bef",
  "modules/mastery-analytics.js?v=200": "3a33b66e78db6f8f132227d6222ae70982b5a663e19ddc69f96e60474565512c",
  "modules/mastery.js?v=200": "6385272aa22a3de7b92bd7147b11afe7febaf7b4a3712c66ff057060f733675d",
  "modules/math-local.js?v=200": "25ee587deec687a769a4eada201b0abd859bdbdb2ac765110add67953ef9fb90",
  "modules/notifications.js?v=200": "66255a6c1fbe688e7100a9426ca50b0695e3a4664af8ea1289473dafc696125e",
  "modules/pdf-index.js?v=200": "8150978e94ad46b1893d7b63020ccba4e17a37e8f1a3b6100a776acea83be199",
  "modules/pdf-reader.js?v=200": "39e3c266d76ee743e01fc5cfdcf676f7991bfda232f8305757b909c5c4cdbe7a",
  "modules/planning.js?v=200": "721ae996bdbff4a3e68094a81aee65d6ac47f850caaea2a7aa69964ecc8103df",
  "modules/productivity.js?v=200": "f32c38bf6743c8e67d2bb7474e8e08f2047eb1b16639f2379a4800f07b53c4d8",
  "modules/reader-studio.js?v=200": "fd99085a30f92aa210bd89e43451a350ee7ef6f3333a5d23cfb8cdd4b50f33da",
  "modules/research-archive.js?v=200": "974946de2cf96a517c0d0474bb712a4c1918f8c081202458abc1d336a20a87ea",
  "modules/research-integration.js?v=200": "61e5ca57f19be6a0335260feb1bafec17297bbef0d1e14142ce5001dc6ac980a",
  "modules/research-lab.js?v=200": "0ca4a301dc839a6323f936c226d36d7474d5a056094e2024ab7ded1669a9b3e1",
  "modules/review-center.js?v=200": "ebbf1eb78c9160524f5735277f07e1c2292504da014c942e58fb2c76ba643f19",
  "modules/scientific-writing.js?v=200": "7d6ec821baf1ba823a5c10aa0427aa7a8e94ec6644647ff05a803e9195f48812",
  "modules/search-help.js?v=200": "8b28c1963781bf58dcea70396c47ef82a61ea9db1ab3d25a55443457a4d40e90",
  "modules/study-ledger.js?v=200": "ba6a2c3c6f7dd64e252987b2937f77431dc4d62d885707b3fd544551b77e7180",
  "modules/study-station.js?v=200": "acde2a7ce2f44886712b2a8cec2bafd037d27261112b6ef371ac2a098b948703",
  "modules/technical-audit.js?v=200": "436c8eb6ba0c46de9cfc53596bf0e19b0034780952e54e02b780dd3c44ca4a7c",
  "modules/unified-reports.js?v=200": "02cb68574aaa3ea2dbf101e63294a19d6bdbe76ba6cb216cacf6378df88bb2f5",
  "modules/views.js?v=200": "26f5fd6cfd1bca05ab837194bff547f6d517a8a0a0ee9aff9cc5041be78cef34",
  "modules/word-math.js?v=200": "16bf38bc6d266fd30e93ff839ab99f125d77a083c2241885570c032d45f4942e",
  "modules/writing-export.js?v=200": "39a6690c08688a7afdcc7e3ddc249c1c1cb68e162dac26ccd202b8621cff9218",
  "modules/writing-import.js?v=200": "c2e3477c45465bf993d9b1075acf358f27400e9cce3834f835ec603bb67367aa",
  "modules/writing-interface.js?v=200": "58f26d42e63e07e229b104bef3d57b08edfcda0d70768a2893696c449d045d95",
  "modules/writing-large20.js?v=200": "778163b89743693c730985666039d24b0b54f891d8110da0cce01a1fef115798",
  "modules/writing-model.js?v=200": "575ab2d3b9176f420e6f32e3d0963bf5e2c71b0d1e66c88e75461b75b9f455b9",
  "modules/writing-spell20.js?v=200": "0e1ed974070470e99afc16b947db9e3b05bc1788cff3dda053feeb8658994f61",
  "modules/writing-spelling.js?v=200": "08eb4e3418df0c788c64e7d8d6d4ad49802c005209010f179ff82ffa46c3c613",
  "services/backup.js?v=200": "b087447b6b7e6dbccc820e9435a63fbdbf2f988aaf1256311bac34c38c2d3ed7",
  "services/detached-pdfs.js?v=200": "7c24fca9792ee1150791ccd34d2e993e698dc8d71b6c28239dff6b70171d385c",
  "services/google-drive.js?v=200": "cc8ecbb5df3098299900870b5a7bb6c1257816abff1c70ab8e01912a57c08837",
  "services/integrity.js?v=200": "90ded6b76b7d35afea364f09e74f91fefc88fe17d15fb1bea5ca034a4753f65b",
  "styles/main.css?v=200": "3c395851b89b9e2c82e12e30b3a22b7546d9c7d9ca3662e61c147a468f2c23c2"
};
const PDF=local('assets/vendor/pdfjs-3.11.174/'), WORKER=PDF+'pdf.worker.min.js';
const OLD_PDF='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';
const PDF_ALIASES=new Map([[OLD_PDF+'pdf.min.js',PDF+'pdf.min.js'],[OLD_PDF+'pdf.worker.min.js',WORKER]]);
const VIRTUAL=local('assets/vendor/pdf.worker.offline.js');
const EXTERNAL=[];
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
 if(!nav&&!REQUIRED.includes(u.href)&&!oldAsset&&!PDF_ALIASES.has(u.href))return;
 e.respondWith((async()=>{
  const c=await caches.open(CACHE), key=nav?local('index.html'):(PDF_ALIASES.get(u.href)||u.href);
  const r=await c.match(key);if(r)return r;
  if(!nav&&oldAsset){for(const release of [LAST,EARLIER,GUIDE,CONSOLIDATED,PREVIOUS,INTERIM]){if(await caches.has(release)){const old=await (await caches.open(release)).match(key);if(old)return old;}}}
  // Never fetch a potentially newer release under an older release URL.
  if(nav||oldAsset||REQUIRED.includes(u.href)||PDF_ALIASES.has(u.href))return new Response('Recurso offline indisponível. Reconecte e verifique os recursos.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});
  return fetch(req);
 })());
});
