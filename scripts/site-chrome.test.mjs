// The shared site top bar and footer (packages/nk-design-system/chrome). No browser, no network.
import assert from 'node:assert/strict';
import test from 'node:test';
import { header, footer, fill, SITES_URL, GAMES_URL, CREDITS_URL } from '../packages/nk-design-system/chrome/chrome.mjs';
import { plan, ROOT } from './sync-ds.mjs';
import { siteChrome } from './design-standard-check.mjs';
import { relative } from 'node:path';

test('every site copy of the design system and every static chrome block is in sync (npm run sync-ds)', () => {
  assert.deepEqual(plan().map((p) => relative(ROOT, p.file)), []);
});

const H = { href: '/help', label: 'Help and FAQ' };

test('the top bar: the app icon and name (its home) on the left, then the sites mark and help, as icons only', () => {
  const html = header({ name: 'NYC Trains', help: H });
  assert.match(html, /^<header class="nk-top">/);
  assert.match(html, /<a class="nk-top__brand" href="\/"><img class="nk-top__icon" src="\/favicon.svg" alt="" width="28" height="28">NYC Trains<\/a>/);
  const icons = [...html.matchAll(/<a class="nk-top__icon-link" href="([^"]+)" aria-label="([^"]+)"/g)].map((m) => [m[1], m[2]]);
  assert.deepEqual(icons, [[SITES_URL, 'Hate the Spurs sites'], ['/help', 'Help and FAQ']]);
  assert.doesNotMatch(html.replace(/<svg[\s\S]*?<\/svg>/g, ''), /All sites|All games|Game Night|<nav|<details/);
  assert.throws(() => header({ name: 'x' }), /help/);
});

test('games get the Game Night mark and a How to play help link', () => {
  const html = header({ name: 'Bluff Dice', family: 'games', help: { href: '/how-to-play', label: 'How to play' } });
  assert.match(html, new RegExp(`href="${GAMES_URL}" aria-label="Game Night"`));
  assert.match(html, /aria-label="How to play"/);
});

test('names are escaped and the page shown is marked', () => {
  const html = header({ name: 'A & <B>', help: H, current: '/help' });
  assert.match(html, /A &amp; &lt;B&gt;/);
  assert.match(html, /aria-label="Help and FAQ" title="Help and FAQ" aria-current="page"/);
});

test('the footer: Credits (to the app anchor) and its note on the left, Made by hatethespurs on the right', () => {
  const html = footer({ credits: 'nyc-trains', note: 'Times come from the MTA.' });
  const order = ['>Credits<', 'Times come from the MTA.', '>Made by hatethespurs<'].map((s) => html.indexOf(s));
  assert.ok(order.every((i) => i > 0), order.join());
  assert.deepEqual([...order].sort((a, b) => a - b), order);
  assert.match(html, new RegExp(`href="${CREDITS_URL}#nyc-trains"`));
  assert.match(html, new RegExp(`<a class="nk-foot__made" href="${SITES_URL}">Made by hatethespurs</a>`));
  assert.doesNotMatch(footer({ credits: 'x' }), /nk-foot__note/);
});

test('static blocks re-render from their JSON and filling twice changes nothing', () => {
  const page = '<!-- nk-header {"name":"X","help":{"href":"/help"}} --><!-- /nk-header -->\n<!-- nk-footer {"credits":"x","note":"N"} -->old<!-- /nk-footer -->';
  const once = fill(page);
  assert.ok(once.includes(header({ name: 'X', help: { href: '/help' } })) && once.includes(footer({ credits: 'x', note: 'N' })));
  assert.equal(fill(once), once);
});

test('the design-standard rule counts a page without the shared chrome, or with its own header or footer', () => {
  const good = `<body>${header({ name: 'X', help: H })}<main></main>${footer({ credits: 'x' })}</body>`;
  assert.equal(siteChrome('index.html', good), 0);
  assert.equal(siteChrome('index.html', '<body><header class="bar"></header><main></main><footer></footer></body>'), 4);
  assert.equal(siteChrome('render.js', "import { header, footer } from '../../../packages/nk-design-system/chrome/chrome.mjs';\n`<body>${header({ name })}${footer({ credits })}</body>`"), 0);
  assert.equal(siteChrome('app.js', 'no page here'), 0);
});

test('site spacing: margins, paddings, gaps and offsets come from the shared tokens, in the sites and in the system', async () => {
  const { siteSpacing } = await import('./design-standard-check.mjs');
  assert.equal(siteSpacing('a.css', '.x{padding:var(--card-pad);gap:var(--s3) var(--s4);margin:0 auto;top:50%;left:calc(-1 * var(--s2))}'), 0);
  assert.equal(siteSpacing('a.css', '.x{padding:var(--s4, 16px);scroll-margin-top:calc(var(--bar-h) + env(safe-area-inset-top))}'), 0);
  assert.equal(siteSpacing('a.css', '.x{padding:0 10px;gap:2px}.y{margin-top:1.2em;border-top:1px solid;width:44px}'), 3);
  assert.equal(siteSpacing('a.css', '/* padding: 8px */ .x{--margin:20px}'), 0);
  const { readdirSync, readFileSync } = await import('node:fs');
  const dir = new URL('../packages/nk-design-system/css/', import.meta.url);
  for (const f of readdirSync(dir).filter((n) => n.endsWith('.css'))) assert.equal(siteSpacing(f, readFileSync(new URL(f, dir), 'utf8')), 0, f);
});
