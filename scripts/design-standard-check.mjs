// Design-standard checker (docs/design-standard.md). Pure: reads files under each app's public/ folder, no browser, no network.
// A violation is { app, rule, note, count } where note is the file (relative to the app's public/ folder) and count is how many
// times the rule fired in that file. `node scripts/design-standard-check.mjs` prints every violation as JSON;
// `--write-known` rewrites scripts/design-standard-known.json from the current state (only after a deliberate change).
import { readFileSync, readdirSync, statSync, existsSync, writeFileSync } from 'node:fs';
import { join, relative, dirname, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { sameness } from './design-scope.mjs';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

// The only custom properties an app may set on :root. Everything else comes from family.css.
export const ALLOWED_ROOT_VARS = ['--f-accent', '--f-on-accent', '--f-bg', '--f-ink', '--f-display-font'];

const GENERIC_FAMILIES = new Set(['system-ui', 'sans-serif', 'serif', 'monospace', 'cursive', 'fantasy', 'inherit',
  'initial', 'unset', 'revert', 'ui-sans-serif', 'ui-serif', 'ui-monospace', 'ui-rounded', 'emoji', 'math', 'geist',
  '-apple-system', 'blinkmacsystemfont', 'segoe ui']);

export const RULES = {
  'own-header': 'A page has a <header> that is not the standard top bar (class f-header f-header--std).',
  'header-links': 'The standard top bar lacks its "All games" (f-header-home) or "Help" (f-header-help) link.',
  'own-header-link': 'A link or button in the top bar is not one of the standard header slots.',
  'own-button': 'A button or link styled as a button uses an app class instead of f-btn (filled, outlined, red-outlined).',
  'own-font': 'The app loads or names a font directly instead of using --f-display-font or the kit UI font.',
  'forbidden-root-var': 'The app sets a custom property on :root other than the five it may set.',
  'site-spacing': 'A site sets a margin, padding, gap or offset to a raw length instead of a shared spacing token (--s1 to --s10, --margin, --page-top, --section-gap, --card-gap, --card-pad, --tap, --bar-h).',
  'site-chrome': 'A site page lacks the shared top bar or footer (packages/nk-design-system/chrome), or adds its own <header> or <footer>.',
  // Template rules: only for the games listed in scripts/games-template.json.
  'template-shell': 'A page of a template game lacks the kit top bar or footer block (<!-- gk-header --> / <!-- gk-footer -->).',
  'all-games-link': 'A template game still has an "All games" link or button (the top bar\'s Game Night icon replaces it).',
  'home-template': 'A template game does not build its home screen with the kit\'s homeHtml() from js/home.js.',
  'template-restyle': 'A template game\'s own CSS restyles the kit template (.f-home, .f-header, .f-footer or .f-mascot), so placement would drift.',
  'raw-spacing': 'A template game sets margin, padding or gap to a raw length instead of a kit spacing token (var(--f-s1) to var(--f-s8), --f-margin, --f-page-top, --f-section-gap, --f-card-gap, --f-card-pad).',
};

// Sameness rules hold for the Game Night family only (scripts/design-scope.json). A site may ship its own font files and
// set its own root variables; loading fonts from Google's servers stays banned everywhere (own-font still counts it).
export const SAMENESS_RULES = ['own-font', 'forbidden-root-var'];
export const remoteFonts = (text) => countOf(/<link\b[^>]*fonts\.(googleapis|gstatic)\.com[^>]*>/gi, text) + countOf(/@import[^;]*fonts\.(googleapis|gstatic)\.com/gi, text);

export const TEMPLATE_RULES = ['template-shell', 'all-games-link', 'home-template', 'template-restyle', 'raw-spacing'];

// ---- helpers -------------------------------------------------------------------------------------------------------

function walk(dir, out = []) {
  if (!existsSync(dir)) return out;
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}

function countOf(re, text) {
  return [...text.matchAll(re)].length;
}

// Style blocks: CSS files plus the <style> elements of HTML files.
function styleText(file, text) {
  if (file.endsWith('.css')) return text;
  if (file.endsWith('.html')) return [...text.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map((m) => m[1]).join('\n');
  return '';
}

// ---- rules: each takes (file, text) and returns the number of hits ---------------------------------------------------

export function ownHeader(file, text) {
  if (!/\.(html|js)$/.test(file)) return 0;
  let n = 0;
  for (const m of text.matchAll(/<header\b([^>]*)>/gi)) {
    const cls = /class\s*=\s*["']([^"']*)["']/i.exec(m[1]);
    // f-header is the Game Night top bar; nk-top is the same bar for the sites (docs/design-standard.md, Sites).
    if (!cls || !cls[1].split(/\s+/).some((c) => c === 'f-header' || c === 'nk-top')) n++;
  }
  n += countOf(/createElement\(\s*['"]header['"]\s*\)/g, text);
  return n;
}

export function headerLinks(file, text) {
  if (!file.endsWith('.html')) return 0;
  let n = 0;
  for (const m of text.matchAll(/<header\b[^>]*class\s*=\s*["'][^"']*\bf-header\b[^"']*["'][^>]*>([\s\S]*?)<\/header>/gi)) {
    if (!/\bf-header-home\b/.test(m[1])) n++;
    if (!/\bf-header-help\b/.test(m[1])) n++;
  }
  return n;
}

export function ownHeaderLink(file, text) {
  if (!file.endsWith('.html')) return 0;
  let n = 0;
  const slot = /\bf-header-(home|help|gn|title|actions)\b|\bf-settings(__choice|__row)?\b|\bf-prefs__back\b|\bf-nav(-btn|__home)\b/; // the menu button and its Home row (owner, 2026-12-22)
  for (const m of text.matchAll(/<header\b[^>]*class\s*=\s*["'][^"']*\bf-header\b[^"']*["'][^>]*>([\s\S]*?)<\/header>/gi)) {
    for (const a of m[1].matchAll(/<(a|button)\b([^>]*)>/gi)) {
      const cls = /class\s*=\s*["']([^"']*)["']/i.exec(a[2]);
      if (!cls || !slot.test(cls[1])) n++;
    }
  }
  return n;
}

export function ownButton(file, text) {
  if (!/\.(html|js)$/.test(file)) return 0;
  let n = 0;
  for (const m of text.matchAll(/(?:class|className)\s*=\s*["']([^"']*)["']/gi)) {
    for (const tok of m[1].split(/\s+/)) {
      if (!tok || tok.startsWith('f-') || tok.startsWith('nk-')) continue; // the kit's own button classes (games f-, sites nk-)
      if (/(^|[-_])(btn|button)([-_]|$)/i.test(tok)) n++;
    }
  }
  return n;
}

// Arial at the title face's width, which holds its place until it loads (scripts/font-standin.mjs). Never a face of its own: it only names fonts on the device.
const STAND_IN = /^@font-face\{font-family:"Title stand-in";(?![^}]*url\()[^}]*size-adjust:/;

export function ownFont(file, text) {
  if (!/\.(css|html)$/.test(file)) return 0;
  // A game's one title face is allowed (Nishant, 2026-12-25): a self-hosted @font-face that --f-display-font names first.
  const title = /--f-display-font\s*:\s*"([^"]+)"/.exec(text)?.[1];
  const css = styleText(file, text).replace(/@font-face\s*\{[^}]*\}/g, (rule) => (title && rule.includes(`font-family:"${title}"`) && /url\("\/fonts\//.test(rule) || STAND_IN.test(rule) ? '' : rule));
  let n = 0;
  if (file.endsWith('.css')) n += countOf(/@font-face\b/g, css);
  for (const m of css.matchAll(/font-family\s*:\s*([^;}]+)/gi)) {
    for (const part of m[1].split(',')) {
      const name = part.trim().replace(/^["']|["']$/g, '').trim().toLowerCase();
      if (!name || name.startsWith('var(') || GENERIC_FAMILIES.has(name) || name === 'inherit') continue;
      n++;
    }
  }
  if (file.endsWith('.html')) n += countOf(/<link\b[^>]*fonts\.(googleapis|gstatic)\.com[^>]*>/gi, text);
  return n;
}

export function forbiddenRootVar(file, text) {
  if (!file.endsWith('.css') && !file.endsWith('.html')) return 0;
  const css = styleText(file, text);
  let n = 0;
  for (const m of css.matchAll(/(?<=^|[{}])\s*([^{}]*)\{([^{}]*)\}/g)) { // look back at the brace, don't consume it: adjacent rules must all be seen
    const selectors = m[1].split(',').map((s) => s.trim());
    if (!selectors.some((s) => /^(:root|html)\b/.test(s))) continue;
    if (selectors.some((s) => /data-theme/.test(s))) continue; // the light/dark override blocks repeat the app's own dark values
    for (const d of m[2].matchAll(/(--[\w-]+)\s*:/g)) {
      if (!ALLOWED_ROOT_VARS.includes(d[1])) n++;
    }
  }
  return n;
}

// Sites only. A page shell is a file that writes <body>: a static page in public/, or a template in src/ or scripts/.
// It must carry the shared top bar and footer, from chrome.mjs (server and build code) or a marker block (static HTML),
// and no <header> or <footer> of its own.
export function siteChrome(file, text) {
  if (!/\.(html|js|mjs|ts)$/.test(file) || !/<body\b/i.test(text)) return 0;
  const usesModule = /nk-design-system\/chrome\/chrome\.mjs/.test(text) && /header\(\{/i.test(text) && /footer\(\{/i.test(text);
  let n = 0;
  if (!usesModule && !/<header class="nk-top">/.test(text)) n++;
  if (!usesModule && !/<footer class="nk-foot">/.test(text)) n++;
  n += countOf(/<header\b(?![^>]*class="nk-top")/gi, text);
  n += countOf(/<footer\b(?![^>]*class="nk-foot")/gi, text);
  return n;
}

// Sites only: every margin, padding, gap and offset comes from the shared spacing tokens in tokens.css, so the page frame,
// section rhythm and card spacing match on every site (Nishant, 2026-12-10: "spacing the main issue and inconsistency").
// Allowed values: 0, auto, keywords, percentages, var(), env(), and calc()/min()/max()/clamp() built only from those.
// A raw length (px, rem, em, ch, vw, vh...) anywhere outside a var() fallback counts once per declaration.
const SPACING_PROP = /(?:^|[;{\s])((?:margin|padding|scroll-margin|scroll-padding|inset)(?:-[a-z-]+)?|gap|row-gap|column-gap|top|right|bottom|left)\s*:\s*([^;}]+)/gi;
export function siteSpacing(file, text) {
  if (!/\.css$/.test(file) && !/\.html$/.test(file)) return 0;
  const css = (file.endsWith('.css') ? text : styleText(file, text)).replace(/\/\*[\s\S]*?\*\//g, '');
  let n = 0;
  for (const m of css.matchAll(SPACING_PROP)) {
    let v = m[2];
    // Drop var() calls with their fallbacks, then env(); what is left must hold no unit length.
    let prev;
    do { prev = v; v = v.replace(/var\([^()]*(?:\([^()]*\)[^()]*)*\)/g, ''); } while (v !== prev);
    v = v.replace(/env\([^()]*\)/g, '');
    if (/(?:^|[^\w-])-?\d*\.?\d+(?:px|rem|em|ch|ex|vw|vh|svh|lvh|dvh|vmin|vmax|pt)\b/i.test(v)) n++;
  }
  return n;
}

// ---- template rules (games in scripts/games-template.json) ---------------------------------------------------------

const PAGES = ['index.html', 'help.html', '404.html', 'credits.html'];
export function templateShell(file, text) {
  if (!PAGES.includes(file)) return 0;
  // both blocks sit in <body>, the top bar before the footer
  const body = text.slice(Math.max(0, text.search(/<body[\s>]/)));
  const top = body.indexOf('<!-- gk-header '), foot = body.indexOf('<!-- gk-footer ');
  return (top >= 0 ? 0 : 1) + (foot >= 0 && foot > top ? 0 : 1);
}

export function allGamesLink(file, text) {
  if (!/\.(html|js)$/.test(file)) return 0;
  return countOf(/All games/g, text.replace(/<!--[\s\S]*?-->/g, '').replace(/^\s*\/\/.*$/gm, ''));
}

export function templateRestyle(file, text) {
  if (!/\.(css|html)$/.test(file)) return 0;
  const css = styleText(file, text).replace(/\/\*[\s\S]*?\*\//g, '');
  let n = 0;
  for (const m of css.matchAll(/([^{}]+)\{[^{}]*\}/g)) if (/\.f-(home|header|footer|mascot)(?![a-z])/.test(m[1])) n++;
  return n;
}

// margin, padding and gap take a kit token (or 0, auto, env() for the safe areas); a raw length means ad hoc spacing.
export function rawSpacing(file, text) {
  if (!/\.(css|html)$/.test(file)) return 0;
  const css = styleText(file, text).replace(/\/\*[\s\S]*?\*\//g, '');
  let n = 0;
  for (const m of css.matchAll(/(?:^|[;{\s])((?:margin|padding)(?:-[a-z-]+)?|gap|row-gap|column-gap)\s*:\s*([^;}]+)/g)) {
    let value = m[2], was;
    do { was = value; value = value.replace(/var\([^()]*\)|env\([^()]*\)/g, ''); } while (value !== was);
    if (/(^|[^\w.-])(?!0(?:\.0+)?(?:px|rem|em|%)?\b)\d*\.?\d+(px|rem|em|vw|vh|svh|ch)\b/.test(value)) n++;
  }
  return n;
}

const TEMPLATE_CHECKS = {
  'template-shell': templateShell,
  'all-games-link': allGamesLink,
  'template-restyle': templateRestyle,
  'raw-spacing': rawSpacing,
};

export function templateGames(root = ROOT) {
  const f = join(root, 'scripts/games-template.json');
  return existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')).games : [];
}

const CHECKS = {
  'own-header': ownHeader,
  'header-links': headerLinks,
  'own-header-link': ownHeaderLink,
  'own-button': ownButton,
  'own-font': ownFont,
  'forbidden-root-var': forbiddenRootVar,
};

// ---- apps and scanning ----------------------------------------------------------------------------------------------

// Apps are the folders under games/ and sites/ that have a public/ folder (family.css is the kit copy, so it is skipped).
export function listApps(root = ROOT) {
  const apps = [];
  for (const group of ['games', 'sites']) {
    const dir = join(root, group);
    if (!existsSync(dir)) continue;
    for (const name of readdirSync(dir).sort()) {
      const pub = join(dir, name, 'public');
      if (existsSync(pub) && statSync(pub).isDirectory()) apps.push({ app: `${group}/${name}`, public: pub });
    }
  }
  return apps;
}

export function scanApp(app, pub, { template = false } = {}) {
  const out = [];
  const checks = template ? { ...CHECKS, ...TEMPLATE_CHECKS } : CHECKS;
  let home = false;
  // public/vendor/ holds third-party libraries shipped as they are (MapLibre); their own styles are not ours to restyle.
  const files = walk(pub).filter((f) => /\.(html|js|css)$/.test(f) && f !== join(pub, 'family.css') && f !== join(pub, 'signature.css') && f !== join(pub, 'table.css') && !f.includes(`${sep}fonts${sep}`) && !f.includes(`${sep}vendor${sep}`)
    // A site's public/ds/ is the pinned copy of packages/nk-design-system (checked by sync-ds), not the site's own code.
    && !(app.startsWith('sites/') && f.startsWith(join(pub, 'ds') + sep)));
  for (const f of files) {
    const rel = relative(pub, f).split(sep).join('/');
    const text = readFileSync(f, 'utf8');
    // the shared rooms (packages/rooms) and the kit's own home.js are kit copies, checked where they are written
    const kitCopy = rel.startsWith('rooms/') || rel === 'js/home.js';
    if (template && !kitCopy && rel.endsWith('.js') && /homeHtml\(/.test(text) && /from\s+['"](\.\/|\/js\/)home\.js['"]/.test(text)) home = true;
    for (const [rule, check] of Object.entries(checks)) {
      if (kitCopy && TEMPLATE_RULES.includes(rule)) continue;
      const count = SAMENESS_RULES.includes(rule) && !sameness(app) ? (rule === 'own-font' ? remoteFonts(text) : 0) : check(rel, text);
      if (count > 0) out.push({ app, rule, note: rel, count });
    }
    if (app.startsWith('sites/')) {
      const count = siteChrome(rel, text);
      if (count > 0) out.push({ app, rule: 'site-chrome', note: rel, count });
      const gaps = siteSpacing(rel, text);
      if (gaps > 0) out.push({ app, rule: 'site-spacing', note: rel, count: gaps });
    }
  }
  if (template && !home) out.push({ app, rule: 'home-template', note: 'js', count: 1 });
  // Server-rendered and built pages: their templates live in src/ and scripts/, outside public/.
  if (app.startsWith('sites/')) {
    const base = dirname(pub);
    for (const f of ['src', 'scripts'].flatMap((d) => walk(join(base, d))).filter((f) => !f.includes(`${sep}node_modules${sep}`))) {
      const text = readFileSync(f, 'utf8');
      const note = relative(base, f).split(sep).join('/');
      const count = siteChrome(f, text);
      if (count > 0) out.push({ app, rule: 'site-chrome', note, count });
      // Stylesheets built from src/ (Reelmap) count like the ones in public/.
      const gaps = siteSpacing(f, text);
      if (gaps > 0) out.push({ app, rule: 'site-spacing', note, count: gaps });
    }
  }
  return out;
}

export function checkAll(root = ROOT) {
  const template = new Set(templateGames(root));
  return listApps(root).flatMap(({ app, public: pub }) => scanApp(app, pub, { template: template.has(app) }))
    .sort((a, b) => a.app.localeCompare(b.app) || a.rule.localeCompare(b.rule) || a.note.localeCompare(b.note));
}

// Violations minus the ones an exception covers (exceptions are per app and rule).
export function applyExceptions(violations, exceptions) {
  return violations.filter((v) => !exceptions.some((e) => e.app === v.app && e.rule === v.rule));
}

// Compare current violations with the known list. Returns human-readable problems (empty when conformant).
export function compareKnown(current, known) {
  const key = (v) => `${v.app}\u0000${v.rule}\u0000${v.note}`;
  const now = new Map(current.map((v) => [key(v), v]));
  const was = new Map(known.map((v) => [key(v), v]));
  const problems = [];
  for (const [k, v] of now) {
    const k0 = was.get(k);
    if (!k0) problems.push(`NEW ${v.app} ${v.rule} ${v.note} (${v.count})`);
    else if (k0.count !== v.count) problems.push(`CHANGED ${v.app} ${v.rule} ${v.note}: known ${k0.count}, now ${v.count}`);
  }
  for (const [k, v] of was) {
    if (!now.has(k)) problems.push(`FIXED ${v.app} ${v.rule} ${v.note}: remove it from scripts/design-standard-known.json`);
  }
  return problems;
}

// Table of app x rule counts for the PR body.
export function summarise(violations) {
  const apps = [...new Set(violations.map((v) => v.app))].sort();
  const rules = Object.keys(RULES);
  const rows = apps.map((app) => {
    const row = { app };
    for (const r of rules) row[r] = violations.filter((v) => v.app === app && v.rule === r).reduce((s, v) => s + v.count, 0);
    row.total = rules.reduce((s, r) => s + row[r], 0);
    return row;
  });
  return { rules, rows };
}

// ---- CLI ------------------------------------------------------------------------------------------------------------

const isMain = process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url;
if (isMain) {
  const current = checkAll(ROOT);
  if (process.argv.includes('--write-known')) {
    writeFileSync(join(ROOT, 'scripts/design-standard-known.json'), JSON.stringify(current, null, 2) + '\n');
    console.log(`Wrote ${current.length} known violation(s).`);
  } else if (process.argv.includes('--table')) {
    const { rules, rows } = summarise(current);
    console.log(['app', ...rules, 'total'].join(' | '));
    for (const r of rows) console.log([r.app, ...rules.map((x) => r[x]), r.total].join(' | '));
  } else {
    console.log(JSON.stringify(current, null, 2));
  }
}
