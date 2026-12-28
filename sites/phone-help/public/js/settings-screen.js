// Settings opens as its own screen with a way back, as on a phone, instead of unfolding inside the menu.
// The choices themselves are the shared ones (packages/foundation/theme.mjs): they are only moved, so they still save and tick.
(() => {
  const settings = document.querySelector('[data-theme-settings]'), menu = settings?.closest('[popover]');
  if (!settings || !window.HTMLDialogElement) return;
  const row = settings.querySelector('summary'), name = row.textContent.trim();
  const screen = document.createElement('dialog');
  screen.className = 'prefs';
  screen.setAttribute('aria-labelledby', 'prefs-title');
  screen.innerHTML = `<div class="prefs__bar"><button type="button" class="prefs__back"><svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>Back</button><h2 id="prefs-title" tabindex="-1" autofocus>${name}</h2></div><div class="prefs__list"></div>`;
  screen.querySelector('.prefs__list').append(...settings.querySelectorAll(':scope > [role="group"]'));
  document.body.append(screen);
  row.setAttribute('role', 'button');
  row.setAttribute('aria-haspopup', 'dialog');

  // Leaving by the button, Escape or the browser's own Back all end on the menu the screen was opened from.
  const leave = () => { screen.close(); menu?.showPopover(); row.focus(); };
  const back = () => (history.state?.prefs ? history.back() : leave());
  row.addEventListener('click', (e) => {
    e.preventDefault();
    menu?.hidePopover();
    screen.showModal();
    history.pushState({ prefs: true }, '');
  });
  screen.querySelector('.prefs__back').addEventListener('click', back);
  screen.addEventListener('cancel', (e) => { e.preventDefault(); back(); });
  addEventListener('popstate', () => { if (screen.open) leave(); });
})();
