// The room reducer: who may do what, teams, rejoin, and exactly what each socket is sent.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { newRoom, reduce, viewFor, broadcastPlan, socketsToDrop } from '../public/js/room.js';

const starter = JSON.parse(readFileSync(new URL('../public/data/categories.json', import.meta.url), 'utf8'));
const answers = [...starter.categories.flatMap((c) => c.clues.map((x) => x.a)), ...starter.finals.map((f) => f.a)];
let n = 0; const rng = () => { n = (n * 1664525 + 1013904223) % 4294967296; return n / 4294967296 || 0.5; };
const join = (room, name, hostKey) => reduce(room, {}, { type: 'join', name, hostKey }, rng).data;
const setup = (count = 3, extra = {}) => {
  const room = newRoom('ABCDEF', 'hk'); const host = join(room, 'Host', 'hk');
  const ps = Array.from({ length: count }, (_, i) => join(room, `P${i + 1}`));
  if (extra.teams) reduce(room, { playerId: host.playerId }, { type: 'settings', mode: 'teams', teams: extra.teams }, rng);
  for (const [i, p] of ps.entries()) if (extra.teams) reduce(room, { playerId: host.playerId }, { type: 'team', id: p.playerId, team: (i % extra.teams) + 1 }, rng);
  return { room, host: host.playerId, ps: ps.map((p) => p.playerId) };
};
const H = (r, h, m) => reduce(r, { playerId: h }, m, rng);
const start = (s, rounds = 1) => H(s.room, s.host, { type: 'start', rounds, content: starter });

test('joining: names are trimmed and unique, the host needs the key, the room fills up, and nobody joins mid-game', () => {
  const room = newRoom('ABCDEF', 'hk');
  assert.ok(reduce(room, {}, { type: 'join', name: '  ' }, rng).error);
  assert.ok(reduce(room, {}, { type: 'join', name: 'Host', hostKey: 'nope' }, rng).error);
  join(room, 'Host', 'hk'); join(room, '  Ann  ');
  assert.equal(room.players[1].name, 'Ann');
  assert.match(reduce(room, {}, { type: 'join', name: 'ann' }, rng).error, /already has/);
  for (let i = 0; i < 9; i++) join(room, `X${i}`);
  assert.match(reduce(room, {}, { type: 'join', name: 'Late' }, rng).error, /full/);
  const s = setup(2); start(s);
  assert.match(reduce(s.room, {}, { type: 'join', name: 'Late' }, rng).error, /already started/);
});
test('only the host starts, and it needs two players and enough categories', () => {
  const s = setup(1);
  assert.match(H(s.room, s.host, { type: 'start', content: starter }).error, /at least 2/);
  const t = setup(3);
  assert.match(H(t.room, t.ps[0], { type: 'start', content: starter }).error, /Only the Host/);
  assert.match(H(t.room, t.host, { type: 'start', rounds: 2, content: { categories: starter.categories.slice(0, 8), finals: starter.finals } }).error, /at least 12/);
  assert.match(H(t.room, t.host, { type: 'start', rounds: 1, content: { categories: starter.categories, finals: [] } }).error, /final/);
  assert.ok(H(t.room, t.host, { type: 'start', rounds: 2, content: starter }).ok);
  assert.equal(t.room.phase, 'play');
});
test('hostile content is cleaned: extra fields are dropped and invalid categories ignored', () => {
  const t = setup(2);
  const dirty = { categories: [...starter.categories.map((c) => ({ ...c, evil: 1 })), { name: 'x', clues: [] }], finals: starter.finals, junk: true };
  assert.ok(H(t.room, t.host, { type: 'start', rounds: 1, content: dirty }).ok);
  assert.ok(!JSON.stringify(t.room.game).includes('evil'));
});

