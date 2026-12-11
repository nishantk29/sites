// The setup, lobby and seat order pieces in public/js/controls.js, and how the screens use them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { helpHTML, stepLaps, lapsWord, seatingHTML } from '../public/js/controls.js';
import * as E from '../public/js/engine.js';
import { moveSeat, isValidOrder } from '../public/js/seat-order.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('help: a short line that is always shown, and a "?" that opens the longer text', () => {
  const h = helpHTML('x-help', 'Short line.', 'Longer text.', 'clue laps');
  assert.match(h, /<p class="f-help" id="x-help">Short line\.<\/p>/);
  assert.match(h, /<details class="f-help" data-help="x-help"><summary aria-label="More about clue laps"><span aria-hidden="true">\?<\/span><\/summary><p id="x-help-more">Longer text\.<\/p><\/details>/);
  assert.doesNotMatch(h, /\sopen[\s>]/, 'closed until tapped');
  assert.doesNotMatch(helpHTML('y', 'Only short.'), /details/, 'no "?" without longer text');
});

test('help: every setting it explains points at it with aria-describedby', () => {
  for (const f of ['public/js/setup.js', 'public/js/phones.js']) {
    const src = read(f);
    for (const m of src.matchAll(/helpHTML\('([a-z-]+)'/g)) {
      if (/seats|sheet/.test(m[1])) continue; // seat order help sits above a list, not a single control
      const viaStep = /^(pl-[a-z]+)-help$/.test(m[1]) && src.includes('aria-describedby="${id}-help"'); // the lobby's stepper helper links its own help
      assert.ok(viaStep || new RegExp(`aria-describedby="${m[1]}"`).test(src), `${f}: ${m[1]} is linked to its control`);
    }
  }
});

test('laps: the stepper goes past the old cap of 5 and never below 1; the default is two', () => {
  assert.equal(stepLaps(1, -1), E.MIN_LAPS);
  assert.equal(stepLaps(5, 1), 6);
  assert.equal(stepLaps(E.MAX_LAPS, 1), E.MAX_LAPS);
  assert.equal(stepLaps(2, 1), 3);
  assert.equal(stepLaps(undefined, 1), 3, 'an old setup without laps starts from two');
  assert.deepEqual([E.MIN_LAPS, E.DEFAULT_LAPS], [1, 2]);
  assert.equal(lapsWord(1), 'lap'); assert.equal(lapsWord(4), 'laps');
  for (const bad of [0, E.MAX_LAPS + 1, 2.5, '3']) assert.throws(() => E.createGame({ names: ['a', 'b', 'c', 'd'], laps: bad }));
});

test('laps is a number stepper on both setup screens, not a group of buttons or a text box, and Deal only hides it', () => {
  for (const [f, attr] of [['public/js/setup.js', 'data-su'], ['public/js/phones.js', 'data-pa']]) {
    const src = read(f);
    if (attr === 'data-su') { // the one-phone setup uses the kit stepper
      assert.match(src, /<button class="f-stepper__btn" data-su="lminus" aria-label="Fewer laps"/);
      assert.match(src, /<button class="f-stepper__btn" data-su="lplus" aria-label="More laps"/);
    } else { // the lobby builds its steppers from one helper
      assert.match(src, /class="f-stepper__btn" data-pa="\$\{dec\}" aria-label="\$\{minus\.label\}"/);
      assert.match(src, /'lminus', 'lplus'[\s\S]*?label: 'Fewer laps'[\s\S]*?label: 'More laps'/);
    }
    assert.doesNotMatch(src, /type="number"/);
    assert.doesNotMatch(src, /data-(su|pa)="laps"/, 'no one-lap / two-lap buttons');
    assert.match(src, /\$\{(dealOnly|deal) \? '' : `(<(p|h2) class="[a-z]+" id="su-laps-h">Clue laps|\$\{step\('pl-laps', 'Clue laps')/, 'Deal only has no clue turns, so no laps');
  }
});

test('seat order: one row per player with outlined up and down buttons; the ends are disabled', () => {
  const h = seatingHTML([{ id: 'a', name: 'Ava' }, { id: 'b', name: 'Ben' }, { id: 'c', name: 'Mia' }], { attr: 'data-su="seatmove"' });
  assert.equal((h.match(/<li class="seat-row">/g) || []).length, 3);
  assert.equal((h.match(/class="f-btn f-btn--secondary seat-move"/g) || []).length, 6);
  assert.match(h, /aria-label="Move Ava up" disabled/);
  assert.match(h, /aria-label="Move Mia down" disabled/);
  assert.doesNotMatch(h, /aria-label="Move Ben (up|down)" disabled/);
  assert.match(h, /<ol class="f-list seat-list" aria-label="Seat order">/);
});

test('seat order: other phones see the list without buttons, and their own name is marked', () => {
  const h = seatingHTML([{ id: 'a', name: 'Ava' }, { id: 'b', name: 'Ben' }], { who: 'b' });
  assert.doesNotMatch(h, /<button/);
  assert.match(h, /Ben <span class="seat-you">\(you\)<\/span>/);
});

test('seat order: names are escaped', () => {
  assert.doesNotMatch(seatingHTML([{ id: 'x', name: '<b>' }, { id: 'y', name: 'Y' }], { attr: 'data-su="seatmove"' }), /<b>/);
});

test('seat order: moving keeps every player once (the kit copy in seat-order.js)', () => {
  let order = ['a', 'b', 'c', 'd'];
  order = moveSeat(order, 'd', -1); order = moveSeat(order, 'd', -1); order = moveSeat(order, 'a', 1);
  assert.deepEqual(order, ['d', 'a', 'b', 'c']);
  assert.ok(isValidOrder(order, ['a', 'b', 'c', 'd']));
  assert.equal(read('public/js/seat-order.js'), readFileSync(new URL('../../../packages/game-kit/seating.js', import.meta.url), 'utf8'), 'seat-order.js is the kit copy');
});

test('seat order is in the menu on one phone and on every phone, and keyboard focus follows a moved player', () => {
  assert.match(read('public/js/app.js'), /id: 'seats', label: 'Seat order'/); // a Menu row, on one phone and in a room
  assert.match(read('public/js/phones.js'), /seatMoveButton\(p, i, v\.players\.length, -1/); // and the arrows on each lobby row
  assert.match(read('public/js/controls.js'), /\.focus\(\{ preventScroll: true \}\)/);
  assert.match(read('public/index.html'), /<div id="seat-live" class="sr" aria-live="polite"><\/div>/);
});

test('the rules say how seat order and clue laps work', () => {
  const rules = read('RULES.md');
  assert.match(rules, /no practical maximum/);
  assert.match(rules, /One more lap/);
  assert.match(rules, /Go to the vote/);
  assert.match(rules, /[Ss]eat order/);
});
