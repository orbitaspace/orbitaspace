    const BiophysicsTemplate = {
      async load() {
        const sem1Id = Utils.uuid();
        const sem2Id = Utils.uuid();

        const sub1 = Utils.uuid();
        const sub2 = Utils.uuid();
        const sub3 = Utils.uuid();
        const sub4 = Utils.uuid();

        const top1 = Utils.uuid();
        const top2 = Utils.uuid();
        const top3 = Utils.uuid();

        const book1 = Utils.uuid();

        await DB.put('meta', {
          id: 'course_config',
          schemaVersion: '2.2',
          institution: 'UFRJ — Instituto de Biofísica Carlos Chagas Filho (IBCCF)',
          courseName: 'Bacharelado em Ciências Biológicas: Biofísica',
          studentAlias: 'Estudante',
          dailyStudyHours: 4,
          minAttendancePct: 75,
          minPassingGrade: 7.0,
          gDriveSyncEnabled: false,
          createdAt: new Date().toISOString()
        });

        await DB.put('semesters', {
          id: sem1Id,
          name: '1º Período — Ciclo Básico',
          status: 'active',
          startDate: Utils.todayISO(),
          endDate: Utils.addDaysISO(Utils.todayISO(), 120),
          order: 1
        });

        await DB.put('semesters', {
          id: sem2Id,
          name: '2º Período — Biofísica & Físico-Química',
          status: 'planned',
          startDate: Utils.addDaysISO(Utils.todayISO(), 135),
          endDate: Utils.addDaysISO(Utils.todayISO(), 255),
          order: 2
        });

        const subjectsData = [
          {
            id: sub1, semesterId: sem1Id, code: 'IBB101', name: 'Introdução à Biofísica & Termodinâmica',
            color: '#4f46e5', credits: 4, day: 'Segunda', time: '08:00 - 10:00', room: 'CCS Bloco G',
            topics: [
              { id: top1, title: '1ª e 2ª Leis da Termodinâmica em Sistemas Biológicos', completed: true },
              { id: top2, title: 'Potencial Eletroquímico e Equação de Nernst', completed: false }
            ]
          },
          {
            id: sub2, semesterId: sem1Id, code: 'MAC118', name: 'Cálculo Diferencial e Integral I',
            color: '#7c3aed', credits: 6, day: 'Terça', time: '10:00 - 12:00', room: 'CT Bloco A',
            topics: [
              { id: top3, title: 'Limites, Continuidade e Derivadas', completed: false }
            ]
          },
          { id: sub3, semesterId: sem1Id, code: 'IQG111', name: 'Química Geral & Ligação Química', color: '#059669', credits: 4, day: 'Quarta', time: '13:00 - 15:00', room: 'CT Bloco A', topics: [] },
          { id: sub4, semesterId: sem2Id, code: 'IBB204', name: 'Biofísica de Membranas e Eletrofisiologia', color: '#ea580c', credits: 5, day: 'Quinta', time: '10:00 - 12:00', room: 'IBCCF Sala 12', topics: [] }
        ];

        for (const s of subjectsData) await DB.put('subjects', s);

        await DB.put('books', {
          id: book1,
          title: 'Biofísica: Fundamentos e Aplicações',
          author: 'Lacaz-Vieira / Garcia',
          semesterIds: [sem1Id, sem2Id],
          subjectIds: [sub1, sub4],
          contentIds: [],
          topicIds: [top1, top2],
          hasBinary: false,
          currentPage: 1,
          totalPages: 420,
          bookmarks: [{ page: 45, label: 'Equação de Nernst' }],
          updatedAt: new Date().toISOString()
        });

        await DB.put('attendance', {
          id: Utils.uuid(),
          subjectId: sub1,
          totalClasses: 20,
          absences: 1
        });

        await DB.put('grades', {
          id: Utils.uuid(),
          subjectId: sub1,
          title: 'P1 — Termodinâmica Biológica',
          weight: 5,
          score: 8.5,
          date: Utils.todayISO()
        });

        State.activeSemesterId = sem1Id;
        localStorage.setItem('orbita_v2_active_sem', sem1Id);
        await State.reloadAll();
        UI.toast('Template de Biofísica UFRJ carregado na órbita!', 'success');
        App.renderCurrentView();
      }
    };

    /* ==========================================================================
       MÓDULO 4: INTERFACE, MODAIS & DRAWER MOBILE-FIRST
       ========================================================================== */
