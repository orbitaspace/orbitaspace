// OAuth browser token model. No tokens are persisted or included in backups.
const GoogleDrive = (() => {
  const clientId = '599627562350-jd5mvd3v9v19oddepgdklajipebvabaj.apps.googleusercontent.com';
  const scope = 'https://www.googleapis.com/auth/drive.file';
  let storage = null, storageBusy = false;
  let token = null, expires = 0, busy = false, timer, generation = 0;
  const connected = () => !!token && Date.now() < expires;
  const render = () => { if (State.currentView === 'settings') App.renderCurrentView(); };
  const clear = () => { storage = null; storageBusy = false; token = null; expires = 0; clearTimeout(timer); };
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
            const result = await fetch('https://www.googleapis.com/drive/v3/about?fields=user(displayName)', {headers:{Authorization:'Bearer '+response.access_token},cache:'no-store',signal:AbortSignal.timeout(15000)});
            if (attempt !== generation) return;
            if (!result.ok) return finish('Google Drive não confirmou o acesso (HTTP '+result.status+').');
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
    ++generation; const old = token; clear(); busy = false; render();
    if (!old) return;
    try { window.google.accounts.oauth2.revoke(old, response => UI.toast(response?.successful ? 'Acesso Google revogado.' : 'Sessão local encerrada. Revogue o acesso nas configurações da conta Google se necessário.', response?.successful?'success':'warning')); }
    catch { UI.toast('Sessão local encerrada. Revogação remota não confirmada.','warning'); }
  }
  // Only app-created folders, identified by an app-specific marker. No sharing permissions are added.
  async function prepareStorage() {
    if (!connected() || storageBusy) return;
    const session = generation, access = token;
    storageBusy = true; storage = null; render();
    const active = () => session === generation && connected() && token === access;
    async function request(path, options = {}) {
      if (!active()) throw new Error('Sessão encerrada.');
      const response = await fetch('https://www.googleapis.com/drive/v3/' + path, {
        ...options, headers: {Authorization: 'Bearer ' + access, ...(options.headers || {})},
        cache: 'no-store', signal: AbortSignal.timeout(20000)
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
      if (active()) { storage = {root,data,pdfs,backups}; UI.toast('Estrutura privada do Drive preparada. Nenhum dado acadêmico enviado.','success'); }
    } catch (err) { if (session === generation) UI.toast(err.message || 'Falha ao preparar armazenamento.','warning'); }
    finally { if (session === generation) { storageBusy = false; render(); } }
  }
  return {connected, connect, disconnect, prepareStorage, get storage(){return storage;}, get storageBusy(){return storageBusy;}, get busy(){return busy;}};
})();
