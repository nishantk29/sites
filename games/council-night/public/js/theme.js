// The by-hand light/dark switch (an icon in the kit top bar, chrome.mjs themeToggle). Source of truth: packages/game-kit;
// `npm run sync-kit` copies it to a game that writes "themeToggle":true in its gk-header marker; never edit a copy.
// Default is automatic (prefers-color-scheme). A tap sets an explicit override, remembered on this device; tapping again
// flips it. html[data-theme="light" | "dark"] is that override (the game's CSS styles both; no attribute = follow the system).
// The button shows the mode a tap leads to: a moon while the page is light, a sun while it is dark.
const KEY = 'gk:theme';

let inst = null;
export function themeToggle({ doc = globalThis.document, win = globalThis, storage = globalThis.localStorage, legacy = [] } = {}) {
  const html = doc.documentElement;
  const read = () => { try { const v = storage?.getItem(KEY); return v === 'light' || v === 'dark' ? v : ''; } catch { return ''; } };
  const write = (v) => { try { storage?.setItem(KEY, v); } catch { /* storage blocked: the choice lasts for this visit */ } };
  // An old three-state setting ("low light", stored 1) becomes plain dark; the old key goes.
  if (!read()) {
    for (const k of legacy) {
      try { if (storage?.getItem(k) === '1') write('dark'); storage?.removeItem(k); } catch { /* ignore */ }
    }
  }
  const dark = () => (html.dataset.theme ? html.dataset.theme === 'dark' : !!win.matchMedia?.('(prefers-color-scheme: dark)').matches);
  const paint = () => {
    const isDark = dark();
    const label = isDark ? 'Switch to light mode' : 'Switch to dark mode';
    for (const b of doc.querySelectorAll('[data-theme-toggle]')) {
      b.setAttribute('aria-label', label);
      b.setAttribute('title', label);
      b.setAttribute('aria-pressed', isDark ? 'true' : 'false');
      b.classList.toggle('is-dark', isDark);
    }
  };
  const apply = () => { const v = read(); if (v) html.dataset.theme = v; else delete html.dataset.theme; paint(); };
  apply();
  if (inst && doc === inst.doc) return inst; // already wired on this page (the page script and the game's own call)
  doc.addEventListener('click', (e) => {
    if (!e.target.closest?.('[data-theme-toggle]')) return;
    write(dark() ? 'light' : 'dark');
    apply();
    doc.dispatchEvent(new win.CustomEvent('gk-theme'));
  });
  win.matchMedia?.('(prefers-color-scheme: dark)').addEventListener?.('change', paint);
  inst = { apply, paint, dark, doc };
  return inst;
}

// A page that has the button wires it on load, so Help, Credits and the 404 switch too. The game's own app.js may call
// themeToggle() again to retire its old setting (legacy: storage keys that held a three-state "low light" value).
if (typeof document !== 'undefined' && document.querySelector('[data-theme-toggle]')) themeToggle();

