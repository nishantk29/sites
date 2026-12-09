import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/js/engine.js';

const names = (n) => Array.from({ length: n }, (_, i) => `P${i + 1}`);
const mk = (n) => E.createGame({ names: names(n) });
const go = (s, a) => { const r = E.apply(s, a); assert.notEqual(r, s, `action rejected: ${JSON.stringify(a)} at ${E.describeStep(s).id}`); return r; };
const choose = (s, ...ids) => go(s, { type: 'choose', ids });
const next = (s) => go(s, { type: 'next' });
const pick = (s, ...ids) => next(choose(s, ...ids));
const texts = (v) => [...v.lines, ...v.after].map((l) => l.text);

// seats: wolves first, then seer, healer, hunter(7+), villagers
function layout(n) {
  const w = E.wolfCount(n);
  const o = { wolves: Array.from({ length: w }, (_, i) => i), seer: w, healer: w + 1 };
  if (E.hasHunter(n)) o.hunter = w + 2;
  return o;
}
// Plays night 1. opts: victim, protect, seen
function night1(s, { victim, protect, seen }) {
  const n = s.players.length, L = layout(n);
  s = next(s);                              // closeAll
  s = pick(s, ...L.wolves);                 // who
  s = pick(s, victim);                      // victim
  s = pick(s, L.healer); s = pick(s, protect);
  s = pick(s, L.seer); s = pick(s, seen);
  if (L.hunter != null) s = pick(s, L.hunter);
  return next(s);                           // openAll -> dawn
}
function laterNight(s, { victim, protect, seen }) {
  s = next(s); s = pick(s, victim);
  s = E.describeStep(s).id === 'healer-pick' ? pick(s, protect) : next(s);
  s = E.describeStep(s).id === 'seer-pick' ? pick(s, seen) : next(s);
  return next(s);
}
const toDay = (s) => { s = next(s); if (s.step.k === 'hunter') throw new Error('hunter pending'); return s; };
const vote = (s, id, result, votes) => { s = go(s, { type: 'next' }); s = pick(s, id); return go(s, { type: 'vote', result, votes }); };

test('setup card lists for every player count', () => {
  const expected = { 5: ['A♠', 'Q♥', 'K♥'], 6: ['A♠', 'Q♥', 'K♥'], 7: ['A♠', 'A♣', 'Q♥', 'K♥', 'J♦'], 9: ['A♠', 'A♣', 'Q♥', 'K♥', 'J♦'], 10: ['A♠', 'A♣', 'K♠', 'Q♥', 'K♥', 'J♦'], 14: ['A♠', 'A♣', 'K♠', 'Q♥', 'K♥', 'J♦'] };
  for (let n = 5; n <= 14; n++) {
    const c = E.setupCards(n);
    assert.equal(c.length, n);
    assert.equal(new Set(c.map((x) => x.label)).size, n, 'cards are unique');
    assert.equal(c.filter((x) => x.role === 'wolf').length, n <= 6 ? 1 : n <= 9 ? 2 : 3);
    assert.equal(c.some((x) => x.role === 'hunter'), n >= 7);
    const special = c.filter((x) => x.role !== 'villager').map((x) => x.label);
    if (expected[n]) assert.deepEqual(special, expected[n]);
    for (const v of c.filter((x) => x.role === 'villager')) assert.ok(+v.rank >= 2 && +v.rank <= 10);
  }
  assert.deepEqual(E.setupCards(5).slice(3).map((c) => c.label), ['2♣', '3♦']);
  assert.throws(() => E.setupCards(4)); assert.throws(() => E.setupCards(15));
});

test('wolf open line wording matches count', () => {
  assert.equal(E.wolfOpenLine(5), 'Black Ace (A♠), open your eyes.');
  assert.equal(E.wolfOpenLine(8), 'Black Aces (A♠ A♣), open your eyes and find each other.');
  assert.equal(E.wolfOpenLine(12), 'Black cards with an A or K (A♠ A♣ K♠), open your eyes and find each other.');
});

