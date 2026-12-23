const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),crypto=require('node:crypto').webcrypto;
const src=fs.readFileSync('core/profiles23.js','utf8'),reg='orbita23_profiles_registry:',pre='orbita23_profile:',pinKey='orbita233_pin:',cardKey='orbita233_card:',attempt='orbita233_attempt:',ticket='orbita233_entry_ticket',a='a'.repeat(32);
const l=new Map(),s=new Map(),storage=m=>({get length(){return m.size},key:i=>[...m.keys()][i]??null,getItem:k=>m.get(String(k))??null,setItem:(k,v)=>m.set(String(k),String(v)),removeItem:k=>m.delete(String(k))});
const local=storage(l),session=storage(s);
const root='https://orbitaspace.github.io/orbitaspace/index.html';
l.set(reg+a,JSON.stringify({id:a,name:'Espaço A',drive:'drive-a',driveName:'Conta A',status:'active'}));l.set('orbita23_last_profile',a);l.set('orbita_v2_active_sem','private-legacy');l.set(pre+a+':orbita_v2_active_sem','private-a');
const photo='data:image/jpeg;base64,YWJj';l.set(cardKey+a,JSON.stringify({name:'Ana',photo,seed:false}));
let fakeTime=Date.now(),archiveCalls=0,deleted=0,downloads=0;
class FakeDate extends Date{static now(){return fakeTime}}
function ctxFor(url=root){
 let assigned,modal,warning;
 const host={innerHTML:''},message={textContent:''},input={value:'',focus(){}},doc={getElementById:id=>id==='profileGate233'?{}:id==='profileGateContent'?host:id==='profileGateMessage'?message:id==='p233Pin'?input:null,body:{classList:{add(){}}},documentElement:{setAttribute(){}}};
 const ctx={URL,TextEncoder,crypto,Date:FakeDate,Blob,setTimeout,clearTimeout,window:{localStorage:local,sessionStorage:session,addEventListener(){},matchMedia:()=>({matches:false})},history:{state:null,replaceState(st,t,u){ctx.location.href=u}},location:{href:url,assign(v){assigned=v},replace(v){assigned=v}},document:doc,navigator:{},Utils:{escapeHTML:s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')},UI:{openModal(x){modal=x},closeModal(){},toast(m){warning=m}},State:{subjects:[],profile:null,config:{}},App:{renderCurrentView(){}},Actions:{compressProfilePhoto:async()=>photo},confirm:()=>true,FormData:class{constructor(x){this.x=x}get(k){return this.x[k]??null}}};
 vm.createContext(ctx);vm.runInContext(src,ctx);return {p:ctx.Profile23,c:ctx,host,message,assigned:()=>assigned,modal:()=>modal,warning:()=>warning}
}
const ev=(data={},dataset={},submitter='save')=>({preventDefault(){},currentTarget:{...data,dataset},submitter:{value:submitter}});
(async()=>{
 let x=ctxFor();assert(x.p.gateEnabled&&!x.p.entryAllowed);assert.equal(x.p.local.getItem('orbita_v2_active_sem'),null);x.p.local.setItem('orbita_v2_active_sem','bad');assert.equal(l.get('orbita_v2_active_sem'),'private-legacy');assert.equal(await x.p.acquire(),false);
 x.p.startGate();assert.match(x.host.innerHTML,/Quem vai estudar/);assert.match(x.host.innerHTML,/Ana/);assert.match(x.host.innerHTML,/data:image\/jpeg;base64,YWJj/);assert.match(x.host.innerHTML,/Criar perfil/);
 // URL-only route and forged/mismatched ticket do not enter.
 assert(!ctxFor(root+'?orbitaProfile='+a).p.entryAllowed);s.set(ticket,JSON.stringify({p:a,nonce:'f'.repeat(32),until:fakeTime+30000,seal:null}));assert(!ctxFor(root+'?orbitaProfile='+a+'&orbitaEntry='+('b'.repeat(32))).p.entryAllowed);
 x=ctxFor();x.p.startGate();await x.p.choose(a);const link=x.assigned();assert(link.includes('orbitaEntry='));
 let entered=ctxFor(link);assert(entered.p.entryAllowed);assert.equal(entered.p.id,a);assert.equal(entered.p.local.getItem('orbita_v2_active_sem'),'private-a');assert(!entered.c.location.href.includes('orbitaEntry'));assert(!s.has(ticket));assert(!ctxFor(entered.c.location.href).p.entryAllowed);
 // Create a real salted PIN on active profile, with leading zeros.
 entered.p.pinSettings();assert.match(entered.modal().title,/PIN/);await entered.p.savePin(ev({pin:'0007',repeat:'0007'}));const cred=JSON.parse(l.get(pinKey+a));assert.equal(cred.v,1);assert.equal(cred.hash.length,64);assert.equal(cred.salt.length,32);assert(!l.get(pinKey+a).includes('"pin"'));assert(!l.get(pinKey+a).includes('0007'));
 // Clearing academic preferences never deletes the PIN or other profiles' preferences.
 entered.p.clearPreferences();assert(l.has(pinKey+a));assert.equal(l.get('orbita_v2_active_sem'),'private-legacy');
 x=ctxFor(root+'?orbitaProfile='+a);x.p.startGate();assert.match(x.host.innerHTML,/PIN ativo/);await x.p.choose(a);assert.match(x.host.innerHTML,/PIN de quatro dígitos/);assert(!x.assigned());
 for(let i=0;i<5;i++)await x.p.enterPin(ev({pin:'1111'},{p23:a}));assert.match(x.message.textContent,/Aguarde/);assert(!x.assigned());assert(JSON.parse(l.get(attempt+a)).until>fakeTime);
 await x.p.enterPin(ev({pin:'0007'},{p23:a}));assert.match(x.message.textContent,/Muitas tentativas/);fakeTime+=31000;
 await x.p.enterPin(ev({pin:'0007'},{p23:a}));assert(x.assigned());
 entered=ctxFor(x.assigned());assert(entered.p.entryAllowed&&entered.p.id===a);assert(!l.has(attempt+a));
 // Change / remove current PIN require previous PIN; store only derived data.
 const oldPin=l.get(pinKey+a);await entered.p.savePin(ev({old:'1111',pin:'9876',repeat:'9876'}));assert.equal(l.get(pinKey+a),oldPin);
 await entered.p.savePin(ev({old:'0007',pin:'9876',repeat:'9876'}));assert.notEqual(l.get(pinKey+a),oldPin);
 await entered.p.savePin(ev({old:'0007'}, {},'remove'));assert(l.has(pinKey+a));await entered.p.savePin(ev({old:'9876'},{},'remove'));assert(!l.has(pinKey+a));
 // Profile card uses academic identity (including updated photo) without changing other data.
 entered.c.State.profile={preferredName:'Ana Maria',photo};entered.p.syncCard();assert.equal(JSON.parse(l.get(cardKey+a)).name,'Ana Maria');
 entered.p.exitProfiles();assert(!entered.assigned().includes('orbitaProfile'));assert(!ctxFor(entered.assigned()).p.entryAllowed);
 // Creation with photo and optional PIN; gate itself creates no academic DB.
 x=ctxFor();x.p.startGate();x.p.createScreen();assert.match(x.host.innerHTML,/Foto \(opcional\)/);
 await x.p.createFromGate(ev({name:'Pessoa B',pin:'1234',repeat:'4321'}));assert(!x.assigned());assert.match(x.message.textContent,/iguais/);
 await x.p.createFromGate(ev({name:'Pessoa B',pin:'1234',repeat:'1234',photo:{size:4}}));const created=ctxFor(x.assigned());assert(created.p.entryAllowed);const id=created.p.id;assert.notEqual(id,a);assert.equal(JSON.parse(l.get(cardKey+id)).photo,photo);assert.equal(JSON.parse(l.get(cardKey+id)).seed,true);assert(l.has(pinKey+id));
 // An empty PIN is optional, not a mandatory account.
 x=ctxFor();x.p.startGate();x.p.createScreen();await x.p.createFromGate(ev({name:'Pessoa C',pin:'',repeat:''}));const noPin=ctxFor(x.assigned());assert(noPin.p.entryAllowed);assert(!l.has(pinKey+noPin.p.id));
 // Other profiles cannot archive/delete a PIN-protected space without its PIN.
 noPin.p.archive(id);assert.match(noPin.modal().title,/protegido/);noPin.p.confirmDelete(id);assert.match(noPin.modal().bodyHTML,/PIN do espaço/);
 noPin.c.navigator.locks={request:async (n,opts,fn)=>fn({name:n})};await noPin.p.deleteSpace(ev({spaceName:'Pessoa B',accept:'on',pin:'4567'},{p23:id}));assert.match(noPin.warning(),/PIN incorreto/);assert(l.has(reg+id));await noPin.p.archive(id,false,'4567');assert.match(noPin.warning(),/PIN incorreto/);assert.equal(JSON.parse(l.get(reg+id)).status,'active');
 // Existing account isolation and prompt selection remain, no access token before data.
 assert.match(fs.readFileSync('services/google-drive.js','utf8'),/prompt:'select_account'/);
 assert.match(fs.readFileSync('services/google-drive.js','utf8'),/Profile23.bindDrive\(identity\?\.user\?\.permissionId,identity\?\.user\?\.displayName\)/);
 assert.match(fs.readFileSync('core/database.js','utf8'),/gateEnabled&&!Profile23.entryAllowed/);
 const app=fs.readFileSync('core/app.js','utf8');assert(app.indexOf('Profile23.startGate()')<app.indexOf('await DB.init()'));
 // Calendar launch keeps target-only date.
 x=ctxFor(root+'?orbitaProfile='+a+'&calendarDay=2026-12-24');x.p.startGate();assert.match(x.host.innerHTML,/lembrete de calendário/);await x.p.choose(a);assert(x.assigned().includes('calendarDay=2026-12-24'));
 x=ctxFor(root+'?orbitaProfile='+a+'&calendarDay=2026-12-24');x.p.startGate();await x.p.choose('legacy');assert(!x.assigned().includes('calendarDay'));
 console.log('PASS: gate, no URL bypass, single-use ticket, isolated preferences, photo/name, optional PIN with real PBKDF2, cooldown, change/remove, creation, protected management, Drive selection, calendar routing (VM/mock DOM).');
})().catch(e=>{console.error(e);process.exitCode=1});
