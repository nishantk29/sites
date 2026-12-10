// Plays a Bluff Dice room over real WebSockets against `npx wrangler dev` (BASE defaults to http://localhost:8787).
// Four phones: join, deal, private cups, bids, a call, a late joiner, a phone that drops and rejoins, and the Host
// leaving so someone else takes over. Not part of `npm test`: it needs the dev server running.
import assert from 'node:assert/strict';

const BASE = process.env.BASE || 'http://localhost:8787';
const wait = (ms = 200) => new Promise((r) => setTimeout(r, ms));

const { code, hostKey } = await (await fetch(`${BASE}/api/create`, { method: 'POST' })).json();
assert.match(code, /^[A-HJ-NP-Z]{6}$/);
assert.deepEqual(await (await fetch(`${BASE}/api/room/${code}`)).json(), { exists: true });
assert.deepEqual(await (await fetch(`${BASE}/api/room/ZZZZZZ`)).json(), { exists: false });

const phone = (hello) => new Promise((resolve) => {
  const ws = new WebSocket(`${BASE.replace('http', 'ws')}/ws/${code}`);
  const c = { ws, last: null, seen: [], errors: [], fatal: null };
  ws.addEventListener('message', (e) => {
    const m = JSON.parse(e.data);
    if (m.type === 'state') { c.last = m; c.seen.push(m); }
    if (m.type === 'error') c.errors.push(m.error);
    if (m.type === 'fatal') c.fatal = m;
    if (m.type === 'joined') c.me = m;
  });
  ws.addEventListener('open', () => { ws.send(JSON.stringify(hello)); resolve(c); });
  c.send = (m) => ws.send(JSON.stringify(m));
});

const host = await phone({ type: 'hello', join: 'Asha', hostKey });
const ben = await phone({ type: 'hello', join: 'Ben' });
let cal = await phone({ type: 'hello', join: 'Cal' });
await wait();
assert.equal(host.last.lobby.players.length, 3);
assert.equal(host.last.me.host, true);

ben.send({ type: 'start' });
await wait();
assert.match(ben.errors.at(-1), /Only the Host/);
host.send({ type: 'start' });
await wait();
assert.equal(ben.last.phase, 'play');

// Private cups: each phone has five dice of its own and only counts for the others.
for (const p of [host, ben, cal]) {
  assert.equal(p.last.game.mine.length, 5);
  assert.equal(JSON.stringify(p.last).includes('"dice"'), false);
}

// A late joiner watches and has no cup.
const dee = await phone({ type: 'hello', join: 'Dee' });
await wait();
assert.equal(dee.me.waiting, true);
assert.equal(dee.last.game.mine, null);

const byId = (id) => [host, ben, cal].find((p) => p.me.playerId === id);
let turn = byId(host.last.game.turn);
turn.send({ type: 'bid', qty: 1, face: 3 });
await wait();
assert.equal(host.last.game.bid.qty, 1);

// Cal's phone drops and comes back with its token.
const token = cal.me;
cal.ws.close();
await wait(300);
assert.equal(host.last.lobby.players.find((p) => p.name === 'Cal').connected, false);
cal = await phone({ type: 'hello', playerId: token.playerId, token: token.token });
cal.me = token;
await wait();
assert.equal(cal.last.game.mine.length, 5);
assert.equal(host.last.lobby.players.find((p) => p.name === 'Cal').connected, true);

turn = byId(host.last.game.turn);
turn.send({ type: 'call' });
await wait();
assert.equal(ben.last.game.phase, 'reveal');
assert.equal(Object.keys(ben.last.game.reveal.cups).length, 3);
dee.send({ type: 'continue' });
await wait();
assert.match(dee.errors.at(-1), /next game/);
ben.send({ type: 'continue' });
await wait();
assert.equal(host.last.game.phase, 'bid');
assert.equal(host.last.game.round, 2);

// The Host's phone goes away. After the wait, anyone can take over.
host.ws.close();
await wait(300);
ben.send({ type: 'claimHost' });
await wait();
assert.match(ben.errors.at(-1), /few seconds/);
console.log('waiting out the Host takeover delay');
await wait(15500);
ben.send({ type: 'claimHost' });
await wait();
assert.equal(ben.last.me.host, true);

// The Host who made the room comes back to their own seat, as a player.
const back = await phone({ type: 'hello', join: 'Asha', hostKey });
await wait();
assert.equal(back.me.playerId, host.me.playerId);
assert.equal(back.last.me.host, false);

// The new Host removes Dee; Dee's phone is told and forgets the room.
ben.send({ type: 'kick', id: dee.me.playerId });
await wait();
assert.ok(dee.fatal?.clear);
assert.equal(ben.last.lobby.players.length, 3);

console.log('bluff dice room e2e ok', code);
for (const p of [back, ben, cal, dee]) p.ws.close();
