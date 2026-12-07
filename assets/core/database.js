    const DB = {
      NAME: 'orbita_Universal_DB',
      VERSION: 2,
      db: null,
      STORES: [
        'meta', 'semesters', 'subjects', 'contents', 'books',
        'bookBlobs', 'notes', 'grades', 'attendance', 'projects'
      ],

      async init() {
        return new Promise((resolve, reject) => {
          const req = indexedDB.open(this.NAME, this.VERSION);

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

      async snapshot() {
        return new Promise((resolve, reject) => {
          const tx = this.db.transaction(this.STORES, 'readonly');
          const result = {};
          tx.oncomplete = () => resolve(result);
          tx.onabort = () => reject(tx.error || new Error('Leitura cancelada'));
          for (const name of this.STORES) {
            const req = tx.objectStore(name).getAll();
            req.onsuccess = () => { result[name] = req.result; };
          }
        });
      },

      async replaceAll(data) {
        return new Promise((resolve, reject) => {
          const tx = this.db.transaction(this.STORES, 'readwrite');
          tx.oncomplete = () => resolve();
          tx.onabort = () => reject(tx.error || new Error('Restauração cancelada; dados anteriores preservados'));
          try {
            for (const name of this.STORES) {
              const store = tx.objectStore(name);
              store.clear();
              for (const item of data[name]) store.put(item);
            }
          } catch (err) { tx.abort(); reject(err); }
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
       MÓDULO 3: ESTADO GLOBAL & TEMPLATE DE BIOFÍSICA UFRJ
       ========================================================================== */
