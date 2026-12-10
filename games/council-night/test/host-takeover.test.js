// A lost host can be replaced (the audit's breaking issue for One phone and Mixed games). The host key lives only in
// the room maker's storage, so the claim a phone sends carries no key: the Worker checks the host's phone has been
// away TAKEOVER_MS, then sends the claim with the room's key so the logged event replays the same way.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { newRoom, reduce } from '../public/js/room.js';
import { takeoverProblem, TAKEOVER_MS } from '../public/js/table.js';

const read = (f) => fs.readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const rng = () => 0.42;

function table() {
  const room = newRoom('TAKEOV', 'hk');
  const join = (name, hostKey) => reduce(room, { anon: true }, { type: 'join', name, hostKey }, rng, 0).data.playerId;
  return { room, host: join('Ana', 'hk'), ben: join('Ben'), cal: join('Cal') };
}

test('takeover: refused while the host is here or only just left, allowed once their phone has been away', () => {
  const { room, host, ben } = table();
  assert.equal(takeoverProblem(room, ben, new Set([host, ben]), null, 1000), 'The host is still here.');
  const away = { id: host, at: 1000 };
  assert.match(takeoverProblem(room, ben, new Set([ben]), away, 1000 + TAKEOVER_MS - 1), /few seconds/);
  assert.equal(takeoverProblem(room, ben, new Set([ben]), away, 1000 + TAKEOVER_MS), null);
  assert.equal(takeoverProblem(room, ben, new Set([ben]), null, 5), null, 'no record of when the host left: their phone is gone, so allow it');
  assert.equal(takeoverProblem(room, host, new Set(), null, 5), null, 'the host claiming is a no-op');
  assert.equal(takeoverProblem(room, 'nobody', new Set(), null, 5), 'Join the table first.');
  // What the Worker then applies: the claim with the room's key makes Ben the host, and only Ben.
  assert.ok(reduce(room, { playerId: ben }, { type: 'claimHost', hostKey: room.hostKey }, rng, 20000).ok);
  assert.deepEqual(room.players.filter((p) => p.host).map((p) => p.id), [ben]);
});

test('the Worker checks the takeover, then sends the claim with the room key; a closing host socket is timed', () => {
  const w = read('src/worker.js');
  assert.match(w, /intent\.type === 'claimHost' && !intent\.hostKey[\s\S]{0,300}takeoverProblem\([\s\S]{0,200}intent\.hostKey = this\.room\.hostKey/);
  assert.match(w, /async webSocketClose\(ws\) \{[\s\S]{0,200}noteHostAway\(ws\)/);
  assert.match(w, /storage\.put\('hostAway'/);
});

test('every non-host phone gets a Take over as host button while the host is offline, in the lobby and mid-game', () => {
  const a = read('public/js/app.js');
  assert.match(a, /<main id="main"[^>]*>\$\{takeoverNote\(v\)\}/, 'in the shared layout, so every phase shows it');
  assert.match(a, /data-a="claimHost"/);
  assert.match(a, /case 'claimHost': send\(\{ type: 'claimHost' \}\)/);
});
