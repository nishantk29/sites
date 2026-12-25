import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { arcOf, faceMarkup, pipsOf } from '../faces.js';
import { RANKS, SUITS } from '../cards.js';

test('a number card shows as many pips as its number, inside the card and clear of the corner index', () => {
  for (let rank = 2; rank <= 10; rank += 1) {
    const pips = pipsOf(String(rank));
    assert.equal(pips.length, rank);
    assert.equal(new Set(pips.map((p) => `${p.x},${p.y}`)).size, rank, `${rank}: no two pips on one spot`);
    for (const p of pips) {
      assert.ok(p.x - 11.5 >= 34 && p.x + 11.5 <= 100, `${rank}: across`);
      assert.ok(p.y - 11.5 >= 0 && p.y + 11.5 <= 150, `${rank}: down`);
    }
  }
});

test('every card of the deck has a picture: a figure for a court card, its own suit for the rest', () => {
  for (const suit of SUITS) for (const rank of RANKS) {
    const art = faceMarkup({ rank, suit });
    if (['K', 'Q', 'J'].includes(rank)) assert.match(art, new RegExp(`fc-court" href="#ct-${rank}"`));
    else assert.ok(art.includes(`#ct-${suit}`) && !SUITS.some((s) => s !== suit && art.includes(`#ct-${s}`)), `${rank} of ${suit}`);
  }
});

test('a held hand curves evenly: level in the middle, mirrored at the ends, never steep', () => {
  for (const count of [3, 6, 10, 13]) {
    const arc = Array.from({ length: count }, (_, i) => arcOf(i, count, 44));
    arc.forEach((a, i) => {
      const b = arc[count - 1 - i];
      assert.ok(Math.abs(a.turn + b.turn) < 1e-9 && Math.abs(a.drop - b.drop) < 1e-9, `${count}: mirrored`);
      assert.ok(Math.abs(a.turn) <= 7 && a.drop >= 0 && a.drop < 24, `${count}: gentle`);
    });
  }
  assert.deepEqual(arcOf(0, 2, 44), { turn: 0, drop: 0 }, 'one or two cards lie straight');
});

// On a short phone the second row lies over the foot of the first. A card lifted there must still not hide the rank and suit above it.
test('where rows of a hand overlap, a lifted card leaves the corner index above it clear', () => {
  const INDEX = 5 + 20 + 2 + 15; // card padding, rank, gap, suit
  const read = (p) => readFileSync(new URL(`../../../${p}`, import.meta.url), 'utf8');
  const felt = Number(/\.ct-hand\{--ct-gap:(-\d+);--ct-lift:\d+px\}/.exec(read('packages/card-table/felt.css'))?.[1]);
  for (const [game, x] of [['hearts', 'ht'], ['spades', 'sp'], ['gin-rummy', 'gr'], ['cribbage', 'cb'], ['eights-wild', 'ew']]) {
    const css = read(`games/${game}/public/styles.css`);
    const own = [...css.matchAll(/--ct-gap:(-\d+);--ct-lift:(\d+)px/g)].at(-1);
    const gap = own ? Number(own[1]) : felt;
    const lift = own ? Number(own[2]) : Number(/--ct-flat:1;--ct-lift:(\d+)px/.exec(css)[1]);
    const width = Math.min(...[...css.matchAll(new RegExp(`--${x}-cw:(\\d+)px`, 'g'))].map((m) => Number(m[1])).filter((w) => w >= 48));
    assert.ok(gap < 0 && width * 1.5 + gap - lift >= INDEX, `${game}: ${width * 1.5 + gap - lift}px left for a ${INDEX}px index`);
  }
});
