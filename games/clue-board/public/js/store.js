// Everything the host's browser remembers: custom clues, which categories are in the pool, a one-phone game in progress,
// and the room session so a reload rejoins. All behind try/catch: private browsing may refuse storage.
const get = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } };
const set = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage full or blocked */ } };
const del = (k) => { try { localStorage.removeItem(k); } catch { /* ignore */ } };

export const custom = { load: () => get('cb.custom', { categories: [], finals: [] }), save: (v) => set('cb.custom', v) };
export const off = { load: () => new Set(get('cb.off', [])), save: (s) => set('cb.off', [...s]) };
export const local = { load: () => get('cb.local', null), save: (v) => set('cb.local', v), clear: () => del('cb.local') };
export const session = { load: () => get('cb.session', null), save: (v) => set('cb.session', v), clear: () => del('cb.session') };
