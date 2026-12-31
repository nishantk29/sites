// The words never lie over the moving picture: the title, the telling and the buttons sit on a solid panel of their own (under
// the picture on a phone, beside it on a laptop), and the picture holds still at each step long enough to read it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PLAN, TOLD } from '../battles.mjs';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const theatre = read('../public/css/theatre.css');
const slugs = Object.keys(PLAN);

test('the shared theatre keeps the picture and the words apart', () => {
  assert.doesNotMatch(theatre, /\.scrim/, 'no darkening layer over the picture to make words readable');
  assert.doesNotMatch(theatre, /\.stage\s*\{[^}]*position:\s*absolute/, 'the picture is not laid behind the words');
  assert.doesNotMatch(theatre, /--picture-shift:\s*0\.\d/, 'the picture is not slid out from under words');
  assert.doesNotMatch(theatre, /\.chapter\s*\{[^}]*overflow-y:\s*auto/, 'a long step is never clipped inside a little scrolling box');
  assert.match(theatre, /\.theatre > \.stage \{[^}]*position: sticky[^}]*height: calc\(100svh/, 'on a laptop the picture is pinned and as tall as the screen');
  assert.match(theatre, /\.theatre > \.title, \.theatre > \.chapter, \.theatre > \.controls \{[^}]*background: var\(--deep\)/, 'a solid panel, not see-through');
  assert.match(theatre, /\.theatre \.stage \{[^}]*position: sticky/, 'on a phone the picture stays in view while the words scroll');
});

for (const slug of slugs.filter((s) => !TOLD.includes(s))) { // story.test.mjs holds the told ones to the same rule
  test(`${slug}: nothing is written over the picture, and Read along is the starting pace`, () => {
    const page = read(`../public/${slug}/index.html`);
    assert.doesNotMatch(page, /class="theatre scrim"/);
    const stage = page.match(/<div class="stage" id="stage">([\s\S]*?)<\/div>\s*<section class="chapter"/)?.[1] ?? '';
    assert.ok(stage.includes('<canvas'), 'the picture');
    assert.doesNotMatch(stage, /<p class="hour"|id="date"|<h[1-6]/, 'the clock, the date and headings are not inside the picture');
    const order = [...page.matchAll(/<div class="title">|<div class="stage"|<section class="chapter"|<div class="controls">/g)].map((m) => m[0]);
    assert.deepEqual(order, ['<div class="title">', '<div class="stage"', '<section class="chapter"', '<div class="controls">'], 'title, picture, telling, buttons');
    assert.match(page, /<select id="speed"><option value="read" selected>Read along<\/option>/, 'Read along is the first and chosen pace');
    for (const [id, tag] of [['hour', 'p'], ['siege', 'div']]) {
      const at = page.indexOf(tag === 'p' ? 'id="hour"' : 'class="siege"');
      if (at < 0) continue;
      const title = page.indexOf('<div class="title">'), stageAt = page.indexOf('<div class="stage"');
      assert.ok(at > title && at < stageAt, `${id} sits in the title band`);
    }
  });
}

test('Read along holds the picture only when the clock runs into the next step', () => {
  const js = read('../public/js/engine/lessons.js');
  assert.match(js, /export function readAlong/);
  assert.match(js, /speed\.value === 'read' && player\.playing && i === at \+ 1/, 'a jump (Next, the slider) does not hold');
  assert.match(js, /Keep going/);
  const css = theatre.match(/@media \(prefers-reduced-motion: reduce\) \{ \.theatre \.hold\.on \{ animation: none; \} \}/);
  assert.ok(css, 'the running line is still under reduced motion');
});

test('on a phone the buttons are a bar pinned to the foot of the screen, with the words scrolling between it and the picture', () => {
  assert.match(theatre, /\.theatre > \.controls \{ display: contents; \}/, 'the three parts of the controls are laid out one by one');
  assert.match(theatre, /\.theatre \.controls__row:first-child \{[^}]*position: sticky; bottom: 0[^}]*background: var\(--deep\)/, 'Back, Play and Next stay under the thumb');
  assert.match(theatre, /\.theatre \.stage \{[^}]*height: clamp\(220px, calc\(100svh - 500px\), 46svh\)/, 'the picture leaves room for the words and the bar on a 844px screen');
  const wide = theatre.slice(theatre.indexOf('@media (min-width: 900px) and (min-height: 560px), (min-width: 600px)'));
  assert.match(wide, /\.controls__row:first-child \{[^}]*position: relative; bottom: auto/, 'beside the picture the buttons are plain again');
  const js = read('../public/js/engine/lessons.js');
  assert.match(js, /closest\('\.controls__row'\)\.append\(bar\)/, 'the line that runs down the hold sits on the pinned bar');
});

test('the clock goes to a line of its own, lined up with the name, when the two do not fit side by side', () => {
  assert.match(theatre, /\.theatre > \.title \{[^}]*justify-content: space-between[^}]*row-gap/);
  assert.match(theatre, /\.theatre \.title \.hour, \.theatre \.title \.siege \{[^}]*margin: 0; text-align: left/);
});

test('every table has a name on each of its header cells, and a link in the reading section is more than a colour', () => {
  for (const slug of slugs) {
    const page = read(`../public/${slug}/index.html`);
    assert.doesNotMatch(page, /<th[^>]*><\/th>/, `${slug}: an empty header cell tells a screen reader nothing`);
  }
  assert.match(read('../public/site.css'), /\.prose a \{[^}]*text-decoration: underline/);
  assert.match(read('../public/css/home.css'), /\.chips \.nk-btn \{[^}]*min-width: 48px/, 'every filter word is as wide as a finger');
});

test('Red Cliffs opens lit enough to see, and shows each fleet from its own deck within the first step', async () => {
  const { stageAt } = await import('../public/js/red-cliffs/stages.js'), { CHAPTERS } = await import('../public/js/red-cliffs/battle.js'), shown = [0, CHAPTERS[1].t - 1].flatMap((t) => Object.keys(stageAt(t).stage.names(t)));
  for (const fleet of ['caoFleet', 'zhouFleet']) assert.ok(shown.includes(fleet), `${fleet} is seen before the first clash`);
  const night = read('../public/js/red-cliffs/night.js'), page = read('../public/red-cliffs/index.html');
  const amb = night.match(/moon: \{[^}]*uAmb: \[([\d., ]+)\]/)[1].split(',').map(Number); assert.ok(Math.max(...amb) >= 0.25, 'the moonlit pictures are light enough to read');
  assert.match(page, /<svg id="chart"[^>]*aria-label="[^"]*river from above/); assert.match(page, /<p id="where">On Cao Cao’s ship/, 'the page says where the first picture stands before any script runs');
});

test('the slider and the Names box are drawn by the page, so they show on the dark ground of every battle', () => {
  assert.match(theatre, /\.scrub input::-webkit-slider-runnable-track \{[^}]*background: var\(--line\)/);
  assert.match(theatre, /\.scrub input::-moz-range-track \{[^}]*background: var\(--line\)/);
  assert.match(read('../public/js/engine/player.js'), /scrub\.style\.setProperty\('--at'/, 'the gold part follows the clock');
  assert.match(theatre, /\.pick input \{ appearance: none/);
  assert.doesNotMatch(theatre, /background: #140e15/, 'the pace menu stands on the battle’s own colour');
});