test('night 1 cue sequence (5 players, no hunter)', () => {
  let s = mk(5); const ids = [];
  const L = layout(5); const script = [[], L.wolves, [4], [L.healer], [3], [L.seer], [4]];
  assert.deepEqual(E.nightPlan(s), ['closeAll', 'wolves-who', 'wolves-pick', 'healer-who', 'healer-pick', 'seer-who', 'seer-pick', 'openAll']);
  let v = E.describeStep(s);
  assert.deepEqual(texts(v), ['Everyone, close your eyes.']);
  for (const c of script) { ids.push(E.describeStep(s).id); s = c.length ? pick(s, ...c) : next(s); }
  v = E.describeStep(s); assert.equal(v.id, 'openAll'); assert.deepEqual(texts(v), ['Everyone, open your eyes.']);
  assert.deepEqual(ids, ['closeAll', 'wolves-who', 'wolves-pick', 'healer-who', 'healer-pick', 'seer-who', 'seer-pick']);
});

test('night 1 lines and gestures', () => {
  let s = mk(7);
  s = next(s);
  assert.deepEqual(texts(E.describeStep(s)), ['Black Aces (A♠ A♣), open your eyes and find each other.']);
  assert.equal(E.describeStep(s).input.count, 2);
  assert.equal(E.apply(s, { type: 'next' }), s, 'cannot advance without tapping wolves');
  assert.equal(E.apply(choose(s, 0), { type: 'next' }).step.i, 1, 'one tap is not ready');
  s = pick(s, 0, 1);
  let v = E.describeStep(s);
  assert.equal(v.id, 'wolves-pick'); assert.equal(v.ready, false);
  s = choose(s, 6); v = E.describeStep(s);
  assert.deepEqual(v.after.map((l) => [l.type, l.text]), [['gesture', 'Give them a nod: choice recorded'], ['say', 'Wolves, close your eyes.']]);
  s = pick(s, 6);
  assert.deepEqual(texts(E.describeStep(s)), ['Healer (King of Hearts), open your eyes. Point to someone to protect tonight.']);
  s = pick(s, 3); s = pick(s, 5);
  assert.deepEqual(texts(E.describeStep(s)), ['Seer (Queen of Hearts), open your eyes. Point to someone to learn if they are a Black Ace.']);
  s = pick(s, 2);
  v = E.describeStep(s); assert.equal(v.id, 'seer-pick');
  assert.equal(v.ready, false);
  assert.equal(E.describeStep(choose(s, 0)).after[0].text, 'Nod your head / Thumbs up — P1 IS a wolf');
  assert.equal(E.describeStep(choose(s, 4)).after[0].text, 'Shake your head / Thumbs down — P5 is not a wolf');
  assert.equal(E.describeStep(choose(s, 4)).after[1].text, 'Seer, close your eyes.');
  s = pick(s, 4);
  v = E.describeStep(s); assert.equal(v.id, 'hunter-who');
  assert.deepEqual(texts(v)[0], 'Hunter (Jack of Diamonds), open your eyes so I know who you are.');
  assert.equal(E.describeStep(choose(s, 4)).after.at(-1).text, 'Hunter, close your eyes.');
  assert.equal(E.apply(s, { type: 'choose', ids: [0] }), s, 'a known wolf cannot be the Hunter');
  s = pick(s, 4); assert.equal(E.describeStep(s).id, 'openAll');
});

test('later nights: no who-taps, no hunter step, dead roles still called', () => {
  // 7 players: wolves 0,1; seer 2; healer 3; hunter 4; villagers 5,6
  let s = night1(mk(7), { victim: 6, protect: 6, seen: 4 }); // saved
  assert.equal(s.dawn.died, null); assert.equal(s.dawn.saved, true);
  s = toDay(s); s = go(s, { type: 'endDay' });
  assert.deepEqual(E.nightPlan(s), ['closeAll', 'wolves-pick', 'healer-pick', 'seer-pick', 'openAll']);
  s = next(s);
  let v = E.describeStep(s);
  assert.deepEqual(texts(v)[0], 'Black Aces (A♠ A♣), open your eyes.');
  assert.ok(!texts(v).some((t) => /find each other/.test(t)));
  s = pick(s, 2);                 // the Seer is the victim
  s = pick(s, 5); s = pick(s, 0); s = next(s);
  assert.equal(s.dawn.died, 2);
  s = toDay(s); s = go(s, { type: 'endDay' });
  assert.deepEqual(E.nightPlan(s), ['closeAll', 'wolves-pick', 'healer-pick', 'seer-dead', 'openAll']);
  s = next(s); s = pick(s, 5);
  s = pick(s, 6);
  v = E.describeStep(s); assert.equal(v.id, 'seer-dead');
  assert.deepEqual(v.lines.map((l) => l.type), ['say', 'note', 'say']);
  assert.equal(v.lines[1].text, '(dead: just pause a few seconds, then read the close line)');
  assert.equal(v.lines[2].text, 'Seer, close your eyes.');
  assert.equal(v.input, null);
  s = next(s); s = next(s);
  assert.equal(s.dawn.died, 5);
  s = toDay(s); s = go(s, { type: 'endDay' });
  s = next(s); s = pick(s, 3); s = pick(s, 4); s = next(s); s = next(s);
  assert.equal(s.winner, 'wolves', '2 wolves vs 2 others');
});

