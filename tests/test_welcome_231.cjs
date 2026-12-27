const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const source=fs.readFileSync('core/profiles23.js','utf8'),helpSource=fs.readFileSync('modules/help-guides.js','utf8'),html=fs.readFileSync('index.html','utf8');
const realGuideIds=new Set([...helpSource.matchAll(/\{id:'([^']+)'/g)].map(m=>m[1]));
const storage=(m=new Map())=>({get length(){return m.size},key(i){return [...m.keys()][i]??null},getItem(k){return m.get(String(k))??null},setItem(k,v){m.set(String(k),String(v))},removeItem(k){m.delete(String(k))}});
const local=storage(),session=storage();
function bootstrap(profile='legacy',state={subjects:[],contents:[]}){
 let modal,active=false,focus='',scroll={scrollTop:123},opened=0,closed=0,sidebar;
 const ctx={URL,State:state,window:{localStorage:local,sessionStorage:session},location:{href:'https://orbitaspace.github.io/orbitaspace/?orbitaProfile='+profile},history:{state:null,replaceState(){}},Utils:{escapeHTML(s){return s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')}},UI:{openModal(x){modal=x;active=true},closeModal(){active=false;closed++},toggleSidebar(v){sidebar=v},toast(m){throw Error(m)}},document:{getElementById(id){return id==='genericModal'?{classList:{contains:()=>active}}:id==='modalBody'?scroll:null}},HelpCenter:{open(){assert(!active,'HelpCenter cannot open over an active modal');active=true;opened++},focusGuide(id){assert(active);assert(realGuideIds.has(id));focus=id}}};
 vm.createContext(ctx);vm.runInContext(source,ctx);
 return {p:ctx.Profile23,get modal(){return modal},get active(){return active},get focus(){return focus},get opened(){return opened},get closed(){return closed},get sidebar(){return sidebar},scroll};
}
const a=bootstrap(),p=a.p;
p.boot();assert(a.active);assert.match(a.modal.title,/Bem-vindo/);assert.match(a.modal.bodyHTML,/Etapa 1 de 8/);
assert.match(a.modal.bodyHTML,/Central de Ajuda/);assert.match(a.modal.bodyHTML,/Configurações/);assert.match(a.modal.bodyHTML,/cabeçalho/);assert.match(a.modal.footerHTML,/Conhecer as funções/);assert.match(a.modal.footerHTML,/Pular tour/);
assert.equal(a.scroll.scrollTop,0);assert.equal(p.local.getItem('orbita23_welcome'),'1');
const expected=['Organize sua graduação','Planeje seu dia e estude','Pratique e consolide','Construa seu acervo','Produza trabalhos','Acompanhe sua evolução','Proteja seus dados'];
const found=new Set();
for(let i=1;i<=expected.length;i++){
 p.tour(i);assert(a.modal.bodyHTML.includes(expected[i-1]));assert(a.modal.bodyHTML.includes('Etapa '+(i+1)+' de 8'));assert(a.modal.bodyHTML.includes('Na prática'));assert(a.modal.bodyHTML.includes('Precisa de ajuda?'));assert(a.modal.footerHTML.includes('Voltar'));
 const guides=[...a.modal.bodyHTML.matchAll(/data-guide="([^"]+)"/g)].map(m=>m[1]);assert(guides.length>=3);
 for(const id of guides){assert(realGuideIds.has(id),id);found.add(id);p.tour(i);p.openHelp(id);assert.equal(a.focus,id);assert.equal(a.sidebar,false)}
}
assert(found.size>=25);
p.tour(7);assert.match(a.modal.footerHTML,/Começar a usar a Órbita/);assert.match(a.modal.bodyHTML,/Como instalar/);
p.install();assert.match(a.modal.bodyHTML,/Voltar aos primeiros passos/);p.resumeTour();assert.match(a.modal.bodyHTML,/Etapa 8 de 8/);
p.tour(4);p.finishTour(false);assert(!a.active);p.boot();assert(!a.active);p.resumeTour();assert.match(a.modal.bodyHTML,/Etapa 5 de 8/);p.tour(-1);assert.match(a.modal.bodyHTML,/Etapa 5 de 8/);
p.tour(7);p.finishTour(true);p.resumeTour();assert.match(a.modal.bodyHTML,/Etapa 1 de 8/);
p.openHelp();assert(a.opened>25);assert(a.closed>25);
assert.match(helpSource,/Rever ou continuar o tour inicial/);assert.match(fs.readFileSync("core/experience25.js","utf8"),/onclick="Profile23.openHelp\(\)"/);assert(!html.includes("p231-help-nav"));
assert.match(p.panel(),/Profile23.resumeTour\(\)/);
const newId='a'.repeat(32);local.setItem('orbita23_profiles_registry:'+newId,JSON.stringify({id:newId,name:'Nova pessoa',createdAt:9}));
const b=bootstrap(newId);assert.equal(b.p.local.getItem('orbita23_welcome'),null);b.p.boot();assert.match(b.modal.bodyHTML,/Etapa 1 de 8/);b.p.tour(5);assert.equal(b.p.local.getItem('orbita23_tour_progress'),'5');assert.equal(p.local.getItem('orbita23_tour_progress'),'0');
const oldId='b'.repeat(32);local.setItem('orbita23_profiles_registry:'+oldId,JSON.stringify({id:oldId,name:'Já usa',createdAt:10}));const state={subjects:[{id:'disciplina-real'}]};const existing=bootstrap(oldId,state);existing.p.boot();assert(!existing.active);assert.equal(existing.p.local.getItem('orbita23_welcome'),'1');existing.p.resumeTour();assert.match(existing.modal.bodyHTML,/Etapa 1 de 8/);assert.deepEqual(state,{subjects:[{id:'disciplina-real'}]});
const invalid=bootstrap('c'.repeat(32));invalid.p.openHelp();assert.match(invalid.modal.title,/Gerenciar espaços locais/);assert.equal(invalid.opened,0);
console.log('PASS: first-use tour, eight steps, actual guide identifiers, help navigation, skip, resume, complete, profile separation and existing data (VM/UI simulated).');
