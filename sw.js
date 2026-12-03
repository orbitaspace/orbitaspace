// 04.2 — cache exclusivo de recursos públicos, nunca dados acadêmicos ou OAuth.
const CACHE = 'orbita-shell-042-v1';
const ROOT = new URL(self.registration.scope);
const local = p => new URL(p, ROOT).href;
const PDF = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';
const WORKER = PDF + 'pdf.worker.min.js';
const VIRTUAL = local('assets/vendor/pdf.worker.offline.js');
const FILES = [
  './','index.html','manifest.webmanifest','styles/main.css',
  'assets/icons/orbita-32.png','assets/icons/orbita-180.png','assets/icons/orbita-192.png','assets/icons/orbita-512.png','assets/icons/orbita-maskable.png',
  'assets/vendor/jszip.min.js','core/utils.js','core/stopwatch.js','core/theme.js','core/database.js','core/state.js?v=0377','modules/biophysics-template.js','core/ui.js?v=0377','modules/pdf-reader.js','modules/views.js?v=0379','modules/actions.js?v=0377','services/google-drive.js?v=0379','services/backup.js?v=0379','services/integrity.js?v=0378','services/detached-pdfs.js?v=0379','core/app.js','core/pwa.js?v=042'
].map(local);
const EXTERNAL = [PDF+'pdf.min.js',WORKER];
const REQUIRED = [...FILES,...EXTERNAL,VIRTUAL];
async function prepare(repair=false) {
  const cache = await caches.open(CACHE);
  try {
    const results=await Promise.allSettled([...FILES,...EXTERNAL].map(async url => {
      if(repair && await cache.match(url) && (url!==WORKER || await cache.match(VIRTUAL))) return;
      const response = await fetch(url,{cache:'reload',mode:'cors',credentials:'omit'});
      if (!response.ok || response.type==='opaque') throw Error('Recurso indisponível: '+url);
      await cache.put(url,response.clone());
      if (url===WORKER) await cache.put(VIRTUAL,new Response(await response.arrayBuffer(),{headers:{'Content-Type':'application/javascript; charset=utf-8'}}));
    }));
    if(results.some(r=>r.status==='rejected')) throw Error('Falha ao preparar recursos');
    if (!(await ready())) throw Error('Cache incompleto');
  } catch (error) { if(!repair) await caches.delete(CACHE); throw error; }
}
async function ready() {
  if (!(await caches.has(CACHE))) return false;
  const cache=await caches.open(CACHE);
  return (await Promise.all(REQUIRED.map(url=>cache.match(url)))).every(Boolean);
}
self.addEventListener('install', event => event.waitUntil(prepare().then(()=>self.skipWaiting())));
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));
self.addEventListener('message', event => {
  if(event.data?.type==='ORB_OFFLINE_REPAIR' && event.ports[0]) event.waitUntil(prepare(true).then(()=>event.ports[0].postMessage({ready:true})).catch(()=>event.ports[0].postMessage({ready:false})));
  if(event.data?.type==='ORB_OFFLINE_STATUS' && event.ports[0]) event.waitUntil(ready().then(ok=>event.ports[0].postMessage({version:'04.2',ready:ok})).catch(()=>event.ports[0].postMessage({version:'04.2',ready:false})));
});
self.addEventListener('fetch', event => {
  const req=event.request;
  if(req.method!=='GET' || req.headers.has('Authorization')) return;
  const url=new URL(req.url);
  const navigation=req.mode==='navigate' && url.origin===ROOT.origin && (url.pathname===ROOT.pathname || url.pathname===new URL('index.html',ROOT).pathname);
  if(!navigation && !REQUIRED.includes(url.href)) return;
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    const cached=await cache.match(navigation?local('index.html'):url.href);
    if(cached) return cached;
    if(url.href===VIRTUAL) return fetch(WORKER,{mode:'cors',credentials:'omit'}).then(async r=>{if(!r.ok)throw Error('PDF worker indisponível');return new Response(await r.arrayBuffer(),{headers:{'Content-Type':'application/javascript'}});});
    return fetch(req);
  })());
});
