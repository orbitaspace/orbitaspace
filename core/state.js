    const State = {
      currentView: 'dashboard',
      activeSemesterId: (()=>{try{return (globalThis.Profile23?.local??localStorage).getItem('orbita_v2_active_sem')||'ALL'}catch{return 'ALL'}})(),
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

      reloadAll() {
        // A request begun later cannot be overwritten by a delayed older read.
        const next=(this.reloadTail||Promise.resolve()).catch(()=>{}).then(()=>this.loadAtomic());
        this.reloadTail=next;return next;
      },
      async loadAtomic() {
        const {meta,semesters,subjects,contents,books,notes,grades,attendance,projects}=await DB.metadataSnapshot();
        const groups={
          exerciseRecords:/^ex(q|list|attempt|err)_/,
          knowledgeEdges:/^knowledge_edge_/,knowledgeDismissals:/^knowledge_suggestion_/,knowledgePositions:/^knowledge_position_/,knowledgePaths:/^knowledge_path_/,
          libraryCollections:/^libcol_/,libraryAnnotations:/^libann_/,libraryCitations:/^libcite_/,libraryFiches:/^libfic_/,libraryTemplates:/^libtpl_/,libraryReading:/^libread_/,
          writingDocs:/^writing_(document|template)_/,writingVersions:/^writing_revision_/,
          researchRecords:/^research_(dossier|experiment|protocol|journal|result)_/,researchRevisions:/^research_revision_/,researchSamples:/^research_sample_/,researchAnnexes:/^research_annex_/,
          academicTools:/^tool(result|data|template|form)_/,masteryHistory:/^mastery_snapshot_/,
          calendarPopupRecords:/^calendar_popup_/,flashDecks:/^fcdeck_/,flashCards:/^fccard_/,flashReviews:/^fcreview_/,deletedContents:/^content_deleted_/,contentReviewHistory:/^contentreview_/,studySessions:/^study_/,planning:/^planning_/
        };
        const bucket=Object.fromEntries(Object.keys(groups).map(k=>[k,[]]));
        const classifiers=Object.entries(groups);
        let config=null,profile=null,masteryPrefs=null;
        for(const r of meta){
          if(!r||typeof r.id!=='string')continue;
          if(r.id==='course_config'){config=r;continue}
          if(r.id==='student_profile'){profile=r;continue}
          if(r.id==='mastery_preferences'){masteryPrefs=r;continue}
          const match=classifiers.find(([,regex])=>regex.test(r.id));if(match)bucket[match[0]].push(r);
        }
        Object.assign(this,bucket,{config,profile,masteryPrefs});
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
          try{(globalThis.Profile23?.local??localStorage).setItem('orbita_v2_active_sem', 'ALL')}catch{}
        }

        globalThis.Profile23?.syncCard?.();
        UI.syncHeaderAndBadges();
      },

      getFilteredSubjects(includeArchived=false) {
        return this.subjects.filter(s=>(includeArchived||!s.archived)&&(this.activeSemesterId==='ALL'||s.semesterId===this.activeSemesterId));
      },

      lookup(name,id) {
        const rows=this[name],cache=this._lookup||(this._lookup={});let current=cache[name];
        if(!current||current.rows!==rows||current.length!==rows.length){
          const map=new Map();for(const row of rows)if(!map.has(row.id))map.set(row.id,row);
          current=cache[name]={rows,length:rows.length,map};
        }
        const hit=current.map.get(id);
        if(hit&&hit.id===id)return hit;
        // Also tolerate test fixtures/legacy code that edits an array in place.
        return rows.find(r=>r.id===id)||null;
      },
      getSubjectById(id) { return this.lookup('subjects',id); },
      getSemesterById(id) { return this.lookup('semesters',id); },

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

