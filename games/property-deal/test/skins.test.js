// Skins are names only: every skin has the same sets, and the same number of plots per set, as Classic.
import assert from 'node:assert/strict';
import test from 'node:test';
import { SKINS } from '../public/js/skins.js';
import { COLOURS, ALL_COLOURS } from '../public/js/cards-data.js';

test('every skin has the same structure as Classic', () => {
  for (const s of SKINS) {
    assert.ok(s.id && s.title, 'id and title');
    assert.deepEqual(Object.keys(s.sets).sort(), ALL_COLOURS.slice().sort(), s.id);
    const names = [];
    for (const c of ALL_COLOURS) {
      assert.equal(s.sets[c].length, COLOURS[c].size + 1, `${s.id} ${c}`);
      for (const n of s.sets[c]) { assert.ok(n.trim()); names.push(n); }
    }
    assert.equal(new Set(names).size, names.length, `${s.id} names are unique`);
  }
});
