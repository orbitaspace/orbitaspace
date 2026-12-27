const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const src=fs.readFileSync('core/usability24.js','utf8'),html=fs.readFileSync('index.html','utf8'),css=fs.readFileSync('styles/main.css','utf8');
const standard=['dashboard','planner','station','contents','curriculum','flashcards','exercises','mastery','knowledgeMap','library','notebook','projects','research','writing','tools','reports','grades','attendance','automation','settings'];
const ids=Array.from(html.match(/<nav class="nav-scroll nav17"[\s\S]*?<\/nav>/)[0].matchAll(/<button[^>]+data-view="([^"]+)"/g),m=>m[1]);assert.deepEqual(ids,standard);assert(html.includes('core/usability24.js?v=260'));assert(css.includes('[data-theme=dark][data-appearance24=oled]'));
function context(data=new Map(),gate=true){
 const calls=[],warnings=[],elements={},root={dataset:{},getAttribute:()=> 'light'},media={matches:false,addEventListener(_,cb){this.change=cb}},group=()=>({children:[],append(node){if(node.parentElement)node.parentElement.children=node.parentElement.children.filter(n=>n!==node);this.children.push(node);node.parentElement=this}});
 const groups={normal:group(),favorites:group()},nodes=standard.map(view=>{const n={dataset:{view}};groups.normal.append(n);return n});
 const nav={querySelector:s=>s.includes('favorites24')?groups.favorites:null};
 elements.sidebarNav=nav;elements.genericModal={classList:{contains:()=>!!elements.u24Dialog||!!elements.u24Quick||!!elements.globalResults}};
 const storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,String(v)),removeItem:k=>data.delete(k)};
 const normalize=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
 const ctx={document:{documentElement:root,getElementById:k=>elements[k]||null,querySelector:s=>null,querySelectorAll:s=>s.includes('#sidebarNav')?nodes:[],createElement:()=>({className:'',innerHTML:''})},window:{matchMedia:()=>media},Profile23:{gateEnabled:true,entryAllowed:gate,local:storage},localStorage:{getItem(){throw Error('must use profile store')},setItem(){throw Error('must use profile store')}},
 Utils:{escapeHTML:v=>String(v).replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;') ,todayISO:()=> '2026-12-26'},
 UI:{modalFields:()=>[],openModal(o){calls.push(['modal',o.title]);for(const k of ['u24Dialog','u24Quick','globalResults'])if(o.bodyHTML.includes('id="'+k+'"'))elements[k]={innerHTML:'',querySelector:()=>null,prepend(x){this.command=x}}},closeModal(){for(const k of ['u24Dialog','u24Quick','globalResults'])delete elements[k]},toast(m){warnings.push(m)}},
 ThemeManager:{apply(t){calls.push(['theme',t]);ctx.u.onBaseTheme(t)}},Interface17:{aliases:{library:'biblioteca livros'},query:'',filter(q){calls.push(['filter',q])},normalize,matches:(s,q)=>normalize(q).split(/\s+/).every(t=>normalize(s).includes(t))},
 App:{VIEW_TITLES:Object.fromEntries(standard.map(k=>[k,k==='library'?'Biblioteca':k])),navigate(k){calls.push(['navigate',k])},renderCurrentView(){calls.push(['render'])}},State:{currentView:'dashboard',books:[{id:'b',title:'Física',hasBinary:true}],contents:[{id:'c'}],notes:[{id:'n'}],projects:[{id:'p'}],writingDocs:[{id:'w'}]},
 GlobalSearch:{category:'Todas',query:'',update(){calls.push(['search'])}},
 Planning:{edit(...args){calls.push(['planning',...args])}},Actions:{openContentModal(){calls.push(['content'])},openNoteModal(id){calls.push(['note',id])},openBookModal(){},openGradeModal(){},openProjectModal(id){calls.push(['project',id])}},Flashcards:{editCard(){calls.push(['flash'])}},
 PDFReader:{currentBook:null,generation:0,async openBook(id){this.currentBook={id};this.generation++}},ContentLearning:{open(id){this.id=id}},
 ScientificWriting:{session:null,async open(id){this.session={draft:{id,blocks:[{type:'paragraph',html:'A'}]},conflict:false}},newDialog(){calls.push(['newDoc'])},add(type){this.session.draft.blocks.push({type})},move(i,delta){const a=this.session.draft.blocks;if(a[i]&&a[i+delta])[a[i],a[i+delta]]=[a[i+delta],a[i]]},remove(i){this.session.draft.blocks.splice(i,1)},touch(){calls.push(['touch'])}},
 confirm:()=>true,console};
 vm.createContext(ctx);vm.runInContext(src+'\nthis.u=Usability24',ctx);
 return {ctx,u:ctx.u,data,calls,warnings,elements,root,media,nodes,groups};
}
(async()=>{
 const locked=context(new Map(),false);locked.u.init();assert.equal(locked.calls.length,0);locked.u.record('view','library');assert.equal(locked.data.size,0);
 const x=context();const {u,ctx,data,calls,elements,groups,root}=x;u.init();
 const corrupt=u.normalize({layout:{order:['recent','recent','evil'],hidden:[...u.defaults().layout.order],widths:{recent:999}},nav:{order:['library','library','evil'],hidden:['dashboard','settings','writing'],pins:['dashboard','writing','library']},appearance:{theme:'<x>',font:'large',accent:'unknown'}});
 assert.equal(corrupt.layout.order[0],'recent');assert.equal(corrupt.layout.order.length,10);assert(!corrupt.layout.hidden.includes('metrics'));assert.equal(corrupt.layout.widths.recent,12);assert.equal(corrupt.nav.pins.join(','),'library');assert.equal(corrupt.nav.hidden.join(','),'writing');assert.equal(corrupt.appearance.theme,'base');
 assert.equal(u.reorder(['a','b','c'],'a','c').join(','),'b,c,a');
 u.openSettings('layout');assert(elements.u24Dialog.innerHTML.includes('Progresso acadêmico'));u.move('progress',-1);u.width('progress',6);u.visibility('calendar',false);u.tab('nav');u.pin('library',true);u.visibility('writing',false);
 u.tab('appearance');u.setAppearance('theme','oled');u.setAppearance('font','large');u.setAppearance('accent','teal');
 assert.equal(data.size,0,'draft is not persisted');u.saveDialog();
 const p=u.read();assert.equal(p.layout.order[0],'progress');assert.equal(p.layout.widths.progress,6);assert(p.layout.hidden.includes('calendar'));assert(p.nav.pins.includes('library'));assert(groups.favorites.children.some(n=>n.dataset.view==='library'));assert(!u.navVisible('writing',''));assert(u.navVisible('writing','escrita'));assert.equal(root.dataset.appearance24,'oled');assert.equal(root.dataset.font24,'large');assert.equal(root.dataset.accent24,'teal');assert(calls.some(x=>x.join(',')==='theme,dark'));
 assert(u.historyStep('undo'));assert.equal(u.read().layout.order[0],'metrics');assert.equal(groups.favorites.children.length,0);assert(u.historyStep('redo'));assert.equal(u.read().layout.order[0],'progress');
 const y=context(data);y.u.init();assert(y.u.read().nav.hidden.includes('writing'));assert(y.groups.favorites.children.some(n=>n.dataset.view==='library'));assert.equal(y.root.dataset.appearance24,'oled');const z=context();z.u.init();assert.equal(z.u.read().nav.hidden.length,0);

 // Exercise the dashboard DOM relocation with lightweight nodes. This verifies
 // preservation of existing controls and visibility/order/width, not rendering.
 class Node {
  constructor(cls='',panel=''){this.className=cls;this.children=[];this.parentElement=null;this.dataset=panel?{panel24:panel}:{};this.style={setProperty:(k,v)=>this[k]=v};this.hidden=false;}
  append(...nodes){for(const n of nodes){n.remove();this.children.push(n);n.parentElement=this}}
  remove(){if(this.parentElement){this.parentElement.children=this.parentElement.children.filter(x=>x!==this);this.parentElement=null}}
  before(...nodes){const p=this.parentElement,i=p.children.indexOf(this);for(const n of nodes)n.remove();p.children.splice(i,0,...nodes);for(const n of nodes)n.parentElement=p}
  matches(s){return s==='[data-panel24]'?!!this.dataset.panel24:s.startsWith('.')&&this.className.split(' ').includes(s.slice(1))}
  querySelectorAll(s){let all=[];for(const child of this.children){if(s.split(',').some(sel=>child.matches(sel)))all.push(child);all.push(...child.querySelectorAll(s))}return all}
  querySelector(s){return this.querySelectorAll(s)[0]||null}
  get firstElementChild(){return this.children[0]||null}
  set innerHTML(v){this.markup=v;if(v.startsWith('<section class="card u24-recent"'))this.append(new Node('card u24-recent','recent'))}
 }
 const dash=new Node(),hero=new Node('aurora-hero'),metrics=new Node('grid-kpi','metrics'),overview=new Node('aurora-overview'),progress=new Node('card','progress'),calendar=new Node('card','calendar'),unknown=new Node('third-party-extension');
 overview.append(progress,calendar);dash.append(hero,metrics,overview,unknown);ctx.document.createElement=()=>new Node();
 u.enhance(dash);const grid=dash.querySelector('.u24-dash-grid');assert(grid);assert.equal(grid.children[0],progress);assert.equal(progress['--u24-span'],'6');assert.equal(progress.dataset.span24,'6');assert(calendar.hidden);assert(grid.children.includes(metrics));assert.equal(hero.parentElement,dash);assert.equal(unknown.parentElement,dash);assert(!dash.querySelector('.aurora-overview'));assert(grid.querySelector('[data-panel24]'));
  // Automatic theme uses current OS preference and responds to a change.
 u.openSettings('appearance');u.setAppearance('theme','auto');u.saveDialog();x.media.matches=true;x.media.change();assert.equal(calls.at(-1).join(','),'theme,dark'); // theme callback already applied during change
 assert(calls.some(c=>c.join(',')==='theme,dark'));
 assert(u.commands('nova tarefa').some(r=>r.id==='create:task'));assert(u.commands('biblioteca').some(r=>r.id==='view:library'));assert(!u.commands('unknown xyz').length);
 u.quick();assert(elements.u24Quick);const before=calls.filter(c=>c[0]==='planning').length;u.run('create:task','quick');assert.equal(calls.filter(c=>c[0]==='planning').length,before+1);assert.equal(calls.find(c=>c[0]==='planning')[2],'task');
 u.run('create:task','quick');assert.equal(calls.filter(c=>c[0]==='planning').length,before+1,'no active dialog');
 // MRU stores no titles or document payloads, de-duplicates and belongs to profile.
 await ctx.PDFReader.openBook('b');ctx.ContentLearning.open('c');ctx.Actions.openNoteModal('n');await ctx.ScientificWriting.open('w');await ctx.PDFReader.openBook('b');const recent=JSON.parse(data.get('orbita_ui24_recent'));
 assert.equal(recent[0].id,'b');assert.equal(recent.filter(r=>r.id==='b').length,1);assert(recent.every(r=>Object.keys(r).sort().join(',')==='at,id,type'));assert(!z.data.has('orbita_ui24_recent'));
 // Undo/redo captures structure only and refuses to lose subsequent editing.
 const s=ctx.ScientificWriting;s.add('table');assert.equal(s.session.draft.blocks.length,2);assert(u.writingStep('undo'));assert.equal(s.session.draft.blocks.length,1);assert(u.writingStep('redo'));assert.equal(s.session.draft.blocks.length,2);
 s.move(1,-1);s.session.draft.blocks[0].caption='edited after movement';assert(!u.writingStep('undo'));assert.equal(s.session.draft.blocks[0].caption,'edited after movement');
 s.remove(0);assert(u.writingStep('undo'));assert.equal(s.session.draft.blocks[0].caption,'edited after movement');
 await s.open('different');assert(!u.writingStep('undo'));
 // Cancel/reset never mutates academic data or sync profile.
 const raw=data.get('orbita_ui24_preferences');u.openSettings('layout');u.resetSection();u.cancel();assert.equal(data.get('orbita_ui24_preferences'),raw);
 assert(![...data.keys()].some(k=>k.includes('sync')||k.includes('pin')));
 const guided=context();guided.u.init();assert(guided.u.applySetup('auto',['library','planner']));const gp=guided.u.read();assert.equal(gp.appearance.theme,'auto');assert(gp.nav.hidden.includes('writing'));assert(!gp.nav.hidden.includes('dashboard'));assert(!gp.nav.hidden.includes('settings'));assert(!gp.nav.hidden.includes('library'));assert(guided.u.navVisible('writing','escrita'));assert(guided.u.applySetup('',null));assert.equal(guided.u.read().appearance.theme,'auto');assert.equal(guided.u.read().nav.hidden.join(','),gp.nav.hidden.join(','));assert.equal(locked.u.applySetup('dark',[]),false);
 console.log('PASS: validated personalization, settings draft and history, pinned original nav controls, hidden searchable routes, isolated preferences and MRU, theme, command forms, conflict-safe writing structure undo/redo (VM with mocked DOM).');
})().catch(e=>{console.error(e);process.exitCode=1});
