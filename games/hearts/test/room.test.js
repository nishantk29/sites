// Hearts on everyone's own phone: the real engine and computers behind the shared seats room, played by simulated phones.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { room } from '../public/js/room.js';
import { toLocal, toSeats, predict } from '../public/js/online.js';
import { legalPlays } from '../public/js/engine.js';
import { createRng } from '../public/js/card-table/cards.js';
import { makeTable } from '../../../packages/rooms/test/seats-sim.mjs';

const CARD = /^(?:[2-9]|10|[JQKA])[CDHS]$/;
// Every card id anywhere in a message.
function cardsIn(x, out = new Set()) {
  if (typeof x === 'string') { if (CARD.test(x)) out.add(x); } else if (x && typeof x === 'object') for (const v of Object.values(x)) cardsIn(v, out);
  return out;
}

// Check every message a phone has been sent since the last look: no seed, and no card this seat has no business seeing.
// Allowed: its own hand, what it passed and was passed, and cards already on the table (this trick and the last one).
function assertPrivate(table, phone) {
  for (const m of phone.ws.inbox.slice(phone.read || 0)) {
    const raw = JSON.stringify(m);
    assert.doesNotMatch(raw, /"seed"|"hands"|"passes"|"queued"|"log"/, 'no engine internals leave the server');
    if (m.type !== 'state' || !m.game) continue;
    const t = m.game.table;
    const mine = [...t.hand.map((c) => c.id), ...(t.passed || []), ...(t.received || []).map((c) => c.id), ...(m.game.mine?.ids || [])];
    const open = [...t.trick, ...(t.lastTrick?.plays || [])].map((p) => p.card.id);
    const ok = new Set([...mine, ...open]);
    for (const id of cardsIn(m)) assert.ok(ok.has(id), `${phone.name} was sent ${id}: ${raw.slice(0, 400)}`);
    assert.equal(t.hand.length <= 13, true);
  }
  // The newest message must match the server's own hands: this seat's cards, and none that are in another hand.
  const v = phone.view;
  if (v?.game && v.game.seat !== null && v.game.n === table.room.game.n) {
    const s = table.room.game.s;
    assert.deepEqual(v.game.table.hand.map((c) => c.id).sort(), s.hands[v.game.seat].map((c) => c.id).sort());
    const sent = cardsIn(v);
    // A card I passed that now sits in someone's hand is one I know about; every other card in another hand is a leak.
    const known = new Set([...(v.game.table.passed || [])]);
    s.hands.forEach((hand, seat) => { if (seat !== v.game.seat) for (const c of hand) assert.ok(!sent.has(c.id) || known.has(c.id), `${phone.name} can see ${c.id} in seat ${seat}`); });
  }
  phone.read = phone.ws.inbox.length;
}

// What a person's phone would do now, worked out only from what it was sent (through the same code the page uses).
async function takeTurn(phone, rng) {
  const v = phone.view;
  if (v?.phase !== 'play' || !v.game || v.game.seat === null || !v.game.waiting.includes(v.game.seat)) return false;
  const g = toLocal(v.game);
  let move;
  if (g.phase === 'round-over') move = { type: 'ready' };
  else if (g.phase === 'pass') move = { type: 'passCards', ids: g.hands[0].slice().sort(() => rng() - 0.5).slice(0, 3).map((c) => c.id) };
  else { const legal = legalPlays({ ...g, turn: 0 }, 0); move = { type: 'play', id: legal[Math.floor(rng() * legal.length)].id }; }
  await phone.say({ step: v.game.step, ...move });
  return true;
}

const LAST = (phone) => phone.view.game.table;

async function open(names, level = 'easy') {
  const t = await makeTable(room);
  const phones = [];
  for (const [i, n] of names.entries()) phones.push(await t.phone(n, i ? {} : { hostKey: 'key' }).connect());
  await phones[0].say({ type: 'settings', settings: { level } });
  await phones[0].say({ type: 'start' });
  return { t, phones };
}

