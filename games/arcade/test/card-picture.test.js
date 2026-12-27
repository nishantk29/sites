// The picture on a card is a crop of the board, so a word drawn on the board can be cut in half. The words stay out of it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { GAMES } from '../public/js/registry.js';

const paper = (said) => {
  const c = new Proxy({}, { get: (t, k) => (k in t ? t[k] : k === 'fillText' ? (s) => { said.push(String(s)); } : k === 'measureText' ? () => ({ width: 10 }) : () => c), set: (t, k, v) => { t[k] = v; return true; } });
  return c;
};
globalThis.document ??= { createElement: () => ({ getContext: () => paper([]) }) };
const all = (g) => { const said = []; g.draw(paper(said)); return said; };
const words = (g) => all(g).filter((s) => /[a-z]{4,}/i.test(s));

for (const def of GAMES) {
  test(`${def.id}: no words in the card's picture`, async () => {
    const mod = await def.load();
    const g = mod.create({ opts: Object.fromEntries((mod.meta.options || []).map((o) => [o.key, o.choices[0].v])), level: 1, calm: true, best: 0, rand: () => 0.4 });
    if (def.id === 'breakwall') assert.deepEqual(words(g), ['Level 1'], 'the board itself still says its level');
    g.still = true;
    if (def.id === 'rally') assert.deepEqual(all(g), [], 'the score stays out too');
    // Next and Hold name their slots, and the ball count sits under the paddle: they belong to the board
    assert.deepEqual(words(g).filter((s) => !/^(Next|Hold|\d+ balls?)$/.test(s)), []);
  });
}
