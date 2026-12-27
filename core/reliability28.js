/* Read-only diagnostic and backup preview, no additional database or route. */
const Reliability28=(()=>{
 const e=x=>Utils.escapeHTML(String(x??''));
 let generation=0,validating=false;
 const human=n=>{if(!Number.isFinite(n)||n<0)return 'Indisponível';if(n<1024)return n+' B';const i=Math.min(4,Math.floor(Math.log(n)/Math.log(1024)));return (n/1024**i).toLocaleString('pt-BR',{maximumFractionDigits:1})+' '+['B','KB','MB','GB','TB'][i]};
 function keyCounts(data){return Object.fromEntries(['semesters','subjects','contents','books','notes','grades','attendance','projects'].map(k=>[k,Array.isArray(data?.[k])?data[k].length:0]))}
 const labels={semesters:'Semestres',subjects:'Disciplinas',contents:'Conteúdos',books:'Livros',notes:'Anotações',grades:'Avaliações',attendance:'Frequências',projects:'Projetos'};
 function storageSummary(estimate,persisted){const used=Number(estimate?.usage),quota=Number(estimate?.quota);return {used:Number.isFinite(used)&&used>=0?used:null,quota:Number.isFinite(quota)&&quota>0?quota:null,ratio:Number.isFinite(used)&&used>=0&&Number.isFinite(quota)&&quota>0?Math.min(1,used/quota):null,persisted:persisted===true?true:persisted===false?false:null}}
 async function storageInfo(){let estimate,persisted;try{estimate=await navigator.storage?.estimate()}catch{}try{persisted=await navigator.storage?.persisted()}catch{}return storageSummary(estimate,persisted)}
 function backupAge(value,now=Date.now()){const t=Number(value);return Number.isFinite(t)&&t>0&&t<=now?Math.floor((now-t)/86400000):null}
 function backupSummary(data,prepared,issues,format,manifest){return {format,manifest:manifest===true,counts:keyCounts(data),pdfs:format==='ZIP'?prepared.bookBlobs.filter(x=>x.detached!==true).length:0,detached:format==='ZIP'?prepared.bookBlobs.filter(x=>x.detached===true).length:0,issues:[...issues],declaredPDFs:data.books.filter(x=>x.hasBinary===true).length}}
 async function verifyFile(file){
  if(!file||typeof file.name!=='string'||!file.size)throw Error('Selecione um arquivo JSON ou ZIP válido.');
  const name=file.name.toLowerCase();let data,zip,manifest;
  if(name.endsWith('.json')){
   if(file.size>64*1024*1024)throw Error('JSON acima de 64 MB. Esta prévia tem limite de memória; preserve o arquivo original.');
   data=JSON.parse(await file.text());
  }else if(name.endsWith('.zip')){
   if(typeof JSZip==='undefined')throw Error('Leitor ZIP indisponível.');
   // Bound the optional preview; original restore/export limits remain unchanged.
   if(file.size>512*1024*1024)throw Error('ZIP acima de 512 MB. A prévia tem limite de memória; conserve seu backup original.');
   zip=await JSZip.loadAsync(file);
   // JSZip stores entry sizes in its parsed directory. This estimate is not a
   // security certification and is not a replacement for ZIP integrity validation.
   let expanded=0,entries=0;
   for(const entry of Object.values(zip.files)){if(entry.dir)continue;if(entry.unsafeOriginalName&&entry.unsafeOriginalName!==entry.name)throw Error('Caminho de entrada inseguro no ZIP.');entries++;const size=entry._data?.uncompressedSize;if(!Number.isSafeInteger(size)||size<0)throw Error('Não foi possível estimar a memória da prévia ZIP.');expanded+=size;if(entries>10000||expanded>768*1024*1024)throw Error('ZIP acima da capacidade da prévia. Preserve o backup original.')}
   manifest=await BackupManager.readManifest(zip);
   data=JSON.parse(await (await BackupManager.verifiedEntry(zip,'database.json',manifest)).text());
  }else throw Error('Formato não reconhecido. Use JSON ou ZIP.');
  const {prepared,issues,manifest:checked}=await BackupManager.prepareRestoredData(data,zip,manifest,{bookBlobs:[]});
  return backupSummary(data,prepared,issues,zip?'ZIP':'JSON',checked)
 }
 function summaryHTML(s){const items=Object.entries(s.counts).map(([k,v])=>`<div><small>${labels[k]}</small><strong>${v}</strong></div>`).join('');
  return `<div class="r28-message ${s.issues.length?'warn':'ok'}"><strong>${s.issues.length?'Arquivo legível com avisos':'Estrutura do backup verificada'}</strong><p>${s.format==='JSON'?'JSON contém metadados, não PDFs. Os '+s.declaredPDFs+' PDF(s) marcados na cópia não estão incluídos no arquivo.':s.manifest?'Tamanhos e CRC32 das entradas declaradas verificados. Isso detecta corrupção acidental, não autentica o autor.':'ZIP antigo sem manifesto CRC32. Estrutura verificada, sem confirmação do manifesto.'}</p></div><div class="r28-stat-grid">${items}</div>${s.format==='ZIP'?'<p>PDFs no ZIP: '+s.pdfs+' vinculados · '+s.detached+' desvinculados.</p>':''}<p>${s.issues.length} aviso(s) de vínculo.</p>${s.issues.length?'<ul class="r28-issues">'+s.issues.slice(0,20).map(x=>'<li>'+e(x)+'</li>').join('')+'</ul>':''}<p>Nenhum dado local foi alterado. Verificação não substitui teste de recuperação em ambiente separado.</p>`
 }
 function verifyDialog(){if(validating)return UI.toast('Aguarde a verificação atual.','warning');UI.openModal({title:'Conferir backup sem restaurar',bodyHTML:`<div class="r28-dialog"><p>Escolha um JSON ou ZIP da Órbita Space. O arquivo é analisado neste dispositivo, sem envio, restauração ou substituição dos dados.</p><label class="form-group">Arquivo de backup<input id="r28File" type="file" class="form-control" accept=".json,.zip" onchange="Reliability28.choose(event)"></label><div id="r28FileResult" role="status"></div><small>Prévia: até 64 MB JSON ou 512 MB ZIP (até 768 MB descompactados). Backups maiores não são declarados inválidos; esta prévia apenas não os processa.</small></div>`})}
 async function choose(ev){const input=ev.currentTarget||ev.target,file=input.files?.[0],el=document.getElementById('r28FileResult');if(!file||!el||validating)return;validating=true;input.disabled=true;el.textContent='Conferindo o arquivo local…';try{const s=await verifyFile(file);if(el.isConnected)el.innerHTML=summaryHTML(s)}catch(err){if(el.isConnected){el.textContent='Não foi possível concluir a verificação: '+String(err.message||'arquivo inválido.');}}finally{validating=false;input.disabled=false;input.value=''}}
 function block(title,detail,kind='info'){return `<div class="r28-row"><div><strong>${e(title)}</strong><small>${e(detail)}</small></div><span class="r28-pill ${kind}">${kind==='ok'?'Conferido':kind==='warn'?'Atenção':'Informativo'}</span></div>`}
 async function diagnose(){
  const seq=++generation;UI.openModal({title:'Segurança e confiabilidade',xl:true,bodyHTML:`<div class="r28-dialog"><p>Avaliação local somente de leitura. Não envia registros, não limpa caches nem modifica permissões por conta própria.</p><div id="r28Health" role="status">Conferindo armazenamento e integridade…</div><div class="learning-actions"><button class="btn btn-secondary" onclick="Reliability28.diagnose()">Atualizar diagnóstico</button><button class="btn btn-primary" onclick="BackupManager.exportZIP()">Gerar backup ZIP</button><button class="btn btn-secondary" onclick="Reliability28.verifyDialog()">Conferir um backup</button><button class="btn btn-secondary" onclick="Reliability28.persist()">Solicitar armazenamento persistente</button></div><p class="r28-muted">O armazenamento persistente depende do navegador e não substitui backups externos. O PIN local não é criptografia dos dados.</p></div>`});
  let data,issues=[],s,err=false;
  try{data=await DB.snapshot();BackupManager.validate(BackupManager.metadata(data));issues=BackupManager.inspect(data)}catch{err=true}
  s=await storageInfo();if(seq!==generation)return;
  const el=document.getElementById('r28Health');if(!el)return;
  let exported=null;try{if(typeof Alerts!=='undefined')exported=Alerts.load()?.backupAt}catch{}
  const age=backupAge(exported),drive=typeof GoogleDrive!=='undefined'&&GoogleDrive.connected(),offline=typeof OrbitaPWA!=='undefined'&&OrbitaPWA.offlineReady;
  const attached=data?.bookBlobs?.filter(x=>x.detached!==true).length||0,detached=data?.bookBlobs?.filter(x=>x.detached===true).length||0;
  const ratio=s.ratio===null?'Uso não informado pelo navegador':Math.round(100*s.ratio)+'% · '+human(s.used)+' de '+human(s.quota);
  el.innerHTML=block('Dados acadêmicos',err?'Não foi possível conferir todos os registros. Não restaure nem exclua dados para resolver automaticamente.':issues.length?issues.length+' aviso(s). Use Verificar Integridade para inspecionar os vínculos.':'Estrutura e vínculos conferidos nesta leitura.',err||issues.length?'warn':'ok')+
   block('PDFs neste dispositivo',attached+' vinculados · '+detached+' desvinculados. PDFs mantidos somente no Drive não estão nesta contagem.')+
   block('Armazenamento do navegador',ratio,s.ratio!==null&&s.ratio>=.85?'warn':'info')+
   block('Proteção contra liberação de espaço',s.persisted===true?'Armazenamento persistente concedido.':s.persisted===false?'Persistência não concedida. Solicite se o navegador oferecer suporte.':'O navegador não informou a persistência.',s.persisted===true?'ok':'info')+
   block('Cópia externa',age===null?'Não há registro de exportação recente neste perfil.':age===0?'Exportação iniciada hoje. Confirme que o arquivo foi salvo.':'Última exportação iniciada há '+age+' dia(s). Confirme que o arquivo está acessível.',age===null||age>=7?'warn':'info')+
   block('Recursos offline',offline?'Cache da versão atual conferido pelo Service Worker.':'Ainda não há confirmação do cache da versão atual.',offline?'ok':'warn')+
   block('Google Drive',drive?'Conta conectada. Consulte o status de sincronização para confirmar as transferências.':'Não conectado; seus dados locais permanecem disponíveis.')+
   '<p class="r28-muted">Espaço estimado é da origem do site, podendo incluir outros perfis. Não mede espaço livre do dispositivo.</p>'
 }
 async function persist(){
  if(!navigator.storage?.persist)return UI.toast('Este navegador não oferece solicitação de persistência.','warning');
  if(!confirm('Solicitar ao navegador que preserve o armazenamento do site? Isso pode abranger os perfis neste navegador.'))return;
  try{const granted=await navigator.storage.persist();UI.toast(granted?'Persistência concedida. Continue fazendo backups.':'Persistência não concedida. Mantenha cópias externas. ',granted?'success':'warning');await diagnose()}catch{UI.toast('Não foi possível solicitar persistência.','warning')}
 }
 return {diagnose,persist,verifyDialog,choose,verifyFile,summaryHTML,storageSummary,backupAge,backupSummary,keyCounts,human,get busy(){return validating}};
})();
