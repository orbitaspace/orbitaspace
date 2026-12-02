// OAuth browser token model. No tokens are persisted or included in backups.
const GoogleDrive = (() => {
  const clientId = '599627562350-jd5mvd3v9v19oddepgdklajipebvabaj.apps.googleusercontent.com';
  const scope = 'https://www.googleapis.com/auth/drive.file';
  let token = null, expires = 0, busy = false, timer, generation = 0;
  const connected = () => !!token && Date.now() < expires;
  const render = () => { if (State.currentView === 'settings') App.renderCurrentView(); };
  const clear = () => { token = null; expires = 0; clearTimeout(timer); };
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
  return {connected, connect, disconnect, get busy(){return busy;}};
})();
