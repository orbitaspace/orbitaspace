const OrbitaPWA = (() => {
  let pending = null;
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
    UI.openModal({title:'Instalar Órbita Space',bodyHTML: `<p>${standalone() ? 'Você está utilizando o aplicativo em modo independente.' : 'Instale pelo menu do navegador, quando disponível.'}</p><p><strong>Windows:</strong> Chrome ou Edge → menu → Instalar aplicativo (ou ícone de instalação na barra de endereço).</p><p><strong>Android:</strong> Chrome → menu ⋮ → Instalar aplicativo ou Adicionar à tela inicial.</p><p><strong>iPhone/iPad:</strong> Safari → Compartilhar → Adicionar à Tela de Início. Ative Abrir como app, se disponível.</p><p>O armazenamento pode ser separado do navegador, especialmente no iOS. Confira seus dados antes de importar backups ou sincronizar.</p><p>Service Worker: ${registrationStatus}. A abertura offline será implementada na Fase 04.2.</p>`});
  }
  if (window.isSecureContext && 'serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js', {scope:'./'}).then(() => { registrationStatus = 'registrado'; }).catch(error => { registrationStatus = 'falha no registro'; console.warn('Service Worker:',error); });
  } else registrationStatus = 'indisponível neste contexto';
  refresh();
  return {install};
})();
