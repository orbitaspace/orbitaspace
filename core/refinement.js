// Fase 17.1 — somente preferências de interface. Não escreve em DB/Drive.
const Interface17 = {
  storageKey:'orbita_ui17_menu', groups:[], nav:null, filterInput:null, query:'', base:{}, active:'', seq:0,
  aliases:{dashboard:'início painel geral home resumo',planner:'agenda calendário planejamento revisão tarefa compromisso',station:'estudo pomodoro cronômetro sessão',contents:'conteúdo atividade assunto aula revisão',curriculum:'disciplina grade semestre tópico',flashcards:'cartões baralho repetição revisão',exercises:'questões prova simulado caderno erros',mastery:'aprendizagem diagnóstico domínio dificuldade',knowledgeMap:'mapa interdisciplinar percurso conexões',library:'biblioteca pdf livro referência leitura',notebook:'anotação notas caderno fichamento',projects:'projeto pesquisa kanban',research:'laboratório experimento protocolo',writing:'artigo redação documento escrita',tools:'calculadora matemática conversor estatística ferramenta',reports:'relatório progresso produtividade gráfico indicadores',grades:'notas avaliação prova média',attendance:'frequência falta presença',automation:'automação metas tempo planejamento',settings:'configurações ajuda tema acessibilidade instalação atualização offline privacidade configuração backup drive sincronização atualização'},
  normalize(value){return String(value??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR').trim()},
  matches(text,query){const q=this.normalize(query);const t=this.normalize(text);return q.split(/\s+/).filter(Boolean).every(word=>t.includes(word))},
  read(){try{const v=JSON.parse((globalThis.Profile23?.local??localStorage).getItem(this.storageKey)||'{}');return v&&typeof v==='object'&&!Array.isArray(v)?v:{}}catch{return {}}},
  save(){try{(globalThis.Profile23?.local??localStorage).setItem(this.storageKey,JSON.stringify(this.base))}catch{}},
  init(){
    this.nav=document.getElementById('sidebarNav');this.filterInput=document.getElementById('navModuleSearch');
    if(!this.nav||!this.filterInput)return;
    this.groups=Array.from(this.nav.querySelectorAll('[data-nav-group]'));this.base=this.read();
    for(const group of this.groups){
      const key=group.dataset.navGroup;group.open=this.base[key]!==false;
      // Only user interaction updates the persisted preference; filter opens are temporary.
      group.querySelector('summary')?.addEventListener('click',()=>{if(!this.query){this.base[key]=!group.open;this.save()}});
      for(const el of group.querySelectorAll('button[data-view] svg'))el.setAttribute('aria-hidden','true');
    }
    this.filterInput.addEventListener('input',()=>this.filter(this.filterInput.value));
    this.filterInput.addEventListener('keydown',e=>{
      if(e.isComposing)return;
      if(e.key==='Escape'&&this.query){e.preventDefault();e.stopPropagation();this.clear(true)}
      if(e.key==='Enter'&&!e.repeat){const hit=this.groups.flatMap(g=>Array.from(g.querySelectorAll('button[data-view]'))).filter(b=>!b.hidden&&!b.closest('[data-nav-group]').hidden);if(hit.length===1){e.preventDefault();hit[0].click()}}
      if(e.key==='ArrowDown'){const first=this.groups.flatMap(g=>Array.from(g.querySelectorAll('button[data-view]'))).find(b=>!b.hidden&&!b.closest('[data-nav-group]').hidden&&b.closest('[data-nav-group]').open);if(first){e.preventDefault();first.focus()}}
    });
    document.getElementById('navModuleClear')?.addEventListener('click',()=>this.clear(true));
    this.sync(State.currentView);
  },
  filter(q){
    this.query=this.normalize(q);let total=0;
    for(const group of this.groups){
      let count=0;const heading=group.querySelector('summary')?.textContent||'';
      for(const el of group.querySelectorAll('button[data-view]')){
        const label=(el.querySelector('span')?.textContent||el.textContent)+' '+(this.aliases[el.dataset.view]||'')+' '+heading;
        const show=this.matches(label,this.query)&&(typeof Usability24==='undefined'||Usability24.navVisible(el.dataset.view,this.query));el.hidden=!show;if(show)count++;
      }
      total+=count;group.hidden=!count;
      if(this.query)group.open=!!count;
      else group.open=this.base[group.dataset.navGroup]!==false||!!group.querySelector('[aria-current="page"]');
    }
    const status=document.getElementById('navModuleStatus'),clear=document.getElementById('navModuleClear');
    if(status){status.hidden=!this.query;status.textContent=total?(total+' '+(total===1?'módulo encontrado':'módulos encontrados')):'Nenhum módulo encontrado.'}
    if(clear)clear.hidden=!this.query;
    return total;
  },
  clear(focus=false){if(!this.filterInput)return;this.filterInput.value='';this.filter('');if(focus)this.filterInput.focus()},
  sync(view){
    if(!this.nav)return;
    const changed=view!==this.active;this.active=view;
    if(changed&&this.query)this.clear();
    if(changed&&!this.query){const active=this.nav.querySelector('button[aria-current="page"]');const group=active?.closest('[data-nav-group]');if(group)group.open=true;}
  },
  focusSelector:'input:not([type=hidden]):not([type=file]):not([type=password]),select,textarea,button',
  signature(el){return [el.tagName,el.type,el.name,el.getAttribute('placeholder'),el.getAttribute('onchange'),el.getAttribute('oninput'),el.getAttribute('onclick'),el.getAttribute('aria-label'),el.tagName==='BUTTON'?el.textContent.trim():''].join('|')},
  focusSnapshot(container){
    const el=document.activeElement;
    if(!el||!container?.contains(el)||!el.matches(this.focusSelector))return null;
    const id=el.id&&!/^(field17_|listFilter17_)/.test(el.id)?el.id:null;
    const signature=this.signature(el),unique=Array.from(container.querySelectorAll(this.focusSelector)).filter(x=>this.signature(x)===signature).length===1;
    if(!id&&!unique)return null;
    let start=null,end=null;try{start=el.selectionStart;end=el.selectionEnd}catch{}
    return {id,signature:unique?signature:null,start,end,value:el.value,tag:el.tagName,type:el.type};
  },
  restoreFocus(container,snap){
    if(!snap||document.getElementById('genericModal')?.classList.contains('active'))return false;
    // Do not steal focus if a renderer deliberately focused another control.
    if(document.activeElement!==document.body&&document.activeElement!==container)return false;
    let el=snap.id?document.getElementById(snap.id):null;
    if(!el&&snap.signature){const matches=Array.from(container.querySelectorAll(this.focusSelector)).filter(x=>this.signature(x)===snap.signature);if(matches.length===1)el=matches[0]}
    if(!el||!container.contains(el)||el.hidden||el.disabled||el.tagName!==snap.tag||el.type!==snap.type||!el.getClientRects().length)return false;
    el.focus({preventScroll:true});
    if(el.value===snap.value&&snap.start!==null)try{el.setSelectionRange(snap.start,snap.end)}catch{}
    return true;
  },
  // Filter long checkbox lists without modifying values, selection, ordering or records.
  enhanceLists(root){
    for(const list of root.querySelectorAll('.multi-book-selector')){
      if(list.dataset.ui17||list.querySelectorAll('.book-check-item').length<8)continue;
      list.dataset.ui17='true';const rows=Array.from(list.querySelectorAll('.book-check-item')),id='listFilter17_'+(++this.seq);
      if(!list.id)list.id=id+'_items';
      const toolbar=document.createElement('div');toolbar.className='list17-toolbar';
      const label=document.createElement('label');label.className='sr17';label.htmlFor=id;label.textContent='Filtrar opções desta lista';
      const input=document.createElement('input');input.id=id;input.type='search';input.autocomplete='off';input.placeholder='Filtrar opções…';input.maxLength=100;input.className='form-control';input.dataset.uiFilter='true';input.setAttribute('aria-controls',list.id);
      const status=document.createElement('span');status.className='list17-count';status.setAttribute('role','status');
      const update=()=>{let shown=0,selected=0;for(const row of rows){const selectedHere=!!row.querySelector('input[type=checkbox]:checked');const visible=this.matches(row.textContent,input.value);row.hidden=!visible;shown+=Number(visible);selected+=Number(selectedHere)}status.textContent=shown+' de '+rows.length+' · '+selected+' '+(selected===1?'selecionado':'selecionados')+(shown?'':' · nenhuma opção encontrada')};
      toolbar.append(label,input,status);list.before(toolbar);input.addEventListener('input',update);list.addEventListener('change',update);input.addEventListener('keydown',e=>{if(e.key==='Escape'&&input.value){e.preventDefault();e.stopPropagation();input.value='';update()}});update();
    }
  },
  enhance(root){
    if(!root?.querySelectorAll)return;
    this.enhanceLists(root);
    for(const group of root.querySelectorAll('.form-group')){
      const label=group.querySelector('label.form-label');
      if(!label)continue;
      const fields=Array.from(group.querySelectorAll('input:not([type=hidden]):not([type=checkbox]):not([type=radio]),select,textarea')).filter(x=>!x.dataset.uiFilter);
      if(fields.length!==1)continue;const field=fields[0];
      if(!field.id)field.id='field17_'+(++this.seq);
      if(!label.htmlFor&&!label.contains(field))label.htmlFor=field.id;
      if(field.required&&label.htmlFor===field.id&&!label.querySelector('.required-mark')){const mark=document.createElement('span');mark.className='required-mark';mark.textContent='*';mark.setAttribute('aria-hidden','true');label.append(mark)}
    }
    for(const field of root.querySelectorAll('input[placeholder],textarea[placeholder],select[title]')){
      if(!field.labels?.length&&!field.hasAttribute('aria-label')&&!field.hasAttribute('aria-labelledby')){
        const name=field.getAttribute('title')||field.getAttribute('placeholder');if(name)field.setAttribute('aria-label',name);
      }
    }
    for(const el of root.querySelectorAll('button svg')){if(el.closest('button')?.textContent.trim()||el.closest('button')?.hasAttribute('aria-label'))el.setAttribute('aria-hidden','true')}
    for(const tabs of root.querySelectorAll('.plan-tabs,.km-tabs,.ex-tabs,.rl-tabs')){
      const buttons=Array.from(tabs.querySelectorAll('button'));
      if(buttons.filter(b=>b.classList.contains('btn-primary')).length===1){
        if(!tabs.hasAttribute('role'))tabs.setAttribute('role','group');
        if(!tabs.hasAttribute('aria-label'))tabs.setAttribute('aria-label','Seções deste módulo');
        for(const b of buttons)if(!b.hasAttribute('aria-pressed'))b.setAttribute('aria-pressed',String(b.classList.contains('btn-primary')));
      }
    }
    for(const wrap of root.querySelectorAll('.table-responsive,.rp-table-scroll,.at-table-scroll,.sw-table-scroll')){
      if(!wrap.hasAttribute('tabindex'))wrap.tabIndex=0;
      if(!wrap.hasAttribute('role'))wrap.setAttribute('role','region');
      if(!wrap.hasAttribute('aria-label')&&!wrap.hasAttribute('aria-labelledby')){
        const heading=wrap.closest('section,article,.card')?.querySelector('h2,h3,h4')?.textContent?.trim();
        wrap.setAttribute('aria-label',heading?'Tabela — '+heading:'Tabela com rolagem horizontal');
      }
    }
  }
};
