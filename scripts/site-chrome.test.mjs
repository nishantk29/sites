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

test('the top bar: brand home link, up to three links, and one outlined button to All sites', () => {
  const html = header({ name: 'NYC Trains', links: [{ href: '/a', label: 'A' }], current: '/a' });
  assert.match(html, /^<header class="nk-top">/);
  assert.match(html, /<a class="nk-top__brand" href="\/">.*NYC Trains<\/a>/);
  assert.match(html, /<a href="\/a" aria-current="page">A<\/a>/);
  assert.ok(html.endsWith(`<a class="nk-top__switch" href="${SITES_URL}">All sites</a></div></header>`));
  assert.throws(() => header({ name: 'x', links: [1, 2, 3, 4].map((i) => ({ href: `/${i}`, label: `${i}` })) }));
});

test('the sites hub and the front page send the button to Game Night instead', () => {
  assert.match(header({ name: 'Hate the Spurs', to: 'games' }), new RegExp(`<a class="nk-top__switch" href="${GAMES_URL}">Game Night</a>`));
});

test('a bar with no links has no empty nav, and names are escaped', () => {
  const html = header({ name: 'A & <B>' });
  assert.doesNotMatch(html, /<nav/);
  assert.match(html, /A &amp; &lt;B&gt;/);
});

test('the footer: name, All sites, Game Night, Credits (to the site anchor), then the site note, in that order', () => {
  const html = footer({ credits: 'nyc-trains', note: 'Times come from the MTA.' });
  const order = ['Hate the Spurs', '>All sites<', '>Game Night<', '>Credits<', 'Times come from the MTA.'].map((s) => html.indexOf(s));
  assert.ok(order.every((i) => i > 0), order.join());
  assert.deepEqual([...order].sort((a, b) => a - b), order);
  assert.match(html, new RegExp(`href="${CREDITS_URL}#nyc-trains"`));
  assert.doesNotMatch(footer({ credits: 'x' }), /nk-foot__note/);
});

test('static blocks re-render from their JSON and filling twice changes nothing', () => {
  const page = '<!-- nk-header {"name":"X"} --><!-- /nk-header -->\n<!-- nk-footer {"credits":"x","note":"N"} -->old<!-- /nk-footer -->';
  const once = fill(page);
  assert.ok(once.includes(header({ name: 'X' })) && once.includes(footer({ credits: 'x', note: 'N' })));
  assert.equal(fill(once), once);
});

test('the design-standard rule counts a page without the shared chrome, or with its own header or footer', () => {
  const good = `<body>${header({ name: 'X' })}<main></main>${footer({ credits: 'x' })}</body>`;
  assert.equal(siteChrome('index.html', good), 0);
  assert.equal(siteChrome('index.html', '<body><header class="bar"></header><main></main><footer></footer></body>'), 4);
  assert.equal(siteChrome('render.js', "import { header, footer } from '../../../packages/nk-design-system/chrome/chrome.mjs';\n`<body>${header({ name })}${footer({ credits })}</body>`"), 0);
  assert.equal(siteChrome('app.js', 'no page here'), 0);
});
