// Take over as host (the host phone dropped), hand over (the host passes the table on), and phone settings.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { newTable, reduce, seatById, makeHost } from '../public/js/table.js';
import { hello, canClaimHost, hostAway, broadcastPlan, TAKEOVER_MS } from '../public/js/room.js';
import { computeVersion } from '../scripts/stamp-sw.mjs';

const rng = () => 0.5;
function table() {
  const t = newTable('BRAS', 'old-key');
  const host = reduce(t, { host: true }, { type: 'addSeat', name: 'Host', isHost: true }, rng, 1).data.seatId;
  const bob = reduce(t, { host: true }, { type: 'addSeat', name: 'Bob' }, rng, 1).data.seatId; // on the host phone
  const ann = reduce(t, {}, { type: 'join', name: 'Ann' }, rng, 1).data;
  reduce(t, { host: true }, { type: 'start' }, rng, 2);
  return { t, host, bob, ann: ann.seatId, token: ann.token };
}
const annSock = (x) => ({ ws: 'a', who: 'seat', seatId: x.ann, token: x.token });

test('a player can take over only once the host phone has been gone for a while', () => {
  const x = table();
  const host = { ws: 'h', who: 'host' };
  assert.match(canClaimHost(x.t, annSock(x), [host, annSock(x)], 10_000).error, /still here/);
  x.t.hostLeft = 10_000;
  assert.match(canClaimHost(x.t, annSock(x), [annSock(x)], 10_000 + TAKEOVER_MS - 1).error, /few seconds/);
  assert.equal(canClaimHost(x.t, annSock(x), [annSock(x)], 10_000 + TAKEOVER_MS).seatId, x.ann);
  assert.match(canClaimHost(x.t, { who: null }, [], 10_000 + TAKEOVER_MS).error, /Join the table/);
  assert.match(canClaimHost(x.t, { ...annSock(x), token: 'stale' }, [], 10_000 + TAKEOVER_MS).error, /Join the table/);
});

test('every view says how long the host phone has been gone, or null while it is here', () => {
  const x = table(); x.t.hostLeft = 1000;
  const [view] = broadcastPlan(x.t, [annSock(x)], 6000).map((p) => p.msgs[0].view);
  assert.equal(view.hostAway, 5000);
  const both = broadcastPlan(x.t, [{ ws: 'h', who: 'host' }, annSock(x)], 6000).map((p) => p.msgs[0].view);
  assert.deepEqual(both.map((v) => v.hostAway), [null, null]);
  assert.ok(hostAway(newTable('OLDR', 'k'), [], 5) >= 0, 'an old room with no record counts as gone');
  assert.ok(!JSON.stringify(both).includes('old-key'), 'the host key never appears in a view');
});

test('taking over moves the host role, the host phone seats and a new key to the player', () => {
  const x = table(); const money = seatById(x.t, x.bob).money;
  const r = makeHost(x.t, x.ann, 'new-key', 50_000, 'claim');
  assert.ok(r.ok); assert.equal(r.data.name, 'Ann');
  const ann = seatById(x.t, x.ann), old = seatById(x.t, x.host);
  assert.equal(ann.host, true); assert.equal(ann.where, 'local'); assert.equal(ann.token, undefined);
  assert.equal(old.host, false); assert.equal(old.where, 'local');
  assert.equal(x.t.hostKey, 'new-key');
  assert.equal(seatById(x.t, x.bob).money, money, 'wallets stay as they were');
  assert.match(x.t.log[0].text, /Ann took over as host after the host phone dropped/);
  // The new host runs every seat that was on the old host phone, and can open the old host's seat for their phone.
  assert.ok(reduce(x.t, { host: true }, { type: 'spend', seat: x.bob, amount: 3, kind: 'other' }, rng, 50_001).ok);
  assert.ok(reduce(x.t, { host: true }, { type: 'release', seat: x.host }, rng, 50_002).ok);
  assert.ok(seatById(x.t, x.host).open);
});

test('the old host key stops working, and the new one works', () => {
  const x = table();
  makeHost(x.t, x.ann, 'new-key', 1, 'handover');
  const old = hello(x.t, { hostKey: 'old-key' }, rng, 2);
  assert.equal(old.fatal, true); assert.match(old.error, /Another phone is the host/);
  assert.deepEqual(hello(x.t, { hostKey: 'new-key' }, rng, 2).att, { who: 'host' });
  assert.match(x.t.log[0].text, /The host handed the table to Ann/);
});

test('only a player on their own phone can become host', () => {
  const x = table();
  assert.match(makeHost(x.t, x.bob, 'k', 1, 'handover').error, /own phone/);
  assert.match(makeHost(x.t, 'nope', 'k', 1, 'handover').error, /own phone/);
  reduce(x.t, { host: true }, { type: 'release', seat: x.bob }, rng, 3);
  assert.match(makeHost(x.t, x.bob, 'k', 1, 'claim').error, /own phone/, 'an open seat has nobody on it');
  assert.equal(x.t.hostKey, 'old-key');
});

test('a phone message can’t move the host role: only the Room can, with a new key', () => {
  const x = table();
  for (const type of ['claimHost', 'handover', 'makeHost']) {
    assert.ok(reduce(x.t, { seatId: x.ann }, { type, seat: x.ann, key: 'mine' }, rng, 3).error, type);
  }
  assert.equal(x.t.hostKey, 'old-key');
  const worker = fs.readFileSync('src/worker.js', 'utf8');
  assert.match(worker, /msg\.type === 'claimHost' \|\| msg\.type === 'handover'/);
  assert.match(worker, /this\.room\.hostLeft = Date\.now\(\)/, 'the Room notes when the last host socket closes');
});

test('the client shows take over, hand over and the phone settings', () => {
  const app = fs.readFileSync('public/js/app.js', 'utf8');
  assert.match(app, /data-act="claimHost">Take over as host</);
  assert.match(app, /data-act="handoverSheet"[^>]*>Make them the host</);
  assert.match(app, /settingsPanel\(\{ only: PREFS \}\)/);
  assert.match(app, /const PREFS = \['fx', 'buzz', 'awake'\]/);
  assert.match(app, /device\.awake\(/); assert.match(app, /device\.buzz\(/);
  assert.match(app, /store\.del\(K\.host\(code\)\)/, 'a phone that lost the host role forgets its old key');
  const css = fs.readFileSync('public/styles.css', 'utf8');
  assert.match(css, /\[data-fx="off"\] \.anim \.sheet/);
});

test('the service worker precaches the shared room files and its stamp is current', () => {
  const sw = fs.readFileSync('public/sw.js', 'utf8');
  for (const f of ['device.js', 'lobby.js', 'client.js', 'net.js', 'qr.js', 'rooms.css']) assert.ok(sw.includes(`'/rooms/${f}'`), f);
  assert.ok(sw.includes(`const VERSION = '${computeVersion(sw)}'`), 'run node scripts/stamp-sw.mjs');
});
