// Plays a Two Truths room over real WebSockets against `npx wrangler dev` (BASE defaults to http://localhost:8787).
// Four phones: join, start, the storyteller marks the lie, the lie stays on their phone only, everyone votes on
// their own phone, the answer shows by itself, a late joiner tells later, a phone drops and rejoins, and the
// Host removes a player mid-vote. Not part of `npm test`: it needs the dev server running.
import assert from 'node:assert/strict';

const BASE = process.env.BASE || 'http://localhost:8787';
const wait = (ms = 200) => new Promise((r) => setTimeout(r, ms));

const { code, hostKey } = await (await fetch(`${BASE}/api/create`, { method: 'POST' })).json();
assert.match(code, /^[A-HJ-NP-Z]{6}$/);
assert.equal((await fetch(`${BASE}/no-such-page`)).status, 404);
assert.equal((await fetch(`${BASE}/js/online.js`)).status, 200);

const phone = (hello) => new Promise((resolve) => {
  const ws = new WebSocket(`${BASE.replace('http', 'ws')}/ws/${code}`);
  const c = { ws, last: null, errors: [], fatal: null };
  ws.addEventListener('message', (e) => {
    const m = JSON.parse(e.data);
    if (m.type === 'state') c.last = m;
    if (m.type === 'error') c.errors.push(m.error);
    if (m.type === 'fatal') c.fatal = m;
    if (m.type === 'joined') c.me = m;
  });
  ws.addEventListener('open', () => { ws.send(JSON.stringify(hello)); resolve(c); });
  c.send = (m) => ws.send(JSON.stringify(m));
});

const host = await phone({ type: 'hello', join: 'Asha', hostKey });
const ben = await phone({ type: 'hello', join: 'Ben' });
await wait();
host.send({ type: 'start' });
await wait();
assert.match(host.errors.at(-1), /3/); // Two Truths needs three people
let cal = await phone({ type: 'hello', join: 'Cal' });
await wait();
host.send({ type: 'settings', settings: { seconds: 60, rotations: 1 } });
host.send({ type: 'start' });
await wait();
const all = () => [host, ben, cal];
const g = () => host.last.game;
assert.equal(g().phase, 'write');
assert.equal(g().round, 1);
const byId = Object.fromEntries(all().map((p) => [p.me.playerId, p]));
let teller = byId[g().teller];
let guessers = all().filter((p) => p !== teller);

// Someone who is not telling cannot mark the lie.
guessers[0].send({ type: 'tell', lie: 0 });
await wait();
assert.match(guessers[0].errors.at(-1), /storyteller/i);

teller.send({ type: 'tell', lie: 2, statements: ['I have met a famous chef', 'I can juggle', 'I have been to Iceland'] });
await wait();
assert.equal(teller.last.game.lie, 2);
for (const p of guessers) assert.equal(p.last.game.lie, null);
assert.equal(guessers[0].last.game.statements[1], 'I can juggle');
assert.ok(teller.last.game.deadline > teller.last.now);

// Voting opens on Ready to vote. Votes stay on the phone that cast them until the answer shows.
guessers[0].send({ type: 'vote', pick: 2 });
await wait();
assert.match(guessers[0].errors.at(-1), /Voting opens/);
guessers[1].send({ type: 'ready' });
await wait();
guessers[0].send({ type: 'vote', pick: 2 });
await wait();
assert.equal(guessers[0].last.game.myVote, 2);
assert.equal(guessers[1].last.game.myVote, null);
assert.equal(guessers[1].last.game.votes, null);
assert.equal(guessers[1].last.game.voted.length, 1);
guessers[1].send({ type: 'vote', pick: 0 });
await wait();
for (const p of all()) assert.equal(p.last.game.phase, 'reveal');
assert.equal(g().lie, 2);
assert.equal(g().scores[guessers[0].me.playerId], 1);
assert.equal(g().scores[teller.me.playerId], 1);

// Two phones tap Next round at once: one round moves on, not two.
const round = g().round;
host.send({ type: 'next', round });
ben.send({ type: 'next', round });
await wait();
assert.equal(g().round, round + 1);

// A late joiner sits down at once and gets a turn to tell.
const dee = await phone({ type: 'hello', join: 'Dee' });
await wait();
assert.equal(dee.me.waiting, false);
assert.equal(g().total, 4);

// Cal's phone drops and comes back with its token.
const token = cal.me;
cal.ws.close();
await wait(300);
assert.equal(host.last.lobby.players.find((p) => p.name === 'Cal').connected, false);
cal = await phone({ type: 'hello', playerId: token.playerId, token: token.token });
cal.me = token;
await wait();
assert.equal(cal.last.game.round, g().round);

// The Host removes Dee mid-game; Dee's phone is told and forgets the room.
host.send({ type: 'kick', id: dee.me.playerId });
await wait();
assert.ok(dee.fatal?.clear);
assert.equal(g().players.length, 3);
assert.equal(g().total, 3);

// The Host menu's Settings mid-game: the same room, every phone sees the change at once, this game keeps its clock.
const secondsNow = g().seconds;
host.send({ type: 'settings', settings: { seconds: secondsNow === 120 ? 60 : 120 } });
await wait();
for (const p of all()) assert.ok(p.last.lobby.settingsFrom >= 2, 'every phone sees the new settings');
assert.ok(host.last.lobby.settingsFrom >= 2, 'the new settings apply from the next game');
assert.equal(g().seconds, secondsNow, 'this game keeps its clock');
assert.equal(host.last.lobby.code, code, 'same room');

// Play the rest out with the storyteller or Host showing the answer early.
while (g().phase !== 'done') {
  const ids = Object.fromEntries(all().map((p) => [p.me.playerId, p]));
  teller = ids[g().teller];
  if (g().phase === 'write') { teller.send({ type: 'tell', lie: 0 }); await wait(); }
  if (g().phase === 'ask') { teller.send({ type: 'ready' }); await wait(); teller.send({ type: 'reveal' }); await wait(); }
  if (g().phase === 'reveal') { host.send({ type: 'next', round: g().round }); await wait(); }
}
assert.equal(g().standings.length, 3);
assert.match(g().winner, /\S/);
assert.equal(host.last.over, true);

console.log('two truths room e2e ok', code);
for (const p of [...all(), dee]) p.ws.close();
