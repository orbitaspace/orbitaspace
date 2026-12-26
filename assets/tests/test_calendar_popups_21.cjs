const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const storage=new Map(),records=new Map(),alerts=[],inside=[],messages=[],day='2026-12-23',now=new Date(day+'T08:00:00'),store={meta:new Map(),contents:new Map(),grades:new Map(),projects:new Map()};
const state={config:{},planning:[],contents:[],grades:[],projects:[],calendarPopupRecords:[],subjects:[],getFilteredSubjects:()=>[],getSubjectById:()=>null};
const ctx={console,Date,URL,TextEncoder,Blob,structuredClone,setTimeout,clearTimeout,localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},document:{visibilityState:'visible',baseURI:'https://example.test/space/'},navigator:{serviceWorker:{getRegistration:async()=>({active:true,showNotification:async(t,opt)=>alerts.push([t,opt]),getNotifications:async()=>[]})}},Notification:{permission:'granted'},State:state,DB:{db:{},get:async(s,id)=>structuredClone(store[s].get(id)||null)},Utils:{todayISO:()=>day,addDaysISO:(d,n)=>new Date(Date.parse(d)+n*86400000).toISOString().slice(0,10),formatDate:d=>d,escapeHTML:s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;'),uuid:(()=>{let n=0;return()=>String(++n)})()},UI:{toast(){},openModal(o){messages.push(o)}}};
vm.createContext(ctx);for(const f of ['modules/planning.js','modules/calendar-popups.js'])vm.runInContext(fs.readFileSync(f,'utf8'),ctx);const C=vm.runInContext('CalendarPopups',ctx),P=vm.runInContext('Planning',ctx);
const plain=x=>JSON.parse(JSON.stringify(x)),a={id:'planning_a',kind:'event',title:'Prova',date:day,start:'09:00',repeat:'none',popupEnabled:'on',popupLead:60},b={id:'planning_b',kind:'task',title:'Não marcar',date:day,start:'09:00',priority:'high'},c={id:'planning_c',kind:'study',title:'Já concluída',date:day,start:'09:00',popupEnabled:'on',done:true},r={id:'planning_repeat',kind:'task',title:'Semanal',date:'2026-12-16',repeat:'weekly',popupEnabled:'on',popupLead:60,popupTime:'09:00',completedDates:[day]};
state.planning=[a,b,c,r];for(const x of state.planning)store.meta.set(x.id,x);
const activity={id:'content1',title:'Atividade importante',dueDate:day,status:'inProgress'},other={id:'content2',title:'Outro',dueDate:day,status:'inProgress'};
state.contents=[activity,other];for(const x of state.contents)store.contents.set(x.id,x);
const flag={id:C.token('activity',activity.id),sourceId:activity.id,sourceKind:'activity',popupEnabled:'on',popupLead:60,popupTime:'09:00'};
state.calendarPopupRecords=[flag];store.meta.set(flag.id,flag);
assert.equal(C.prefs().enabled,false);
assert.deepEqual(plain(C.due(now).map(x=>x.title)),['Atividade importante','Prova']);
assert.equal(C.due(new Date(day+'T07:59:00')).length,0);
assert.equal(C.due(new Date('2026-12-25T09:00:00')).length,0);
assert.equal(C.lead('0'),0);assert.equal(C.lead(''),1440);assert.equal(C.time('25:00'),'');
assert(C.quiet({quiet:true,quietStart:'22:00',quietEnd:'07:00'},new Date(day+'T23:00:00')));
assert(!C.quiet({quiet:true,quietStart:'22:00',quietEnd:'07:00'},now));
const fixture=C.due(now);assert(C.ics(fixture,now).includes('TRIGGER:-PT60M'));assert(C.ics([{...fixture[0],title:'Vírgula, ponto; e \\ dos dados\nlinha',lead:0}],now).includes('TRIGGER:PT0M'));const ics=C.ics([{...fixture[0],title:'é'.repeat(120)+'\nBEGIN:VEVENT'}],now);assert.equal((ics.match(/\r\nBEGIN:VEVENT\r\n/g)||[]).length,1);assert(ics.split('\r\n').every(l=>Buffer.byteLength(l)<=75));assert(ics.includes('\\nBEGIN:VEVENT'));
assert(P.render().includes('Lembretes importantes'));assert(C.plannerBadge(a,day).includes('★'));assert(!C.plannerBadge(b,day));assert(C.academicControl({popupKind:'activity',sourceId:'content1'}).includes('★'));assert(C.academicControl({popupKind:'activity',sourceId:'content2'}).includes('Marcar lembrete'));
assert(C.fields(a).includes('Marcar como importante e notificar'));
(async()=>{
 const item=fixture.find(x=>x.kind==='planning');assert(await C.stillValid(item));store.meta.set(a.id,{...a,start:'10:00'});assert(!await C.stillValid(item));store.meta.set(a.id,a);
 const academic=fixture.find(x=>x.kind==='activity');assert(await C.stillValid(academic));store.contents.set(activity.id,{...activity,status:'completed'});assert(!await C.stillValid(academic));store.contents.set(activity.id,activity);
 // Exercise ledger with deterministic simulated serial IDB transactions, including overlapping claims.
 let tail=Promise.resolve();C.db=async()=>({transaction(){let tx={};let complete;const next=new Promise(r=>complete=r);const previous=tail;tail=next;tx.objectStore=()=>({get(key){const req={};previous.then(()=>{req.result=records.get(key);req.onsuccess();tx.oncomplete();complete()});return req},put(v){records.set(v.key,{...v})},delete(k){records.delete(k)}});return tx}});
 assert.deepEqual(await Promise.all([C.ledger('x','claim','A'),C.ledger('x','claim','B')]),[true,false]);await C.ledger('x','done','A');assert(!await C.ledger('x','claim','C'));assert(await C.ledger('y','claim','A'));await C.ledger('y','release','A');assert(await C.ledger('y','claim','B'));
 C.started=true;C.due=()=>fixture;C.cleanup=async()=>{};C.inside=(x)=>{inside.push(x.title);return true};
 await C.refresh();assert.equal(alerts.length,0);
 storage.set(C.key,JSON.stringify({...C.defaults(),enabled:true,mode:'system'}));await C.refresh();assert.equal(alerts.length,2);assert(alerts.every(([t,o])=>o.data.orbitaCalendar21&&!o.body.includes('Prova')));await C.refresh();assert.equal(alerts.length,2);
 // Permission denied: explicitly selected item falls back to in-app, not routine notifications.
 records.clear();ctx.Notification.permission='denied';await C.refresh();assert.equal(inside.length,1);assert.equal(alerts.length,2);
 storage.set(C.key,JSON.stringify({...C.defaults(),enabled:false}));records.clear();await C.refresh();assert.equal(inside.length,1);
 console.log('PASS: popups opt-in, controles, prazos, recorrência, conclusão, preferências, horário, revalidação persistida, deduplicação IDB simulada, sistema/fallback, privacidade, .ics UTF-8 e escape');
})().catch(e=>{console.error(e);process.exitCode=1});
