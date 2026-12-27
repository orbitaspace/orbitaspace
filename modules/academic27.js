/* Phase 27: actionable study overview and navigable content catalogue.
   All academic writes pass through existing ContentLearning.change. */
const Academic27=(()=>{
 const defaults=()=>({query:'',subject:'',status:'all',sort:'priority'});
 const statuses={all:'Todos os conteúdos',pending:'Não iniciado',studying:'Em estudo',review:'Aguardando revisão',completed:'Concluído',urgent:'Prazo ou revisão vencendo',late:'Prazo vencido',due:'Revisão até hoje',noMaterials:'Sem referências',noChecklist:'Sem roteiro'};
 const sorts={priority:'Prioridade (prazo e revisão)',deadline:'Prazo mais próximo',review:'Revisão mais próxima',title:'Título A–Z',original:'Ordem original'};
 let prefs=defaults(),checklistBase=null;
 const esc=v=>Utils.escapeHTML(String(v??'')),arg=v=>esc(JSON.stringify(v)),norm=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase(),arr=v=>Array.isArray(v)?v:[];
 function validDay(v){
  if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(v))return false;
  const n=Date.parse(v+'T00:00:00Z');return Number.isFinite(n)&&new Date(n).toISOString().slice(0,10)===v;
 }
 function checklist(c){return arr(c?.studyChecklist).filter(r=>r&&typeof r.id==='string'&&typeof r.text==='string'&&r.text.trim()).slice(0,30)}
 function materialCount(c){return new Set(arr(c.bookIds).filter(x=>typeof x==='string')).size+arr(c.externalMaterials).filter(m=>m&&typeof m.title==='string'&&m.title.trim()).length}
 function category(c,today){
  const done=c.status==='completed',late=!done&&validDay(c.dueDate)&&c.dueDate<today,deadline=!done&&validDay(c.dueDate)&&c.dueDate<=today,due=validDay(c.nextReviewDate)&&c.nextReviewDate<=today;
  return {late,deadline,due,priority:late?0:deadline?1:due?2:!done?3:4};
 }
 function filter(rows,subjects,settings=prefs,today=Utils.todayISO()){
  const p={...defaults(),...settings},subs=new Map(arr(subjects).map(s=>[s.id,s]));
  if(p.subject&&!subs.has(p.subject)){p.subject='';if(settings===prefs)prefs.subject=''}
  let list=arr(rows).filter(c=>{
   if(!c)return false;
   if(p.subject&&c.subjectId!==p.subject)return false;
   const s=subs.get(c.subjectId),t=arr(s?.topics).find(t=>t.id===c.topicId),search=[c.title,c.type,c.description,c.objectives,s?.name,s?.code,t?.title,...checklist(c).map(x=>x.text)].map(norm).join(' ');
   if(norm(p.query).split(/\s+/).filter(Boolean).some(q=>!search.includes(q)))return false;
   const k=category(c,today),status=c.status||'pending';
   return p.status==='all'||p.status==='urgent'&&(k.deadline||k.due)||p.status==='late'&&k.late||p.status==='due'&&k.due||p.status==='noMaterials'&&!materialCount(c)||p.status==='noChecklist'&&!checklist(c).length||['pending','studying','review','completed'].includes(p.status)&&status===p.status
  });
  const date=(x,k)=>validDay(x[k])?x[k]:'9999-99-99',title=(a,b)=>String(a.title||'').localeCompare(String(b.title||''),'pt-BR',{sensitivity:'base'});
  const priorityDate=c=>[c.status==='completed'?'9999-99-99':date(c,'dueDate'),date(c,'nextReviewDate')].sort()[0];
  if(p.sort==='priority')list.sort((a,b)=>category(a,today).priority-category(b,today).priority||priorityDate(a).localeCompare(priorityDate(b))||title(a,b));
  else if(p.sort==='deadline')list.sort((a,b)=>date(a,'dueDate').localeCompare(date(b,'dueDate'))||title(a,b));
  else if(p.sort==='review')list.sort((a,b)=>date(a,'nextReviewDate').localeCompare(date(b,'nextReviewDate'))||title(a,b));
  else if(p.sort==='title')list.sort(title);
  return list
 }
 function option(v,n,value){return '<option value="'+esc(v)+'" '+(v===value?'selected':'')+'>'+esc(n)+'</option>'}
 function toolbar(rows,subjects,count){
  const due=rows.filter(c=>category(c,Utils.todayISO()).due).length,late=rows.filter(c=>category(c,Utils.todayISO()).late).length;
  return `<section class="card a27-filters" aria-label="Filtros de conteúdo"><form onsubmit="Academic27.applyFilters(event)"><div class="a27-filter-grid"><label>Pesquisar<input type="search" id="a27Query" class="form-control" maxlength="160" value="${esc(prefs.query)}" placeholder="Conteúdo, disciplina, tópico ou roteiro"></label><label>Disciplina<select id="a27Subject" class="form-control"><option value="">Todas</option>${subjects.map(s=>option(s.id,s.name||s.code,prefs.subject)).join('')}</select></label><label>Situação<select class="form-control" id="a27Status">${Object.entries(statuses).map(([k,n])=>option(k,n,prefs.status)).join('')}</select></label><label>Ordenação<select class="form-control" id="a27Sort">${Object.entries(sorts).map(([k,n])=>option(k,n,prefs.sort)).join('')}</select></label></div><div class="a27-filter-bottom"><span role="status">${count} de ${rows.length} conteúdos · ${late} prazo(s) vencido(s) · ${due} revisão(ões) até hoje</span><div class="learning-actions"><button class="btn btn-primary" type="submit">Aplicar filtros</button><button class="btn btn-secondary" type="button" onclick="Academic27.resetFilters()">Limpar</button></div></div></form></section>`;
 }
 function applyFilters(e){e.preventDefault();const get=id=>document.getElementById(id)?.value||'';prefs={query:get('a27Query').slice(0,160),subject:get('a27Subject'),status:Object.hasOwn(statuses,get('a27Status'))?get('a27Status'):'all',sort:Object.hasOwn(sorts,get('a27Sort'))?get('a27Sort'):'priority'};App.renderCurrentView()}
 function resetFilters(){prefs=defaults();App.renderCurrentView()}
 function priorities(){prefs={...defaults(),status:'urgent'};App.navigate('contents')}
 function evidence(c){
  const notes=arr(State.notes).filter(n=>n.contentId===c.id&&!n.archived).length,qs=arr(State.exerciseRecords).filter(q=>String(q.id).startsWith('exq_')&&q.contentId===c.id&&!q.archived).length;
  const cards=typeof Flashcards!=='undefined'?Flashcards.cards().filter(q=>(q.contentId||Flashcards.decks().find(d=>d.id===q.deckId)?.contentId)===c.id&&Flashcards.active(q)&&!q.suspended).length:0;
  const linked=arr(State.studySessions).filter(r=>r.contentId===c.id),ledger=typeof StudyLedger!=='undefined'?StudyLedger.analyze(linked):{rows:linked,ms:0,unverified:0};
  return {notes,qs,cards,sessions:ledger.rows.length,ms:ledger.ms,unverified:ledger.unverified,materials:materialCount(c)}
 }
 function recommendation(c,e,today=Utils.todayISO()){
  const k=category(c,today),steps=checklist(c),next=steps.find(x=>!x.done);
  if(k.due)return {label:'Revisar conteúdo',detail:'A revisão está prevista para hoje ou em atraso.',action:'review'};
  if(k.deadline)return {label:'Conferir prazo',detail:k.late?'O prazo está vencido; confira o conteúdo e planeje a próxima ação.':'O prazo vence hoje; organize o tempo disponível.',action:'plan'};
  if(!e.materials&&!String(c.summary||'').trim())return {label:'Organizar materiais',detail:'Ainda não há referência ou resumo para orientar o estudo.',action:'materials'};
  if(next)return {label:'Continuar roteiro',detail:next.text,action:'study'};
  if(!String(c.summary||'').trim())return {label:'Registrar síntese',detail:'Elabore um resumo com suas próprias palavras.',action:'summary'};
  if(!e.qs)return {label:'Criar questão de prática',detail:'Não há questão ativa associada diretamente a este conteúdo.',action:'question'};
  if(!c.nextReviewDate)return {label:'Programar revisão',detail:'Ainda não há revisão de conteúdo agendada.',action:'schedule'};
  return {label:'Praticar questões',detail:'Use os exercícios vinculados ou retome a sessão de estudos.',action:'practice'}
 }
 const btn=(name,action,primary=false)=>`<button class="btn ${primary?'btn-primary':'btn-secondary'}" type="button" onclick="Academic27.action('${action}')">${name}</button>`;
 function panel(c){
  const s=checklist(c),done=s.filter(x=>x.done===true).length,e=evidence(c),r=recommendation(c,e),time=e.ms?Stopwatch.formatTime(e.ms):'00:00:00';
  return `<section class="a27-content" aria-label="Roteiro e prática do conteúdo"><div class="card-header"><h3>Roteiro de estudo</h3><button type="button" class="btn btn-secondary btn-sm" onclick="Academic27.editChecklist()">${s.length?'Editar roteiro':'Criar roteiro'}</button></div><p class="a27-muted">As etapas são suas; concluí-las não altera automaticamente o domínio, o status ou a revisão.</p><div class="a27-progress"><progress aria-label="Etapas concluídas" max="${Math.max(s.length,1)}" value="${done}"></progress><strong>${done}/${s.length} etapas</strong></div>${s.length?`<div class="a27-checklist">${s.map(x=>`<button type="button" class="a27-step" aria-pressed="${x.done===true}" onclick="Academic27.toggleStep(${arg(c.id)},${arg(x.id)})"><span aria-hidden="true" class="a27-check">${x.done===true?'✓':'○'}</span><span>${esc(x.text)}</span></button>`).join('')}</div>`:'<p class="a27-muted">Crie etapas personalizadas ou use um modelo editável de leitura, prática e revisão.</p>'}
  <div class="a27-next"><div><strong>Próxima ação sugerida: ${esc(r.label)}</strong><p>${esc(r.detail)}</p></div>${btn('Abrir',r.action,true)}</div>
  <div class="a27-evidence">${[['Referências',e.materials],['Fichamentos',e.notes],['Flashcards ativos',e.cards],['Questões ativas',e.qs],['Sessões vinculadas',e.sessions],['Tempo registrado',time]].map(([n,v])=>`<div><small>${n}</small><strong>${esc(v)}</strong></div>`).join('')}</div>${e.unverified?'<p class="a27-muted">Há tempo de estudo sem intervalo verificável. O valor usa os registros vinculados, sem somar o tempo das respostas de flashcards.</p>':''}
  <div class="learning-actions a27-practice">${btn('Iniciar / retomar estudo','study')}${btn('Criar questão vinculada','question')}${btn('Ver questões do conteúdo','practice')}${btn('Revisar agora','review')}${btn('Planejar estudo','plan')}${btn('Programar revisão','schedule')}</div></section>`;
 }
 function action(k){
  const c=ContentLearning.get();if(!c)return UI.toast('Conteúdo indisponível.','warning');
  if(State.getSubjectById(c.subjectId)?.archived)return UI.toast('Reative a disciplina para continuar o estudo.','warning');
  if(k==='review')ReviewCenter.open(c.id);
  else if(k==='schedule')ContentLearning.review();
  else if(k==='study')StudyStation.open(c.id);
  else if(k==='plan')ContentLearning.plan('study');
  else if(k==='materials')ContentLearning.select('Materiais');
  else if(k==='summary')ContentLearning.select('Aprendizagem');
  else if(k==='question')Exercises.edit('',c.id);
  else if(k==='practice'){
   Exercises.recover?.();
   if(!Exercises.draft){Exercises.tab='bank';Exercises.subject=c.subjectId;Exercises.content=c.id;Exercises.topic='';Exercises.query='';Exercises.difficulty='';Exercises.showArchived=false;Exercises.selected?.clear()}
   App.navigate('exercises');
  }
 }
 function parseChecklist(text,old,makeId=()=>Utils.uuid()){
  const lines=String(text??'').split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
  if(lines.length>30||lines.some(x=>x.length>180))throw Error('Use até 30 etapas de até 180 caracteres.');
  const seen=new Set(),prior=new Map(checklist({studyChecklist:old}).map(x=>[norm(x.text),x]));
  return lines.map(t=>{const key=norm(t);if(seen.has(key))throw Error('Cada etapa precisa ter um texto diferente.');seen.add(key);const row=prior.get(key);return {id:row?.id||makeId(),text:t,done:row?.done===true}})
 }
 function editChecklist(){
  const c=ContentLearning.get();if(!c||ContentLearning.busy)return;checklistBase=structuredClone(c);
  UI.openModal({title:'Roteiro deste conteúdo',bodyHTML:`<form class="e25-form" onsubmit="Academic27.saveChecklist(event)"><p>Uma etapa por linha (até 30). A ordem segue o texto. As etapas que permanecem com o mesmo texto conservam a marcação.</p><label>Etapas<textarea id="a27Steps" rows="10" maxlength="5430" class="form-control">${esc(checklist(c).map(x=>x.text).join('\n'))}</textarea></label><div class="learning-actions"><button type="button" class="btn btn-secondary" onclick="Academic27.template()">Usar modelo de estudo</button><button type="submit" class="btn btn-primary">Salvar roteiro</button></div></form>`});
 }
 function template(){const el=document.getElementById('a27Steps');if(!el)return;if(el.value.trim()&&!confirm('Substituir o texto do editor pelo modelo? Nada será salvo até confirmar.'))return;el.value=['Revisar objetivos e pré-requisitos','Estudar os materiais principais','Registrar conceitos e resumo','Resolver questões ou praticar aplicação','Revisar o conteúdo e avaliar compreensão'].join('\n')}
 async function saveChecklist(e){
  e.preventDefault();if(!e.currentTarget.reportValidity()||!checklistBase||ContentLearning.busy)return;
  const base=checklistBase;if(ContentLearning.get()?.id!==base.id)return UI.toast('O conteúdo mudou. Reabra o roteiro.','warning');
  try{const old=checklist(base),next=parseChecklist(document.getElementById('a27Steps').value,old),ids=new Set(next.map(x=>x.id)),removed=old.filter(x=>!ids.has(x.id));if(removed.length&&!confirm('Remover '+removed.length+' etapa(s) do roteiro? Os demais dados acadêmicos permanecerão.'))return;
   await ContentLearning.change(c=>{c.studyChecklist=next},base);
  }catch(err){UI.toast(err.message,'warning')}
 }
 function toggleStep(contentId,id){
  const c=ContentLearning.get();if(!c||c.id!==contentId||ContentLearning.busy)return;
  if(!checklist(c).some(x=>x.id===id))return UI.toast('Etapa indisponível.','warning');
  return ContentLearning.change(row=>{const step=arr(row.studyChecklist).find(x=>x.id===id);if(!step)throw Error('Etapa alterada. Reabra o conteúdo.');step.done=step.done!==true},structuredClone(c));
 }
 return {filter,toolbar,applyFilters,resetFilters,priorities,category,checklist,materialCount,evidence,recommendation,panel,action,parseChecklist,editChecklist,template,saveChecklist,toggleStep,validDay};
})();
