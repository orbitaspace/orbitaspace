    const UI = {
      toggleNavigation() {
        if (matchMedia('(min-width: 961px)').matches) {
          const collapsed = document.body.classList.toggle('nav-collapsed');
          try { localStorage.setItem('orbita_nav_collapsed', String(collapsed)); } catch (_) {}
          this.syncNavigation();
        } else this.toggleSidebar(!document.getElementById('sidebar').classList.contains('open'));
      },
      syncNavigation() {
        const desktop = matchMedia('(min-width: 961px)').matches;
        const sb = document.getElementById('sidebar');
        const open = sb.classList.contains('open');
        const expanded = desktop ? !document.body.classList.contains('nav-collapsed') : open;
        document.getElementById('navToggle').setAttribute('aria-expanded', String(expanded));
        document.getElementById('navMore').setAttribute('aria-expanded', String(open && !desktop));
        sb.inert = !desktop && !open;
        document.querySelector('.main-wrapper').inert = !desktop && open;
        document.querySelector('.adaptive-nav').inert = !desktop && open;
        document.querySelectorAll('.nav-item[data-view]').forEach(btn => {
          const active = btn.dataset.view === State.currentView;
          btn.classList.toggle('active', active);
          if (active) btn.setAttribute('aria-current','page'); else btn.removeAttribute('aria-current');
        });
        document.getElementById('navMore').classList.toggle('active', !['dashboard','contents','planner','library'].includes(State.currentView));
      },
      initNavigation() {
        try { document.body.classList.toggle('nav-collapsed',localStorage.getItem('orbita_nav_collapsed')==='true'); } catch (_) {}
        const mq = matchMedia('(min-width: 961px)');
        mq.addEventListener('change',()=>this.toggleSidebar(false));
        document.addEventListener('keydown',e=>{if(e.key==='Escape' && document.getElementById('sidebar').classList.contains('open'))this.toggleSidebar(false);});
        this.syncNavigation();
      },
      toggleSidebar(open) {
        const sb = document.getElementById('sidebar');
        const bd = document.getElementById('drawerBackdrop');
        const wasOpen = sb.classList.contains('open');
        open = !!open && !matchMedia('(min-width: 961px)').matches;
        if(open && !wasOpen) this.navReturnFocus = document.activeElement;
        sb.classList.toggle('open',open);
        bd.classList.toggle('open',open);
        this.syncNavigation();
        if(open && !wasOpen) sb.querySelector('button').focus();
        if(!open && wasOpen && this.navReturnFocus?.getClientRects().length) this.navReturnFocus.focus();
      },

      toast(message, type = 'info') {
        const container = document.getElementById('toastContainer');
        const el = document.createElement('div');
        el.className = `toast ${type}`;
        el.innerHTML = `<span>${Utils.escapeHTML(message)}</span><button onclick="this.parentElement.remove()" style="font-weight:700;">✕</button>`;
        container.appendChild(el);
        setTimeout(() => {
          if (el.parentElement) el.remove();
        }, 4200);
      },

      openModal({ title, bodyHTML, footerHTML = '', xl = false }) {
        const overlay = document.getElementById('genericModal');
        if(document.getElementById('genericModalBox').classList.contains('pdf-reader-modal')) PDFReader.close();
        const box = document.getElementById('genericModalBox');
        document.getElementById('modalTitle').textContent = title;
        document.getElementById('modalBody').innerHTML = bodyHTML;
        document.getElementById('modalFooter').innerHTML = footerHTML;
        box.classList.remove('pdf-reader-modal');
        box.classList.toggle('modal-xl', !!xl);
        overlay.classList.add('active');
      },

      closeModal() {
        const overlay = document.getElementById('genericModal');
        overlay.classList.remove('active');
        document.getElementById('modalBody').innerHTML = '';
        document.getElementById('modalFooter').innerHTML = '';
        PDFReader.close();
        document.getElementById('genericModalBox').classList.remove('pdf-reader-modal');
      },

      syncHeaderAndBadges() {
        if (State.config) {
          document.getElementById('navInstName').textContent = State.config.institution || 'UNIVERSIDADE';
          document.getElementById('navCourseName').textContent = State.config.courseName || 'Graduação';
        }

        const sel = document.getElementById('globalSemesterSelect');
        const currentVal = State.activeSemesterId;
        sel.innerHTML = `<option value="ALL">Todos os Semestres (${State.semesters.length})</option>` +
          State.semesters.map(s => `<option value="${s.id}">${Utils.escapeHTML(s.name)}</option>`).join('');
        sel.value = currentVal;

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