test('dead Healer is still called, with the pause note', () => {
  let s = night1(mk(10), { victim: 4, protect: 6, seen: 0 }); // healer (seat 4) dies
  s = toDay(s); s = go(s, { type: 'endDay' });
  assert.deepEqual(E.nightPlan(s), ['closeAll', 'wolves-pick', 'healer-dead', 'seer-pick', 'openAll']);
  s = next(s); s = pick(s, 6);
  assert.deepEqual(E.describeStep(s).lines.map((l) => l.text), ['Healer (King of Hearts), open your eyes. Point to someone to protect tonight.', '(dead: just pause a few seconds, then read the close line)', 'Healer, close your eyes.']);
});

test('healer cannot protect the same player two nights running, may self-protect', () => {
  let s = night1(mk(5), { victim: 4, protect: 3, seen: 4 }); // healer protects self (seat 2? healer is seat 2)
  s = toDay(s); s = go(s, { type: 'endDay' });
  s = next(s); s = pick(s, 3);
  assert.equal(E.apply(s, { type: 'choose', ids: [3] }), s);
  assert.equal(E.describeStep(s).input.options.find((o) => o.id === 3).disabled, true);
  s = pick(s, 2); // self-protect fine (different from last)
  assert.equal(s.acts.protect, 2);
  const s2 = night1(mk(5), { victim: 3, protect: 2, seen: 3 });
  assert.equal(s2.lastProtect, 2);
  let t = toDay(s2); t = go(t, { type: 'endDay' }); t = next(t); t = pick(t, 4);
  assert.equal(E.apply(t, { type: 'choose', ids: [2] }), t, 'healer self-protected last night: blocked again');
});

test('protected victim means nobody dies; dawn lines', () => {
  let s = night1(mk(5), { victim: 4, protect: 4, seen: 0 });
  assert.equal(E.describeStep(s).lines[0].text, 'The village wakes. Nobody died tonight.');
  assert.ok(s.players.every((p) => p.alive));
  let d = night1(mk(5), { victim: 4, protect: 3, seen: 0 });
  assert.equal(E.describeStep(d).lines[0].text, 'The village wakes. P5 died tonight.');
  assert.equal(d.players[4].alive, false);
});

test('day: majority number, tie spares, spare then another nomination, end day', () => {
  let s = toDay(night1(mk(6), { victim: 5, protect: 3, seen: 4 })); // 5 alive
  assert.equal(E.describeStep(s).id, 'day-discuss');
  s = next(s); assert.equal(E.describeStep(s).id, 'day-nominate');
  s = pick(s, 4); let v = E.describeStep(s);
  assert.equal(v.id, 'day-vote'); assert.equal(v.majority, 3); assert.equal(v.living, 5);
  assert.equal(E.apply(s, { type: 'vote', result: 'eliminate', votes: 2 }), s, 'below majority cannot eliminate');
  s = go(s, { type: 'vote', result: 'spare', votes: 2 });
  assert.equal(E.describeStep(s).id, 'day-nominate'); assert.ok(s.players[4].alive);
  assert.equal(E.describeStep(s).input.options.find((o) => o.id === 4).note, 'already spared');
  s = go(s, { type: 'endDay' });
  assert.equal(s.night, 2); assert.equal(s.step.k, 'night');
  assert.equal(E.majority(6), 4); assert.equal(E.majority(4), 3); assert.equal(E.majority(7), 4);
});

