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
      resizeTimer: null,
      openRequest: 0,
      loadingTask: null,
      readingMode: false,
      close() {
        if(typeof ReaderStudio!=='undefined')ReaderStudio.reset();
        this.generation++; this.openRequest++;
        clearTimeout(this.resizeTimer);
        if(this.loadingTask && !this.pdfDoc) Promise.resolve(this.loadingTask.destroy()).catch(()=>{});
        this.loadingTask=null;
        this.readingMode=false; this.pendingPage=null;
        document.getElementById("genericModalBox")?.classList.remove("pdf-reading-mode");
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

        const request=++this.openRequest;
        const blobRecord = await DB.get('bookBlobs', bookId);
        if(request!==this.openRequest)return;
        if (!blobRecord || !blobRecord.blob) {
          UI.toast('Este registro não possui arquivo PDF anexado. Edite o livro para anexar o PDF.', 'warning');
          return;
        }

        this.close();
        document.getElementById('genericModalBox').classList.remove('pdf-reader-modal','pdf-reading-mode');
        const generation = this.generation;
        this.fitWidth = true;
        this.currentBook = book;
        this.pageNum = Math.max(1,Math.floor(Number(overridePage || book.currentPage)||1));

        UI.openModal({
          title: `📖 ${book.title}`,
          xl: true,
          bodyHTML: `
            <div class="pdf-viewer-layout">
              <div class="pdf-toolbar">
                <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                  <button class="btn btn-secondary btn-sm" onclick="PDFReader.prevPage()">◀ Anterior</button>
                  <span style="font-size:0.85rem;font-weight:600;">
                    Página <input type="number" aria-label="Página do PDF" id="pdfPageInput" value="${this.pageNum}" min="1" style="width:62px;padding:4px 6px;border-radius:6px;border:1px solid var(--border-color);background:var(--bg-surface);" onchange="PDFReader.goToPage(this.value)" />
                    de <span id="pdfTotalPages">${Number(book.totalPages)||'?'}</span>
                  </span>
                  <button class="btn btn-secondary btn-sm" onclick="PDFReader.nextPage()">Próxima ▶</button>
                </div>

                <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                  <button class="btn btn-secondary btn-sm" aria-label="Reduzir ampliação" onclick="PDFReader.changeZoom(-0.2)">🔍−</button>
                  <button class="btn btn-secondary btn-sm" aria-label="Aumentar ampliação" onclick="PDFReader.changeZoom(0.2)">🔍+</button>
                  <button class="btn btn-secondary btn-sm" onclick="PDFReader.fitPage()">Ajustar largura</button>
                  <button class="btn btn-primary btn-sm" onclick="PDFReader.addBookmark()">🔖 Marcar Página</button>
                </div>
              </div>

              <button type="button" class="btn btn-secondary btn-sm pdf-reading-toggle" aria-pressed="false" onclick="PDFReader.toggleReadingMode(this)">Modo leitura</button>
              <div id="pdfStatus" role="status" class="pdf-status">Carregando documento…</div>
              <div id="pdfBookmarksBar" style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;"></div>

              <div class="pdf-studio-toolbar" id="pdfStudioToolbar"></div>
              <div class="pdf-studio-layout">
                <div class="pdf-canvas-container" id="pdfRenderArea">
                  <div id="pdfPageStage" class="pdf-page-stage"><canvas id="pdfCanvas"></canvas><div id="pdfMarksLayer" class="pdf-marks-layer"></div></div>
                </div>
                <aside id="pdfStudioPanel" class="pdf-studio-panel" hidden></aside>
              </div>
              <div class="m26-reader-pagination" role="group" aria-label="Navegação de páginas em modo leitura"><button type="button" class="btn btn-secondary" id="m26PdfPrev" onclick="PDFReader.prevPage()">‹ Anterior</button><span id="m26PdfPage" aria-live="polite">Página ${this.pageNum}</span><button type="button" class="btn btn-secondary" id="m26PdfNext" onclick="PDFReader.nextPage()">Próxima ›</button></div>
            </div>
          `,
          footerHTML: `<button class="btn btn-secondary" onclick="UI.requestCloseModal()">Fechar Leitor</button>`
        });

        document.getElementById('genericModalBox').classList.add('pdf-reader-modal');
        this.renderBookmarksBar();
        if(typeof ReaderStudio!=='undefined')ReaderStudio.mount();

        if (typeof pdfjsLib !== 'undefined') {
          try {
            pdfjsLib.GlobalWorkerOptions.workerSrc = (typeof OrbitaPWA !== 'undefined' && OrbitaPWA.offlineReady) ? new URL('assets/vendor/pdf.worker.offline.js',document.baseURI).href : new URL('assets/vendor/pdfjs-3.11.174/pdf.worker.min.js',document.baseURI).href;
            const arrayBuffer = await blobRecord.blob.arrayBuffer();
            if(generation!==this.generation)return;
            if(typeof ReaderStudio!=='undefined')await ReaderStudio.begin(book.id,arrayBuffer,generation);
            if(generation!==this.generation)return;
            const loading=pdfjsLib.getDocument({data:arrayBuffer,isEvalSupported:false}); this.loadingTask=loading;
            const doc=await loading.promise;
            if(generation!==this.generation) { await doc.destroy(); return; }
            this.pdfDoc = doc;
            document.getElementById('pdfTotalPages').textContent = this.pdfDoc.numPages;
            book.totalPages = this.pdfDoc.numPages;
            if(typeof ReaderStudio!=='undefined'&&ReaderStudio.compatible===false)this.pageNum=overridePage||1;
            await this.renderPage(this.pageNum);
            if(generation!==this.generation) return;
            if(typeof ResizeObserver!=='undefined') {
              let width=document.getElementById('pdfRenderArea').clientWidth;
              this.observer=new ResizeObserver(entries=>{const w=entries[0].contentRect.width;if(Math.abs(w-width)>2){width=w;clearTimeout(this.resizeTimer);this.resizeTimer=setTimeout(()=>{if(generation===this.generation&&this.fitWidth&&this.pdfDoc)this.renderPage(this.pageNum,false);},120);}});
              this.observer.observe(document.getElementById('pdfRenderArea'));
            }
            return;
          } catch (err) {
            console.warn('Fallback iframe:', err);
          }
        }

        if(generation!==this.generation) return;
        if(typeof ReaderStudio!=='undefined'&&!ReaderStudio.fingerprint){try{await ReaderStudio.begin(book.id,await blobRecord.blob.arrayBuffer(),generation)}catch{}}
        if(generation!==this.generation)return;
        this.setStatus("Visualizador nativo: controles de zoom dependem do navegador.");
        if(typeof ReaderStudio!=='undefined')ReaderStudio.nativeMode();
        for(const button of document.querySelectorAll(".pdf-toolbar button[onclick*=changeZoom], .pdf-toolbar button[onclick*=fitPage]"))button.disabled=true;
        this.currentObjectUrl = URL.createObjectURL(blobRecord.blob);
        const area = document.getElementById('pdfRenderArea');
        area.style.padding = '0';
        area.innerHTML = `<iframe src="${this.currentObjectUrl}#page=${this.pageNum}" title="Documento PDF" style="width:100%;height:100%;min-height:180px;border:none;border-radius:8px;"></iframe>`;
      },

      async renderPage(num, persist = true) {
        if (!this.pdfDoc) return;
        const doc=this.pdfDoc, generation=this.generation;
        const serial=this.renderSerial=(this.renderSerial||0)+1;
        const clamped = Math.max(1, Math.min(Math.floor(Number(num)||1), doc.numPages));
        this.setStatus("Carregando página…");
        this.pageNum = clamped;
        if(persist)this.pendingPage=clamped;
        const input = document.getElementById('pdfPageInput');
        if (input) input.value = clamped;
        if(typeof Mobile26!=='undefined')Mobile26.readerState();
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
          const stage=document.getElementById('pdfPageStage');if(stage){stage.style.width=viewport.width+'px';stage.style.height=viewport.height+'px';}
          const task=doc===this.pdfDoc?page.render({canvasContext:canvas.getContext('2d'),viewport,transform:[ratio,0,0,ratio,0,0]}):null;
          if(!task)return;this.renderTask=task;await task.promise;
          if(generation===this.generation&&serial===this.renderSerial){
            this.renderTask=null; this.setStatus(`Página ${clamped} de ${doc.numPages} · ${Math.round(this.scale*100)}%`);
            if(persist || this.pendingPage===clamped) {if(typeof ReaderStudio==='undefined'||ReaderStudio.compatible!==false)await this.persistReadingProgress(clamped,doc.numPages); if(this.pendingPage===clamped)this.pendingPage=null;}
            if(typeof ReaderStudio!=='undefined'&&generation===this.generation&&serial===this.renderSerial)ReaderStudio.onPage(clamped,generation,serial);
          }
        } catch(e){if(e.name!=='RenderingCancelledException'&&generation===this.generation&&serial===this.renderSerial)UI.toast('Não foi possível renderizar a página.','warning');}
      },

      setStatus(message){const el=document.getElementById("pdfStatus");if(el)el.textContent=message;},
      toggleReadingMode(button){this.readingMode=!this.readingMode;document.getElementById("genericModalBox").classList.toggle("pdf-reading-mode",this.readingMode);button.setAttribute("aria-pressed",String(this.readingMode));button.textContent=this.readingMode?"Mostrar controles":"Modo leitura";if(typeof Mobile26!=='undefined')Mobile26.readerState();},
      fitPage(){this.fitWidth=true;return this.renderPage(this.pageNum,false);},

      async persistReadingProgress(page, total) {
        if (!this.currentBook) return;
        const id=this.currentBook.id, expected=this.currentBook.pdfFingerprint||null;
        // Read and update in the same transaction: never recreate a remotely deleted book.
        const updated=await new Promise((resolve,reject)=>{
          const tx=DB.db.transaction('books','readwrite'), store=tx.objectStore('books');
          let result=null; const req=store.get(id);
          req.onsuccess=()=>{const book=req.result;if(!book||expected&&(book.pdfFingerprint||null)!==expected)return;
            if(book.currentPage===page&&(!total||book.totalPages===total))return;
            book.currentPage=page;if(total)book.totalPages=total;book.updatedAt=new Date().toISOString();
            store.put(book);result=book;};
          tx.oncomplete=()=>resolve(result);tx.onabort=()=>reject(tx.error||Error('Transação cancelada'));
        });
        if(updated){const index=State.books.findIndex(b=>b.id===id);if(index>=0)State.books[index]={...State.books[index],...updated};if(this.currentBook?.id===id)this.currentBook={...this.currentBook,...updated};}
      },

      prevPage() {
        if (this.pageNum <= 1) return;
        this.goToPage(this.pageNum - 1);
      },

      nextPage() {
        if (this.pdfDoc && this.pageNum >= this.pdfDoc.numPages) return;
        this.goToPage(this.pageNum + 1);
      },

      goToPage(val) {
        const n = parseInt(val, 10);
        if(typeof ReaderStudio!=='undefined'&&!isNaN(n)&&n!==this.pageNum&&!ReaderStudio.beforePage()){const input=document.getElementById('pdfPageInput');if(input)input.value=this.pageNum;return;}
        if (!isNaN(n)) {
          if (this.pdfDoc) {
            this.renderPage(n);
          } else {
            if(!this.currentBook)return;
            this.pageNum=Math.max(1,Math.min(n,this.currentBook.totalPages||n));
            if(typeof Mobile26!=='undefined')Mobile26.readerState();
            const frame=document.querySelector('#pdfRenderArea iframe');if(frame)frame.src=this.currentObjectUrl+'#page='+this.pageNum;
            if(typeof ReaderStudio==='undefined'||ReaderStudio.compatible!==false)this.persistReadingProgress(this.pageNum, this.currentBook.totalPages).catch(()=>UI.toast("Não foi possível salvar o progresso.","warning"));
            if(typeof ReaderStudio==='undefined'||ReaderStudio.compatible!==false)UI.toast(`Progresso salvo na página ${this.pageNum}.`, 'success');
          }
        }
      },

      changeZoom(delta) {
        if(!this.pdfDoc)return;
        this.fitWidth = false;
        this.scale = Math.max(0.2, Math.min(2.8, this.scale + delta));
        this.renderPage(this.pageNum,false);
      },

      renderBookmarksBar() {
        const bar = document.getElementById('pdfBookmarksBar');
        if (!bar || !this.currentBook) return;
        const bms = this.currentBook.bookmarks || [];
        if(typeof ReaderStudio!=='undefined'&&ReaderStudio.compatible===false){bar.textContent='Marcadores do cadastro ocultos: PDF local de outra versão.';return;}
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

      async changeBookmarks(change) {
        if(!this.currentBook)return;
        const id=this.currentBook.id,expected=this.currentBook.pdfFingerprint||null;
        const updated=await new Promise((resolve,reject)=>{
          const tx=DB.db.transaction('books','readwrite'),store=tx.objectStore('books');let result=null;
          const req=store.get(id);req.onsuccess=()=>{const book=req.result;if(!book||expected&&(book.pdfFingerprint||null)!==expected)return;
            const bookmarks=Array.isArray(book.bookmarks)?book.bookmarks:[];
            if(!change(bookmarks))return;book.bookmarks=bookmarks;book.updatedAt=new Date().toISOString();store.put(book);result=book;};
          tx.oncomplete=()=>resolve(result);tx.onabort=()=>reject(tx.error||Error('Transação cancelada'));
        });
        if(updated){const i=State.books.findIndex(b=>b.id===id);if(i>=0)State.books[i]={...State.books[i],...updated};if(this.currentBook?.id===id){this.currentBook={...this.currentBook,...updated};this.renderBookmarksBar();}}
        return updated;
      },
      async addBookmark() {
        if(typeof ReaderStudio!=='undefined'&&ReaderStudio.compatible===false)return UI.toast('O PDF é de outra versão.','warning');
        const p=this.pageNum;
        try{if(await this.changeBookmarks(bms=>{if(bms.some(b=>b.page===p))return false;bms.push({page:p,label:`Pág. ${p}`});bms.sort((a,b)=>a.page-b.page);return true;}))UI.toast(`Página ${p} marcada!`,'success');}catch(e){UI.toast('Não foi possível salvar o marcador.','warning');}
      },
      async removeBookmark(index) {
        const page=this.currentBook?.bookmarks?.[index]?.page;if(page==null)return;
        try{await this.changeBookmarks(bms=>{const i=bms.findIndex(b=>b.page===page);if(i<0)return false;bms.splice(i,1);return true;});}catch(e){UI.toast('Não foi possível remover o marcador.','warning');}
      }

    };

    /* ==========================================================================
       MÓDULO 6: VIEWS DA APLICAÇÃO (10 MÓDULOS)
       ========================================================================== */