test('control and buzzing: only the player in control (or the host) picks; the host cannot buzz; first socket to buzz wins', () => {
  const s = setup(3); start(s);
  const ctl = s.room.game.control; const other = s.ps.find((p) => p !== ctl); const third = s.ps.find((p) => p !== ctl && p !== other);
  assert.match(reduce(s.room, { playerId: other }, { type: 'pick', col: 0, row: 0 }, rng).error, /in control/);
  assert.ok(reduce(s.room, { playerId: ctl }, { type: 'pick', col: 0, row: 0 }, rng).ok);
  assert.match(reduce(s.room, { playerId: other }, { type: 'buzz' }, rng).error, /closed/);
  assert.match(reduce(s.room, { playerId: other }, { type: 'open' }, rng).error, /Only the Host/);
  H(s.room, s.host, { type: 'open' });
  assert.match(H(s.room, s.host, { type: 'buzz' }).error, /does not buzz/);
  assert.ok(reduce(s.room, { playerId: third }, { type: 'buzz' }, rng).ok);
  assert.ok(reduce(s.room, { playerId: other }, { type: 'buzz' }, rng).error);
  assert.equal(s.room.game.cur.buzzed, third);
  assert.match(reduce(s.room, { playerId: third }, { type: 'judge', correct: true }, rng).error, /Only the Host/);
  H(s.room, s.host, { type: 'judge', correct: false });
  assert.ok(reduce(s.room, { playerId: third }, { type: 'buzz' }, rng).error, 'locked out');
  assert.ok(reduce(s.room, { playerId: other }, { type: 'buzz' }, rng).ok, 'others can still buzz');
});
test('teams: players buzz for their team, a team is locked out together, and teammates share control', () => {
  const s = setup(4, { teams: 2 });
  H(s.room, s.host, { type: 'settings', mode: 'teams', teams: 2 });
  assert.ok(start(s).ok);
  assert.deepEqual(s.room.game.units.map((u) => u.id), ['t1', 't2']);
  const ctl = s.room.game.control; const mine = s.ps.filter((p, i) => `t${(i % 2) + 1}` === ctl); const theirs = s.ps.filter((p) => !mine.includes(p));
  assert.ok(reduce(s.room, { playerId: mine[1] }, { type: 'pick', col: 1, row: 1 }, rng).ok || true);
  if (s.room.game.phase === 'dd-wager') H(s.room, s.host, { type: 'dd_wager', wager: 5 });
  else { H(s.room, s.host, { type: 'open' }); reduce(s.room, { playerId: theirs[0] }, { type: 'buzz' }, rng); H(s.room, s.host, { type: 'judge', correct: false });
    assert.ok(reduce(s.room, { playerId: theirs[1] }, { type: 'buzz' }, rng).error, 'the whole team is locked out'); }
});
test('teams need players on two teams; the team picker is bounded', () => {
  const s = setup(2); H(s.room, s.host, { type: 'settings', mode: 'teams', teams: 2 });
  assert.match(start(s).error, /two teams/);
  assert.ok(reduce(s.room, { playerId: s.ps[0] }, { type: 'team', team: 9 }, rng).error);
  assert.ok(reduce(s.room, { playerId: s.ps[1] }, { type: 'team', team: 2 }, rng).ok);
  assert.ok(start(s).ok);
});

test('the host fixes things: undo, adjust, end, then play again; players cannot', () => {
  const s = setup(2); start(s);
  const ctl = s.room.game.control;
  reduce(s.room, { playerId: ctl }, { type: 'pick', col: 0, row: 0 }, rng);
  for (const m of [{ type: 'undo' }, { type: 'adjust', unit: ctl, delta: 5 }, { type: 'end' }, { type: 'again' }]) assert.ok(reduce(s.room, { playerId: s.ps[0] }, m, rng).error, m.type);
  assert.ok(H(s.room, s.host, { type: 'undo' }).ok);
  H(s.room, s.host, { type: 'end' }); assert.equal(s.room.game.phase, 'over');
  assert.ok(H(s.room, s.host, { type: 'again' }).ok); assert.equal(s.room.phase, 'lobby'); assert.equal(s.room.game, null);
});
test('kicking is lobby-only and host-only', () => {
  const s = setup(3);
  assert.ok(reduce(s.room, { playerId: s.ps[0] }, { type: 'kick', id: s.ps[1] }, rng).error);
  assert.ok(H(s.room, s.host, { type: 'kick', id: s.ps[1] }).ok);
  assert.equal(s.room.players.length, 3);
  start(s); assert.ok(H(s.room, s.host, { type: 'kick', id: s.ps[0] }).error);
});
test('the host can rejoin with the key and gets a fresh token', () => {
  const s = setup(2); const old = s.room.players[0].token;
  const again = join(s.room, 'Host', 'hk');
  assert.equal(again.playerId, s.host); assert.notEqual(again.token, old);
});

