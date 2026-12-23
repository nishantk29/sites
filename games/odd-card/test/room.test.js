import test from 'node:test';
import assert from 'node:assert/strict';
import { newRoom, reduce, viewForPlayer, broadcastPlan, tallyVotes, endedNow, socketsToDrop } from '../public/js/room.js';
import * as E from '../public/js/engine.js';

const seeded = seed => () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
const must = r => { assert.ok(r.ok, r.error); return r; };
const act = (room, id, msg, rng) => reduce(room, { playerId: id }, msg, rng);

function lobby(n, seed = 1) {
  const rng = seeded(seed), room = newRoom('ABCDEF', 'hk'), ids = [];
  for (let i = 0; i < n; i++) ids.push(must(reduce(room, {}, { type: 'join', name: `P${i}`, hostKey: i === 0 ? 'hk' : undefined }, rng)).data.playerId);
  return { room, ids, host: ids[0], rng };
}
function started(n, mode = 'classic', seed = 1) {
  const t = lobby(n, seed);
  if (mode !== 'classic') must(act(t.room, t.host, { type: 'settings', mode }));
  must(act(t.room, t.host, { type: 'start' }, t.rng));
  return t;
}
const g = t => t.room.game, rd = t => g(t).round;
const oddIds = t => rd(t).spies.map(s => t.room.order[s]);
function toClues(t) {
  t.ids.forEach(id => must(act(t.room, id, { type: 'ready' })));
  must(act(t.room, t.host, { type: 'begin' }));
  assert.equal(t.room.phase, 'clues');
}
function toVote(t) {
  toClues(t);
  for (let i = 0; i < 2 * t.ids.length; i++) must(act(t.room, t.host, { type: 'clueDone' }));
  assert.equal(t.room.phase, 'vote');
}
// everyone votes for `target`; the target votes for `alt`
function voteAll(t, target, alt) { t.ids.forEach(id => must(act(t.room, id, { type: 'vote', id: id === target ? alt : target }))); }

test('create, join, duplicate names, host key and the 12-player cap', () => {
  const t = lobby(3);
  assert.deepEqual(t.room.players.map(p => p.host), [true, false, false]);
  assert.match(act(t.room, null, { type: 'join', name: ' p1 ' }).error, /already has that name/);
  assert.match(reduce(t.room, {}, { type: 'join', name: '   ' }).error, /name/);
  // A second join with the host key is the Host's phone coming back: it gets the Host seat, never a second Host.
  const again = must(reduce(t.room, {}, { type: 'join', name: 'Late', hostKey: 'hk' })).data;
  assert.equal(again.playerId, t.room.players[0].id, 'the Host seat back');
  assert.equal(t.room.players.filter(p => p.host).length, 1, 'only one host');
  must(reduce(t.room, {}, { type: 'join', name: 'Late' }));
  for (let i = 0; i < 8; i++) must(reduce(t.room, {}, { type: 'join', name: `X${i}` }));
  assert.equal(t.room.players.length, 12);
  assert.match(reduce(t.room, {}, { type: 'join', name: 'Thirteen' }).error, /full/);
});

test('start needs 4 players and the host; settings are validated', () => {
  const t = lobby(3);
  assert.match(act(t.room, t.host, { type: 'start' }).error, /at least 4/);
  must(reduce(t.room, {}, { type: 'join', name: 'P3' }));
  assert.match(act(t.room, t.ids[1], { type: 'start' }).error, /Host/);
  assert.match(act(t.room, t.host, { type: 'settings', mode: 'weird' }).error, /Classic or Six to pick/);
  assert.match(act(t.room, t.host, { type: 'settings', target: 11 }).error, /4 to 10/);
  assert.match(act(t.room, t.ids[1], { type: 'settings', target: 5 }).error, /Host/);
  must(act(t.room, t.host, { type: 'settings', mode: 'grid', target: 8 }));
  must(act(t.room, t.host, { type: 'start' }));
  assert.equal(t.room.phase, 'pass');
  assert.equal(t.room.game.target, 8);
  assert.match(reduce(t.room, {}, { type: 'join', name: 'Latecomer' }).error, /already started/);
});

test('kick works in the lobby only and never on the host', () => {
  const t = lobby(5);
  assert.match(act(t.room, t.ids[1], { type: 'kick', id: t.ids[2] }).error, /Host/);
  assert.match(act(t.room, t.host, { type: 'kick', id: t.host }).error, /removed/);
  must(act(t.room, t.host, { type: 'kick', id: t.ids[4] }));
  assert.equal(t.room.players.length, 4);
  must(act(t.room, t.host, { type: 'start' }));
  assert.match(act(t.room, t.host, { type: 'kick', id: t.ids[1] }).error, /lobby/);
});

