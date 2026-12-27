/* 24 — interaction preferences, commands and recent access. No new academic
   data model, routes or network services. All preferences use the active profile. */
const Usability24=(()=>{
 let baseTheme='light';
 const key='orbita_ui24_preferences',recentKey='orbita_ui24_recent';
 const panels=[
  ['metrics','Indicadores acadêmicos',12],['progress','Progresso acadêmico',4],
  ['commitments','Próximos compromissos',4],['calendar','Calendário',4],
  ['study','Seu estudo (domínio, prática e percursos)',12],['reading','Continuar leitura',4],
  ['reviews','Revisões para hoje',4],['projects','Projetos e documentos',4],
  ['deadlines','Prazos e avaliações',12],['recent','Recentes',12]
 ];
 const navKeys=['dashboard','planner','station','contents','curriculum','flashcards','exercises','mastery','knowledgeMap','library','notebook','projects','research','writing','tools','reports','grades','attendance','automation','settings'];
 const protectedNav=['dashboard','settings'],panelKeys=panels.map(x=>x[0]),defaults=()=>({layout:{order:[...panelKeys],hidden:[],widths:Object.fromEntries(panels.map(([k,,n])=>[k,n]))},nav:{order:[...navKeys],hidden:[],pins:[]},appearance:{theme:'base',accent:'aurora',density:'normal',font:'normal',motion:'system'}});
 const store=()=>globalThis.Profile23?.local??localStorage;
 const esc=v=>Utils.escapeHTML(String(v??''));
 const clone=v=>JSON.parse(JSON.stringify(v));
 const unique=(v,allow)=>Array.isArray(v)?[...new Set(v.filter(x=>typeof x==='string'&&allow.includes(x)))]:[];
 const order=(v,keys)=>{const a=unique(v,keys);return [...a,...keys.filter(k=>!a.includes(k))]};
 const choice=(v,opts,fallback)=>opts.includes(v)?v:fallback;
 function normalize(v){
  const d=defaults(),l=v?.layout,n=v?.nav,a=v?.appearance;
  d.layout.order=order(l?.order,panelKeys);d.layout.hidden=unique(l?.hidden,panelKeys);if(d.layout.hidden.length===panelKeys.length)d.layout.hidden=d.layout.hidden.filter(k=>k!=='metrics');
  for(const k of panelKeys)d.layout.widths[k]=[4,6,8,12].includes(l?.widths?.[k])?l.widths[k]:d.layout.widths[k];
  d.nav.order=order(n?.order,navKeys);d.nav.hidden=unique(n?.hidden,navKeys).filter(k=>!protectedNav.includes(k));
  d.nav.pins=unique(n?.pins,navKeys).filter(k=>!protectedNav.includes(k)&&!d.nav.hidden.includes(k));
  d.appearance={theme:choice(a?.theme,['base','light','dark','oled','auto'],'base'),accent:choice(a?.accent,['aurora','teal','blue','rose'],'aurora'),density:choice(a?.density,['normal','compact','spacious'],'normal'),font:choice(a?.font,['normal','large','larger'],'normal'),motion:choice(a?.motion,['system','reduce'],'system')};
  return d;
 }
 function read(){try{return normalize(JSON.parse(store().getItem(key)||'null'))}catch{return defaults()}}
 let prefs=defaults(),draft=null,past=[],future=[],started=false,applying=false,navNodes=new Map(),dragKey=null,section='layout';
 const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 function persist(v){try{store().setItem(key,JSON.stringify(v));return true}catch{UI.toast('Não foi possível salvar as preferências neste navegador.','warning');return false}}
 function commit(v){const next=normalize(v);if(same(prefs,next))return true;if(!persist(next))return false;past.push(clone(prefs));if(past.length>20)past.shift();future=[];prefs=next;return true}
 function historyStep(dir){
  const from=dir==='undo'?past:future,to=dir==='undo'?future:past;if(!from.length)return false;if(draft&&!same(draft,prefs)&&!confirm('Descartar as alterações ainda não salvas?'))return false;
  const next=from[from.length-1];if(!persist(next))return false;from.pop();to.push(clone(prefs));prefs=clone(next);applyAll();if(draft){draft=clone(prefs);paintDialog()}else App.renderCurrentView();return true;
 }
 function applyAppearance(){
  const a=prefs.appearance,root=document.documentElement;
  root.dataset.appearance24=a.theme;root.dataset.accent24=a.accent;root.dataset.density24=a.density;root.dataset.font24=a.font;root.dataset.motion24=a.motion;
  {
   const selected=a.theme==='base'?baseTheme:a.theme==='auto'?(window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'):a.theme==='oled'?'dark':a.theme;
   applying=true;try{ThemeManager.apply(selected)}finally{applying=false}
   if(a.theme==='oled')document.querySelector('meta[name="theme-color"]')?.setAttribute('content','#000000');
  }
 }
 function onBaseTheme(theme){if(!started||applying)return;const next=clone(prefs);next.appearance.theme=theme;if(commit(next)){document.documentElement.dataset.appearance24=theme;if(draft)draft=clone(prefs)}}
 function navVisible(k,q){return !!q||!prefs.nav.hidden.includes(k)}
 function applyNav(){
  const nav=document.getElementById('sidebarNav');if(!nav)return;
  // Move original DOM controls; never clone badges or listeners.
  const fav=nav.querySelector('[data-nav-group="favorites24"] .nav17-items');
  for(const k of prefs.nav.order){const row=navNodes.get(k);if(!row)continue;const target=prefs.nav.pins.includes(k)?fav:row.home;if(target)target.append(row.node)}
  if(typeof Interface17!=='undefined')Interface17.filter(Interface17.query||'');
 }
 function applyAll(){applyAppearance();applyNav()}
 function init(){
  if(started||globalThis.Profile23?.gateEnabled&&!Profile23.entryAllowed)return;
  started=true;baseTheme=document.documentElement.getAttribute('data-theme')==='dark'?'dark':'light';prefs=read();
  for(const node of document.querySelectorAll('#sidebarNav button[data-view]'))navNodes.set(node.dataset.view,{node,home:node.parentElement});
  applyAll();const mq=window.matchMedia('(prefers-color-scheme: dark)');if(mq.addEventListener)mq.addEventListener('change',()=>{if(prefs.appearance.theme==='auto')applyAppearance()});else mq.addListener?.(()=>{if(prefs.appearance.theme==='auto')applyAppearance()});
  installHooks();
 }
 const panelName=k=>panels.find(x=>x[0]===k)?.[1]||k,navName=k=>App.VIEW_TITLES[k]||k;
 function openSettings(s='layout'){
  if(!started||document.getElementById('genericModal')?.classList.contains('active'))return;
  section=['layout','nav','appearance'].includes(s)?s:'layout';draft=clone(prefs);
  UI.openModal({title:'Personalizar Órbita Space',xl:true,bodyHTML:'<div id="u24Dialog"></div>',footerHTML:'<button type="button" class="btn btn-secondary" onclick="Usability24.cancel()">Cancelar</button><button type="button" class="btn btn-primary" onclick="Usability24.saveDialog()">Salvar preferências</button>'});
  paintDialog();
 }
 const button=(name,code,disabled=false,cls='btn btn-secondary btn-sm')=>'<button type="button" class="'+cls+'" '+(disabled?'disabled ':'')+'onclick="'+esc(code)+'">'+esc(name)+'</button>';
 function select(name,field,value,choices){return '<label class="form-group">'+esc(name)+'<select class="form-control" data-ui-filter="true" onchange="Usability24.setAppearance(\''+field+'\',this.value)">'+choices.map(([k,label])=>'<option value="'+k+'" '+(k===value?'selected':'')+'>'+esc(label)+'</option>').join('')+'</select></label>'}
 function paintDialog(focusKey='',control=''){
  const host=document.getElementById('u24Dialog');if(!host||!draft)return;
  const tabs=[['layout','Painel Geral'],['nav','Menu lateral'],['appearance','Aparência']];
  let body='<div class="u24-tabs" role="group" aria-label="Preferências">'+tabs.map(([k,l])=>'<button type="button" class="btn '+(section===k?'btn-primary':'btn-secondary')+'" aria-pressed="'+(section===k)+'" onclick="Usability24.tab(\''+k+'\')">'+l+'</button>').join('')+'</div>';
  if(section==='appearance'){
   const a=draft.appearance;
   body+='<p class="u24-hint">Aplique as opções ao seu perfil neste navegador. O modo compacto é independente do tema.</p><div class="u24-pref-grid">'+
    select('Tema','theme',a.theme,[['base','Padrão atual'],['light','Aurora Claro'],['dark','Aurora Escuro'],['oled','Aurora OLED'],['auto','Automático (sistema)']])+
    select('Cor de destaque','accent',a.accent,[['aurora','Violeta Aurora'],['teal','Verde-petróleo'],['blue','Azul'],['rose','Rosa']])+
    select('Densidade','density',a.density,[['normal','Confortável'],['compact','Compacta'],['spacious','Espaçosa']])+
    select('Tamanho do texto','font',a.font,[['normal','Padrão'],['large','Maior'],['larger','Ampliado']])+
    select('Animações','motion',a.motion,[['system','Seguir sistema'],['reduce','Reduzidas']])+'</div>';
  }else{
   const v=section==='layout'?draft.layout:draft.nav,keys=v.order,label=section==='layout'?panelName:navName;
   body+='<p class="u24-hint">'+(section==='layout'?'Arraste as linhas ou use as setas para ordenar os blocos. Escolha a largura no computador; em telas estreitas, os cartões se adaptam.':'Organize os módulos dentro dos seus grupos. Fixe os favoritos no início do menu. Os módulos ocultos continuam disponíveis na pesquisa; início e configurações permanecem visíveis.')+'</p><div class="u24-order-list">';
   for(let i=0;i<keys.length;i++){
    const k=keys[i],hidden=v.hidden.includes(k),fixed=section==='nav'&&protectedNav.includes(k);
    body+='<div class="u24-order-row" data-u24-row="'+k+'" ondragover="Usability24.dragOver(event)" ondrop="Usability24.drop(event,this.dataset.u24Row)"><span class="u24-grip" draggable="true" ondragstart="Usability24.dragStart(event,\''+k+'\')" ondragend="Usability24.dragEnd()" title="Arrastar para ordenar" aria-hidden="true">⠿</span><strong>'+esc(label(k))+'</strong><div class="u24-row-tools"><label class="u24-check"><input data-ui-filter="true" type="checkbox" '+(!hidden?'checked ':'')+(fixed?'disabled ':'')+'onchange="Usability24.visibility(\''+k+'\',this.checked)"> Mostrar</label>'+
    (section==='layout'?'<select data-ui-filter="true" class="form-control u24-width" aria-label="Largura de '+esc(label(k))+'" onchange="Usability24.width(\''+k+'\',Number(this.value))">'+[[4,'1/3'],[6,'1/2'],[8,'2/3'],[12,'Inteiro']].map(([n,l])=>'<option value="'+n+'" '+(v.widths[k]===n?'selected':'')+'>'+l+'</option>').join('')+'</select>':'<label class="u24-check"><input data-ui-filter="true" type="checkbox" '+(v.pins.includes(k)?'checked ':'')+(fixed||hidden?'disabled ':'')+'onchange="Usability24.pin(\''+k+'\',this.checked)"> Fixar</label>')+
    '<button type="button" class="btn btn-secondary btn-sm" data-u24-ctrl="up" aria-label="Mover '+esc(label(k))+' para cima" '+(i===0?'disabled ':'')+'onclick="Usability24.move(\''+k+'\',-1)">↑</button><button type="button" class="btn btn-secondary btn-sm" data-u24-ctrl="down" aria-label="Mover '+esc(label(k))+' para baixo" '+(i===keys.length-1?'disabled ':'')+'onclick="Usability24.move(\''+k+'\',1)">↓</button></div></div>';
   }body+='</div>';
  }
  host.innerHTML=body+'<div class="u24-pref-footer">'+button('Restaurar padrão desta seção','Usability24.resetSection()')+button('Desfazer última personalização salva',"Usability24.historyStep('undo')",!past.length)+button('Refazer',"Usability24.historyStep('redo')",!future.length)+'</div><p class="u24-hint">As preferências são locais por perfil, sem alterar dados acadêmicos ou o Drive.</p>';
  // UI's existing generic form tracking does not include these option controls;
  // explicitly protect draft changes on the dialog's own close path.
  if(!same(draft,prefs))UI.modalBaseline='u24-unsaved';else UI.modalBaseline=JSON.stringify(UI.modalFields());
  if(focusKey)host.querySelector('[data-u24-row="'+focusKey+'"] [data-u24-ctrl="'+control+'"]')?.focus();
 }
 function tab(s){if(!draft||!['layout','nav','appearance'].includes(s))return;section=s;paintDialog()}
 function dirty(){if(draft)UI.modalBaseline=same(draft,prefs)?JSON.stringify(UI.modalFields()):'u24-unsaved'}
 function setAppearance(k,value){if(!draft||!Object.hasOwn(draft.appearance,k))return;draft.appearance[k]=value;draft=normalize(draft);dirty()}
 function visibility(k,show){if(!draft)return;const v=draft[section];if(!v?.order.includes(k)||section==='nav'&&protectedNav.includes(k))return;v.hidden=show?v.hidden.filter(x=>x!==k):[...new Set([...v.hidden,k])];if(section==='nav'&&!show)v.pins=v.pins.filter(x=>x!==k);draft=normalize(draft);paintDialog()}
 function width(k,n){if(!draft||!panelKeys.includes(k)||![4,6,8,12].includes(n))return;draft.layout.widths[k]=n;dirty()}
 function pin(k,yes){if(!draft||!navKeys.includes(k)||protectedNav.includes(k)||draft.nav.hidden.includes(k))return;draft.nav.pins=yes?[...new Set([...draft.nav.pins,k])]:draft.nav.pins.filter(x=>x!==k);dirty()}
 function reorder(a,from,to){if(!a.includes(from)||!a.includes(to)||from===to)return a;const out=a.filter(k=>k!==from);out.splice(a.indexOf(to),0,from);return out}
 function move(k,delta){if(!draft||![-1,1].includes(delta)||!['layout','nav'].includes(section))return;const a=draft[section].order,i=a.indexOf(k),j=i+delta;if(i<0||j<0||j>=a.length)return;[a[i],a[j]]=[a[j],a[i]];paintDialog(k,delta===-1?'up':'down')}
 function dragStart(e,k){if(!draft||!draft[section]?.order.includes(k))return;dragKey=k;e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',k)}
 function dragOver(e){if(dragKey){e.preventDefault();e.dataTransfer.dropEffect='move'}}
 function drop(e,k){e.preventDefault();if(draft&&dragKey&&draft[section]?.order.includes(k)){draft[section].order=reorder(draft[section].order,dragKey,k);paintDialog()}dragKey=null}
 function dragEnd(){dragKey=null}
 function resetSection(){if(!draft)return;draft[section]=defaults()[section];paintDialog()}
 function cancel(){if(draft&&!same(draft,prefs)&&!confirm('Descartar alterações de personalização não salvas?'))return;draft=null;UI.closeModal()}
 function saveDialog(){if(!draft||!commit(draft))return;draft=null;UI.closeModal();applyAll();App.renderCurrentView();UI.toast('Preferências salvas neste perfil.','success')}
 // Recent history stores only type, record ID and access time. Resolve labels
 // from the live state, ignoring deleted or archived records.
 const types=['view','book','content','writing','note','project'];
 function cleanRecent(data){return Array.isArray(data)?data.filter(r=>r&&types.includes(r.type)&&typeof r.id==='string'&&r.id.length>0&&r.id.length<=4096&&Number.isFinite(r.at)).slice(0,24):[]}
 function recent(){try{return cleanRecent(JSON.parse(store().getItem(recentKey)||'[]'))}catch{return []}}
 function record(type,id){if(!started||!types.includes(type)||typeof id!=='string'||!id||id.length>4096)return;if(type==='view'&&!App.VIEW_TITLES[id])return;try{store().setItem(recentKey,JSON.stringify([{type,id,at:Date.now()},...recent().filter(x=>x.type!==type||x.id!==id)].slice(0,24)))}catch{}}
 function resolve(r){
  if(r.type==='view')return r.id!=='dashboard'&&App.VIEW_TITLES[r.id]?{title:App.VIEW_TITLES[r.id],detail:'Área da plataforma'}:null;
  const rows={book:State.books,content:State.contents,writing:State.writingDocs,note:State.notes,project:State.projects}[r.type];
  const item=(rows||[]).find(x=>x.id===r.id&&!x.deleted&&!x.archived);if(!item)return null;
  const detail=r.type==='book'?(item.hasBinary?'Pág. '+(item.currentPage||1):'Referência · PDF não anexado'):({content:'Conteúdo',writing:'Escrita científica',note:'Caderno',project:'Projeto'})[r.type];
  return {title:item.title||'Sem título',detail,item};
 }
 function clearRecent(){if(!confirm('Limpar apenas o histórico de acesso deste perfil?'))return;try{store().setItem(recentKey,'[]')}catch{return UI.toast('Não foi possível limpar o histórico.','warning')}App.renderCurrentView()}
 function resume(i){
  const r=displayed[i],found=r&&resolve(r);if(!found)return UI.toast('Registro indisponível ou arquivado.','warning');
  switch(r.type){case 'view':App.navigate(r.id);break;case 'book':if(!found.item.hasBinary){App.navigate('library');return Actions.openBookModal(r.id)}PDFReader.openBook(r.id);break;case 'content':ContentLearning.open(r.id);break;case 'writing':ScientificWriting.open(r.id);break;case 'note':Actions.openNoteModal(r.id);break;case 'project':Actions.openProjectModal(r.id);break;}
 }
 let displayed=[];
 function recentPanel(){
  const rows=recent().filter(r=>r.type!=='view'||r.id!=='dashboard'),seen=new Set(rows.map(r=>r.type+':'+r.id));
  // Existing PDF reading clocks and scientific versions provide useful
  // continuation even on first use of 24. No fabricated access timestamps.
  let seed=true;try{seed=store().getItem(recentKey)===null}catch{}
  const fallback=seed?[...(State.books||[]).filter(b=>!b.archived&&b.lastReadAt).map(b=>({type:'book',id:b.id,at:Date.parse(b.lastReadAt)})),...(State.writingDocs||[]).filter(d=>!d.deleted&&d.kind==='document'&&d.updatedAt).map(d=>({type:'writing',id:d.id,at:Date.parse(d.updatedAt)}))].filter(r=>Number.isFinite(r.at)&&!seen.has(r.type+':'+r.id)).sort((a,b)=>b.at-a.at):[];
  displayed=[...rows,...fallback].filter(resolve).slice(0,6);
  return '<section class="card u24-recent" data-panel24="recent"><div class="card-header"><h2 class="card-title">Continue de onde parou</h2>'+(rows.length?button('Limpar histórico','Usability24.clearRecent()'):'')+'</div><div class="u24-recent-list">'+(displayed.length?displayed.map((r,i)=>{const x=resolve(r);return '<button type="button" class="u24-recent-item" onclick="Usability24.resume('+i+')"><span><strong>'+esc(x.title)+'</strong><small>'+esc(x.detail)+'</small></span><span aria-hidden="true">›</span></button>'}).join(''):'<p class="aurora-empty">Livros, documentos, conteúdos e áreas acessados aparecerão aqui.</p>')+'</div></section>';
 }
 function dashboard(root){
  if(!started||State.currentView!=='dashboard'||root.querySelector('.u24-dash-grid'))return;
  // Preserve the onboarding and hero, move only tagged blocks into the grid.
  const grid=document.createElement('div');grid.className='u24-dash-grid';
  const bar=document.createElement('div');bar.className='u24-dash-bar';bar.innerHTML='<div><h2>Seu painel</h2><small>Personalize a organização dos cartões.</small></div><div class="u24-bar-actions">'+button('Personalizar','Usability24.openSettings(\'layout\')',false,'btn btn-primary btn-sm')+'</div>';
  const first=root.querySelector('[data-panel24]');if(!first)return;first.before(bar,grid);
  const rec=document.createElement('div');rec.innerHTML=recentPanel();root.append(rec.firstElementChild);
  const map=new Map(Array.from(root.querySelectorAll('[data-panel24]')).map(node=>[node.dataset.panel24,node]));
  for(const k of prefs.layout.order){const node=map.get(k);if(!node)continue;node.style.setProperty('--u24-span',String(prefs.layout.widths[k]));node.dataset.span24=String(prefs.layout.widths[k]);node.hidden=prefs.layout.hidden.includes(k);grid.append(node)}
  // Remove only now-empty original groups; leave other unknown extensions intact.
  for(const group of Array.from(root.querySelectorAll('.aurora-overview,.aurora-resources'))){if(!group.children.length)group.remove()}
  if(grid.children.length&&Array.from(grid.children).every(n=>n.hidden)){
   const row=document.createElement('p');row.className='card';row.textContent='Nenhum dos blocos escolhidos está disponível agora. Ajuste sua seleção em Personalizar.';grid.append(row)
  }
 }
 const actions=[
  ['task','Nova tarefa','agenda prazo atividade checklist',()=>Planning.edit(-1,'task',{date:Utils.todayISO()})],
  ['event','Novo compromisso','agenda calendário evento prazo',()=>Planning.edit(-1,'event',{date:Utils.todayISO()})],
  ['study','Planejar sessão de estudo','agenda calendário planejamento pomodoro',()=>Planning.edit(-1,'study',{date:Utils.todayISO()})],
  ['content','Novo conteúdo / atividade','assunto matéria aula',()=>Actions.openContentModal()],
  ['note','Nova anotação','caderno nota fichamento ideia',()=>Actions.openNoteModal()],
  ['flash','Novo flashcard','cartão revisão baralho',()=>Flashcards.editCard()],
  ['book','Novo livro / PDF','biblioteca referência',()=>Actions.openBookModal()],
  ['grade','Nova avaliação','nota prova',()=>Actions.openGradeModal()],
  ['project','Novo projeto','pesquisa trabalho',()=>Actions.openProjectModal()],
  ['document','Novo documento científico','escrita artigo redação',()=>ScientificWriting.newDialog()],
  ['settings','Personalizar interface','painel menu aparência tema',()=>openSettings('appearance')]
 ];
 function commands(q='',onlyCreate=false){
  const term=Interface17.normalize(q),all=actions.map(([id,title,hint])=>({id:'create:'+id,title,hint:'Criar / '+hint}));
  if(!onlyCreate)for(const [id,title] of Object.entries(App.VIEW_TITLES).filter(([k])=>!['learning','contentLearning'].includes(k)))all.push({id:'view:'+id,title:'Abrir '+title,hint:'Navegação / '+(Interface17.aliases[id]||'')});
  const filtered=all.filter(x=>Interface17.matches(x.title+' '+x.hint,term));return term||onlyCreate?filtered.slice(0,24):filtered.slice(0,6);
 }
 function run(id,source='search'){
  const [kind,k]=String(id).split(':');let fn;if(kind==='create'){fn=actions.find(x=>x[0]===k)?.[3]}else if(kind==='view'&&Object.hasOwn(App.VIEW_TITLES,k)){fn=()=>{if(k==='automation'&&typeof AcademicAutomation!=='undefined')AcademicAutomation.open('plan');else if(k==='learning')App.navigate('curriculum');else if(k==='contentLearning')App.navigate('contents');else App.navigate(k)}}
  if(!fn)return;const expected=source==='quick'?'u24Quick':'globalResults';if(!document.getElementById(expected))return;
  UI.closeModal();try{const p=fn();if(p?.catch)p.catch(e=>UI.toast(e.message||'Ação indisponível.','warning'))}catch(e){UI.toast(e.message||'Ação indisponível.','warning')}
 }
 function commandHTML(rows,source){return rows.map(r=>'<button type="button" class="search-result u24-command" onclick="Usability24.run('+esc(JSON.stringify(r.id))+',\''+source+'\')"><strong>'+esc(r.title)+'</strong><small>'+esc(r.hint.split(' / ')[0])+'</small></button>').join('')}
 function quick(){
  if(document.getElementById('genericModal')?.classList.contains('active'))return;
  UI.openModal({title:'Criar rápido',bodyHTML:'<div id="u24Quick"><p class="u24-hint">Os atalhos abrem os formulários originais. Nenhum registro é criado antes de salvar.</p>'+commandHTML(commands('',true),'quick')+'</div>'})
 }
 // Local writing block history: bounded snapshots and equality guard. Never
 // replaces a concurrent edit or a different document, never restores whole DB.
 let writingHistory={session:null,past:[],future:[]};
 function blocks(s){try{const str=JSON.stringify(s?.draft?.blocks);return str&&str.length<=2500000?str:null}catch{return null}}
 function captureWriting(fn,self,args){
  const s=self.session,before=blocks(s);const result=fn.apply(self,args),after=blocks(s);
  if(s&&self.session===s&&before&&after&&before!==after){
   if(writingHistory.session!==s||writingHistory.past.length&&writingHistory.past.at(-1).after!==before)writingHistory={session:s,past:[],future:[]};
   writingHistory.past.push({before,after});while(writingHistory.past.length>5||writingHistory.past.reduce((n,x)=>n+x.before.length+x.after.length,0)>5000000)writingHistory.past.shift();writingHistory.future=[];paintWritingButtons();
  }return result
 }
 function writingStep(dir){
  const s=ScientificWriting.session,w=writingHistory;if(!s||w.session!==s||s.conflict||s.draft.deleted)return false;
  const from=dir==='undo'?w.past:w.future,to=dir==='undo'?w.future:w.past,entry=from.at(-1);if(!entry)return false;
  const expected=dir==='undo'?entry.after:entry.before;if(blocks(s)!==expected){UI.toast('O documento foi editado depois desta ação. Use o histórico de versões para evitar perder alterações.','warning');return false}
  s.draft.blocks=JSON.parse(dir==='undo'?entry.before:entry.after);from.pop();to.push(entry);ScientificWriting.touch(s);ScientificWriting.pageForBlock?.(0);App.renderCurrentView();return true
 }
 function paintWritingButtons(){
  const el=document.getElementById('u24WriteHistory');if(!el)return;
  const sameSession=writingHistory.session===ScientificWriting.session&&!ScientificWriting.session?.conflict;
  el.innerHTML=button('Desfazer bloco',"Usability24.writingStep('undo')",!sameSession||!writingHistory.past.length)+button('Refazer bloco',"Usability24.writingStep('redo')",!sameSession||!writingHistory.future.length);
 }
 function enhance(root){
  if(!started)return;
  if(State.currentView==='dashboard')dashboard(root);
  if(State.currentView==='writing'&&ScientificWriting.session){const toolbar=root.querySelector('.sw-toolbar');if(toolbar&&!root.querySelector('#u24WriteHistory')){const box=document.createElement('div');box.id='u24WriteHistory';box.className='u24-write-history';toolbar.before(box);paintWritingButtons()}}
 }
 function installHooks(){
  const orig=GlobalSearch.update;GlobalSearch.update=function(...args){const result=orig.apply(this,args),el=document.getElementById('globalResults');if(el&&this.category==='Todas'){const list=commands(this.query);if(list.length){const part=document.createElement('section');part.className='u24-command-section';part.innerHTML='<h3>'+(!this.query.trim()?'Ações rápidas':'Ações e navegação')+'</h3>'+commandHTML(list,'search');el.prepend(part)}}return result};
  const originalClose=UI.closeModal;UI.closeModal=function(...args){const result=originalClose.apply(this,args);draft=null;dragKey=null;return result};
  const hook=(obj,name,type,check)=>{if(!obj||typeof obj[name]!=='function')return;const original=obj[name];obj[name]=function(id,...args){const old=check?.before?.(this),result=original.call(this,id,...args),finish=()=>{if(!check||check.after(this,id,old))record(type,id)};if(result?.then)return result.then(v=>{finish();return v});finish();return result}};
  hook(PDFReader,'openBook','book',{before:x=>x.generation,after:(x,id,n)=>x.currentBook?.id===id&&x.generation!==n});
  hook(ContentLearning,'open','content',{after:(x,id)=>x.id===id&&State.contents.some(c=>c.id===id)});
  hook(ScientificWriting,'open','writing',{after:(x,id)=>x.session?.draft.id===id&&!x.session.draft.deleted});
  hook(Actions,'openNoteModal','note',{after:(_,id)=>State.notes.some(x=>x.id===id)});
  hook(Actions,'openProjectModal','project',{after:(_,id)=>State.projects.some(x=>x.id===id)});
  for(const k of ['add','move','remove']){const fn=ScientificWriting[k];if(typeof fn==='function')ScientificWriting[k]=function(...args){return captureWriting(fn,this,args)}}
 }
 function applySetup(theme,selected){
  if(!started)return false;const next=clone(prefs);if(["base","light","dark","oled","auto"].includes(theme))next.appearance.theme=theme;
  if(Array.isArray(selected)){next.nav.hidden=navKeys.filter(k=>!protectedNav.includes(k)&&!selected.includes(k));}
  if(!commit(next))return false;applyAll();return true;
 }
 return {applySetup,init,enhance,record,navVisible,onBaseTheme,openSettings,tab,setAppearance,visibility,width,pin,move,dragStart,dragOver,drop,dragEnd,resetSection,cancel,saveDialog,historyStep,clearRecent,resume,quick,run,writingStep,normalize,reorder,cleanRecent,defaults,commands,read};
})();
