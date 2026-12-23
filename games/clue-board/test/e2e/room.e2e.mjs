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
  const c = { ws, last: null, seen: [], errors: [], fatal: null };
  ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.type === 'state') { c.last = m; c.seen.push(e.data); } if (m.type === 'error') c.errors.push(m.error); if (m.type === 'joined') c.me = m; if (m.type === 'fatal') c.fatal = m; });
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
ctlClient.send({ type: 'pick', col: 0 });
await wait();
assert.equal(other.last.game.cur.a, null, 'player has no answer yet');
assert.ok(host.last.game.cur.a, 'host sees the answer');
host.send({ type: 'judge', correct: false });
await wait();
assert.equal(other.last.game.cur.open, true, 'a miss opens the buzzers');
ctlClient.send({ type: 'buzz' });
await wait();
assert.match(ctlClient.errors.at(-1), /missed/, 'the climber cannot steal');
other.send({ type: 'buzz' });
await wait();
assert.equal(host.last.game.cur.buzzed, other.me.playerId, 'first buzz wins');
const leaked = [...a.seen, ...b.seen, ...tv.seen].some((s) => [...answers].some((ans) => s.includes(`"a":"${ans}"`)));
assert.ok(!leaked, 'no answer reached a player or the TV before the reveal');

// A late joiner watches and has no buzzer until the next game.
const late = await client({ type: 'hello', join: 'Late' });
await wait();
assert.equal(late.last.me.waiting, true);
assert.equal(late.last.me.unit, null);
assert.ok(late.last.game, 'the late joiner sees the board');
assert.ok(host.last.lobby.players.some((p) => p.name === 'Late' && p.waiting));

// The Host's phone goes away: nobody can take over at once, but after 15 seconds a player can.
host.ws.close();
await wait(300);
assert.equal(a.last.lobby.players.find((p) => p.host).connected, false);
a.send({ type: 'claimHost' });
await wait();
assert.match(a.errors.at(-1), /few seconds/);
await wait(15200);
a.send({ type: 'claimHost' });
await wait();
assert.equal(a.last.role, 'host', 'Ann took over as Host');
assert.equal(a.last.me.unit, null, 'the Host judges and does not buzz');

// The phone that made the room comes back to its own seat, now watching, and the new Host can hand it back.
const back = await client({ type: 'hello', join: 'Host', hostKey });
await wait();
assert.equal(back.me.playerId, host.me.playerId, 'same seat');
assert.equal(back.last.me.waiting, true);
a.send({ type: 'handover', id: back.me.playerId });
await wait();
assert.equal(back.last.role, 'host');
assert.ok(back.last.game.cur?.a || back.last.game.phase !== 'clue', 'the Host sees the answer again');

// The Host removes the late joiner mid-game; their phone is told and closed.
back.send({ type: 'kick', id: late.me.playerId });
await wait();
assert.ok(!back.last.lobby.players.some((p) => p.name === 'Late'));
assert.match(late.fatal?.error || '', /removed/);
console.log('room e2e ok', code);
for (const c of [back, a, b, tv, late]) c.ws.close();
