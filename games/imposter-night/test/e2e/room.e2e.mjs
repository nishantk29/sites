// Plays an Imposter Night room over real WebSockets against `npx wrangler dev` (BASE defaults to http://localhost:8787).
// Five phones and a late joiner: settings, start, roles (only the crew get the word), a stroke out of turn, a full
// drawing round, a timeout, votes, the guess, scores, a phone that drops and rejoins, the Host's phone going away and
// someone taking over, Play again with the late joiner dealt in, and leaving.
// Not part of `npm test`: it needs the dev server running.
import assert from 'node:assert/strict';

const BASE = process.env.BASE || 'http://localhost:8787';
const wait = (ms = 250) => new Promise((r) => setTimeout(r, ms));
const line = [[100, 100], [300, 300], [500, 400]];

const { code, hostKey } = await (await fetch(`${BASE}/api/create`, { method: 'POST' })).json();
assert.match(code, /^[A-HJ-NP-Z]{6}$/);
assert.equal((await (await fetch(`${BASE}/api/room/${code}`)).json()).exists, true);
assert.equal((await (await fetch(`${BASE}/api/room/ZZZZZZ`)).json()).exists, false);
assert.equal((await fetch(`${BASE}/no-such-page`)).status, 404);
assert.equal((await fetch(`${BASE}/`)).status, 200);
assert.equal((await fetch(`${BASE}/rooms/core.js`)).status, 200);

const phone = (hello) => new Promise((resolve) => {
  const ws = new WebSocket(`${BASE.replace('http', 'ws')}/ws/${code}`);
  const c = { ws, last: null, errors: [], fatal: null, name: hello.join };
  ws.addEventListener('message', (e) => {
    if (e.data === 'pong') return;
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
const ps = [host];
for (const n of ['Ben', 'Cal', 'Dee', 'Eli']) ps.push(await phone({ type: 'hello', join: n }));
await wait();
assert.equal(host.last.lobby.players.length, 5);

ps[1].send({ type: 'settings', settings: { turns: 1 } });
await wait();
assert.match(ps[1].errors.at(-1), /Only the Host/);
host.send({ type: 'settings', settings: { turns: 1, seconds: 15, category: 'Animals' } });
host.send({ type: 'start' });
await wait();
const byId = (id) => ps.find((p) => p.me.playerId === id);
let g = host.last.game;
assert.equal(g.phase, 'reveal'); assert.equal(g.category, 'Animals'); assert.equal(g.turns, 5);
const roles = ps.map((p) => p.last.game.role);
assert.equal(roles.filter((r) => r === 'imposter').length, 1, 'one imposter');
const imp = ps.find((p) => p.last.game.role === 'imposter');
const word = ps.find((p) => p.last.game.role === 'crew').last.game.word;
for (const p of ps) if (p !== imp) assert.equal(p.last.game.word, word);
assert.ok(!('word' in imp.last.game), 'the imposter never gets the word');

// A late joiner sits out with no role.
const fay = await phone({ type: 'hello', join: 'Fay' });
await wait();
assert.equal(fay.me.waiting, true); assert.equal(fay.last.game.role, null); assert.ok(!('word' in fay.last.game));

for (const p of ps) p.send({ type: 'ready' });
await wait();
g = host.last.game;
assert.equal(g.phase, 'draw');
const notTurn = ps.find((p) => p.me.playerId !== g.current);
notTurn.send({ type: 'stroke', points: line });
await wait();
assert.match(notTurn.errors.at(-1), /not your turn/);

// A phone drops and rejoins with its token mid-round.
const ben = ps[1];
ben.ws.close();
await wait();
assert.equal(host.last.lobby.players.find((p) => p.name === 'Ben').connected, false);
const ben2 = await phone({ type: 'hello', playerId: ben.me.playerId, token: ben.me.token });
ben2.me = ben.me; ps[1] = ben2;
await wait();
assert.equal(ben2.last.game.phase, 'draw');
assert.equal(host.last.lobby.players.find((p) => p.name === 'Ben').connected, true);

// Everyone draws but the last turn, which times out after 15 seconds.
while (host.last.game.phase === 'draw' && host.last.game.turn < host.last.game.turns - 1) {
  byId(host.last.game.current).send({ type: 'shape', shape: 'star', x: 400, y: 400, size: 'small' });
  await wait();
}
const lastTurn = host.last.game.current;
const watcher = ps.find((p) => p.me.playerId !== lastTurn);
watcher.send({ type: 'timeout' });
await wait();
assert.match(watcher.errors.at(-1), /still time/);
await wait(15200);
watcher.send({ type: 'timeout' });
await wait();
g = host.last.game;
assert.equal(g.phase, 'vote'); assert.equal(g.marks.at(-1).kind, 'skip');

// Everyone votes for the imposter, who then guesses the word and wins.
for (const p of ps) p.send({ type: 'vote', target: p === imp ? ps.find((q) => q !== imp).me.playerId : imp.me.playerId });
await wait();
assert.equal(host.last.game.phase, 'guess');
imp.send({ type: 'guess', text: word });
await wait();
g = host.last.game;
assert.equal(g.phase, 'result'); assert.equal(g.result.outcome, 'guessed'); assert.equal(g.imposter, imp.me.playerId);
assert.equal(host.last.over, true);
assert.equal(host.last.lobby.players.find((p) => p.id === imp.me.playerId).score, g.result.points[imp.me.playerId]);

// The Host's phone goes away; after 15 seconds Ben takes over and starts the next round, with Fay dealt in.
host.ws.close();
await wait();
ben2.send({ type: 'claimHost' });
await wait();
assert.match(ben2.errors.at(-1), /few seconds/);
await wait(15200);
ben2.send({ type: 'claimHost' });
await wait();
assert.equal(ben2.last.me.host, true);
ben2.send({ type: 'start' });
await wait();
assert.equal(fay.last.me.waiting, false);
assert.equal(fay.last.game.phase, 'reveal'); assert.ok(['crew', 'imposter'].includes(fay.last.game.role));
assert.equal(fay.last.game.players.length, 6);

// Asha comes back with the host key and gets her own seat, no longer Host.
const asha2 = await phone({ type: 'hello', join: 'Asha', hostKey });
await wait();
assert.equal(asha2.me.playerId, host.me.playerId); assert.equal(asha2.last.me.host, false);

// Ben ends the round, removes Eli, and Fay leaves.
ben2.send({ type: 'lobby' });
await wait();
assert.equal(ben2.last.phase, 'lobby');
ben2.send({ type: 'kick', id: ps[4].me.playerId });
fay.send({ type: 'leave' });
await wait();
assert.match(ps[4].fatal.error, /removed you/);
assert.equal(ben2.last.lobby.players.length, 4);

for (const p of [...ps, fay, asha2]) try { p.ws.close(); } catch { /* closed */ }
console.log(`imposter-night room e2e ok (room ${code})`);
