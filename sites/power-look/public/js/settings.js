// The appearance choice: Automatic follows the device, Light and Dark override it. It writes the same cookie and
// localStorage key the shared head script reads on every Hate the Spurs site (packages/foundation/theme.mjs).
const d = document.documentElement;
const host = location.hostname;
const dom = /(^|\.)hatethespurs\.com$/.test(host) ? '; Domain=.hatethespurs.com' : '';
const secure = location.protocol === 'https:' ? '; Secure' : '';
const saved = () => { const v = d.getAttribute('data-theme'); return v === 'light' || v === 'dark' ? v : 'auto'; };

function choose(v) {
  if (v === 'auto') {
    d.removeAttribute('data-theme');
    document.cookie = `theme=${dom}; Path=/; Max-Age=0; SameSite=Lax${secure}`;
    try { localStorage.removeItem('theme'); } catch { /* storage is off */ }
  } else {
    d.setAttribute('data-theme', v);
    document.cookie = `theme=${v}${dom}; Path=/; Max-Age=31536000; SameSite=Lax${secure}`;
    try { localStorage.setItem('theme', v); } catch { /* storage is off */ }
  }
  for (const meta of document.querySelectorAll('meta[name=theme-color]')) { meta.removeAttribute('media'); meta.setAttribute('content', getComputedStyle(document.body).backgroundColor); }
}

const radios = [...document.querySelectorAll('input[name=theme]')];
for (const r of radios) { r.checked = r.value === saved(); r.addEventListener('change', () => { if (r.checked) choose(r.value); }); }
