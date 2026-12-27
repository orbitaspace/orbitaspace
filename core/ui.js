    const UI = {
      desktopNavigation() {return typeof Mobile26!=='undefined'?Mobile26.isDesktop():matchMedia('(min-width: 961px)').matches;},
      toggleNavigation() {
        if (this.desktopNavigation()) {
          const collapsed = document.body.classList.toggle('nav-collapsed');
          try { (globalThis.Profile23?.local??localStorage).setItem('orbita_nav_collapsed', String(collapsed)); } catch (_) {}
          this.syncNavigation();
        } else this.toggleSidebar(!document.getElementById('sidebar').classList.contains('open'));
      },
      syncNavigation() {
        const desktop = this.desktopNavigation();
        const sb = document.getElementById('sidebar');
        const open = sb.classList.contains('open');
        const expanded = desktop ? !document.body.classList.contains('nav-collapsed') : open;
        document.getElementById('navToggle').setAttribute('aria-expanded', String(expanded));
        document.getElementById('navMore').setAttribute('aria-expanded', String(open && !desktop));
        sb.inert = !desktop && !open;
        document.querySelector('.main-wrapper').inert = !desktop && open;
        document.querySelector('.adaptive-nav').inert = (!desktop && open) || !!document.getElementById('genericModal')?.classList.contains('active');
        document.querySelectorAll('.nav-item[data-view]').forEach(btn => {
          const active = btn.dataset.view === State.currentView;
          btn.classList.toggle('active', active);
          if (active) btn.setAttribute('aria-current','page'); else btn.removeAttribute('aria-current');
        });
        document.getElementById('navMore').classList.toggle('active', !(typeof Mobile26!=='undefined'?Mobile26.shortcutViews():['dashboard','contents','planner','library']).includes(State.currentView));
        if(typeof Interface17!=='undefined')Interface17.sync(State.currentView);
      },
      initNavigation() {
        try { document.body.classList.toggle('nav-collapsed',(globalThis.Profile23?.local??localStorage).getItem('orbita_nav_collapsed')==='true'); } catch (_) {}
        const mq = matchMedia(typeof Mobile26!=='undefined'?Mobile26.desktopQuery:'(min-width: 961px)');
        mq.addEventListener('change',()=>this.toggleSidebar(false));
        document.addEventListener('keydown',e=>{if(!e.defaultPrevented && !e.isComposing && e.key==='Escape' && !document.getElementById('genericModal')?.classList.contains('active') && document.getElementById('sidebar').classList.contains('open'))this.toggleSidebar(false);});
        this.syncNavigation();
      },
      toggleSidebar(open) {
        const sb = document.getElementById('sidebar');
        const bd = document.getElementById('drawerBackdrop');
        const wasOpen = sb.classList.contains('open');
        open = !!open && !this.desktopNavigation();
        if(open && !wasOpen) this.navReturnFocus = document.activeElement;
        sb.classList.toggle('open',open);
        bd.classList.toggle('open',open);
        this.syncNavigation();
        if(open && !wasOpen) sb.querySelector('button').focus();
        if(!open && wasOpen && this.navReturnFocus?.getClientRects().length) this.navReturnFocus.focus();
      },

      // Adjust only form dialogs to the visible viewport; never intercept gestures.
      initMobileViewport() {
        const viewport = window.visualViewport;
        if (!viewport) return;
        let frame = 0;
        const update = () => {
          frame = 0;
          const overlay = document.getElementById('genericModal');
          const box = document.getElementById('genericModalBox');
          const field = document.activeElement;
          const editing = overlay?.classList.contains('active') && !box?.classList.contains('pdf-reader-modal') && overlay.contains(field) && field.matches('input:not([type=checkbox]):not([type=radio]):not([type=file]):not([type=button]):not([type=submit]),textarea,[contenteditable=true]');
          const use = matchMedia('(any-pointer: coarse)').matches && editing && Math.abs(viewport.scale - 1) < 0.02;
          if (use) {
            overlay.style.setProperty('--mobile-visible-height', `${Math.max(1, viewport.height)}px`);
            overlay.style.setProperty('--mobile-visible-top', `${viewport.offsetTop}px`);
            const body = document.getElementById('modalBody');
            if (body?.contains(field)) {
              const r = field.getBoundingClientRect(), b = body.getBoundingClientRect();
              if (r.bottom > b.bottom - 12) body.scrollTop += r.bottom - b.bottom + 12;
              else if (r.top < b.top + 12) body.scrollTop -= b.top + 12 - r.top;
            }
          } else {
            overlay?.style.removeProperty('--mobile-visible-height');
            overlay?.style.removeProperty('--mobile-visible-top');
          }
        };
        const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
        viewport.addEventListener('resize', schedule);
        viewport.addEventListener('scroll', schedule);
        document.addEventListener('focusin', schedule);
        document.addEventListener('focusout', schedule);
        window.addEventListener('resize', schedule);
        this.refreshMobileViewport = schedule;
      },
      enhanceControls(root) {
        if (!root) return;
        root.querySelectorAll('.form-group').forEach(group => {
          const label=group.querySelector('label.form-label'), field=group.querySelector('input[id],select[id],textarea[id]');
          if(label && field && !label.htmlFor) label.htmlFor=field.id;
          if(label && field?.required && !label.querySelector('.required-mark')) {
            const mark=document.createElement('span');mark.className='required-mark';mark.textContent='*';mark.setAttribute('aria-hidden','true');label.appendChild(mark);
          }
        });
        root.querySelectorAll('button[title],select[title],input[title]').forEach(el=>{if(!el.hasAttribute('aria-label') && !el.textContent.trim())el.setAttribute('aria-label',el.title);});
        if(typeof Interface17!=='undefined')Interface17.enhance(root);
        if(typeof Mobile26!=='undefined')Mobile26.enhanceTables(root);
      },
      modalFields() {
        return Array.from(document.querySelectorAll('#modalBody input,#modalBody textarea,#modalBody select')).filter(el=>!el.dataset?.uiFilter).map(el=>el.type==='file'?Array.from(el.files||[]).map(f=>f.name+':'+f.size):el.type==='checkbox'||el.type==='radio'?el.checked:el.value);
      },
      requestCloseModal() {
        if(typeof ReaderStudio!=='undefined'&&document.getElementById('genericModalBox').classList.contains('pdf-reader-modal')&&!ReaderStudio.beforeClose())return;
        if(!document.getElementById('genericModalBox').classList.contains('pdf-reader-modal') && this.modalBaseline!==JSON.stringify(this.modalFields()) && !confirm('Descartar as alterações não salvas?'))return;
        this.closeModal();
      },
      modalKey(e) {
        const overlay=document.getElementById('genericModal');if(!overlay?.classList.contains('active')||e.defaultPrevented||e.isComposing||document.querySelector?.('dialog[open]'))return;
        if(e.key==='Escape'){e.preventDefault();this.requestCloseModal();return;}
        if(e.key!=='Tab')return;
        const items=Array.from(overlay.querySelectorAll('button:not([disabled]),input:not([disabled]):not([type=hidden]),select:not([disabled]),textarea:not([disabled]),a[href],summary,[contenteditable=true],[tabindex="0"]')).filter(el=>el.getClientRects().length&&!el.closest('[inert],[hidden]')&&el.tabIndex>=0);
        if(!items.length)return;
        if(e.shiftKey && (document.activeElement===items[0]||!overlay.contains(document.activeElement))){e.preventDefault();items.at(-1).focus();}
        else if(!e.shiftKey && (document.activeElement===items.at(-1)||!overlay.contains(document.activeElement))){e.preventDefault();items[0].focus();}
      },
      toast(message, type = 'info') {
        const container = document.getElementById('toastContainer');
        const el = document.createElement('div');
        el.className = `toast ${type}`;
        el.innerHTML = `<span>${Utils.escapeHTML(message)}</span><button onclick="this.parentElement.remove()" aria-label="Dispensar mensagem" style="font-weight:700;">✕</button>`;
        container.appendChild(el);
        const duration=['warning','danger','error'].includes(type)?12000:7000;
        let timer;
        const pause=()=>clearTimeout(timer), resume=()=>{pause();if(!el.matches(':hover,:focus-within'))timer=setTimeout(()=>el.remove(),duration);};
        el.addEventListener('pointerenter',pause);el.addEventListener('pointerleave',resume);
        el.addEventListener('focusin',pause);el.addEventListener('focusout',()=>setTimeout(resume,0));
        resume();
      },

      openModal({ title, bodyHTML, footerHTML = '', xl = false }) {
        const overlay = document.getElementById('genericModal');
        if(document.getElementById('genericModalBox').classList.contains('pdf-reader-modal')) PDFReader.close();
        if(!overlay.classList.contains('active'))this.modalReturnFocus=document.activeElement;
        const box = document.getElementById('genericModalBox');
        document.getElementById('modalTitle').textContent = title;
        document.getElementById('modalBody').innerHTML = bodyHTML;
        document.getElementById('modalFooter').innerHTML = footerHTML;
        box.classList.remove('pdf-reader-modal');
        box.classList.toggle('modal-xl', !!xl);
        overlay.classList.add('active');
        overlay.setAttribute('aria-hidden','false');
        this.enhanceControls(overlay);
        this.modalBaseline=JSON.stringify(this.modalFields());
        document.querySelector('.app-shell')?.setAttribute('inert','');
        document.querySelector('.adaptive-nav')?.setAttribute('inert','');
        overlay.querySelector('.modal-header button')?.focus();
      },

      closeModal() {
        const wasReader=document.getElementById('genericModalBox').classList.contains('pdf-reader-modal');
        const overlay = document.getElementById('genericModal');
        overlay.classList.remove('active');
        overlay.style.removeProperty('--mobile-visible-height');
        overlay.style.removeProperty('--mobile-visible-top');
        overlay.setAttribute('aria-hidden','true');
        document.querySelector('.app-shell')?.removeAttribute('inert');
        this.syncNavigation();
        document.getElementById('modalBody').innerHTML = '';
        document.getElementById('modalFooter').innerHTML = '';
        PDFReader.close();
        document.getElementById('genericModalBox').classList.remove('pdf-reader-modal');
        if(wasReader&&typeof AcademicLibrary!=='undefined'&&['library','dashboard'].includes(State.currentView))App.renderCurrentView();
        if(this.modalReturnFocus?.isConnected&&this.modalReturnFocus.getClientRects().length)this.modalReturnFocus.focus({preventScroll:true});
        else document.getElementById('viewContainer')?.focus({preventScroll:true});
      },

      syncHeaderAndBadges() {
        if (State.config) {
          document.getElementById('navInstName').textContent = State.config.institution || 'UNIVERSIDADE';
          document.getElementById('navCourseName').textContent = State.config.courseName || 'Graduação';
        }

        const profileButton = document.getElementById('profileAccess');
        if(profileButton){
          document.getElementById('headerStudent').textContent = Views.studentName();
          document.getElementById('headerAvatar').innerHTML = Views.profileAvatar();
        }
        const sel = document.getElementById('globalSemesterSelect');
        const currentVal = State.activeSemesterId;
        sel.innerHTML = `<option value="ALL">Todos os Semestres (${State.semesters.length})</option>` +
          State.semesters.map(s => `<option value="${s.id}">${Utils.escapeHTML(s.name)}</option>`).join('');
        sel.value = currentVal;
        if(typeof Mobile26!=='undefined')Mobile26.syncContext();

        const today = Utils.todayISO();
        const dueReviews = State.contents.filter(c => c.nextReviewDate && c.nextReviewDate <= today).length;

        document.getElementById('badgeSubjects').textContent = State.getFilteredSubjects().length;
        document.getElementById('badgeReviews').textContent = dueReviews;
        document.getElementById('badgeBooks').textContent = State.books.length;
      },

      renderMultiBookCheckboxes(selectedIds = []) {
        if (State.books.length === 0) {
          return `<div style="font-size:0.8rem;color:var(--text-muted);padding:8px;">Nenhum livro na Biblioteca.</div>`;
        }
        return `<div class="multi-book-selector">` + State.books.filter(b=>!b.archived||selectedIds.includes(b.id)).map(b => {
          const checked = selectedIds.includes(b.id) ? 'checked' : '';
          return `
            <label class="book-check-item">
              <input type="checkbox" name="selectedBooks" value="${b.id}" ${checked} />
              <span><strong>${Utils.escapeHTML(b.title)}</strong> <small style="color:var(--text-muted);">(${Utils.escapeHTML(b.author || 'Autor N/D')})</small></span>
            </label>
          `;
        }).join('') + `</div>`;
      },

      getSelectedBookIdsFromModal() {
        const boxes = document.querySelectorAll('#modalBody input[name="selectedBooks"]:checked');
        return Array.from(boxes).map(cb => cb.value);
      },

      renderMultiCheckboxes(items, inputName, selectedIds = [], emptyMsg = 'Nenhum item.') {
        if (!items || items.length === 0) {
          return `<div style="font-size:0.8rem;color:var(--text-muted);padding:8px;">${Utils.escapeHTML(emptyMsg)}</div>`;
        }
        return `<div class="multi-book-selector">` + items.map(it => {
          const checked = selectedIds.includes(it.id) ? 'checked' : '';
          return `
            <label class="book-check-item">
              <input type="checkbox" name="${inputName}" value="${it.id}" ${checked} />
              <span>${it.htmlLabel}</span>
            </label>
          `;
        }).join('') + `</div>`;
      },

      getCheckedValuesFromModal(inputName) {
        const boxes = document.querySelectorAll(`#modalBody input[name="${inputName}"]:checked`);
        return Array.from(boxes).map(cb => cb.value);
      }
    };

    /* ==========================================================================
       MÓDULO 5: LEITOR DE PDF INTEGRADO (PDF.js + Marcadores)
       ========================================================================== */
