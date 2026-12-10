// Approved 2026-12-10: the shortfall helper (tiles first, then 1 VP per £1, VP never below 0) and the income track closed
// against a second implementation. Scenarios from the open-source logic check (npow/brass-birmingham).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../public/js/rules.js';
import { newTable, reduce, viewFor } from '../public/js/table.js';

const H = { host: true };
const rng = () => 0.3;
function start(names = ['Ana', 'Ben', 'Cal']) {
  const t = newTable('ABCD', 'key');
  names.forEach((n, i) => reduce(t, H, { type: 'addSeat', name: n, isHost: i === 0 }, rng, 1));
  assert.ok(reduce(t, H, { type: 'start' }, rng, 2).ok);
  return t;
}
const S = (t, name) => t.seats.find((s) => s.name === name);
const go = (t, actor, msg) => reduce(t, actor, msg, rng, 10);
const closeRound = (t) => { assert.ok(go(t, H, { type: 'endRound' }).ok); assert.ok(go(t, H, { type: 'collect' }).ok); };

test('income track: every space matches the reference levels', () => {
  const pins = { 10: 0, 11: 1, 12: 1, 13: 2, 30: 10, 31: 11, 60: 20, 61: 21, 96: 29, 97: 30, 99: 30 };
  for (const [space, level] of Object.entries(pins)) assert.equal(R.levelOfSpace(Number(space)), level, `space ${space}`);
  // The reference's own rule, written out: 0-10 one space a level, 11-30 two, 31-60 three, 61-96 four, 97-99 level 30.
  const ref = (s) => (s <= 10 ? s - 10 : s <= 30 ? 1 + Math.floor((s - 11) / 2) : s <= 60 ? 11 + Math.floor((s - 31) / 3) : s <= 96 ? 21 + Math.floor((s - 61) / 4) : 30);
  for (let s = 0; s <= 99; s++) assert.equal(R.levelOfSpace(s), ref(s), `space ${s}`);
});

test('loans: 13 to 9, 31 to 26, 3 to 0, and 2 is refused', () => {
  assert.equal(R.spaceAfterLoan(13), 9); assert.equal(R.levelOfSpace(9), -1);
  assert.equal(R.spaceAfterLoan(31), 26); assert.equal(R.levelOfSpace(26), 8);
  assert.equal(R.spaceAfterLoan(3), 0);
  assert.equal(R.spaceAfterLoan(2), null);
});

test('shortfall: money 2, income −5, tiles £0, VP 1 ends at VP 0 (not −2) and money 0', () => {
  assert.deepEqual(R.settleShortfall({ vp: 1, short: 3, tiles: 0 }), { money: 0, vp: 0, vpLost: 1, unpaid: 2 });
  const t = start(); const a = S(t, 'Ana');
  a.money = 2; a.space = 5; a.vp = 1; // space 5 is income −5
  closeRound(t);
  assert.equal(a.money, 0); assert.equal(a.owed, 3);
  assert.equal(viewFor(t, H).seats.find((s) => s.id === a.id).owed, 3);
  assert.ok(go(t, H, { type: 'settle', seat: a.id, tiles: 0 }).ok);
  assert.equal(a.vp, 0); assert.equal(a.money, 0); assert.equal(a.owed, 0);
  assert.match(t.log[0].text, /settled a £3 shortfall: tiles sold for £0\. Lost 1 VP\. Had no VP left for the last £2\./);
});

test('shortfall: tiles pay first, then VP; tiles above the debt are kept', () => {
  assert.deepEqual(R.settleShortfall({ vp: 10, short: 7, tiles: 4 }), { money: 0, vp: 7, vpLost: 3, unpaid: 0 });
  assert.deepEqual(R.settleShortfall({ vp: 10, short: 7, tiles: 9 }), { money: 2, vp: 10, vpLost: 0, unpaid: 0 });
  assert.deepEqual(R.settleShortfall({ vp: 0, short: 4, tiles: 0 }), { money: 0, vp: 0, vpLost: 0, unpaid: 4 });
});

test('shortfall: only when owed, a whole amount, by the owner or the Host on its phone, and it can be undone', () => {
  const t = start(); const a = S(t, 'Ana');
  assert.match(go(t, H, { type: 'settle', seat: a.id, tiles: 0 }).error, /doesn’t owe/);
  a.money = 0; a.space = 7; a.vp = 5; // income −3
  closeRound(t);
  assert.equal(a.owed, 3);
  assert.ok(go(t, H, { type: 'settle', seat: a.id, tiles: -1 }).error);
  assert.ok(go(t, H, { type: 'settle', seat: a.id, tiles: 1.5 }).error);
  assert.ok(go(t, { seatId: 'nobody' }, { type: 'settle', seat: a.id, tiles: 0 }).error);
  assert.ok(go(t, H, { type: 'settle', seat: a.id, tiles: 1 }).ok);
  assert.equal(a.vp, 3); assert.equal(a.owed, 0);
  assert.ok(go(t, H, { type: 'undo', seat: a.id }).ok);
  assert.equal(a.vp, 5); assert.equal(a.owed, 3);
});

test('shortfall: an unsettled debt adds up over rounds', () => {
  const t = start(); const a = S(t, 'Ana');
  a.money = 0; a.space = 8; // income −2
  closeRound(t); closeRound(t);
  assert.equal(a.owed, 4);
});

test('a loan taken this round doesn’t count as spent for turn order', () => {
  const t = start(); const [x, y] = t.order.map((id) => t.seats.find((s) => s.id === id));
  assert.ok(go(t, H, { type: 'loan', seat: x.id }).ok);
  assert.ok(go(t, H, { type: 'spend', seat: y.id, amount: 3, kind: 'canal' }).ok);
  assert.equal(x.spent, 0);
  closeRound(t);
  assert.ok(t.order.indexOf(x.id) < t.order.indexOf(y.id), 'the borrower spent nothing, so goes before the spender');
});
