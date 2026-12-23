// OAuth browser token model. No tokens are persisted or included in backups.
const GoogleDrive = (() => {
  const clientId = '599627562350-jd5mvd3v9v19oddepgdklajipebvabaj.apps.googleusercontent.com';
  // Safari/older mobile browsers may lack AbortSignal.timeout.
  function timeoutSignal(ms) {
    if (typeof AbortSignal.timeout === 'function') return AbortSignal.timeout(ms);
    const controller = new AbortController(); setTimeout(() => controller.abort(), ms); return controller.signal;
  }
  const scope = 'https://www.googleapis.com/auth/drive.file';
  let storage = null, storageBusy = false;
  let token = null, expires = 0, busy = false, timer, generation = 0;
  const connected = () => !!token && Date.now() < expires;
  const render = () => { if (State.currentView === 'settings') App.renderCurrentView(); };
  const clear = () => { syncStatus = "Pausado: autorização Google necessária."; storage = null; storageBusy = false; token = null; expires = 0; clearTimeout(timer); };
  function finish(message, type='warning') { busy = false; render(); UI.toast(message,type); }
  function connect() {
    if (busy || connected()) return;
    if (location.origin !== 'https://orbitaspace.github.io') return UI.toast('Abra a versão publicada da Órbita para conectar o Google.', 'warning');
    const oauth = window.google?.accounts?.oauth2;
    if (!oauth) return UI.toast('Serviço Google indisponível. Verifique a conexão e recarregue a página.', 'warning');
    busy = true; const attempt = ++generation; render();
    try {
      const client = oauth.initTokenClient({client_id:clientId, scope, include_granted_scopes:false,
        callback: async response => {
          if (attempt !== generation) return;
          if (response.error || !response.access_token || !oauth.hasGrantedAllScopes(response, scope)) return finish('Autorização não concedida. Tente novamente.');
          const seconds = Number(response.expires_in);
          if (!Number.isFinite(seconds) || seconds <= 0) return finish('Autorização sem validade reconhecida.');
          try {
            const result = await fetch('https://www.googleapis.com/drive/v3/about?fields=user(displayName,permissionId)', {headers:{Authorization:'Bearer '+response.access_token},cache:'no-store',signal:timeoutSignal(15000)});
            if (attempt !== generation) return;
            if (!result.ok) return finish('Google Drive não confirmou o acesso (HTTP '+result.status+').');
            if(globalThis.Profile23){const identity=await result.json();try{await Profile23.bindDrive(identity?.user?.permissionId,identity?.user?.displayName)}catch(err){return finish(err.message)}if(attempt!==generation)return;}
            token = response.access_token; expires = Date.now()+Math.max(0,seconds-20)*1000;
            timer = setTimeout(() => {clear(); render(); UI.toast('Autorização Google expirada. Reconecte quando necessário.','info');}, Math.max(0,expires-Date.now()));
            finish('Acesso ao Google Drive confirmado. Nenhum arquivo enviado.','success');
          } catch { if (attempt === generation) finish('Não foi possível verificar o acesso ao Drive.'); }
        }, error_callback: () => {if(attempt===generation) finish('Janela de autorização fechada ou bloqueada.');}
      });
      client.requestAccessToken({prompt:'select_account'});
    } catch { finish('Não foi possível iniciar a autorização Google.'); }
  }
  function disconnect() {
    ++generation; const old = token; saveAuto(null); clear(); busy = false; render();
    if (!old) return;
    try { window.google.accounts.oauth2.revoke(old, response => UI.toast(response?.successful ? 'Acesso Google revogado.' : 'Sessão local encerrada. Revogue o acesso nas configurações da conta Google se necessário.', response?.successful?'success':'warning')); }
    catch { UI.toast('Sessão local encerrada. Revogação remota não confirmada.','warning'); }
  }
  // Only app-created folders, identified by an app-specific marker. No sharing permissions are added.
  async function prepareStorage() {
    if (!connected() || storageBusy || syncBusy) return;
    const session = generation, access = token;
    storageBusy = true; storage = null; render();
    const active = () => session === generation && connected() && token === access;
    async function request(path, options = {}) {
      if (!active()) throw new Error('Sessão encerrada.');
      const response = await fetch('https://www.googleapis.com/drive/v3/' + path, {
        ...options, headers: {Authorization: 'Bearer ' + access, ...(options.headers || {})},
        cache: 'no-store', signal: timeoutSignal(20000)
      });
      if (!active()) throw new Error('Sessão encerrada.');
      if (response.status === 401) { clear(); render(); throw new Error('Autorização expirada. Reconecte sua conta.'); }
      if (!response.ok) throw new Error('Google Drive: HTTP ' + response.status);
      return response.json();
    }
    async function folder(kind, name, parent) {
      const q = "trashed = false and mimeType = 'application/vnd.google-apps.folder' and '" + parent + "' in parents and appProperties has { key='orbitaStorage' and value='" + kind + "' }";
      const params = new URLSearchParams({q, fields:'nextPageToken,files(id,name,shared)',pageSize:'100',spaces:'drive'});
      const found = [];
      do {
        const result = await request('files?' + params);
        found.push(...(result.files || []));
        if (!result.nextPageToken) break;
        params.set('pageToken',result.nextPageToken);
      } while (true);
      if (found.length > 1) throw new Error('Pastas duplicadas detectadas. Nenhuma pasta será escolhida automaticamente.');
      const item = found[0] || await request('files?fields=id,name,shared', {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name,mimeType:'application/vnd.google-apps.folder',parents:[parent],appProperties:{orbitaStorage:kind}})});
      if (!item.id || item.shared !== false) throw new Error('Não foi possível confirmar que a pasta é privada.');
      return item;
    }
    try {
      const root = await folder('root-v1','Órbita Space','root');
      const data = await folder('data-v1','Dados acadêmicos',root.id);
      const pdfs = await folder('pdf-v1','PDFs',root.id);
      const backups = await folder('backup-v1','Backups',root.id);
      if (active()) { storage = {root,data,pdfs,backups}; if(autoRoot && autoRoot!==root.id) saveAuto(null); retryAt=0; UI.toast('Estrutura privada do Drive preparada. Nenhum dado acadêmico enviado.','success'); }
    } catch (err) { if (session === generation) UI.toast(err.message || 'Falha ao preparar armazenamento.','warning'); }
    finally { if (session === generation) { storageBusy = false; render(); } }
  }
  // Immutable snapshots: no remote overwrite, no automatic local replacement.
  let syncBusy = false;
  async function sync(mode) {
    if (!connected() || !storage || storageBusy || syncBusy || BackupManager.restoring || BackupManager.resetting) return;
    const session = generation, access = token, parent = storage.data.id;
    const active = () => session === generation && connected() && token === access;
    syncBusy = true; render();
    async function request(url, options = {}) {
      if (!active()) throw new Error('Sessão encerrada.');
      const r = await fetch(url, {...options, headers:{Authorization:'Bearer '+access,...(options.headers||{})},cache:'no-store',signal:timeoutSignal(30000)});
      if (!active()) throw new Error('Sessão encerrada.');
      if (!r.ok) throw new Error('Google Drive: HTTP '+r.status);
      return r;
    }
    const api = 'https://www.googleapis.com/drive/v3/';
    try {
      for (const folder of [storage.root, storage.data]) {
        const f = await (await request(api+'files/'+encodeURIComponent(folder.id)+'?fields=id,shared,trashed')).json();
        if (f.shared !== false || f.trashed) throw new Error('Pasta não privada ou indisponível.');
      }
      if (mode === 'send') {
        if (!confirm('Enviar uma nova cópia dos dados acadêmicos ao Drive? PDFs não serão enviados.')) return;
        const data = await BackupManager.buildMetadataPayload();
        BackupManager.validate(data); Integrity.assertUpload(data);
        for (const m of data.meta) delete m.gDriveSyncEnabled;
        const boundary = 'orbita_'+crypto.randomUUID();
        const metadata = {name:'orbita-dados-'+new Date().toISOString().replace(/[:.]/g,'-')+'.json',mimeType:'application/json',parents:[parent],appProperties:{orbitaSnapshot:'academic-v1'}};
        const body = new Blob(['--'+boundary+'\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n',JSON.stringify(metadata),'\r\n--'+boundary+'\r\nContent-Type: application/json\r\n\r\n',JSON.stringify(data),'\r\n--'+boundary+'--\r\n']);
        const result = await (await request('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,shared',{method:'POST',headers:{'Content-Type':'multipart/related; boundary='+boundary},body})).json();
        if (!result.id || result.shared !== false) throw new Error('Envio não confirmado como privado. Verifique o Drive.');
        UI.toast('Nova cópia acadêmica enviada ao Drive.','success');
      } else {
        const q = "trashed = false and '"+parent+"' in parents and appProperties has { key='orbitaSnapshot' and value='academic-v1' }";
        const params = new URLSearchParams({q,fields:'nextPageToken,files(id,name,createdTime,shared,size)',orderBy:'createdTime desc',pageSize:'100'});
        const list = await (await request(api+'files?'+params)).json();
        const file = list.files?.[0];
        if (!file) throw new Error('Nenhuma cópia acadêmica encontrada.');
        if (file.shared !== false || Number(file.size)>20*1024*1024) throw new Error('Cópia compartilhada ou grande demais.');
        if (!confirm('Baixar a cópia mais recente: '+file.name+'? Nenhum dado local será alterado.')) return;
        const response = await request(api+'files/'+encodeURIComponent(file.id)+'?alt=media');
        const data = await response.json(); BackupManager.validate(data);
        BackupManager.triggerDownload(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),'orbita-drive-dados.json');
        UI.toast('Cópia baixada. Para aplicar, use Restaurar Backup após guardar um ZIP local.','success');
      }
    } catch(err) { UI.toast(err.message || 'Falha na transferência. Confira o Drive antes de repetir.','warning'); }
    finally {syncBusy=false;render();}
  }
  // Individual immutable PDFs, matched by stable book ID and SHA-256.
  async function pdf(mode) {
    if (!connected() || !storage || storageBusy || syncBusy || BackupManager.restoring || BackupManager.resetting) return;
    const id = document.getElementById('drivePdfBook')?.value;
    if (!id) return UI.toast('Selecione um livro.','warning');
    const session = generation, access = token, folders = storage;
    const active = () => session === generation && connected() && token === access;
    const api = 'https://www.googleapis.com/drive/v3/';
    const limit = 100*1024*1024;
    const hash = async b => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await b.arrayBuffer())), x=>x.toString(16).padStart(2,'0')).join('');
    const valid = async b => b instanceof Blob && b.size > 5 && b.size <= limit && (await b.slice(0,1024).text()).includes('%PDF-');
    async function request(url, options={}) {
      if (!active()) throw new Error('Sessão encerrada.');
      const r=await fetch(url,{...options,headers:{Authorization:'Bearer '+access,...options.headers},cache:'no-store',signal:timeoutSignal(180000)});
      if (!active()) throw new Error('Sessão encerrada.');
      if (!r.ok) throw new Error('Google Drive: HTTP '+r.status);
      return r;
    }
    syncBusy=true; render();
    try {
      const book=await DB.get('books',id);
      if (!book) throw new Error('Livro não encontrado.');
      for (const folder of [folders.root,folders.pdfs]) {
        const f=await (await request(api+'files/'+encodeURIComponent(folder.id)+'?fields=id,shared,trashed')).json();
        if(f.shared!==false || f.trashed) throw new Error('Pasta não privada ou indisponível.');
      }
      const quote=x=>String(x).replace(/\\/g,'\\\\').replace(/'/g,"\\'");
      const q="trashed = false and '"+quote(folders.pdfs.id)+"' in parents and appProperties has { key='orbitaBook' and value='"+quote(id)+"' }";
      const params=new URLSearchParams({q,fields:'nextPageToken,files(id,name,shared,size,mimeType,appProperties,createdTime)',orderBy:'createdTime desc',pageSize:'100'});
      const files=[];
      do {const r=await (await request(api+'files?'+params)).json(); files.push(...(r.files||[])); if(!r.nextPageToken) break; params.set('pageToken',r.nextPageToken);} while(true);
      if(mode==='send') {
        const local=await DB.get('bookBlobs',id);
        if(!await valid(local?.blob)) throw new Error('PDF local ausente, inválido ou acima de 100 MB.');
        const digest=await hash(local.blob);
        if(files.some(f=>f.shared===false && f.appProperties?.sha256===digest && Number(f.size)===local.blob.size)) return UI.toast('Esta versão do PDF já está no Drive.','info');
        if(!confirm('Enviar PDF de '+book.title+' ao Drive?')) return;
        const boundary='orbita_'+crypto.randomUUID();
        const metadata={name:(book.title||'Livro').slice(0,150)+'.pdf',mimeType:'application/pdf',parents:[folders.pdfs.id],appProperties:{orbitaBook:id,sha256:digest}};
        const body=new Blob(['--'+boundary+'\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n',JSON.stringify(metadata),'\r\n--'+boundary+'\r\nContent-Type: application/pdf\r\n\r\n',local.blob,'\r\n--'+boundary+'--\r\n']);
        const f=await (await request('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,shared,size',{method:'POST',headers:{'Content-Type':'multipart/related; boundary='+boundary},body})).json();
        if(!f.id || f.shared!==false || Number(f.size)!==local.blob.size) throw new Error('Envio não confirmado. Verifique o Drive.');
        UI.toast('PDF enviado.','success');
      } else {
        const f=(book.pdfFingerprint&&files.find(x=>x.appProperties?.sha256===book.pdfFingerprint&&x.shared===false&&x.mimeType==='application/pdf'))||files[0];
        if(!f || f.shared!==false || f.mimeType!=='application/pdf' || !f.appProperties?.sha256 || !(Number(f.size)>5 && Number(f.size)<=limit)) throw new Error('PDF remoto ausente, inválido, compartilhado ou acima de 100 MB.');
        if(await DB.get('bookBlobs',id)) throw new Error('Já existe PDF local. Nenhum arquivo será substituído.');
        if(!confirm('Recuperar PDF de '+book.title+' para este dispositivo?'+(book.pdfFingerprint&&f.appProperties.sha256!==book.pdfFingerprint?' A versão disponível difere da referência atual; anotações e progresso serão separados.':''))) return;
        const blob=await (await request(api+'files/'+encodeURIComponent(f.id)+'?alt=media')).blob();
        if(!await valid(blob) || blob.size!==Number(f.size) || await hash(blob)!==f.appProperties.sha256) throw new Error('Integridade do PDF não confirmada.');
        if(!active()) throw new Error('Sessão encerrada.');
        await new Promise((resolve,reject)=>{
          const tx=DB.db.transaction(['books','bookBlobs'],'readwrite');
          const books=tx.objectStore('books'), blobs=tx.objectStore('bookBlobs');
          tx.oncomplete=resolve; tx.onabort=()=>reject(tx.error||new Error('Livro alterado ou PDF local existente.'));
          const r=books.get(id); r.onsuccess=()=>{if(!r.result){tx.abort();return;} const b=blobs.get(id); b.onsuccess=()=>{if(b.result){tx.abort();return;} blobs.add({id,blob:new Blob([blob],{type:'application/pdf'}),fileName:f.name}); books.put({...r.result,hasBinary:true,fileSize:blob.size});};};
        });
        await State.reloadAll(); UI.toast('PDF recuperado na biblioteca.','success');
      }
    } catch(e){UI.toast(e.message||'Falha na transferência do PDF.','warning');}
    finally{syncBusy=false;render();}
  }
  // Bidirectional academic sync: immutable versions, guarded inbound application.
  const autoKey='orbita-auto0374'; // Novo consentimento para recebimento automático.
  let autoRoot=null;
  try { autoRoot=(globalThis.Profile23?.session??sessionStorage).getItem(autoKey)||null; } catch {}
  let auto=!!autoRoot, syncStatus='Não verificado', retryAt=0, failures=0, lastCheck=null;
  function saveAuto(root){autoRoot=root;auto=!!root;try{if(root)(globalThis.Profile23?.session??sessionStorage).setItem(autoKey,root);else (globalThis.Profile23?.session??sessionStorage).removeItem(autoKey);}catch{}}
  const diagnostics=()=>({lastCheck, failures, retryAt});
  const canonical = value => Array.isArray(value) ? value.map(canonical) : value && typeof value==='object' ? Object.fromEntries(Object.keys(value).sort().map(k=>[k,canonical(value[k])])) : value;
  function normalized(data) {
    const out={schemaVersion:'2.2'};
    for(const name of DB.STORES.filter(n=>n!=='bookBlobs')) out[name]=data[name].map(x=>{const y={...x}; if(name==='meta') delete y.gDriveSyncEnabled; if(name==='books'){delete y.hasBinary;delete y.fileSize;} return y;}).sort((a,b)=>a.id.localeCompare(b.id));
    return JSON.stringify(canonical(out));
  }
  // Compare and apply inside a single IndexedDB write transaction; no async gaps.
  function applyAcademicRemote(remote, expected, guard=()=>{}) {
    BackupManager.validate(remote);
    return new Promise((resolve,reject)=>{
      const tx=DB.db.transaction(DB.STORES,'readwrite'), current={};
      let pending=DB.STORES.length, reason=null, warnings=[];
      tx.oncomplete=()=>resolve(warnings);
      tx.onabort=()=>reject(reason||tx.error||Error('Transação IndexedDB cancelada.'));
      const stop=e=>{reason=e;tx.abort();};
      for(const name of DB.STORES){
        const r=tx.objectStore(name).getAll();
        r.onsuccess=()=>{
          current[name]=r.result;
          if(--pending)return;
          try {
            guard();
            if(normalized(current)!==expected)throw Error('Dados acadêmicos locais mudaram durante a aplicação.');
            const ids=new Set(remote.books.map(b=>b.id));
            const preserved=DetachedPDFs.partition(current,remote.books);
            const blobs=new Map(preserved.filter(b=>!DetachedPDFs.isDetached(b)).map(b=>[b.id,b]));
            const prepared={...remote,bookBlobs:preserved,books:remote.books.map(b=>({...b,hasBinary:blobs.has(b.id),fileSize:blobs.get(b.id)?.blob?.size||0}))};
            // Missing binaries on this device are expected; compare academic links only.
            const academicIssues=data=>BackupManager.inspect({...data,books:data.books.map(b=>({...b,hasBinary:false})),bookBlobs:[]});
            const existing=new Set(academicIssues(current));
            warnings=academicIssues(prepared);
            const introduced=warnings.filter(w=>!existing.has(w));
            if(introduced.length)throw Error('Novos vínculos acadêmicos inválidos: '+introduced.slice(0,3).join('; '));
            for(const n of DB.STORES){
              const st=tx.objectStore(n);st.clear();for(const item of prepared[n])st.put(item);
            }
          }catch(e){stop(e);}
        };
      }
    });
  }
  const digest=async data=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(normalized(data)))),x=>x.toString(16).padStart(2,'0')).join('');
  function setStatus(message,manual){if(['Dados acadêmicos em dia.','Nova versão enviada.'].includes(message)||message.startsWith('Versão remota aplicada.')){failures=0;retryAt=0;}syncStatus=message;const el=document.getElementById('driveSyncStatus');if(el)el.textContent=message;if(manual)UI.toast(message,'info');}
  function toggleAuto(){
    if(auto){saveAuto(null);retryAt=0;failures=0;render();return;}
    if(!connected()||!storage)return;
    if(!confirm('Ativar envio e recebimento automático nesta aba, inclusive após recarregar e reconectar à mesma pasta? Alterações remotas sem conflito serão aplicadas automaticamente. PDFs continuam individuais.'))return;
    saveAuto(storage.root.id);retryAt=0;failures=0;render();reconcile('check',false);
  }
  async function reconcile(mode='check',manual=true){
    if(BackupManager.restoring||BackupManager.resetting){if(manual)setStatus('Aguarde a restauração ou limpeza local.',true);return;}if(!connected()||!storage||storageBusy||syncBusy){if(manual)setStatus('Conecte o Drive e prepare o armazenamento.',true);return;} if(!navigator.onLine){setStatus('Sem internet. Dados locais preservados; sincronização automática aguardando conexão.',manual);return;}
    const session=generation,access=token,folders=storage,key='orbita-sync37:'+folders.root.id;
    const active=()=>session===generation&&connected()&&token===access&&storage===folders;
    const api='https://www.googleapis.com/drive/v3/';syncBusy=true;lastCheck=new Date().toLocaleString();
    async function req(url,options={}){if(!active())throw Error('Sessão encerrada.');const r=await fetch(url,{...options,headers:{Authorization:'Bearer '+access,...options.headers},cache:'no-store',signal:timeoutSignal(30000)});if(!active())throw Error('Sessão encerrada.');if(r.status===401){clear();render();throw Error('Autorização expirada. Reconecte sua conta.');}if(!r.ok){const e=Error('Transferência interrompida: HTTP '+r.status);e.retryable=r.status===408||r.status===429||r.status>=500;throw e;}return r;}
    async function heads(){const q="trashed = false and '"+folders.data.id+"' in parents and appProperties has { key='orbitaSnapshot' and value='academic-v1' }";const params=new URLSearchParams({q,fields:'nextPageToken,files(id,name,shared,size,createdTime,appProperties)',orderBy:'createdTime desc',pageSize:'100'});const all=[];do{const r=await(await req(api+'files?'+params)).json();all.push(...(r.files||[]));if(!r.nextPageToken)break;params.set('pageToken',r.nextPageToken);}while(true);return all;}
    try{
      for(const folder of [folders.root,folders.data]){const f=await(await req(api+'files/'+encodeURIComponent(folder.id)+'?fields=shared,trashed')).json();if(f.shared!==false||f.trashed)throw Error('Pasta indisponível ou compartilhada.');}
      const files=await heads(), latest=files[0];
      // Detect siblings even when a later version exists. Never choose a branch silently.
      const parents=new Set();for(const f of files){const parent=f.appProperties?.orbitaParent;if(parent){if(parents.has(parent))throw Error('Conflito: versões concorrentes no Drive. Preserve as cópias e resolva manualmente.');parents.add(parent);}}
      const local=await DB.metadataSnapshot(), hash=await digest(local);let base=null;try{base=JSON.parse((globalThis.Profile23?.local??localStorage).getItem(key));}catch{}
      let remote=null,rhash=null;
      if(latest){if(latest.shared!==false||!(Number(latest.size)>0&&Number(latest.size)<=20*1024*1024))throw Error('Cópia remota inválida ou compartilhada.');remote=await(await req(api+'files/'+encodeURIComponent(latest.id)+'?alt=media')).json();BackupManager.validate(remote);rhash=await digest(remote);}
      const remember=(id,h)=>(globalThis.Profile23?.local??localStorage).setItem(key,JSON.stringify({id,hash:h}));
      if(latest&&hash===rhash){remember(latest.id,hash);return setStatus('Dados acadêmicos em dia.',manual);}
      const sameRemote=base&&base.id===(latest?.id||null), sameLocal=base&&base.hash===hash;
      if(latest&&!sameRemote&&!sameLocal)throw Error('Conflito ou primeira conexão com dados diferentes. Baixe as cópias e compare antes de restaurar.');
      if(latest&&!sameRemote&&sameLocal){
        const automatic=!manual&&auto&&autoRoot===folders.root.id;
        if(mode!=='pull'&&!automatic)return setStatus('Nova versão remota disponível. Use Aplicar versão remota.',manual);
        const editing=()=>document.getElementById('genericModal')?.classList.contains('active')||BackupManager.restoring||document.activeElement?.matches('input, textarea, select, [contenteditable=true]');
        if(automatic&&editing())return setStatus('Versão remota disponível. Aguardando finalizar a edição.',false);
        if(!automatic&&!confirm('Aplicar versão remota? Guarde um ZIP antes. PDFs locais serão preservados; PDFs sem cadastro serão preservados na área de arquivos desvinculados.'))return;
        const rechecked=await heads();if(rechecked[0]?.id!==latest.id)throw Error('Drive mudou durante a operação. Tente novamente.');
        const expected=normalized(local), ids=new Set(remote.books.map(b=>b.id));
        if(!active())throw Error('Sessão encerrada.');
        const warnings=await applyAcademicRemote(remote,expected,()=>{
          if(!active()) throw Error('Sessão Google encerrada durante a aplicação.');
          if(automatic&&(!auto||autoRoot!==folders.root.id)) throw Error('Sincronização automática desativada.');
          if(automatic&&editing()) throw Error('Edição em andamento; aplicação adiada.');
        });
        remember(latest.id,rhash);await State.reloadAll();App.renderCurrentView();return setStatus(warnings.length?'Versão remota aplicada. Avisos preexistentes: '+warnings.length+'. Consulte a integridade dos dados.':'Versão remota aplicada.',manual);
      }
      if(mode==='pull')return setStatus('Não há versão remota segura para aplicar.',manual);
      if(!latest&&!base&&!manual)return setStatus('Primeiro envio exige Sincronizar agora.',false);
      if(!latest&&base&&base.id)throw Error('Histórico remoto ausente. Envio automático bloqueado.');
      if(!manual&&(!auto||autoRoot!==folders.root.id))return;
      if(manual&&!confirm('Enviar nova versão acadêmica ao Drive?'))return;
      const data=BackupManager.metadata(local);BackupManager.validate(data);Integrity.assertUpload(data);for(const m of data.meta)delete m.gDriveSyncEnabled;
      if(new Blob([JSON.stringify(data)]).size>20*1024*1024)throw Error('Cópia acima de 20 MB.');
      const again=await heads();if((again[0]?.id||null)!==(latest?.id||null))throw Error('Drive mudou durante a operação. Tente novamente.');
      const boundary='orbita_'+crypto.randomUUID(),metadata={name:'orbita-dados-'+new Date().toISOString().replace(/[:.]/g,'-')+'.json',mimeType:'application/json',parents:[folders.data.id],appProperties:{orbitaSnapshot:'academic-v1',orbitaParent:latest?.id||'initial'}};
      const body=new Blob(['--'+boundary+'\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n',JSON.stringify(metadata),'\r\n--'+boundary+'\r\nContent-Type: application/json\r\n\r\n',JSON.stringify(data),'\r\n--'+boundary+'--\r\n']);
      if(!manual&&(!auto||autoRoot!==folders.root.id))return;
      const f=await(await req('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,shared',{method:'POST',headers:{'Content-Type':'multipart/related; boundary='+boundary},body})).json();if(!f.id||f.shared!==false)throw Error('Envio não confirmado.');remember(f.id,hash);setStatus('Nova versão enviada.',manual);
    }catch(e){
      if(session!==generation)return;
      // Keep user consent on errors. Every retry rechecks the remote head and privacy.
      failures++;retryAt=Date.now()+Math.min(120000,5000*2**Math.min(failures-1,5));
      const detail=e?.message||e?.name||'Erro desconhecido';
      setStatus((!connected()?'Reconecte sua conta. ':!navigator.onLine?'Sem internet. ':'Sincronização pausada. ')+detail+' Dados locais preservados.'+(auto?' Nova verificação automática quando possível.':''),manual);
    }finally{syncBusy=false;}
  }
  const tick=()=>{if(auto&&connected()&&storage&&autoRoot===storage.root.id&&!syncBusy&&!storageBusy&&!BackupManager.restoring&&!BackupManager.resetting&&document.visibilityState==='visible'&&navigator.onLine&&Date.now()>=retryAt)reconcile('check',false);};
  setInterval(tick,15000);
  const retryVisible=()=>{if(document.visibilityState!=='visible')return;if(token&&!connected()){clear();render();return;}tick();};
  const retryOnline=()=>{retryAt=0;retryVisible();};
  window.addEventListener('online',retryOnline);
  window.addEventListener('offline',()=>{if(auto)setStatus('Sem internet. Sincronização automática aguardando conexão; dados locais preservados.',false);});
  window.addEventListener('pageshow',retryVisible);
  window.addEventListener('focus',retryVisible);
  document.addEventListener('visibilitychange',retryVisible);
  return {applyAcademicRemote, normalized, diagnostics, connected, connect, disconnect, prepareStorage, sync, pdf, reconcile, toggleAuto, get auto(){return auto;}, get syncStatus(){return syncStatus;}, get syncBusy(){return syncBusy;}, get storage(){return storage;}, get storageBusy(){return storageBusy;}, get busy(){return busy;}};
})();
