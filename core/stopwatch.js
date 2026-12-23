    const Stopwatch = {
      STORAGE_KEY: 'orbita_v2_stopwatch',
      elapsedMs: 0,
      running: false,
      lastStartTimestamp: null,
      intervalId: null,

      init() {
        try {
          const raw = (globalThis.Profile23?.local??localStorage).getItem(this.STORAGE_KEY);
          if (raw) {
            const saved = JSON.parse(raw);
            this.elapsedMs = Math.max(0,Number(saved.elapsedMs)||0);
            // Recover only the last observed checkpoint; never infer elapsed while closed.
            if(saved.running&&Number.isFinite(saved.checkpointElapsedMs))this.elapsedMs=Math.max(this.elapsedMs,saved.checkpointElapsedMs);
            this.running = false;
            this.lastStartTimestamp = null;
            if(saved.running)this.save();
          }
        } catch (e) {
          console.warn('Erro ao restaurar cronômetro:', e);
        }

        if (this.running && this.lastStartTimestamp) {
          this.startTicker();
        }
        document.addEventListener('visibilitychange',()=>{
          if(document.hidden){this.save();this.stopTicker();}
          else {if(this.running)this.startTicker();this.render();}
        });
        this.render();
      },

      save() {
        (globalThis.Profile23?.local??localStorage).setItem(this.STORAGE_KEY, JSON.stringify({
          elapsedMs: this.elapsedMs,
          running: this.running,
          lastStartTimestamp: this.lastStartTimestamp,
          checkpointElapsedMs: this.getCurrentMs()
        }));
      },

      getCurrentMs() {
        if (this.running && this.lastStartTimestamp) {
          return this.elapsedMs + Math.max(0,Date.now() - this.lastStartTimestamp);
        }
        return this.elapsedMs;
      },

      formatTime(ms) {
        const totalSec = Math.floor(ms / 1000);
        const h = String(Math.floor(totalSec / 3600)).padStart(2, '0');
        const m = String(Math.floor((totalSec % 3600) / 60)).padStart(2, '0');
        const s = String(totalSec % 60).padStart(2, '0');
        return `${h}:${m}:${s}`;
      },

      startTicker() {
        if (this.intervalId) clearInterval(this.intervalId);
        if(document.hidden)return;
        this.intervalId = setInterval(() => {this.save();this.render();}, 1000);
      },

      stopTicker() {
        if (this.intervalId) {
          clearInterval(this.intervalId);
          this.intervalId = null;
        }
      },

      toggle() {
        if(typeof StudyStation!=='undefined'&&StudyStation.load())return StudyStation.toggle();
        if (this.running) {
          if (this.lastStartTimestamp) {
            this.elapsedMs += Math.max(0,Date.now() - this.lastStartTimestamp);
          }
          this.running = false;
          this.lastStartTimestamp = null;
          this.stopTicker();
          UI.toast('Cronômetro pausado.', 'info');
        } else {
          this.running = true;
          this.lastStartTimestamp = Date.now();
          this.startTicker();
          UI.toast('Cronômetro em execução!', 'success');
        }
        this.save();
        this.render();
      },

      reset() {
        if(typeof StudyStation!=='undefined'&&StudyStation.load())return App.navigate('station');
        this.running = false;
        this.elapsedMs = 0;
        this.lastStartTimestamp = null;
        this.stopTicker();
        this.save();
        this.render();
        UI.toast('Cronômetro zerado.', 'info');
      },

      render() {
        if(typeof StudyStation!=='undefined'&&StudyStation.load())return StudyStation.paint();
        const display = document.getElementById('swDisplay');
        const btn = document.getElementById('swToggleBtn');
        const pill = document.getElementById('globalStopwatchPill');
        if (!display || !btn || !pill) return;

        const value=this.formatTime(this.getCurrentMs());
        if(display.textContent!==value)display.textContent=value;
        if (this.running) {
          pill.classList.add('running');
          btn.textContent = '⏸';
          btn.title = 'Pausar Cronômetro';
        } else {
          pill.classList.remove('running');
          btn.textContent = '▶';
          btn.title = this.elapsedMs > 0 ? 'Despausar Cronômetro' : 'Iniciar Cronômetro';
        }
      }
    };

