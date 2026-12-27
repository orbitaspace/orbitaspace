    const Views = {
      notifications(){return Alerts.render();},
      studentName(){return [State.profile?.preferredName,State.profile?.fullName,State.config?.studentAlias].find(v=>typeof v==='string'&&v.trim()) || 'Estudante';},
      safePhoto(value){return typeof value==='string' && value.length<=180000 && /^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(value) ? value : '';},
      profileAvatar(){const photo=Views.safePhoto(State.profile?.photo);return photo?`<img src="${photo}" alt="">`:Utils.escapeHTML(Array.from(Views.studentName().trim()||'E')[0].toUpperCase());},
      profile(){
        const p=State.profile||{},c=State.config||{}, esc=Utils.escapeHTML;
        const row=(label,value)=>`<div class="profile-detail"><span>${label}</span><strong>${esc(value||'Não informado')}</strong></div>`;
        return `<section class="aurora-hero profile-hero"><span class="profile-avatar profile-avatar-large" aria-hidden="true">${Views.profileAvatar()}</span><div><p class="aurora-eyebrow">MEU ESPAÇO</p><h2>${esc(Views.studentName())}</h2><p>${esc(c.courseName||'Seu curso')} · ${esc(c.institution||'Sua instituição')}</p></div><button class="btn btn-primary" onclick="Actions.openProfile()">Editar perfil</button></section>
        <div class="profile-grid">${globalThis.Profile23?.panel()||''}<section class="card u24-profile-config"><h2 class="card-title">Personalização</h2><p>Escolha os cartões do painel, atalhos do menu, tema e tamanho do texto deste perfil.</p><div class="learning-actions"><button class="btn btn-secondary" onclick="Usability24.openSettings('layout')">Painel Geral</button><button class="btn btn-secondary" onclick="Usability24.openSettings('nav')">Menu lateral</button><button class="btn btn-secondary" onclick="Usability24.openSettings('appearance')">Aparência</button></div></section><section class="card"><h2 class="card-title">Identidade pessoal</h2>${row('Nome completo',p.fullName)}${row('Nome preferido',p.preferredName)}<p class="profile-hint">A foto é opcional e pode ser removida a qualquer momento.</p></section>
        <section class="card"><h2 class="card-title">Formação universitária</h2>${row('Instituição',c.institution)}${row('Curso',c.courseName)}${row('Nível de ensino',p.educationLevel)}${row('Modalidade',p.modality)}${row('Turno',p.shift)}${row('Período',p.period)}${row('Ingresso',p.entry)}${row('Previsão de conclusão',p.graduation)}<button class="btn btn-secondary" onclick="App.navigate('curriculum')">Gerenciar grade e semestres</button></section>
        <section class="card"><h2 class="card-title">Objetivos acadêmicos</h2>${row('Meta diária',`${c.dailyStudyHours||4} h`)}${row('Objetivos',p.goals)}<button class="btn btn-secondary" onclick="App.navigate('planner')">Ver planejamento</button></section>
        <section class="card"><h2 class="card-title">Privacidade e armazenamento</h2><p>Seu perfil é salvo neste dispositivo e incluído nos backups acadêmicos e na sincronização do Drive, quando conectada. Não é uma conta pública.</p><button class="btn btn-secondary" onclick="App.navigate('settings')">Privacidade e backup</button></section></div>`;
      },
      dashboard() {
        const subjects = State.getFilteredSubjects();
        const subjectIds = new Set(subjects.map(s => s.id));
        const contents = State.contents.filter(c => subjectIds.has(c.subjectId));
        const completedContents = contents.filter(c => c.status === 'completed').length;
        const progressPct = contents.length ? Math.round((completedContents / contents.length) * 100) : 0;

        const subjectAverages = [];
        subjects.forEach(sub => {
          const subGrades = State.grades.filter(g => g.subjectId === sub.id && g.score !== '' && g.score !== null);
          if (subGrades.length > 0) {
            const totalW = subGrades.reduce((acc, g) => acc + (parseFloat(g.weight) || 1), 0);
            const weightedSum = subGrades.reduce((acc, g) => acc + (parseFloat(g.score) * (parseFloat(g.weight) || 1)), 0);
            subjectAverages.push(weightedSum / totalW);
          }
        });
        const overallAvg = subjectAverages.length
          ? (subjectAverages.reduce((a, b) => a + b, 0) / subjectAverages.length).toFixed(2)
          : '—';

        const today = Utils.todayISO();
        const dueReviews = contents.filter(c => c.nextReviewDate && c.nextReviewDate <= today);

        const minAtt = State.config?.minAttendancePct || 75;
        const lowAttendanceSubs = subjects.filter(sub => {
          const att = State.attendance.find(a => a.subjectId === sub.id);
          if (!att || !att.totalClasses) return false;
          const pct = ((att.totalClasses - att.absences) / att.totalClasses) * 100;
          return pct < minAtt;
        });

        const deadlineItems = [];
        contents.filter(c => c.status !== 'completed' && c.dueDate).forEach(c => {
          const sub = State.getSubjectById(c.subjectId);
          const info = Utils.getDeadlineBadgeInfo(c.dueDate);
          deadlineItems.push({ id: c.id, category: c.type || 'Conteúdo', title: c.title, subject: sub, dueDate: c.dueDate, info, navTarget: 'contents' });
        });
        State.grades.filter(g => subjectIds.has(g.subjectId) && g.date).forEach(g => {
          const hasScore = g.score !== '' && g.score !== null && !isNaN(parseFloat(g.score));
          const diff = Utils.daysDiffFromToday(g.date);
          if (!hasScore || (diff !== null && diff >= 0)) {
            const sub = State.getSubjectById(g.subjectId);
            const info = Utils.getDeadlineBadgeInfo(g.date);
            deadlineItems.push({ id: g.id, category: 'Prova / Avaliação', title: g.title, subject: sub, dueDate: g.date, info, navTarget: 'grades' });
          }
        });
        State.projects.filter(p => p.status !== 'done' && p.deadline && (!p.subjectId || subjectIds.has(p.subjectId))).forEach(p => {
          const sub = State.getSubjectById(p.subjectId);
          const info = Utils.getDeadlineBadgeInfo(p.deadline);
          deadlineItems.push({ id: p.id, category: 'Trabalho / Projeto', title: p.title, subject: sub, dueDate: p.deadline, info, navTarget: 'projects' });
        });

        deadlineItems.push(...Planning.upcoming(today));
        deadlineItems.sort((a, b) => (a.info.diff ?? 9999) - (b.info.diff ?? 9999));
        const overdueCount = deadlineItems.filter(d => d.info.isOverdue).length;

        const onboardingBanner = State.semesters.length === 0 ? `
          <div class="card" style="margin-bottom:20px;border-left:4px solid var(--primary);background:var(--primary-soft);">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap;">
              <div>
                <h2 style="font-size:1.05rem;margin-bottom:4px;">Bem-vindo à Órbita Space</h2>
                <p style="font-size:0.86rem;color:var(--text-secondary);">
                  Crie seu primeiro semestre e organize as disciplinas conforme seu curso. Seus registros ficam armazenados localmente, com sincronização opcional.
                </p>
              </div>
              <div style="display:flex;gap:10px;flex-wrap:wrap;">
                <button class="btn btn-primary" onclick="App.navigate('curriculum')">+ Criar Semestre</button>
              </div>
            </div>
          </div>
        ` : '';

        return `
          ${onboardingBanner}

          <section class="aurora-hero"><div><p class="aurora-eyebrow">SEU ESPAÇO ACADÊMICO</p><h2>Olá, ${Utils.escapeHTML(Views.studentName())}!</h2><p>Organize seus estudos, acompanhe seu progresso e desenvolva seus projetos.</p>${State.profile ? `<p class="profile-context">${Utils.escapeHTML([State.config?.institution,State.config?.courseName,State.profile.period].filter(Boolean).join(' · '))}</p>` : ''}</div></section>
          <div class="grid-kpi academic-kpi aurora-metrics" data-panel24="metrics">
            ${[
              ['Disciplinas',subjects.length,'No período selecionado','<path d="M2 9l10-5 10 5-10 5zM6 11v6q6 5 12 0v-6"/>','curriculum'],
              ['Atividades',contents.length-completedContents,'Pendentes','<rect x="4" y="3" width="16" height="18" rx="3"/><path d="M8 8h8M8 12h8M8 16h5"/>','contents'],
              ['Média Geral / CR',overallAvg,subjectAverages.length+' disciplina(s) avaliadas','<path d="M5 20v-5M10 20V10M15 20V6M20 20V3"/>','grades'],
              ['Projetos',State.projects.filter(p=>p.status!=='done').length,'Não concluídos','<path d="M9 3h6M10 3v7L4 19q-1 2 2 2h12q3 0 2-2l-6-9V3M8 15h8"/>','projects']
            ].map(([label,value,sub,icon,target])=>`<button class="kpi-card aurora-metric" onclick="App.navigate('${target}')"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${icon}</svg><div><div class="kpi-label">${label}</div><div class="kpi-value">${value}</div><div class="kpi-sub">${sub}</div></div></button>`).join('')}
          </div>
          <div class="aurora-overview">
            <section class="card aurora-progress" data-panel24="progress"><div class="card-header"><h2 class="card-title">Progresso acadêmico</h2><button class="btn btn-secondary btn-sm" onclick="App.navigate('contents')">Ver conteúdos</button>${typeof Academic27!=='undefined'?'<button class="btn btn-secondary btn-sm" onclick="Academic27.priorities()">Prioridades</button>':''}</div><div class="aurora-progress-body"><div class="aurora-ring" style="--pct:${progressPct}%"><div><strong>${progressPct}%</strong><small>concluído</small></div></div><div><strong>${completedContents} de ${contents.length}</strong><p>Conteúdos concluídos</p><div class="progress-track"><div class="progress-fill" style="width:${progressPct}%"></div></div><p>${dueReviews.length} revisão(ões) pendente(s) · Meta diária: ${State.config?.dailyStudyHours || 4}h</p></div></div></section>
            <section class="card" data-panel24="commitments"><div class="card-header"><h2 class="card-title">Próximos compromissos</h2><button class="btn btn-secondary btn-sm" onclick="App.navigate('planner')">Agenda</button></div>${deadlineItems.slice(0,3).map(item=>`<div class="aurora-list-row"><div><strong>${Utils.escapeHTML(item.title)}</strong><small>${Utils.formatDate(item.dueDate)} · ${Utils.escapeHTML(item.category)}</small></div><button class="btn btn-secondary btn-sm" onclick="App.navigate('${item.navTarget}')">Abrir</button></div>`).join('') || '<p class="aurora-empty">Nenhum compromisso com prazo.</p>'}</section>
            <section class="card" data-panel24="calendar"><div class="card-header"><h2 class="card-title">Calendário</h2></div>${Views.auroraCalendar(today,deadlineItems)}<small class="aurora-empty">Dias destacados: prazos cadastrados.</small></section>
          </div>
          ${typeof Dashboard16!=='undefined'?Dashboard16.activity():''}
          <div class="grid-2 academic-grid aurora-resources">
            <div class="card" data-panel24="reading">
              <div class="card-header">
                <h2 class="card-title">📖 Continuar Leitura</h2>
                <button class="btn btn-secondary btn-sm" onclick="App.navigate('library')">Biblioteca</button>
              </div>
              ${State.books.filter(b=>!b.archived).length === 0 ? `<div class="empty-state" style="padding:24px;"><p>Nenhum livro importado.</p></div>` : State.books.filter(b=>!b.archived).sort((a,b)=>String(b.lastReadAt||'').localeCompare(String(a.lastReadAt||''))||Number(!!b.currentPage)-Number(!!a.currentPage)).slice(0, 4).map(b => {
                const pct = b.totalPages ? Math.min(100, Math.round((b.currentPage / b.totalPages) * 100)) : 0;
                return `
                  <div style="padding:12px 0;border-bottom:1px solid var(--border-color);display:flex;justify-content:space-between;align-items:center;gap:12px;">
                    <div style="min-width:0;flex:1;">
                      <div style="font-weight:600;font-size:0.9rem;overflow-wrap:anywhere;min-width:0;">${Utils.escapeHTML(b.title)}</div>
                      <div style="font-size:0.78rem;color:var(--text-muted);margin:3px 0 6px;">Pág. ${b.currentPage || 1} de ${b.totalPages || '?'} (${pct}%)</div>
                      <div class="progress-track"><div class="progress-fill" style="width:${pct}%;background:var(--primary);"></div></div>${typeof Dashboard16!=='undefined'?Dashboard16.readingGoal(b):''}
                    </div>
                    <button class="btn btn-primary btn-sm" onclick="PDFReader.openBook('${b.id}')">Abrir</button>
                  </div>
                `;
              }).join('')}
            </div>

            <div class="card" data-panel24="reviews">
              <div class="card-header">
                <h2 class="card-title">Revisões para hoje</h2>
                <button class="btn btn-secondary btn-sm" onclick="App.navigate('planner')">Planejador</button>
              </div>
              ${dueReviews.length === 0 ? `<div class="empty-state" style="padding:24px;"><p>Nenhuma revisão atrasada! 🎉</p></div>` : dueReviews.slice(0, 5).map(c => {
                const sub = State.getSubjectById(c.subjectId);
                return `
                  <div class="academic-review-row" style="padding:10px 0;border-bottom:1px solid var(--border-color);display:flex;justify-content:space-between;align-items:center;gap:10px;">
                    <div>
                      <span class="badge" style="background:${sub?.color || '#64748b'}22;color:${sub?.color || '#64748b'};margin-bottom:4px;">${Utils.escapeHTML(sub?.code || 'Disc')}</span>
                      <div style="font-weight:600;font-size:0.88rem;">${Utils.escapeHTML(c.title)}</div>
                      <div style="font-size:0.76rem;color:var(--text-muted);">Estágio ${c.reviewStage || 1} • Venceu em ${Utils.formatDate(c.nextReviewDate)}</div>
                    </div>
                    <button class="btn btn-success btn-sm" onclick="Actions.completeSpacedReview('${c.id}')">✓ Revisado</button>
                  </div>
                `;
              }).join('')}
               ${typeof Dashboard16!=='undefined'?Dashboard16.flashDue():''}
              ${lowAttendanceSubs.length > 0 ? `<div style="margin-top:14px;padding:10px;border-radius:8px;background:var(--danger-soft);color:var(--danger);font-size:0.82rem;font-weight:600;">⚠️ Atenção: ${lowAttendanceSubs.length} disciplina(s) com frequência abaixo de ${minAtt}%!</div>` : ''}
            </div>
${typeof Dashboard16!=='undefined'?Dashboard16.projects():`<section class="card"><h2 class="card-title">Projetos de pesquisa</h2>${State.projects.slice(0,4).map(p=>`<div class="aurora-list-row"><strong>${Utils.escapeHTML(p.title)}</strong><small>${p.status==='in_progress'?'Em andamento':'Planejamento'}</small></div>`).join('')}</section>`}
          </div>
          <div class="card aurora-deadlines" data-panel24="deadlines" style="margin-bottom:20px;">
            <div class="card-header">
              <div>
                <h2 class="card-title">📅 Prazos, Provas, Trabalhos & Atrasos</h2>
                <p style="font-size:0.8rem;color:var(--text-secondary);margin-top:2px;">Acompanhamento unificado com contagem regressiva de dias.</p>
              </div>
              <div class="academic-actions" style="display:flex;gap:8px;flex-wrap:wrap;">
                ${overdueCount > 0 ? `<span class="badge badge-danger">⚠️ ${overdueCount} Atrasado(s)</span>` : `<span class="badge badge-success">✓ Sem atrasos</span>`}
                <button class="btn btn-secondary btn-sm" onclick="App.navigate('contents')">+ Conteúdo</button>
                <button class="btn btn-secondary btn-sm" onclick="App.navigate('grades')">+ Prova</button>
              </div>
            </div>

            ${deadlineItems.length === 0 ? `
              <div class="empty-state" style="padding:24px;">
                <p>Nenhuma entrega ou prova pendente com prazo cadastrado! 🎉</p>
              </div>
            ` : `
              <div class="table-responsive deadline-table" tabindex="0" role="region" aria-label="Tabela de prazos">
                <table aria-label="Prazos acadêmicos">
                  <thead>
                    <tr><th>Tipo</th><th>Disciplina</th><th>Título</th><th>Data Limite</th><th>Status</th><th>Ação</th></tr>
                  </thead>
                  <tbody>
                    ${deadlineItems.map(item => `
                      <tr style="${item.info.isOverdue ? 'background:var(--danger-soft);' : ''}">
                        <td><span class="badge badge-neutral">${Utils.escapeHTML(item.category)}</span></td>
                        <td>${item.subject ? `<span class="badge" style="background:${item.subject.color}22;color:${item.subject.color};">${Utils.escapeHTML(item.subject.code)}</span>` : `<span style="font-size:0.8rem;color:var(--text-muted);">Geral</span>`}</td>
                        <td><strong>${Utils.escapeHTML(item.title)}</strong></td>
                        <td style="font-family:var(--font-mono);font-size:0.82rem;">${Utils.formatDate(item.dueDate)}</td>
                        <td><span class="badge ${item.info.badgeClass}" style="font-weight:700;">${item.info.isOverdue ? '🚨 ' : '⏳ '}${item.info.label}</span></td>
                        <td><button class="btn btn-secondary btn-sm" onclick="App.navigate('${item.navTarget}')">Abrir</button></td>
                      </tr>
                    `).join('')}
                  </tbody>
                </table>
              </div>
              <ul class="deadline-cards" aria-label="Prazos acadêmicos">
                ${deadlineItems.map(item => `
                  <li class="deadline-card${item.info.isOverdue ? ' deadline-overdue' : ''}">
                    <div class="deadline-card-tags">
                      <span class="badge badge-neutral">${Utils.escapeHTML(item.category)}</span>
                      <span class="badge ${item.info.badgeClass}">${item.info.isOverdue ? '🚨 ' : '⏳ '}${Utils.escapeHTML(item.info.label)}</span>
                    </div>
                    <strong class="deadline-card-title">${Utils.escapeHTML(item.title)}</strong>
                    <div class="deadline-card-subject">Disciplina: ${Utils.escapeHTML(item.subject?.code || 'Geral')}</div>
                    <div class="deadline-card-footer">
                      <span>Data limite: <strong>${Utils.escapeHTML(Utils.formatDate(item.dueDate))}</strong></span>
                      <button class="btn btn-secondary btn-sm" onclick="App.navigate('${item.navTarget}')">Abrir</button>
                    </div>
                  </li>
                `).join('')}
              </ul>
            `}
          </div>

        `;
      },

      auroraCalendar(today, items) {
        const [year,month,day]=today.split('-').map(Number);
        const first=new Date(year,month-1,1), count=new Date(year,month,0).getDate(), offset=(first.getDay()+6)%7;
        const dates=new Set(items.map(i=>i.dueDate));
        return `<div class="aurora-calendar-title">${first.toLocaleDateString('pt-BR',{month:'long',year:'numeric'})}</div><div class="aurora-calendar" role="group" aria-label="Calendário do mês atual">${['Seg','Ter','Qua','Qui','Sex','Sáb','Dom'].map(d=>`<small>${d}</small>`).join('')}${Array.from({length:offset},()=>'<span aria-hidden="true"></span>').join('')}${Array.from({length:count},(_,i)=>{const n=i+1,key=`${year}-${String(month).padStart(2,'0')}-${String(n).padStart(2,'0')}`;return `<span class="${n===day?'today ':''}${dates.has(key)?'has-deadline':''}" aria-label="${n}${n===day?', hoje':''}${dates.has(key)?', com prazo':''}">${n}</span>`;}).join('')}</div>`;
      },
      curriculum() {
        const subjects = State.getFilteredSubjects(true);
        const days = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];

        return `
          <div class="academic-heading" style="display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:20px;flex-wrap:wrap;">
            <div>
              <h2 style="font-size:1.1rem;font-weight:700;">Semestres, Grade & Ementa</h2>
              <p style="font-size:0.84rem;color:var(--text-secondary);">Gerencie períodos letivos, horários e os tópicos programáticos das disciplinas.</p>
            </div>
            <div style="display:flex;gap:10px;flex-wrap:wrap;">
              <button class="btn btn-secondary" onclick="Actions.openSemesterModal()">+ Novo Semestre</button>
              <button class="btn btn-primary" onclick="Actions.openSubjectModal()">+ Nova Disciplina</button>
            </div>
          </div>

          <div class="card" style="margin-bottom:20px;">
            <div class="card-header"><h3 class="card-title">🗓️ Semestres / Períodos</h3></div>
            ${State.semesters.length === 0 ? `<div class="empty-state"><h3>Nenhum semestre cadastrado</h3></div>` : `
              <div class="grid-3 academic-grid">
                ${State.semesters.map(sem => {
                  const count = State.subjects.filter(s => s.semesterId === sem.id).length;
                  const statusMap = { active: ['Em Andamento', 'badge-success'], completed: ['Concluído', 'badge-neutral'], planned: ['Planejado', 'badge-primary'] };
                  const [stLabel, stClass] = statusMap[sem.status] || ['Ativo', 'badge-primary'];
                  return `
                    <div style="border:1px solid var(--border-color);border-radius:var(--radius-sm);padding:14px;background:var(--bg-surface-2);">
                      <div style="display:flex;justify-content:space-between;align-items:start;gap:8px;">
                        <strong style="font-size:0.95rem;">${Utils.escapeHTML(sem.name)}</strong>
                        <span class="badge ${stClass}">${stLabel}</span>
                      </div>
                      <div style="font-size:0.78rem;color:var(--text-muted);margin:6px 0 10px;">${Utils.formatDate(sem.startDate)} até ${Utils.formatDate(sem.endDate)} • ${count} disciplina(s)</div>
                      <div class="academic-actions" style="display:flex;gap:8px;">
                        <button class="btn btn-secondary btn-sm" onclick="App.changeActiveSemester('${sem.id}')">Filtrar</button>
                        <button class="btn btn-secondary btn-sm" onclick="Actions.openSemesterModal('${sem.id}')">Editar</button>
                        <button class="btn btn-danger btn-sm" onclick="Actions.deleteSemester('${sem.id}')">Excluir</button>
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>
            `}
          </div>

          <div class="card" style="margin-bottom:20px;">
            <div class="card-header"><h3 class="card-title">🕒 Grade Horária Semanal</h3></div>
            <div class="schedule-grid academic-schedule" aria-label="Grade horária por dia">
              ${days.map(day => {
                const daySubs = subjects.filter(s => !s.archived && s.day === day);
                return `
                  <div class="schedule-day-col">
                    <div class="schedule-day-title">${day}</div>
                    ${daySubs.length === 0 ? `<div style="font-size:0.76rem;color:var(--text-muted);text-align:center;padding-top:16px;">Livre</div>` :
                      daySubs.map(sub => `
                        <div style="background:var(--bg-surface);border-left:4px solid ${sub.color};border-radius:6px;padding:8px;margin-bottom:8px;border:1px solid var(--border-color);">
                          <div style="font-size:0.72rem;font-weight:700;color:${sub.color};">${Utils.escapeHTML(sub.code)}</div>
                          <div style="font-size:0.8rem;font-weight:600;line-height:1.25;margin:2px 0;">${Utils.escapeHTML(sub.name)}</div>
                          <div style="font-size:0.72rem;color:var(--text-muted);">${Utils.escapeHTML(sub.time || '')} ${sub.room ? '• ' + Utils.escapeHTML(sub.room) : ''}</div>
                        </div>
                      `).join('')}
                  </div>
                `;
              }).join('')}
            </div>
          </div>

          <div class="card">
            <div class="card-header"><h3 class="card-title">📘 Disciplinas & Tópicos de Ementa (${subjects.length})</h3></div>
            ${subjects.length === 0 ? `<div class="empty-state"><h3>Nenhuma disciplina neste filtro</h3></div>` : `
              <div class="grid-3 academic-grid">
                ${subjects.map(sub => {
                  const sem = State.getSemesterById(sub.semesterId);
                  const topics = sub.topics || [];
                  const doneTopics = topics.filter(t => t.completed).length;

                  return `
                    <div style="border:1px solid var(--border-color);border-top:4px solid ${sub.color};border-radius:var(--radius-sm);padding:16px;background:var(--bg-surface-2);display:flex;flex-direction:column;justify-content:space-between;gap:12px;">
                      <div>
                        <div style="display:flex;justify-content:space-between;align-items:center;">
                          <span class="badge" style="background:${sub.color}22;color:${sub.color};">${Utils.escapeHTML(sub.code)}</span>
                          <span style="font-size:0.75rem;color:var(--text-muted);">${sub.credits || 0} créditos</span>
                        </div>
                        <h4 style="font-size:0.98rem;margin:8px 0 4px;">${Utils.escapeHTML(sub.name)}${sub.archived?' (Arquivada)':''}</h4>
                        <div style="font-size:0.78rem;color:var(--text-secondary);margin-bottom:10px;">${Utils.escapeHTML(sem?.name || '')} • ${Utils.escapeHTML(sub.day || '')} ${Utils.escapeHTML(sub.time || '')}</div>

                        <div style="background:var(--bg-surface);border:1px solid var(--border-color);border-radius:8px;padding:10px;">
                          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
                            <span style="font-size:0.75rem;font-weight:700;color:var(--text-secondary);">📑 Tópicos (${doneTopics}/${topics.length})</span>
                            <button class="btn btn-primary btn-sm" style="padding:2px 8px;font-size:0.72rem;" onclick="Actions.openTopicModal('${sub.id}')">+ Tópico</button>
                          </div>
                          ${topics.length === 0 ? `<div style="font-size:0.75rem;color:var(--text-muted);">Nenhum tópico.</div>` : `
                            <div style="display:flex;flex-direction:column;gap:5px;max-height:145px;overflow-y:auto;">
                              ${topics.map(t => `
                                <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;font-size:0.79rem;padding:4px 6px;border-radius:6px;background:var(--bg-surface-2);">
                                  <label style="display:flex;align-items:center;gap:6px;cursor:pointer;flex:1;min-width:0;">
                                    <input type="checkbox" ${t.completed ? 'checked' : ''} onchange="Actions.toggleSubjectTopic('${sub.id}', '${t.id}')" />
                                    <span style="${t.completed ? 'text-decoration:line-through;color:var(--text-muted);' : ''}overflow-wrap:anywhere;min-width:0;" title="${Utils.escapeHTML(t.title)}">${Utils.escapeHTML(t.title)}</span>
                                  </label>
                                  <button onclick="Actions.deleteSubjectTopic('${sub.id}', '${t.id}')" style="color:var(--danger);font-size:0.75rem;padding:0 4px;" aria-label="Remover tópico" title="Remover">✕</button>
                                </div>
                              `).join('')}
                            </div>
                          `}
                        </div>
                      </div>
                      <div class="academic-actions" style="display:flex;gap:8px;flex-wrap:wrap;">
                        <button class="btn btn-primary btn-sm" onclick="Learning.open('${sub.id}')">Central de aprendizagem</button><button class="btn btn-secondary btn-sm" onclick="Actions.openSubjectModal('${sub.id}')">Editar</button>
                        <button class="btn btn-danger btn-sm" onclick="Actions.deleteSubject('${sub.id}')">Excluir</button><button class="btn btn-secondary btn-sm" onclick="Integrity.archive('subjects','${sub.id}')">${sub.archived?'Reativar':'Arquivar'}</button>
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>
            `}
          </div>
        `;
      },

      contents() {
        const subjects = State.getFilteredSubjects();
        const subjectIds = new Set(subjects.map(s => s.id));
        const allItems = State.contents.filter(c => subjectIds.has(c.subjectId));
        const items = typeof Academic27!=='undefined'?Academic27.filter(allItems,subjects):allItems;

        return `
          <div class="academic-heading" style="display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:20px;flex-wrap:wrap;">
            <div>
              <h2 style="font-size:1.1rem;font-weight:700;">Conteúdos & Atividades</h2>
              <p style="font-size:0.84rem;color:var(--text-secondary);">Vincule tópicos e múltiplos livros da Biblioteca a cada conteúdo.</p>
            </div>
            <button class="btn btn-primary" onclick="Actions.openContentModal()">+ Novo Conteúdo</button>
          </div>

          ${typeof Academic27!=='undefined'?Academic27.toolbar(allItems,subjects,items.length):''}
          ${items.length === 0 ? `<div class="empty-state"><h3>${allItems.length?'Nenhum conteúdo corresponde aos filtros':'Nenhum conteúdo cadastrado'}</h3>${allItems.length&&typeof Academic27!=='undefined'?'<button class="btn btn-secondary" onclick="Academic27.resetFilters()">Limpar filtros</button>':''}</div>` : `
            <div class="grid-3 academic-grid">
              ${items.map(item => {
                const sub = State.getSubjectById(item.subjectId);
                const topic = item.topicId ? State.getTopicById(item.topicId) : null;
                const linkedBooks = (item.bookIds || []).map(bid => State.books.find(b => b.id === bid)).filter(Boolean);
                const isDone = item.status === 'completed';
                const deadlineInfo = Utils.getDeadlineBadgeInfo(item.dueDate);

                return `
                  <div class="card" style="display:flex;flex-direction:column;justify-content:space-between;gap:14px;">
                    <div>
                      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;flex-wrap:wrap;">
                        <span class="badge" style="background:${sub?.color || '#64748b'}22;color:${sub?.color || '#64748b'};">${Utils.escapeHTML(sub?.code || 'Disc')}</span>
                        <div style="display:flex;gap:5px;align-items:center;">
                          ${!isDone && item.dueDate ? `<span class="badge ${deadlineInfo.badgeClass}">${deadlineInfo.label}</span>` : ''}
                          <span class="badge ${isDone ? 'badge-success' : 'badge-warning'}">${isDone ? 'Concluído' : 'Pendente'}</span>
                        </div>
                      </div>

                      <h3 style="font-size:0.96rem;margin-bottom:4px;">${Utils.escapeHTML(item.title)}</h3>
                      ${topic ? `<div style="font-size:0.76rem;color:var(--primary);font-weight:600;margin-bottom:4px;">📑 Tópico: ${Utils.escapeHTML(topic.title)}</div>` : ''}
                      <div style="font-size:0.78rem;color:var(--text-muted);margin-bottom:10px;">
                        Tipo: ${Utils.escapeHTML(item.type || 'Estudo')} • Prazo: ${Utils.formatDate(item.dueDate)}
                        ${item.nextReviewDate ? ` • Revisão: ${Utils.formatDate(item.nextReviewDate)}` : ''}
                      </div>

                      <div style="background:var(--bg-surface-2);border:1px solid var(--border-color);border-radius:8px;padding:10px;">
                        <div style="font-size:0.74rem;font-weight:700;color:var(--text-secondary);margin-bottom:6px;">📚 Livros Vinculados (${linkedBooks.length}):</div>
                        ${linkedBooks.length === 0 ? `<div style="font-size:0.76rem;color:var(--text-muted);">Nenhum livro.</div>` :
                          linkedBooks.map(b => `
                            <div class="academic-book-row" style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:5px;font-size:0.8rem;">
                              <span style="overflow-wrap:anywhere;min-width:0;">${Utils.escapeHTML(b.title)}</span>
                              <button class="btn btn-primary btn-sm" style="padding:3px 8px;font-size:0.72rem;" onclick="PDFReader.openBook('${b.id}', ${item.targetPage || b.currentPage || 1})">Abrir</button>
                            </div>
                          `).join('')
                        }
                      </div>
                    </div>

                    <div class="academic-actions" style="display:flex;gap:8px;flex-wrap:wrap;border-top:1px solid var(--border-color);padding-top:10px;">
                      <button class="btn btn-success btn-sm" onclick="Actions.toggleContentStatus('${item.id}')">${isDone ? 'Reabrir' : '✓ Concluir'}</button>
                      <button class="btn btn-primary btn-sm" onclick="ContentLearning.open('${item.id}')">Aprender</button><button class="btn btn-secondary btn-sm" onclick="Actions.openContentModal('${item.id}')">Editar</button>
                      <button class="btn btn-danger btn-sm" onclick="Actions.deleteContent('${item.id}')">Excluir</button>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          `}
        `;
      },

      library() {
        return `
          <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:20px;flex-wrap:wrap;">
            <div>
              <h2 style="font-size:1.1rem;font-weight:700;">Biblioteca Digital & Acervo PDF</h2>
              <p style="font-size:0.84rem;color:var(--text-secondary);">Armazenamento local seguro no IndexedDB com leitor PDF.js e marcadores.</p>
            </div>
            <button class="btn btn-primary" onclick="Actions.openBookModal()">+ Importar PDF / Livro</button>
          </div>

          ${State.books.length === 0 ? `<div class="empty-state"><h3>Sua Biblioteca está vazia</h3><p>Importe arquivos PDF para ler offline e vincular às suas disciplinas.</p></div>` : `
            <div class="grid-3 companion-grid">
              ${State.books.slice().sort((a,b)=>Number(!!a.archived)-Number(!!b.archived)).map(b => {
                const pct = b.totalPages ? Math.min(100, Math.round(((b.currentPage || 1) / b.totalPages) * 100)) : 0;
                const linkedSubjects = (b.subjectIds || []).map(id => State.getSubjectById(id)).filter(Boolean);

                return `
                  <div class="card companion-card" style="display:flex;flex-direction:column;justify-content:space-between;gap:14px;">
                    <div>
                      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;flex-wrap:wrap;">
                        <span class="badge ${b.hasBinary ? 'badge-success' : 'badge-warning'}">${b.hasBinary ? 'PDF Offline Pronto' : 'Referência — sem PDF local'}</span>
                      </div>

                      <h3 style="font-size:0.98rem;margin-bottom:4px;">${Utils.escapeHTML(b.title)}${b.archived?' (Arquivado)':''}</h3>
                      <div style="font-size:0.8rem;color:var(--text-secondary);margin-bottom:10px;">${Utils.escapeHTML(b.author || 'Autor N/D')}</div>

                      <div style="background:var(--bg-surface-2);border:1px solid var(--border-color);border-radius:8px;padding:9px;margin-bottom:12px;font-size:0.76rem;">
                        <strong>Disciplinas:</strong>
                        ${linkedSubjects.length === 0 ? '<span style="color:var(--text-muted);">Nenhuma</span>' :
                          linkedSubjects.map(s => `<span class="badge" style="background:${s.color}22;color:${s.color};padding:1px 7px;font-size:0.7rem;margin:1px;">${Utils.escapeHTML(s.code)}</span>`).join('')}
                      </div>

                      <div style="font-size:0.78rem;color:var(--text-muted);display:flex;justify-content:space-between;margin-bottom:4px;">
                        <span>Pág. ${b.currentPage || 1} / ${b.totalPages || '?'}</span>
                        <span>${pct}%</span>
                      </div>
                      <div class="progress-track"><div class="progress-fill" style="width:${pct}%;background:var(--primary);"></div></div>
                      ${b.fileSize ? `<div style="font-size:0.72rem;color:var(--text-muted);margin-top:6px;">Tamanho: ${Utils.formatBytes(b.fileSize)}</div>` : ''}
                    </div>

                    <div style="display:flex;gap:8px;flex-wrap:wrap;border-top:1px solid var(--border-color);padding-top:10px;">
                      <button class="btn btn-primary btn-sm" onclick="PDFReader.openBook('${b.id}')">📖 Ler Agora</button>
                      <button class="btn btn-secondary btn-sm" onclick="Actions.openBookModal('${b.id}')">Editar</button><button class="btn btn-secondary btn-sm" onclick="App.navigate('settings');document.getElementById('drivePdfBook') && (document.getElementById('drivePdfBook').value=this.dataset.book)" data-book="${Utils.escapeHTML(b.id)}">PDF no Drive</button>
                      <button class="btn btn-danger btn-sm" onclick="Actions.deleteBook('${b.id}')">Excluir</button><button class="btn btn-secondary btn-sm" onclick="Integrity.removePDF('${b.id}')">Remover PDF local</button><button class="btn btn-secondary btn-sm" onclick="Integrity.archive('books','${b.id}')">${b.archived?'Reativar':'Arquivar'}</button>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          `}
        `;
      },

      notebook() {
        const subjects = State.getFilteredSubjects();
        const subjectIds = new Set(subjects.map(s => s.id));
        const notes = State.notes.filter(n => !n.subjectId || subjectIds.has(n.subjectId));

        return `
          <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:20px;flex-wrap:wrap;">
            <div>
              <h2 style="font-size:1.1rem;font-weight:700;">Caderno de Conhecimentos</h2>
              <p style="font-size:0.84rem;color:var(--text-secondary);">Fichamentos estruturados, compilação de fórmulas e referências bibliográficas.</p>
            </div>
            <button class="btn btn-primary" onclick="Actions.openNoteModal()">+ Novo Fichamento</button>
          </div>

          ${notes.length === 0 ? `<div class="empty-state"><h3>Nenhuma anotação cadastrada</h3></div>` : `
            <div class="grid-2 companion-grid">
              ${notes.map(n => {
                const sub = State.getSubjectById(n.subjectId);
                const refs = (n.bookIds || []).map(id => State.books.find(b => b.id === id)).filter(Boolean);
                return `
                  <div class="card companion-card" style="display:flex;flex-direction:column;justify-content:space-between;gap:12px;">
                    <div>
                      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;">
                        <span class="badge badge-primary">${Utils.escapeHTML(n.category || 'Fichamento')}</span>
                        ${sub ? `<span class="badge" style="background:${sub.color}22;color:${sub.color};">${Utils.escapeHTML(sub.code)}</span>` : ''}
                      </div>
                      <h3 style="font-size:1rem;margin-bottom:6px;">${Utils.escapeHTML(n.title)}</h3>
                      <p style="font-size:0.86rem;color:var(--text-secondary);white-space:pre-wrap;">${Utils.escapeHTML(n.content)}</p>
                      ${refs.length ? `<div class="note-references"><strong>Referências:</strong><ul>${refs.map(b=>`<li>${Utils.escapeHTML(b.title)}${b.author ? ` — ${Utils.escapeHTML(b.author)}` : ''}</li>`).join('')}</ul></div>` : ''}
                      ${n.formula ? `<div class="formula-box">${Utils.escapeHTML(n.formula)}</div>` : ''}
                    </div>
                    <div style="display:flex;justify-content:space-between;align-items:center;border-top:1px solid var(--border-color);padding-top:10px;">
                      <span style="font-size:0.74rem;color:var(--text-muted);">Atualizado em ${Utils.formatDate(n.updatedAt)}</span>
                      <div style="display:flex;gap:8px;">
                        <button class="btn btn-secondary btn-sm" onclick="Actions.openNoteModal('${n.id}')">Editar</button>
                        <button class="btn btn-danger btn-sm" onclick="Actions.deleteNote('${n.id}')">Excluir</button>
                      </div>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          `}
        `;
      },

      grades() {
        const subjects = State.getFilteredSubjects();
        const minGrade = State.config?.minPassingGrade || 7.0;

        return `
          <div class="academic-heading" style="display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:20px;flex-wrap:wrap;">
            <div>
              <h2 style="font-size:1.1rem;font-weight:700;">Controle de Notas & Avaliações</h2>
              <p style="font-size:0.84rem;color:var(--text-secondary);">Cálculo ponderado automático (Média mínima: ${minGrade.toFixed(1)}).</p>
            </div>
            <button class="btn btn-primary" onclick="Actions.openGradeModal()">+ Lançar Avaliação</button>
          </div>

          ${subjects.length === 0 ? `<div class="empty-state"><h3>Cadastre disciplinas primeiro</h3></div>` : `
            <div class="grid-2 academic-grid">
              ${subjects.map(sub => {
                const subGrades = State.grades.filter(g => g.subjectId === sub.id);
                const validGrades = subGrades.filter(g => g.score !== '' && g.score !== null && !isNaN(parseFloat(g.score)));
                let avg = null;
                if (validGrades.length > 0) {
                  const totalW = validGrades.reduce((acc, g) => acc + (parseFloat(g.weight) || 1), 0);
                  const sum = validGrades.reduce((acc, g) => acc + (parseFloat(g.score) * (parseFloat(g.weight) || 1)), 0);
                  avg = sum / totalW;
                }
                const statusBadge = avg === null
                  ? `<span class="badge badge-neutral">Sem notas</span>`
                  : avg >= minGrade
                    ? `<span class="badge badge-success">Média: ${avg.toFixed(2)} (Aprovado)</span>`
                    : `<span class="badge badge-danger">Média: ${avg.toFixed(2)} (Atenção)</span>`;

                return `
                  <div class="card">
                    <div class="card-header">
                      <div>
                        <span style="font-size:0.75rem;font-weight:700;color:${sub.color};">${Utils.escapeHTML(sub.code)}</span>
                        <h3 style="font-size:0.98rem;">${Utils.escapeHTML(sub.name)}</h3>
                      </div>
                      ${statusBadge}
                    </div>

                    ${subGrades.length === 0 ? `<p style="font-size:0.82rem;color:var(--text-muted);">Nenhuma avaliação.</p>` : `
                      <div class="table-responsive academic-grade-table" tabindex="0" role="region" aria-label="Avaliações">
                        <table aria-label="Notas e avaliações">
                          <thead><tr><th>Avaliação</th><th>Peso</th><th>Nota</th><th>Ações</th></tr></thead>
                          <tbody>
                            ${subGrades.map(g => `
                              <tr>
                                <td><strong>${Utils.escapeHTML(g.title)}</strong><div style="font-size:0.72rem;color:var(--text-muted);">${Utils.formatDate(g.date)}</div></td>
                                <td data-label="Peso">${g.weight || 1}</td>
                                <td data-label="Nota"><strong>${g.score !== '' && g.score !== null ? Number(g.score).toFixed(1) : 'Pendente'}</strong></td>
                                <td data-label="Ações" class="academic-grade-actions">
                                  <button class="btn btn-secondary btn-sm" aria-label="Editar avaliação" onclick="Actions.openGradeModal('${g.id}')">✎</button>
                                  <button class="btn btn-danger btn-sm" aria-label="Excluir avaliação" onclick="Actions.deleteGrade('${g.id}')">✕</button>
                                </td>
                              </tr>
                            `).join('')}
                          </tbody>
                        </table>
                      </div>
                    `}
                  </div>
                `;
              }).join('')}
            </div>
          `}
        `;
      },

      attendance() {
        const subjects = State.getFilteredSubjects();
        const minPct = State.config?.minAttendancePct || 75;

        return `
          <div class="academic-heading" style="display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:20px;flex-wrap:wrap;">
            <div>
              <h2 style="font-size:1.1rem;font-weight:700;">Controle de Frequência & Faltas</h2>
              <p style="font-size:0.84rem;color:var(--text-secondary);">Monitoramento do limite mínimo de ${minPct}% de presença.</p>
            </div>
          </div>

          ${subjects.length === 0 ? `<div class="empty-state"><h3>Nenhuma disciplina encontrada</h3></div>` : `
            <div class="grid-3 academic-grid">
              ${subjects.map(sub => {
                const att = State.attendance.find(a => a.subjectId === sub.id) || { subjectId: sub.id, totalClasses: 0, absences: 0 };
                const total = parseInt(att.totalClasses || 0, 10);
                const abs = parseInt(att.absences || 0, 10);
                const present = Math.max(0, total - abs);
                const pct = total > 0 ? (present / total) * 100 : 100;
                const isDanger = total > 0 && pct < minPct;
                const isWarning = total > 0 && pct >= minPct && pct < (minPct + 7);
                const barColor = isDanger ? 'var(--danger)' : isWarning ? 'var(--warning)' : 'var(--success)';

                return `
                  <div class="card">
                    <div style="display:flex;justify-content:space-between;align-items:start;gap:8px;margin-bottom:10px;">
                      <div>
                        <span style="font-size:0.75rem;font-weight:700;color:${sub.color};">${Utils.escapeHTML(sub.code)}</span>
                        <h3 style="font-size:0.96rem;">${Utils.escapeHTML(sub.name)}</h3>
                      </div>
                      <span class="badge ${isDanger ? 'badge-danger' : isWarning ? 'badge-warning' : 'badge-success'}">${pct.toFixed(1)}%</span>
                    </div>

                    <div class="progress-track" style="margin-bottom:10px;">
                      <div class="progress-fill" style="width:${Math.min(100, pct)}%;background:${barColor};"></div>
                    </div>

                    <div class="academic-attendance-stats" style="display:flex;justify-content:space-between;font-size:0.82rem;color:var(--text-secondary);margin-bottom:14px;">
                      <span>Aulas: <strong>${total}</strong></span>
                      <span>Faltas: <strong style="color:${isDanger ? 'var(--danger)' : 'inherit'}">${abs}</strong></span>
                    </div>

                    ${isDanger ? `<div style="font-size:0.76rem;color:var(--danger);background:var(--danger-soft);padding:6px 10px;border-radius:6px;margin-bottom:12px;font-weight:600;">⚠️ Abaixo de ${minPct}%!</div>` : ''}

                    <div class="academic-actions" style="display:flex;gap:8px;flex-wrap:wrap;">
                      <button class="btn btn-secondary btn-sm" onclick="Actions.adjustAttendance('${sub.id}', 1, 0)">+1 Aula</button>
                      <button class="btn btn-danger btn-sm" onclick="Actions.adjustAttendance('${sub.id}', 1, 1)">+1 Falta</button>
                      <button class="btn btn-secondary btn-sm" onclick="Actions.openAttendanceEditModal('${sub.id}')">Ajustar</button>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          `}
        `;
      },

      projects() {
        const columns = [
          { key: 'backlog', label: '📌 Planejamento' },
          { key: 'in_progress', label: '🔬 Em Execução' },
          { key: 'review', label: '📝 Revisão' },
          { key: 'done', label: '✅ Entregue' }
        ];

        return `
          <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:20px;flex-wrap:wrap;">
            <div>
              <h2 style="font-size:1.1rem;font-weight:700;">Projetos & Iniciação Científica</h2>
              <p style="font-size:0.84rem;color:var(--text-secondary);">Quadro Kanban para pesquisas e trabalhos acadêmicos.</p>
            </div>
            <button class="btn btn-primary" onclick="Actions.openProjectModal()">+ Novo Projeto</button>
          </div>

          <div class="kanban-board companion-grid">
            ${columns.map(col => {
              const items = State.projects.filter(p => (p.status || 'backlog') === col.key);
              return `
                <div class="kanban-col">
                  <div class="kanban-col-header">
                    <span>${col.label}</span>
                    <span class="badge badge-neutral">${items.length}</span>
                  </div>
                  ${items.length === 0 ? `<div style="font-size:0.78rem;color:var(--text-muted);text-align:center;padding:20px 0;">Vazio</div>` :
                    items.map(p => {
                      const sub = State.getSubjectById(p.subjectId);
                      const dl = Utils.getDeadlineBadgeInfo(p.deadline);
                      return `
                        <div class="kanban-card">
                          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;gap:4px;flex-wrap:wrap;">
                            <span class="badge" style="background:${sub?.color || '#64748b'}22;color:${sub?.color || '#64748b'};">${Utils.escapeHTML(sub?.code || 'Geral')}</span>
                            ${col.key !== 'done' && p.deadline ? `<span class="badge ${dl.badgeClass}" style="font-size:0.68rem;">${dl.label}</span>` : ''}
                          </div>
                          <h4 style="font-size:0.9rem;margin-bottom:4px;">${Utils.escapeHTML(p.title)}</h4>
                          <p style="font-size:0.78rem;color:var(--text-secondary);margin-bottom:8px;">${Utils.escapeHTML(p.description || '')}</p>
                          <div style="display:flex;gap:6px;flex-wrap:wrap;">
                            <button class="btn btn-secondary btn-sm" onclick="Actions.openProjectModal('${p.id}')">Editar</button>
                            <button class="btn btn-danger btn-sm" onclick="Actions.deleteProject('${p.id}')">✕</button>
                          </div>
                        </div>
                      `;
                    }).join('')
                  }
                </div>
              `;
            }).join('')}
          </div>
        `;
      },

      station() { return StudyStation.render() + (StudyStation.focus&&StudyStation.draft?'':Productivity.render()); },
      planner() { return Planning.render(); },
      reviewPlanner() {
        const today = Utils.todayISO();
        const dailyHours = State.config?.dailyStudyHours || 4;
        const subjects = State.getFilteredSubjects();
        const subjectIds = new Set(subjects.map(s => s.id));
        const allContents = State.contents.filter(c => subjectIds.has(c.subjectId));

        const dueToday = allContents.filter(c => c.nextReviewDate && c.nextReviewDate <= today);
        const upcoming = allContents.filter(c => c.nextReviewDate && c.nextReviewDate > today)
          .sort((a, b) => a.nextReviewDate.localeCompare(b.nextReviewDate));

        return `
          <div class="grid-kpi academic-kpi">
            <div class="kpi-card">
              <div class="kpi-label"><span>Meta Diária</span><span>⏳</span></div>
              <div class="kpi-value">${dailyHours}h / dia</div>
              <div class="kpi-sub">${dailyHours * 7}h semanais</div>
            </div>
            <div class="kpi-card">
              <div class="kpi-label"><span>Revisões Pendentes</span><span>🔥</span></div>
              <div class="kpi-value" style="color:${dueToday.length ? 'var(--warning)' : 'var(--success)'}">${dueToday.length}</div>
              <div class="kpi-sub">Espaçamento ativo</div>
            </div>
            <div class="kpi-card">
              <div class="kpi-label"><span>Agendadas</span><span>📅</span></div>
              <div class="kpi-value">${upcoming.length}</div>
              <div class="kpi-sub">Retenção de longo prazo</div>
            </div>
          </div>

          <div class="grid-2 academic-grid">
            <div class="card companion-card">
              <div class="card-header"><h3 class="card-title">🧠 Fila de Revisão de Hoje</h3></div>
              ${dueToday.length === 0 ? `<div class="empty-state" style="padding:20px;"><p>Tudo em dia! Conclua conteúdos para gerar revisões.</p></div>` :
                dueToday.map(c => {
                  const sub = State.getSubjectById(c.subjectId);
                  return `
                    <div class="academic-review-row" style="padding:10px 0;border-bottom:1px solid var(--border-color);display:flex;justify-content:space-between;align-items:center;gap:10px;">
                      <div>
                        <span class="badge" style="background:${sub?.color || '#64748b'}22;color:${sub?.color || '#64748b'};">${Utils.escapeHTML(sub?.code || 'Tópico')}</span>
                        <div style="font-weight:600;font-size:0.9rem;margin-top:3px;">${Utils.escapeHTML(c.title)}</div>
                        <div style="font-size:0.75rem;color:var(--text-muted);">Estágio ${c.reviewStage || 1} • Venceu em ${Utils.formatDate(c.nextReviewDate)}</div>
                      </div>
                      <button class="btn btn-success btn-sm" onclick="Actions.completeSpacedReview('${c.id}')">✓ Concluir</button>
                    </div>
                  `;
                }).join('')
              }
            </div>

            <div class="card companion-card">
              <div class="card-header"><h3 class="card-title">📆 Próximas Revisões</h3></div>
              ${upcoming.length === 0 ? `<div class="empty-state" style="padding:20px;"><p>Nenhuma revisão futura.</p></div>` :
                upcoming.slice(0, 8).map(c => {
                  const sub = State.getSubjectById(c.subjectId);
                  return `
                    <div class="academic-review-row" style="padding:10px 0;border-bottom:1px solid var(--border-color);display:flex;justify-content:space-between;align-items:center;">
                      <div>
                        <div style="font-weight:600;font-size:0.88rem;">${Utils.escapeHTML(c.title)}</div>
                        <div style="font-size:0.75rem;color:var(--text-muted);">${Utils.escapeHTML(sub?.name || '')} • Estágio ${c.reviewStage || 1}</div>
                      </div>
                      <span class="badge badge-primary">${Utils.formatDate(c.nextReviewDate)}</span>
                    </div>
                  `;
                }).join('')
              }
            </div>
          </div>
        `;
      },

      settings() {
        const cfg = State.config || {};
        const isSynced = GoogleDrive.connected();
        return `
          <div class="grid-2 companion-grid settings-grid">${typeof Experience25!=='undefined'?Experience25.settingsPanels():''}${typeof Mobile26!=='undefined'?Mobile26.settingsPanel():''}${globalThis.Profile23?.panel()||''}
            <div class="card" style="grid-column:1/-1;display:flex;flex-direction:column;gap:12px;">
              <h3 class="card-title">Dispositivo e conectividade</h3>
              <p id="deviceStatus" role="status">${DeviceIntegration.summary()}</p>
              <p style="color:var(--text-secondary)">O estado da rede não garante acesso ao Google Drive. Dados locais permanecem disponíveis.</p>
              <div class="toolbar" style="display:flex;flex-wrap:wrap;gap:8px">
                <button class="btn btn-secondary" onclick="DeviceIntegration.inspect()">Diagnóstico do dispositivo</button>
                ${DeviceIntegration.canPersist()?'<button class="btn btn-secondary" onclick="DeviceIntegration.persist()">Solicitar armazenamento persistente</button>':''}
                ${DeviceIntegration.canShare()?'<button class="btn btn-secondary" onclick="DeviceIntegration.share()">Compartilhar arquivo selecionado</button>':''}
              </div>
              <p id="deviceDetails" role="status" style="white-space:pre-line;overflow-wrap:anywhere"></p>
            </div>
            <!-- Painel de Privacidade & Sincronização Google Drive -->
            <div class="card" style="display:flex;flex-direction:column;gap:16px;">
              <div>
                <h3 class="card-title" style="margin-bottom:6px;">🔒 Privacidade & Sincronização com Google Drive</h3><button class="btn btn-secondary" onclick="Integrity.panel()">Verificar integridade acadêmica</button>
                <p style="font-size:0.84rem;color:var(--text-secondary);">
                  Na <strong>órbita</strong>, seus dados acadêmicos e PDFs ficam no banco de dados local separado por espaço (<strong>IndexedDB</strong>) do seu navegador. A sincronização e o Web Push são opcionais e enviam os dados necessários aos serviços escolhidos.
                </p>
              </div>

              <div style="background:var(--bg-surface-2);border:1px solid var(--border-color);border-radius:var(--radius-sm);padding:14px;display:flex;flex-direction:column;gap:10px;">
                <div style="display:flex;justify-content:space-between;align-items:center;">
                  <span style="font-weight:600;font-size:0.9rem;">Google Drive (Conta Pessoal)</span>
                  <span class="badge ${isSynced ? 'badge-success' : 'badge-neutral'}">${isSynced ? 'Acesso autorizado' : 'Desconectado'}</span>
                </div>
                <p style="font-size:0.78rem;color:var(--text-muted);">
                  Prepare uma pasta privada no seu Drive. Envie ou baixe cópias acadêmicas manualmente. PDFs podem ser transferidos individualmente. A conexão expira e precisa ser renovada.
                </p>
                <div>
                  <button class="btn ${isSynced ? 'btn-secondary' : 'btn-primary'}" onclick="BackupManager.toggleGoogleDriveSync()" ${GoogleDrive.busy ? 'disabled' : ''}>
                    ${isSynced ? 'Desconectar Conta Google' : GoogleDrive.busy ? 'Aguardando autorização…' : 'Conectar Google Drive'}
                  </button>
                </div>
                ${isSynced ? `<div>
                  <button class="btn btn-secondary" onclick="GoogleDrive.prepareStorage()" ${(GoogleDrive.storageBusy || GoogleDrive.syncBusy) ? 'disabled' : ''}>${GoogleDrive.storageBusy ? 'Preparando…' : GoogleDrive.storage ? 'Verificar pastas novamente' : 'Preparar armazenamento no Drive'}</button>
                  <p style="font-size:0.78rem;margin-top:8px;">${GoogleDrive.storage ? 'Estrutura privada verificada: Dados acadêmicos, PDFs e Backups.' : 'Armazenamento ainda não verificado nesta sessão.'}</p>
                  ${GoogleDrive.storage ? `<a href="https://drive.google.com/drive/folders/${encodeURIComponent(GoogleDrive.storage.root.id)}" target="_blank" rel="noopener noreferrer">Abrir pasta no Google Drive</a>` : ''}
                  ${GoogleDrive.storage ? `<div style="margin-top:12px;display:flex;flex-wrap:wrap;gap:8px;">
                    <button class="btn btn-primary" onclick="GoogleDrive.sync('send')" ${GoogleDrive.syncBusy ? 'disabled' : ''}>Enviar cópia acadêmica</button>
                    <button class="btn btn-secondary" onclick="GoogleDrive.sync('download')" ${GoogleDrive.syncBusy ? 'disabled' : ''}>Baixar última cópia</button>
                    <p style="font-size:0.78rem;">Cada envio cria uma nova versão. Baixar não altera dados locais. Para aplicar a cópia, exporte antes um ZIP e use Restaurar Backup (JSON). PDFs não são transferidos na cópia acadêmica.</p>
                    <div style="width:100%"><label for="drivePdfBook">PDF individual — selecione um livro</label><select id="drivePdfBook" class="form-control">${State.books.map(b=>`<option value="${Utils.escapeHTML(b.id)}">${Utils.escapeHTML(b.title)}</option>`).join('')}</select></div>
                    <button class="btn btn-primary" onclick="GoogleDrive.pdf('send')" ${GoogleDrive.syncBusy ? 'disabled' : ''}>Enviar PDF selecionado</button>
                    <button class="btn btn-secondary" onclick="GoogleDrive.pdf('download')" ${GoogleDrive.syncBusy ? 'disabled' : ''}>Recuperar PDF selecionado</button>
                    <p>Limite de 100 MB por PDF. A recuperação não substitui arquivos locais.</p>
                  </div>` : ''}
                </div>` : ''}
                    <div style="width:100%;border-top:1px solid var(--border-color);padding-top:10px"><strong>Sincronização acadêmica protegida</strong><p id="driveSyncStatus">${Utils.escapeHTML(!isSynced?(GoogleDrive.auto?'Sincronização automática pausada: reconecte sua conta Google.':'Conecte sua conta Google.'):!GoogleDrive.storage?'Prepare o armazenamento no Drive.':GoogleDrive.syncStatus)}</p><button class="btn btn-primary" ${(!isSynced || !GoogleDrive.storage) ? 'disabled' : ''} onclick="GoogleDrive.reconcile('check')">Sincronizar agora</button> <button class="btn btn-secondary" ${(!isSynced || !GoogleDrive.storage) ? 'disabled' : ''} onclick="GoogleDrive.reconcile('pull')">Aplicar versão remota</button> <button id="driveAutoButton" class="btn btn-secondary" ${(!GoogleDrive.auto && (!isSynced || !GoogleDrive.storage)) ? 'disabled' : ''} onclick="GoogleDrive.toggleAuto()">${GoogleDrive.auto?'Desativar sincronização automática':'Ativar sincronização automática'}</button><p>Preferência mantida nesta aba após recarregar; reconexão e verificação da mesma pasta são necessárias. Desconectar explicitamente desativa a sincronização. Verificação automática a cada 15 segundos com a página visível; falhas usam espera progressiva. Envio e recebimento automáticos quando há base comum e nenhuma alteração concorrente. Recebimento aguarda o fim de edições abertas. Conflitos bloqueiam a sincronização. Autorização expirada exige reconexão.</p></div>
              </div>

              <div style="border-top:1px solid var(--border-color);padding-top:12px;">
                <h4 style="font-size:0.9rem;margin-bottom:8px;">⚙️ Personalização do Curso</h4>
                <form onsubmit="Actions.saveSettings(event)">
                  <div class="form-group">
                    <label class="form-label">Instituição / Universidade</label>
                    <input type="text" id="cfgInst" class="form-control" value="${Utils.escapeHTML(cfg.institution || '')}" required />
                  </div>
                  <div class="form-group">
                    <label class="form-label">Nome do Curso</label>
                    <input type="text" id="cfgCourse" class="form-control" value="${Utils.escapeHTML(cfg.courseName || '')}" required />
                  </div>
                  <div class="form-grid">
                    <div class="form-group">
                      <label class="form-label">Estudo Diário (h)</label>
                      <input type="number" id="cfgHours" class="form-control" min="0.5" max="16" step="0.5" value="${cfg.dailyStudyHours || 4}" />
                    </div>
                    <div class="form-group">
                      <label class="form-label">Frequência Mínima (%)</label>
                      <input type="number" id="cfgAtt" class="form-control" min="50" max="100" value="${cfg.minAttendancePct || 75}" />
                    </div>
                  </div>
                  <button type="submit" class="btn btn-primary">Salvar Configurações</button>
                </form>
              </div>
            </div>

            <!-- Backup, Restauração & Diagnóstico -->
            <div class="card" style="display:flex;flex-direction:column;gap:16px;">
              <div>
                <h3 class="card-title" style="margin-bottom:6px;">💾 Exportar & Restaurar (JSON/ZIP)</h3>
                <p style="font-size:0.82rem;color:var(--text-secondary);">Exporte seus dados em JSON ou faça backup completo (com todos os PDFs binários) em ZIP.</p>
              </div>

              <div style="display:flex;gap:10px;flex-wrap:wrap;">
                <button class="btn btn-secondary" onclick="BackupManager.exportJSON()">⬇️ Exportar JSON</button>
                <button class="btn btn-primary" onclick="BackupManager.exportZIP()">📦 Backup Completo ZIP</button>
                ${typeof Reliability28!=='undefined'?'<button class="btn btn-secondary" onclick="Reliability28.verifyDialog()">Conferir backup sem restaurar</button>':''}
              </div>

              <div style="border-top:1px solid var(--border-color);padding-top:12px;">
                <label class="form-label">Restaurar Backup (.json ou .zip)</label>
                <input type="file" id="restoreFileInput" accept=".json,.zip" class="form-control" onchange="BackupManager.handleRestoreFile(event)" />
              </div>

              <div style="border-top:1px solid var(--border-color);padding-top:12px;">
                <h4 style="font-size:0.9rem;margin-bottom:8px;">🛡️ Diagnóstico e segurança</h4>
                <div style="display:flex;gap:10px;flex-wrap:wrap;">
                  <button class="btn btn-secondary btn-sm" onclick="BackupManager.runIntegrityCheck()">🔍 Verificar Integridade</button>
                  ${typeof Reliability28!=='undefined'?'<button class="btn btn-secondary btn-sm" onclick="Reliability28.diagnose()">Segurança e confiabilidade</button>':''}
                  <button class="btn btn-danger btn-sm" onclick="BackupManager.confirmResetAll()">🗑️ Resetar Tudo</button>
                </div>
                <button class="btn btn-secondary" onclick="DetachedPDFs.panel()">📁 PDFs desvinculados</button><div id="integrityReportBox" style="margin-top:10px;"></div>
              </div>
            </div>
          </div>
        `;
      }
    };

    /* ==========================================================================
       MÓDULO 7: AÇÕES CRUD & NEGÓCIO
       ========================================================================== */

const DashboardBase16=Views.dashboard;
