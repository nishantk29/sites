// The mechanics fixes of 2026-12-10 (RULES.md lists each one): host drop at game over, Leave game, the one-phone
// overwrite confirm, undo of a scoring fix, exact-space income fixes, one takeover constant, the Oxford bonus and the
// income track checked against the board.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as R from '../public/js/rules.js';
import { newTable, reduce, seatById, viewFor, fixMessage, describeTable } from '../public/js/table.js';
import { hello, isStale, takeoverBar, TAKEOVER_MS } from '../public/js/room.js';

const H = { host: true };
const rng = () => 0.4;
const go = (t, actor, msg) => reduce(t, actor, msg, rng, 10);
function table() {
  const t = newTable('FIXS', 'host-key');
  const ana = go(t, H, { type: 'addSeat', name: 'Ana', isHost: true }).data.seatId;
  const ben = go(t, H, { type: 'addSeat', name: 'Ben' }).data.seatId;
  const cal = reduce(t, { host: false }, { type: 'join', name: 'Cal' }, rng, 1).data;
  return { t, ana, ben, cal: cal.seatId, token: cal.token, C: { host: false, seatId: cal.seatId } };
}
const toScoring = (x) => { go(x.t, H, { type: 'start' }); x.t.round = x.t.rounds; go(x.t, H, { type: 'endRound' }); go(x.t, H, { type: 'collect' }); assert.equal(x.t.phase, 'scoring'); };

test('1. host drops at game over: a player still gets the take over bar, so Play again stays reachable', () => {
  const x = table();
  go(x.t, H, { type: 'start' }); x.t.phase = 'over'; x.t.final = [x.ana, x.ben, x.cal];
  const v = viewFor(x.t, { seatId: x.cal });
  assert.equal(takeoverBar(v, 1000), 'wait');
  assert.equal(takeoverBar(v, TAKEOVER_MS), 'claim', 'game over no longer hides the bar');
  assert.equal(takeoverBar(v, null), 'none', 'not while the Host phone is here');
  assert.equal(takeoverBar(viewFor(x.t, H), TAKEOVER_MS), 'none', 'never on the Host phone');
});

test('2. Leave game opens the seat, so the same person or someone else can take it', () => {
  const x = table();
  go(x.t, H, { type: 'start' });
  go(x.t, x.C, { type: 'spend', seat: x.cal, amount: 3 });
  assert.ok(go(x.t, x.C, { type: 'leave' }).ok);
  const cal = seatById(x.t, x.cal);
  assert.equal(cal.open, true); assert.equal(cal.token, undefined); assert.equal(cal.money, 14, 'the wallet stays');
  assert.equal(isStale(x.t, { who: 'seat', seatId: x.cal, token: x.token }), true, 'the old phone’s token stops working');
  assert.deepEqual(hello(x.t, {}, rng, 11).lobby.open, [{ id: x.cal, name: 'Cal' }]);
  assert.ok(reduce(x.t, { host: false }, { type: 'join', name: 'Cal', seat: x.cal }, rng, 12).ok);
  assert.match(go(x.t, H, { type: 'leave' }).error, /own phone/, 'the Host phone has no seat to leave');
  assert.match(go(x.t, { host: false, seatId: x.ben }, { type: 'leave' }).error, /own phone/);
});

test('2. Leave game works at game over too, and Play again keeps the open seat for a phone', () => {
  const x = table();
  go(x.t, H, { type: 'start' }); x.t.phase = 'over'; x.t.final = [x.ana, x.ben, x.cal];
  assert.ok(go(x.t, x.C, { type: 'leave' }).ok);
  assert.ok(go(x.t, H, { type: 'again' }).ok);
  assert.equal(seatById(x.t, x.cal).open, true);
});