test('secret isolation: the word and the roles reach only the entitled phone', () => {
  for (const n of [4, 6, 8, 12]) {
    const t = started(n, 'classic', n);
    const word = rd(t).word, odd = oddIds(t);
    assert.equal(odd.length, n >= 8 ? 2 : 1);
    for (const id of t.ids) {
      const v = viewForPlayer(t.room, id), s = JSON.stringify(v);
      assert.ok(!/"spies"|"roles"|"undo"|"rng"|"used"/.test(s), 'no engine internals');
      if (odd.includes(id)) { assert.deepEqual(v.secret, { category: rd(t).category, odd: true }); assert.ok(!s.includes(word), 'the Odd Card never gets the word'); }
      else { assert.deepEqual(v.secret, { category: rd(t).category, odd: false, word }); }
      for (const o of odd) if (o !== id) assert.ok(!s.includes(`"${o}","odd"`) && !/"odd":\[/.test(s), 'no other roles');
    }
    const plan = broadcastPlan(t.room, t.ids.map(id => ({ ws: id, who: 'player', playerId: id })), new Set(t.ids));
    assert.equal(plan.length, n);
    for (const { ws, msgs } of plan) {
      assert.equal(msgs.length, 1);
      assert.equal(msgs[0].type, 'view');
      assert.equal(msgs[0].view.me.id, ws, 'each socket gets its own view only');
      assert.equal(!!msgs[0].view.secret?.word, !odd.includes(ws));
    }
    // sockets that have not joined, or whose seat was removed, get nothing
    assert.equal(broadcastPlan(t.room, [{ ws: 'x', who: null }, { ws: 'y', who: 'player', playerId: 'p99' }], new Set()).length, 0);
  }
});

test('secrets stay hidden through clues and the vote, and are revealed to everyone after the round', () => {
  const t = started(5, 'classic', 3);
  const word = rd(t).word, odd = oddIds(t)[0];
  toClues(t);
  const view = id => JSON.stringify(viewForPlayer(t.room, id));
  assert.ok(!view(odd).includes(word));
  for (const id of t.ids) assert.equal(viewForPlayer(t.room, id).game.result, undefined);
  for (let i = 0; i < 10; i++) must(act(t.room, t.host, { type: 'clueDone' }));
  assert.ok(!view(odd).includes(word));
  const other = t.ids.find(id => id !== odd);
  voteAll(t, other, odd);
  assert.equal(t.room.phase, 'reveal');
  assert.ok(!view(odd).includes(word), 'still hidden at the reveal');
  must(act(t.room, t.host, { type: 'next' })); // accused is a Word Holder: no guess
  assert.equal(t.room.phase, 'flip');
  for (const id of t.ids) { const v = viewForPlayer(t.room, id); assert.equal(v.game.result.word, word); assert.deepEqual(v.game.result.odd, [odd]); assert.equal(v.secret, null); }
});

test('clue turns: only the speaker or the host hands the turn on; direction and start come from the server', () => {
  const t = started(5, 'classic', 4);
  toClues(t);
  const v = viewForPlayer(t.room, t.host).game;
  assert.equal(v.turns, 10);
  assert.ok(['clockwise', 'counter-clockwise'].includes(v.dir));
  const speaker = v.speaker, stranger = t.ids.find(id => id !== speaker && id !== t.host);
  assert.match(act(t.room, stranger, { type: 'clueDone' }).error, /your turn/);
  must(act(t.room, speaker, { type: 'clueDone' }));
  assert.notEqual(viewForPlayer(t.room, t.host).game.speaker, speaker);
  assert.equal(viewForPlayer(t.room, t.host).game.turn, 1);
});

test('vote: no self vote, tally, majority accuses, a tie goes to the dealer', () => {
  const t = started(5, 'classic', 5);
  toVote(t);
  const [a, b, c, d, e] = t.ids;
  assert.match(act(t.room, a, { type: 'vote', id: a }).error, /yourself/);
  assert.match(act(t.room, a, { type: 'vote', id: 'p99' }).error, /Pick a player/);
  must(act(t.room, a, { type: 'vote', id: c }));
  must(act(t.room, a, { type: 'vote', id: b })); // changing a vote is fine
  assert.deepEqual(tallyVotes(t.room), { counts: { [b]: 1 }, accused: b, tied: null });
  must(act(t.room, b, { type: 'vote', id: c }));
  must(act(t.room, c, { type: 'vote', id: b }));
  must(act(t.room, d, { type: 'vote', id: b }));
  assert.equal(t.room.phase, 'vote', 'waiting for the last voter');
  must(act(t.room, e, { type: 'vote', id: b }));
  assert.equal(t.room.phase, 'reveal');
  const v = viewForPlayer(t.room, a).game;
  assert.equal(v.accused, b);
  assert.deepEqual(v.tally, { [b]: 4, [c]: 1 });

  const tie = started(4, 'classic', 6);
  toVote(tie);
  const [p, q, r, s] = tie.ids;
  must(act(tie.room, p, { type: 'vote', id: q })); must(act(tie.room, q, { type: 'vote', id: p }));
  must(act(tie.room, r, { type: 'vote', id: p })); must(act(tie.room, s, { type: 'vote', id: q }));
  assert.equal(tie.room.phase, 'tievote');
  const dealer = tie.room.order[rd(tie).start];
  const tv = viewForPlayer(tie.room, r).game;
  assert.deepEqual([...tv.tied].sort(), [p, q].sort());
  assert.equal(tv.dealer, dealer);
  assert.deepEqual(tv.tally, { [p]: 2, [q]: 2 });
  const other = tie.ids.find(id => id !== dealer && id !== tie.host);
  if (other) assert.match(act(tie.room, other, { type: 'breakTie', id: p }).error, /can break the tie/);
  assert.match(act(tie.room, dealer, { type: 'breakTie', id: [r, s].includes(dealer) ? (dealer === r ? s : r) : r }).error, /tied players/);
  must(act(tie.room, dealer, { type: 'breakTie', id: q }));
  assert.equal(tie.room.phase, 'reveal');
  assert.equal(viewForPlayer(tie.room, p).game.accused, q);
  assert.deepEqual(viewForPlayer(tie.room, p).game.tied.sort(), [p, q].sort());
});

test('a tie: the Host can pick for the dealer (a dealer on the Host’s phone, or one who lost connection)', () => {
  const t = started(4, 'classic', 6);
  toVote(t);
  const [p, q, r, s] = t.ids;
  must(act(t.room, p, { type: 'vote', id: q })); must(act(t.room, q, { type: 'vote', id: p }));
  must(act(t.room, r, { type: 'vote', id: p })); must(act(t.room, s, { type: 'vote', id: q }));
  must(act(t.room, t.host, { type: 'breakTie', id: p }));
  assert.equal(viewForPlayer(t.room, q).game.accused, p);
  assert.match(act(t.room, t.host, { type: 'breakTie', id: p }).error, /no tie/);
});

test('host can close the vote early; no votes at all is a tie', () => {
  const t = started(4, 'classic', 7);
  toVote(t);
  assert.match(act(t.room, t.ids[1], { type: 'closeVote' }).error, /Host/);
  must(act(t.room, t.host, { type: 'closeVote' }));
  assert.equal(viewForPlayer(t.room, t.host).game.accused, null);
});

test('classic guess: the accused Odd Card types, the host judges, scoring follows the engine', () => {
  for (const right of [true, false]) {
    const t = started(5, 'classic', right ? 8 : 9);
    const odd = oddIds(t)[0], holder = t.ids.find(id => id !== odd);
    toVote(t);
    voteAll(t, odd, holder);
    must(act(t.room, t.host, { type: 'next' }));
    assert.equal(t.room.phase, 'guess');
    assert.match(act(t.room, holder, { type: 'guess', text: 'x' }).error, /accused/);
    assert.match(act(t.room, odd, { type: 'guess', text: '  ' }).error, /Type/);
    must(act(t.room, odd, { type: 'guess', text: 'a  word' }));
    assert.equal(viewForPlayer(t.room, holder).game.guessText, 'a word');
    assert.match(act(t.room, t.ids[1], { type: 'judge', right }).error, /Host/);
    must(act(t.room, t.host, { type: 'judge', right }));
    assert.equal(t.room.phase, 'flip');
    const res = viewForPlayer(t.room, holder).game.result;
    assert.equal(res.outcome, right ? 'spyRight' : 'spyWrong');
    if (right) assert.equal(res.delta[odd], 2); else assert.equal(res.delta[holder], 2);
  }
});

test('six to pick: every phone gets the same six words once someone is caught; the accused taps a word and it is auto-checked', () => {
  const t = started(5, 'grid', 10);
  const odd = oddIds(t)[0], word = rd(t).word, holder = t.ids.find(id => id !== odd);
  t.ids.forEach(id => assert.equal(viewForPlayer(t.room, id).game.grid, null, 'the shortlist is hidden until someone is caught'));
  assert.equal(viewForPlayer(t.room, odd).secret.word, undefined);
  toVote(t);
  voteAll(t, odd, holder);
  must(act(t.room, t.host, { type: 'next' }));
  assert.equal(t.room.phase, 'guess');
  const grids = t.ids.map(id => viewForPlayer(t.room, id).game.grid);
  assert.equal(grids[0].length, 6);
  assert.ok(grids[0].includes(word));
  grids.forEach(x => assert.deepEqual(x, grids[0]));
  assert.match(act(t.room, odd, { type: 'guess', word: 'not in the grid' }).error, /six words/);
  const wrong = grids[0].find(w => w !== word);
  must(act(t.room, odd, { type: 'guess', word: wrong }));
  assert.equal(t.room.phase, 'flip');
  const res = viewForPlayer(t.room, holder).game.result;
  assert.equal(res.outcome, 'spyWrong');
  assert.equal(res.guess, wrong);
});

test('scores, next round (new word, new cards) and the winner screen are synced to every phone', () => {
  const t = started(4, 'classic', 11);
  t.room.game.target = 4;
  const words = [rd(t).word];
  for (let round = 1; round <= 12 && t.room.phase !== 'over'; round++) {
    toVote(t);
    const odd = oddIds(t)[0], holder = t.ids.find(id => id !== odd);
    voteAll(t, holder, odd); // a Word Holder is accused: the Odd Card scores 3
    must(act(t.room, t.host, { type: 'next' })); // flip
    const v = viewForPlayer(t.room, t.ids[1]);
    assert.equal(v.game.result.delta[odd], 3);
    must(act(t.room, t.host, { type: 'next' })); // scores
    for (const id of t.ids) assert.deepEqual(viewForPlayer(t.room, id).game.scores, viewForPlayer(t.room, t.host).game.scores);
    const before = t.room.phase;
    must(act(t.room, t.host, { type: 'next' }));
    if (t.room.phase === 'pass') { words.push(rd(t).word); assert.equal(rd(t).no, round + 1); assert.deepEqual(t.room.ready, {}); }
    assert.ok(before === 'score');
  }
  assert.equal(t.room.phase, 'over');
  const win = viewForPlayer(t.room, t.ids[2]).game.win;
  assert.ok(['win', 'tie'].includes(win.status) && win.leaders.length >= 1);
  assert.equal(new Set(words).size, words.length, 'no repeated words');
  assert.ok(endedNow('score', t.room));
  assert.match(act(t.room, t.ids[1], { type: 'again' }).error, /Host/);
  must(act(t.room, t.host, { type: 'again' }));
  assert.equal(t.room.phase, 'lobby');
  assert.equal(t.room.players.length, 4);
});

test('end game closes the room for everyone, host only', () => {
  const t = started(4, 'classic', 12);
  assert.match(act(t.room, t.ids[1], { type: 'end' }).error, /Host/);
  must(act(t.room, t.host, { type: 'end' }));
  for (const id of t.ids) { const v = viewForPlayer(t.room, id); assert.equal(v.phase, 'ended'); assert.equal(v.secret, null); assert.equal(v.game, null); }
  assert.match(act(t.room, t.host, { type: 'start' }).error, /ended/);
});

test('reconnect: the stored player key keeps the seat and the card; a wrong key does not', () => {
  const t = started(5, 'classic', 13);
  const id = t.ids[2], p = t.room.players.find(x => x.id === id);
  const before = JSON.stringify(viewForPlayer(t.room, id));
  // the worker's hello check: a matching playerId + token resumes, anything else is refused
  assert.equal(t.room.players.find(x => x.id === id && x.token === p.token), p);
  assert.equal(t.room.players.find(x => x.id === id && x.token === 'nope'), undefined);
  assert.equal(JSON.stringify(viewForPlayer(t.room, id, new Set([id]))).replace('"online":true', '"online":false'), before.replace(/"online":true/g, '"online":false'));
  assert.equal(viewForPlayer(t.room, id, new Set([id])).players.find(x => x.id === id).online, true);
  assert.deepEqual(socketsToDrop([{ ws: 1, playerId: id }, { ws: 2, playerId: id }, { ws: 3, playerId: 'p1' }], id, 2), [1]);
  const tokens = new Set(t.room.players.map(x => x.token));
  assert.equal(tokens.size, 5);
  tokens.forEach(k => assert.match(k, /^[0-9a-f]{32}$/));
  assert.ok(!JSON.stringify(viewForPlayer(t.room, id)).includes(p.token), 'tokens are never in a view');
});

test('actions outside a game or by a stranger are refused', () => {
  const t = lobby(4);
  assert.match(act(t.room, t.host, { type: 'vote', id: t.ids[1] }).error, /not in this game/);
  must(act(t.room, t.host, { type: 'start' }));
  assert.match(act(t.room, 'p99', { type: 'ready' }).error, /not in this game/);
  assert.match(act(t.room, t.host, { type: 'vote', id: t.ids[1] }).error, /time to vote/);
  assert.match(act(t.room, t.host, { type: 'bogus' }).error, /Unknown/);
});

test('grid: the Host can skip a guess that never comes, and it counts as wrong', () => {
  const t = started(5, 'grid', 11);
  toVote(t);
  const odd = oddIds(t)[0], holder = t.ids.slice(1).find(id => id !== odd);
  voteAll(t, odd, holder);
  must(act(t.room, t.host, { type: 'next' }));
  assert.match(act(t.room, holder, { type: 'judge' }).error, /Host/);
  must(act(t.room, t.host, { type: 'judge' }));
  assert.equal(t.room.phase, 'flip');
  assert.equal(viewForPlayer(t.room, holder).game.result.outcome, 'spyWrong');
});

// ---- local seats: players who sit at the Host's phone ---------------------------------------------------------
function mixed(nPhones = 2, locals = ['Cleo', 'Dev'], seed = 3) {
  const t = lobby(nPhones, seed);
  const lids = locals.map(name => must(act(t.room, t.host, { type: 'addLocal', name })).data.playerId);
  must(act(t.room, t.host, { type: 'start' }, t.rng));
  return { ...t, lids, everyone: [...t.ids, ...lids] };
}
const secretText = v => (v.secret ? JSON.stringify(v.secret) : '');

test('local seats: only the Host adds them, in the lobby, with a free name', () => {
  const t = lobby(3);
  assert.match(act(t.room, t.ids[1], { type: 'addLocal', name: 'X' }).error, /Host/);
  assert.match(act(t.room, t.host, { type: 'addLocal', name: '  ' }).error, /name/);
  assert.match(act(t.room, t.host, { type: 'addLocal', name: 'p1' }).error, /already has that name/);
  const id = must(act(t.room, t.host, { type: 'addLocal', name: 'Cleo' })).data.playerId;
  assert.equal(viewForPlayer(t.room, t.host).players.find(p => p.id === id).local, true);
  assert.equal(viewForPlayer(t.room, t.host).players.find(p => p.id === id).online, true);
  must(act(t.room, t.host, { type: 'start' }, t.rng)); // 3 phones + 1 local seat = 4
  assert.match(act(t.room, t.host, { type: 'addLocal', name: 'Late' }).error, /lobby/);
  assert.equal(reduce(t.room, {}, { type: 'join', name: 'Cleo' }).error !== undefined, true);
});

test('local seats: the Host sees a local card only during that seat\'s pass, nobody else ever does', () => {
  const t = mixed();
  const [c, d] = t.lids;
  const seatOdd = id => rd(t).spies.includes(t.room.order.indexOf(id));
  let hv = viewForPlayer(t.room, t.host);
  assert.equal(hv.localPass.id, c, 'first local seat in seat order');
  assert.equal(hv.localPass.left, 2);
  assert.equal(!!hv.localPass.secret.odd, seatOdd(c));
  assert.equal(hv.localPass.secret.word, seatOdd(c) ? undefined : rd(t).word);
  for (const id of t.ids.slice(1)) {
    const v = viewForPlayer(t.room, id);
    assert.equal(v.localPass, null);
    assert.equal(v.secret.odd, seatOdd(id));
  }
  assert.match(act(t.room, t.host, { type: 'begin' }).error, /Pass the phone to Cleo/);
  assert.match(act(t.room, t.ids[1], { type: 'ready', for: c }).error, /Host/);
  assert.match(act(t.room, t.host, { type: 'ready', for: t.ids[1] }).error, /own phone/);
  must(act(t.room, t.host, { type: 'ready', for: c }));
  hv = viewForPlayer(t.room, t.host);
  assert.equal(hv.localPass.id, d);
  assert.equal(hv.localPass.left, 1);
  must(act(t.room, t.host, { type: 'ready', for: d }));
  hv = viewForPlayer(t.room, t.host);
  assert.equal(hv.localPass, null, 'after the pass the Host holds no local card');
  assert.ok(hv.secret, 'the Host still has their own card');
  t.ids.forEach(id => must(act(t.room, id, { type: 'ready' })));
  must(act(t.room, t.host, { type: 'begin' }));
  assert.equal(t.room.phase, 'clues');
  assert.equal(viewForPlayer(t.room, t.host).localPass, null);
});

test('local seats: the Host votes for them one at a time and cannot vote for a phone player', () => {
  const t = mixed();
  t.ids.forEach(id => must(act(t.room, id, { type: 'ready' }))); t.lids.forEach(id => must(act(t.room, t.host, { type: 'ready', for: id })));
  must(act(t.room, t.host, { type: 'begin' }));
  for (let i = 0; i < 2 * t.everyone.length; i++) must(act(t.room, t.host, { type: 'clueDone' }));
  assert.equal(t.room.phase, 'vote');
  assert.equal(viewForPlayer(t.room, t.host).game.localVoter.id, t.lids[0]);
  assert.equal(viewForPlayer(t.room, t.ids[1]).game.localVoter, null);
  assert.match(act(t.room, t.ids[1], { type: 'vote', id: t.host, as: t.lids[0] }).error, /Host/);
  assert.match(act(t.room, t.host, { type: 'vote', id: t.host, as: t.ids[1] }).error, /own phone/);
  assert.match(act(t.room, t.host, { type: 'vote', id: t.lids[0], as: t.lids[0] }).error, /yourself/);
  must(act(t.room, t.host, { type: 'vote', id: t.ids[1], as: t.lids[0] }));
  assert.equal(viewForPlayer(t.room, t.host).game.localVoter.id, t.lids[1]);
  must(act(t.room, t.host, { type: 'vote', id: t.ids[1], as: t.lids[1] }));
  assert.equal(viewForPlayer(t.room, t.host).game.localVoter, null);
  t.ids.forEach(id => must(act(t.room, id, { type: 'vote', id: id === t.ids[1] ? t.host : t.ids[1] })));
  assert.equal(t.room.phase, 'reveal', 'everyone voted, the vote closes');
  assert.equal(t.room.game.round.accused, t.room.order.indexOf(t.ids[1]));
});

test('local seats: no phone ever receives the local seats\' cards (views carry no localPass and own secrets only)', () => {
  const t = mixed(3, ['Cleo']);
  const odd = oddIds(t)[0];
  for (const id of t.ids) {
    const v = viewForPlayer(t.room, id);
    assert.equal(v.secret.odd, id === odd);
    if (id !== t.host) assert.equal(v.localPass, null);
    if (id === odd) assert.ok(!secretText(v).includes(rd(t).word));
  }
});

// ---- clue laps and deal-only play ------------------------------------------------
function startedWith(n, settings, seed = 1) {
  const t = lobby(n, seed);
  must(act(t.room, t.host, { type: 'settings', ...settings }));
  must(act(t.room, t.host, { type: 'start' }, t.rng));
  return t;
}
const phaseOf = (t, id) => viewForPlayer(t.room, id).phase;

test('room: host-only laps and play settings are validated, in the lobby only', () => {
  const t = lobby(4);
  assert.deepEqual([t.room.settings.laps, t.room.settings.play], [2, 'full']);
  assert.match(act(t.room, t.ids[1], { type: 'settings', laps: 1 }).error, /Host/);
  for (const bad of [0, 100, 2.5, '3', null]) assert.match(act(t.room, t.host, { type: 'settings', laps: bad }).error, /1 or more/);
  for (const laps of [1, 2, 3, 4, 5, 6, 12, 99]) { must(act(t.room, t.host, { type: 'settings', laps })); assert.equal(t.room.settings.laps, laps); }
  assert.match(act(t.room, t.host, { type: 'settings', play: 'x' }).error, /Deal only/);
  must(act(t.room, t.host, { type: 'settings', laps: 1, play: 'deal' }));
  assert.deepEqual(viewForPlayer(t.room, t.ids[2]).settings, { mode: 'classic', target: 6, laps: 1, play: 'deal' });
  must(act(t.room, t.host, { type: 'start' }, t.rng));
  // after the start the Host can still change laps and the target (they apply from the next round); mode and how you play stay in the lobby
  must(act(t.room, t.host, { type: 'settings', laps: 3, target: 8 }));
  assert.match(act(t.room, t.host, { type: 'settings', play: 'full' }).error, /lobby/);
  assert.match(act(t.room, t.host, { type: 'settings', mode: 'grid' }).error, /lobby/);
  assert.match(act(t.room, t.ids[1], { type: 'settings', laps: 2 }).error, /Host/);
});

test('room: each lap adds n turns, then the vote', () => {
  for (const [laps, mult] of [[1, 1], [2, 2], [3, 3], [5, 5]]) {
    const t = startedWith(5, { laps });
    t.ids.forEach(id => must(act(t.room, id, { type: 'ready' })));
    must(act(t.room, t.host, { type: 'begin' }));
    const v = viewForPlayer(t.room, t.ids[1]);
    assert.equal(v.game.turns, 5 * mult); assert.equal(v.game.laps, laps); assert.equal(v.game.lap, 1);
    for (let i = 0; i < 5 * mult; i++) { assert.equal(t.room.phase, 'clues', `turn ${i}`); must(act(t.room, t.host, { type: 'clueDone' })); }
    assert.equal(t.room.phase, 'vote');
  }
});

test('room: a room saved before laps and play existed reads as two laps, full game', () => {
  const t = lobby(4);
  delete t.room.settings.laps; delete t.room.settings.play;
  assert.deepEqual(viewForPlayer(t.room, t.host).settings, { mode: 'classic', target: 6, laps: 2, play: 'full' });
  must(act(t.room, t.host, { type: 'start' }, t.rng));
  t.ids.forEach(id => must(act(t.room, id, { type: 'ready' })));
  must(act(t.room, t.host, { type: 'begin' }));
  const v = viewForPlayer(t.room, t.host);
  assert.equal(v.game.laps, 2); assert.equal(v.game.turns, 8); assert.equal(v.game.target, 6);
});

test('room: deal only goes pass -> table, never to clues, vote or score, and keeps rotating rounds', () => {
  for (const mode of ['classic', 'grid']) {
    const t = startedWith(5, { play: 'deal', mode });
    const words = new Set();
    for (let round = 1; round <= 6; round++) {
      assert.equal(t.room.phase, 'pass');
      words.add(rd(t).word);
      t.ids.forEach(id => must(act(t.room, id, { type: 'ready' })));
      must(act(t.room, t.host, { type: 'begin' }));
      assert.equal(t.room.phase, 'table');
      assert.match(act(t.room, t.host, { type: 'clueDone' }).error, /clue round/);
      assert.match(act(t.room, t.ids[1], { type: 'vote', id: t.host }).error, /vote/);
      assert.match(act(t.room, t.ids[1], { type: 'next' }).error, /Host/);
      must(act(t.room, t.host, { type: 'next' })); // reveal
      assert.equal(t.room.phase, 'table');
      must(act(t.room, t.host, { type: 'next' })); // next round
    }
    assert.equal(words.size, 6);
    assert.deepEqual(g(t).scores, [0, 0, 0, 0, 0]);
    assert.equal(g(t).history.length, 0);
  }
});

test('room: deal-only secrecy — each phone sees only its own card until the Host reveals, then everyone sees both', () => {
  const t = startedWith(5, { play: 'deal', mode: 'grid' });
  t.ids.forEach(id => must(act(t.room, id, { type: 'ready' })));
  must(act(t.room, t.host, { type: 'begin' }));
  const odd = oddIds(t), word = rd(t).word;
  for (const id of t.ids) {
    const v = viewForPlayer(t.room, id), raw = JSON.stringify(v);
    assert.equal(v.phase, 'table'); assert.equal(v.game.target, null); assert.equal(v.game.play, 'deal');
    assert.equal(v.game.tableRevealed, false); assert.equal(v.game.revealed, undefined);
    assert.equal(v.game.grid.length, 6);
    if (odd.includes(id)) { assert.equal(v.secret.odd, true); assert.equal(v.secret.word, undefined); assert.ok(!raw.includes(`"word":"${word}"`)); }
    else { assert.equal(v.secret.word, word); assert.equal(v.secret.odd, false); }
    assert.ok(!raw.includes('"spies"') && !raw.includes('"odd":['), 'no Odd Card list before the reveal');
    for (const other of t.ids.filter(x => x !== id)) assert.ok(!raw.includes(`"seat":${t.room.order.indexOf(other)},"role"`));
  }
  must(act(t.room, t.host, { type: 'next' }));
  for (const id of t.ids) {
    const v = viewForPlayer(t.room, id);
    assert.equal(v.game.tableRevealed, true);
    assert.equal(v.game.revealed.word, word);
    assert.deepEqual([...v.game.revealed.odd].sort(), [...odd].sort());
    assert.equal(v.secret, null);
  }
  assert.equal(phaseOf(t, t.ids[2]), 'table');
});

test('room: a deal-only room with local seats still passes the phone for each card and the Host alone reveals', () => {
  const t = lobby(4);
  must(act(t.room, t.host, { type: 'addLocal', name: 'Pat' }));
  must(act(t.room, t.host, { type: 'settings', play: 'deal' }));
  must(act(t.room, t.host, { type: 'start' }, t.rng));
  const hv = viewForPlayer(t.room, t.host);
  assert.ok(hv.localPass, 'the Host holds the local seat’s card while passing');
  const other = viewForPlayer(t.room, t.ids[1]);
  assert.equal(other.localPass, null);
  const local = t.room.players.find(p => p.local);
  must(act(t.room, t.host, { type: 'ready', for: local.id }));
  t.ids.forEach(id => must(act(t.room, id, { type: 'ready' })));
  must(act(t.room, t.host, { type: 'begin' }));
  assert.equal(t.room.phase, 'table');
  assert.equal(viewForPlayer(t.room, t.host).localPass, null);
});

// ---- seating: the Host reorders the table -----------------------------------------
const seatIds = (t, id = t.host) => viewForPlayer(t.room, id).players.map(p => p.id);
const move = (t, id, dir, who = t.host) => act(t.room, who, { type: 'moveSeat', id, dir });
const speakerOf = (t, id = t.host) => viewForPlayer(t.room, id).game.speaker;
const gameViews = t => t.ids.map(id => viewForPlayer(t.room, id));
// What a phone is allowed to learn about the round, with the seat order left out.
const secretsOnly = v => JSON.stringify({ secret: v.secret, localPass: v.localPass });

test('seating: in the lobby the Host moves a player up or down and every phone sees the new order', () => {
  const t = lobby(5);
  assert.deepEqual(seatIds(t), t.ids, 'join order to begin with');
  must(move(t, t.ids[2], -1));
  assert.deepEqual(seatIds(t), [t.ids[0], t.ids[2], t.ids[1], t.ids[3], t.ids[4]]);
  must(move(t, t.ids[0], 1));
  assert.deepEqual(seatIds(t, t.ids[4]), [t.ids[2], t.ids[0], t.ids[1], t.ids[3], t.ids[4]], 'another phone sees the same order');
  assert.deepEqual(viewForPlayer(t.room, t.ids[3]).players.map(p => p.seat), [0, 1, 2, 3, 4]);
  for (const m of broadcastPlan(t.room, t.ids.map(id => ({ ws: id, who: 'player', playerId: id })), new Set(t.ids))) assert.deepEqual(m.msgs[0].view.players.map(p => p.id), seatIds(t));
});

test('seating: only the Host, only up or down, only a player in the room; the ends do nothing', () => {
  const t = lobby(4);
  assert.match(move(t, t.ids[2], -1, t.ids[1]).error, /Host/);
  assert.match(act(t.room, null, { type: 'moveSeat', id: t.ids[1], dir: 1 }).error, /Host/);
  for (const dir of [0, 2, -2, '1', null, undefined, 1.5]) assert.match(move(t, t.ids[1], dir).error, /up or down/);
  assert.match(move(t, 'p99', 1).error, /isn’t in this room/);
  const before = seatIds(t);
  must(move(t, t.ids[0], -1)); must(move(t, t.ids[3], 1));
  assert.deepEqual(seatIds(t), before, 'first up and last down change nothing');
});

test('seating: the lobby order is the seat order the game starts with, and it survives a restart', () => {
  const t = lobby(5);
  must(move(t, t.ids[4], -1)); must(move(t, t.ids[4], -1)); must(move(t, t.ids[4], -1)); must(move(t, t.ids[4], -1));
  const want = [t.ids[4], ...t.ids.slice(0, 4)];
  assert.deepEqual(seatIds(t), want);
  must(act(t.room, t.host, { type: 'start' }, t.rng));
  assert.deepEqual(E.seatsOf(g(t)).map(i => t.room.order[i]), want, 'the engine ring is the lobby order');
  assert.deepEqual(seatIds(t), want);
  must(act(t.room, t.host, { type: 'restart' }));
  assert.deepEqual(seatIds(t), want, 'back in the lobby the order is kept');
  must(move(t, t.ids[1], -1));
  must(act(t.room, t.host, { type: 'start' }, t.rng));
  assert.equal(E.seatsOf(g(t)).map(i => t.room.order[i])[0], t.ids[4]);
});

test('seating: players who join or are removed slot in at the end and out without breaking the order', () => {
  const t = lobby(4);
  must(move(t, t.ids[3], -1));
  const late = must(reduce(t.room, {}, { type: 'join', name: 'Late' })).data.playerId;
  assert.deepEqual(seatIds(t), [t.ids[0], t.ids[1], t.ids[3], t.ids[2], late]);
  must(act(t.room, t.host, { type: 'kick', id: t.ids[1] }));
  assert.deepEqual(seatIds(t), [t.ids[0], t.ids[3], t.ids[2], late]);
  const local = must(act(t.room, t.host, { type: 'addLocal', name: 'Cleo' })).data.playerId;
  assert.equal(seatIds(t).at(-1), local);
});

test('seating: a room saved before seating existed reads as join order and can be reordered', () => {
  const t = lobby(4);
  delete t.room.seats;
  assert.deepEqual(seatIds(t), t.ids);
  must(move(t, t.ids[1], 1));
  assert.deepEqual(seatIds(t), [t.ids[0], t.ids[2], t.ids[1], t.ids[3]]);
  const u = started(5); delete u.room.seats; // started before seating: its game has no ring
  must(move(u, u.ids[0], 1));
  assert.equal(seatIds(u)[1], u.ids[0]);
});

test('seating mid-game: the turn stays with the same player, clues given stand, nobody is skipped or repeated', () => {
  for (const laps of [1, 2, 3]) {
    const t = startedWith(6, { laps });
    toClues(t);
    const turn0 = t.room.game.round.turn;
    must(act(t.room, t.host, { type: 'clueDone' })); must(act(t.room, t.host, { type: 'clueDone' }));
    const speaker = speakerOf(t), turn = t.room.game.round.turn;
    const spoken = Array.from({ length: turn }, (_, k) => viewForPlayer(t.room, t.ids[0]).game.speaker && E.clueSeat(g(t).round, 6, k));
    // move people around while the turn is in progress
    must(move(t, t.ids[0], 1)); must(move(t, t.ids[5], -1)); must(move(t, t.ids[3], -1)); must(move(t, speaker, -1));
    assert.equal(t.room.phase, 'clues'); assert.equal(g(t).round.turn, turn); assert.ok(turn > turn0);
    for (const id of t.ids) assert.equal(speakerOf(t, id), speaker, 'every phone still shows the same speaker');
    assert.deepEqual(Array.from({ length: turn }, (_, k) => E.clueSeat(g(t).round, 6, k)), spoken, 'clues already given stand');
    // finish the round: each player gives exactly `laps` clues
    const given = {};
    while (t.room.phase === 'clues') {
      const id = speakerOf(t); given[id] = (given[id] || 0) + 1;
      must(act(t.room, t.host, { type: 'clueDone' }));
    }
    const early = Array.from({ length: turn }, (_, k) => t.room.order[E.clueSeat(g(t).round, 6, k)]);
    early.forEach(id => { given[id] = (given[id] || 0) + 1; });
    assert.deepEqual(Object.values(given).sort(), Array(6).fill(laps), `${laps} lap(s): everyone speaks ${laps} time(s)`);
    assert.equal(t.room.phase, 'vote');
  }
});

test('seating mid-game: only the speaker (or the Host) can hand the turn on, and the next speaker follows the new seats', () => {
  let t, seed = 0; // a game whose first speaker sits in the middle seat, so the neighbours do not wrap round the ends
  do { t = started(5, 'classic', ++seed); toClues(t); } while (seatIds(t).indexOf(speakerOf(t)) !== 2);
  const speaker = speakerOf(t);
  const dir = g(t).round.dir;
  const ring = () => seatIds(t), at = id => ring().indexOf(id);
  // swap the speaker's neighbour in the walking direction with the next one along, so the next speaker must change
  const first = ring()[(at(speaker) + dir + 5) % 5], second = ring()[(at(speaker) + 2 * dir + 5) % 5];
  const wasNext = viewForPlayer(t.room, t.host).game.next;
  assert.equal(wasNext, first);
  must(move(t, second, at(second) > at(first) ? -1 : 1));
  const next = viewForPlayer(t.room, t.host).game.next;
  assert.equal(speakerOf(t), speaker, 'the turn is still the same player\'s');
  assert.equal(next, ring()[(at(speaker) + dir + 5) % 5], 'the next speaker follows the new seats');
  assert.notEqual(next, wasNext);
  const bystander = t.ids.find(id => id !== speaker && id !== t.host);
  assert.match(act(t.room, bystander, { type: 'clueDone' }).error, /your turn/);
  must(act(t.room, speaker, { type: 'clueDone' }));
  assert.equal(speakerOf(t), next);
});

test('seating mid-game: roles, scores, votes, ready flags and each phone\'s own card are unchanged, in every phase', () => {
  const t = started(6);
  const snap = () => ({ secrets: t.ids.map(id => secretsOnly(viewForPlayer(t.room, id))), word: rd(t).word, spies: rd(t).spies.map(i => t.room.order[i]), ready: JSON.stringify(t.room.ready), votes: JSON.stringify(t.room.votes) });
  const shuffleSome = () => { must(move(t, t.ids[2], -1)); must(move(t, t.ids[4], 1)); must(move(t, t.ids[0], 1)); };
  // pass phase: two players ready
  must(act(t.room, t.ids[1], { type: 'ready' })); must(act(t.room, t.ids[3], { type: 'ready' }));
  let before = snap(); shuffleSome(); assert.deepEqual(snap(), before, 'pass');
  t.ids.forEach(id => { if (!t.room.ready[id]) must(act(t.room, id, { type: 'ready' })); });
  must(act(t.room, t.host, { type: 'begin' }));
  before = snap(); shuffleSome(); assert.deepEqual(snap(), before, 'clues');
  for (let i = 0; i < 12; i++) must(act(t.room, t.host, { type: 'clueDone' }));
  assert.equal(t.room.phase, 'vote');
  must(act(t.room, t.ids[1], { type: 'vote', id: t.ids[2] }));
  before = snap(); shuffleSome(); assert.deepEqual(snap(), before, 'vote, with a vote cast');
  assert.deepEqual(viewForPlayer(t.room, t.ids[1]).game.myVote, t.ids[2]);
  t.ids.forEach(id => { if (id !== t.ids[1]) must(act(t.room, id, { type: 'vote', id: id === t.ids[2] ? t.ids[0] : t.ids[2] })); });
  assert.equal(t.room.phase, 'reveal');
  const accused = viewForPlayer(t.room, t.host).game.accused;
  shuffleSome();
  assert.equal(viewForPlayer(t.room, t.host).game.accused, accused, 'the accused player is still the accused');
  must(act(t.room, t.host, { type: 'next' }));
  if (t.room.phase === 'guess') {
    shuffleSome();
    assert.equal(viewForPlayer(t.room, t.host).game.accused, accused, 'guess');
    for (const id of t.ids) { const v = viewForPlayer(t.room, id); assert.equal(!!v.secret.odd, rd(t).spies.includes(t.room.order.indexOf(id))); }
  }
  // no view ever carries the word or a role it should not have
  for (const id of t.ids) {
    const v = viewForPlayer(t.room, id), odd = oddIds(t).includes(id);
    if (odd && !['flip', 'score', 'over'].includes(v.phase)) assert.ok(!JSON.stringify(v).includes(rd(t).word), 'the Odd Card never gets the word');
  }
});

test('seating mid-game: the Host can reorder in every phase of the game, and also after it ends', () => {
  const t = started(5);
  const phases = new Set();
  const nudge = () => { phases.add(t.room.phase); must(move(t, t.ids[1], 1)); must(move(t, t.ids[1], -1)); };
  nudge();
  t.ids.forEach(id => must(act(t.room, id, { type: 'ready' }))); must(act(t.room, t.host, { type: 'begin' })); nudge();
  for (let i = 0; i < 10; i++) must(act(t.room, t.host, { type: 'clueDone' }));
  nudge();
  t.ids.forEach(id => must(act(t.room, id, { type: 'vote', id: id === t.ids[1] ? t.ids[0] : t.ids[1] }))); nudge();
  must(act(t.room, t.host, { type: 'next' })); nudge();
  assert.ok(phases.size >= 4, [...phases].join());
  must(act(t.room, t.host, { type: 'end' }));
  assert.match(move(t, t.ids[1], 1).error, /ended/);
});

test('seating mid-game: a local seat is still passed the phone in seat order, and the Host sees only the next unread local card', () => {
  const t = mixed(3, ['Cleo', 'Dan']);
  const [c, d] = t.lids;
  must(move(t, d, -1)); must(move(t, d, -1)); must(move(t, d, -1)); // Dan up to the front
  assert.equal(viewForPlayer(t.room, t.host).localPass.id, d, 'the phone goes to Dan first now');
  const dan = viewForPlayer(t.room, t.host).localPass;
  assert.equal(dan.secret.odd, rd(t).spies.includes(t.room.order.indexOf(d)), 'and it is Dan\'s own card');
  must(act(t.room, t.host, { type: 'ready', for: d }));
  assert.equal(viewForPlayer(t.room, t.host).localPass.id, c);
  for (const id of t.ids.slice(1)) assert.equal(viewForPlayer(t.room, id).localPass, null);
});

test('seating mid-game: the order lives in the room, so a reconnecting phone gets it; the room survives a save and reload', () => {
  const t = started(5); toClues(t);
  must(move(t, t.ids[3], -1)); must(move(t, t.ids[3], -1));
  const reloaded = JSON.parse(JSON.stringify(t.room));
  assert.deepEqual(viewForPlayer(reloaded, t.ids[2]), viewForPlayer(t.room, t.ids[2]));
  assert.deepEqual(viewForPlayer(reloaded, t.ids[2]).players.map(p => p.id), seatIds(t));
});

test('room: the Host adds one more lap or goes to the vote at any point in the clues', () => {
  const t = lobby(4, 3);
  must(act(t.room, t.host, { type: 'settings', laps: 1 }));
  must(act(t.room, t.host, { type: 'start' }, t.rng));
  toClues(t);
  const speaker = () => viewForPlayer(t.room, t.host).game.speaker;
  must(act(t.room, speaker(), { type: 'clueDone' }));
  const other = t.ids.find(id => id !== t.host);
  assert.match(act(t.room, other, { type: 'moreLap' }).error, /Host/);
  assert.match(act(t.room, other, { type: 'toVote' }).error, /Host/);
  must(act(t.room, t.host, { type: 'moreLap' }));
  let v = viewForPlayer(t.room, other).game;
  assert.deepEqual([v.laps, v.turns, v.turn], [2, 8, 1]);
  let turns = 1;
  while (t.room.phase === 'clues') { must(act(t.room, speaker(), { type: 'clueDone' })); turns++; }
  assert.equal(turns, 8, 'one lap set, one added: 8 clues at 4 players');
  assert.equal(t.room.phase, 'vote');
  assert.match(act(t.room, t.host, { type: 'moreLap' }).error, /clue round/);
  // next round: back to one lap, and the Host can cut it short
  const [a, b, c, d] = t.ids;
  for (const [x, y] of [[a, b], [b, a], [c, a], [d, a]]) must(act(t.room, x, { type: 'vote', id: y }));
  while (t.room.phase !== 'pass') must(act(t.room, t.host, t.room.phase === 'guess' ? { type: 'judge', right: false } : { type: 'next' }));
  toClues(t);
  assert.equal(viewForPlayer(t.room, a).game.turns, 4);
  must(act(t.room, t.host, { type: 'toVote' }));
  assert.equal(t.room.phase, 'vote');
});

test('room: laps set to 1 gives exactly one clue per player, also after Play again and with a reorder (Nishant’s report)', () => {
  for (const seed of [1, 2, 3, 4, 5]) {
    const t = started(5, 'classic', seed);
    // the room was started with the default; go back, set 1 lap, reorder, start again (the Play again path)
    must(act(t.room, t.host, { type: 'restart' }));
    must(act(t.room, t.host, { type: 'settings', laps: 1 }));
    must(act(t.room, t.host, { type: 'setSeats', order: [...t.ids].reverse() }));
    must(act(t.room, t.host, { type: 'start' }, t.rng));
    toClues(t);
    const spoke = [];
    while (t.room.phase === 'clues') { const sp = viewForPlayer(t.room, t.host).game.speaker; spoke.push(sp); must(act(t.room, sp, { type: 'clueDone' })); }
    assert.equal(spoke.length, 5, `seed ${seed}`);
    assert.equal(new Set(spoke).size, 5);
  }
});

// ---- laps ride with start (2026-12-10: a phone reported laps 1 going round twice) ----------------------
test('room: start carries the settings on screen, so laps cannot be lost to a late or missing settings message', () => {
  for (const laps of [1, 2, 5]) {
    const t = lobby(5); // the room is still on the defaults: no separate settings message ever arrived
    assert.equal(t.room.settings.laps, 2);
    must(act(t.room, t.host, { type: 'start', settings: { mode: 'classic', target: 6, laps, play: 'full' } }, t.rng));
    t.ids.forEach(id => must(act(t.room, id, { type: 'ready' })));
    must(act(t.room, t.host, { type: 'begin' }));
    let turns = 0;
    while (t.room.phase === 'clues') { turns++; must(act(t.room, t.host, { type: 'clueDone' })); }
    assert.equal(turns, 5 * laps, `laps ${laps}`);
  }
});
test('room: bad settings on start stop the start and change nothing; only the Host may send them', () => {
  const t = lobby(5);
  assert.match(act(t.room, t.host, { type: 'start', settings: { laps: 0, target: 9 } }, t.rng).error, /1 or more/);
  assert.deepEqual([t.room.phase, t.room.settings.target, t.room.settings.laps], ['lobby', 6, 2]);
  assert.match(act(t.room, t.ids[1], { type: 'start', settings: { laps: 1 } }, t.rng).error, /Host/);
  assert.equal(t.room.settings.laps, 2);
  must(act(t.room, t.host, { type: 'start' }, t.rng)); // no settings: the room's own are used
  assert.equal(E.roundLaps(t.room.game), 2);
});
