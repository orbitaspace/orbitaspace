    const BackupManager = {
      metadata(snapshot) {
        const { bookBlobs, ...data } = snapshot;
        return { exportedAt: new Date().toISOString(), schemaVersion: '2.2', ...data };
      },
      async buildMetadataPayload() { return this.metadata(await DB.snapshot()); },

      validate(data) {
        if (!data || data.schemaVersion !== '2.2') throw new Error('Versão de backup não suportada (esperada 2.2).');
        for (const name of DB.STORES.filter(n => n !== 'bookBlobs')) {
          if (!Array.isArray(data[name])) throw new Error('Coleção ausente: ' + name);
          const ids = new Set();
          for (const item of data[name]) {
            if (!item || typeof item !== 'object' || typeof item.id !== 'string' || !item.id || ids.has(item.id)) throw new Error('Registro inválido ou duplicado: ' + name);
            ids.add(item.id);
          }
        }
        if (!data.meta.some(m => m.id === 'course_config')) throw new Error('Configuração acadêmica ausente.');
      },

      inspect(data) {
        const issues = [];
        const ids = name => new Set(data[name].map(x => x.id));
        const sem = ids('semesters'), sub = ids('subjects'), books = ids('books'), blobs = ids('bookBlobs');
        const check = (ok, msg) => { if (!ok) issues.push(msg); };
        for (const x of data.subjects) check(sem.has(x.semesterId), 'Disciplina sem semestre: ' + x.id);
        for (const name of ['contents','grades','attendance','notes','projects']) for (const x of data[name]) {
          if (x.subjectId || ['contents','grades','attendance'].includes(name)) check(sub.has(x.subjectId), name + ': disciplina inválida em ' + x.id);
        }
        for (const x of data.contents) {
          for (const id of Array.isArray(x.bookIds) ? x.bookIds : []) check(books.has(id), 'Conteúdo com livro ausente: ' + x.id);
          if (x.topicId) check(data.subjects.some(s => s.id === x.subjectId && Array.isArray(s.topics) && s.topics.some(t => t.id === x.topicId)), 'Tópico ausente: ' + x.id);
        }
        for (const x of data.books) {
          if (x.hasBinary) check(blobs.has(x.id), 'PDF ausente: ' + x.title);
          for (const id of Array.isArray(x.semesterIds) ? x.semesterIds : x.semesterId ? [x.semesterId] : []) check(sem.has(id), 'Livro com semestre ausente: ' + x.id);
          for (const id of Array.isArray(x.subjectIds) ? x.subjectIds : x.subjectId ? [x.subjectId] : []) check(sub.has(id), 'Livro com disciplina ausente: ' + x.id);
        }
        for (const n of ['notes','projects']) for (const x of data[n]) for (const id of x.bookIds || []) check(books.has(id), n + ': livro ausente em ' + x.id);
        for (const x of data.books) { for (const id of x.contentIds || []) check(data.contents.some(c=>c.id===id), 'Livro com conteúdo ausente: '+x.id); for (const id of x.topicIds || []) check(data.subjects.some(s=>(s.topics||[]).some(t=>t.id===id)), 'Livro com tópico ausente: '+x.id); }
        for (const x of data.bookBlobs) if(x.detached!==true) check(books.has(x.id), 'PDF sem livro: ' + x.id);
        return issues;
      },

      triggerDownload(blob, filename) {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        if(typeof Alerts!=='undefined'&&Alerts.data){Alerts.data=Alerts.load();Alerts.data.backupAt=Date.now();Alerts.save();}
        setTimeout(() => URL.revokeObjectURL(url), 1500);
      },

      async exportJSON() {
        const data = await this.buildMetadataPayload();
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        this.triggerDownload(blob, `orbita-backup-${Utils.todayISO()}.json`);
        UI.toast('Backup JSON exportado!', 'success');
      },

      async exportZIP() {
        if (typeof JSZip === 'undefined') {
          UI.toast('JSZip indisponível. Exportando JSON...', 'warning');
          return this.exportJSON();
        }
        UI.toast('Compactando dados e PDFs em ZIP...', 'info');
        const zip = new JSZip();
        const snapshot = await DB.snapshot();
        const data = this.metadata(snapshot);
        zip.file('database.json', JSON.stringify(data, null, 2));

        const blobs = snapshot.bookBlobs.filter(x=>!DetachedPDFs.isDetached(x));
        const detached=snapshot.bookBlobs.filter(DetachedPDFs.isDetached);
        zip.file('detached.json',JSON.stringify(detached.map(({blob,...x})=>x)));
        for(const x of detached) zip.file(`detached/${x.id}.pdf`,x.blob);
        const pdfFolder = zip.folder('pdfs');
        for (const item of blobs) {
          if (item.blob) pdfFolder.file(`${item.id}.pdf`, item.blob);
        }

        const zipBlob = await zip.generateAsync({ type: 'blob' });
        this.triggerDownload(zipBlob, `orbita-completo-${Utils.todayISO()}.zip`);
        UI.toast('Backup completo ZIP gerado com sucesso!', 'success');
      },

      async toggleGoogleDriveSync() {
        if (GoogleDrive.connected()) GoogleDrive.disconnect(); else GoogleDrive.connect();
      },

      async handleRestoreFile(event) {
        if (this.restoring) return;
        const file = event.target.files?.[0];
        if (!file) return;
        this.restoring = true;

        try {
          if (file.name.endsWith('.json')) {
            const text = await file.text();
            const parsed = JSON.parse(text);
            if (!await this.applyRestoredData(parsed, null)) return;
            UI.toast('Backup JSON restaurado com sucesso!', 'success');
          } else if (file.name.endsWith('.zip')) {
            if (typeof JSZip === 'undefined') return UI.toast('JSZip não carregado.', 'danger');
            const zip = await JSZip.loadAsync(file);
            const dbFile = zip.file('database.json');
            if (!dbFile) throw new Error('database.json não encontrado.');
            const parsed = JSON.parse(await dbFile.async('text'));
            if (!await this.applyRestoredData(parsed, zip)) return;
            UI.toast('Backup ZIP restaurado com sucesso!', 'success');
          } else {
            UI.toast('Formato inválido. Use .json ou .zip', 'warning');
          }
        } catch (err) {
          console.error(err);
          UI.toast('Erro ao restaurar: ' + err.message, 'danger');
        } finally {
          this.restoring = false;
          event.target.value = '';
        }
      },

      async applyRestoredData(data, zipInstance) {
        this.validate(data);
        const current = await DB.snapshot();
        const prepared = Object.fromEntries(DB.STORES.filter(n => n !== 'bookBlobs').map(n => [n, data[n]]));
        prepared.bookBlobs = [];
        for (const book of data.books) {
          if (zipInstance) {
            const entry = zipInstance.file(`pdfs/${book.id}.pdf`);
            if (entry) {
              const blob = await entry.async('blob');
              prepared.bookBlobs.push({ id: book.id, blob: new Blob([blob], {type:'application/pdf'}), fileName: `${book.title}.pdf` });
            } else if (book.hasBinary) throw new Error('ZIP incompleto: PDF ausente para ' + book.title);
          } else {
            const local = current.bookBlobs.find(x => x.id === book.id);
            if (local) prepared.bookBlobs.push(local);
          }
        }
        if(zipInstance){
          const manifest=zipInstance.file('detached.json');
          if(manifest){const rows=JSON.parse(await manifest.async('text'));if(!Array.isArray(rows))throw Error('Manifesto de PDFs desvinculados inválido.');const used=new Set([...prepared.books,...prepared.bookBlobs].map(x=>x.id));for(const x of rows){if(!x||x.detached!==true||typeof x.id!=='string'||!/^[a-zA-Z0-9_-]+$/.test(x.id)||used.has(x.id))throw Error('Registro desvinculado inválido ou duplicado.');const entry=zipInstance.file(`detached/${x.id}.pdf`);if(!entry)throw Error('ZIP incompleto: PDF desvinculado ausente.');used.add(x.id);prepared.bookBlobs.push({...x,blob:new Blob([await entry.async('blob')],{type:'application/pdf'})});}}
        }else{
          prepared.bookBlobs.push(...DetachedPDFs.partition(current,prepared.books).filter(DetachedPDFs.isDetached));
        }
        const localIds=new Set(prepared.bookBlobs.filter(x=>!DetachedPDFs.isDetached(x)).map(x=>x.id));
        prepared.books=prepared.books.map(b=>({...b,hasBinary:localIds.has(b.id),fileSize:prepared.bookBlobs.find(x=>x.id===b.id&&!DetachedPDFs.isDetached(x))?.blob.size||0}));
        const issues = this.inspect(prepared);
        const warning = issues.length ? '\nAvisos: ' + issues.length + '\n' + issues.slice(0,8).join('\n') : '';
        if (!confirm('Restaurar backup e substituir todos os dados atuais? Guarde antes um ZIP completo. ' + (zipInstance ? '' : 'JSON não inclui PDFs; PDFs locais sem cadastro correspondente serão preservados como desvinculados. ') + warning)) return false;
        await DB.replaceAll(prepared);
        await State.reloadAll();
        App.renderCurrentView();
        return true;
      },

      async runIntegrityCheck() {
        const box = document.getElementById('integrityReportBox');
        const issues = this.inspect(await DB.snapshot());
        if (issues.length === 0) {
          box.innerHTML = `<div style="padding:10px;border-radius:8px;background:var(--success-soft);color:var(--success);font-size:0.82rem;font-weight:600;">✅ Nenhum problema encontrado nas verificações atuais.</div>`;
        } else {
          box.innerHTML = `<div style="padding:10px;border-radius:8px;background:var(--warning-soft);color:var(--warning);font-size:0.82rem;"><strong>⚠️ ${issues.length} aviso(s):</strong><ul style="margin-left:18px;">${issues.map(i => `<li>${Utils.escapeHTML(i)}</li>`).join('')}</ul></div>`;
        }
      },

      confirmResetAll() {
        UI.openModal({
          title: '⚠️ Confirmar Reset Total',
          bodyHTML: `<p style="font-size:0.9rem;">Isso apagará todos os dados locais salvos neste navegador. Faça um backup antes.</p>`,
          footerHTML: `
            <button class="btn btn-secondary" onclick="UI.closeModal()">Cancelar</button>
            <button class="btn btn-danger" onclick="BackupManager.executeResetAll()">Apagar Tudo</button>
          `
        });
      },

      async executeResetAll() {
        await DB.replaceAll(Object.fromEntries(DB.STORES.map(n => [n, []])));
        await DB.runMigrations();
        State.activeSemesterId = 'ALL';
        localStorage.setItem('orbita_v2_active_sem', 'ALL');
        UI.closeModal();
        await State.reloadAll();
        App.renderCurrentView();
        UI.toast('Ambiente resetado.', 'info');
      }
    };

    /* ==========================================================================
       MÓDULO 9: ROTEADOR & INICIALIZAÇÃO
       ========================================================================== */
