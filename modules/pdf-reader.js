    const PDFReader = {
      pdfDoc: null,
      currentBook: null,
      pageNum: 1,
      scale: 1.25,
      currentObjectUrl: null,
      generation: 0,
      renderTask: null,
      fitWidth: true,
      observer: null,
      close() {
        this.generation++;
        this.observer?.disconnect(); this.observer=null;
        this.renderTask?.cancel(); this.renderTask=null;
        if(this.pdfDoc) { Promise.resolve(this.pdfDoc.destroy()).catch(()=>{}); this.pdfDoc=null; }
        if(this.currentObjectUrl) URL.revokeObjectURL(this.currentObjectUrl);
        this.currentObjectUrl=null; this.currentBook=null;
      },

      async openBook(bookId, overridePage = null) {
        const book = State.books.find(b => b.id === bookId);
        if (!book) {
          UI.toast('Livro não encontrado.', 'danger');
          return;
        }

        const blobRecord = await DB.get('bookBlobs', bookId);
        if (!blobRecord || !blobRecord.blob) {
          UI.toast('Este registro não possui arquivo PDF anexado. Edite o livro para anexar o PDF.', 'warning');
          return;
        }

        this.close();
        document.getElementById('genericModalBox').classList.remove('pdf-reader-modal');
        const generation = this.generation;
        this.fitWidth = true;
        this.currentBook = book;
        this.pageNum = overridePage || book.currentPage || 1;

        UI.openModal({
          title: `📖 ${book.title}`,
          xl: true,
          bodyHTML: `
            <div class="pdf-viewer-layout">
              <div class="pdf-toolbar">
                <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                  <button class="btn btn-secondary btn-sm" onclick="PDFReader.prevPage()">◀ Anterior</button>
                  <span style="font-size:0.85rem;font-weight:600;">
                    Página <input type="number" id="pdfPageInput" value="${this.pageNum}" min="1" style="width:62px;padding:4px 6px;border-radius:6px;border:1px solid var(--border-color);background:var(--bg-surface);" onchange="PDFReader.goToPage(this.value)" />
                    de <span id="pdfTotalPages">${book.totalPages || '?'}</span>
                  </span>
                  <button class="btn btn-secondary btn-sm" onclick="PDFReader.nextPage()">Próxima ▶</button>
                </div>

                <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                  <button class="btn btn-secondary btn-sm" onclick="PDFReader.changeZoom(-0.2)">🔍−</button>
                  <button class="btn btn-secondary btn-sm" onclick="PDFReader.changeZoom(0.2)">🔍+</button>
                  <button class="btn btn-secondary btn-sm" onclick="PDFReader.fitPage()">Ajustar largura</button>
                  <button class="btn btn-primary btn-sm" onclick="PDFReader.addBookmark()">🔖 Marcar Página</button>
                </div>
              </div>

              <div id="pdfBookmarksBar" style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;"></div>

              <div class="pdf-canvas-container" id="pdfRenderArea">
                <canvas id="pdfCanvas"></canvas>
              </div>
            </div>
          `,
          footerHTML: `<button class="btn btn-secondary" onclick="UI.closeModal()">Fechar Leitor</button>`
        });

        document.getElementById('genericModalBox').classList.add('pdf-reader-modal');
        this.renderBookmarksBar();

        if (typeof pdfjsLib !== 'undefined') {
          try {
            pdfjsLib.GlobalWorkerOptions.workerSrc = (typeof OrbitaPWA !== 'undefined' && OrbitaPWA.offlineReady) ? new URL('assets/vendor/pdf.worker.offline.js',document.baseURI).href : 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
            const arrayBuffer = await blobRecord.blob.arrayBuffer();
            const doc = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
            if(generation!==this.generation) { await doc.destroy(); return; }
            this.pdfDoc = doc;
            document.getElementById('pdfTotalPages').textContent = this.pdfDoc.numPages;
            book.totalPages = this.pdfDoc.numPages;
            await this.renderPage(this.pageNum);
            if(generation!==this.generation) return;
            if(typeof ResizeObserver!=='undefined') {
              let width=0;
              this.observer=new ResizeObserver(entries=>{const w=entries[0].contentRect.width;if(Math.abs(w-width)>2){width=w;if(this.fitWidth&&this.pdfDoc)this.renderPage(this.pageNum,false);}});
              this.observer.observe(document.getElementById('pdfRenderArea'));
            }
            return;
          } catch (err) {
            console.warn('Fallback iframe:', err);
          }
        }

        if(generation!==this.generation) return;
        this.currentObjectUrl = URL.createObjectURL(blobRecord.blob);
        const area = document.getElementById('pdfRenderArea');
        area.style.padding = '0';
        area.innerHTML = `<iframe src="${this.currentObjectUrl}#page=${this.pageNum}" title="Documento PDF" style="width:100%;height:100%;min-height:180px;border:none;border-radius:8px;"></iframe>`;
      },

      async renderPage(num, persist = true) {
        if (!this.pdfDoc) return;
        const doc=this.pdfDoc, generation=this.generation;
        const serial=this.renderSerial=(this.renderSerial||0)+1;
        const clamped = Math.max(1, Math.min(num, doc.numPages));
        this.pageNum = clamped;
        const input = document.getElementById('pdfPageInput');
        if (input) input.value = clamped;
        const previous=this.renderTask;
        if(previous){previous.cancel();try{await previous.promise;}catch(e){}}
        try {
          const page=await doc.getPage(clamped);
          if(generation!==this.generation||serial!==this.renderSerial)return;
          const canvas=document.getElementById('pdfCanvas'), area=document.getElementById('pdfRenderArea');
          if(!canvas||!area)return;
          const base=page.getViewport({scale:1});
          if(this.fitWidth)this.scale=Math.max(.1,Math.min(2.8,(area.clientWidth-24)/base.width));
          const viewport=page.getViewport({scale:this.scale});
          const ratio=Math.min(window.devicePixelRatio||1,2,Math.sqrt(12000000/(viewport.width*viewport.height)));
          canvas.width=Math.ceil(viewport.width*ratio);canvas.height=Math.ceil(viewport.height*ratio);
          canvas.style.width=viewport.width+'px';canvas.style.height=viewport.height+'px';
          const task=doc===this.pdfDoc?page.render({canvasContext:canvas.getContext('2d'),viewport,transform:[ratio,0,0,ratio,0,0]}):null;
          if(!task)return;this.renderTask=task;await task.promise;
          if(generation===this.generation&&serial===this.renderSerial&&persist)await this.persistReadingProgress(clamped,doc.numPages);
        } catch(e){if(e.name!=='RenderingCancelledException'&&generation===this.generation)UI.toast('Não foi possível renderizar a página.','warning');}
      },

      fitPage(){this.fitWidth=true;return this.renderPage(this.pageNum,false);},

      async persistReadingProgress(page, total) {
        if (!this.currentBook) return;
        this.currentBook.currentPage = page;
        if (total) this.currentBook.totalPages = total;
        this.currentBook.updatedAt = new Date().toISOString();
        await DB.put('books', this.currentBook);
        await State.reloadAll();
      },

      prevPage() {
        if (this.pageNum <= 1) return;
        this.renderPage(this.pageNum - 1);
      },

      nextPage() {
        if (this.pdfDoc && this.pageNum >= this.pdfDoc.numPages) return;
        this.renderPage(this.pageNum + 1);
      },

      goToPage(val) {
        const n = parseInt(val, 10);
        if (!isNaN(n)) {
          if (this.pdfDoc) {
            this.renderPage(n);
          } else {
            if(!this.currentBook)return;
            this.pageNum=Math.max(1,Math.min(n,this.currentBook.totalPages||n));
            const frame=document.querySelector('#pdfRenderArea iframe');if(frame)frame.src=this.currentObjectUrl+'#page='+this.pageNum;
            this.persistReadingProgress(this.pageNum, this.currentBook.totalPages);
            UI.toast(`Progresso salvo na página ${n}.`, 'success');
          }
        }
      },

      changeZoom(delta) {
        this.fitWidth = false;
        this.scale = Math.max(0.2, Math.min(2.8, this.scale + delta));
        this.renderPage(this.pageNum,false);
      },

      renderBookmarksBar() {
        const bar = document.getElementById('pdfBookmarksBar');
        if (!bar || !this.currentBook) return;
        const bms = this.currentBook.bookmarks || [];
        if (bms.length === 0) {
          bar.innerHTML = `<span style="font-size:0.76rem;color:var(--text-muted);">Sem marcadores salvos.</span>`;
          return;
        }
        bar.innerHTML = `<span style="font-size:0.76rem;font-weight:600;color:var(--text-secondary);">Marcadores:</span>` +
          bms.map((bm, idx) => `
            <span class="badge badge-primary" style="cursor:pointer;" onclick="PDFReader.goToPage(${bm.page})">
              Pág. ${bm.page}${bm.label ? ': ' + Utils.escapeHTML(bm.label) : ''}
              <button onclick="event.stopPropagation();PDFReader.removeBookmark(${idx})" style="margin-left:4px;font-weight:700;">×</button>
            </span>
          `).join('');
      },

      async addBookmark() {
        if (!this.currentBook) return;
        const p = parseInt(document.getElementById('pdfPageInput')?.value || this.pageNum, 10);
        if (!this.currentBook.bookmarks) this.currentBook.bookmarks = [];
        if (!this.currentBook.bookmarks.some(b => b.page === p)) {
          this.currentBook.bookmarks.push({ page: p, label: `Pág. ${p}` });
          this.currentBook.bookmarks.sort((a, b) => a.page - b.page);
          await DB.put('books', this.currentBook);
          await State.reloadAll();
          this.renderBookmarksBar();
          UI.toast(`Página ${p} marcada!`, 'success');
        }
      },

      async removeBookmark(index) {
        if (!this.currentBook || !this.currentBook.bookmarks) return;
        this.currentBook.bookmarks.splice(index, 1);
        await DB.put('books', this.currentBook);
        await State.reloadAll();
        this.renderBookmarksBar();
      }
    };

    /* ==========================================================================
       MÓDULO 6: VIEWS DA APLICAÇÃO (10 MÓDULOS)
       ========================================================================== */
