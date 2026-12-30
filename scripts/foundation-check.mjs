// Foundation rules (docs/design-standard.md, "Shared foundation"; Nishant, 2026-12-10). Pure: reads files, no browser.
// They apply to the games in scripts/games-template.json and the sites in scripts/sites-template.json, and with no
// allowance to the kit's own CSS (scripts/foundation.test.mjs). Pages not yet migrated are listed under "pending" in
// those two files, as "file: rule"; the list only shrinks (the test fails when a listed page passes).
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join, relative, sep, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { TYPE_SCALE, CONTROL_H } from '../packages/foundation/tokens.mjs';
import * as games from '../packages/game-kit/chrome.mjs';
import * as sites from '../packages/nk-design-system/chrome/chrome.mjs';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

export const FOUNDATION_RULES = {
  'type-scale': 'A font size is off the shared scale (15, 17, 20, 22, 28, 40, display 44/64, or a scale token).',
  'small-text': 'A font size is under 15px.',
  'control-height': 'An input, select, search field or button is not 52px tall (square 44px icon buttons are allowed).',
  'control-shadow': 'An input, select, search field or button has a drop shadow (cards keep theirs; controls never do).',
  'chrome-markup': 'A <header> or <footer> is not the shared one, byte for byte (fill it from chrome.mjs or a marker block).',
};
// Game-only rules: whole-app checks of the kit's play helpers (packages/game-kit/play.js).
export const PLAY_RULES = {
  'host-menu': 'The game does not mount the shared Host menu (mountMenu from js/play.js) on its in-game screens.',
  'save-resume': 'The game does not save after every move and offer Resume (savedGame from js/play.js).',
  'back-stack': 'In-game screens add no history entries, so Back leaves the game (backStack from js/play.js).',
  'leave-guard': 'The header links leave a game in progress without asking (guardLeave from js/play.js).',
  'home-form': 'The game home holds a settings form (a setup slot in homeHtml, or inputs, selects or textareas in index.html). Home is the headline card, the tagline and the buttons; settings are their own step.',
};

// ---- font sizes -------------------------------------------------------------------------------------------------------

const PX_OK = new Set(TYPE_SCALE);
// Tokens that resolve to a scale step: the foundation's own, and the older names that now point at it.
const TOKEN_OK = /^--(?:f-fs-(?:xs|sm|md|lg|xl|2xl|3xl|small|body|lead|h1|h2|h3|display)(?:-px|-phone-px)?|nk-fs-(?:small|body|lead|h1|h2|h3|display)(?:-px|-phone-px)?|fs-(?:display|title1|title2|title3|lead|body|callout|sub|foot|score))$/;
const KEYWORDS = new Set(['inherit', 'initial', 'unset', 'revert', '1em', '100%']);

const strip = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '');
const styleText = (file, text) => (file.endsWith('.css') ? text
  : file.endsWith('.html') ? [...text.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map((m) => m[1]).join('\n') : '');

// The size in a font-size value or a font shorthand: { ok, small }.
export function judgeSize(value) {
  const v = value.trim().replace(/\s*!important$/, '');
  if (KEYWORDS.has(v)) return { ok: true, small: false };
  const token = /^var\((--[\w-]+)(?:,[^)]*)?\)$/.exec(v);
  if (token) return { ok: TOKEN_OK.test(token[1]), small: false };
  const len = /^(\d*\.?\d+)(px|rem)$/.exec(v);
  if (len) {
    const px = len[2] === 'rem' ? +len[1] * 16 : +len[1];
    return { ok: PX_OK.has(px), small: px < 15 };
  }
  // calc(), clamp(), em, %, vw and other units are not on the scale; a small raw length inside still counts as small
  const raw = [...v.matchAll(/(\d*\.?\d+)(px|rem)\b/g)].map((m) => (m[2] === 'rem' ? +m[1] * 16 : +m[1]));
  return { ok: false, small: raw.some((px) => px < 15) };
}

