const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const html=fs.readFileSync('index.html','utf8'),css=fs.readFileSync('styles/main.css','utf8');
const nav=html.match(/<nav class="nav-scroll nav17"[^>]*>([\s\S]*?)<\/nav>/)[1];
const groups=Array.from(nav.matchAll(/<details class="nav17-group" data-nav-group="([^"]+)" open><summary>([^<]+)[\s\S]*?<\/summary><div class="nav17-items">([\s\S]*?)<\/div><\/details>/g)).map(g=>{
 const group={dataset:{navGroup:g[1]},open:true,hidden:false,summary:{textContent:g[2],addEventListener(){}},nodes:[]};
 group.nodes=Array.from(g[3].matchAll(/<button[^>]*data-view="([^"]+)"[^>]*>([\s\S]*?)<\/button>/g)).map(b=>{
  const label=b[2].match(/<span>([^<]+)<\/span>/)[1];
  return {dataset:{view:b[1]},hidden:false,textContent:label,querySelector(){return {textContent:label}},closest:()=>group,focus(){this.focused=true},click(){this.clicked=true}}
 });
 group.querySelector=selector=>selector==='summary'?group.summary:group.nodes.find(n=>n.dataset.view==='dashboard');group.querySelectorAll=sel=>sel.includes('svg')?[]:group.nodes;return group;
});
const expected=['dashboard','planner','station','contents','curriculum','flashcards','exercises','mastery','knowledgeMap','library','notebook','projects','research','writing','tools','reports','grades','attendance','automation','settings'];
assert.deepEqual(groups.flatMap(g=>g.nodes.map(b=>b.dataset.view)),expected);
const active=view=>groups.flatMap(g=>g.nodes).find(n=>n.dataset.view===view), status={hidden:true,textContent:''}, menuClear={hidden:true,addEventListener(){}}, events={},input={value:'',focus(){this.focused=true},addEventListener:(e,f)=>events[e]=f},navEl={querySelectorAll:()=>groups,querySelector:()=>active('dashboard')};
const store=new Map([['orbita_ui17_menu',JSON.stringify({resources:false})]]), body={}, doc={body,activeElement:body,getElementById:id=>({sidebarNav:navEl,navModuleSearch:input,navModuleStatus:status,navModuleClear:menuClear}[id]),querySelectorAll:()=>[]};
const ctx=vm.createContext({document:doc,State:{currentView:'dashboard'},localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)},console});
vm.runInContext(fs.readFileSync('core/refinement.js','utf8')+'\nthis.I=Interface17',ctx);const I=ctx.I;
I.init();assert.equal(groups.find(x=>x.dataset.navGroup==='resources').open,false);
assert.equal(I.filter('cronometro'),1);assert(!active('station').hidden);assert(active('library').hidden);assert.equal(status.hidden,false);
assert.equal(I.filter('relatórios'),1);assert(!active('reports').hidden);
input.value='matemática';events.input();assert(!active('tools').hidden);events.keydown({key:'Enter',preventDefault(){}});assert(active('tools').clicked);
I.filter('nada existente');assert(groups.every(g=>g.hidden));assert.equal(status.textContent,'Nenhum módulo encontrado.');
I.clear();assert(groups.every(g=>!g.hidden));assert.equal(groups.find(x=>x.dataset.navGroup==='resources').open,false);
assert.equal(I.matches('Eletricidade e tensão','tensao ELETR'),true);
I.filter('escrita');I.sync('writing');assert.equal(I.query,'');assert.equal(input.value,'');assert(!active('writing').hidden);
// Checkbox search: no values or selection changes.
const makeRow=(text,checked)=>({textContent:text,hidden:false,checked,querySelector(){return this.checked?{}:null}});
const rows=[makeRow('Física',true),makeRow('Química',false),makeRow('Biologia',true),...Array.from({length:6},(_,i)=>makeRow('Livro '+i,false))];
const create=tag=>({tag,dataset:{},attrs:{},events:{},children:[],value:'',setAttribute(k,v){this.attrs[k]=v},append(...args){this.children.push(...args)},addEventListener(k,fn){this.events[k]=fn}});
doc.createElement=create;const list={dataset:{},querySelectorAll:()=>rows,before(t){this.toolbar=t},addEventListener(k,f){this.change=f}};
I.enhanceLists({querySelectorAll:()=>[list]});const [label,filter,count]=list.toolbar.children;assert.equal(filter.dataset.uiFilter,'true');assert(count.textContent.includes('2 selecionados'));filter.value='quimica';filter.events.input();assert.equal(rows.filter(r=>!r.hidden).length,1);assert(rows[0].checked&&rows[2].checked);assert(count.textContent.includes('2 selecionados'));filter.value='';filter.events.input();assert(rows.every(r=>!r.hidden));const toolbar=list.toolbar;I.enhanceLists({querySelectorAll:()=>[list]});assert.equal(list.toolbar,toolbar);
// Selection and focus only restored to a unique compatible field, without changing value.
const el={id:'q',tagName:'INPUT',type:'text',name:'',value:'abc',selectionStart:1,selectionEnd:2,matches:()=>true,getAttribute:()=>'',getClientRects:()=>[1],focus(){this.focused=true},setSelectionRange(a,b){this.range=[a,b]}};
const container={contains:e=>e===el,querySelectorAll:()=>[el]};doc.activeElement=el;const snap=I.focusSnapshot(container);doc.activeElement=body;const old=doc.getElementById;doc.getElementById=id=>id==='q'?el:old(id);assert(I.restoreFocus(container,snap));assert.deepEqual(el.range,[1,2]);assert.equal(el.value,'abc');doc.activeElement={};assert.equal(I.restoreFocus(container,snap),false);
// UI search fields do not trigger the discard guard; academic fields still do.
doc.querySelectorAll=()=>[{value:'saved'},{value:'search',dataset:{uiFilter:'true'}},{type:'checkbox',checked:true}];
vm.runInContext(fs.readFileSync('core/ui.js','utf8')+'\nthis.u=UI;',ctx);
assert.equal(JSON.stringify(ctx.u.modalFields()),JSON.stringify(['saved',true]));
assert(html.includes('Localizar módulo')&&html.includes('name="theme-color"'));assert(css.includes('.nav17-group')&&css.includes('.list17-toolbar')&&css.includes('prefers-reduced-motion')&&css.includes('font-size:16px'));
function lum(h){return h.match(/../g).map(x=>parseInt(x,16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((a,x,i)=>a+x*[.2126,.7152,.0722][i],0)}
for(const [a,b] of [['ffffff','6948c4'],['ffffff','5134ad'],['f2f2f4','111111'],['a1a1aa','171717'],['454760','ffffff'],['b3a1ff','251e38']]){const l=[lum(a),lum(b)].sort((a,b)=>b-a);assert((l[0]+.05)/(l[1]+.05)>=4.5,a+'/'+b)}
console.log('PASS: 20 módulos preservados, 5 grupos, busca com acentos e sinônimos, teclado, preferências, filtro sem perda de seleção, idempotência, foco/cursor, descarte protegido, contraste de 6 pares e CSS responsivo.');
