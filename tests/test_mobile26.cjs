// VM regression: profile-scoped preferences, navigation, viewport, table scroll and reader.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const src=fs.readFileSync('core/mobile26.js','utf8'),html=fs.readFileSync('index.html','utf8'),css=fs.readFileSync('styles/main.css','utf8');
function fakeNode(){
 const a=new Map();return {dataset:{},isConnected:true,children:[],hidden:false,hasAttribute:k=>a.has(k),getAttribute:k=>a.get(k),setAttribute:(k,v)=>a.set(k,String(v)),removeAttribute:k=>a.delete(k),querySelector(){return null},querySelectorAll(){return []}};
}
function make({active=true,storage=new Map(),width=390,desktop=false,fail=false}={}){
 const body=fakeNode(),window={innerWidth:width,innerHeight:844,visualViewport:{height:844,scale:1,addEventListener(){}},addEventListener(k,fn){this[k]=fn}},elements={},slots=[0,1,2].map(i=>{const n=fakeNode(),span=fakeNode();n.dataset.m26Slot=String(i);n.querySelector=k=>k==='span'?span:null;return n});
 const state={currentView:'dashboard'},calls=[],mql={matches:desktop,addEventListener(k,fn){this[k]=fn}};
 elements.globalSemesterSelect={selectedOptions:[{textContent:'2026.2'}]};elements.m26ContextLabel=fakeNode();elements.m26ContextToggle=fakeNode();
 const document={body,activeElement:null,getElementById:k=>elements[k],querySelectorAll:s=>s.includes('m26-slot')?slots:[],querySelector:()=>null,addEventListener(){},createElement:()=>fakeNode()};
 let modal,closed=0;
 const ctx=vm.createContext({window,document,matchMedia:()=>mql,requestAnimationFrame:fn=>{fn();return 1},State:state,Profile23:{gateEnabled:true,entryAllowed:active,local:{getItem:k=>storage.get(k),setItem(k,v){if(fail)throw Error('storage');storage.set(k,v)}}},localStorage:{getItem(){throw Error('global store')},setItem(){throw Error('global store')}},UI:{syncNavigation(){calls.push('nav')},toggleSidebar(v){calls.push(v)},openModal:v=>modal=v,closeModal(){closed++},toast:(...v)=>calls.push(v)},StudyStation:{focus:false,draft:null},Flashcards:{session:null},PDFReader:{currentBook:{totalPages:10},pageNum:1,pdfDoc:{numPages:10}}});
 vm.runInContext(src+'\nthis.m=Mobile26',ctx);
 return {ctx,m:ctx.m,storage,body,window,elements,slots,state,calls,mql,get modal(){return modal},get closed(){return closed}}
}
const locked=make({active:false});locked.m.init();assert.equal(locked.calls.length,0);assert.equal(locked.storage.size,0);
const x=make(),m=x.m;m.init();
assert.equal(x.body.dataset.mobile26,'bottom');assert.equal(x.body.dataset.m26Compact,'true');assert.equal(x.body.dataset.m26Context,'false');
assert.equal(x.elements.m26ContextLabel.textContent,'2026.2');m.toggleContext();assert.equal(x.elements.m26ContextToggle.getAttribute('aria-expanded'),'true');
assert.equal(x.slots.map(n=>n.dataset.view).join(','),'contents,planner,library');
assert.equal(m.layout(1024,false,'right'),'right');assert.equal(m.layout(1180,false,'bottom'),'bottom');assert.equal(m.layout(1200,true,'bottom'),'desktop');assert.equal(m.layout(600,false,'right'),'bottom');
assert(m.keyboardState({mobile:true,editing:true,scale:1,innerHeight:844,baseHeight:844,visibleHeight:500}));assert(!m.keyboardState({mobile:true,editing:true,scale:1.5,innerHeight:844,baseHeight:844,visibleHeight:500}));assert(!m.keyboardState({mobile:true,editing:false,scale:1,innerHeight:844,baseHeight:844,visibleHeight:500}));
const norm=m.normalize({slots:['bad','flashcards','flashcards','__proto__'],tablet:'unknown',compact:'yes'});assert.equal(norm.slots.join(','),'flashcards,contents,planner');assert.equal(norm.tablet,'auto');assert.equal(norm.compact,true);assert.throws(()=>m.validated({slots:['library','library','tools']}));assert.throws(()=>m.validated({slots:['dashboard','library','tools']}));
m.openSettings();assert(x.modal.bodyHTML.includes('Início e Mais'));assert(x.modal.bodyHTML.includes('id="m26Tablet"'));let ev={preventDefault(){},currentTarget:{reportValidity:()=>true}};
const fields=(a,tablet='right')=>{for(let i=0;i<3;i++)x.elements['m26Slot'+i]={value:a[i]};x.elements.m26Tablet={value:tablet};x.elements.m26Compact={checked:false};x.elements.m26Focus={checked:true}};
fields(['library','library','flashcards']);m.save(ev);assert.equal(x.storage.size,0);assert.equal(x.closed,0);
fields(['station','flashcards','settings']);m.save(ev);assert.equal(x.closed,1);assert.equal(x.slots.map(n=>n.dataset.view).join(','),'station,flashcards,settings');assert.equal(m.shortcutViews().join(','),'dashboard,station,flashcards,settings');assert.equal(x.slots[0].getAttribute('onclick'),"App.navigate('station')");assert.equal(x.storage.size,1);assert.equal(x.body.dataset.m26Compact,'false');
const same=make({storage:x.storage,width:1024});same.m.init();assert.equal(same.body.dataset.mobile26,'right');assert.equal(same.m.shortcutViews().join(','),'dashboard,station,flashcards,settings');
const other=make();other.m.init();assert.equal(other.m.shortcutViews().join(','),'dashboard,contents,planner,library');
same.window.innerWidth=390;same.window.resize();assert.equal(same.body.dataset.mobile26,'bottom');
same.state.currentView='station';same.ctx.StudyStation.focus=true;same.ctx.StudyStation.draft={id:'fictional'};same.m.syncView();assert.equal(same.body.dataset.m26Focus,'true');
same.state.currentView='flashcards';same.ctx.Flashcards.session={focus:true};same.m.syncView();assert.equal(same.body.dataset.m26Focus,'true');
same.state.currentView='planner';same.m.syncView();assert.equal(same.body.dataset.m26Focus,'false');
m.reset();assert.equal(m.shortcutViews().join(','),'dashboard,contents,planner,library');assert.equal(x.body.dataset.m26Compact,'true');
const bad=make({fail:true});bad.m.init();bad.m.reset();assert.equal(bad.closed,0);assert(bad.calls.at(-1)[0].includes('Não foi possível'));
for(const k of ['m26PdfPrev','m26PdfNext','m26PdfPage'])x.elements[k]=fakeNode();m.readerState();assert(x.elements.m26PdfPrev.disabled);assert(!x.elements.m26PdfNext.disabled);assert.equal(x.elements.m26PdfPage.textContent,'Página 1 de 10');x.ctx.PDFReader.pageNum=10;m.readerState();assert(x.elements.m26PdfNext.disabled);assert(!x.elements.m26PdfPrev.disabled);
const table=fakeNode(),wrapper=fakeNode();wrapper.scrollWidth=650;wrapper.clientWidth=320;wrapper.querySelector=()=>table;let hints=[];wrapper.before=h=>hints.push(h);const root={querySelectorAll:()=>[wrapper]};
m.enhanceTables(root);assert.equal(hints.length,1);assert(!hints[0].hidden);assert.equal(wrapper.getAttribute('tabindex'),'0');assert.equal(wrapper.getAttribute('role'),'region');m.enhanceTables(root);assert.equal(hints.length,1);
wrapper.clientWidth=700;m.enhanceTables(root);assert(hints[0].hidden);assert(!wrapper.hasAttribute('tabindex'));assert(!wrapper.hasAttribute('role'));assert(!m.overflow(500,0));
assert.equal((html.match(/data-m26-slot=/g)||[]).length,3);assert(html.includes('aria-controls="m26Context"'));assert(html.includes('core/mobile26.js?v=260'));assert(css.includes('[data-mobile26=right]'));assert(css.includes('[data-m26-keyboard=true]'));assert(css.includes('.pdf-reading-mode .m26-reader-pagination'));
const psrc=fs.readFileSync('modules/planning.js','utf8');assert(psrc.includes('Planning.jumpDate(this.value)'));
const c=vm.createContext({Utils:{addDaysISO(v){const d=new Date(v+'T00:00:00Z');return isNaN(d)?'':d.toISOString().slice(0,10)}},UI:{toast:()=>{}},App:{renderCurrentView(){}}});vm.runInContext(psrc+'\nthis.p=Planning',c);c.p.day='2026-12-26';c.p.jumpDate('2027-02-10');assert.equal(c.p.day,'2027-02-10');c.p.jumpDate('2027-02-30');assert.equal(c.p.day,'2027-02-10');
const pdf=fs.readFileSync('modules/pdf-reader.js','utf8');assert(pdf.includes('id="m26PdfPrev" onclick="PDFReader.prevPage()"'));assert(pdf.includes('id="m26PdfNext" onclick="PDFReader.nextPage()"'));assert(pdf.includes('ReaderStudio.beforePage()'));
console.log('PASS: mobile shortcuts, settings validation, tablet layout/orientation, compact header, focus, keyboard rules, profile isolation, table overflow, PDF page bounds, and date navigation (VM/DOM simulated).');
