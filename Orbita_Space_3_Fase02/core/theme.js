    const ThemeManager = {
      STORAGE_KEY: 'orbita_v2_theme',
      init() {
        const saved = localStorage.getItem(this.STORAGE_KEY);
        const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
        const theme = saved || (prefersDark ? 'dark' : 'light');
        this.apply(theme);
      },
      apply(theme) {
        document.documentElement.setAttribute('data-theme', theme);
        localStorage.setItem(this.STORAGE_KEY, theme);
        const icon = document.getElementById('themeIcon');
        if (icon) icon.textContent = theme === 'dark' ? '☀️' : '🌙';
      },
      toggle() {
        const current = document.documentElement.getAttribute('data-theme');
        this.apply(current === 'dark' ? 'light' : 'dark');
      }
    };

    /* ==========================================================================
       MÓDULO 2: INDEXEDDB (ARMAZENAMENTO LOCAL ISOLADO & SEGURO)
       ========================================================================== */