// The size part of a `font:` shorthand ("700 var(--f-fs-md)/1.2 var(--f-ui-font)"), or null for a system keyword.
export function shorthandSize(value) {
  const v = value.trim();
  if (/^(inherit|initial|unset|revert|caption|icon|menu|message-box|small-caption|status-bar)$/.test(v)) return null;
  const token = /var\(--[\w-]*fs-[\w-]*(?:,[^)]*)?\)/.exec(v);
  if (token) return token[0];
  const m = /(?:^|\s)((?:clamp|calc|min|max)\([^;]*?\)(?=\s*[/\s])|\d*\.?\d+(?:px|rem|em|%|vw|ch))(?=\s*\/|\s+[^\s])/.exec(v);
  return m ? m[1] : 'unknown';
}

export function fontSizes(file, text) {
  // The Text size setting (owner ask 2026-12-26) scales the root by a percentage. That is not a size on the type scale:
  // the scale's own rem sizes grow with it. Only that selector is left out.
  const css = strip(styleText(file, text)).replace(/:root\[data-text="\w+"\]\s*\{\s*font-size:\s*1\d\d(?:\.\d+)?%\s*\}/g, '');
  let offScale = 0, small = 0;
  for (const m of css.matchAll(/(?:^|[;{\s])(font-size|font)\s*:\s*([^;}]+)/g)) {
    const size = m[1] === 'font' ? shorthandSize(m[2]) : m[2];
    if (size === null) continue;
    const j = size === 'unknown' ? { ok: false, small: false } : judgeSize(size);
    if (!j.ok) offScale++;
    if (j.small) small++;
  }
  return { 'type-scale': offScale, 'small-text': small };
}

// ---- controls ---------------------------------------------------------------------------------------------------------

const CONTROL_SEL = /(^|[\s,>+~(])(input|select|button)\b|\.[\w-]*(btn|button|input|select|search|field)(?![\w-]*(label|note|hint|help|row|icon|error))\b/i;
const NOT_CONTROL = /checkbox|radio|range|toggle|textarea|summary|::?(placeholder|-webkit|after|before)|f-header|nk-top|f-footer|nk-foot|:disabled|\[disabled\]/i;
const HEIGHT_OK = new Set([`${CONTROL_H}px`, `${CONTROL_H / 16}rem`, 'var(--f-btn-h)', 'var(--control-h)', 'var(--f-control-h)', 'var(--nk-control-h)',
  'auto', '0', '100%', 'inherit', 'initial', 'unset', 'none', 'fit-content', 'max-content', 'min-content']);

function rules(css) {
  const out = [];
  for (const m of strip(css).matchAll(/([^{}@]+)\{([^{}]*)\}/g)) out.push({ sel: m[1].trim(), body: m[2] });
  return out;
}
const decls = (body, prop) => [...body.matchAll(new RegExp(`(?:^|;)\\s*(${prop})\\s*:\\s*([^;]+)`, 'g'))].map((m) => ({ prop: m[1], value: m[2].trim().replace(/\s*!important$/, '') }));

// Shadows that are drawn below the box: a non-zero x or y offset, or a shadow token. Rings (0 0 0 3px) and inset are fine.
export function isDropShadow(value) {
  if (/^(none|initial|unset|inherit|revert)$/.test(value)) return false;
  return value.split(/,(?![^(]*\))/).some((one) => {
    const s = one.trim();
    if (/\binset\b/.test(s)) return false;
    if (/^var\(--[\w-]*shadow[\w-]*\)$/.test(s)) return true;
    const nums = [...s.replace(/var\([^)]*\)|rgba?\([^)]*\)|color-mix\([^)]*\)/g, '').matchAll(/(-?\d*\.?\d+)(px|rem|em)?/g)].map((n) => +n[1]);
    return nums.length >= 2 && (nums[0] !== 0 || nums[1] !== 0);
  });
}

export function controls(file, text) {
  let height = 0, shadow = 0;
  for (const { sel, body } of rules(styleText(file, text))) {
    const parts = sel.split(/,(?![^(]*\))/).map((s) => s.trim()).filter((s) => CONTROL_SEL.test(s) && !NOT_CONTROL.test(s));
    if (!parts.length) continue;
    const width = decls(body, 'width|min-width').map((d) => d.value);
    for (const d of decls(body, 'height|min-height')) {
      // a square icon button (44 x 44) is a tap target, not a text control
      if (!HEIGHT_OK.has(d.value) && !width.includes(d.value)) height++;
    }
    // a hover or press rule is the interaction spec's lift shadow (docs/design-standard.md, "Interaction states"), not a resting drop shadow
    if (!parts.every((x) => /:(hover|active)\b/.test(x))) for (const d of decls(body, 'box-shadow')) if (isDropShadow(d.value)) shadow++;
  }
  return { 'control-height': height, 'control-shadow': shadow };
}

