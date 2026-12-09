// Plays a room over real WebSockets against `npm run dev` (BASE defaults to http://localhost:8787).
// Checks the whole flow and that a player socket never receives the odd one before the reveal.
import assert from 'node:assert/strict';
const BASE = process.env.BASE || 'http://localhost:8787';

const { code, hostKey } = await (await fetch(`${BASE}/api/create`, { method: 'POST' })).json();
const client = (hello) => new Promise((resolve) => {
  const ws = new WebSocket(`${BASE.replace('http', 'ws')}/ws/${code}`);
  const c = { ws, last: null, seen: [], errors: [] };
  ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.type === 'state') { c.last = m; c.seen.push(e.data); } if (m.type === 'error') c.errors.push(m.error); if (m.type === 'joined') c.me = m; });
  ws.addEventListener('open', () => { ws.send(JSON.stringify(hello)); resolve(c); });
  c.send = (m) => ws.send(JSON.stringify(m));
});
const wait = (ms = 150) => new Promise((r) => setTimeout(r, ms));

const host = await client({ type: 'hello', join: 'Host', hostKey });
const ann = await client({ type: 'hello', join: 'Ann' });
const ben = await client({ type: 'hello', join: 'Ben' });
await wait();
host.send({ type: 'settings', rounds: 2 }); await wait();
host.send({ type: 'start' }); await wait();
assert.equal(ann.last.game.phase, 'pick');
assert.equal(ann.last.game.items.length, 4);
for (const c of [host, ann, ben]) for (const s of c.seen.filter((x) => x.includes('"phase":"pick"'))) assert.ok(!s.includes('"odd"'), 'the odd one is never sent during the pick phase');

for (const c of [host, ann, ben]) c.send({ type: 'answer', pick: 0 });
await wait();
assert.equal(ann.last.game.phase, 'discuss');
const odd = ann.last.game.odd;
assert.equal(typeof odd, 'number');
ann.send({ type: 'reason', text: 'a reason' }); ben.send({ type: 'reason', text: 'another' }); await wait();
host.send({ type: 'like', key: host.last.game.reasons.find((r) => r.text === 'a reason').key }); await wait();
ann.send({ type: 'finish' }); await wait();
assert.ok(ann.errors.includes('Only the Host can do that.'), 'players cannot score the round');
host.send({ type: 'finish' }); await wait();
assert.equal(host.last.game.phase, 'result');
const rows = Object.fromEntries(host.last.game.last.rows.map((r) => [r.name, r]));
assert.equal(rows.Ann.best, true, 'the most-liked reason wins');
host.send({ type: 'next' }); await wait();
assert.equal(host.last.game.round, 2);
console.log('room e2e ok');
for (const c of [host, ann, ben]) c.ws.close();
