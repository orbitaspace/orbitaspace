/* Fase 23 — local workspaces, fixed identity per document. The legacy names
   remain unchanged. No authentication claim: shared-device users need
   separate browser/OS profiles for an actual security boundary. */
(() => {
 if(typeof window==='undefined'||!window.localStorage||!window.sessionStorage||typeof location==='undefined'||typeof history==='undefined')return;
 const LEGACY='legacy', REG='orbita23_profiles_registry', LAST='orbita23_last_profile', PREFIX='orbita23_profile:', PUSH='orbita23_push_owner', OWNER_HINT='orbita23_push_owner_hint', ID=/^[a-f0-9]{32}$/;
 const native=window.localStorage, session=window.sessionStorage;
 const valid=id=>id===LEGACY||typeof id==='string'&&ID.test(id);
 const initial=[{id:LEGACY,name:'Meu espaço original',createdAt:0,drive:'',status:'active'}];
 function list(){const unique=new Map(initial.map(x=>[x.id,{...x}]));for(let i=0;i<native.length;i++){const k=native.key(i);if(!k?.startsWith(REG+':'))continue;let x;try{x=JSON.parse(native.getItem(k))}catch{}if(x&&valid(x.id)&&k===REG+':'+x.id&&typeof x.name==='string'&&x.name.trim())unique.set(x.id,{id:x.id,name:x.name.trim().slice(0,60),createdAt:Number(x.createdAt)||0,drive:typeof x.drive==='string'?x.drive.slice(0,200):'',status:x.id===LEGACY?'active':(['archived','deleting'].includes(x.status)?x.status:'active')})}return [...unique.values()].sort((a,b)=>a.createdAt-b.createdAt)}
 const put=x=>native.setItem(REG+':'+x.id,JSON.stringify(x));
 const url=new URL(location.href), explicit=url.searchParams.get('orbitaProfile'), known=id=>list().some(x=>x.id===id&&x.status==='active');
 let chosen=explicit===null?native.getItem(LAST)||LEGACY:explicit;
 // Unrecognized profile routes never create or select somebody else's workspace.
 const invalidRoute=explicit!==null&&!known(explicit);
 if(!known(chosen))chosen=LEGACY;
 const id=chosen, prefix=id===LEGACY?'':PREFIX+id+':';
 if(!invalidRoute){url.searchParams.set('orbitaProfile',id);history.replaceState(history.state,'',url.href);native.setItem(LAST,id)}
 function scope(storage){const visible=k=>typeof k==='string'&&(prefix?k.startsWith(prefix):!k.startsWith(PREFIX)&&!k.startsWith(REG+':')&&![REG,LAST,OWNER_HINT].includes(k));const keys=()=>Array.from({length:storage.length},(_,i)=>storage.key(i)).filter(visible);const keyOf=k=>prefix+String(k);return {getItem:k=>storage.getItem(keyOf(k)),setItem:(k,v)=>storage.setItem(keyOf(k),v),removeItem:k=>storage.removeItem(keyOf(k)),key:i=>{const k=keys()[i];return k===undefined?null:k.slice(prefix.length)},get length(){return keys().length}}}
 function clearPreferences(){for(const st of [local,scopedSession]){const keys=Array.from({length:st.length},(_,i)=>st.key(i)).filter(k=>id!==LEGACY||/^orbita[_-]/.test(k||''));for(const k of keys)if(k!==null)st.removeItem(k)}}
 function dbName(name,p=id){if(!valid(p))throw Error('Perfil inválido');return p===LEGACY?name:name+'__profile_'+p}
 function route(p){if(!known(p))throw Error('Perfil desconhecido.');const u=new URL(location.href);u.searchParams.delete('calendarDay');u.searchParams.set('orbitaProfile',p);u.hash='';return u.href}
 function canSwitch(){return !managementBusy && !(globalThis.BackupManager?.restoring||globalThis.BackupManager?.exporting||globalThis.BackupManager?.resetting||(typeof BackupManager!=='undefined'&&(BackupManager.restoring||BackupManager.exporting||BackupManager.resetting))||(typeof GoogleDrive!=='undefined'&&(GoogleDrive.busy||GoogleDrive.syncBusy||GoogleDrive.storageBusy))||(typeof WebPush22!=='undefined'&&WebPush22.busy)||(typeof ScientificWriting!=='undefined'&&ScientificWriting.session?.dirty)||(typeof Stopwatch!=='undefined'&&Stopwatch.running)||(typeof StudyStation!=='undefined'&&StudyStation.draft?.running)||(typeof Flashcards!=='undefined'&&Flashcards.session&&!Flashcards.session.paused)||(typeof Exercises!=='undefined'&&Exercises.draft))}
 function esc(v){return Utils.escapeHTML(String(v??''))}
 async function switchTo(p){if(p===id&&!invalidRoute&&!accessBlocked){UI.closeModal();return}if(!known(p))return UI.toast('Perfil não encontrado.','warning');if(!canSwitch())return UI.toast('Conclua operações, salve ou pause sessões e edições antes de trocar de espaço.','warning');if(!confirm('Abrir outro espaço local? Os dados deste perfil permanecerão neste navegador.'))return;native.setItem(LAST,p);location.assign(route(p))}
 function create(ev){ev.preventDefault();const name=String(new FormData(ev.currentTarget).get('name')||'').trim().slice(0,60);if(!name)return; if(!canSwitch())return UI.toast('Conclua as operações antes de criar o perfil.','warning');try{const rows=list();if(rows.length>=20)return UI.toast('Limite de 20 espaços locais. Use outro perfil de navegador.','warning');const p={id:Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join(''),name,createdAt:Date.now(),drive:''};put(p);native.setItem(LAST,p.id);location.assign(route(p.id))}catch{UI.toast('Não foi possível criar com segurança. Nenhum dado anterior foi removido.','warning')}}
 function rename(ev){ev.preventDefault();const name=String(new FormData(ev.currentTarget).get('name')||'').trim().slice(0,60);if(!name)return;if(invalidRoute||accessBlocked||!known(id)||managementBusy)return UI.toast('Abra um espaço ativo antes de renomear.','warning');try{put({...list().find(x=>x.id===id),name});manage();paint()}catch{UI.toast('Não foi possível salvar o nome.','warning')}}
 async function bindDrive(account){if(invalidRoute||accessBlocked||!known(id))throw Error('Espaço indisponível.');if(typeof account!=='string'||!account||account.length>200)throw Error('Não foi possível confirmar a identidade da conta Google.');const p=list().find(x=>x.id===id);const db=await new Promise((resolve,reject)=>{const r=indexedDB.open('orbita23_drive_bindings',1);r.onupgradeneeded=()=>r.result.createObjectStore('binding');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);r.onblocked=()=>reject(Error('Registro de contas bloqueado.'))});
 try{await new Promise((resolve,reject)=>{const tx=db.transaction('binding','readwrite'),s=tx.objectStore('binding'),a=s.get('account:'+account),b=s.get('profile:'+id);let n=0,err;tx.oncomplete=resolve;tx.onabort=()=>reject(err||tx.error||Error('Vínculo cancelado.'));const check=()=>{if(++n!==2)return;if(b.result&&b.result!==account||p.drive&&p.drive!==account){err=Error('Este espaço está vinculado a outra conta Google. Use outro espaço local.');tx.abort();return}if(a.result&&a.result!==id||list().some(x=>x.id!==id&&x.drive===account)){err=Error('Esta conta Google já está vinculada a outro espaço local. Selecione o espaço correspondente.');tx.abort();return}s.put(id,'account:'+account);s.put(account,'profile:'+id)};a.onsuccess=b.onsuccess=check})}finally{db.close()}if(p.drive!==account)put({...list().find(x=>x.id===id),drive:account});return true}
 // A shared lifetime lock covers each open space. Destructive operations use
 // the same lock exclusively; release occurs when the document is destroyed.
 const lockName=p=>'orbita23-space:'+p;
 const locks=()=>typeof navigator!=='undefined'?navigator.locks:null;
 let managementBusy=false,accessBlocked=false;
 function acquire(){
  if(invalidRoute||!known(id))return Promise.resolve(false);
  if(!locks()?.request)return Promise.resolve(true); // normal read/use still works
  return new Promise(resolve=>{
   try{locks().request(lockName(id),{mode:'shared',ifAvailable:true},lock=>{
    if(!lock||!known(id)){resolve(false);return}
    resolve(true);return new Promise(()=>{}); // held for the document lifetime
   }).catch(()=>resolve(false))}catch{resolve(false)}
  })
 }
 function blocked(){accessBlocked=true;UI.openModal({title:'Espaço indisponível',bodyHTML:'<p>Este espaço está arquivado, em exclusão ou ocupado por uma operação de gerenciamento. Nenhum banco foi aberto.</p><button type="button" class="btn btn-primary" onclick="Profile23.manage()">Gerenciar espaços</button>'})}
 function target(p){return valid(p)&&p!==LEGACY&&p!==id?list().find(x=>x.id===p):null}
 function noOtherWindows(){return new Promise((resolve,reject)=>{
  const controller=typeof navigator!=='undefined'&&navigator.serviceWorker?.controller;
  if(!controller||typeof MessageChannel==='undefined')return reject(Error('Instale a atualização 23.2 e reabra a plataforma antes de excluir.'));
  const channel=new MessageChannel();let timer;
  const finish=(error)=>{clearTimeout(timer);channel.port1.close();error?reject(error):resolve(true)};
  channel.port1.onmessage=e=>finish(e.data?.version==='23.2'&&e.data?.safe===true?null:Error('Feche todas as outras abas e janelas da Órbita Space e confira se a versão 23.2 está instalada.'));
  timer=setTimeout(()=>finish(Error('Não foi possível conferir as outras janelas. Nenhum novo passo de exclusão foi iniciado.')),4000);
  try{controller.postMessage({type:'ORB_PROFILE_MANAGEMENT_CHECK'},[channel.port2])}catch(e){finish(e)}
 })}
 function openShared(name,store){return new Promise((resolve,reject)=>{
  const r=indexedDB.open(name,1);let rejected=false;
  r.onupgradeneeded=()=>r.result.createObjectStore(store);
  r.onsuccess=()=>{if(rejected)r.result.close();else resolve(r.result)};
  r.onerror=()=>reject(r.error);
  r.onblocked=()=>{rejected=true;reject(Error('Registro compartilhado ocupado. Feche as outras janelas.'))};
 })}
 async function assertNoPush(p){
  let v;try{v=JSON.parse(native.getItem(PREFIX+p+':orbita_webpush_private_22')||'{}')}catch{throw Error('Preferências de notificação ilegíveis. Confira-as no espaço antes de continuar.')}
  if(v?.active||v?.pendingPause||native.getItem(OWNER_HINT)===p)throw Error('Abra esse espaço e desative o Web Push, confirmando a desativação, antes de arquivar ou excluir.');
  const db=await openShared(PUSH,'owner');try{const active=await new Promise((resolve,reject)=>{const r=db.transaction('owner','readonly').objectStore('owner').get('current');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});if(active?.profile===p)throw Error('O Web Push deste espaço ainda está vinculado. Desative-o no próprio espaço antes de continuar.')}finally{db.close()}
 }
 async function releaseDrive(p){
  const db=await openShared('orbita23_drive_bindings','binding');
  try{await new Promise((resolve,reject)=>{
   const tx=db.transaction('binding','readwrite'),s=tx.objectStore('binding'),r=s.get('profile:'+p.id);
   tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error||Error('Não foi possível liberar o vínculo local do Drive.'));
   r.onsuccess=()=>{const accounts=[...new Set([r.result,p.drive].filter(x=>typeof x==='string'&&x))];s.delete('profile:'+p.id);for(const a of accounts){const q=s.get('account:'+a);q.onsuccess=()=>{if(q.result===p.id)s.delete('account:'+a)}}};
  })}finally{db.close()}
 }
 const profileDatabases=['orbita_Universal_DB','orbita_writing_sources_19','orbita-calendar-popup-ledger-21','orbita_pdf_index_18'];
 function deleteDB(name){return new Promise((resolve,reject)=>{
  const r=indexedDB.deleteDatabase(name);
  r.onsuccess=()=>resolve();r.onerror=()=>reject(r.error||Error('Falha ao apagar armazenamento local.'));
  r.onblocked=()=>reject(Error('Um banco ainda está aberto. A exclusão ficou pendente; feche outras janelas e retome.'));
 })}
 function removeKeys(storage,p){const pre=PREFIX+p+':';for(const k of Array.from({length:storage.length},(_,i)=>storage.key(i)))if(k?.startsWith(pre))storage.removeItem(k)}
 async function closeTargetNotifications(p){try{const r=await navigator.serviceWorker.getRegistration();if(r?.getNotifications)for(const n of await r.getNotifications())if(n.data?.profile===p)n.close()}catch{}}
 async function guardedChange(p,fn){
  if(managementBusy||!canSwitch())return UI.toast('Conclua as operações e sessões antes de gerenciar espaços.','warning');
  if(!target(p))return UI.toast('O espaço original e o espaço ativo não podem ser arquivados ou excluídos. Abra outro espaço primeiro.','warning');
  if(!locks()?.request)return UI.toast('Este navegador não disponibiliza bloqueios seguros entre abas. Use um navegador atualizado para gerenciar espaços.','warning');
  managementBusy=true;
  try{await locks().request(lockName(p),{mode:'exclusive',ifAvailable:true},async lock=>{
   if(!lock)throw Error('Este espaço está aberto em outra aba. Feche-a antes de continuar.');
   const row=target(p);if(!row)throw Error('Espaço não encontrado.');
   await fn(row);
  });manage();paint()}
  catch(e){manage();UI.toast(e.message||'Operação interrompida. Confira o estado do espaço.','warning')}
  finally{managementBusy=false}
 }
 async function archive(p,reactivate=false){
  const row=target(p);if(!row||row.status==='deleting')return UI.toast('Selecione um espaço inativo disponível.','warning');
  if(reactivate?row.status!=='archived':row.status!=='active')return;
  if(!reactivate&&!confirm('Arquivar este espaço? Os dados serão mantidos e ele poderá ser reativado.'))return;
  return guardedChange(p,async x=>{
   if(reactivate?x.status!=='archived':x.status!=='active')throw Error('O estado do espaço mudou. Confira novamente.');
   if(!reactivate){await noOtherWindows();await assertNoPush(p);await closeTargetNotifications(p)}
   put({...x,status:reactivate?'active':'archived'});
   UI.toast(reactivate?'Espaço reativado.':'Espaço arquivado sem apagar dados.','success');
  })
 }
 function confirmDelete(p){
  const x=target(p);if(!x)return UI.toast('Abra outro espaço antes de excluir. O original é protegido.','warning');
  UI.openModal({title:x.status==='deleting'?'Retomar exclusão local':'Excluir espaço local',bodyHTML:'<div class="p23-stack"><div class="p232-danger"><strong>'+esc(x.name)+'</strong><p>'+(x.status==='deleting'?'A exclusão já foi iniciada. Alguns dados podem ter sido removidos. Não é possível reativar este espaço; conclua a limpeza.':'Esta ação é definitiva neste navegador: dados acadêmicos, PDFs locais, originais importados, históricos e preferências deste espaço serão apagados. Outros espaços e arquivos já enviados ao Google Drive não serão apagados.')+'</p></div><p>Antes de excluir, abra o espaço e use o botão de backup ZIP em Gerenciar espaços. Salve também os originais importados, se precisar. Desative o Web Push dele e confirme a desativação. Feche todas as outras abas da Órbita.</p><form class="p23-stack" data-p23="'+esc(p)+'" onsubmit="Profile23.deleteSpace(event)"><label class="form-group">Digite exatamente o nome do espaço<input name="spaceName" class="form-control" required autocomplete="off" maxlength="60" placeholder="Nome do espaço"></label><label class="p232-confirm"><input type="checkbox" name="accept" required> Conferi o backup ou aceito perder os dados locais deste espaço.</label><div class="p232-actions"><button type="button" class="btn btn-secondary" onclick="Profile23.manage()">Cancelar</button><button type="submit" class="btn btn-danger">Confirmar exclusão definitiva</button></div></form></div>'})
 }
 async function deleteSpace(ev){
  ev.preventDefault();const p=ev.currentTarget.dataset.p23,row=target(p),form=new FormData(ev.currentTarget);
  if(!row||form.get('spaceName')!==row.name||form.get('accept')!=='on')return UI.toast('Digite o nome exato do espaço e confirme a ciência sobre o backup.','warning');
  return guardedChange(p,async x=>{
   if(x.name!==row.name)throw Error('O nome foi alterado. Confirme novamente.');
   await noOtherWindows();await assertNoPush(p);
   // Persist the irreversible state before starting any database deletion.
   // On errors or interruptions a retry is safe; never reactivate a partial deletion.
   if(x.status!=='deleting')put({...x,status:'deleting'});
   await closeTargetNotifications(p);
   for(const n of profileDatabases)await deleteDB(dbName(n,p));
   await releaseDrive(x);
   removeKeys(native,p);removeKeys(session,p);
   if(native.getItem(LAST)===p)native.setItem(LAST,id);
   native.removeItem(REG+':'+p);
   UI.toast('Espaço local excluído. Outros espaços e os arquivos do Drive foram preservados.','success');
  })
 }
 async function backupCurrent(originals=false){
  if(invalidRoute||accessBlocked||managementBusy||!canSwitch())return UI.toast('Abra o espaço e finalize as operações antes de fazer o backup.','warning');
  if(!originals){if(typeof BackupManager==='undefined'||typeof JSZip==='undefined')return UI.toast('Backup ZIP indisponível. Confira a preparação offline.','warning');return BackupManager.exportZIP()}
  managementBusy=true;
  try{if(typeof WritingSource==='undefined'||typeof JSZip==='undefined')throw Error('Exportação de originais indisponível.');
   const rows=await WritingSource.op('readonly',s=>s.getAll());if(!rows.length)return UI.toast('Não há originais importados guardados neste espaço.','info');
   const zip=new JSZip();let i=0;for(const x of rows){if(!(x.file instanceof Blob))throw Error('Original local ilegível. Confira seus arquivos antes de excluir.');const safe=String(x.name||'original').replace(/[\\/\u0000-\u001f:*?"<>|]/g,'_').slice(0,160);zip.file(String(++i).padStart(4,'0')+'-'+safe,x.file)}
   BackupManager.triggerDownload(await zip.generateAsync({type:'blob'}),'orbita-originais-'+Utils.todayISO()+'.zip');UI.toast('ZIP de originais gerado. Confira o download; guarde os arquivos separadamente do backup acadêmico.','success');
  }catch(e){UI.toast(e.message,'warning')}finally{managementBusy=false}
 }

 function manage(){
  const current=!invalidRoute&&!accessBlocked&&known(id),name=list().find(x=>x.id===id)?.name||'Meu espaço';
  const btn=(label,action,x,cls='btn-secondary',disabled=false)=>'<button type="button" class="btn '+cls+' btn-sm" data-p23="'+esc(x.id)+'" onclick="'+action+'" '+(disabled?'disabled':'')+'>'+label+'</button>';
  const rows=list().map(x=>{
   const active=current&&x.id===id,protectedSpace=x.id===LEGACY,locked=x.id===id;
   const status=protectedSpace?'Espaço original · protegido':x.status==='deleting'?'Exclusão pendente':x.status==='archived'?'Arquivado':active?'Espaço em uso':'Espaço local';
   const open=x.status==='active'?btn(active?'Em uso':'Abrir','Profile23.switchTo(this.dataset.p23)',x,'btn-secondary',active):'';
   const archiveBtn=!protectedSpace&&x.status!=='deleting'&&!locked?btn(x.status==='archived'?'Reativar':'Arquivar','Profile23.archive(this.dataset.p23,'+(x.status==='archived')+')',x):'';
   const del=!protectedSpace&&!locked?btn(x.status==='deleting'?'Retomar exclusão':'Excluir','Profile23.confirmDelete(this.dataset.p23)',x,'btn-danger'):'';
   const backup=active?'<button type="button" class="btn btn-secondary btn-sm" onclick="Profile23.backupCurrent()">Backup ZIP</button><button type="button" class="btn btn-secondary btn-sm" onclick="Profile23.backupCurrent(true)">Salvar originais importados</button>':'';
   return '<article class="p23-row p232-row"><div class="p232-label"><strong>'+esc(x.name)+'</strong><small>'+status+(active?' · ativo':'')+'</small></div><div class="p232-actions">'+open+backup+archiveBtn+del+'</div></article>';
  }).join('');
  UI.openModal({title:'Gerenciar espaços locais',xl:true,bodyHTML:'<div class="p23-stack"><p>Os espaços usam bancos e preferências separados neste navegador. Para privacidade em equipamento compartilhado, use perfis de navegador ou do sistema separados.</p><div class="p232-note"><strong>Arquivar ou excluir</strong><p>Arquivar mantém seus dados. Excluir apaga somente os dados locais do espaço selecionado. Faça o backup no espaço de origem, confirme o download e depois abra outro espaço. O espaço original é protegido; arquivos na nuvem são preservados.</p></div>'+rows+(current?'<form onsubmit="Profile23.rename(event)" class="p23-form"><label>Nome deste espaço<input class="form-control" name="name" required maxlength="60" value="'+esc(name)+'"></label><button class="btn btn-secondary">Renomear</button></form>':'')+'<form onsubmit="Profile23.create(event)" class="p23-form"><label>Novo espaço independente<input class="form-control" name="name" required maxlength="60" placeholder="Seu nome ou curso"></label><button class="btn btn-primary">Criar e abrir</button></form><p>Para transferir dados, restaure o backup apenas após conferir o espaço de destino. O ZIP acadêmico inclui os PDFs locais; os originais importados são exportados separadamente e não são restaurados automaticamente.</p></div>'})
 }
 function paint(){const el=document.getElementById('profile23Active');if(el)el.textContent=list().find(x=>x.id===id)?.name||'Meu espaço'}
 function panel(){return '<section class="card p23-stack"><h3 class="card-title">Seu espaço e acesso</h3><p><strong>'+esc(list().find(x=>x.id===id)?.name||'Meu espaço')+'</strong> · dados locais independentes</p><div class="al-actions"><button class="btn btn-primary" onclick="Profile23.manage()">Gerenciar espaços</button><button class="btn btn-secondary" onclick="Profile23.resumeTour()">Primeiros passos</button><button class="btn btn-secondary" onclick="Profile23.share()">Compartilhar plataforma</button><button class="btn btn-secondary" onclick="Profile23.legal(\'privacy\')">Privacidade</button><button class="btn btn-secondary" onclick="Profile23.legal(\'terms\')">Termos de uso</button></div></section>'}
 // Tour is read-only, optional, and scoped to the active profile.
 const tourPages=[
  {title:'Organize sua graduação',lead:'A estrutura acadêmica conecta todo o restante da plataforma. Comece pelo seu curso e pelas disciplinas.',example:'Exemplo: crie o semestre 2027.1, adicione Biofísica, cadastre o conteúdo Membranas celulares e associe suas atividades.',cards:[
   ['profile','Meu Espaço','Informe seu curso, instituição, objetivos e personalize o tema.'],
   ['curriculum','Grade & Semestres','Crie semestres e disciplinas; organize tópicos em cada disciplina.'],
   ['contents','Conteúdos & Atividades','Cadastre assuntos, conceitos, materiais e tarefas; marque o progresso durante o estudo.'],
   ['dashboard','Painel Geral','Selecione um semestre e acompanhe atividades, revisões e indicadores do dia.']]},
  {title:'Planeje seu dia e estude',lead:'Transforme a grade em uma rotina de estudo, com registros do que foi realmente realizado.',example:'Exemplo: planeje uma sessão de Física às 14h, inicie um Pomodoro, anote sua aprendizagem ao terminar e programe uma revisão.',cards:[
   ['agenda','Agenda & Planejamento','Crie compromissos e tarefas com data, horário, disciplina e antecedência.'],
   ['station','Estação de estudos','Escolha o objetivo, conteúdo e materiais; use o cronômetro ou Pomodoro e registre a sessão.'],
   ['reviews','Central de revisões','Agende uma revisão de conteúdo e, ao concluir, avalie sua compreensão.'],
   ['calendarPopups','Lembretes importantes','Marque apenas os prazos que deseja lembrar. Ative avisos locais ou configure Web Push opcional.']]},
  {title:'Pratique e consolide o conhecimento',lead:'Use metodologias de revisão e exercícios para reconhecer o que já domina e o que precisa estudar novamente.',example:'Exemplo: após estudar Lei de Coulomb, crie cartões de fórmulas, resolva questões, registre um erro e consulte o domínio do conteúdo.',cards:[
   ['flashcards','Flashcards','Crie baralhos e cartões; revise, revele a resposta e avalie a dificuldade para agendar as próximas revisões.'],
   ['exercises','Exercícios e simulados','Monte questões, pratique, consulte resultados e registre dificuldades no caderno de erros.'],
   ['mastery','Central de domínio','Confira as evidências de aprendizagem e identifique os assuntos que ainda precisam de atenção.'],
   ['map','Mapa do conhecimento','Explore relações entre disciplinas e conteúdos, pré-requisitos e percursos de estudo.']]},
  {title:'Construa seu acervo acadêmico',lead:'Reúna suas leituras e anotações para consultar materiais durante os estudos.',example:'Exemplo: adicione um livro de Biologia, abra seu PDF, marque uma página e registre um fichamento vinculado à disciplina.',cards:[
   ['library','Biblioteca & PDFs','Cadastre livros e outras referências, anexe os PDFs disponíveis e vincule materiais aos conteúdos.'],
   ['pdf','Leitor PDF','Leia dentro da plataforma, faça anotações e acompanhe seu progresso de leitura.'],
   ['notebook','Caderno & Referências','Crie notas, fichamentos, resumos e fórmulas relacionados aos seus estudos.']]},
  {title:'Produza trabalhos e pesquisas',lead:'Use as ferramentas de produção acadêmica junto de seus conteúdos, referências e projetos.',example:'Exemplo: organize um projeto de iniciação científica, registre o método, consulte resultados e prepare um relatório com suas referências.',cards:[
   ['projects','Projetos & Pesquisas','Cadastre projetos, objetivos, etapas, prazos e atividades associadas.'],
   ['research','Pesquisa & Laboratório','Organize protocolos, dados, registros e materiais da sua investigação.'],
   ['writing','Escrita científica','Crie documentos, importe materiais e revise ortografia e pontuação; confira as sugestões.'],
   ['tools','Ferramentas acadêmicas','Use o editor matemático, cálculos, conversões e análises disponíveis.']]},
  {title:'Acompanhe sua evolução',lead:'Consulte seus próprios registros para ajustar metas, dificuldades e planejamento. Os indicadores dependem dos dados que você registrou.',example:'Exemplo: ao final da semana, confira o tempo de estudo, compare com suas metas e ajuste a próxima semana conforme os resultados.',cards:[
   ['reports','Relatórios','Consulte gráficos de progresso, tempo, metas e desempenho acadêmico reunidos na mesma área.'],
   ['grades','Notas & Avaliações','Registre provas e trabalhos, pesos e notas; acompanhe seu desempenho.'],
   ['attendance','Frequência & Faltas','Registre comparecimentos e faltas para acompanhar cada disciplina.'],
   ['automation','Automação acadêmica','Analise as sugestões de prioridades e planejamento com base nos registros do seu espaço.']]},
  {title:'Proteja seus dados e use em seus aparelhos',lead:'Você controla seu espaço acadêmico. A sincronização é opcional; a plataforma não exige conta para uso local.',example:'Exemplo: exporte um backup ZIP antes de uma atualização, depois conecte seu Drive pessoal se quiser sincronizar os dados acadêmicos.',cards:[
   ['public23','Espaços locais','Crie espaços separados para organizar os dados. Em computador compartilhado, use perfis de navegador separados para privacidade.'],
   ['sync','Google Drive','Autorize sua própria conta e prepare a pasta privada. Confira a sincronização antes de usar em outro aparelho.'],
   ['backup','Backup e restauração','Exporte JSON ou ZIP com seus registros e PDFs locais. Confirme o espaço antes de restaurar.'],
   ['offline','Instalação e offline','Instale no computador, celular ou tablet. Abra online primeiro, aguarde o preparo dos recursos e use offline quando estiver pronto.']]}
 ];
 const tourKey='orbita23_tour_progress';
 function rememberTour(n){try{local.setItem(tourKey,String(n))}catch{}}
 function helpCallout(){return '<aside class="p231-help-callout"><span class="p231-help-icon" aria-hidden="true">?</span><div><strong>Precisa de ajuda?</strong><p>Use <b>Central de Ajuda</b> no menu lateral ou o botão <b>?</b> no cabeçalho. Há guias passo a passo, busca por assunto e atalhos para as funções. Você pode rever este tour a qualquer momento.</p></div><button type="button" class="btn btn-secondary" onclick="Profile23.openHelp()">Abrir Central de Ajuda</button></aside>'}
 function openHelp(guide=''){
  if(invalidRoute||accessBlocked)return manage();
  const modal=document.getElementById('genericModal');
  if(modal?.classList.contains('active'))UI.closeModal();
  if(typeof UI.toggleSidebar==='function')UI.toggleSidebar(false);
  if(typeof HelpCenter==='undefined')return UI.toast('A Central de Ajuda ainda não foi carregada.','warning');
  HelpCenter.open();if(guide&&typeof HelpCenter.focusGuide==='function')HelpCenter.focusGuide(guide);
 }
 function tour(n=0){
  if(!Number.isInteger(n)||n<0||n>tourPages.length)return;
  if(invalidRoute||accessBlocked)return manage();
  rememberTour(n);
  const total=tourPages.length+1,step=n+1,first=n===0,last=n===tourPages.length;
  const progress='<div class="p231-progress"><span>Etapa '+step+' de '+total+'</span><progress max="'+total+'" value="'+step+'" aria-label="Progresso do tour"></progress></div>';
  const footer='<div class="p231-footer"><div class="p231-footer-secondary">'+(first?'<button type="button" class="btn btn-secondary" onclick="Profile23.manage()">Usar outro espaço</button>':'<button type="button" class="btn btn-secondary" onclick="Profile23.tour('+(n-1)+')">Voltar</button>')+'<button type="button" class="btn btn-secondary" onclick="Profile23.finishTour(false)">Pular tour</button></div><button type="button" class="btn btn-primary" onclick="'+(last?'Profile23.finishTour(true)':'Profile23.tour('+(n+1)+')')+'">'+(first?'Conhecer as funções':last?'Começar a usar a Órbita':'Próxima etapa')+'</button></div>';
  const body=first?
   '<div class="p23-intro"><img src="assets/icons/orbita-192.png" alt=""><div><h2 id="p231Title" tabindex="-1">Seu universo acadêmico, em um só lugar.</h2><p>Organize sua graduação, pratique, revise e acompanhe seu progresso. Você pode usar a Órbita sem criar uma conta.</p></div></div><section class="p231-start"><h3>Como começar</h3><p>Este guia mostra como as principais funções trabalham juntas. Você pode avançar no seu ritmo, abrir os guias detalhados ou começar diretamente.</p><div class="p231-flow"><button type="button" onclick="Profile23.tour(1)"><strong>Organize</strong><span>Semestres, disciplinas e conteúdos</span></button><button type="button" onclick="Profile23.tour(2)"><strong>Estude</strong><span>Agenda, sessões e revisões</span></button><button type="button" onclick="Profile23.tour(3)"><strong>Pratique</strong><span>Flashcards, exercícios e domínio</span></button><button type="button" onclick="Profile23.tour(6)"><strong>Acompanhe</strong><span>Relatórios, notas e metas</span></button></div></section>'+helpCallout()+'<p class="p23-note">Seus dados permanecem neste espaço local. <button type="button" class="btn btn-secondary btn-sm" onclick="Profile23.legal(\'privacy\')">Privacidade</button> <button type="button" class="btn btn-secondary btn-sm" onclick="Profile23.legal(\'terms\')">Termos</button></p>':
   (()=>{const p=tourPages[n-1];return '<section class="p231-step"><h2 id="p231Title" tabindex="-1">'+esc(p.title)+'</h2><p>'+esc(p.lead)+'</p><div class="p231-cards">'+p.cards.map(([g,t,d])=>'<article class="p231-card"><h3>'+esc(t)+'</h3><p>'+esc(d)+'</p><button type="button" class="btn btn-secondary btn-sm" data-guide="'+esc(g)+'" onclick="Profile23.openHelp(this.dataset.guide)">Ver guia</button></article>').join('')+'</div><div class="p231-example"><strong>Na prática</strong><p>'+esc(p.example)+'</p></div>'+(last?'<div class="p231-install"><button type="button" class="btn btn-secondary" onclick="Profile23.install()">Como instalar em meus aparelhos</button></div>':'')+'</section>'+helpCallout()})();
  UI.openModal({title:first?'Bem-vindo à Órbita Space':'Primeiros passos · Tour da Órbita',xl:true,bodyHTML:'<div class="p23-welcome p231-tour">'+progress+body+'</div>',footerHTML:footer});
  const modalBody=document.getElementById('modalBody');if(modalBody)modalBody.scrollTop=0;
  document.getElementById('p231Title')?.focus?.({preventScroll:true});
 }
 function resumeTour(){let n=0;try{const saved=Number(local.getItem(tourKey));if(Number.isInteger(saved)&&saved>=0&&saved<=tourPages.length)n=saved}catch{}tour(n)}
 function finishTour(completed=false){if(completed)rememberTour(-1);UI.closeModal()}
 function welcome(force=false){if(!force&&local.getItem('orbita23_welcome'))return;local.setItem('orbita23_welcome','1');tour(0)}
 function go(view){UI.closeModal();App.navigate(view)}
 function install(){UI.openModal({title:'Instalar a Órbita Space',bodyHTML:'<div class="p23-stack"><strong>iPhone ou iPad</strong><p>Abra no Safari, toque em Compartilhar → Adicionar à Tela de Início e abra pelo ícone. Para Web Push, use iOS/iPadOS 16.4 ou posterior.</p><strong>Android e tablet</strong><p>No Chrome, abra o menu e escolha Instalar aplicativo ou Adicionar à tela inicial.</p><strong>Computador</strong><p>No Edge ou Chrome, use a opção de instalar o aplicativo na barra de endereço ou menu. A versão web também funciona.</p><p>Abra a versão online primeiro e aguarde a preparação offline. Confira seus dados antes de ativar a sincronização.</p><button class="btn btn-secondary" onclick="Profile23.resumeTour()">Voltar aos primeiros passos</button></div>'})}
 function legal(which){const p=which==='privacy';UI.openModal({title:p?'Política de privacidade':'Termos de uso',bodyHTML:p?'<p>Os dados acadêmicos, PDFs e preferências permanecem no espaço local. O Drive é opcional e usa autorização da sua conta; arquivos selecionados podem ser transferidos a ela. Web Push opcional envia horários, identificadores, nome do aparelho e dados de inscrição ao servidor escolhido. O operador desse servidor pode acessar esses metadados. Não envie segredos ou documentos de terceiros sem permissão.</p><p>Recursos de terceiros (hospedagem, fontes, Google e provedor de push) têm suas próprias práticas. Exporte ou apague os dados do espaço pelas configurações, revogue o Drive na conta Google e desative as notificações. Não existe recuperação de senha ou controle de acesso entre espaços locais.</p><p><a href="privacidade.html" target="_blank" rel="noopener">Ler política completa</a></p>':'<p>Ferramenta de organização e apoio acadêmico. Você conserva a responsabilidade pelo conteúdo, direitos de arquivos importados, validação de cálculos, referências e atividades. Sem garantia de disponibilidade contínua ou entrega de lembretes. Mantenha backups.</p><p><a href="termos.html" target="_blank" rel="noopener">Ler termos completos</a></p>',footerHTML:'<button class="btn btn-primary" onclick="UI.closeModal()">Fechar</button>'})}
 async function share(){const link='https://orbitaspace.github.io/orbitaspace/';try{if(navigator.share){await navigator.share({title:'Órbita Space',url:link});return}await navigator.clipboard.writeText(link);UI.toast('Link público copiado.','success')}catch(e){if(e.name!=='AbortError')UI.openModal({title:'Compartilhar Órbita Space',bodyHTML:'<p>Copie somente este endereço público (sem dados ou código privado):</p><input class="form-control" readonly value="'+link+'">'})}}
 const local=scope(native), scopedSession=scope(session);
 // Atomic ownership of the single Web Push registration for this origin.
 async function owner(op,device=''){const db=await new Promise((resolve,reject)=>{const r=indexedDB.open(PUSH,1);r.onupgradeneeded=()=>r.result.createObjectStore('owner');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);r.onblocked=()=>reject(Error('Registro de notificações bloqueado'))});try{return await new Promise((resolve,reject)=>{const tx=db.transaction('owner','readwrite'),s=tx.objectStore('owner'),r=s.get('current');let result=false;tx.oncomplete=()=>{try{if(result&&op==='claim')native.setItem(OWNER_HINT,id);if(result&&op==='release'&&native.getItem(OWNER_HINT)===id)native.removeItem(OWNER_HINT)}catch{}resolve(result)};tx.onabort=()=>reject(tx.error);r.onsuccess=()=>{const old=r.result;let legacyActive=false;try{const c=JSON.parse(native.getItem('orbita_webpush_private_22')||'{}');legacyActive=c.active===true||c.pendingPause===true}catch{}if(op==='claim'){if(old&&old.profile!==id||id!==LEGACY&&legacyActive&&!old)return;s.put({profile:id,device},'current');result=true}else if(op==='release'){if(old?.profile===id)s.delete('current');result=true}else result=old?.profile===id}})}finally{db.close()}}
 function boot(){paint();if(invalidRoute){const archived=list().find(x=>x.id===explicit);UI.openModal({title:archived?'Espaço indisponível':'Espaço não encontrado',bodyHTML:'<p>'+(archived?'O espaço está arquivado ou com exclusão pendente. Nenhum registro foi aberto. Consulte o gerenciador.':'O endereço indicava um espaço que não existe neste dispositivo. Nenhum registro foi aberto. Escolha um espaço conhecido.')+'</p><button class="btn btn-primary" onclick="Profile23.manage()">Escolher espaço</button>'});return}const count=['subjects','semesters','contents','books','notes','projects','planning','studySessions','flashCards','grades'].some(k=>State[k]?.length);if(count&&!local.getItem('orbita23_welcome'))local.setItem('orbita23_welcome','1');if(!count)welcome(false)}
 globalThis.Profile23={id,local,session:scopedSession,dbName,list,known,invalidRoute,acquire,blocked,route,manage,archive,confirmDelete,deleteSpace,backupCurrent,switchTo,create,rename,paint,panel,welcome,tour,resumeTour,finishTour,openHelp,go,install,legal,share,boot,bindDrive,owner,clearPreferences,pushOwned:()=>native.getItem(OWNER_HINT)===id,keyName:k=>prefix+k,ownsEvent:k=>k===prefix+'orbita_webpush_private_22'};
})();
