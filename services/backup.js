    const BackupManager = {
      metadata(snapshot) {
        const { bookBlobs, ...data } = snapshot;
        return { exportedAt: new Date().toISOString(), schemaVersion: '2.2', ...data };
      },
      async buildMetadataPayload() { return this.metadata(await DB.metadataSnapshot()); },

      safeId(id) {
        // IDs are used in HTML controls and archive entry names; generated ordinary and encoded IDs remain valid.
        return typeof id==='string'&&id.length>0&&id.length<=4096&&!/[\x00-\x1f\x7f"'<>\\\/&]/.test(id)&&id!=='.'&&id!=='..';
      },
      validate(data) {
        if (!data || data.schemaVersion !== '2.2') throw new Error('Versão de backup não suportada (esperada 2.2).');
        for (const name of DB.STORES.filter(n => n !== 'bookBlobs')) {
          if (!Array.isArray(data[name])) throw new Error('Coleção ausente: ' + name);
          const ids = new Set();
          for (const item of data[name]) {
            if (!item || typeof item !== 'object' || !this.safeId(item.id) || ids.has(item.id)) throw new Error('Registro inválido ou duplicado: ' + name);
            ids.add(item.id);
          }
        }
        for(const subject of data.subjects){const ids=new Set();for(const topic of Array.isArray(subject.topics)?subject.topics:[]){if(!topic||!this.safeId(topic.id)||ids.has(topic.id))throw Error('Identificador de tópico inválido ou duplicado.');ids.add(topic.id)}}
        if (!data.meta.some(m => m.id === 'course_config')) throw new Error('Configuração acadêmica ausente.');
      },

      inspect(data) {
        const issues = [];
        const ids = name => new Set(data[name].map(x => x.id));
        const sem = ids('semesters'), sub = ids('subjects'), books = ids('books'), blobs = ids('bookBlobs'),contentIds=ids('contents');
        const topics=new Map(data.subjects.map(s=>[s.id,new Set((Array.isArray(s.topics)?s.topics:[]).map(t=>t.id))])),topicIds=new Set([...topics.values()].flatMap(x=>[...x]));
        const check = (ok, msg) => { if (!ok) issues.push(msg); };
        for (const x of data.subjects) check(sem.has(x.semesterId), 'Disciplina sem semestre: ' + x.id);
        for (const name of ['contents','grades','attendance','notes','projects']) for (const x of data[name]) {
          if (x.subjectId || ['contents','grades','attendance'].includes(name)) check(sub.has(x.subjectId), name + ': disciplina inválida em ' + x.id);
        }
        for (const x of data.contents) {
          for (const id of Array.isArray(x.bookIds) ? x.bookIds : []) check(books.has(id), 'Conteúdo com livro ausente: ' + x.id);
          if (x.topicId) check(topics.get(x.subjectId)?.has(x.topicId), 'Tópico ausente: ' + x.id);
        }
        for (const x of data.books) {
          if (x.hasBinary) check(blobs.has(x.id), 'PDF ausente: ' + x.title);
          for (const id of Array.isArray(x.semesterIds) ? x.semesterIds : x.semesterId ? [x.semesterId] : []) check(sem.has(id), 'Livro com semestre ausente: ' + x.id);
          for (const id of Array.isArray(x.subjectIds) ? x.subjectIds : x.subjectId ? [x.subjectId] : []) check(sub.has(id), 'Livro com disciplina ausente: ' + x.id);
        }
        for (const n of ['notes','projects']) for (const x of data[n]) for (const id of Array.isArray(x.bookIds)?x.bookIds:[]) check(books.has(id), n + ': livro ausente em ' + x.id);
        for (const x of data.books) { for (const id of Array.isArray(x.contentIds)?x.contentIds:[]) check(contentIds.has(id), 'Livro com conteúdo ausente: '+x.id); for (const id of Array.isArray(x.topicIds)?x.topicIds:[]) check(topicIds.has(id), 'Livro com tópico ausente: '+x.id); }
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
        setTimeout(() => URL.revokeObjectURL(url), 60000);
      },

      async exportJSON() {
        if(this.exporting||this.restoring||this.resetting)return UI.toast('Aguarde a operação atual de backup.','warning');
        this.exporting=true;
        try{
          const data=await this.buildMetadataPayload();
          const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});
          this.triggerDownload(blob,'orbita-backup-'+Utils.todayISO()+'.json');
          UI.toast('Backup JSON gerado. Confira o arquivo baixado.','success');
        }catch(e){UI.toast('Não foi possível gerar o backup: '+e.message,'danger')}finally{this.exporting=false}
      },

      // CRC32 over bounded slices: accidental corruption detection, not cryptographic authentication.
      async checksum(blob) {
        const table=this.crcTable||(this.crcTable=Uint32Array.from({length:256},(_,i)=>{let x=i;for(let n=0;n<8;n++)x=(x>>>1)^((x&1)?0xedb88320:0);return x>>>0}));
        let crc=0xffffffff;
        for(let i=0;i<blob.size;i+=1048576){const bytes=new Uint8Array(await blob.slice(i,i+1048576).arrayBuffer());for(const b of bytes)crc=(crc>>>8)^table[(crc^b)&255]}
        return ((crc^0xffffffff)>>>0).toString(16).padStart(8,'0');
      },
      async manifestEntry(path,blob){return {path,size:blob.size,crc32:await this.checksum(blob)}},
      async readManifest(zip){
        const file=zip.file('integrity.json');if(!file)return null;
        const m=JSON.parse(await file.async('text'));if(m?.format!=='orbita-backup-integrity-1'||!Array.isArray(m.entries))throw Error('Manifesto de integridade inválido.');
        const entries=new Map();
        for(const e of m.entries){
          if(!e||typeof e.path!=='string'||!(/^(database|detached)\.json$/.test(e.path)||/^(pdfs|detached)\/[^/]+\.pdf$/.test(e.path))||!Number.isSafeInteger(e.size)||e.size<0||typeof e.crc32!=='string'||!/^[a-f0-9]{8}$/.test(e.crc32)||entries.has(e.path))throw Error('Entrada inválida ou repetida no manifesto de integridade.');
          if(e.path.endsWith('.pdf')&&!this.safeId(e.path.split('/')[1].slice(0,-4)))throw Error('Identificador de PDF inválido no manifesto.');
          entries.set(e.path,e);
        }
        if(!entries.has('database.json'))throw Error('Manifesto sem database.json.');
        return {entries,checked:new Set()};
      },
      async verifiedEntry(zip,path,manifest){
        const file=zip.file(path);if(!file)throw Error('Arquivo ausente: '+path);
        const blob=await file.async('blob');
        if(manifest){const e=manifest.entries.get(path);if(!e||e.size!==blob.size||e.crc32!==await this.checksum(blob))throw Error('Integridade do ZIP não conferiu: '+path);manifest.checked.add(path)}
        return blob;
      },
      async exportZIP() {
        if(typeof JSZip==='undefined'){UI.toast('JSZip indisponível. Exportando JSON…','warning');return this.exportJSON()}
        if(this.exporting||this.restoring||this.resetting)return UI.toast('Aguarde a operação atual de backup.','warning');
        this.exporting=true;
        try{
          UI.toast('Preparando backup e conferindo os arquivos…','info');
          const zip=new JSZip(),snapshot=await DB.snapshot(),data=this.metadata(snapshot),entries=[];
          this.validate(data);
          const preserved=DetachedPDFs.partition(snapshot,snapshot.books),blobs=preserved.filter(x=>!DetachedPDFs.isDetached(x)),detached=preserved.filter(DetachedPDFs.isDetached),linked=new Set(blobs.filter(b=>b.blob instanceof Blob).map(b=>b.id));
          if(data.books.some(b=>b.hasBinary&&!linked.has(b.id)))throw Error('PDF marcado como local, mas não encontrado. Confira a integridade ou exporte JSON.');
          const add=async(path,blob)=>{if(!(blob instanceof Blob))throw Error('Arquivo binário indisponível: '+path);zip.file(path,blob);entries.push(await this.manifestEntry(path,blob))};
          await add('database.json',new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
          await add('detached.json',new Blob([JSON.stringify(detached.map(({blob,...x})=>x))],{type:'application/json'}));
          for(const x of detached){if(!this.safeId(x.id))throw Error('ID de PDF inválido.');await add('detached/'+x.id+'.pdf',x.blob)}
          for(const x of blobs){if(!this.safeId(x.id))throw Error('ID de PDF inválido.');if(x.blob)await add('pdfs/'+x.id+'.pdf',x.blob)}
          zip.file('integrity.json',JSON.stringify({format:'orbita-backup-integrity-1',entries},null,2));
          const output=await zip.generateAsync({type:'blob'});
          this.triggerDownload(output,'orbita-completo-'+Utils.todayISO()+'.zip');
          UI.toast('Backup ZIP gerado com manifesto de integridade. Confira o download.','success');
        }catch(e){UI.toast('Não foi possível gerar o ZIP: '+e.message,'danger')}finally{this.exporting=false}
      },

      async toggleGoogleDriveSync() {
        if (GoogleDrive.connected()) GoogleDrive.disconnect(); else GoogleDrive.connect();
      },

      async handleRestoreFile(event) {
        if(this.restoring||this.exporting||this.resetting||typeof GoogleDrive!=='undefined'&&(GoogleDrive.syncBusy||GoogleDrive.storageBusy||GoogleDrive.busy)){event.target.value='';return UI.toast('Aguarde a operação em andamento antes de restaurar.','warning');}
        const file = event.target.files?.[0];
        if (!file) return;
        this.restoring = true;

        try {
          if (file.name.toLowerCase().endsWith('.json')) {
            const text = await file.text();
            const parsed = JSON.parse(text);
            if (!await this.applyRestoredData(parsed, null)) return;
            UI.toast('Backup JSON restaurado com sucesso!', 'success');
          } else if (file.name.toLowerCase().endsWith('.zip')) {
            if (typeof JSZip === 'undefined') return UI.toast('JSZip não carregado.', 'danger');
            const zip = await JSZip.loadAsync(file);
            const manifest=await this.readManifest(zip);
            const parsed=JSON.parse(await (await this.verifiedEntry(zip,'database.json',manifest)).text());
            if (!await this.applyRestoredData(parsed,zip,manifest)) return;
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

      async prepareRestoredData(data, zipInstance, integrityManifest=null, current={bookBlobs:[]}) {
        this.validate(data);
        if(zipInstance&&!integrityManifest){integrityManifest=await this.readManifest(zipInstance);if(integrityManifest){
          const verified=JSON.parse(await (await this.verifiedEntry(zipInstance,'database.json',integrityManifest)).text());
          if(JSON.stringify(verified)!==JSON.stringify(data))throw Error('Os metadados não correspondem ao ZIP verificado.');
        }}
        const prepared = Object.fromEntries(DB.STORES.filter(n => n !== 'bookBlobs').map(n => [n, data[n]]));
        prepared.bookBlobs = [];
        for (const book of data.books) {
          if (zipInstance) {
            const entry = zipInstance.file(`pdfs/${book.id}.pdf`);
            if (entry) {
              const blob = await this.verifiedEntry(zipInstance,`pdfs/${book.id}.pdf`,integrityManifest);
              prepared.bookBlobs.push({ id: book.id, blob: new Blob([blob], {type:'application/pdf'}), fileName: `${book.title}.pdf` });
            } else if (book.hasBinary) throw new Error('ZIP incompleto: PDF ausente para ' + book.title);
          } else {
            const local = current.bookBlobs.find(x => x.id === book.id);
            if (local) prepared.bookBlobs.push(local);
          }
        }
        if(zipInstance){
          const manifest=zipInstance.file('detached.json');
          if(manifest){const rows=JSON.parse(await (await this.verifiedEntry(zipInstance,'detached.json',integrityManifest)).text());if(!Array.isArray(rows))throw Error('Manifesto de PDFs desvinculados inválido.');const used=new Set([...prepared.books,...prepared.bookBlobs].map(x=>x.id));for(const x of rows){if(!x||x.detached!==true||!this.safeId(x.id)||used.has(x.id))throw Error('Registro desvinculado inválido ou duplicado.');const entry=zipInstance.file(`detached/${x.id}.pdf`);if(!entry)throw Error('ZIP incompleto: PDF desvinculado ausente.');used.add(x.id);prepared.bookBlobs.push({...x,blob:new Blob([await this.verifiedEntry(zipInstance,`detached/${x.id}.pdf`,integrityManifest)],{type:'application/pdf'})});}}
        }else{
          prepared.bookBlobs.push(...DetachedPDFs.partition(current,prepared.books).filter(DetachedPDFs.isDetached));
        }
        if(integrityManifest&&integrityManifest.checked.size!==integrityManifest.entries.size)throw Error('Há arquivos declarados no manifesto que não correspondem aos dados do backup.');
        const localBlobs=new Map(prepared.bookBlobs.filter(x=>!DetachedPDFs.isDetached(x)).map(x=>[x.id,x]));
        prepared.books=prepared.books.map(b=>({...b,hasBinary:localBlobs.has(b.id),fileSize:localBlobs.get(b.id)?.blob?.size||0}));
        return {prepared,issues:this.inspect(prepared),manifest:!!integrityManifest};
      },

      async applyRestoredData(data, zipInstance, integrityManifest=null) {
        const current = await DB.snapshot();
        const {prepared,issues}=await this.prepareRestoredData(data,zipInstance,integrityManifest,current);
        const warning = issues.length ? '\nAvisos: ' + issues.length + '\n' + issues.slice(0,8).join('\n') : '';
        if (!confirm('Restaurar backup e substituir todos os dados atuais? Guarde antes um ZIP completo. ' + (zipInstance ? '' : 'JSON não inclui PDFs; PDFs locais sem cadastro correspondente serão preservados como desvinculados. ') + warning)) return false;
        const preserveLatest=zipInstance?null:latest=>{
          const blobs=DetachedPDFs.partition(latest,prepared.books);
          const attached=new Map(blobs.filter(b=>!DetachedPDFs.isDetached(b)).map(b=>[b.id,b]));
          return {...prepared,bookBlobs:blobs,books:prepared.books.map(b=>({...b,hasBinary:attached.has(b.id),fileSize:attached.get(b.id)?.blob?.size||0}))};
        };
        await DB.replaceAll(prepared,current,preserveLatest);
        await State.reloadAll();
        App.renderCurrentView();
        return true;
      },

      async runIntegrityCheck() {
        const box = document.getElementById('integrityReportBox');
        if(!box)return;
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
          bodyHTML: `<p style="font-size:0.9rem;">Isso apagará os dados acadêmicos locais do espaço ativo, incluindo os PDFs. Outros espaços não serão apagados. Faça um backup antes, feche outras janelas deste espaço e pause a sincronização automática.</p><div class="form-group"><label class="form-label" for="resetPhrase17">Digite APAGAR para confirmar</label><input class="form-control" id="resetPhrase17" autocomplete="off" spellcheck="false"></div>`,
          footerHTML: `
            <button class="btn btn-secondary" onclick="UI.closeModal()">Cancelar</button>
            <button class="btn btn-danger" onclick="BackupManager.executeResetAll()">Apagar Tudo</button>
          `
        });
      },

      async executeResetAll() {
        if(document.getElementById('resetPhrase17')?.value!=='APAGAR')return UI.toast('Digite APAGAR para confirmar.','warning');
        if(this.restoring||this.exporting||this.resetting||typeof GoogleDrive!=='undefined'&&(GoogleDrive.auto||GoogleDrive.syncBusy||GoogleDrive.storageBusy||GoogleDrive.busy))return UI.toast('Pause a sincronização e aguarde as operações em andamento.','warning');
        this.resetting=true;try{
        if(globalThis.Profile23&&typeof WebPush22!=='undefined'){try{await WebPush22.reset()}catch(err){UI.toast('Desative Web Push online antes de apagar este espaço. Nenhum registro acadêmico foi apagado.','warning');return;}}
        if(typeof LibraryResearch!=='undefined')LibraryResearch.cancel();
        await DB.replaceAll(Object.fromEntries(DB.STORES.map(n => [n, []])));
        await DB.runMigrations();
        State.activeSemesterId = 'ALL';
        (globalThis.Profile23?.local??localStorage).setItem('orbita_v2_active_sem', 'ALL');
        UI.closeModal();
        await State.reloadAll();
        App.renderCurrentView();
        let indexCleared=true;if(typeof LocalPDFIndex!=='undefined'){indexCleared=await LocalPDFIndex.purge();LocalPDFIndex.languageData=null;LocalPDFIndex.languageName='eng';LocalPDFIndex.languageKey='eng-local-2019';}
        let sourceCleared=true;try{if(typeof CalendarPopups!=='undefined')await CalendarPopups.reset();if(typeof WritingDraft20!=='undefined')await WritingDraft20.reset();if(typeof WritingSource!=='undefined')await WritingSource.clear();if(typeof WritingSpelling!=='undefined')WritingSpelling.reset()}catch{sourceCleared=false}
        if(indexCleared&&sourceCleared&&globalThis.Profile23){Profile23.clearPreferences();location.reload();return;}
        UI.toast(indexCleared&&sourceCleared?'Ambiente resetado.':'Dados acadêmicos resetados. Algum armazenamento local derivado (índice PDF, originais de escrita ou dicionários) não pôde ser limpo. Feche outras abas e repita a limpeza.',indexCleared&&sourceCleared?'info':'warning');
        }catch(e){UI.toast('Não foi possível concluir a limpeza: '+e.message,'danger')}finally{this.resetting=false}
      }
    };

    /* ==========================================================================
       MÓDULO 9: ROTEADOR & INICIALIZAÇÃO
       ========================================================================== */
