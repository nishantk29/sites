// Every battle has one deciding moment that is drawn a second time, close up, in the material of its picture on the home page
// (public/js/engine/moment.js). They are built one battle at a time; PENDING lists the ones still to do and may only shrink.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const PENDING = ['adwa', 'agincourt', 'austerlitz', 'cannae', 'gettysburg', 'malta', 'midway', 'panipat', 'red-cliffs'];
const slugs = readdirSync(join(root, 'pages')).filter((f) => f.endsWith('.mjs') && f !== 'site.mjs').map((f) => f.replace('.mjs', ''));
const notes = readFileSync(join(root, 'notes', 'moments.md'), 'utf8');

// The call that mounts the moment, wherever in the battle's folder it is.
function moment(slug) {
  const folder = join(root, 'public', 'js', slug);
  for (const file of readdirSync(folder)) {
    const call = readFileSync(join(folder, file), 'utf8').match(/mountMoment\(\{([\s\S]*?)\bart\b/);
    if (call) return { from: Number(call[1].match(/\bfrom: ([\d.]+)/)?.[1]), to: Number(call[1].match(/\bto: ([\d.]+)/)?.[1]), scale: call[1].match(/\bscale: '([^']+)'/)?.[1] };
  }
  return null;
}
const row = (slug) => notes.split('\n').find((line) => line.startsWith(`| ${slug} |`))?.split('|').slice(1, -1).map((cell) => cell.trim());

for (const slug of slugs) {
  if (PENDING.includes(slug)) {
    test(`${slug}: its moment is still to come (take it out of PENDING when it does)`, () => assert.equal(moment(slug), null));
    continue;
  }
  test(`${slug}: the moment falls inside one step of the battle and is written down`, async () => {
    const { from, to, scale } = moment(slug), { CHAPTERS, DURATION } = await import(`../public/js/${slug}/battle.js`);
    assert.ok(from > 0 && to > from && to <= DURATION, `${from} to ${to}`);
    assert.ok(to - from >= 8, 'long enough to watch');
    const step = CHAPTERS.findLastIndex((c) => c.t <= (from + to) / 2), start = CHAPTERS[step].t, end = CHAPTERS[step + 1]?.t ?? DURATION;
    // It may arrive just before its step, never earlier, and is over when the next one begins, so its words are the right ones.
    assert.ok(from >= start - 1 && to <= end, `step ${step + 1} runs from ${start} to ${end}, the moment from ${from} to ${to}`);
    // Next stops a second before the step after: whoever steps through instead of playing must see the moment too.
    if (step + 1 < CHAPTERS.length) assert.ok(from < end - 1 && to > end - 1, 'Next lands outside the moment');
    assert.ok(scale, 'what one figure stands for in this picture');
    assert.ok(row(slug), 'a line in notes/moments.md');
  });
}

test('no two moments use the same trick', () => {
  const tricks = slugs.filter((s) => !PENDING.includes(s)).map((s) => row(s)?.[3]);
  assert.equal(new Set(tricks).size, tricks.length);
});
