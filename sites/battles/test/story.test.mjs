// A battle told as a story (public/js/engine/story.js; NOTES.md): it opens inside the moment, the reader makes the commander's choice
// and then watches what happened, one short line at a time in a band of its own. Everything else known about it is under Dig deeper.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TOLD, PLAN, PLANS } from '../battles.mjs';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const text = (html) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const count = (words) => words.split(' ').filter(Boolean).length;
const css = read('../public/css/story.css');

for (const slug of TOLD) {
  const page = read(`../public/${slug}/index.html`), { BEATS } = await import(`../public/js/${slug}/story.js`);
  const tell = page.slice(page.indexOf('<section class="tell"'), page.indexOf('<details class="deeper"')), deeper = page.slice(page.indexOf('<details class="deeper"'), page.indexOf('</details>'));
  const lines = tell.split(/(?=<(?:p|div)[^>]* data-beat=)/).slice(1).map((html) => ({ id: html.match(/data-beat="([^"]+)"/)[1], html: html.split('<div class="tell__row"')[0] }));
  const replies = [...tell.matchAll(/<p[^>]* data-when="([^"]+)"[^>]*>([\s\S]*?)<\/p>/g)].map((m) => ({ when: m[1], says: text(m[2]) }));
  const asks = BEATS.findIndex((b) => b.ask);

  test(`${slug}: a line on the page for every stretch of the picture, in the same order`, () => {
    assert.deepEqual(lines.map((l) => l.id), BEATS.map((b) => b.id));
    for (const { id, from, to } of BEATS) assert.ok(to > from, `${id} runs forwards`);
    assert.equal((tell.match(/ data-beat="[^"]+"(?! hidden)/g) ?? []).length, 1, 'one line shows before the script runs');
  });

  test(`${slug}: it opens on the trouble the commander is in, and asks what the reader would do within three lines`, () => {
    assert.equal(BEATS.filter((b) => b.ask).length, 1); assert.ok(asks > 0 && asks <= 2, 'the choice comes at once');
    const before = lines.slice(0, asks + 1).map((l) => text(l.html)).join(' ');
    assert.match(before, /\byou\b/); assert.match(before, /What do you do\?/);
    assert.doesNotMatch(before, /\d/, 'no date line and no figures first');
    const picks = [...tell.matchAll(/data-choice="([^"]+)"/g)].map((m) => m[1]);
    assert.ok(picks.length >= 2 && picks.length <= 3, 'two or three real choices'); assert.deepEqual(replies.map((r) => r.when), picks, 'each has an answer');
    for (const { says } of replies) assert.doesNotMatch(says, /\b(wrong|correct|well done|score|points|right (answer|choice|call)|(were|are|’re) right)\b/i, 'nobody is marked on it');
  });

  test(`${slug}: nothing gives the ending away before the reader has chosen, and nothing names the strategy`, () => {
    const name = PLANS.find(([key]) => key === PLAN[slug][0])[1], early = [page.match(/<title>([^<]*)/)[1], page.match(/name="description" content="([^"]*)/)[1], ...lines.slice(0, asks + 1).map((l) => text(l.html))].join(' ');
    assert.doesNotMatch(early, /\b(won|wins?|lost|loses?|beat|defeat|dead|died|killed|victory|surround\w*|encircl\w*|ring)\b/i);
    assert.doesNotMatch(text(tell), new RegExp(`strategy|${name}|envelopment`, 'i'));
  });

  test(`${slug}: about 150 words for the whole battle, no line longer than a breath or two`, () => {
    const once = lines.filter((l) => !BEATS.find((b) => b.id === l.id).ask && !l.html.includes('data-when')).map((l) => text(l.html));
    for (const says of [...once, ...replies.map((r) => r.says)]) assert.ok(count(says) <= 28, `${count(says)} words: ${says}`);
    const most = count(once.join(' ')) + Math.max(...replies.map((r) => count(r.says)));
    assert.ok(most >= 100 && most <= 190, `${most} words`);
    assert.doesNotMatch(text(tell), /[\u2013\u2014]/);
  });

  test(`${slug}: nothing is written on the picture`, () => {
    const stage = page.slice(page.indexOf('<div class="stage"'), page.indexOf('<section class="tell"'));
    assert.ok(stage.includes('<canvas')); assert.doesNotMatch(stage, /<h[1-6]|<button|class="(?:title|hour|controls)/);
    assert.equal(text(stage.replace(/<p class="flat-note">[\s\S]*?<\/p>/, '')), '', 'only the line for a browser that cannot draw it');
  });

  test(`${slug}: one closed door leads to the numbers, the people, the disagreements, the art and the sources`, () => {
    assert.match(page, /<details class="deeper" id="deeper">/, 'closed to begin with'); assert.equal((page.match(/id="dig"/g) ?? []).length, 1);
    const heads = [...deeper.matchAll(/<h2[^>]*>([^<]+)<\/h2>/g)].map((m) => m[1]);
    for (const head of ['The numbers', 'Who is who', 'Your three choices', 'Why it worked', 'What historians disagree about', 'About the art', 'Sources']) assert.ok(heads.includes(head), head);
    for (const id of ['on', 'back', 'end', 'again', 'dig', 'field', 'stage']) assert.equal((page.match(new RegExp(` id="${id}"`, 'g')) ?? []).length, 1, id);
  });
}

test('the picture and the words each have their own space, and the page still tells the story without a script', () => {
  assert.match(css, /\.told \{[^}]*height: 100svh/, 'both are on one screen');
  assert.match(css, /\.told \.stage \{ height: calc\(100% - var\(--say\)\)/, 'the picture ends where the words begin');
  assert.match(css, /\.tell \{[^}]*min-height: var\(--say\)/); assert.match(css, /\.tell \{ background: var\(--deep\) /, 'a solid band, not see-through');
  assert.match(css, /\.told \.stage > \* \{ transform: translateY\(calc\(-1 \* var\(--lift\)\)\)/, 'a taller band lifts the picture and does not cover it');
  assert.match(css, /@media \(scripting: none\) \{[^@]*\.tell__line \[hidden\] \{ display: block; \}/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
});
