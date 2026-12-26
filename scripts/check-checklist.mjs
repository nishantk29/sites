// The site checklist, run over every app on every pull request: node scripts/check-checklist.mjs
// Each app must pass the same list, so a gap found once can't ship again. Pure Node, no browser.
//   how-to-play  games: a "How to play" button or link (not "Rules & FAQ" or a bare "?")
//   header       games: the family header (.f-header)
//   laptop       games: a layout for wide screens, so a laptop isn't a phone-width strip
//   not-found    a 404 page: public/404.html served by not_found_handling or the Worker, or one the Worker renders
//   motion       nothing loops forever except an ambient background inside .bg-scene (AGENTS.md, 2026-12-05)
//   all-caps     no text-transform:uppercase on labels (a join-code input is the one exception)
//   rooms        room files only in games that have a Durable Object to hold the room
//   text         no NaN, undefined, [object Object] or em dash in a page's visible text
//   units        money and units are written one way: $5,000 not $ 5000, 5 MWh not 5MWh or 5 Mwh
// Known gaps live in scripts/checklist-known.json with a reason. The list may only shrink: a known gap that is
// fixed must be taken off it, so the run also fails on a stale entry.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const walk = (d, exts) => fs.existsSync(d) ? fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => {
  const f = path.join(d, e.name);
  if (e.isDirectory()) return ['node_modules', 'fonts', 'ds', 'data', 'dist'].includes(e.name) ? [] : walk(f, exts);
  return exts.some((x) => e.name.endsWith(x)) ? [f] : [];
}) : [];
const read = (f) => fs.readFileSync(f, 'utf8');

// Visible text of an HTML file: no comments, scripts, styles or tags.
export function visibleText(html) {
  return html.replace(/<!--[\s\S]*?-->/g, ' ').replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ');
}

const MONEY_AND_UNITS = [
  ['a space after the currency sign', /[$£€₹]\s+\d/],
  ['a large number with no thousands separator', /[$£€₹]\d{5,}|\b\d{5,}(?=\s?(?:[kMGT]W|[kMGT]Wh|km|kg|miles)\b)/],
  ['a number run into its unit', /\b\d(?:[\d,.]*\d)?(?:[kMGT]W|[kMGT]Wh|km|kg|GB|TB|MB)\b/],
  ['a unit in the wrong capitals', /\b\d[\d,.]*\s?(?:Mw|mw|Mwh|mwh|MWH|Kw|KW|Kwh|KWh|KWH|kwh|Gwh|GWH|KM|Kg|KG)\b/],
  ['the currency written twice', /[$£€]\d[\d,.]*\s?(?:dollars|pounds|euros)\b/],
];

/** Money and units written wrongly in a page, one line per kind. Inline tags join, so $<b>5</b> reads as $5. */
export function unitFaults(html) {
  const text = visibleText(html.replace(/<\/?(?:span|b|strong|em|i|a|abbr|sup|sub|data)\b[^>]*>/gi, ''));
  return MONEY_AND_UNITS.flatMap(([why, re]) => { const m = text.match(re); return m ? [`${why} ("${m[0]}")`] : []; });
}

// Rules (selector + body) of a stylesheet, with comments removed. Media queries are flattened, which is fine here.
function rules(css) {
  return [...css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({ sel: m[1].trim(), body: m[2] }));
}

