    // Diagnóstico local; não transmite dados nem solicita permissões automaticamente.
    const DeviceIntegration = (() => {
      const installed=()=>window.matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
      const summary=()=>`${navigator.onLine?'Rede disponível (indicador do navegador)':'Sem conexão de rede'} · ${installed()?'Modo instalado':'Modo navegador'}`;
      const canPersist=()=>typeof navigator.storage?.persist==='function';
      const canShare=()=>typeof navigator.share==='function'&&typeof navigator.canShare==='function';
      const show=text=>{const el=document.getElementById('deviceDetails');if(el)el.textContent=text;};
      const refresh=()=>{const el=document.getElementById('deviceStatus');if(el)el.textContent=summary();};
      async function inspect(){
        const lines=[summary()];
        try{const e=await navigator.storage?.estimate?.();lines.push(e&&Number.isFinite(e.usage)&&Number.isFinite(e.quota)?`Uso estimado da origem: ${(e.usage/1048576).toFixed(1)} MiB / ${(e.quota/1048576).toFixed(1)} MiB de cota estimada.`:'Estimativa de armazenamento indisponível.');}catch{lines.push('Não foi possível consultar a estimativa.');}
        try{const p=await navigator.storage?.persisted?.();lines.push(p===true?'Armazenamento persistente concedido.':p===false?'Armazenamento persistente não concedido.':'Persistência não informada pelo navegador.');}catch{lines.push('Persistência não pôde ser consultada.');}
        lines.push(typeof Notification==='undefined'?'Notificações nativas não disponíveis neste contexto.':`Permissão de notificações: ${{default:'não solicitada',granted:'concedida',denied:'negada'}[Notification.permission]||'desconhecida'}.`);
        lines.push('Lembretes internos disponíveis; entrega com aplicativo fechado não garantida. Mantenha backups externos; persistência não substitui backup.');show(lines.join('\n'));
      }
      async function persist(){try{if(!canPersist())return;const ok=await navigator.storage.persist();show(ok?'Persistência concedida. Continue mantendo backups.':'Persistência não concedida pelo navegador. Nenhum dado alterado.');}catch{show('Não foi possível solicitar persistência. Nenhum dado alterado.');}}
      function share(){
        if(!canShare())return;
        UI.openModal({title:'Compartilhar arquivo',bodyHTML:'<p>Escolha um arquivo local. Confira o destino antes de compartilhar; backups podem conter dados pessoais.</p><input id="deviceShareFile" type="file" accept=".pdf,.json,.zip"><button class="btn btn-primary" onclick="DeviceIntegration.sendSelected()">Compartilhar selecionado</button>'});
      }
      async function sendSelected(){const file=document.getElementById('deviceShareFile')?.files?.[0];if(!file)return UI.toast('Selecione um arquivo.','warning');try{if(!navigator.canShare({files:[file]}))return UI.toast('Compartilhamento deste arquivo não suportado. Use o arquivo baixado.','warning');await navigator.share({files:[file]});UI.toast('Arquivo entregue ao compartilhamento do sistema.','success');}catch(e){if(e.name!=='AbortError')UI.toast('Não foi possível compartilhar. O arquivo original foi preservado.','warning');}}
      for(const event of ['online','offline','pageshow'])window.addEventListener(event,refresh);
      document.addEventListener('visibilitychange',refresh);
      return {summary,canPersist,canShare,inspect,persist,share,sendSelected};
    })();
    const App = {
      VIEW_TITLES: {
        dashboard: 'Painel Geral',
        station: 'Estação de estudos',
        flashcards: 'Flashcards',
        exercises: 'Central de exercícios',
        mastery: 'Central de domínio',
        knowledgeMap: 'Mapa de conhecimentos',
        profile: 'Meu Espaço',
        notifications: 'Notificações',
        curriculum: 'Grade & Semestres',
        learning: 'Central de aprendizagem',
        contentLearning: 'Central de conteúdos',
        planner: 'Agenda & Planejamento',
        contents: 'Conteúdos & Atividades',
        library: 'Biblioteca & PDFs',
        notebook: 'Caderno & Referências',
        grades: 'Notas & Avaliações',
        attendance: 'Frequência & Faltas',
        projects: 'Projetos & Pesquisas',
        tools: 'Ferramentas acadêmicas',
        research: 'Pesquisa & Laboratório',
        writing: 'Escrita científica',
        reports: 'Relatórios',
        automation: 'Automação acadêmica',
        settings: 'Privacidade, G. Drive & Backup'
      },

      async init() {
        ThemeManager.init();
        UI.initNavigation();
        UI.initMobileViewport();
        UI.enhanceControls(document);
        document.addEventListener("keydown",e=>UI.modalKey(e));
        Stopwatch.init();
        try {
          await DB.init();
          await State.reloadAll();
          StudyStation.init();
          Flashcards.init();
          Alerts.init();
          GlobalSearch.init();
          this.renderCurrentView();
        } catch (err) {
          console.error('Erro no IndexedDB:', err);
        }
      },

      navigate(viewKey) {
        if(viewKey!=='flashcards'&&typeof AdaptiveReview!=='undefined')AdaptiveReview.pause(Flashcards.session);
        State.currentView = viewKey;
        const profileButton=document.getElementById('profileAccess');
        if(viewKey==='profile')profileButton?.setAttribute('aria-current','page');else profileButton?.removeAttribute('aria-current');
        document.querySelectorAll('.nav-item').forEach(btn => {
          btn.classList.toggle('active', btn.dataset.view === viewKey);
        });
        document.getElementById('topbarTitle').textContent = this.VIEW_TITLES[viewKey] || 'órbita';
        UI.toggleSidebar(false);
        this.renderCurrentView();
      },

      changeActiveSemester(semId) {
        State.activeSemesterId = semId;
        localStorage.setItem('orbita_v2_active_sem', semId);
        UI.syncHeaderAndBadges();
        this.renderCurrentView();
      },

      renderCurrentView() {
        const container = document.getElementById('viewContainer');
        const renderer = Views[State.currentView] || Views.dashboard;
        container.dataset.module = State.currentView;
        container.classList.toggle("station-focus",State.currentView=== "station" && typeof StudyStation!=="undefined" && StudyStation.focus && !!StudyStation.draft);
        container.innerHTML = renderer();
        UI.enhanceControls(container);
        if(typeof Equations!=="undefined")Equations.renderText(container);
        if(typeof Alerts!=='undefined')Alerts.refresh();
        if(typeof MasteryAnalytics!=='undefined')void MasteryAnalytics.auto();
      }
    };

    window.addEventListener('DOMContentLoaded', () => App.init());
  