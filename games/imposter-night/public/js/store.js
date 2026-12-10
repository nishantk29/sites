// What this browser remembers: a one-phone game in progress and player names. The room this phone is in is kept by
// ../rooms/client.js.
// All behind try/catch: private browsing may refuse storage.
const get = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } };
const set = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage full or blocked */ } };
const del = (k) => { try { localStorage.removeItem(k); } catch { /* ignore */ } };

export const names = { load: () => get('in.names', []), save: (v) => set('in.names', v) };
export const prefs = { load: () => get('in.prefs', {}), save: (v) => set('in.prefs', v) };
export const local = { load: () => get('in.local', null), save: (v) => set('in.local', v), clear: () => del('in.local') };