// ---- chrome markup ----------------------------------------------------------------------------------------------------

const unesc = (s) => s.replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const attr = (html, re) => { const m = re.exec(html); return m ? unesc(m[1]) : undefined; };

// The one app whose top bar may carry a settings link where the sun/moon button would be (owner, 2026-12-21: Reelmap follows the
// device and keeps the manual light/dark choice on its Settings page). Every other app's header must still be exactly the
// default one, button included. Add an app here only on an owner decision.
const SETTINGS_LINK_APPS = new Set(['sites/reelmap']);

// Re-renders a header or footer from the arguments it shows; shared markup is exactly what chrome.mjs writes for them.
export function isSharedChrome(el, app = '') {
  try {
    if (el.startsWith('<header class="f-header f-header--game">')) {
      const args = { name: attr(el, /<span class="f-header-title">([^<]*)<\/span>/), family: el.includes('f-family-link') ? (attr(el, /class="f-header-gn f-family-link" href="([^"]*)"/) === sites.SITES_URL ? 'sites' : true) : false };
      return games.header({ ...args, menu: el.includes('popovertarget="f-nav"') }) === el;
    }
    if (el.startsWith('<footer class="f-footer f-footer--game">')) {
      return games.footer({ note: attr(el, /<p class="f-footer-note">([^<]*)<\/p>/) || '', sites: el.includes('f-footer-sites') }) === el;
    }
    if (el.startsWith('<header class="nk-top">')) {
      const fam = attr(el, /class="nk-top__family-link nk-family-link" href="([^"]*)"/);
      const help = { href: attr(el, /<a class="nk-top__icon-link" href="([^"]*)"/), label: attr(el, /<a class="nk-top__icon-link" href="[^"]*" aria-label="([^"]*)"/) };
      const home = attr(el, /<a class="nk-top__brand" href="([^"]*)"/);
      const current = /nk-top__brand" href="[^"]*" aria-current/.test(el) ? home : /aria-current="page">/.test(el) ? help.href : '';
      // an app in SETTINGS_LINK_APPS links to its settings page where the button would be (chrome.mjs, header({ settings }));
      // a site listed with "themeOn" in site-identity.json renders the bar with no button at all (theme: false)
      const sHref = !SETTINGS_LINK_APPS.has(app) ? undefined : attr(el, /<a class="nk-top__icon-link nk-top__settings" href="([^"]*)"/);
      const settings = sHref ? { href: sHref, label: attr(el, /<a class="nk-top__icon-link nk-top__settings" href="[^"]*" aria-label="([^"]*)"/) } : null;
      const args = { name: attr(el, /<span class="nk-top__name">([^<]*)<\/span>/), home, help, current, settings,
        family: fam === sites.SITES_URL ? 'sites' : fam === sites.GAMES_URL ? 'games' : 'none', theme: el.includes('data-theme-settings'), menu: el.includes('popovertarget="nk-nav"') };
      return sites.header(args) === el;
    }
    if (el.startsWith('<footer class="nk-foot">')) {
      const credits = attr(el, /href="https:\/\/sites\.hatethespurs\.com\/credits\/#([^"]*)"/);
      const note = /<p class="nk-foot__note">([\s\S]*)<\/p><\/div><\/footer>$/.exec(el)?.[1] || '';
      return sites.footer({ credits, note }) === el;
    }
  } catch { return false; }
  return false;
}

// A site listed in site-identity.json with "chrome": "own" draws its own bar and footer, but must keep what they do.
export const ownChrome = (app, root = ROOT) => {
  const f = join(root, 'scripts/site-identity.json');
  return existsSync(f) && JSON.parse(readFileSync(f, 'utf8')).sites?.[app]?.chrome === 'own';
};
export function isOwnChrome(el) {
  if (el.startsWith('<header class="nk-top">')) return el.includes('data-theme-settings') && el.includes('href="/help/"');
  if (el.startsWith('<footer class="nk-foot">')) return /\/credits\/#[a-z-]+"[^>]*>Credits</.test(el) && el.includes('>Made by hatethespurs<');
  return false;
}

