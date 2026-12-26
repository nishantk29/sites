// Simple mode: one switch in Settings, remembered on this device. Loaded in the head, so the page never draws the full way first.
(() => {
  const root = document.documentElement, KEY = 'simple';
  const read = () => { if (new RegExp(`(?:^|; )${KEY}=1(?:;|$)`).test(document.cookie)) return true; try { return localStorage.getItem(KEY) === '1'; } catch { return false; } };
  const keep = (on) => {
    const host = /(^|\.)hatethespurs\.com$/.test(location.hostname) ? '; Domain=.hatethespurs.com' : '';
    document.cookie = `${KEY}=${on ? 1 : ''}${host}; Path=/; Max-Age=${on ? 31536000 : 0}; SameSite=Lax${location.protocol === 'https:' ? '; Secure' : ''}`;
    try { if (on) localStorage.setItem(KEY, '1'); else localStorage.removeItem(KEY); } catch { /* private window */ }
  };
  root.toggleAttribute('data-simple', read());
  addEventListener('DOMContentLoaded', () => {
    const settings = document.querySelector('[data-theme-settings]'); if (!settings) return;
    settings.insertAdjacentHTML('beforeend', `<div><button type="button" class="nk-settings__choice" data-simple-switch aria-pressed="${root.hasAttribute('data-simple')}"><span>Simple mode</span></button></div>`);
    settings.lastElementChild.addEventListener('click', (e) => {
      const b = e.currentTarget.firstElementChild, on = !root.hasAttribute('data-simple');
      root.toggleAttribute('data-simple', on); keep(on); b.setAttribute('aria-pressed', on);
      dispatchEvent(new Event('simplechange'));
    });
  });
})();
