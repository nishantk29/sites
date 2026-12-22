/**
 * The light or dark choice on the Settings page. It uses the family's shared cookie (packages/foundation/theme.mjs):
 * "theme=light|dark" on .hatethespurs.com, with localStorage "theme" as the fallback, read by the head script before
 * first paint. Automatic means neither is set, so the page follows the device.
 */
export type ThemeChoice = 'auto' | 'light' | 'dark';

const KEY = 'theme';
const YEAR = 31536000;
const GROUND = { light: '#f5f6f8', dark: '#0d0f13' };

const domain = () => (/(^|\.)hatethespurs\.com$/.test(location.hostname) ? '; Domain=.hatethespurs.com' : '');

export function themeChoice(): ThemeChoice {
  const m = /(?:^|; )theme=(light|dark)(?:;|$)/.exec(document.cookie);
  if (m) return m[1] as ThemeChoice;
  try {
    const v = localStorage.getItem(KEY);
    if (v === 'light' || v === 'dark') return v;
  } catch {
    /* storage blocked: the cookie is the only record */
  }
  return 'auto';
}

export function setTheme(choice: ThemeChoice): void {
  const root = document.documentElement;
  const secure = location.protocol === 'https:' ? '; Secure' : '';
  if (choice === 'auto') {
    // Expire it with and without the Domain, so a cookie set on either is gone.
    document.cookie = `${KEY}=; Path=/; Max-Age=0; SameSite=Lax${secure}`;
    document.cookie = `${KEY}=${domain()}; Path=/; Max-Age=0; SameSite=Lax${secure}`;
    root.removeAttribute('data-theme');
  } else {
    document.cookie = `${KEY}=${choice}${domain()}; Path=/; Max-Age=${YEAR}; SameSite=Lax${secure}`;
    root.setAttribute('data-theme', choice);
  }
  try {
    if (choice === 'auto') localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, choice);
  } catch {
    /* storage blocked: the cookie still holds the choice */
  }
  // The dark favicon and logo follow the choice, or the device again on Automatic.
  for (const el of document.querySelectorAll('link[rel~=icon][href*="-dark"], picture source[srcset*="-dark"]')) {
    el.setAttribute('media', choice === 'auto' ? '(prefers-color-scheme: dark)' : choice === 'dark' ? 'all' : 'not all');
  }
  const metas = [...document.querySelectorAll('meta[name=theme-color]')];
  metas.forEach((m, i) => {
    if (choice === 'auto') {
      const scheme = i === 0 ? 'light' : 'dark';
      m.setAttribute('content', GROUND[scheme]);
      m.setAttribute('media', `(prefers-color-scheme: ${scheme})`);
    } else {
      m.setAttribute('content', GROUND[choice]);
      m.removeAttribute('media');
    }
  });
}
