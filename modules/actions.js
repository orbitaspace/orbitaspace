    const Actions = {
      openProfile(){
        const p=State.profile||{},c=State.config||{},esc=Utils.escapeHTML;
        const field=(key,label,value,max=120,type='text')=>`<div class="form-group"><label class="form-label" for="pf_${key}">${label}</label><input class="form-control" id="pf_${key}" type="${type}" maxlength="${max}" value="${esc(value||'')}"></div>`;
        this.profileBaseline=JSON.stringify([State.profile||null,c.institution,c.courseName,c.dailyStudyHours]);
        UI.openModal({title:'Editar Meu Espaço',bodyHTML:`<form id="profileForm" onsubmit="Actions.saveProfile(event)"><div class="profile-form-grid">${field('fullName','Nome completo',p.fullName)}${field('preferredName','Nome preferido',p.preferredName)}${field('institution','Instituição',c.institution,200)}${field('courseName','Curso',c.courseName,200)}${field('modality','Modalidade / habilitação',p.modality)}${field('shift','Turno',p.shift)}${field('period','Período atual',p.period)}${field('entry','Ingresso',p.entry,7,'month')}${field('graduation','Previsão de conclusão',p.graduation,7,'month')}<div class="form-group"><label for="pf_hours" class="form-label">Meta diária (horas)</label><input id="pf_hours" class="form-control" type="number" min="0.5" max="16" step="0.5" required value="${esc(c.dailyStudyHours||4)}"></div></div><div class="form-group"><label class="form-label" for="pf_goals">Objetivos acadêmicos</label><textarea id="pf_goals" class="form-control" maxlength="2000" rows="4">${esc(p.goals||'')}</textarea></div><div class="form-group"><label class="form-label" for="pf_photo">Foto opcional (JPEG, PNG ou WebP, até 5 MB)</label><input id="pf_photo" type="file" accept="image/jpeg,image/png,image/webp" class="form-control"><label><input id="pf_remove" type="checkbox"> Remover foto atual</label></div><p class="profile-hint">O perfil e a foto reduzida serão incluídos nos backups e na sincronização acadêmica. Todos os campos pessoais são opcionais.</p><button id="pf_save" class="btn btn-primary" type="submit">Salvar perfil</button></form>`});
      },
      async compressProfilePhoto(file){
        if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>5*1024*1024)throw Error('Escolha uma imagem JPEG, PNG ou WebP de até 5 MB.');
        const url=URL.createObjectURL(file);
        try{const img=new Image();await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=()=>reject(Error('Imagem inválida.'));img.src=url;});
          const size=Math.min(img.naturalWidth,img.naturalHeight);if(!size)throw Error('Imagem inválida.');const canvas=document.createElement('canvas');canvas.width=canvas.height=256;const ctx=canvas.getContext('2d');ctx.fillStyle='#ffffff';ctx.fillRect(0,0,256,256);ctx.drawImage(img,(img.naturalWidth-size)/2,(img.naturalHeight-size)/2,size,size,0,0,256,256);const photo=canvas.toDataURL('image/jpeg',0.8);if(!Views.safePhoto(photo))throw Error('Não foi possível reduzir a foto.');return photo;
        }finally{URL.revokeObjectURL(url);}
      },
      async saveProfile(e){
        e.preventDefault();const form=e.currentTarget;if(!form.reportValidity()||this.profileSaving)return;
        const get=k=>document.getElementById('pf_'+k), val=k=>get(k).value.trim();
        const fields=['fullName','preferredName','modality','shift','period','entry','graduation','goals'];
        const p={...(State.profile||{}),...Object.fromEntries(fields.map(k=>[k,val(k)]))};const institution=val('institution'),courseName=val('courseName'),dailyStudyHours=Number(val('hours'));
        if(p.entry&&p.graduation&&p.entry>p.graduation)return UI.toast('A conclusão não pode anteceder o ingresso.','warning');
        if(!institution||!courseName)return UI.toast('Informe instituição e curso.','warning');
        const file=get('photo').files[0],remove=get('remove').checked,button=get('save');this.profileSaving=true;button.disabled=true;
        try{const photo=remove?'':file?await this.compressProfilePhoto(file):Views.safePhoto(State.profile?.photo);
          if(!form.isConnected)throw Error('Edição cancelada.');
          await this.commitProfile({...p,photo},{institution,courseName,dailyStudyHours},this.profileBaseline);
          await State.reloadAll();UI.closeModal();App.renderCurrentView();UI.toast('Perfil salvo!','success');
        }catch(err){UI.toast(err.message||'Não foi possível salvar o perfil.','warning');}finally{this.profileSaving=false;button.disabled=false;}
      },
      commitProfile(profile,academic,baseline){
        return new Promise((resolve,reject)=>{const tx=DB.db.transaction('meta','readwrite'),store=tx.objectStore('meta');let reason;const a=store.get('course_config'),b=store.get('student_profile');
          tx.oncomplete=resolve;tx.onabort=()=>reject(reason||tx.error||Error('Perfil não salvo.'));
          b.onsuccess=()=>{const c=a.result;if(!c||JSON.stringify([b.result||null,c.institution,c.courseName,c.dailyStudyHours])!==baseline){reason=Error('O perfil foi alterado em outra sessão. Feche e abra a edição novamente.');tx.abort();return;}
            store.put({...c,...academic});store.put({...profile,id:'student_profile'});
          };
        });
      },
      async saveSettings(e) {
        e.preventDefault();
        const updated = {
          ...await DB.get('meta','course_config'),
          institution: document.getElementById('cfgInst').value.trim(),
          courseName: document.getElementById('cfgCourse').value.trim(),
          dailyStudyHours: parseFloat(document.getElementById('cfgHours').value) || 4,
          minAttendancePct: parseFloat(document.getElementById('cfgAtt').value) || 75
        };
        await DB.put('meta', updated);
        await State.reloadAll();
        UI.toast('Configurações salvas!', 'success');
      },

      openSemesterModal(id = null) {
        const sem = id ? State.getSemesterById(id) : null;
        UI.openModal({
          title: sem ? 'Editar Semestre' : 'Novo Semestre / Ciclo',
          bodyHTML: `
            <div class="form-group">
              <label class="form-label">Nome do Semestre</label>
              <input type="text" id="semName" class="form-control" placeholder="Ex: 2026.2 — 3º Período" value="${Utils.escapeHTML(sem?.name || '')}" required />
            </div>
            <div class="form-grid">
              <div class="form-group">
                <label class="form-label">Status</label>
                <select id="semStatus" class="form-control">
                  <option value="active" ${sem?.status === 'active' ? 'selected' : ''}>Em Andamento</option>
                  <option value="planned" ${sem?.status === 'planned' ? 'selected' : ''}>Planejado</option>
                  <option value="completed" ${sem?.status === 'completed' ? 'selected' : ''}>Concluído</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Ordem</label>
                <input type="number" id="semOrder" class="form-control" value="${sem?.order ?? (State.semesters.length + 1)}" />
              </div>
            </div>
            <div class="form-grid">
              <div class="form-group">
                <label class="form-label">Início</label>
                <input type="date" id="semStart" class="form-control" value="${sem?.startDate || Utils.todayISO()}" />
              </div>
              <div class="form-group">
                <label class="form-label">Término</label>
                <input type="date" id="semEnd" class="form-control" value="${sem?.endDate || Utils.addDaysISO(Utils.todayISO(), 120)}" />
              </div>
            </div>
          `,
          footerHTML: `
            <button class="btn btn-secondary" onclick="UI.requestCloseModal()">Cancelar</button>
            <button class="btn btn-primary" onclick="Actions.saveSemester('${id || ''}')">Salvar</button>
          `
        });
      },

      async saveSemester(id) {
        const name = document.getElementById('semName').value.trim();
        if (!name) return UI.toast('Informe o nome.', 'warning');
        const semId = id || Utils.uuid();
        await DB.put('semesters', {
          id: semId,
          name,
          status: document.getElementById('semStatus').value,
          order: parseInt(document.getElementById('semOrder').value, 10) || 1,
          startDate: document.getElementById('semStart').value,
          endDate: document.getElementById('semEnd').value
        });
        if (!id) {
          State.activeSemesterId = semId;
          (globalThis.Profile23?.local??localStorage).setItem('orbita_v2_active_sem', semId);
        }
        UI.closeModal();
        await State.reloadAll();
        App.renderCurrentView();
        UI.toast('Semestre salvo!', 'success');
      },

      async deleteSemester(id) { return Integrity.remove('semesters', id); },

      openSubjectModal(id = null) {
        if (State.semesters.length === 0) {
          UI.toast('Crie um Semestre primeiro.', 'warning');
          this.openSemesterModal();
          return;
        }
        const sub = id ? State.getSubjectById(id) : null;
        const defaultSem = sub?.semesterId || (State.activeSemesterId !== 'ALL' ? State.activeSemesterId : State.semesters[0].id);
        const existingTopicsText = (sub?.topics || []).map(t => t.title).join('\n');

        UI.openModal({
          title: sub ? 'Editar Disciplina' : 'Nova Disciplina',
          bodyHTML: `
            <div class="form-group">
              <label class="form-label">Semestre</label>
              <select id="subSem" class="form-control">
                ${State.semesters.map(s => `<option value="${s.id}" ${s.id === defaultSem ? 'selected' : ''}>${Utils.escapeHTML(s.name)}</option>`).join('')}
              </select>
            </div>
            <div class="form-grid">
              <div class="form-group">
                <label class="form-label">Código</label>
                <input type="text" id="subCode" class="form-control" placeholder="Ex: IBB101" value="${Utils.escapeHTML(sub?.code || '')}" />
              </div>
              <div class="form-group">
                <label class="form-label">Créditos</label>
                <input type="number" id="subCredits" class="form-control" value="${sub?.credits ?? 4}" />
              </div>
              <div class="form-group">
                <label class="form-label">Cor</label>
                <input type="color" id="subColor" class="form-control" style="height:40px;padding:4px;" value="${sub?.color || '#4f46e5'}" />
              </div>
            </div>
            <div class="form-group">
              <label class="form-label">Nome</label>
              <input type="text" id="subName" class="form-control" placeholder="Ex: Biofísica" value="${Utils.escapeHTML(sub?.name || '')}" required />
            </div>
            <div class="form-grid">
              <div class="form-group">
                <label class="form-label">Dia</label>
                <select id="subDay" class="form-control">
                  ${['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'].map(d => `<option value="${d}" ${sub?.day === d ? 'selected' : ''}>${d}</option>`).join('')}
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Horário</label>
                <input type="text" id="subTime" class="form-control" placeholder="08:00 - 10:00" value="${Utils.escapeHTML(sub?.time || '')}" />
              </div>
              <div class="form-group">
                <label class="form-label">Sala</label>
                <input type="text" id="subRoom" class="form-control" placeholder="Sala 101" value="${Utils.escapeHTML(sub?.room || '')}" />
              </div>
            </div>
            <div class="form-group">
              <label class="form-label">Tópicos (edite pela Central de aprendizagem após criar a disciplina)</label>
              <textarea id="subTopicsText" ${sub?'readonly':''} class="form-control" placeholder="Tópico 1&#10;Tópico 2">${Utils.escapeHTML(existingTopicsText)}</textarea>
            </div>
          `,
          footerHTML: `
            <button class="btn btn-secondary" onclick="UI.requestCloseModal()">Cancelar</button>
            <button class="btn btn-primary" onclick="Actions.saveSubject('${id || ''}')">Salvar</button>
          `
        });
      },

      async saveSubject(id) {
        const name = document.getElementById('subName').value.trim();
        if (!name) return UI.toast('Informe o nome.', 'warning');
        const existing = id ? State.getSubjectById(id) : null;
        const oldTopics = existing?.topics || [];
        const rawLines = document.getElementById('subTopicsText').value.split('\n').map(l => l.trim()).filter(Boolean);
        const mergedTopics = existing ? oldTopics : rawLines.map(line => {
          const match = oldTopics.find(ot => ot.title.toLowerCase() === line.toLowerCase());
          return match ? { ...match, title: line } : { id: Utils.uuid(), title: line, completed: false };
        });

        if (existing && State.contents.some(c=>c.subjectId===id && c.topicId && !mergedTopics.some(t=>t.id===c.topicId))) return UI.toast('Remova tópicos vinculados pelo botão de exclusão segura.', 'warning');
        await DB.put('subjects', {
          ...existing,
          id: id || Utils.uuid(),
          semesterId: document.getElementById('subSem').value,
          code: document.getElementById('subCode').value.trim() || 'DISC',
          credits: parseInt(document.getElementById('subCredits').value, 10) || 4,
          color: document.getElementById('subColor').value,
          name,
          day: document.getElementById('subDay').value,
          time: document.getElementById('subTime').value.trim(),
          room: document.getElementById('subRoom').value.trim(),
          archived: existing?.archived || false,
          topics: mergedTopics
        });
        UI.closeModal();
        await State.reloadAll();
        App.renderCurrentView();
        UI.toast('Disciplina salva!', 'success');
      },

      openTopicModal(subjectId) {
        const sub = State.getSubjectById(subjectId);
        if (!sub) return;
        UI.openModal({
          title: `📑 Tópico — ${sub.code}`,
          bodyHTML: `
            <div class="form-group">
              <label class="form-label">Nome do Tópico</label>
              <input type="text" id="newTopicTitle" class="form-control" required />
            </div>
          `,
          footerHTML: `
            <button class="btn btn-secondary" onclick="UI.requestCloseModal()">Cancelar</button>
            <button class="btn btn-primary" onclick="Actions.saveNewSubjectTopic('${subjectId}')">Adicionar</button>
          `
        });
      },

      async saveNewSubjectTopic(subjectId) {
        const title = document.getElementById('newTopicTitle').value.trim();
        if (!title) return UI.toast('Informe o título.', 'warning');
        const sub = State.getSubjectById(subjectId);
        if (!sub) return;
        const topics = Array.isArray(sub.topics) ? [...sub.topics] : [];
        topics.push({ id: Utils.uuid(), title, completed: false });
        await DB.put('subjects', { ...sub, topics });
        UI.closeModal();
        await State.reloadAll();
        App.renderCurrentView();
        UI.toast('Tópico adicionado!', 'success');
      },

      async toggleSubjectTopic(subjectId, topicId) {
        const sub = State.getSubjectById(subjectId);
        if (!sub) return;
        const topics = (sub.topics || []).map(t => t.id === topicId ? { ...t, completed: !t.completed } : t);
        await DB.put('subjects', { ...sub, topics });
        await State.reloadAll();
        App.renderCurrentView();
      },

      async deleteSubjectTopic(subjectId, topicId) { return Integrity.remove('subjects', subjectId, topicId); },

      async deleteSubject(id) { return Integrity.remove('subjects', id); },

      buildTopicOptionsHTML(subjectId, selectedTopicId = '') {
        const sub = State.getSubjectById(subjectId);
        const topics = sub?.topics || [];
        return `<option value="">Nenhum tópico específico</option>` +
          topics.map(t => `<option value="${t.id}" ${t.id === selectedTopicId ? 'selected' : ''}>${Utils.escapeHTML(t.title)}</option>`).join('');
      },

      onContentSubjectChange(subjectId) {
        const sel = document.getElementById('cntTopic');
        if (sel) sel.innerHTML = this.buildTopicOptionsHTML(subjectId, '');
      },

      openContentModal(id = null) {
        if (State.subjects.length === 0) return UI.toast('Cadastre uma disciplina primeiro.', 'warning');
        const item = id ? State.contents.find(c => c.id === id) : null;
        const initialSubId = item?.subjectId || State.subjects[0].id;

        UI.openModal({
          title: item ? 'Editar Conteúdo' : 'Novo Conteúdo / Atividade',
          bodyHTML: `
            <div class="form-grid">
              <div class="form-group">
                <label class="form-label">Disciplina</label>
                <select id="cntSub" class="form-control" onchange="Actions.onContentSubjectChange(this.value)">
                  ${State.subjects.map(s => `<option value="${s.id}" ${s.id === initialSubId ? 'selected' : ''}>${Utils.escapeHTML(s.code)} — ${Utils.escapeHTML(s.name)}</option>`).join('')}
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Tópico</label>
                <select id="cntTopic" class="form-control">${this.buildTopicOptionsHTML(initialSubId, item?.topicId || '')}</select>
              </div>
            </div>
            <div class="form-group">
              <label class="form-label">Título</label>
              <input type="text" id="cntTitle" class="form-control" value="${Utils.escapeHTML(item?.title || '')}" required />
            </div>
            <div class="form-grid">
              <div class="form-group">
                <label class="form-label">Tipo</label>
                <input type="text" id="cntType" class="form-control" value="${Utils.escapeHTML(item?.type || 'Leitura')}" />
              </div>
              <div class="form-group">
                <label class="form-label">Prazo</label>
                <input type="date" id="cntDue" class="form-control" value="${item?.dueDate || Utils.todayISO()}" />
              </div>
              <div class="form-group">
                <label class="form-label">Página Alvo</label>
                <input type="number" id="cntPage" class="form-control" min="1" value="${item?.targetPage || ''}" />
              </div>
            </div>
            <div class="form-group">
              <label class="form-label">Vincular Livros</label>
              ${UI.renderMultiBookCheckboxes(item?.bookIds || [])}
            </div>
          `,
          footerHTML: `
            <button class="btn btn-secondary" onclick="UI.requestCloseModal()">Cancelar</button>
            <button class="btn btn-primary" onclick="Actions.saveContent('${id || ''}')">Salvar</button>
          `
        });
      },

      async saveContent(id) {
        const title = document.getElementById('cntTitle').value.trim();
        if (!title) return UI.toast('Informe o título.', 'warning');
        const existing = id ? State.contents.find(c => c.id === id) : null;
        await DB.put('contents', {
          ...existing,
          id: id || Utils.uuid(),
          subjectId: document.getElementById('cntSub').value,
          topicId: document.getElementById('cntTopic').value || null,
          title,
          type: document.getElementById('cntType').value.trim(),
          dueDate: document.getElementById('cntDue').value,
          targetPage: parseInt(document.getElementById('cntPage').value, 10) || null,
          bookIds: UI.getSelectedBookIdsFromModal(),
          status: existing?.status || 'pending',
          studiedAt: existing?.studiedAt || null,
          nextReviewDate: existing?.nextReviewDate || null,
          reviewStage: existing?.reviewStage || 0
        });
        UI.closeModal();
        await State.reloadAll();
        App.renderCurrentView();
        UI.toast('Conteúdo salvo!', 'success');
      },

      async toggleContentStatus(id) {
        const item = State.contents.find(c => c.id === id);
        if (!item) return;
        const completing = item.status !== 'completed';
        item.status = completing ? 'completed' : 'pending';
        if (completing) {
          item.studiedAt = Utils.todayISO();
          item.reviewStage = 1;
          item.nextReviewDate = Utils.addDaysISO(Utils.todayISO(), 1);
          UI.toast('Concluído! Revisão agendada para amanhã.', 'success');
        } else {
          item.nextReviewDate = null;
          item.reviewStage = 0;
        }
        await DB.put('contents', item);
        await State.reloadAll();
        App.renderCurrentView();
      },

      async completeSpacedReview(id) {
        const item = State.contents.find(c => c.id === id);
        if (!item) return;
        const intervals = [1, 3, 7, 15, 30, 60];
        const stage = (item.reviewStage || 1);
        const daysToAdd = intervals[Math.min(stage, intervals.length - 1)];
        item.reviewStage = stage + 1;
        item.nextReviewDate = Utils.addDaysISO(Utils.todayISO(), daysToAdd);
        await DB.put('contents', item);
        await State.reloadAll();
        App.renderCurrentView();
        UI.toast(`Revisão registrada! Próxima em ${daysToAdd} dias.`, 'success');
      },

      async deleteContent(id) { return Integrity.remove('contents', id); },

      openBookModal(id = null) {
        const book = id ? State.books.find(b => b.id === id) : null;
        const semItems = State.semesters.map(s => ({ id: s.id, htmlLabel: `<strong>${Utils.escapeHTML(s.name)}</strong>` }));
        const subItems = State.subjects.map(s => ({ id: s.id, htmlLabel: `<span style="color:${s.color};font-weight:700;">${Utils.escapeHTML(s.code)}</span> — ${Utils.escapeHTML(s.name)}` }));

        UI.openModal({
          title: book ? 'Editar Livro' : 'Importar PDF / Livro',
          bodyHTML: `
            <div class="form-grid">
              <div class="form-group">
                <label class="form-label">Título</label>
                <input type="text" id="bkTitle" class="form-control" value="${Utils.escapeHTML(book?.title || '')}" required />
              </div>
              <div class="form-group">
                <label class="form-label">Autor</label>
                <input type="text" id="bkAuthor" class="form-control" value="${Utils.escapeHTML(book?.author || '')}" />
              </div>
            </div>
            <div class="form-grid">
              <div class="form-group">
                <label class="form-label">Página Atual</label>
                <input type="number" id="bkCurPage" class="form-control" min="1" value="${book?.currentPage || 1}" />
              </div>
              <div class="form-group">
                <label class="form-label">Total de Páginas</label>
                <input type="number" id="bkTotPage" class="form-control" min="1" value="${book?.totalPages || 100}" />
              </div>
            </div>
            <div class="form-grid">
              <div class="form-group">
                <label class="form-label">Semestres</label>
                ${UI.renderMultiCheckboxes(semItems, 'bkSemesters', book?.semesterIds || [], 'Nenhum semestre.')}
              </div>
              <div class="form-group">
                <label class="form-label">Disciplinas</label>
                ${UI.renderMultiCheckboxes(subItems, 'bkSubjects', book?.subjectIds || [], 'Nenhuma disciplina.')}
              </div>
            </div>
            <div class="form-group">
              <label class="form-label">Arquivo PDF (Salvo no IndexedDB)</label>
              <input type="file" id="bkPdfFile" accept="application/pdf" class="form-control" />
            </div>
          `,
          footerHTML: `
            <button class="btn btn-secondary" onclick="UI.requestCloseModal()">Cancelar</button>
            <button class="btn btn-primary" onclick="Actions.saveBook('${id || ''}')">Salvar</button>
          `
        });
      },

      async saveBook(id) {
        const title = document.getElementById('bkTitle').value.trim();
        if (!title) return UI.toast('Informe o título.', 'warning');
        const existing = id ? State.books.find(b => b.id === id) : null;
        const bookId = id || Utils.uuid();
        const fileInput = document.getElementById('bkPdfFile');
        const file = fileInput?.files?.[0] || null;

        let hasBinary = existing?.hasBinary || false;
        let fileSize = existing?.fileSize || 0;

        if (file) {
          await DB.put('bookBlobs', { id: bookId, blob: file, fileName: file.name });
          hasBinary = true;
          fileSize = file.size;
        }

        await DB.put('books', {
          id: bookId,
          title,
          author: document.getElementById('bkAuthor').value.trim(),
          semesterIds: UI.getCheckedValuesFromModal('bkSemesters'),
          subjectIds: UI.getCheckedValuesFromModal('bkSubjects'),
          currentPage: parseInt(document.getElementById('bkCurPage').value, 10) || 1,
          totalPages: parseInt(document.getElementById('bkTotPage').value, 10) || 100,
          hasBinary,
          fileSize,
          archived: existing?.archived || false,
          bookmarks: existing?.bookmarks || [],
          updatedAt: new Date().toISOString()
        });

        UI.closeModal();
        await State.reloadAll();
        App.renderCurrentView();
        UI.toast('Livro salvo!', 'success');
      },

      async deleteBook(id) { return Integrity.remove('books', id); },

      openNoteModal(id = null) {
        const note = id ? State.notes.find(n => n.id === id) : null;
        UI.openModal({
          title: note ? 'Editar Nota' : 'Novo Fichamento',
          bodyHTML: `
            <div class="form-grid">
              <div class="form-group">
                <label class="form-label">Disciplina</label>
                <select id="ntSub" class="form-control">
                  <option value="">Geral</option>
                  ${State.subjects.map(s => `<option value="${s.id}" ${s.id === note?.subjectId ? 'selected' : ''}>${Utils.escapeHTML(s.code)} — ${Utils.escapeHTML(s.name)}</option>`).join('')}
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Categoria</label>
                <input type="text" id="ntCat" class="form-control" value="${Utils.escapeHTML(note?.category || 'Fichamento')}" />
              </div>
            </div>
            <div class="form-group">
              <label class="form-label">Título</label>
              <input type="text" id="ntTitle" class="form-control" value="${Utils.escapeHTML(note?.title || '')}" required />
            </div>
            <div class="form-group">
              <label class="form-label">Resumo / Conteúdo</label>
              <textarea id="ntContent" class="form-control">${Utils.escapeHTML(note?.content || '')}</textarea>
            </div>
            <div class="form-group">
              <label class="form-label">Equações / Fórmulas</label>
              <textarea id="ntFormula" class="form-control" style="font-family:var(--font-mono);min-height:70px;">${Utils.escapeHTML(note?.formula || '')}</textarea>
            </div>
          `,
          footerHTML: `
            <button class="btn btn-secondary" onclick="UI.requestCloseModal()">Cancelar</button>
            <button class="btn btn-primary" onclick="Actions.saveNote('${id || ''}')">Salvar</button>
          `
        });
      },

      async saveNote(id) {
        const title = document.getElementById('ntTitle').value.trim();
        if (!title) return UI.toast('Informe o título.', 'warning');
        await DB.put('notes', {
          ...State.notes.find(n=>n.id===id),
          contentId: State.contents.find(c=>c.id===(document.getElementById('ntTitle').dataset.contentId || State.notes.find(n=>n.id===id)?.contentId)&&c.subjectId===document.getElementById('ntSub').value)?.id || null,
          id: id || Utils.uuid(),
          subjectId: document.getElementById('ntSub').value || null,
          category: document.getElementById('ntCat').value.trim(),
          title,
          content: document.getElementById('ntContent').value,
          formula: document.getElementById('ntFormula').value,
          updatedAt: new Date().toISOString()
        });
        UI.closeModal();
        await State.reloadAll();
        App.renderCurrentView();
        UI.toast('Nota salva!', 'success');
      },

      async deleteNote(id) {
        await DB.delete('notes', id);
        await State.reloadAll();
        App.renderCurrentView();
        UI.toast('Nota excluída.', 'info');
      },

      openGradeModal(id = null) {
        if (State.subjects.length === 0) return UI.toast('Cadastre uma disciplina primeiro.', 'warning');
        const g = id ? State.grades.find(item => item.id === id) : null;
        UI.openModal({
          title: g ? 'Editar Avaliação' : 'Lançar Avaliação',
          bodyHTML: `
            <div class="form-group">
              <label class="form-label">Disciplina</label>
              <select id="grSub" class="form-control">
                ${State.subjects.map(s => `<option value="${s.id}" ${s.id === g?.subjectId ? 'selected' : ''}>${Utils.escapeHTML(s.code)} — ${Utils.escapeHTML(s.name)}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Título (ex: P1, Trabalho)</label>
              <input type="text" id="grTitle" class="form-control" value="${Utils.escapeHTML(g?.title || '')}" required />
            </div>
            <div class="form-grid">
              <div class="form-group">
                <label class="form-label">Peso</label>
                <input type="number" id="grWeight" class="form-control" step="0.5" min="0.5" value="${g?.weight ?? 1}" />
              </div>
              <div class="form-group">
                <label class="form-label">Nota (vazio se pendente)</label>
                <input type="number" id="grScore" class="form-control" step="0.1" min="0" max="10" value="${g?.score ?? ''}" />
              </div>
              <div class="form-group">
                <label class="form-label">Data</label>
                <input type="date" id="grDate" class="form-control" value="${g?.date || Utils.todayISO()}" />
              </div>
            </div>
          `,
          footerHTML: `
            <button class="btn btn-secondary" onclick="UI.requestCloseModal()">Cancelar</button>
            <button class="btn btn-primary" onclick="Actions.saveGrade('${id || ''}')">Salvar</button>
          `
        });
      },

      async saveGrade(id) {
        const title = document.getElementById('grTitle').value.trim();
        if (!title) return UI.toast('Informe o título.', 'warning');
        const rawScore = document.getElementById('grScore').value;
        await DB.put('grades', {
          id: id || Utils.uuid(),
          subjectId: document.getElementById('grSub').value,
          title,
          weight: parseFloat(document.getElementById('grWeight').value) || 1,
          score: rawScore === '' ? '' : parseFloat(rawScore),
          date: document.getElementById('grDate').value
        });
        UI.closeModal();
        await State.reloadAll();
        App.renderCurrentView();
        UI.toast('Avaliação salva!', 'success');
      },

      async deleteGrade(id) {
        await DB.delete('grades', id);
        await State.reloadAll();
        App.renderCurrentView();
        UI.toast('Avaliação removida.', 'info');
      },

      async adjustAttendance(subjectId, deltaTotal, deltaAbs) {
        let rec = State.attendance.find(a => a.subjectId === subjectId);
        if (!rec) rec = { id: Utils.uuid(), subjectId, totalClasses: 0, absences: 0 };
        rec.totalClasses = Math.max(0, (rec.totalClasses || 0) + deltaTotal);
        rec.absences = Math.max(0, Math.min(rec.totalClasses, (rec.absences || 0) + deltaAbs));
        await DB.put('attendance', rec);
        await State.reloadAll();
        App.renderCurrentView();
      },

      openAttendanceEditModal(subjectId) {
        const sub = State.getSubjectById(subjectId);
        const rec = State.attendance.find(a => a.subjectId === subjectId) || { id: Utils.uuid(), subjectId, totalClasses: 0, absences: 0 };
        UI.openModal({
          title: `Frequência — ${sub?.name || ''}`,
          bodyHTML: `
            <div class="form-grid">
              <div class="form-group">
                <label class="form-label">Total de Aulas</label>
                <input type="number" id="attTotal" class="form-control" min="0" value="${rec.totalClasses}" />
              </div>
              <div class="form-group">
                <label class="form-label">Faltas</label>
                <input type="number" id="attAbs" class="form-control" min="0" value="${rec.absences}" />
              </div>
            </div>
          `,
          footerHTML: `
            <button class="btn btn-secondary" onclick="UI.requestCloseModal()">Cancelar</button>
            <button class="btn btn-primary" onclick="Actions.saveAttendance('${rec.id}', '${subjectId}')">Salvar</button>
          `
        });
      },

      async saveAttendance(id, subjectId) {
        const total = parseInt(document.getElementById('attTotal').value, 10) || 0;
        const abs = Math.min(total, parseInt(document.getElementById('attAbs').value, 10) || 0);
        await DB.put('attendance', { id, subjectId, totalClasses: total, absences: abs });
        UI.closeModal();
        await State.reloadAll();
        App.renderCurrentView();
        UI.toast('Frequência atualizada!', 'success');
      },

      openProjectModal(id = null) {
        const p = id ? State.projects.find(item => item.id === id) : null;
        UI.openModal({
          title: p ? 'Editar Projeto' : 'Novo Projeto / Pesquisa',
          bodyHTML: `
            <div class="form-group">
              <label class="form-label">Título</label>
              <input type="text" id="prjTitle" class="form-control" value="${Utils.escapeHTML(p?.title || '')}" required />
            </div>
            <div class="form-grid">
              <div class="form-group">
                <label class="form-label">Disciplina</label>
                <select id="prjSub" class="form-control">
                  <option value="">Geral / Pesquisa</option>
                  ${State.subjects.map(s => `<option value="${s.id}" ${s.id === p?.subjectId ? 'selected' : ''}>${Utils.escapeHTML(s.code)} — ${Utils.escapeHTML(s.name)}</option>`).join('')}
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Status</label>
                <select id="prjStatus" class="form-control">
                  <option value="backlog" ${p?.status === 'backlog' ? 'selected' : ''}>Planejamento</option>
                  <option value="in_progress" ${p?.status === 'in_progress' ? 'selected' : ''}>Em Execução</option>
                  <option value="review" ${p?.status === 'review' ? 'selected' : ''}>Revisão</option>
                  <option value="done" ${p?.status === 'done' ? 'selected' : ''}>Entregue</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Prazo</label>
                <input type="date" id="prjDead" class="form-control" value="${p?.deadline || Utils.addDaysISO(Utils.todayISO(), 15)}" />
              </div>
            </div>
            <div class="form-group">
              <label class="form-label">Descrição</label>
              <textarea id="prjDesc" class="form-control">${Utils.escapeHTML(p?.description || '')}</textarea>
            </div>
          `,
          footerHTML: `
            <button class="btn btn-secondary" onclick="UI.requestCloseModal()">Cancelar</button>
            <button class="btn btn-primary" onclick="Actions.saveProject('${id || ''}')">Salvar</button>
          `
        });
      },

      async saveProject(id) {
        const title = document.getElementById('prjTitle').value.trim();
        if (!title) return UI.toast('Informe o título.', 'warning');
        await DB.put('projects', {
          id: id || Utils.uuid(),
          subjectId: document.getElementById('prjSub').value || null,
          title,
          status: document.getElementById('prjStatus').value,
          deadline: document.getElementById('prjDead').value,
          description: document.getElementById('prjDesc').value.trim()
        });
        UI.closeModal();
        await State.reloadAll();
        App.renderCurrentView();
        UI.toast('Projeto salvo!', 'success');
      },

      async deleteProject(id) {
        await DB.delete('projects', id);
        await State.reloadAll();
        App.renderCurrentView();
        UI.toast('Projeto removido.', 'info');
      }
    };

    /* ==========================================================================
       MÓDULO 8: BACKUP, GOOGLE DRIVE SYNC & INTEGRIDADE
       ========================================================================== */

// Prevent overlapping saves of the same form; release on success or failure.
for (const key of Object.keys(Actions).filter(k=>k.startsWith('save'))) {
 const original=Actions[key]; if(typeof original!=='function')continue;
 let pending=false;
 Actions[key]=async function(...args){
  if(pending){args[0]?.preventDefault?.();return;}
  pending=true;
  const button=document.activeElement;const isButton=button?.tagName==='BUTTON';
  if(isButton){button.disabled=true;button.setAttribute('aria-busy','true');}
  try{return await original.apply(this,args);}catch(error){console.error(error);UI.toast('Não foi possível concluir o salvamento. Verifique os dados antes de tentar novamente.','danger');}
  finally{pending=false;if(isButton){button.disabled=false;button.removeAttribute('aria-busy');}}
 };
}
