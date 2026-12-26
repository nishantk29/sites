// Keeps a phone from playing an old copy. The service worker lets a new build wait until every Rooftops tab is closed, and
// an iPhone can keep a tab for weeks. So this page lets a finished build take over, and loads it at once when nobody is
// playing: only on the front page, never over a game or the setup screen.
const CHECK_EVERY = 60 * 1000;

export function keepFresh({ registration, win = globalThis.window, idle = () => false, now = () => Date.now() } = {}) {
  const sw = win.navigator.serviceWorker;
  let ours = !!sw.controller; // a first visit gets its worker too; that is not a new build
  let checked = now();
  const takeOver = (worker) => worker?.postMessage({ type: 'skip-waiting' });
  sw.addEventListener('controllerchange', () => {
    if (ours && idle()) win.location.reload();
    ours = true;
  });
  registration.then((reg) => {
    if (reg.waiting && sw.controller) takeOver(reg.waiting);
    reg.addEventListener('updatefound', () => {
      const next = reg.installing;
      next?.addEventListener('statechange', () => { if (next.state === 'installed' && sw.controller) takeOver(next); });
    });
    // a tab that was left open looks for a new build when it is looked at again
    win.document.addEventListener('visibilitychange', () => {
      if (win.document.visibilityState !== 'visible' || now() - checked < CHECK_EVERY) return;
      checked = now();
      reg.update().catch(() => {});
    });
  }).catch(() => {});
}
