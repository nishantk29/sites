// Plays a Table Questions room over real WebSockets against `npx wrangler dev` (BASE defaults to http://localhost:8787).
// Four phones: join, start, the same card everywhere, two phones tapping Next at once, a late joiner who sits
// straight down, a phone that drops and rejoins, and the Host leaving so someone else takes over.
// Not part of `npm test`: it needs the dev server running.
import assert from 'node:assert/strict';

const BASE = process.env.BASE || 'http://localhost:8787';
const wait = (ms = 200) => new Promise((r) => setTimeout(r, ms));

const { code, hostKey } = await (await fetch(`${BASE}/api/create`, { method: 'POST' })).json();
assert.match(code, /^[A-HJ-NP-Z]{6}$/);
assert.deepEqual(await (await fetch(`${BASE}/api/room/${code}`)).json(), { exists: true });
assert.equal((await fetch(`${BASE}/no-such-page`)).status, 404);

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
let cal = await phone({ type: 'hello', join: 'Cal' });
await wait();
assert.equal(host.last.lobby.players.length, 3);

host.send({ type: 'settings', settings: { crowd: 'friends', level: 'silly' } });
ben.send({ type: 'start' });
await wait();
assert.match(ben.errors.at(-1), /Only the Host/);
host.send({ type: 'start' });
await wait();
for (const p of [host, ben, cal]) assert.deepEqual(p.last.game, host.last.game);
assert.equal(host.last.game.level, 'silly');
assert.equal(host.last.game.crowd, 'friends');

// Ben and Cal both tap Next on the same card: the table moves one card, not two.
const first = host.last.game.card.id;
ben.send({ type: 'next', card: first });
cal.send({ type: 'next', card: first });
await wait();
assert.notEqual(host.last.game.card.id, first);
assert.equal(host.last.game.turn, 1);

// A late joiner sits straight down and sees the same card.
const dee = await phone({ type: 'hello', join: 'Dee' });
await wait();
assert.equal(dee.me.waiting, false);
assert.equal(dee.last.game.card.id, host.last.game.card.id);
dee.send({ type: 'pick' });
await wait();
assert.ok(['Asha', 'Ben', 'Cal', 'Dee'].includes(host.last.game.picked.name));

// Only the Host changes the level.
ben.send({ type: 'level', level: 'deeper' });
await wait();
assert.match(ben.errors.at(-1), /Only the Host/);
host.send({ type: 'level', level: 'deeper' });
await wait();
assert.equal(dee.last.game.level, 'deeper');

// Cal's phone drops and comes back with its token.
const token = cal.me;
cal.ws.close();
await wait(300);
assert.equal(host.last.lobby.players.find((p) => p.name === 'Cal').connected, false);
cal = await phone({ type: 'hello', playerId: token.playerId, token: token.token });
cal.me = token;
await wait();
assert.equal(cal.last.game.card.id, host.last.game.card.id);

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
ben.send({ type: 'level', level: 'mix' });
await wait();
assert.equal(cal.last.game.level, 'mix');

// The new Host removes Dee mid-game; Dee's phone is told and forgets the room.
ben.send({ type: 'kick', id: dee.me.playerId });
await wait();
assert.ok(dee.fatal?.clear);
assert.equal(ben.last.game.players.length, 3);

console.log('table questions room e2e ok', code);
for (const p of [ben, cal, dee]) p.ws.close();
