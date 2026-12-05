    const App = {
      VIEW_TITLES: {
        dashboard: 'Painel Geral',
        curriculum: 'Grade & Semestres',
        planner: 'Revisão & Semanal',
        contents: 'Conteúdos & Atividades',
        library: 'Biblioteca & PDFs',
        notebook: 'Caderno & Referências',
        grades: 'Notas & Avaliações',
        attendance: 'Frequência & Faltas',
        projects: 'Projetos & Pesquisas',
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
          this.renderCurrentView();
        } catch (err) {
          console.error('Erro no IndexedDB:', err);
        }
      },

      navigate(viewKey) {
        State.currentView = viewKey;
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
        container.innerHTML = renderer();
        UI.enhanceControls(container);
      }
    };

    window.addEventListener('DOMContentLoaded', () => App.init());
  