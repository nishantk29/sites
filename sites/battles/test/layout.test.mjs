// The reading section under each battle: short labelled parts, figures that can be compared side by side, one style of source.
// Agincourt came first; the other pages join the list as they take the same layout.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const LAID_OUT = ['agincourt'];
const text = (html) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

for (const slug of LAID_OUT) {
  const page = read(`../public/${slug}/index.html`);
  const prose = page.slice(page.indexOf('<div class="prose">'), page.indexOf('</main>'));

  test(`${slug}: the two labels that sounded alike have clear names`, () => {
    assert.match(page, /<summary>More about this step<\/summary>/);
    assert.doesNotMatch(page, /<summary>What happened<\/summary>/);
    assert.match(prose, /<h2>After the battle<\/h2>/);
    assert.doesNotMatch(prose, /<h2>What happened next<\/h2>/);
  });

  test(`${slug}: long blocks are short labelled parts`, () => {
    for (const heading of ['The strategy', 'About the art']) {
      const from = prose.indexOf(`<h2>${heading}`);
      assert.ok(from >= 0, heading);
      const body = prose.slice(from, prose.indexOf('<h2>', from + 4));
      const parts = [...body.matchAll(/<li><strong>[^<]+<\/strong>([\s\S]*?)<\/li>/g)].map((m) => text(m[1]));
      assert.ok(parts.length >= 3, `${heading} is split into labelled parts`);
      for (const part of parts) assert.ok(part.split(/[.!?] /).length <= 3, `a part of ${heading} is at most three sentences: ${part.slice(0, 40)}`);
    }
  });

  test(`${slug}: every table can be compared across rows, and stacks on a phone`, () => {
    const tables = prose.match(/<table class="compare[^"]*"[\s\S]*?<\/table>/g) ?? [];
    assert.ok(tables.length >= 2, 'the estimates and the dead');
    for (const table of tables) {
      assert.match(table, /<caption class="vh">/, 'a caption for a screen reader');
      assert.doesNotMatch(table, /<th[^>]*><\/th>/, 'no empty header cell');
      const cells = table.match(/<td [^>]*>/g) ?? [];
      assert.ok(cells.length && cells.every((c) => /data-label="[^"]+"/.test(c)), 'each cell names its column, for the phone layout');
    }
    const dead = tables.find((t) => t.includes('French dead'));
    assert.ok(dead, 'the table of the dead');
    for (const row of dead.split('<tr role="row">').slice(2)) {
      const [french, english] = [...row.matchAll(/<td [^>]*>([\s\S]*?)<\/td>/g)].map((m) => text(m[1]).trim());
      assert.ok(french && english, 'a French and an English cell in every row');
    }
  });

  test(`${slug}: each estimate keeps its number, its side and its historian apart, and the figures are unchanged`, () => {
    const picker = prose.slice(prose.indexOf('<fieldset'), prose.indexOf('</fieldset>'));
    assert.doesNotMatch(text(picker), /against/);
    const estimates = [...picker.matchAll(/estimate__who">([^<]+)<\/span><span class="estimate__sides"><span><i>French<\/i><b>([\d,]+)<\/b><\/span><span><i>English<\/i><b>([\d,]+)<\/b>/g)].map((m) => m.slice(1, 4).join(' '));
    assert.deepEqual(estimates, ['Anne Curry 12,000 9,000', 'Ian Mortimer 15,000 8,000', 'Clifford Rogers 24,000 6,000']);
    const words = text(prose);
    for (const figure of ['60,000', '10,000', '4,000 to 5,000', '14,000 to 15,000', '1,500', '1,600', 'at least 112', 'more than 90']) assert.match(words.toLowerCase(), new RegExp(figure.toLowerCase()), figure);
  });

  test(`${slug}: the sources are one style, a name and then what it is, in groups`, () => {
    const sources = prose.slice(prose.indexOf('<h2>Sources</h2>'));
    const groups = [...sources.matchAll(/<h3>([^<]+)<\/h3>/g)].map((m) => m[1]);
    assert.ok(groups.length >= 3, 'sources are grouped by kind');
    const items = sources.match(/<li>[\s\S]*?<\/li>/g) ?? [];
    assert.ok(items.length >= 10);
    for (const item of items) assert.match(item, /^<li><a href="[^"]+">[^<]+<\/a>(?: \(\d{4}\))?(?:<span class="note">[^<]+<\/span>)?<\/li>$/, `one style: ${text(item).slice(0, 50)}`);
  });
}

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
