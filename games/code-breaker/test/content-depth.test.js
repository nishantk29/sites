import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DIFFICULTY_ORDER, RECENT_WINDOW_MS, RECENT_KEY, codeCount, codeKey, generateCode, loadRecent, makeRng, newGame, pickDossier, rememberCase, startCase,
  emptyRecent, pruneRecent, validateGuess,
} from '../public/js/engine.js';
import { DOSSIERS } from '../public/js/dossiers.js';

const HOUR = 3600000;
const fakeStorage = () => { const m = new Map(); return { m, getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; };

test('100 consecutive cases per difficulty are 100% unique, valid codes', () => {
  for (const id of DIFFICULTY_ORDER) {
    const st = fakeStorage(), rng = makeRng(2026), seen = new Set();
    let now = Date.UTC(2026, 10, 28, 12, 0, 0);
    for (let i = 0; i < 100; i++) {
      const g = startCase({ difficulty: id, storage: st, rng, now });
      assert.ok(validateGuess(id, g.secret).ok, `${id} case ${i} is a legal code`);
      const key = codeKey(id, g.secret);
      assert.ok(!seen.has(key), `${id}: case ${i} repeated ${key}`);
      seen.add(key);
      now += 60 * 1000;
    }
    assert.equal(seen.size, 100);
  }
});

test('fresh with an unlucky random source: a stuck rng still never repeats inside the window', () => {
  for (const id of DIFFICULTY_ORDER) {
    const st = fakeStorage(), stuck = () => 0.5, seen = new Set();
    for (let i = 0; i < 100; i++) {
      const g = startCase({ difficulty: id, storage: st, rng: stuck, now: 1e12 + i });
      const key = codeKey(id, g.secret);
      assert.ok(!seen.has(key), `${id} repeated at ${i}`);
      seen.add(key);
    }
  }
});

test('no repeats across a four hour session at a brisk pace, per difficulty', () => {
  for (const id of DIFFICULTY_ORDER) {
    const st = fakeStorage(), rng = makeRng(77), seen = new Map();
    const start = Date.UTC(2026, 10, 28, 8, 0, 0);
    let n = 0;
    // one case every two minutes for four hours: 120 cases
    for (let t = 0; t < 4 * HOUR; t += 2 * 60 * 1000) {
      const now = start + t;
      const g = startCase({ difficulty: id, storage: st, rng, now });
      const key = codeKey(id, g.secret), at = seen.get(key);
      assert.ok(at === undefined || now - at >= RECENT_WINDOW_MS, `${id}: ${key} came back after ${(now - at) / 60000} minutes`);
      seen.set(key, now);
      n++;
    }
    assert.equal(n, 120);
  }
});

test('all four difficulties share nothing: the same digits on another level are a different case', () => {
  const a = codeKey('medium', [0, 1, 2, 3]), b = codeKey('hard', [0, 1, 2, 3]);
  assert.notEqual(a, b);
});

test('codes older than four hours are forgotten and may come back', () => {
  const t0 = 1e12;
  let r = rememberCase(emptyRecent(), 'easy', [0, 1, 2, 3], 5, t0);
  assert.ok(codeKey('easy', [0, 1, 2, 3]) in pruneRecent(r, t0 + RECENT_WINDOW_MS - 1).codes);
  assert.ok(!(codeKey('easy', [0, 1, 2, 3]) in pruneRecent(r, t0 + RECENT_WINDOW_MS).codes));
  const st = fakeStorage();
  st.setItem(RECENT_KEY, JSON.stringify(r));
  assert.equal(Object.keys(loadRecent(st, t0 + 5 * HOUR).codes).length, 0);
  assert.equal(Object.keys(loadRecent(st, t0 + HOUR).codes).length, 1);
  st.setItem(RECENT_KEY, 'garbage');
  assert.deepEqual(loadRecent(st, t0), emptyRecent());
});

test('when the whole code space was played inside the window, the oldest code is reused instead of failing', () => {
  const id = 'easy', N = codeCount(id);
  let recent = emptyRecent();
  const codes = {};
  for (let i = 0; i < N; i++) {
    const c = generateCode(id, { rng: makeRng(i + 1), recent });
    codes[codeKey(id, c)] = 1e12 + i;
    recent = { ...recent, codes: { ...codes } };
  }
  assert.equal(Object.keys(recent.codes).length, 360, 'all 360 Rookie codes can be dealt, none twice');
  const again = generateCode(id, { rng: makeRng(9), recent });
  assert.equal(codeKey(id, again), Object.keys(recent.codes).sort((a, b) => recent.codes[a] - recent.codes[b])[0]);
});

test('thousands of distinct valid codes exist', () => {
  const total = DIFFICULTY_ORDER.reduce((n, id) => n + codeCount(id), 0);
  assert.ok(total >= 30000, `total code space ${total}`);
  assert.ok(codeCount('medium') >= 1000 && codeCount('hard') >= 4000 && codeCount('expert') >= 30000 && codeCount('easy') >= 300);
});

test('at least 60 distinct themed vault dossiers', () => {
  assert.ok(DOSSIERS.length >= 60, `only ${DOSSIERS.length}`);
  const names = DOSSIERS.map((d) => d[0]), vaults = DOSSIERS.map((d) => d[1]), briefs = DOSSIERS.map((d) => d[2]);
  assert.equal(new Set(names).size, DOSSIERS.length, 'codenames are unique');
  assert.equal(new Set(vaults).size, DOSSIERS.length, 'vaults are unique');
  assert.equal(new Set(briefs).size, DOSSIERS.length, 'briefs are unique');
  for (const [n, v, b] of DOSSIERS) {
    assert.ok(n.length >= 6 && v.length >= 8 && b.length >= 20, `${n} is a real dossier`);
    assert.ok(/[.!?]$/.test(b), `${n} brief ends like a sentence`);
    assert.ok(!/[\u2014\u2013]/.test(n + v + b), `${n} has no dashes`);
  }
});

test('dossiers rotate: 60 cases in a row use 60 different dossiers', () => {
  const st = fakeStorage(), rng = makeRng(31), seen = new Set();
  for (let i = 0; i < 60; i++) seen.add(startCase({ difficulty: 'medium', storage: st, rng, now: 1e12 + i * 1000 }).dossier.codename);
  assert.equal(seen.size, 60);
});

test('every case opens with a dossier and a secret, and two cases differ', () => {
  const a = newGame({ difficulty: 'hard', rng: makeRng(1) }), b = newGame({ difficulty: 'hard', rng: makeRng(2) });
  assert.ok(a.dossier.codename && a.dossier.vault && a.dossier.brief);
  assert.notDeepEqual(a.secret, b.secret);
  assert.equal(pickDossier(makeRng(1), emptyRecent()).codename.length > 0, true);
});

test('real randomness: 100 unseeded cases per difficulty give at least 100 unique codes in memory storage', () => {
  for (const id of DIFFICULTY_ORDER) {
    const st = fakeStorage(), seen = new Set();
    for (let i = 0; i < 100; i++) seen.add(codeKey(id, startCase({ difficulty: id, storage: st }).secret));
    assert.equal(seen.size, 100);
  }
});
