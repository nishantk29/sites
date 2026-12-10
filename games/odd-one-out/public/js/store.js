// What this browser remembers: the one-phone table (names and rounds) and the room session so a reload rejoins.
// All behind try/catch: private browsing may refuse storage.
const get = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } };
const set = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage full or blocked */ } };
const del = (k) => { try { localStorage.removeItem(k); } catch { /* ignore */ } };

export const table = { load: () => get('ooo.table', { names: [], rounds: 10 }), save: (v) => set('ooo.table', v) };
export const session = { load: () => get('ooo.session', null), save: (v) => set('ooo.session', v), clear: () => del('ooo.session') };
