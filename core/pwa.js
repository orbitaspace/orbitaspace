const OrbitaPWA = (() => {
  let pending = null;
  let offlineReady = false;
  let offlineText = 'Verificando recursos…';
  let registration;
  let sequence = 0, offlineCheck=null, checkedWorker=null, checkedAt=0, retrying=null;
  const VERSION = '28.0';
  let updateText = 'Versão '+VERSION, checking = false, applying = false;
  function showUpdate(text) {
    updateText=text;
    const button=document.getElementById('updateStatus');
    if(button) button.textContent='Atualizações · '+text;
    const status=document.getElementById('orbUpdateDetail');
    if(status) status.textContent=text;
  }
  function ask(worker,type,timeout=15000) {
    return new Promise(resolve=>{
      if(!worker)return resolve(null);
      const channel=new MessageChannel();
      const finish=v=>{clearTimeout(timer);channel.port1.close();resolve(v);};
      const timer=setTimeout(()=>finish(null),timeout);
      channel.port1.onmessage=e=>finish(e.data);
      try{worker.postMessage({type},[channel.port2]);}catch{finish(null);}
    });
  }
  async function updateState() {
    if(!registration)return;
    if(registration.waiting) {
      const info=await ask(registration.waiting,'ORB_OFFLINE_STATUS');
      showUpdate(info?.ready?'Nova versão '+info.version+' preparada':'Atualização aguardando verificação');
    } else if(registration.installing) showUpdate('Preparando atualização…');
    else if(!checking&&!applying) showUpdate(navigator.onLine?'Versão '+VERSION:'Sem internet · '+VERSION);
  }
  async function checkUpdate() {
    if(checking||applying)return;
    if(!registration||!navigator.onLine){showUpdate('Conexão necessária para verificar');return;}
    checking=true;showUpdate('Verificando atualizações…');
    try{await registration.update();checking=false;await updateState();}
    catch{checking=false;showUpdate('Falha na verificação. Tente novamente.');}
  }
  function updateInfo() {
    UI.openModal({title:'Central de atualizações',bodyHTML:`<p>Versão desta interface: <strong>${VERSION}</strong></p><p id="orbUpdateDetail"></p><p>Novas versões são preparadas em cache separado. Você pode adiar a ativação mantendo esta janela aberta. Ao fechar todas as janelas da plataforma, o navegador pode ativar uma versão preparada automaticamente.</p><p>Finalize edições, leitura e backups antes de atualizar. Feche outras abas e aplicativos da Órbita Space neste navegador. Dados e PDFs locais não são removidos.</p><button class="btn btn-secondary" onclick="OrbitaPWA.checkUpdate()">Verificar atualizações</button> <button class="btn btn-primary" onclick="OrbitaPWA.applyUpdate()">Atualizar agora</button>`});
    showUpdate(updateText);updateState();
  }
  async function applyUpdate() {
    if(applying)return;
    const worker=registration?.waiting;
    if(!worker){showUpdate('Nenhuma atualização preparada');return;}
    if(BackupManager.restoring||BackupManager.exporting||BackupManager.resetting||(typeof Reliability28!=='undefined'&&Reliability28.busy)||(typeof Feedback28!=='undefined'&&Feedback28.busy)){showUpdate('Aguarde o backup ou a restauração');return;}
    if(GoogleDrive.syncBusy||GoogleDrive.storageBusy||GoogleDrive.busy){showUpdate('Aguarde a operação do Google Drive');return;}
    if(!confirm('Finalize edições, leitura, backups e transferências. Feche outras janelas da Órbita Space. Autoriza ativar a nova versão e recarregar?'))return;
    applying=true;showUpdate('Validando atualização…');
    const result=await ask(worker,'ORB_ACTIVATE_UPDATE',30000);
    if(!result?.accepted){applying=false;showUpdate(result?.reason==='clients'?'Feche as outras janelas da Órbita Space':'Atualização não autorizada ou cache incompleto');return;}
    showUpdate('Atualização autorizada. Aguardando ativação…');
    setTimeout(()=>{if(applying){applying=false;showUpdate('Ativação ainda não confirmada. Reabra quando for seguro.');}},20000);
  }
  navigator.serviceWorker?.addEventListener('controllerchange',()=>{
    if(applying){applying=false;location.reload();}
    else showUpdate('Nova versão ativa. Reabra quando for seguro.');
  });
  function watch(worker){if(!worker)return;worker.addEventListener('statechange',()=>{if(worker.state==='redundant')showUpdate('Preparação interrompida. Versão anterior preservada.');else updateState();});updateState();}

  function displayOffline() {
    const button=document.getElementById('offlineStatus');
    if(button) button.textContent=(navigator.onLine?'Online':'Sem internet')+' · '+offlineText;
  }
  function checkOffline(force=false) {
    const worker=navigator.serviceWorker?.controller;
    if(offlineCheck&&checkedWorker===worker&&!force)return offlineCheck;
    if(!force&&worker===checkedWorker&&Date.now()-checkedAt<30000)return Promise.resolve(offlineReady);
    checkedWorker=worker;const pending=performOfflineCheck().finally(()=>{if(offlineCheck===pending){offlineCheck=null;checkedAt=Date.now();}});offlineCheck=pending;return pending;
  }
  async function performOfflineCheck() {
    const seq=++sequence;
    const controller=navigator.serviceWorker?.controller;
    let ok=false;
    if(controller) {
      ok=await new Promise(resolve=>{
        const channel=new MessageChannel();
        const finish=value=>{clearTimeout(timer);channel.port1.close();resolve(value);};
        const timer=setTimeout(()=>finish(false),15000);
        channel.port1.onmessage=e=>finish(e.data?.version==='28.0'&&e.data.ready===true);
        try {controller.postMessage({type:'ORB_OFFLINE_STATUS'},[channel.port2]);} catch {finish(false);}
      });
    }
    if(seq!==sequence)return;
    offlineReady=ok;
    offlineText=ok?'Offline preparado':'Offline não preparado';
    displayOffline();return ok;
  }
  function retryOffline() {if(retrying)return retrying;retrying=performOfflineRetry().finally(()=>{retrying=null});return retrying;}
  async function performOfflineRetry() {
    offlineText='Preparando recursos…';displayOffline();
    try {if(registration && navigator.onLine) await registration.update();} catch(error){console.warn('Cache offline:',error);}
    await checkOffline(true);
    if(!offlineReady && navigator.onLine && navigator.serviceWorker?.controller) {
      const channel=new MessageChannel();
      await new Promise(resolve=>{
        const finish=()=>{clearTimeout(timer);channel.port1.close();resolve();};
        const timer=setTimeout(finish,60000);
        channel.port1.onmessage=finish;
        try{navigator.serviceWorker.controller.postMessage({type:'ORB_OFFLINE_REPAIR'},[channel.port2]);}catch{finish();}
      });
      await checkOffline(true);
    }
  }
  function offlineInfo() {
    UI.openModal({title:'Disponibilidade offline',bodyHTML:`<p><strong>${offlineText}</strong></p><p>Prepare os recursos com internet antes de sair. Quando estiver preparado, feche e reabra o aplicativo para testar sem internet.</p><p>Dados acadêmicos e PDFs locais permanecem no IndexedDB. O Google Drive exige conexão e autorização. O navegador pode liberar espaço e remover o cache.</p><p>Se a preparação falhar, mantenha a conexão, tente novamente e reabra o aplicativo.</p><button class="btn btn-secondary" onclick="OrbitaPWA.retryOffline()">Verificar / tentar novamente</button>`});
  }
  window.addEventListener('online',()=>{displayOffline();retryOffline();});
  window.addEventListener('offline',()=>{displayOffline();checkOffline();});
  window.addEventListener('pageshow',()=>checkOffline());
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkOffline();});
  navigator.serviceWorker?.addEventListener('controllerchange',()=>checkOffline(true));
  let registrationStatus = 'Verificando suporte…';
  const standalone = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const refresh = () => {
    const button = document.getElementById('pwaInstallButton');
    if (button) button.textContent = standalone() ? 'Aplicativo instalado' : 'Instalar aplicativo';
  };
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault(); pending = event; refresh();
  });
  window.addEventListener('appinstalled', () => { pending = null; refresh(); });
  async function install() {
    if (!standalone() && pending) {
      const prompt = pending; pending = null;
      try { await prompt.prompt(); await prompt.userChoice; refresh(); return; }
      catch (error) { console.warn('Instalação PWA:', error); }
    }
    UI.openModal({title:'Instalar Órbita Space',bodyHTML: `<p>${standalone() ? 'Você está utilizando o aplicativo em modo independente.' : 'Instale pelo menu do navegador, quando disponível.'}</p><p><strong>Windows:</strong> Chrome ou Edge → menu → Instalar aplicativo (ou ícone de instalação na barra de endereço).</p><p><strong>Android:</strong> Chrome → menu ⋮ → Instalar aplicativo ou Adicionar à tela inicial.</p><p><strong>iPhone/iPad:</strong> Safari → Compartilhar → Adicionar à Tela de Início. Ative Abrir como app, se disponível.</p><p>O armazenamento pode ser separado do navegador, especialmente no iOS. Confira seus dados antes de importar backups ou sincronizar.</p><p>Service Worker: ${registrationStatus}. Consulte o indicador de disponibilidade offline em Configurações.</p>`});
  }
  if (window.isSecureContext && 'serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js', {scope:'./'}).then(reg => { registration=reg; registrationStatus = 'registrado'; checkOffline(); watch(reg.installing); updateState(); reg.addEventListener('updatefound',()=>watch(reg.installing)); }).catch(error => { registrationStatus = 'falha no registro'; console.warn('Service Worker:',error); });
  } else registrationStatus = 'indisponível neste contexto';
  refresh();
  displayOffline();
  return {syncControls(){displayOffline();showUpdate(updateText);refresh();},install,offlineInfo,retryOffline,updateInfo,checkUpdate,applyUpdate,get updateWaiting(){return !!registration?.waiting;},get offlineReady(){return offlineReady;}};
})();
