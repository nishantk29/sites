// Plays a room over real WebSockets against `npm run dev` (BASE defaults to http://localhost:8787).
// Checks the whole flow and that a player socket never receives an answer before the reveal.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const BASE = process.env.BASE || 'http://localhost:8787';
const starter = JSON.parse(readFileSync(new URL('../../public/data/categories.json', import.meta.url), 'utf8'));
const answers = new Set(starter.categories.flatMap((c) => c.clues.map((x) => x.a)).concat(starter.finals.map((f) => f.a)));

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
const a = await client({ type: 'hello', join: 'Ann' });
const b = await client({ type: 'hello', join: 'Ben' });
const tv = await client({ type: 'hello', screen: true });
await wait();
host.send({ type: 'start', rounds: 1, content: starter });
await wait();
assert.equal(host.last.phase, 'play');
assert.equal(a.last.game.phase, 'board');
const ctl = host.last.game.control;
const ctlClient = a.me.playerId === ctl ? a : b;
const other = ctlClient === a ? b : a;
ctlClient.send({ type: 'pick', col: 0, row: 0 });
await wait();
assert.equal(other.last.game.cur.a, null, 'player has no answer yet');
assert.ok(host.last.game.cur.a, 'host sees the answer');
host.send({ type: 'open' });
await wait();
other.send({ type: 'buzz' }); ctlClient.send({ type: 'buzz' });
await wait();
assert.equal(host.last.game.cur.buzzed, other.me.playerId, 'first buzz wins');
host.send({ type: 'judge', correct: false });
await wait();
assert.equal(ctlClient.last.game.cur.open, true, 'wrong answer reopens');
const leaked = [...a.seen, ...b.seen, ...tv.seen].some((s) => [...answers].some((ans) => s.includes(`"a":"${ans}"`)));
assert.ok(!leaked, 'no answer reached a player or the TV before the reveal');
console.log('room e2e ok', code);
for (const c of [host, a, b, tv]) c.ws.close();