test('each seat gets its own thirteen cards and nothing about anyone else’s', async () => {
  const { t, phones } = await open(['Ana', 'Ben', 'Cat', 'Dan']);
  try {
    const all = phones.map((p) => LAST(p).hand.map((c) => c.id));
    assert.equal(new Set(all.flat()).size, 52);
    for (const p of phones) assertPrivate(t, p);
    // A pass is told only to the two people it concerns.
    const rng = createRng('pass');
    await takeTurn(phones[0], rng);
    for (const p of phones) assertPrivate(t, p);
    assert.equal(phones[1].view.game.mine, null);
    assert.ok(!phones[1].view.game.waiting.includes(0));
    for (const p of phones.slice(1)) await takeTurn(p, rng);
    assert.equal(LAST(phones[1]).phase, 'play');
    assert.equal(LAST(phones[1]).received.length, 3);
    for (const p of phones) assertPrivate(t, p);
  } finally { t.done(); }
});

test('someone who is not in the room gets no table at all', async () => {
  const { t, phones } = await open(['Ana']);
  try {
    const late = t.phone('x');
    await late.connect().catch(() => {});
    const stranger = t.phone('Eve');
    await stranger.connect();
    assertPrivate(t, stranger);
    assert.ok(phones[0].view.game);
  } finally { t.done(); }
});

test('the server refuses cards you may not play, and says why', async () => {
  const { t, phones } = await open(['Ana', 'Ben', 'Cat', 'Dan']);
  try {
    const rng = createRng('rules');
    const s0 = phones[0].view.game.step;
    await phones[0].say({ type: 'passCards', step: s0, ids: phones[1].view.game.table.hand.slice(0, 3).map((c) => c.id) });
    assert.match(phones[0].last('error').error, /only pass cards from your hand/);
    for (const p of phones) await takeTurn(p, rng);
    const seat = t.room.game.s.turn;
    const lead = phones[seat], other = phones[(seat + 1) % 4];
    const before = structuredClone(t.room.game);
    await other.say({ type: 'play', step: other.view.game.step, id: LAST(other).hand[0].id });
    assert.match(other.last('error').error, /not your turn/);
    await lead.say({ type: 'play', step: lead.view.game.step, id: LAST(lead).hand.find((c) => c.id !== '2C').id });
    assert.match(lead.last('error').error, /2 of clubs leads/);
    await lead.say({ type: 'play', step: lead.view.game.step, id: { $gt: '' } });
    await lead.say({ type: 'nextRound', step: lead.view.game.step });
    await lead.say({ type: 'play', step: lead.view.game.step, id: 'QS', seat: 0, by: 'p1' });
    assert.deepEqual(t.room.game, before, 'none of that moved the game');
    const play = { type: 'play', step: lead.view.game.step, id: '2C' };
    await lead.say(play);
    const after = structuredClone(t.room.game);
    await lead.say(play);
    assert.deepEqual(t.room.game, after, 'the same card sent twice counts once');
  } finally { t.done(); }
});

test('the table is turned so you are always in seat 0, and a tapped card moves before the server answers', async () => {
  const { t, phones } = await open(['Ana', 'Ben']);
  try {
    const ben = phones[1].view;
    assert.deepEqual(toSeats(ben.game, ben.lobby.players).names, ['You', 'Ada', 'Bo', 'Ana']);
    assert.deepEqual(toSeats(ben.game, ben.lobby.players).tags, ['', 'computer', 'computer', '']);
    const rng = createRng('turned');
    for (const p of phones) await takeTurn(p, rng);
    for (let i = 0; i < 200 && !(LAST(phones[1]).phase === 'play' && phones[1].view.game.waiting.includes(1)); i += 1) { await t.wait(1500, phones); await takeTurn(phones[0], rng); }
    const g = toLocal(phones[1].view.game);
    assert.equal(g.turn, 0);
    const id = legalPlays(g, 0)[0].id;
    const guess = predict(g, { type: 'play', id });
    await phones[1].say({ type: 'play', step: phones[1].view.game.step, id });
    const real = toLocal(phones[1].view.game);
    assert.deepEqual(guess.hands[0], real.hands[0]);
    const onTable = real.trick.length ? real.trick : real.lastTrick.plays;
    assert.deepEqual(guess.trick, onTable);
  } finally { t.done(); }
});

