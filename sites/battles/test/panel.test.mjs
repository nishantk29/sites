// The words never lie over the moving picture: the title, the telling and the buttons sit on a solid panel of their own (under
// the picture on a phone, beside it on a laptop), and the picture holds still at each step long enough to read it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PLAN } from '../battles.mjs';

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

for (const slug of slugs) {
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
