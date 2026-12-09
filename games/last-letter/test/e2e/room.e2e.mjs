// Plays a Last Letter room over real WebSockets against `npx wrangler dev` (BASE defaults to http://localhost:8787).
// Three phones and a late joiner: start, a word that fits, a word out of turn, a wrong letter, a word already
// said, a challenge, Time's up after the clock runs out, a phone that drops and rejoins, and the end of the game.
// Not part of `npm test`: it needs the dev server running.
import assert from 'node:assert/strict';

const BASE = process.env.BASE || 'http://localhost:8787';
const wait = (ms = 200) => new Promise((r) => setTimeout(r, ms));

const { code, hostKey } = await (await fetch(`${BASE}/api/create`, { method: 'POST' })).json();
assert.match(code, /^[A-HJ-NP-Z]{6}$/);
assert.equal((await fetch(`${BASE}/no-such-page`)).status, 404);
assert.equal((await fetch(`${BASE}/`)).status, 200);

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

const asha = await phone({ type: 'hello', join: 'Asha', hostKey });
const ben = await phone({ type: 'hello', join: 'Ben' });
let cal = await phone({ type: 'hello', join: 'Cal' });
await wait();
assert.equal(asha.last.lobby.players.length, 3);

ben.send({ type: 'settings', settings: { timer: 10 } });
await wait();
assert.match(ben.errors.at(-1), /Only the Host/);
asha.send({ type: 'settings', settings: { category: 'Animals', timer: 7 } });
await wait();
assert.match(asha.errors.at(-1), /10, 15, 20 or 30/);
asha.send({ type: 'settings', settings: { category: 'Animals', timer: 10 } });
asha.send({ type: 'start' });
await wait();
let g = asha.last.game;
for (const p of [ben, cal]) assert.deepEqual(p.last.game, g);
assert.equal(g.category, 'Animals');
assert.equal(g.turnName, 'Asha');

// Ben can't play on Asha's turn; Asha's word must start with the letter.
ben.send({ type: 'word', word: `${g.letter}ob`, seq: g.seq });
await wait();
assert.match(ben.errors.at(-1), /Wait for your turn/);
const wrong = g.letter === 'A' ? 'Bob' : 'Aab';
asha.send({ type: 'word', word: wrong, seq: g.seq });
await wait();
assert.match(asha.errors.at(-1), /needs to start with/);
asha.send({ type: 'word', word: `${g.letter.toLowerCase()}ib`, seq: g.seq });
await wait();
g = ben.last.game;
assert.equal(g.letter, 'B');
assert.equal(g.turnName, 'Ben');
assert.equal(g.words.length, 1);

// Ben says a word; Asha's own word can't be said again later, and Cal challenges Ben's.
ben.send({ type: 'word', word: 'Bat', seq: g.seq });
await wait();
g = cal.last.game;
assert.equal(g.letter, 'T');
assert.equal(g.challenge.word, 'Bat');
assert.equal(ben.last.game.challenge, null); // not your own word
cal.send({ type: 'challenge', word: g.challenge.key });
await wait();
g = asha.last.game;
assert.equal(g.letter, 'B');
assert.equal(g.players.find((p) => p.name === 'Ben').lives, 2);
assert.equal(g.turnName, 'Cal');
assert.equal(g.last.type, 'challenged');

// The challenged word came off the list, so Cal may say it; then Ben can't say it again.
cal.send({ type: 'word', word: 'bat', seq: g.seq });
await wait();
g = asha.last.game;
assert.equal(g.turnName, 'Asha');
asha.send({ type: 'word', word: 'Tab', seq: g.seq });
await wait();
g = ben.last.game;
ben.send({ type: 'word', word: 'BAT', seq: g.seq });
await wait();
assert.match(ben.errors.at(-1), /already said/);

// A late joiner waits for the next game and can't challenge.
const dee = await phone({ type: 'hello', join: 'Dee' });
await wait();
assert.equal(dee.me.waiting, true);
assert.equal(dee.last.game.challenge, null);

// Cal's phone drops and comes back with its token, seeing the same game.
const token = cal.me;
cal.ws.close();
await wait(300);
cal = await phone({ type: 'hello', playerId: token.playerId, token: token.token });
cal.me = token;
await wait();
assert.equal(cal.last.game.seq, ben.last.game.seq);

// Time's up: too early is refused; after the clock runs out, two phones reporting it cost one life.
g = ben.last.game;
cal.send({ type: 'timeout', seq: g.seq });
await wait();
assert.match(cal.errors.at(-1), /still time/);
console.log('waiting out a 10 second turn');
await wait(10300);
cal.send({ type: 'timeout', seq: g.seq });
asha.send({ type: 'timeout', seq: g.seq });
await wait();
g = asha.last.game;
assert.equal(g.players.find((p) => p.name === 'Ben').lives, 1);
assert.equal(g.last.type, 'timeout');
assert.equal(g.turnName, 'Cal');

// Ben and Cal pass until they are out; Asha keeps finding words and wins.
const passUntilOver = async () => {
  for (let i = 0; i < 12 && asha.last.game.status === 'playing'; i++) {
    const s = asha.last.game;
    const who = { Asha: asha, Ben: ben, Cal: cal }[s.turnName];
    if (s.turnName === 'Asha') who.send({ type: 'word', word: `${s.letter}${String.fromCharCode(66 + i)}${String.fromCharCode(67 + i)}a`, seq: s.seq });
    else who.send({ type: 'pass', seq: s.seq });
    await wait();
  }
};
await passUntilOver();
g = dee.last.game;
assert.equal(g.status, 'over');
assert.equal(g.winner, 'Asha');
assert.equal(asha.last.lobby.players.find((p) => p.name === 'Asha').score, 1);

// Play again: Dee is in this time.
asha.send({ type: 'start' });
await wait();
assert.equal(dee.last.game.players.length, 4);
assert.equal(dee.last.me.waiting, false);

console.log('last letter room e2e ok', code);
for (const p of [asha, ben, cal, dee]) p.ws.close();