test('3. the confirm before a new one-phone table names the saved table that would be lost', () => {
  const x = table(); go(x.t, H, { type: 'start' });
  assert.equal(describeTable(x.t), 'Ana, Ben and Cal (canal era, round 1 of 9)');
  assert.equal(describeTable(table().t), 'Ana, Ben and Cal (not started yet)');
  const solo = newTable(); go(solo, H, { type: 'addSeat', name: 'Ana', isHost: true });
  assert.equal(describeTable(solo), 'Ana (not started yet)');
  const app = fs.readFileSync(new URL('../public/js/app.js', import.meta.url), 'utf8');
  assert.match(app, /case 'local': if \(store\.get\(K\.local\)\) \{ A\.sheet = \{ kind: 'overwrite' \}/, 'Play on this phone only asks first when a table is saved');
});

test('4. a fix made during era scoring can be undone', () => {
  const x = table(); toScoring(x);
  const ana = seatById(x.t, x.ana); const before = ana.money;
  assert.ok(go(x.t, H, { type: 'fix', seat: x.ana, money: before + 9, reason: 'Miscount' }).ok);
  assert.ok(go(x.t, H, { type: 'undo', seat: x.ana }).ok);
  assert.equal(ana.money, before);
  assert.match(x.t.log[0].text, /Host undid Ana’s last change \(a fix\)/);
  assert.match(go(x.t, H, { type: 'undo', seat: x.ana }).error, /nothing to undo/, 'nothing from before scoring comes back');
  assert.ok(go(x.t, H, { type: 'continue', fill: true }).ok);
});

test('5. an income fix moves to the exact space picked, not the top of its level', () => {
  const x = table(); go(x.t, H, { type: 'start' });
  const ben = seatById(x.t, x.ben);
  const msg = fixMessage(ben, { money: ben.money, space: 13, vp: ben.vp, reason: '' }); // level 2 covers spaces 13 and 14
  assert.deepEqual(msg, { type: 'fix', seat: x.ben, reason: '', space: 13 });
  assert.ok(go(x.t, H, msg).ok);
  assert.equal(ben.space, 13);
  assert.match(x.t.log[0].text, /space 10 \(£0\) to space 13 \(£2\)/);
  assert.equal(fixMessage(ben, { money: ben.money, space: 13, vp: ben.vp }), null, 'nothing changed, nothing sent');
  // Same level, different space: the log still shows the move.
  assert.ok(go(x.t, H, { type: 'fix', seat: x.ben, space: 14 }).ok);
  assert.match(x.t.log[0].text, /space 13 \(£2\) to space 14 \(£2\)/);
});

test('6. the 15 second take over wait is one constant, in room.js', () => {
  const app = fs.readFileSync(new URL('../public/js/app.js', import.meta.url), 'utf8');
  assert.doesNotMatch(app, /TAKEOVER_MS\s*=/, 'app.js must not keep its own copy');
  assert.match(app, /import \{[^}]*TAKEOVER_MS[^}]*\} from '\.\/room\.js'/);
  assert.equal(TAKEOVER_MS, 15000);
});

test('7. Oxford merchant bonus: the income marker moves 2 spaces, logged and undoable', () => {
  const x = table(); go(x.t, H, { type: 'start' });
  const ana = seatById(x.t, x.ana);
  assert.equal(R.MERCHANT_BONUS_SPACES, 2);
  assert.ok(go(x.t, H, { type: 'oxford', seat: x.ana }).ok);
  assert.equal(ana.space, 12); assert.equal(R.incomeOfSpace(ana.space), 1); assert.equal(ana.money, 17);
  assert.match(x.t.log[0].text, /Oxford bonus: income \+2 spaces\. Income £0 to £1/);
  assert.match(go(x.t, x.C, { type: 'oxford', seat: x.ana }).error, /Only/, 'a player can only take it on their own wallet');
  ana.space = 98; go(x.t, H, { type: 'oxford', seat: x.ana }); assert.equal(ana.space, 99, 'the track stops at 99');
  go(x.t, H, { type: 'undo', seat: x.ana }); go(x.t, H, { type: 'undo', seat: x.ana });
  assert.equal(ana.space, 10);
});

test('8. income track matches the board’s Progress Track at every level boundary', () => {
  const pins = { 0: -10, 9: -1, 10: 0, 11: 1, 12: 1, 13: 2, 29: 10, 30: 10, 31: 11, 33: 11, 34: 12, 58: 20, 60: 20, 61: 21, 64: 21, 65: 22, 93: 29, 96: 29, 97: 30, 98: 30, 99: 30 };
  for (const [space, level] of Object.entries(pins)) assert.equal(R.levelOfSpace(Number(space)), level, `space ${space}`);
  assert.equal(R.START_INCOME_SPACE, 10); assert.equal(R.levelOfSpace(R.START_INCOME_SPACE), 0);
  assert.deepEqual([R.topSpaceOfLevel(-10), R.topSpaceOfLevel(0), R.topSpaceOfLevel(1), R.topSpaceOfLevel(10), R.topSpaceOfLevel(20), R.topSpaceOfLevel(29), R.topSpaceOfLevel(30)], [0, 10, 12, 30, 60, 96, 99]);
});
