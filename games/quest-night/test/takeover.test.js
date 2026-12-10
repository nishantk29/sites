// Take over as Host (mechanics audit group B #1): when the Host's phone dies, anyone seated can take over after 15 s.
// takeoverCheck is the Worker's policy; the Worker then applies the reducer's claimHost with the room's own key.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { newRoom, reduce, viewForPlayer } from '../public/js/room.js';
import { takeoverCheck, TAKEOVER_MS } from '../public/js/table.js';

const must = (r) => { assert.ok(r.ok, r.error); return r; };
function table(n) {
  const room = newRoom('ABCDEF', 'hk'); const ids = [];
  for (let i = 0; i < n; i++) ids.push(must(reduce(room, {}, { type: 'join', name: `P${i}`, hostKey: i === 0 ? 'hk' : undefined })).data.playerId);
  return { room, ids, host: ids[0] };
}

test('takeover: refused while the Host is connected, and for 15 s after their phone went', () => {
  const t = table(5); const me = t.ids[2]; const now = 1_000_000;
  assert.match(takeoverCheck(t.room, me, new Set(t.ids), 0, now), /still here/);
  const others = new Set(t.ids.slice(1));
  assert.match(takeoverCheck(t.room, me, others, now - TAKEOVER_MS + 1000, now), /few seconds/);
  assert.equal(takeoverCheck(t.room, me, others, now - TAKEOVER_MS, now), null);
  assert.equal(TAKEOVER_MS, 15000);
});

test('takeover: the Host and strangers cannot; after a pass the claim moves the host role and keeps the game', () => {
  const t = table(5); const now = 1_000_000; const others = new Set(t.ids.slice(1));
  assert.match(takeoverCheck(t.room, t.host, others, 0, now), /already/);
  assert.match(takeoverCheck(t.room, 'nobody', others, 0, now), /Join/);
  const me = t.ids[3];
  assert.equal(takeoverCheck(t.room, me, others, 0, now), null);
  // what the Worker applies once the check passes
  must(reduce(t.room, { playerId: me }, { type: 'claimHost', hostKey: t.room.hostKey }));
  assert.deepEqual(t.room.players.filter((p) => p.host).map((p) => p.id), [me]);
  assert.ok(viewForPlayer(t.room, me).me.host);
  assert.equal(viewForPlayer(t.room, me).hostKey, undefined, 'the key never reaches a phone');
});

test('takeover is wired: a button on every seated phone, the Worker checks and stores when the Host left', () => {
  const app = readFileSync(new URL('../public/js/app.js', import.meta.url), 'utf8');
  const worker = readFileSync(new URL('../src/worker.js', import.meta.url), 'utf8');
  assert.match(app, /data-a="takeover"/);
  assert.match(app, /case 'takeover': send\(\{ type: 'takeover' \}\)/);
  assert.match(app, /takeoverNote\(v\) \+ appbar\(v\)/);
  assert.match(worker, /intent\.type === 'takeover'[\s\S]*?takeoverCheck\(this\.room, att\.playerId, this\.connectedIds\(\)[\s\S]*?intent = \{ type: 'claimHost', hostKey: this\.room\.hostKey \}/);
  assert.match(worker, /async webSocketClose\(ws\)[\s\S]*?storage\.put\(HOST_GONE, Date\.now\(\)\)/);
});
