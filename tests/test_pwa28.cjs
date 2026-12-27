const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const win={},doc={},sw={},nodes={offlineStatus:{},updateStatus:{},pwaInstallButton:{}};let checks=0,updates=0,repairs=0,ready=true,nextId=0;const queue=new Map();
class Channel{constructor(){this.port1={close(){}};this.port2={send:data=>this.port1.onmessage?.({data})}}}
const worker={postMessage({type},[port]){if(type==='ORB_OFFLINE_STATUS')checks++;if(type==='ORB_OFFLINE_REPAIR'){repairs++;ready=true}setImmediate(()=>port.send({version:'28.0',ready}))}},reg={addEventListener(){},update:async()=>{updates++}};
const navigator={onLine:true,serviceWorker:{controller:worker,addEventListener:(k,v)=>sw[k]=v,register:async()=>reg}};
const ctx=vm.createContext({navigator,window:{isSecureContext:true,matchMedia:()=>({matches:false}),addEventListener:(k,v)=>win[k]=v},document:{hidden:false,getElementById:k=>nodes[k],addEventListener:(k,v)=>doc[k]=v},MessageChannel:Channel,console,setTimeout:f=>{queue.set(++nextId,f);return nextId},clearTimeout:i=>queue.delete(i),UI:{},BackupManager:{},GoogleDrive:{}});
const p=vm.runInContext(fs.readFileSync('core/pwa.js','utf8')+'\nOrbitaPWA',ctx),flush=()=>new Promise(r=>setImmediate(()=>setImmediate(r)));
(async()=>{await flush();assert.equal(checks,1);assert(p.offlineReady);for(let i=0;i<8;i++){win.pageshow();doc.visibilitychange()}await flush();assert.equal(checks,1);
 ready=false;sw.controllerchange();await flush();assert.equal(checks,2);assert(!p.offlineReady);const a=p.retryOffline(),b=p.retryOffline();assert.equal(a,b);await a;assert.equal(updates,1);assert.equal(repairs,1);assert(p.offlineReady);assert(nodes.offlineStatus.textContent.includes('Offline preparado'));
 sw.controllerchange();await flush();assert.equal(checks,5);console.log('PASS: cache checks coalesced, repeated visibility throttled, forced controller checks, single repair and explicit retry.');
})().catch(e=>{console.error(e);process.exitCode=1});
