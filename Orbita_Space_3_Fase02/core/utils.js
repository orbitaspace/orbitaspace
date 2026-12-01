    const Utils = {
      uuid() {
        if (typeof crypto !== 'undefined' && crypto.randomUUID) {
          return crypto.randomUUID();
        }
        return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
          const r = (Math.random() * 16) | 0;
          const v = c === 'x' ? r : (r & 0x3) | 0x8;
          return v.toString(16);
        });
      },
      escapeHTML(str) {
        if (str === null || str === undefined) return '';
        return String(str)
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;')
          .replace(/'/g, '&#039;');
      },
      formatDate(isoStr) {
        if (!isoStr) return '—';
        const parts = isoStr.split('T')[0].split('-');
        if (parts.length !== 3) return isoStr;
        return `${parts[2]}/${parts[1]}/${parts[0]}`;
      },
      todayISO() {
        const now = new Date();
        const y = now.getFullYear();
        const m = String(now.getMonth() + 1).padStart(2, '0');
        const d = String(now.getDate()).padStart(2, '0');
        return `${y}-${m}-${d}`;
      },
      addDaysISO(isoDate, days) {
        const d = new Date(isoDate + 'T12:00:00');
        d.setDate(d.getDate() + days);
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${y}-${m}-${day}`;
      },
      daysDiffFromToday(targetIso) {
        if (!targetIso) return null;
        const clean = targetIso.split('T')[0];
        const today = new Date(this.todayISO() + 'T00:00:00');
        const target = new Date(clean + 'T00:00:00');
        if (isNaN(target.getTime())) return null;
        return Math.round((target.getTime() - today.getTime()) / 86400000);
      },
      getDeadlineBadgeInfo(targetIso) {
        const diff = this.daysDiffFromToday(targetIso);
        if (diff === null) return { diff: null, label: 'Sem prazo', badgeClass: 'badge-neutral', isOverdue: false };
        if (diff < 0) {
          const abs = Math.abs(diff);
          return {
            diff,
            label: abs === 1 ? 'Atrasado 1 dia' : `Atrasado ${abs} dias`,
            badgeClass: 'badge-danger',
            isOverdue: true
          };
        }
        if (diff === 0) {
          return { diff: 0, label: 'Entrega Hoje!', badgeClass: 'badge-warning', isOverdue: false };
        }
        if (diff === 1) {
          return { diff: 1, label: 'Falta 1 dia', badgeClass: 'badge-warning', isOverdue: false };
        }
        if (diff <= 5) {
          return { diff, label: `Faltam ${diff} dias`, badgeClass: 'badge-warning', isOverdue: false };
        }
        return { diff, label: `Faltam ${diff} dias`, badgeClass: 'badge-info', isOverdue: false };
      },
      formatBytes(bytes) {
        if (!bytes || bytes === 0) return '0 B';
        const k = 1024;
        const sizes = ['B', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
      }
    };

    /* CRONÔMETRO PERSISTENTE */
