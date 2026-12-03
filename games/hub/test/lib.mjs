// Shared helpers for the hub tests: plain file reads, CSS/HTML text parsing and a tiny vm loader for games.js / footer.js.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

export const ROOT = path.resolve(import.meta.dirname, '..');
export const rd = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
export const stripCss = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '');
export const OWN_CSS = ['public/styles.css', 'public/error.css'];
export const ALL_CSS = ['public/family.css', ...OWN_CSS];
export const inlineStyles = (html) => [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('\n');

export function loadGames() {
  const win = {};
  vm.runInNewContext(rd('public/games.js'), { window: win });
  return JSON.parse(JSON.stringify(win.GAMES)); // plain objects of this realm (vm arrays fail strict deepEqual)
}
export function loadFooter() {
  const win = {};
  vm.runInNewContext(rd('public/footer.js'), { window: win });
  return win.gnFooter;
}
export const visibleGames = () => loadGames().filter((g) => g.visible);

// rule bodies for a selector pattern (flat rules and rules inside @media), comments removed
export function rulesFor(css, re) {
  const out = [];
  for (const m of stripCss(css).matchAll(/([^{}]+)\{([^{}]*)\}/g)) if (re.test(m[1].trim())) out.push({ sel: m[1].trim(), body: m[2] });
  return out;
}
export function tokenValue(css, name) {
  const m = stripCss(css).match(new RegExp('(?:^|[;{\\s])' + name.replace(/[-]/g, '\\-') + ':\\s*([^;}]+)'));
  return m && m[1].trim();
}

// The page's classic scripts in one sandbox, as the browser runs them: games.js, shelf.js (filter, count and box markup) and footer.js.
export function loadPage() {
  const ctx = { window: {} };
  vm.createContext(ctx);
  for (const f of ['public/games.js', 'public/shelf.js', 'public/footer.js']) vm.runInContext(rd(f), ctx, { filename: f });
  return ctx.window;
}
