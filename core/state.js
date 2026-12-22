    const State = {
      currentView: 'dashboard',
      activeSemesterId: localStorage.getItem('orbita_v2_active_sem') || 'ALL',
      config: null,
      profile: null,
      planning: [],
      studySessions: [],
      flashDecks: [], flashCards: [], flashReviews: [],
      semesters: [],
      subjects: [],
      contents: [],
      books: [],
      notes: [],
      grades: [],
      attendance: [],
      projects: [],

      async reloadAll() {
        const [
          config, profile, meta, semesters, subjects, contents,
          books, notes, grades, attendance, projects
        ] = await Promise.all([
          DB.get('meta', 'course_config'),
          DB.get('meta', 'student_profile'),
          DB.getAll('meta'),
          DB.getAll('semesters'),
          DB.getAll('subjects'),
          DB.getAll('contents'),
          DB.getAll('books'),
          DB.getAll('notes'),
          DB.getAll('grades'),
          DB.getAll('attendance'),
          DB.getAll('projects')
        ]);

        this.exerciseRecords=meta.filter(r=>typeof r.id==='string'&&/^ex(q|list|attempt|err)_/.test(r.id));
        this.knowledgeEdges=meta.filter(r=>typeof r.id==='string'&&r.id.startsWith('knowledge_edge_'));
        this.knowledgeDismissals=meta.filter(r=>typeof r.id==='string'&&r.id.startsWith('knowledge_suggestion_'));
        this.knowledgePositions=meta.filter(r=>typeof r.id==='string'&&r.id.startsWith('knowledge_position_'));
        this.knowledgePaths=meta.filter(r=>typeof r.id==='string'&&r.id.startsWith('knowledge_path_'));
        this.libraryCollections=meta.filter(r=>typeof r.id==='string'&&r.id.startsWith('libcol_'));
        this.libraryAnnotations=meta.filter(r=>typeof r.id==='string'&&r.id.startsWith('libann_'));
        this.libraryCitations=meta.filter(r=>typeof r.id==='string'&&r.id.startsWith('libcite_'));
        this.libraryFiches=meta.filter(r=>typeof r.id==='string'&&r.id.startsWith('libfic_'));
        this.libraryTemplates=meta.filter(r=>typeof r.id==='string'&&r.id.startsWith('libtpl_'));
        this.writingDocs=meta.filter(r=>typeof r.id==='string'&&/^writing_(document|template)_/.test(r.id));
        this.writingVersions=meta.filter(r=>typeof r.id==='string'&&r.id.startsWith('writing_revision_'));
        this.researchRecords=meta.filter(r=>typeof r.id==='string'&&/^research_(dossier|experiment|protocol|journal|result)_/.test(r.id));
        this.researchRevisions=meta.filter(r=>typeof r.id==='string'&&r.id.startsWith('research_revision_'));
        this.academicTools=meta.filter(r=>typeof r.id==='string'&&/^tool(result|data|template|form)_/.test(r.id));
        this.libraryReading=meta.filter(r=>typeof r.id==='string'&&r.id.startsWith('libread_'));
        this.masteryPrefs=meta.find(r=>r.id==='mastery_preferences')||null;
        this.masteryHistory=meta.filter(r=>r.id.startsWith('mastery_snapshot_'));
        this.config = config;
        this.profile = profile;
        this.flashDecks=meta.filter(r=>r.id.startsWith('fcdeck_'));
        this.flashCards=meta.filter(r=>r.id.startsWith('fccard_'));
        this.flashReviews=meta.filter(r=>r.id.startsWith('fcreview_'));
        this.deletedContents=meta.filter(r=>typeof r.id==='string'&&r.id.startsWith('content_deleted_'));
        this.contentReviewHistory=meta.filter(r=>r.id.startsWith("contentreview_"));
        this.studySessions = meta.filter(r=>typeof r.id==='string'&&r.id.startsWith('study_'));
        this.planning = meta.filter(r=>r.id.startsWith("planning_"));
        this.semesters = semesters.sort((a, b) => (a.order || 0) - (b.order || 0));
        this.subjects = subjects.map(s => ({
          ...s,
          topics: Array.isArray(s.topics) ? s.topics : []
        }));
        this.contents = contents;
        this.books = books.map(b => ({
          ...b,
          semesterIds: Array.isArray(b.semesterIds) ? b.semesterIds : (b.semesterId ? [b.semesterId] : []),
          subjectIds: Array.isArray(b.subjectIds) ? b.subjectIds : (b.subjectId ? [b.subjectId] : []),
          contentIds: Array.isArray(b.contentIds) ? b.contentIds : [],
          topicIds: Array.isArray(b.topicIds) ? b.topicIds : []
        }));
        this.notes = notes;
        this.grades = grades;
        this.attendance = attendance;
        this.projects = projects;

        if (this.activeSemesterId !== 'ALL' && !this.semesters.some(s => s.id === this.activeSemesterId)) {
          this.activeSemesterId = 'ALL';
          localStorage.setItem('orbita_v2_active_sem', 'ALL');
        }

        UI.syncHeaderAndBadges();
      },

      getFilteredSubjects(includeArchived=false) {
        return this.subjects.filter(s=>(includeArchived||!s.archived)&&(this.activeSemesterId==='ALL'||s.semesterId===this.activeSemesterId));
      },

      getSubjectById(id) {
        return this.subjects.find(s => s.id === id) || null;
      },

      getSemesterById(id) {
        return this.semesters.find(s => s.id === id) || null;
      },

      getAllTopicsFlat() {
        const list = [];
        this.subjects.forEach(sub => {
          (sub.topics || []).forEach(t => {
            list.push({ ...t, subjectId: sub.id, subjectCode: sub.code, subjectName: sub.name, subjectColor: sub.color });
          });
        });
        return list;
      },

      getTopicById(topicId) {
        for (const sub of this.subjects) {
          const found = (sub.topics || []).find(t => t.id === topicId);
          if (found) return { ...found, subjectId: sub.id, subjectCode: sub.code, subjectName: sub.name };
        }
        return null;
      }
    };

