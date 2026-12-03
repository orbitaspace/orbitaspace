const OrbitaPWA = (() => {
  let pending = null;
  let offlineReady = false;
  let offlineText = 'Verificando recursos…';
  let registration;
  let sequence = 0;
  function displayOffline() {
    const button=document.getElementById('offlineStatus');
    if(button) button.textContent=(navigator.onLine?'Online':'Sem internet')+' · '+offlineText;
  }
  async function checkOffline() {
    const seq=++sequence;
    const controller=navigator.serviceWorker?.controller;
    let ok=false;
    if(controller) {
      ok=await new Promise(resolve=>{
        const channel=new MessageChannel();
        const finish=value=>{clearTimeout(timer);channel.port1.close();resolve(value);};
        const timer=setTimeout(()=>finish(false),3000);
        channel.port1.onmessage=e=>finish(e.data?.version==='04.2'&&e.data.ready===true);
        try {controller.postMessage({type:'ORB_OFFLINE_STATUS'},[channel.port2]);} catch {finish(false);}
      });
    }
    if(seq!==sequence)return;
    offlineReady=ok;
    offlineText=ok?'Offline preparado':'Offline não preparado';
    displayOffline();
  }
  async function retryOffline() {
    offlineText='Preparando recursos…';displayOffline();
    try {if(registration && navigator.onLine) await registration.update();} catch(error){console.warn('Cache offline:',error);}
    await checkOffline();
    if(!offlineReady && navigator.onLine && navigator.serviceWorker?.controller) {
      const channel=new MessageChannel();
      await new Promise(resolve=>{
        const finish=()=>{clearTimeout(timer);channel.port1.close();resolve();};
        const timer=setTimeout(finish,30000);
        channel.port1.onmessage=finish;
        try{navigator.serviceWorker.controller.postMessage({type:'ORB_OFFLINE_REPAIR'},[channel.port2]);}catch{finish();}
      });
      await checkOffline();
    }
  }
  function offlineInfo() {
    UI.openModal({title:'Disponibilidade offline',bodyHTML:`<p><strong>${offlineText}</strong></p><p>Prepare os recursos com internet antes de sair. Quando estiver preparado, feche e reabra o aplicativo para testar sem internet.</p><p>Dados acadêmicos e PDFs locais permanecem no IndexedDB. O Google Drive exige conexão e autorização. O navegador pode liberar espaço e remover o cache.</p><p>Se a preparação falhar, mantenha a conexão, tente novamente e reabra o aplicativo.</p><button class="btn btn-secondary" onclick="OrbitaPWA.retryOffline()">Verificar / tentar novamente</button>`});
  }
  window.addEventListener('online',()=>{displayOffline();retryOffline();});
  window.addEventListener('offline',()=>{displayOffline();checkOffline();});
  window.addEventListener('pageshow',checkOffline);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkOffline();});
  navigator.serviceWorker?.addEventListener('controllerchange',checkOffline);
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
    UI.openModal({title:'Instalar Órbita Space',bodyHTML: `<p>${standalone() ? 'Você está utilizando o aplicativo em modo independente.' : 'Instale pelo menu do navegador, quando disponível.'}</p><p><strong>Windows:</strong> Chrome ou Edge → menu → Instalar aplicativo (ou ícone de instalação na barra de endereço).</p><p><strong>Android:</strong> Chrome → menu ⋮ → Instalar aplicativo ou Adicionar à tela inicial.</p><p><strong>iPhone/iPad:</strong> Safari → Compartilhar → Adicionar à Tela de Início. Ative Abrir como app, se disponível.</p><p>O armazenamento pode ser separado do navegador, especialmente no iOS. Confira seus dados antes de importar backups ou sincronizar.</p><p>Service Worker: ${registrationStatus}. Consulte o indicador de disponibilidade offline no menu lateral.</p>`});
  }
  if (window.isSecureContext && 'serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js', {scope:'./'}).then(reg => { registration=reg; registrationStatus = 'registrado'; checkOffline(); if(reg.installing) reg.installing.addEventListener('statechange',checkOffline); reg.addEventListener('updatefound',()=>reg.installing?.addEventListener('statechange',checkOffline)); }).catch(error => { registrationStatus = 'falha no registro'; console.warn('Service Worker:',error); });
  } else registrationStatus = 'indisponível neste contexto';
  refresh();
  displayOffline();
  return {install,offlineInfo,retryOffline,get offlineReady(){return offlineReady;}};
})();
