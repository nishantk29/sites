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

test('the default top bar is the one family header: icon and name on the left, one menu button on the right (Home, All sites, light/dark, help)', () => {
  const html = header({ name: 'NYC Trains', help: H });
  assert.match(html, /^<header class="nk-top">/);
  assert.match(html, /<button[^>]*class="nk-nav-btn"[^>]*popovertarget="nk-nav"/, 'one menu button');
  const items = [...html.match(/<nav class="nk-nav" id="nk-nav" popover[^>]*>([\s\S]*?)<\/nav>/)[1].replace(/<svg[\s\S]*?<\/svg>/g, '').matchAll(/<(?:a|button)\b[^>]*>([\s\S]*?)<\/(?:a|button)>/g)].map((m) => m[1].replace(/<[^>]+>/g, '').trim());
  assert.equal(items[0], 'Home');
  assert.equal(items[1], 'All sites');
  assert.equal(items.at(-1), 'Help');
  assert.deepEqual(items.slice(2, -1), ['Settings', 'Back', 'Automatic', 'Light', 'Dark', 'Standard', 'Large', 'Largest', 'Feedback'], 'the Settings row and its screen (a way back, light or dark, text size), then Feedback, sit between All sites and Help');
  assert.match(html, /data-theme-settings[\s\S]*data-theme-choice="auto"[\s\S]*data-theme-choice="light"[\s\S]*data-theme-choice="dark"/, 'light/dark is on the Settings screen');
});

// The bar without the menu (header({ menu: false })) is kept only so old markup still re-renders; nothing ships it.
test('the plain top bar: the app icon and name (its home) on the left, then the family link (house and "All sites") and help', () => {
  const html = header({ name: 'NYC Trains', help: H, menu: false });
  assert.match(html, /^<header class="nk-top">/);
  assert.match(html, /<a class="nk-top__brand" href="\/"><span class="nk-top__name">NYC Trains<\/span><\/a>/);
  assert.doesNotMatch(html, /<picture|<img/, 'the top bar carries no logo (owner, 2026-12-25)');
  // Nishant, 2026-12-10: the red "H" did not read as home. The family link is an outlined house with a visible label,
  // and the label is its accessible name (no aria-label that would differ from what is shown).
  const fam = html.match(/<a class="nk-top__family-link nk-family-link" href="([^"]+)" title="[^"]+">(<svg[\s\S]*?<\/svg>)<span class="nk-family-link__label">([^<]+)<\/span><\/a>/);
  assert.ok(fam, html);
  assert.deepEqual([fam[1], fam[3]], [SITES_URL, 'All sites']);
  assert.match(fam[2], /fill="none" stroke="currentColor"/, 'outlined, in the ink');
  assert.match(html, /<a class="nk-top__icon-link" href="\/help" aria-label="Help and FAQ"/);
  assert.doesNotMatch(html.replace(/<svg[\s\S]*?<\/svg>/g, ''), /All games|<nav/);
  assert.throws(() => header({ name: 'x' }), /help/);
  assert.doesNotMatch(header({ name: 'Hub', help: H, family: 'none', menu: false }), /nk-family-link/);
});

test('a site that keeps light/dark on its own settings page gets a settings link where the Settings row would be', () => {
  const html = header({ name: 'Reelmap', help: H, settings: { href: '/settings', label: 'Settings' } });
  assert.doesNotMatch(html, /data-theme-settings/);
  assert.match(html, /<a class="nk-top__icon-link nk-top__settings" href="\/settings" aria-label="Settings" title="Settings">/);
  assert.ok(html.indexOf('nk-top__settings') < html.indexOf('href="/help"'), 'settings sits before help, where the button sits');
  assert.match(header({ name: 'Reelmap', help: H, settings: { href: '/settings' }, current: '/settings' }), /nk-top__settings" href="\/settings"[^>]*aria-current="page"/);
  assert.match(header({ name: 'X', help: H }), /data-theme-settings/, 'every other site keeps the inline Settings row');
});

test('games get the Game Night link, drawn like the sites\' one, and a How to play help link', () => {
  const html = header({ name: 'Bluff Dice', family: 'games', help: { href: '/how-to-play', label: 'How to play' } });
  assert.match(html, new RegExp(`href="${GAMES_URL}" title="[^"]+"><svg class="nk-family-link__icon"[\\s\\S]*?<span class="nk-family-link__label">Game Night</span>`));
  assert.match(html, /aria-label="How to play"/);
});

test('names are escaped and the page shown is marked', () => {
  const html = header({ name: 'A & <B>', help: H, current: '/help' });
  assert.match(html, /A &amp; &lt;B&gt;/);
  assert.match(html, /aria-label="Help and FAQ" title="Help and FAQ" aria-current="page"/);
});

test('the footer: one row, Credits (to the app anchor) left and Made by hatethespurs right, then the optional one-line note', () => {
  const html = footer({ credits: 'nyc-trains', note: 'Times come from the MTA.' });
  const order = ['>Credits<', '>Made by hatethespurs<', 'Times come from the MTA.'].map((s) => html.indexOf(s));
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
