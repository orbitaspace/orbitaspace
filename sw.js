// 08.2: immutable release cache; no academic data or private network responses.
const VERSION='28.0', CACHE='orbita-shell-280-v1', PHASE270='orbita-shell-270-v1', PHASE260='orbita-shell-260-v1', PHASE250='orbita-shell-250-v1', PHASE240='orbita-shell-240-v1', PHASE234='orbita-shell-234-v1', PHASE233='orbita-shell-233-v1', PHASE232='orbita-shell-232-v1', PHASE231='orbita-shell-231-v1', PHASE23='orbita-shell-230-v1', PHASE22='orbita-shell-220-v1', LAST='orbita-shell-210-v1', PHASE20='orbita-shell-200-v1', PHASE19='orbita-shell-190-v1', EARLIER='orbita-shell-180-v1', GUIDE='orbita-shell-1701-v1', PREVIOUS='orbita-shell-160-v1', INTERIM='orbita-shell-171-v1', CONSOLIDATED='orbita-shell-170-v1';
const ROOT=new URL(self.registration.scope), local=p=>new URL(p,ROOT).href;
const HASHES={
  "apresentacao.html": "0837fa1f73eafa50071da8cb0d5ac36339418e143f4abf1165f46095beaf7f64",
  "assets/icons/orbita-180.png": "e21a3eef60dc39636bca96508e4118b8764a3f8110a01123f17eff1afcf8f385",
  "assets/icons/orbita-180.png?v=280": "e21a3eef60dc39636bca96508e4118b8764a3f8110a01123f17eff1afcf8f385",
  "assets/icons/orbita-192.png": "ad986fb327de2a66153e7d233eb121d047081bf4ede1f2cfaa8372a2846b24bd",
  "assets/icons/orbita-192.png?v=280": "ad986fb327de2a66153e7d233eb121d047081bf4ede1f2cfaa8372a2846b24bd",
  "assets/icons/orbita-32.png": "d22442b0c4969a7e3a1c8c5ec2916dec22c13ddf96d334552e553840812fd3e8",
  "assets/icons/orbita-32.png?v=280": "d22442b0c4969a7e3a1c8c5ec2916dec22c13ddf96d334552e553840812fd3e8",
  "assets/icons/orbita-512.png": "46bb081eb27a89306e625dc9d1d76ba906bf412820de1d2ee170b6fb651cb54a",
  "assets/icons/orbita-maskable.png": "1b6c36518f7cc1a728d2c0c3a0507a92f72629ff94b93e2d0f3954b37c0813eb",
  "assets/vendor/jszip.min.js?v=280": "acc7e41455a80765b5fd9c7ee1b8078a6d160bbbca455aeae854de65c947d59e",
  "assets/vendor/mathjax-tex-svg.js?v=280": "87d82f5c3b1fe8c1e0c95379a881204a4c7077fee45602414a11850266728e12",
  "assets/vendor/ocr/eng.traineddata.gz": "2a66ec904bc0e7657b27e200a874c01e1bc8a58b756cbbaa9afbae736fa50edc",
  "assets/vendor/ocr/tesseract-core-lstm.js": "6510efc4e8b45c5465df30679b9911ffe0071cd2ee982fa064e6f5136ef2de85",
  "assets/vendor/ocr/tesseract-core-lstm.wasm": "66b17df6e20c5329a17ffa9c202a47eaa3e32500b253d4c7f38e7f2bc01457c3",
  "assets/vendor/ocr/tesseract.min.js?v=280": "000c27d9cd0def655f77b36c72a389c0ab13793aa31cb4d7aab56d09c0afbc7e",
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
  "core/app.js?v=280": "e7fe19830b3da6a1fa50a8373b42ec31550e99988e209ffa53a9832f53f6d434",
  "core/database.js?v=280": "76869cee9c7596e0859f652d11b4bdad9b0360093115114793643a472721fe20",
  "core/experience25.js?v=280": "3b6a8aab91d0afc873d6a3e229d0048398411b7a88230297588ab13ed0aadedb",
  "core/feedback27.js?v=280": "68e4ea9be1cf45d109017c1ea7425cf16b19359e161a43f7fe6075fe84ea1f4e",
  "core/feedback28.js?v=280": "3214cd1c11c54ec45fa1a5481591fa28e0ea3c8a878fc8bce45c09063f629365",
  "core/mobile26.js?v=280": "6e03bbdffb3bd7371ed972a5610bda05dda91a4faddce4a9d95647c392fcccea",
  "core/profiles23.js?v=280": "d1efa16094c73ee8766ffd3ae38a46789fa2516fce790e6725518c329f2da729",
  "core/public25.js?v=280": "b56744af819d1a46c4d20b4601bca90d9026aa44ca3467743c3562430a4fb617",
  "core/pwa.js?v=280": "25490bff44274e8d656d0fd75f3dc717796083e040b37ed504ee1d3aaa95f75d",
  "core/refinement.js?v=280": "0148bc5bcdfc3370cd11225efcc55384b76f0cf8a995767c129b6b2c14ded09e",
  "core/reliability28.js?v=280": "b59370d9c0386d5e10db4ad0bfc02f297a7d38c7ba70595239516e95eb3b7e6a",
  "core/state.js?v=280": "a478551e7497d71362fe8fbe99750ee3100278993ed0b0407f4470de61eac172",
  "core/stopwatch.js?v=280": "8f704a7cbba71df1ef74957babc4f0583006d1f2df74487663c1ac1f8c3bd3b4",
  "core/theme.js?v=280": "d2a5f5af42f5146fe5ab994073afb8806b3a4de0c76d418f3a1c806181f4afef",
  "core/ui.js?v=280": "45f9cdae0efdf45d0f1e2967ce15d571483fbfa816f9fb3a341ff0d952112118",
  "core/usability24.js?v=280": "4c12764020e41a35f29f1d05e9df0bb52c3848ae7c025ee2654f7ea3f121b02d",
  "core/utils.js?v=280": "f445714af9885c4a24c3a4d2df1871005e86bd5b833787981ffde49968bdb7c6",
  "index.html": "a3e9c295cedfb009b9f6d3597e714ac28c669fd0a8090d915a65c4dc2380bbc7",
  "manifest.webmanifest": "bc7903bbce2324f9128b62b0cba2b5125fd4ee37cfab992c6addb4380f1b1c9b",
  "modules/academic-automation.js?v=280": "b1f774a05ecc1285afc78d5a07538412619ec3067b96b174a1009c6ccf66c0cf",
  "modules/academic-math.js?v=280": "3469dae41d46c1d4e511f8b6544d298378842e54745e270fea17eb563418088e",
  "modules/academic-tools-integration.js?v=280": "36bbd8ebcfa5b79574f30c8892762f1c2a0ecda8812374913e660fd2ee2b7b4c",
  "modules/academic-tools.js?v=280": "9988da8d6c1d202eddd90eb6279762ff82d46d094756dd57fade2dd99369fab6",
  "modules/academic-workspace.js?v=280": "74649cb607201b1fcb9c3f5f455244b00bb78fead7ab0798c70ad225bf564755",
  "modules/academic27.js?v=280": "6a264fec0025882fd0c2a2c2fbed1e9cd674dcc7a62dbcdb521115c46a25d60b",
  "modules/actions.js?v=280": "1590696c21234069a8f06b69b05810936a84913944108e369d7bc8458034a3c1",
  "modules/adaptive-review.js?v=280": "93015c1b43699eee097c966bde725bcac9ba3be326934a9db8bd7f707f5bb234",
  "modules/adaptive.js?v=280": "33fc7106de46524efd25cdeb16d4d2b390fa13b7f7919d469ee48114511ecd82",
  "modules/automatic-map.js?v=280": "61ee815139a65b56a6ee64bfb11f7f410309f897810cbfcb8e95be92df16c467",
  "modules/bibliography-integration.js?v=280": "ecc3e21839168abdce5555f2ede3254a79bf3bea7ae28450ca8d7d6bd4f1d987",
  "modules/bibliography.js?v=280": "f9857d466f35f769e0b4e00dca6136f31367a6064afd5fe1df0c8c398ef0e264",
  "modules/calendar-popups.js?v=280": "b5997791fc92cfd3a9e64405a77da0e576f47461c3536240fcec3f7bf8a4ce12",
  "modules/consolidation.js?v=280": "61d4d3f8b0e080f73806e97a5296eb6e84dc9c80df312341b4945c652e1b038a",
  "modules/content-learning.js?v=280": "f1b6e0eb121b2e255fed1dc23ea64cf3e564b054e450ab4fd640e7cfc70ff7ff",
  "modules/equation-editor.js?v=280": "b05d3f8418f41661e0543c6d14c14ca49952f32d637178b639dce3563085109f",
  "modules/exercises.js?v=280": "bef1683edb0bf5462c4526dec96f336708414e89d47a45163dc587a1e9e1e6c0",
  "modules/flashcards.js?v=280": "2ce7bb0584f8967ad94d4e2ad1acc8c149687fafc5c7994ed1807e515bc65eec",
  "modules/fsrs.js?v=280": "2bd0adb6c6a96f7280f393acd14d4d1e4b72067dcade283025bac377324f5008",
  "modules/help-guides.js?v=280": "8d57e250a6babd06116049a5650f2fff11f875cb1648759339b5fbc4a644358c",
  "modules/history-portability.js?v=280": "e476b2da6ef3b0cd3c07dedaa58a28e97a4e7116c651d7478b502f9d22894340",
  "modules/interdisciplinary.js?v=280": "8605f106b5acdd34a5e20b578ff9ad074301f66575cdf9c5a5ba2a2b21092e1c",
  "modules/knowledge-map.js?v=280": "7299d1edd31f0c5d62bd988430fde7402e7c1deac188356be0bfabf9c2e9c883",
  "modules/learning.js?v=280": "1840edf6717c8c4f1d9e58627795d95fa9437f0486f4ef508f961bdc54774b62",
  "modules/library-advanced.js?v=280": "92664f1ed0e213b29854a1304c9d83789085f1b08a3723b1eee4ef89e56926c7",
  "modules/library-research.js?v=280": "14119b490b9ecb8bc21bb9366dc80457ee20ad4d98a9fd8fec959d4f01398bef",
  "modules/mastery-analytics.js?v=280": "3a33b66e78db6f8f132227d6222ae70982b5a663e19ddc69f96e60474565512c",
  "modules/mastery.js?v=280": "6385272aa22a3de7b92bd7147b11afe7febaf7b4a3712c66ff057060f733675d",
  "modules/math-local.js?v=280": "25ee587deec687a769a4eada201b0abd859bdbdb2ac765110add67953ef9fb90",
  "modules/notifications.js?v=280": "b24a1f30c2f183582d2266be3b735a18c16097bfa486e08eaba9435248c5f3a2",
  "modules/pdf-index.js?v=280": "5677101b8e0966170aae073950cf8d03c0432c428c7a6a8542c9e903840cebc1",
  "modules/pdf-reader.js?v=280": "e94ad6000c285a205d2ee72155fa663d0ecafed62326c034a1a20a8d94145018",
  "modules/planning.js?v=280": "0ec05fd0928c6018762a4ec1e3d5efeda91992dd35c8681e32e355446facfe35",
  "modules/productivity.js?v=280": "f32c38bf6743c8e67d2bb7474e8e08f2047eb1b16639f2379a4800f07b53c4d8",
  "modules/reader-studio.js?v=280": "fd99085a30f92aa210bd89e43451a350ee7ef6f3333a5d23cfb8cdd4b50f33da",
  "modules/research-archive.js?v=280": "974946de2cf96a517c0d0474bb712a4c1918f8c081202458abc1d336a20a87ea",
  "modules/research-integration.js?v=280": "61e5ca57f19be6a0335260feb1bafec17297bbef0d1e14142ce5001dc6ac980a",
  "modules/research-lab.js?v=280": "0ca4a301dc839a6323f936c226d36d7474d5a056094e2024ab7ded1669a9b3e1",
  "modules/review-center.js?v=280": "ebbf1eb78c9160524f5735277f07e1c2292504da014c942e58fb2c76ba643f19",
  "modules/scientific-writing.js?v=280": "581cfb36562cb3b2b85f141c9e5bc7e62390a837080bf48e8843db55b8b64c2f",
  "modules/search-help.js?v=280": "602ebafb70b6f394f5e4e9d290ba90888079e5bb37f9142f14d4e6fe70b94c18",
  "modules/study-ledger.js?v=280": "ba6a2c3c6f7dd64e252987b2937f77431dc4d62d885707b3fd544551b77e7180",
  "modules/study-station.js?v=280": "e2e1798d44618da85b57e183920ccfc3d8b8e648157c52fbf7b7961738da995d",
  "modules/technical-audit.js?v=280": "436c8eb6ba0c46de9cfc53596bf0e19b0034780952e54e02b780dd3c44ca4a7c",
  "modules/unified-reports.js?v=280": "02cb68574aaa3ea2dbf101e63294a19d6bdbe76ba6cb216cacf6378df88bb2f5",
  "modules/views.js?v=280": "2eaa028ec83c578725ba6e6643d0a0daf95462bde59e46c9a2beb27d6ed40b3a",
  "modules/web-push22.js?v=280": "3ceefd58edfa8509544edd7468f5da1b3dfab97bc5f8170cda74af741a2a9424",
  "modules/word-math.js?v=280": "16bf38bc6d266fd30e93ff839ab99f125d77a083c2241885570c032d45f4942e",
  "modules/writing-export.js?v=280": "39a6690c08688a7afdcc7e3ddc249c1c1cb68e162dac26ccd202b8621cff9218",
  "modules/writing-import.js?v=280": "a0a536645c9a69e7000e9e80089c1de5831fddf4d5f88f3116ff257bda3c7c79",
  "modules/writing-interface.js?v=280": "58f26d42e63e07e229b104bef3d57b08edfcda0d70768a2893696c449d045d95",
  "modules/writing-large20.js?v=280": "778163b89743693c730985666039d24b0b54f891d8110da0cce01a1fef115798",
  "modules/writing-model.js?v=280": "575ab2d3b9176f420e6f32e3d0963bf5e2c71b0d1e66c88e75461b75b9f455b9",
  "modules/writing-punctuation.js?v=280": "0602132b3b7289cfbfe40cad1b56e9e000d31e01a9c0e0edee2bd32ed2c421f2",
  "modules/writing-spell20.js?v=280": "0e1ed974070470e99afc16b947db9e3b05bc1788cff3dda053feeb8658994f61",
  "modules/writing-spelling.js?v=280": "0e59038efb3e092c5ce4e74a4b76695f2db29c65253a7ad43fc5bc5ad81b06c4",
  "privacidade.html": "6f17271dba310a14127dfdf8952e960f940c6bb8523b9717a07808ebcfca81f6",
  "services/backup.js?v=280": "5a7700bdad67f4e7ff5fe2e3b80f6be6811bca662191e907c4fc025d4a7e37a9",
  "services/detached-pdfs.js?v=280": "7c24fca9792ee1150791ccd34d2e993e698dc8d71b6c28239dff6b70171d385c",
  "services/google-drive.js?v=280": "97ab4d9522150b64f008228e2f38a0d250eebd342cb26011b27fd78920a19ced",
  "services/integrity.js?v=280": "90ded6b76b7d35afea364f09e74f91fefc88fe17d15fb1bea5ca034a4753f65b",
  "styles/main.css?v=280": "32693b6565f8759ca187a889e23e8e34775452e10c0bdea4fbe3635cc7b03075",
  "styles/public25.css?v=280": "508759a427ffd875cbc522d5c1457513a79ad27ba190dd1b55e90675a81b3a3c",
  "termos.html": "7e3aee4cd98ab88ae9738bc5f21110de0ecad677bdb8b52f688889c80bb8ed12"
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
 if(e.data?.type==='ORB_PROFILE_MANAGEMENT_CHECK')e.waitUntil((async()=>{
  try{const windows=(await self.clients.matchAll({type:'window',includeUncontrolled:true})).filter(c=>c.url.startsWith(ROOT.href));port.postMessage({version:VERSION,safe:windows.length===1&&windows[0].id===e.source?.id})}
  catch{port.postMessage({version:VERSION,safe:false})}
 })());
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
  if(!nav&&oldAsset){for(const release of [PHASE270,PHASE260,PHASE250,PHASE240,PHASE234,PHASE233,PHASE232,PHASE231,PHASE23,PHASE22,LAST,PHASE20,PHASE19,EARLIER,GUIDE,CONSOLIDATED,PREVIOUS,INTERIM]){if(await caches.has(release)){const old=await (await caches.open(release)).match(key);if(old)return old;}}}
  // Never fetch a potentially newer release under an older release URL.
  if(nav||oldAsset||REQUIRED.includes(u.href)||PDF_ALIASES.has(u.href))return new Response('Recurso offline indisponível. Reconecte e verifique os recursos.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});
  return fetch(req);
 })());
});

