const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),crypto=require('node:crypto').webcrypto;
(async()=>{
 const storage=new Map(),now=new Date('2026-12-23T12:00:00Z'),rows=[{kind:'planning',sourceId:'secret-id',title:'Sensitive title',date:'2026-12-23',time:'12:00',lead:60}],ctx={console,crypto,Date,URL,TextEncoder,Intl,btoa,atob,structuredClone,setTimeout,clearTimeout,localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},document:{getElementById:()=>null},navigator:{onLine:true},Notification:{permission:'granted'},State:{config:{}},DB:{db:{}},Utils:{escapeHTML:s=>String(s).replace(/</g,'&lt;')},CalendarPopups:{eligible:()=>rows,timestamp:x=>new Date(x.date+'T'+x.time+':00').getTime(),identify:x=>JSON.stringify([x.kind,x.sourceId,x.date,x.time,x.lead]),prefs:()=>({enabled:true,mode:'system',quiet:false,quietStart:'22:00',quietEnd:'07:00'})}};
 vm.createContext(ctx);vm.runInContext(fs.readFileSync('modules/web-push22.js','utf8'),ctx);const C=vm.runInContext('WebPush22',ctx),W=await import('../push-server/worker.mjs'),base=C.defaults();
 assert(!C.handlesDelivery());assert.equal(C.validUrl('https://orbita.user.workers.dev'),'https://orbita.user.workers.dev');assert.equal(C.validUrl('https://orbita.user.workers.dev.evil.com'),'');assert.equal(C.validUrl('http://orbita.workers.dev'),'');
 const local=await C.jobs(now);assert.equal(local.jobs.length,1);assert.deepEqual(Object.keys(local.jobs[0]),['id','day','fire','due']);assert(!JSON.stringify(local).includes('secret-id')&&!JSON.stringify(local).includes('Sensitive title'));assert.equal(local.hash,await W.sha(JSON.stringify(W.canonicalJobs(JSON.parse(JSON.stringify(local.jobs)),now.getTime()))));
 const reg={url:'https://orbita.user.workers.dev',token:'x'.repeat(43),id:'a'.repeat(32),name:'PC',active:true,deviceSig:C.signature(ctx.CalendarPopups.prefs(),{name:'PC'})};
 C.save({...base,...reg});assert(C.handlesDelivery());C.started=true;C.jobs=async()=>local;
 let remote={revision:0,hash:'',count:0,cron_at:1,updated_at:NOW(),device:{enabled:1,last_sent:0}},sent=0;function NOW(){return now.getTime()}
 C.request=async(path,data)=>{if(path.startsWith('/v1/status'))return {...remote};if(path==='/v1/schedule'){sent++;assert.equal(data.revision,remote.revision);remote={...remote,revision:remote.revision+1,hash:await W.sha(JSON.stringify(data.jobs)),count:data.jobs.length,updated_at:NOW()};return remote}if(path==='/v1/pause')return {disabled:true};throw Error(path)};
 await C.refresh(true);assert.equal(sent,1);assert.equal(C.load().revision,1);assert.equal(C.load().hash,local.hash);
 await C.refresh(true);assert.equal(sent,1);
 remote={...remote,revision:2,hash:'remote-different'};await C.refresh(true);assert.equal(sent,1);assert(C.load().conflict);
 remote.hash=local.hash;await C.refresh(true);assert(!C.load().conflict);assert.equal(C.load().revision,2);
 C.jobs=async()=>({...local,jobs:[],hash:await W.sha('[]')});await C.refresh(true);assert.equal(sent,2);assert.equal(remote.count,0);
 C.request=async()=>{throw Error('offline')};C.prepare=async()=>false;await C.pause(false);assert(!C.load().active&&C.load().pendingPause&&C.handlesDelivery());
 C.request=async()=>({disabled:true});assert(await C.pause(false));assert(!C.handlesDelivery());
 // Confirm an inactive-but-reserved space can release the local subscription before deletion.
 let owned=true,paused=0;
 ctx.Profile23={local:ctx.localStorage,owner:async op=>op==='check'?owned:op==='release'?(owned=false,true):false};
 C.load=()=>({...base,...reg,active:false,pendingPause:false});C.profileClaim=false;
 C.request=async path=>{assert.equal(path,'/v1/pause');paused++;return {disabled:true}};
 C.readyReg={pushManager:{getSubscription:async()=>null}};assert(await C.pause(false));assert.equal(paused,1);assert(!owned);
 console.log('PASS: agenda mínima sem títulos, hash compatível com Worker, publicação, conflito/reconciliação, atualização e desativação pendente/confirmada (UI e API simuladas).');
})().catch(e=>{console.error(e);process.exitCode=1});