// A site with "screens" in site-identity.json draws old computer screens in those stylesheets (owner ask): the type scale,
// 15px minimum and control height do not apply to them. Everything else on the site is checked as usual.
export const periodScreens = (app, root = ROOT) => {
  const f = join(root, 'scripts/site-identity.json');
  return existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')).sites?.[app]?.screens || [] : [];
};

export function chromeMarkup(file, text, app = '', own = false) {
  if (!/\.(html|js|mjs|ts)$/.test(file)) return 0;
  let n = 0;
  if (file.endsWith('.html')) {
    for (const m of text.matchAll(/<(header|footer)\b[\s\S]*?<\/\1>/gi)) if (!isSharedChrome(m[0], app) && !(own && isOwnChrome(m[0]))) n++;
    return n;
  }
  // Scripts and server templates: a header or footer written as a string. The chrome modules' own output is fine.
  return [...text.matchAll(/<(header|footer)\b/gi)].length;
}

// ---- play helpers (games) ---------------------------------------------------------------------------------------------

const PLAY_CALLS = { 'host-menu': 'mountMenu', 'save-resume': 'savedGame', 'back-stack': 'backStack', 'leave-guard': 'guardLeave' };
export function playHelpers(jsFiles) {
  const own = jsFiles.filter(({ rel }) => rel !== 'js/play.js' && !rel.startsWith('rooms/'));
  const imports = own.filter(({ text }) => /from\s+['"](\.\/|\/js\/|\.\.\/js\/)play\.js['"]/.test(text));
  return Object.fromEntries(Object.entries(PLAY_CALLS).map(([rule, fn]) => [rule, imports.some(({ text }) => new RegExp(`\\b${fn}\\(`).test(text)) ? 0 : 1]));
}

// The game home is the short template: no setup form on it. A `setup:` option on a homeHtml(...) call, or a form control
// in index.html outside <noscript>, counts. (A join form that sits on the front page is the same problem.)
export function homeForm(jsFiles, indexHtml = '') {
  let n = 0;
  for (const { rel, text } of jsFiles) {
    if (rel === 'js/home.js' || rel === 'js/play.js' || rel.startsWith('rooms/')) continue;
    for (const m of text.matchAll(/\bhomeHtml\(/g)) {
      let depth = 0, i = m.index + m[0].length - 1;
      const start = i;
      for (; i < text.length; i++) { if (text[i] === '(') depth++; else if (text[i] === ')' && --depth === 0) break; }
      if (/\bsetup\s*:(?!\s*(['"`])\1)/.test(text.slice(start, i))) n++;
    }
  }
  const body = indexHtml.replace(/<noscript[\s\S]*?<\/noscript>/gi, '');
  if (/<(input|select|textarea)\b/i.test(body)) n++;
  return n;
}

// ---- home content -----------------------------------------------------------------------------------------------------
// A game's home is a headline card and a few actions: no rules block and no settings form (the rules are one tap away on the help
// page). Checked for the three hash-routed games so far; the home() function of js/app.js is what is read.
export const HOME_CHECKED = ['games/mafia-night', 'games/quest-night', 'games/council-night'];
export function homeContent(jsFiles) {
  const app = jsFiles.find(({ rel }) => rel === 'js/app.js');
  const m = app && /\nfunction home\(\) \{([\s\S]*?)\n\}\n/.exec(app.text);
  if (!m) return 0;
  return /class="f-rules|<ol class="(?!hq-list)|<select\b|type="checkbox"|f-switch|class="[^"]*settings/i.test(m[1]) ? 1 : 0;
}

// ---- scanning ---------------------------------------------------------------------------------------------------------

function walk(dir, out = []) {
  if (!existsSync(dir)) return out;
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name === 'dist') continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out); else out.push(p);
  }
  return out;
}

// public/vendor/ holds third-party libraries shipped as they are (MapLibre); they are not checked against our type or control rules.
const KIT_COPY = /^(public\/)?(family\.css|signature\.css|table\.css|ds\/|rooms\/|vendor\/|fonts\/|js\/home\.js|js\/play\.js)/;

// Every foundation violation in one app, as [{ app, rule, note: file }] (one entry per file and rule).
export function scanFoundation(app, root = ROOT) {
  const base = join(root, app);
  const dirs = app.startsWith('sites/') ? ['public', 'src', 'scripts'] : ['public'];
  const out = [];
  const js = [];
  for (const d of dirs) {
    for (const f of walk(join(base, d)).filter((f) => /\.(html|css|js|mjs|ts)$/.test(f))) {
      const rel = relative(join(base, 'public'), f).split(sep).join('/');
      const note = relative(base, f).split(sep).join('/');
      if (KIT_COPY.test(note.replace(/^public\//, ''))) continue;
      const text = readFileSync(f, 'utf8');
      if (d === 'public' && /\.js$/.test(f)) js.push({ rel, text });
      const screen = periodScreens(app, root).includes(note);
      const counts = { ...(screen ? {} : { ...fontSizes(note, text), ...controls(note, text) }), 'chrome-markup': (d === 'public' || note.endsWith('.html')) ? chromeMarkup(note, text, app, ownChrome(app, root)) : 0 };
      for (const [rule, n] of Object.entries(counts)) if (n > 0) out.push({ app, rule, note });
    }
  }
  if (app.startsWith('games/') && !hubs(root).includes(app)) for (const [rule, n] of Object.entries(playHelpers(js))) if (n > 0) out.push({ app, rule, note: 'js' });
  if (app.startsWith('games/') && !hubs(root).includes(app)) {
    const idx = join(base, 'public/index.html');
    if (homeForm(js, existsSync(idx) ? readFileSync(idx, 'utf8') : '') > 0) out.push({ app, rule: 'home-form', note: 'js' });
  }
  return out;
}

// Front pages that are not a game (the Game Night hub): the type scale, controls and chrome apply, the play helpers do not.
export const hubs = (root = ROOT) => {
  const f = join(root, 'scripts/games-template.json');
  return existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')).hubs || [] : [];
};

export function foundationApps(root = ROOT) {
  const read = (f) => (existsSync(join(root, 'scripts', f)) ? JSON.parse(readFileSync(join(root, 'scripts', f), 'utf8')) : {});
  const g = read('games-template.json'), s = read('sites-template.json');
  return { apps: [...(g.games || []), ...(g.hubs || []), ...(s.sites || [])], pending: { ...(g.pending || {}), ...(s.pending || {}) } };
}

// Problems against the pending list: a violation that is not listed, or a listed one that is fixed.
export function comparePending(found, pending) {
  const key = (v) => `${v.note}: ${v.rule}`;
  const problems = [];
  const apps = new Set([...found.map((v) => v.app), ...Object.keys(pending)]);
  for (const app of apps) {
    const have = new Set(found.filter((v) => v.app === app).map(key));
    const listed = new Set(pending[app] || []);
    for (const k of have) if (!listed.has(k)) problems.push(`NEW ${app} ${k}`);
    for (const k of listed) if (!have.has(k)) problems.push(`FIXED ${app} ${k}: remove it from "pending"`);
  }
  return problems;
}

// The home-content rule, for the apps in HOME_CHECKED (whether or not they are on the template list yet).
export function scanHomeContent(app, root = ROOT) {
  const f = join(root, app, 'public/js/app.js');
  if (!existsSync(f)) return [];
  return homeContent([{ rel: 'js/app.js', text: readFileSync(f, 'utf8') }]) > 0 ? [{ app, rule: 'home-content', note: 'public/js/app.js' }] : [];
}

export function checkFoundation(root = ROOT) {
  const { apps } = foundationApps(root);
  return [...apps.flatMap((app) => scanFoundation(app, root)), ...HOME_CHECKED.flatMap((app) => scanHomeContent(app, root))];
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const found = checkFoundation();
  if (process.argv.includes('--pending')) {
    const by = {};
    for (const v of found) (by[v.app] ||= []).push(`${v.note}: ${v.rule}`);
    console.log(JSON.stringify(by, null, 2));
  } else {
    const problems = comparePending(found, foundationApps().pending);
    console.log(problems.length ? problems.join('\n') : 'foundation rules: no new violations');
    if (problems.length) process.exit(1);
  }
}