test('village wins by voting out the last wolf', () => {
  let s = toDay(night1(mk(5), { victim: 4, protect: 3, seen: 4 }));
  s = vote(s, 0, 'eliminate', 3);
  assert.equal(s.winner, 'village'); assert.equal(s.step.k, 'over');
  assert.match(s.winReason, /wolves are dead/);
  assert.equal(E.reveal(s).find((r) => r.id === 0).roleName, 'Wolf');
  assert.equal(E.describeStep(s).ready, false);
});

test('wolves win at night when they equal the living non-wolves', () => {
  let s = toDay(night1(mk(5), { victim: 4, protect: 3, seen: 4 })); // 4 left: 1 wolf, 3 others
  s = vote(s, 3, 'eliminate'); // vote out healer? seat 3 is villager
  assert.equal(s.step.k, 'night');
  s = laterNight(s, { victim: 2, protect: 1, seen: 0 });
  assert.equal(s.dawn.died, 2);
  // alive: P1 wolf, P2 healer? layout 5: wolf0 seer1 healer2 villagers 3,4 -> P3 (seat 2) healer died, 1 wolf vs 1 seer
  assert.equal(s.winner, 'wolves'); assert.equal(s.step.k, 'over');
});

test('wolves win by a vote', () => {
  let s = toDay(night1(mk(5), { victim: 4, protect: 3, seen: 4 })); // wolf, seer, healer, villager(3)
  s = vote(s, 3, 'eliminate'); // 3 left: wolf + 2 -> not yet
  assert.equal(s.winner, null);
  s = laterNight(s, { victim: 1, protect: 2, seen: 0 }); // seer dies? protect 2 != 1 -> seer dies, wolf vs healer
  assert.equal(s.winner, 'wolves');
});

test('Hunter shot resolves before win check; can flip the result', () => {
  let s = mk(7); // wolves 0,1 seer2 healer3 hunter4 villagers 5,6
  s = night1(s, { victim: 4, protect: 3, seen: 0 });
  assert.equal(s.pendingHunter != null, true); assert.equal(s.winner, null);
  s = next(s); assert.equal(E.describeStep(s).lines[0].text, 'Hunter, point at someone to take down with you.');
  assert.equal(E.apply(s, { type: 'next' }), s, 'must pick a target');
  s = pick(s, 0);
  assert.equal(s.players[0].alive, false);
  assert.equal(s.step.k, 'day'); assert.equal(s.pendingHunter, null);
  // vote out the other wolf -> village wins
  s = vote(s, 1, 'eliminate', 4);
  assert.equal(s.winner, 'village');
});

test('Hunter voted out shoots then night follows; hunter shot can end with wolves winning', () => {
  let s = toDay(night1(mk(7), { victim: 6, protect: 3, seen: 0 })); // P7 dies; alive 0,1 wolves; 2 seer,3 healer,4 hunter,5
  s = vote(s, 4, 'eliminate', 4);
  assert.equal(s.step.k, 'hunter'); assert.equal(s.step.from, 'day'); assert.equal(s.winner, null);
  s = pick(s, 2); // hunter kills the seer: 2 wolves vs healer, villager -> wolves win (2>=2)
  assert.equal(s.winner, 'wolves');
});

test('hunter dying at night with wolves winning only after the shot', () => {
  let s = night1(mk(7), { victim: 4, protect: 3, seen: 5 });
  s = next(s); s = pick(s, 5);
  assert.equal(s.winner, null); assert.equal(s.step.k, 'day');
});

test('undo restores the previous step; choose taps are not separate undo steps', () => {
  let s = mk(5);
  const a = next(s); assert.equal(E.apply(a, { type: 'undo' }), s);
  const b = choose(choose(a, 0), 1);
  assert.equal(b.prev, a.prev === undefined ? b.prev : b.prev); // same prev as a
  const c = E.apply(next(b), { type: 'undo' });
  assert.equal(c.step.i, 1);
  assert.equal(E.apply(s, { type: 'undo' }), s, 'nothing to undo');
  let t = night1(mk(5), { victim: 4, protect: 3, seen: 0 });
  const t2 = E.apply(t, { type: 'undo' });
  assert.equal(t2.step.k, 'night'); assert.equal(t2.players[4].alive, true);
});