/** @returns {Array<{check: string, detail: string}>} the gaps one app has */
export function checkApp(app) {
  const gaps = [];
  const gap = (check, detail) => gaps.push({ check, detail });
  const pub = path.join(app, 'public');
  const isGame = app.startsWith('games/') || app.includes('/games/');
  const isHub = path.basename(app) === 'hub';
  const wrangler = read(path.join(app, 'wrangler.jsonc'));
  const html = walk(pub, ['.html']);
  const scripts = walk(pub, ['.js', '.mjs']);
  const css = walk(pub, ['.css']);
  const uiText = [...html.map((f) => visibleText(read(f))), ...scripts.map(read)].join('\n');

  if (isGame && !isHub) {
    if (!/How to play/.test(uiText)) gap('how-to-play', 'no "How to play" button or link');
    if (/Rules (&|&amp;|and) FAQ/.test(uiText)) gap('how-to-play', 'labelled "Rules & FAQ" instead of "How to play"');
    if (![...html, ...scripts].some((f) => /\bf-header\b/.test(read(f)))) gap('header', 'no family header (.f-header)');
    // A laptop layout: some rule only for wide screens (48rem / 768px or more), so a laptop isn't a phone strip.
    // Two copies don't count on their own: the shared rooms.css widens only the room's lobby, and the kit's
    // family.css has the two-pane frame, which counts only when the game's own markup uses it (.f-wrap).
    const usesKitFrame = [...html, ...scripts].some((f) => /\bf-wrap\b/.test(read(f)));
    const wide = css.filter((f) => !f.includes(`${path.sep}rooms${path.sep}`) && (usesKitFrame || path.basename(f) !== 'family.css'))
      .some((f) => [...read(f).matchAll(/min-width\s*:\s*(\d+(?:\.\d+)?)(rem|em|px)/g)].some(([, n, u]) => (u === 'px' ? +n / 16 : +n) >= 48));
    if (!wide) gap('laptop', 'no layout for wide screens (no min-width media query of 48rem or more)');
  }

  // A 404 page is served by the assets setting, or by a Worker that sends public/404.html or renders its own.
  const workerSrc = walk(path.join(app, 'src'), ['.js', '.mjs', '.ts']).map(read);
  const served = /"not_found_handling"\s*:\s*"404-page"/.test(wrangler) || workerSrc.some((s) => /404\.html/.test(s));
  const has404 = fs.existsSync(path.join(pub, '404.html')) && served;
  if (!has404 && !workerSrc.some((s) => /Page not found/.test(s))) gap('not-found', 'no 404 page (public/404.html that the assets setting or the Worker serves, or one the Worker renders)');

  // Third-party CSS under /vendor/ is not ours to restyle.
  for (const f of css.filter((f) => !f.includes(`${path.sep}vendor${path.sep}`))) for (const r of rules(read(f))) {
    if (/\binfinite\b/.test(r.body) && /animation/.test(r.body) && !/\.bg-scene\b/.test(r.sel)) gap('motion', `${path.relative(app, f)}: "${r.sel}" loops forever outside .bg-scene`);
    if (/text-transform\s*:\s*uppercase/.test(r.body) && !/code/i.test(r.sel)) gap('all-caps', `${path.relative(app, f)}: "${r.sel}" is all caps`);
  }
  for (const f of scripts) if (/animation[^;\n]*\binfinite\b|iterations\s*:\s*Infinity/.test(read(f))) gap('motion', `${path.relative(app, f)} starts an endless animation`);

  if (fs.existsSync(path.join(pub, 'rooms')) && !/durable_objects/.test(wrangler)) gap('rooms', 'room files but no Durable Object to hold a room');

  for (const f of html) {
    const t = visibleText(read(f));
    for (const bad of ['NaN', 'undefined', '[object Object]']) if (new RegExp(`(^|\\W)${bad.replace(/[[\]]/g, '\\$&')}(\\W|$)`).test(t)) gap('text', `${path.relative(app, f)} shows "${bad}"`);
    if (t.includes('—')) gap('text', `${path.relative(app, f)} has an em dash in its text`);
    for (const why of unitFaults(read(f))) gap('units', `${path.relative(app, f)} has ${why}`);
  }
  return gaps;
}

export function allApps(root = '.') {
  return ['games', 'sites'].flatMap((g) => fs.existsSync(path.join(root, g)) ? fs.readdirSync(path.join(root, g)).map((n) => path.join(root, g, n)) : [])
    .filter((a) => fs.existsSync(path.join(a, 'wrangler.jsonc'))).sort();
}

/** Compares gaps with the known list. @returns {{ fail: string[], warn: string[] }} */
export function judge(found, known) {
  const fail = [], warn = [];
  for (const [app, gaps] of found) for (const g of gaps) {
    const k = known.find((x) => x.app === app && x.check === g.check);
    if (k) warn.push(`${app} ${g.check}: ${g.detail} (known: ${k.reason})`);
    else fail.push(`${app} ${g.check}: ${g.detail}`);
  }
  for (const k of known) {
    const gaps = found.get(k.app);
    if (!gaps) fail.push(`${k.app} ${k.check}: listed in scripts/checklist-known.json, but that app no longer exists`);
    else if (!gaps.some((g) => g.check === k.check)) fail.push(`${k.app} ${k.check}: fixed now, so take it off scripts/checklist-known.json`);
  }
  return { fail, warn };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const known = JSON.parse(read('scripts/checklist-known.json'));
  const found = new Map(allApps().map((a) => [a, checkApp(a)]));
  const { fail, warn } = judge(found, known);
  for (const w of warn) console.log(`::warning title=Site checklist::${w}`);
  if (fail.length) { console.error(`\n${fail.length} checklist problem(s):\n- ${fail.join('\n- ')}`); process.exit(1); }
  console.log(`site checklist ok (${found.size} apps, ${warn.length} known gaps left)`);
}
