// The reading section under each battle: short labelled parts, figures that can be compared side by side, one style of source.
// Agincourt came first; the other nine pages take the same layout.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TOLD } from '../battles.mjs';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const LAID_OUT = ['agincourt', 'red-cliffs', 'cannae', 'panipat', 'gettysburg', 'adwa', 'ayacucho', 'austerlitz', 'midway', 'malta'];
const AFTER = { malta: 'After the siege' };
const text = (html) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

for (const slug of LAID_OUT) {
  const page = read(`../public/${slug}/index.html`);
  const prose = page.slice(page.indexOf('<div class="prose">'), page.indexOf('</main>'));

  // A battle told as a story has other headings, checked in story.test.mjs. Its tables and sources keep the same rules.
  if (!TOLD.includes(slug)) test(`${slug}: the two labels that sounded alike have clear names`, () => {
    assert.match(page, /<summary>More about this step<\/summary>/);
    assert.doesNotMatch(page, /<summary>What happened<\/summary>/);
    assert.match(prose, new RegExp(`<h2>${AFTER[slug] ?? 'After the battle'}</h2>`));
    assert.doesNotMatch(prose, /<h2>What happened next<\/h2>/);
  });

  if (!TOLD.includes(slug)) test(`${slug}: long blocks are short labelled parts`, () => {
    for (const heading of ['The strategy', 'About the art']) {
      const from = prose.indexOf(`<h2>${heading}`);
      assert.ok(from >= 0, heading);
      const body = prose.slice(from, prose.indexOf('<h2>', from + 4));
      const parts = [...body.matchAll(/<li><strong>[^<]+<\/strong>([\s\S]*?)<\/li>/g)].map((m) => text(m[1]));
      assert.ok(parts.length >= 3, `${heading} is split into labelled parts`);
      for (const part of parts) assert.ok(part.split(/[.!?] /).length <= 4, `a part of ${heading} is at most four sentences: ${part.slice(0, 40)}`);
    }
  });

  test(`${slug}: every table can be compared across rows, and cards or stacks on a phone`, () => {
    const tables = prose.match(/<table class="compare[^"]*"[\s\S]*?<\/table>/g) ?? [];
    assert.ok(tables.length >= 1, 'the numbers');
    for (const table of tables) {
      assert.doesNotMatch(table, /<th[^>]*><\/th>/, 'no empty header cell');
      if (!/compare--(cards|stack|panel)/.test(table)) continue;
      assert.match(table, /<caption class="vh">/, 'a caption for a screen reader');
      const cells = (table.match(/<td [^>]*>[^<]/g) ?? []).concat(table.match(/<td>[^<]/g) ?? []);
      assert.ok(!cells.some((c) => !/data-label="[^"]+"/.test(c)), 'each filled cell names its column, for the phone layout');
    }
  });

  test(`${slug}: the sources are one style, a name and then what it is, in groups`, () => {
    const sources = prose.slice(prose.indexOf('<h2>Sources</h2>'));
    const groups = [...sources.matchAll(/<h3>([^<]+)<\/h3>/g)].map((m) => m[1]);
    assert.ok(groups.length >= 3, 'sources are grouped by kind');
    const items = sources.match(/<li>[\s\S]*?<\/li>/g) ?? [];
    assert.ok(items.length >= 8);
    for (const item of items) {
      assert.match(item, /^<li>(?:<a href="[^"]+">[\s\S]+?<\/a>|[^<]+)(?: \(\d{4}\))?(?:<span class="note">[^<]+<\/span>)?<\/li>$/, `one style: ${text(item).slice(0, 50)}`);
      assert.ok((item.match(/<a /g) ?? []).length <= 1, `one source to an item: ${text(item).slice(0, 50)}`);
    }
  });
}

// Agincourt first: its picker and its table of the dead.
test('agincourt: the estimates and the dead are tables that can be compared', () => {
  const page = read('../public/agincourt/index.html');
  const prose = page.slice(page.indexOf('<div class="prose">'), page.indexOf('</main>'));
  const tables = prose.match(/<table class="compare[^"]*"[\s\S]*?<\/table>/g) ?? [];
  assert.ok(tables.length >= 2, 'the estimates and the dead');
  const dead = tables.find((t) => t.includes('French dead'));
  assert.ok(dead, 'the table of the dead');
  for (const row of dead.split('<tr role="row">').slice(2)) {
    const [french, english] = [...row.matchAll(/<td [^>]*>([\s\S]*?)<\/td>/g)].map((m) => text(m[1]).trim());
    assert.ok(french && english, 'a French and an English cell in every row');
  }
});

test('agincourt: each estimate keeps its number, its side and its historian apart, and the figures are unchanged', () => {
  const page = read('../public/agincourt/index.html');
  const prose = page.slice(page.indexOf('<div class="prose">'), page.indexOf('</main>'));
  const picker = prose.slice(prose.indexOf('<fieldset'), prose.indexOf('</fieldset>'));
  assert.doesNotMatch(text(picker), /against/);
  const estimates = [...picker.matchAll(/estimate__who">([^<]+)<\/span><span class="estimate__sides"><span><i>French<\/i><b>([\d,]+)<\/b><\/span><span><i>English<\/i><b>([\d,]+)<\/b>/g)].map((m) => m.slice(1, 4).join(' '));
  assert.deepEqual(estimates, ['Anne Curry 12,000 9,000', 'Ian Mortimer 15,000 8,000', 'Clifford Rogers 24,000 6,000']);
  const words = text(prose).toLowerCase();
  for (const figure of ['60,000', '10,000', '4,000 to 5,000', '14,000 to 15,000', '1,500', '1,600', 'at least 112', 'more than 90']) assert.match(words, new RegExp(figure), figure);
});

// A phone on its side has little height, so the page scrolls under the pinned picture; the three buttons stay in a bar at the foot of
// the column, as on an upright phone, instead of falling below the first screen. (Measured in a browser at 844x390, 667x375 and
// 932x430 when the layout was made; this keeps the rule from being dropped.)
test('a phone on its side keeps Back, Play and Next pinned to the foot of the column', () => {
  const css = read('../public/css/theatre.css');
  const block = css.slice(css.lastIndexOf('@media (min-width: 600px) and (max-height: 559px) {'));
  assert.match(block, /\.theatre > \.controls \{ display: contents; \}/);
  assert.match(block, /\.theatre \.controls__row:first-child \{[^}]*position: sticky; bottom: 0;/);
  assert.match(block, /\.theatre > \.stage \{ grid-area: 1 \/ 1 \/ 5 \/ 2; \}/);
});

// Safari and iPhone paint a native dropdown white and ignore its colours, which left the Speed choice as cream words on a
// white box. The theatre draws the control itself, so it looks the same in every browser.
test('the Speed dropdown is drawn by the page, not the browser', () => {
  const css = read('../public/css/theatre.css');
  const rule = css.match(/\.theatre \.pick select \{[^}]*appearance: none[^}]*\}/);
  assert.ok(rule, 'the dropdown has appearance: none');
  assert.match(rule[0], /background: var\(--deep\) url\("\/caret\.svg"\)/, 'and the battle’s own dark ground with a caret');
  assert.ok(read('../public/caret.svg').includes('<path'), 'the caret is a file of the site');
  assert.match(css, /\.theatre \.pick select option \{[^}]*color: #f6e9d4/, 'and readable options');
});

// Not everyone knows where Moravia or the Yangzi is, so the line under each title names today's country, or the sea for Midway.
// A phone has no room for that line and shows the opening's own first line instead, so that one names it too.
test('the line under every title and the first line of every opening say which country the battle was fought in', () => {
  const WHERE = { agincourt: 'France', 'red-cliffs': 'China', cannae: 'Italy', panipat: 'India', gettysburg: 'United States', adwa: 'Ethiopia',
    ayacucho: 'Peru', austerlitz: 'Czech Republic', midway: 'Midway Atoll in the Pacific Ocean', malta: 'Malta' };
  for (const slug of LAID_OUT.filter((s) => !TOLD.includes(s))) {
    const page = read(`../public/${slug}/index.html`);
    const title = text(page.match(/<div class="title">([\s\S]*?The strategy)/)[1]), opening = text(page.match(/opening__when">([\s\S]*?)<\/p>/)[1]);
    assert.ok(title.includes(WHERE[slug]), `${slug}: ${title}`);
    assert.ok(opening.includes(slug === 'midway' ? 'Midway' : WHERE[slug]), `${slug}: ${opening}`);
  }
});

test('a phone reader who takes the camera can always hand it back', () => {
  const css = readFileSync(new URL('../public/css/theatre.css', import.meta.url), 'utf8');
  const hidden = [...css.matchAll(/#follow([^\s{,]*)[^{]*\{[^}]*display:\s*none/g)].map((m) => m[1]);
  assert.deepEqual(hidden, ['[aria-pressed="true"]'], 'Follow the action is hidden only while the camera already follows');
});