// A click on a system reminder opens the corresponding day, without putting titles in URLs.
self.addEventListener('notificationclick',e=>{
 const n=e.notification,d=n?.data?.day,profile=validProfile(n?.data?.profile)?n.data.profile:'legacy';
 if(!n?.tag?.startsWith('orbita-calendar-21-')||n.data?.orbitaCalendar21!==true||typeof d!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(d))return;
 n.close();
 e.waitUntil((async()=>{const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});const matches=x=>x.url.startsWith(ROOT.href)&&(new URL(x.url).searchParams.get('orbitaProfile')||'legacy')===profile;const c=windows.find(x=>matches(x)&&x.focused)||windows.find(matches);if(c){try{await c.focus();c.postMessage({type:'ORB_CALENDAR_OPEN',day:d,profile});return}catch{}}await self.clients.openWindow(local('index.html?calendarDay='+encodeURIComponent(d)+'&orbitaProfile='+encodeURIComponent(profile)))})());
});

// Store the successful Web Push receipt for local fallback deduplication.
function validProfile(p){return p==='legacy'||typeof p==='string'&&/^[a-f0-9]{32}$/.test(p)}
async function pushOwner23(){if(typeof indexedDB==='undefined')return null;let db;try{db=await new Promise((resolve,reject)=>{const r=indexedDB.open('orbita23_push_owner',1);r.onupgradeneeded=()=>r.result.createObjectStore('owner');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});return await new Promise(resolve=>{const r=db.transaction('owner','readonly').objectStore('owner').get('current');r.onsuccess=()=>resolve(r.result||null);r.onerror=()=>resolve(null)})}catch{return null}finally{db?.close()}}
async function recordPush22(job,profile='legacy'){
 if(typeof indexedDB==='undefined')return;
 let db;try{db=await new Promise((resolve,reject)=>{const r=indexedDB.open('orbita-calendar-popup-ledger-21'+(profile==='legacy'?'':'__profile_'+profile),1);r.onupgradeneeded=()=>r.result.createObjectStore('sent',{keyPath:'key'});r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);r.onblocked=()=>reject(Error('ledger'))});await new Promise((resolve,reject)=>{const tx=db.transaction('sent','readwrite');tx.objectStore('sent').put({key:'push22:'+job,done:true,at:Date.now(),owner:'webpush'});tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error)})}catch{}finally{db?.close()}
}
// Background push is delivered by the user's private service, including when no page is open.
self.addEventListener('push',e=>{
 e.waitUntil((async()=>{
  let p={};try{p=e.data?.json()||{}}catch{}
  const owner=await pushOwner23(),profile=validProfile(owner?.profile)?owner.profile:'legacy';
  const today=new Date(),fallback=today.getFullYear()+'-'+String(today.getMonth()+1).padStart(2,'0')+'-'+String(today.getDate()).padStart(2,'0');
  const matched=!p.device||owner?.device===p.device;
  const valid=matched&&p.orbitaPush22===true&&typeof p.day==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(p.day)&&typeof p.job==='string'&&/^(?:[a-f0-9]{64}|test_[a-f0-9]{32})$/.test(p.job),day=valid?p.day:fallback,test=valid&&p.test===true,tag=valid?'orbita-calendar-21-push-'+(profile==='legacy'?'':profile+'-')+p.job:'orbita-calendar-21-push-fallback',label=day.split('-').reverse().join('/');
  await self.registration.showNotification(test?'Órbita Space · teste em segundo plano':'Órbita Space · lembrete importante',{body:!matched?'Aviso recebido de uma inscrição anterior. Abra a Órbita para conferir as configurações.':test?'O Web Push chegou. Você pode voltar à Órbita quando quiser.':'Há um prazo importante no calendário em '+label+'. Toque para conferir.',tag,renotify:false,icon:local('assets/icons/orbita-192.png'),badge:local('assets/icons/orbita-192.png'),data:matched?{orbitaCalendar21:true,day,profile}:{}});
  if(valid&&!test)await recordPush22(p.job,profile);
 })());
});