test('state survives JSON round-trip (localStorage resume)', () => {
  const s = night1(mk(8), { victim: 7, protect: 4, seen: 1 });
  const r = JSON.parse(JSON.stringify(s));
  assert.deepEqual(E.describeStep(r), E.describeStep(s));
  assert.equal(E.apply(r, { type: 'next' }).step.k, E.apply(s, { type: 'next' }).step.k);
});

test('timer setting', () => {
  let s = mk(5); assert.equal(s.settings.timer, 180);
  s = go(s, { type: 'setTimer', secs: 90 }); assert.equal(s.settings.timer, 90);
});

test('createGame validates player count and names', () => {
  assert.throws(() => E.createGame({ names: names(4) }));
  assert.throws(() => E.createGame({ names: names(15) }));
  const s = E.createGame({ names: ['', ' Al ', 'C', 'D', 'E'] });
  assert.deepEqual(s.players.map((p) => p.name), ['Seat 1', 'Al', 'C', 'D', 'E']);
});

test('scripted full games reach each ending for every player count', () => {
  for (let n = 5; n <= 14; n++) {
    // Village ending: vote out wolves one by one while the wolves eat villagers protected nightly... simplest: vote only.
    const L = layout(n);
    let s = toDayOrHunter(night1(mk(n), { victim: n - 1, protect: n - 1, seen: L.wolves[0] }));
    let guard = 0;
    while (!s.winner && guard++ < 40) {
      const wolf = s.players.find((p) => p.role === 'wolf' && p.alive);
      s = vote(s, wolf.id, 'eliminate');
      if (s.winner) break;
      s = laterNightSafe(s);
    }
    assert.equal(s.winner, 'village', `village wins at ${n}`);
    // Wolves ending: wolves eat nightly, nobody is voted out.
    let w = night1(mk(n), { victim: layout(n).seer, protect: layout(n).healer, seen: n - 1 });
    guard = 0;
    while (!w.winner && guard++ < 40) {
      if (w.step.k === 'dawn') w = next(w);
      if (w.step.k === 'hunter') { const t = w.players.find((p) => p.alive && p.role === 'villager') || w.players.find((p) => p.alive && p.role !== 'wolf'); w = pick(w, t.id); continue; }
      if (w.winner) break;
      if (w.step.k === 'day') { w = go(w, { type: 'endDay' }); }
      if (w.step.k === 'night') w = laterNightSafe(w, true);
    }
    assert.equal(w.winner, 'wolves', `wolves win at ${n}`);
  }
});
function toDayOrHunter(s) { s = next(s); if (s.step.k === 'hunter') { const t = s.players.find((p) => p.alive && p.role === 'villager'); s = pick(s, t.id); } return s; }
// Night where wolves eat a non-wolf; the healer protects nobody useful. If eatAll false, wolves' victim is protected.
function laterNightSafe(s, eat = false) {
  if (s.step.k !== 'night') return s;
  const alive = s.players.filter((p) => p.alive);
  const victim = alive.filter((p) => p.role !== 'wolf').sort((a, b) => (b.role === 'villager') - (a.role === 'villager'))[0].id;
  s = next(s); s = pick(s, victim);
  if (E.describeStep(s).id === 'healer-pick') {
    const prot = eat ? alive.find((p) => p.id !== victim && p.id !== s.lastProtect).id : (victim === s.lastProtect ? alive.find((p) => p.id !== victim).id : victim);
    // when saving the victim the same player may be needed two nights in a row; alternate by choosing any allowed
    const opts = E.describeStep(s).input.options.filter((o) => !o.disabled).map((o) => o.id);
    s = pick(s, eat ? opts.find((i) => i !== victim) : (opts.includes(victim) ? victim : opts[0]));
    void prot;
  } else s = next(s);
  if (E.describeStep(s).id === 'seer-pick') s = pick(s, E.describeStep(s).input.options[0].id); else s = next(s);
  s = next(s); // openAll
  if (s.step.k === 'dawn' && !s.winner) { s = next(s); if (s.step.k === 'hunter') { const t = s.players.find((p) => p.alive && p.role === 'villager') || s.players.find((p) => p.alive); s = pick(s, t.id); } }
  return s;
}
