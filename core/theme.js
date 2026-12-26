    const ThemeManager = {
      STORAGE_KEY: 'orbita_v2_theme',
      init() {
        let saved;try{saved=(globalThis.Profile23?.local??localStorage).getItem(this.STORAGE_KEY)}catch{}
        const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
        const theme = ['light','dark'].includes(saved)?saved:(prefersDark?'dark':'light');
        this.apply(theme);
      },
      apply(theme) {
        theme=theme==='dark'?'dark':'light';
        document.documentElement.setAttribute('data-theme', theme);
        try{(globalThis.Profile23?.local??localStorage).setItem(this.STORAGE_KEY, theme)}catch{}
        document.querySelector?.('meta[name="theme-color"]')?.setAttribute('content',theme==='dark'?'#080808':'#f5f6fc');
        document.querySelectorAll('[data-theme-choice]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.themeChoice === theme)));
        if(typeof Usability24!=='undefined')Usability24.onBaseTheme(theme);
      },
      toggle() {
        const current = document.documentElement.getAttribute('data-theme');
        this.apply(current === 'dark' ? 'light' : 'dark');
      }
    };

    /* ==========================================================================
       MÓDULO 2: INDEXEDDB (ARMAZENAMENTO LOCAL ISOLADO & SEGURO)
       ========================================================================== */
