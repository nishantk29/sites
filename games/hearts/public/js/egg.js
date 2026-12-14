// A small hidden easter egg for an Arsenal fan: type "coyg" anywhere on the page (not in a field) and a toast says
// "Come on you Gunners" for 3 seconds. Nothing shows until it is used. Source of truth: packages/game-kit/egg.js;
// `npm run sync-kit` copies it into each template game as public/js/egg.js, and play.js imports it (like prefetch.js).
// Sites load it as /egg.js with a module script. Text only: no crest, no kit art, no trademarked fonts.
// Sits just under the top bar (72px down) so it never covers the footer. Skipped inside iframes; under reduced motion the
// toast still shows but nothing animates; it never takes focus.

export const WORD = 'coyg';
export const MESSAGE = 'Come on you Gunners';
export const RED = '#EF0107';
export const SHOW_MS = 3000;

// Pure: feed one key at a time; returns true on the key that completes the word. Case-insensitive, resets after a hit.
export function createMatcher(word = WORD) {
  let typed = '';
  return (key) => {
    if (typeof key !== 'string' || key.length !== 1) return false;
    typed = (typed + key.toLowerCase()).slice(-word.length);
    if (typed === word) { typed = ''; return true; }
    return false;
  };
}

// Keys typed into a field, a select or an editable area are never the egg.
export function isTypingTarget(el) {
  if (!el || !el.tagName) return false;
  const tag = el.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable === true;
}

// Wires the listener once. Returns a teardown (for tests).
export function wireEgg(win = globalThis, doc = win.document) {
  if (!doc || !win || typeof win.addEventListener !== 'function') return () => {};
  if (win.self !== win.top) return () => {};
  const match = createMatcher();
  const reduced = typeof win.matchMedia === 'function' && win.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let toast = null;
  let timer = 0;
  const show = () => {
    if (toast) toast.remove();
    toast = doc.createElement('div');
    toast.setAttribute('role', 'status');
    toast.setAttribute('aria-live', 'polite');
    toast.textContent = MESSAGE;
    Object.assign(toast.style, {
      position: 'fixed', left: '50%', top: 'calc(env(safe-area-inset-top, 0px) + 72px)', transform: 'translateX(-50%)', zIndex: '2147483000',
      maxWidth: 'calc(100vw - 32px)', boxSizing: 'border-box', padding: '12px 18px', margin: '0',
      border: `3px solid ${RED}`, borderRadius: '4px', boxShadow: 'none', pointerEvents: 'none',
      background: 'var(--f-bg, var(--bg, var(--paper, #fff)))', color: 'var(--f-ink, var(--ink, #1b1a17))',
      fontFamily: 'inherit', fontSize: '15px', fontWeight: '600', lineHeight: '1.3', textAlign: 'center',
    });
    doc.body.appendChild(toast);
    if (!reduced && typeof toast.animate === 'function') {
      toast.animate([{ outlineColor: RED, outline: `3px solid ${RED}` }, { outlineColor: 'transparent', outline: '3px solid transparent' }],
        { duration: 360, easing: 'ease-out' });
    }
    clearTimeout(timer);
    timer = win.setTimeout(() => { if (toast) toast.remove(); toast = null; }, SHOW_MS);
  };
  const onKey = (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey || isTypingTarget(event.target) || isTypingTarget(doc.activeElement)) return;
    if (match(event.key)) show();
  };
  win.addEventListener('keydown', onKey);
  return () => { win.removeEventListener('keydown', onKey); clearTimeout(timer); if (toast) toast.remove(); toast = null; };
}

if (typeof window !== 'undefined' && typeof document !== 'undefined' && !window.__nkEgg) {
  window.__nkEgg = true;
  wireEgg(window, document);
}