// Whole games with people coming, going and reloading at random. The clock is simulated, so a game takes well under a second.
test('seeded full games over flaky connections all finish with valid scores, and nobody ever sees a card they should not', { timeout: 240000 }, async (tt) => {
  const games = Number(process.env.ROOM_GAMES || 40);
  let drops = 0, joins = 0, hands = 0;
  for (let seed = 1; seed <= games; seed += 1) {
    const rng = createRng(`room-${seed}`);
    const crowd = 1 + Math.floor(rng() * 4);
    const { t, phones } = await open(['Ana', 'Ben', 'Cat', 'Dan'].slice(0, crowd));
    try {
      let steps = 0;
      while (t.room.game.s.phase !== 'game-over') {
        assert.ok(++steps < 20000, `game ${seed} got stuck in ${t.room.game.s.phase}, waiting for ${phones[0].view?.game?.waiting}`);
        for (const p of phones) {
          if (!p.on) { if (rng() < 0.2) { await p.connect(); p.read = 0; } continue; }
          if (rng() < 0.012 && phones.filter((x) => x.on).length > 1) { drops += 1; await p.drop({ clean: rng() < 0.6 }); continue; }
          if (rng() < 0.01) { await p.drop(); await p.connect(); p.read = 0; } // a reload
          if (rng() < 0.7) await takeTurn(p, rng);
          if (p.on && rng() < 0.05) await p.say({ type: 'play', step: 'turn:3', id: 'QS' }); // an old tap arriving late
        }
        if (phones.length < 4 && rng() < 0.004) { joins += 1; phones.push(await t.phone(`Late ${phones.length}`).connect()); }
        for (const p of phones) if (p.on) assertPrivate(t, p);
        if (rng() < 0.05) await t.hibernate();
        await t.wait(400 + rng() * 2500, phones);
      }
      const s = t.room.game.s;
      hands += s.round;
      assert.ok(Math.max(...s.scores) >= 100, `game ${seed}: someone reached 100`);
      assert.equal(s.winner, s.scores.indexOf(Math.min(...s.scores)));
      assert.equal(s.scores.reduce((a, b) => a + b, 0) % 26, 0, `game ${seed}: every hand adds 26 or 78`);
      const here = phones.filter((p) => p.on);
      for (const p of here) assert.equal(p.view.over, true);
      // The same people play again.
      const host = here.find((p) => p.view.me.host);
      if (host) { await host.say({ type: 'start' }); assert.equal(t.room.game.s.round, 1); assert.deepEqual(t.room.game.s.scores, [0, 0, 0, 0]); }
    } finally { t.done(); }
  }
  tt.diagnostic(`${games} games, ${hands} hands, ${drops} drops, ${joins} late joins`);
  assert.ok(drops > 20 && joins > 0, 'the games really were interrupted');
});

test('a whole game with nobody tapping: computers finish it at every level', async () => {
  for (const level of ['medium', 'hard']) {
    const { t, phones } = await open(['Ana'], level);
    try {
      const rng = createRng(level);
      for (let i = 0; i < 120 && t.room.game.s.phase !== 'round-over'; i += 1) { await takeTurn(phones[0], rng); await t.wait(1500, phones); }
      assert.equal(t.room.game.s.phase, 'round-over', level);
      assertPrivate(t, phones[0]);
    } finally { t.done(); }
  }
});

test('the solo game loads none of the room code until it is asked for', () => {
  const src = readFileSync('public/js/app.js', 'utf8');
  assert.doesNotMatch(src, /^import .*(online|rooms)/m);
  assert.match(src, /await import\('\.\/online\.js'\)/);
  assert.doesNotMatch(readFileSync('public/index.html', 'utf8'), /rooms/);
  assert.doesNotMatch(readFileSync('public/sw.js', 'utf8').split('];')[0], /\/rooms\/|online\.js|room\.js/, 'the offline install is not bigger');
});

test('only Hearts’ own Worker config changed shape: one Durable Object, its own route', () => {
  const cfg = readFileSync('wrangler.jsonc', 'utf8');
  assert.match(cfg, /"name": "hearts"/);
  assert.match(cfg, /"pattern": "hearts\.hatethespurs\.com"/);
  assert.match(cfg, /"new_sqlite_classes": \["Room"\]/);
});
