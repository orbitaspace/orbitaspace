    const DB = {
      NAME: 'orbita_Universal_DB',
      VERSION: 2,
      db: null,
      STORES: [
        'meta', 'semesters', 'subjects', 'contents', 'books',
        'bookBlobs', 'notes', 'grades', 'attendance', 'projects'
      ],

      async init() {
        if(globalThis.Profile23?.gateEnabled&&!Profile23.entryAllowed)throw Error('Selecione e desbloqueie um perfil antes de abrir o banco.');
        return new Promise((resolve, reject) => {
          const req = indexedDB.open(globalThis.Profile23?.dbName(this.NAME)??this.NAME, this.VERSION);

          req.onupgradeneeded = (e) => {
            const db = e.target.result;
            this.STORES.forEach(storeName => {
              if (!db.objectStoreNames.contains(storeName)) {
                db.createObjectStore(storeName, { keyPath: 'id' });
              }
            });
          };

          req.onsuccess = async (e) => {
            this.db = e.target.result;
            try { await this.runMigrations(); resolve(this.db); } catch (err) { reject(err); }
          };

          req.onerror = (e) => reject(e.target.error);
        });
      },

      async runMigrations() {
        const config = await this.get('meta', 'course_config');
        if (!config) {
          await this.put('meta', {
            id: 'course_config',
            schemaVersion: '2.2',
            institution: 'Instituição de Ensino Superior',
            courseName: 'Meu Curso Universitário',
            studentAlias: 'Estudante',
            dailyStudyHours: 4,
            minAttendancePct: 75,
            minPassingGrade: 7.0,
            gDriveSyncEnabled: false,
            createdAt: new Date().toISOString()
          });
        } else if (config.schemaVersion !== '2.2') {
          config.schemaVersion = '2.2';
          await this.put('meta', config);
        }
      },

      async snapshot(names=this.STORES) {
        return new Promise((resolve, reject) => {
          const tx = this.db.transaction(names, 'readonly');
          const result = {};
          tx.oncomplete = () => resolve(result);
          tx.onabort = () => reject(tx.error || new Error('Leitura cancelada'));
          for (const name of names) {
            const req = tx.objectStore(name).getAll();
            req.onsuccess = () => { result[name] = req.result; };
          }
        });
      },

      // Read metadata atomically without loading PDF blobs.
      metadataSnapshot() { return this.snapshot(this.STORES.filter(n=>n!=='bookBlobs')); },

      recordSignature(data) {
        // Compare stable keys and PDF metadata inside the same write transaction.
        // Blob bytes aren't serialized here; the ZIP integrity manifest checks archive bytes.
        const canonical=v=>Array.isArray(v)?v.map(canonical):typeof Blob!=='undefined'&&v instanceof Blob?{size:v.size,type:v.type,name:v.name||'',lastModified:v.lastModified||0}:v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v;
        return JSON.stringify(this.STORES.map(n=>[n,(data[n]||[]).slice().sort((a,b)=>String(a.id).localeCompare(String(b.id))).map(canonical)]));
      },

      async replaceAll(data, expected=null, transform=null) {
        const signature=expected?this.recordSignature(expected):null;
        for(const name of this.STORES){
          if(!Array.isArray(data[name]))throw Error('Coleção ausente: '+name);
          const ids=new Set();
          for(const item of data[name]){if(!item||typeof item.id!=='string'||!item.id||ids.has(item.id))throw Error('Registro inválido ou duplicado: '+name);ids.add(item.id)}
        }
        return new Promise((resolve, reject) => {
          const tx = this.db.transaction(this.STORES, 'readwrite');
          let reason=null;
          tx.oncomplete = () => resolve();
          tx.onabort = () => reject(reason||tx.error || new Error('Restauração cancelada; dados anteriores preservados'));
          const abort=e=>{reason=e;try{tx.abort()}catch{reject(e)}};
          const write=current=>{
            try {
              if(signature!==null&&this.recordSignature(current)!==signature)throw Error('Dados locais mudaram durante a preparação. Nenhum dado foi substituído; tente novamente.');
              const result=transform?transform(current):data;
              for (const name of this.STORES) {
                const store = tx.objectStore(name);
                store.clear();for(const item of result[name])store.put(item);
              }
            }catch(err){abort(err)}
          };
          if(signature===null){write(null);return}
          // Both the comparison and the writes share the transaction; no async gap.
          const current={};let left=this.STORES.length;
          try{for(const name of this.STORES){const req=tx.objectStore(name).getAll();req.onsuccess=()=>{current[name]=req.result;if(--left===0)write(current)};}}
          catch(err){abort(err)}
        });
      },

      async getAll(storeName) {
        return new Promise((resolve, reject) => {
          const tx = this.db.transaction(storeName, 'readonly');
          const store = tx.objectStore(storeName);
          const req = store.getAll();
          req.onsuccess = () => resolve(req.result || []);
          req.onerror = () => reject(req.error);
        });
      },

      async get(storeName, id) {
        return new Promise((resolve, reject) => {
          const tx = this.db.transaction(storeName, 'readonly');
          const store = tx.objectStore(storeName);
          const req = store.get(id);
          req.onsuccess = () => resolve(req.result || null);
          req.onerror = () => reject(req.error);
        });
      },

      async put(storeName, item) {
        return new Promise((resolve, reject) => {
          const tx = this.db.transaction(storeName, 'readwrite');
          const store = tx.objectStore(storeName);
          const req = store.put(item);
          tx.oncomplete = () => resolve(item);
          tx.onabort = () => reject(tx.error || new Error("Transação cancelada"));
          req.onerror = () => reject(req.error);
        });
      },

      async delete(storeName, id) {
        return new Promise((resolve, reject) => {
          const tx = this.db.transaction(storeName, 'readwrite');
          const store = tx.objectStore(storeName);
          const req = store.delete(id);
          tx.oncomplete = () => resolve(true);
          tx.onabort = () => reject(tx.error || new Error("Transação cancelada"));
          req.onerror = () => reject(req.error);
        });
      },

      async clearStore(storeName) {
        return new Promise((resolve, reject) => {
          const tx = this.db.transaction(storeName, 'readwrite');
          const store = tx.objectStore(storeName);
          const req = store.clear();
          tx.oncomplete = () => resolve(true);
          tx.onabort = () => reject(tx.error || new Error("Transação cancelada"));
          req.onerror = () => reject(req.error);
        });
      }
    };

    /* ==========================================================================
       MÓDULO 3: ESTADO GLOBAL
       ========================================================================== */
