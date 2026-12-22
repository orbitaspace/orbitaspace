const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const el={help17Results:{},help17Count:{},help17Query:{},help17Area:{},genericModal:{classList:{contains:()=>false}}};
const calls=[];const ctx={State:{currentView:'knowledgeMap'},Planning:{tab:'calendar'},Utils:{escapeHTML:s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;')},App:{navigate:v=>calls.push(['navigate',v])},AcademicAutomation:{open:v=>calls.push(['automation',v])},UI:{openModal:o=>calls.push(['modal',o]),closeModal:()=>calls.push(['close'])},document:{getElementById:k=>el[k]}};
vm.createContext(ctx);
vm.runInContext(fs.readFileSync('modules/search-help.js','utf8')+'\n'+fs.readFileSync('modules/help-guides.js','utf8')+'\nthis.guides=HelpGuides;this.help=HelpCenter;',ctx);
const g=ctx.guides,h=ctx.help,html=fs.readFileSync('index.html','utf8');
assert.equal(g.groups.length,6);assert.equal(g.guides.length,30);assert.equal(new Set(g.guides.map(x=>x.id)).size,30);
for(const [,v] of html.matchAll(/data-view="([^"]+)"/g))assert(g.guides.some(x=>x.view===v),'missing '+v);
for(const x of g.guides){assert(x.steps.length>=3,x.id);assert(g.html(x).includes('<ol><li>'));assert(g.html(x).includes('Como usar'));assert(g.html(x).includes('HelpCenter.goGuide(\''+x.id+'\')'));}
assert(g.select(-1,'revisao').some(x=>x.id==='reviews'));assert(g.select(-1,'conexao automatica').some(x=>x.id==='map'));assert(g.select(-1,'pdf').some(x=>x.id==='pdf'));assert.equal(g.select(1,'conexao automatica').length,0);
h.open();assert.equal(h.selected,'map');assert(calls[0][1].bodyHTML.includes('data-ui-filter="true"'));assert(el.help17Results.innerHTML.includes('Legenda do mapa'));assert(el.help17Count.textContent.includes('30'));assert(calls[0][1].bodyHTML.includes("HelpCenter.focusGuide('map')")); h.focusGuide('map');assert.equal(h.area,2);assert.equal(h.selected,'map');h.clearGuides();
h.setQuery('não existe 123');assert(el.help17Results.innerHTML.includes('Nenhum guia'));h.clearGuides();assert(el.help17Count.textContent.includes('30'));
h.setArea('4');assert.equal(h.area,4);assert(el.help17Results.innerHTML.includes('Relatórios centralizados'));assert(!el.help17Results.innerHTML.includes('Google Drive e sincronização'));
h.goGuide('reviews');assert.equal(ctx.Planning.tab,'reviews');assert.deepEqual(calls.slice(-2),[['close'],['navigate','planner']]);
h.goGuide('automation');assert.deepEqual(calls.slice(-2),[['close'],['automation','plan']]);
let n=calls.length;h.goGuide('javascript:bad');assert.equal(calls.length,n);assert(h.sections.length>0);
ctx.State.currentView='contentLearning';h.open();assert.equal(h.selected,'contents');ctx.State.currentView='planner';ctx.Planning.tab='reviews';h.open();assert.equal(h.selected,'reviews');
assert(html.includes('modules/help-guides.js?v=1701'));assert(fs.readFileSync('sw.js','utf8').includes('modules/help-guides.js?v=1701'));assert(fs.readFileSync('styles/main.css','utf8').includes('.guide17-filters'));
console.log('OK: 30 guias, cobertura de menu, filtros, acentos, rotas seguras, contexto, cache e estilos.');