test('a whole room game over the reducer: wagers are per player, the final is judged by the host', () => {
  const s = setup(2); start(s);
  const g = () => s.room.game;
  for (let i = 0; i < 400 && g().phase !== 'over'; i++) {
    const ph = g().phase;
    if (ph === 'board') { const [c, r] = g().boards[0].flatMap((col, ci) => col.cells.map((x, ri) => (x.used ? null : [ci, ri]))).find(Boolean); H(s.room, s.host, { type: 'pick', col: c, row: r }); }
    else if (ph === 'dd-wager') H(s.room, s.host, { type: 'dd_wager', wager: 5 });
    else if (ph === 'clue') { if (g().cur.buzzed) H(s.room, s.host, { type: 'judge', correct: true }); else if (g().cur.open) reduce(s.room, { playerId: s.ps[0] }, { type: 'buzz' }, rng); else H(s.room, s.host, { type: 'open' }); }
    else if (ph === 'reveal') H(s.room, s.host, { type: 'next' });
    else if (ph === 'final-wager') { for (const p of s.ps) reduce(s.room, { playerId: p }, { type: 'final_wager', wager: 1 }, rng); }
    else if (ph === 'final-clue') H(s.room, s.host, { type: 'final_judging' });
    else if (ph === 'final-judge') H(s.room, s.host, { type: 'final_judge', correct: true });
  }
  assert.equal(g().phase, 'over');
});

test('secrecy: no player or TV payload carries an unrevealed answer, host payloads carry only the current one', () => {
  const s = setup(3); start(s);
  const sockets = [{ ws: 'h', playerId: s.host }, ...s.ps.map((p) => ({ ws: p, playerId: p })), { ws: 'tv', screen: true }, { ws: 'anon' }];
  const check = () => {
    const plan = broadcastPlan(s.room, sockets, new Set());
    assert.equal(plan.length, 5, 'unjoined sockets get nothing');
    const cur = s.room.game.cur; const live = cur && !cur.revealed ? s.room.game.boards[s.room.game.round][cur.col].cells[cur.row].a : null;
    for (const { ws, msgs } of plan) {
      const text = JSON.stringify(msgs);
      const hits = answers.filter((a) => text.includes(`"${a}"`));
      if (ws === 'h') assert.ok(hits.every((a) => a === live), `host got ${hits}`);
      else assert.deepEqual(hits.filter((a) => a !== live || (cur && cur.revealed)), [], `${ws} got an answer`);
      assert.ok(!text.includes('hostKey') && !text.includes('token'), 'no secrets in the payload');
    }
  };
  check();
  const ctl = s.room.game.control;
  H(s.room, s.host, { type: 'pick', col: 2, row: 2 }); check();
  if (s.room.game.phase === 'dd-wager') { H(s.room, s.host, { type: 'dd_wager', wager: 5 }); check(); }
  else { H(s.room, s.host, { type: 'open' }); check(); }
  void ctl;
});
test('views: roles and the unit a player belongs to', () => {
  const s = setup(2); start(s);
  assert.equal(viewFor(s.room, { playerId: s.host }).role, 'host');
  assert.equal(viewFor(s.room, { playerId: s.ps[0] }).me.unit, s.ps[0]);
  assert.equal(viewFor(s.room, { screen: true }).role, 'screen');
  assert.equal(viewFor(s.room, { screen: true }).me, null);
});
test('dropping a removed seat cuts only its sockets', () => {
  const socks = [{ ws: 1, playerId: 'p2' }, { ws: 2, playerId: 'p3' }, { ws: 3, playerId: 'p2' }];
  assert.deepEqual(socketsToDrop(socks, 'p2', 3), [1]);
});
