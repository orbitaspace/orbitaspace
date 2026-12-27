/* 26 — navigation preferences and touch ergonomics. No new academic data or routes. */
const Mobile26=(()=>{
 const key='orbita_mobile26_preferences',desktopQuery='(min-width: 961px) and (pointer: fine), (min-width: 1181px), (min-width: 961px) and (pointer: none)';
 const options={contents:'Estudos',planner:'Agenda',library:'Biblioteca',station:'Sessões',flashcards:'Flashcards',exercises:'Exercícios',mastery:'Domínio',curriculum:'Grade',notebook:'Caderno',knowledgeMap:'Mapa',projects:'Projetos',writing:'Escrita',research:'Pesquisa',tools:'Ferramentas',reports:'Relatórios',grades:'Notas',attendance:'Frequência',automation:'Automação',settings:'Configurações'};
 const defaults=()=>({slots:['contents','planner','library'],tablet:'auto',compact:true,focus:true});
 function normalize(value){
  const d=defaults(),slots=Array.isArray(value?.slots)?[...new Set(value.slots.filter(k=>typeof k==='string'&&Object.hasOwn(options,k)))].slice(0,3):[];
  for(const k of d.slots)if(slots.length<3&&!slots.includes(k))slots.push(k);
  return {slots,tablet:['auto','bottom','left','right'].includes(value?.tablet)?value.tablet:d.tablet,compact:typeof value?.compact==='boolean'?value.compact:true,focus:typeof value?.focus==='boolean'?value.focus:true};
 }
 const store=()=>globalThis.Profile23?.local??localStorage;
 function read(){try{return normalize(JSON.parse(store().getItem(key)||'null'))}catch{return defaults()}}
 let prefs=defaults(),started=false,contextOpen=false,baseWidth=0,baseHeight=0,frame=0;
 const isDesktop=()=>matchMedia(desktopQuery).matches;
 function layout(width,desktop,tablet){return desktop?'desktop':width<=600?'bottom':tablet==='right'?'right':tablet==='bottom'?'bottom':'left'}
 const shortcutViews=()=>['dashboard',...prefs.slots];
 function syncContext(){
  const sel=document.getElementById('globalSemesterSelect'),label=document.getElementById('m26ContextLabel'),toggle=document.getElementById('m26ContextToggle');
  if(label&&sel)label.textContent=sel.selectedOptions?.[0]?.textContent||'Todos os Semestres';
  if(toggle)toggle.setAttribute('aria-expanded',String(contextOpen));
  document.body.dataset.m26Context=String(contextOpen);
 }
 function toggleContext(){contextOpen=!contextOpen;syncContext()}
 function syncSlots(){
  const nodes=document.querySelectorAll('.adaptive-nav [data-m26-slot]');
  for(const b of nodes){const k=prefs.slots[Number(b.dataset.m26Slot)];if(!k)continue;
   b.dataset.view=k;b.setAttribute('onclick',"App.navigate('"+k+"')");b.setAttribute('aria-label',options[k]);b.setAttribute('title',options[k]);
   const name=b.querySelector('span');if(name)name.textContent=options[k];
   const source=document.querySelector('#sidebarNav button[data-view="'+k+'"] svg'),old=b.querySelector('svg');
   if(source&&old){const icon=source.cloneNode(true);icon.setAttribute('aria-hidden','true');old.replaceWith(icon)}
  }
 }
 function syncView(){
  if(!started)return;const focus=prefs.focus&&((State.currentView==='station'&&typeof StudyStation!=='undefined'&&StudyStation.focus&&!!StudyStation.draft)||(State.currentView==='flashcards'&&typeof Flashcards!=='undefined'&&!!Flashcards.session?.focus));
  document.body.dataset.m26Focus=String(focus);syncContext();
 }
 function apply(){
  const body=document.body;body.dataset.mobile26=layout(window.innerWidth,isDesktop(),prefs.tablet);body.dataset.m26Compact=String(prefs.compact);syncSlots();syncView();UI.syncNavigation();
 }
 function editable(el){return !!el&&(el.isContentEditable||el.matches?.('textarea,input:not([type=checkbox]):not([type=radio]):not([type=file]):not([type=button]):not([type=submit]):not([type=range]):not([type=color]):not([type=date]):not([type=time]):not([type=month])'))}
 function keyboardState(o){return !!o.mobile&&!!o.editing&&Number.isFinite(o.scale)&&Math.abs(o.scale-1)<.02&&Math.max(o.innerHeight,o.baseHeight)-o.visibleHeight>120}
 function viewport(){
  frame=0;const v=window.visualViewport,w=window.innerWidth,h=window.innerHeight;
  if(baseWidth!==w){baseWidth=w;baseHeight=h}if(!editable(document.activeElement))baseHeight=Math.max(baseHeight,h);
  const active=keyboardState({mobile:!isDesktop(),editing:editable(document.activeElement),scale:v?.scale??1,innerHeight:h,baseHeight,visibleHeight:v?.height??h});
  document.body.dataset.m26Keyboard=String(active);
 }
 function schedule(){if(!frame)frame=requestAnimationFrame(viewport)}
 function init(){
  if(started||globalThis.Profile23?.gateEnabled&&!Profile23.entryAllowed)return;started=true;prefs=read();baseWidth=window.innerWidth;baseHeight=window.innerHeight;apply();
  const mq=matchMedia(desktopQuery),resize=()=>{const previous=document.body.dataset.mobile26;const next=layout(window.innerWidth,isDesktop(),prefs.tablet);if(previous!==next){contextOpen=false;UI.toggleSidebar(false);apply()}schedule();refreshTables()};
  window.addEventListener('resize',resize);if(mq.addEventListener)mq.addEventListener('change',resize);else mq.addListener?.(resize);
  for(const event of ['focusin','focusout'])document.addEventListener(event,schedule);
  window.visualViewport?.addEventListener('resize',schedule);window.visualViewport?.addEventListener('scroll',schedule);
 }
 function settingsPanel(){return '<section class="card e25-settings"><h2 class="card-title">Celular e tablet</h2><p class="e25-muted">Personalize os atalhos, a posição da navegação e o espaço de estudo neste dispositivo.</p><button class="e25-setting" type="button" onclick="Mobile26.openSettings()">Configurar navegação móvel</button></section>'}
 function openSettings(){
  if(!started)return;
  const option=(v,n,chosen)=>'<option value="'+v+'" '+(v===chosen?'selected':'')+'>'+n+'</option>';
  const select=(id,label,chosen,list)=>'<label>'+label+'<select class="form-control" id="'+id+'">'+list.map(([k,n])=>option(k,n,chosen)).join('')+'</select></label>';
  UI.openModal({title:'Celular e tablet',bodyHTML:`<form class="e25-form" onsubmit="Mobile26.save(event)"><p>Início e Mais permanecem sempre disponíveis. Escolha os três atalhos centrais. As áreas do menu completo não são removidas.</p><fieldset><legend>Atalhos</legend>${prefs.slots.map((k,i)=>select('m26Slot'+i,'Atalho '+(i+1),k,Object.entries(options))).join('')}</fieldset><fieldset><legend>Apresentação</legend>${select('m26Tablet','Posição da barra no tablet',prefs.tablet,[['auto','Automática (lateral esquerda)'],['bottom','Inferior'],['left','Lateral esquerda'],['right','Lateral direita']])}<label class="e25-check"><input type="checkbox" id="m26Compact" ${prefs.compact?'checked':''}> Cabeçalho compacto no celular</label><label class="e25-check"><input type="checkbox" id="m26Focus" ${prefs.focus?'checked':''}> Recolher a barra no modo foco de estudos e flashcards</label><p class="e25-muted">O menu completo e os controles da sessão continuam no cabeçalho. No computador, a navegação permanece como antes. As preferências são deste perfil e navegador.</p></fieldset><div class="learning-actions"><button class="btn btn-primary" type="submit">Salvar preferências</button><button type="button" class="btn btn-secondary" onclick="Mobile26.reset()">Restaurar padrão</button><button type="button" class="btn btn-secondary" onclick="UI.closeModal()">Cancelar</button></div></form>`})
 }
 function validated(value){if(!Array.isArray(value?.slots)||value.slots.length!==3||new Set(value.slots).size!==3||!value.slots.every(k=>Object.hasOwn(options,k)))throw Error('Escolha três atalhos diferentes.');return normalize(value)}
 function persist(value){try{const next=validated(value);store().setItem(key,JSON.stringify(next));prefs=next;contextOpen=false;apply();return true}catch(e){UI.toast(e.message==='Escolha três atalhos diferentes.'?e.message:'Não foi possível salvar as preferências locais.','warning');return false}}
 function save(e){e.preventDefault();const get=k=>document.getElementById(k);if(!e.currentTarget.reportValidity())return;if(persist({slots:[0,1,2].map(i=>get('m26Slot'+i).value),tablet:get('m26Tablet').value,compact:get('m26Compact').checked,focus:get('m26Focus').checked})){UI.closeModal();UI.toast('Navegação móvel personalizada.','success')}}
 function reset(){if(persist(defaults())){UI.closeModal();UI.toast('Navegação móvel restaurada.','success')}}
 function readerState(){
  if(typeof PDFReader==='undefined'||!PDFReader.currentBook)return;
  const page=PDFReader.pageNum,total=Number(PDFReader.pdfDoc?.numPages||PDFReader.currentBook.totalPages)||0,p=document.getElementById('m26PdfPage'),prev=document.getElementById('m26PdfPrev'),next=document.getElementById('m26PdfNext');
  if(p)p.textContent='Página '+page+(total?' de '+total:'');if(prev)prev.disabled=page<=1;if(next)next.disabled=total>0&&page>=total;
 }
 // Horizontal-scroll affordance. Never copies table rows, never changes data.
 const tables=new Map();let observer=null;
 function overflow(scrollWidth,clientWidth){return clientWidth>0&&scrollWidth>clientWidth+2}
 function updateTable(el,entry){const on=overflow(el.scrollWidth,el.clientWidth);entry.hint.hidden=!on;
  if(on&&!el.hasAttribute('tabindex')){el.setAttribute('tabindex','0');entry.tab=true}
  if(on&&!el.hasAttribute('aria-label')&&!el.hasAttribute('aria-labelledby')){el.setAttribute('aria-label','Tabela com rolagem horizontal');entry.label=true}
  if(on&&!el.hasAttribute('role')){el.setAttribute('role','region');entry.role=true}
  if(!on){if(entry.tab){el.removeAttribute('tabindex');entry.tab=false}if(entry.label){el.removeAttribute('aria-label');entry.label=false}if(entry.role){el.removeAttribute('role');entry.role=false}}
 }
 function refreshTables(){for(const [el,entry] of tables){if(!el.isConnected){observer?.unobserve(el);if(entry.table)observer?.unobserve(entry.table);tables.delete(el)}else updateTable(el,entry)}}
 function enhanceTables(root){
  if(!started||!root?.querySelectorAll)return;
  refreshTables();if(!observer&&typeof ResizeObserver==='function')observer=new ResizeObserver(refreshTables);
  for(const el of root.querySelectorAll('.table-responsive')){if(tables.has(el)||!el.querySelector('table'))continue;
   const hint=document.createElement('p');hint.className='m26-scroll-hint';hint.textContent='Deslize a tabela para ver mais colunas.';hint.hidden=true;el.before(hint);
   const entry={hint,table:el.querySelector('table')};tables.set(el,entry);observer?.observe(el);observer?.observe(entry.table);updateTable(el,entry)
  }
 }
 return {desktopQuery,isDesktop,layout,normalize,defaults,validated,read,shortcutViews,init,syncContext,toggleContext,syncView,settingsPanel,openSettings,save,reset,readerState,enhanceTables,keyboardState,overflow};
})();
