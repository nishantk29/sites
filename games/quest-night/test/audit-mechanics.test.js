// Mechanics audit (2026-12-10), group B items 3 to 5.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GameLog } from '../public/js/event-log.js';
import { newRoom, reduce, viewForPlayer } from '../public/js/room.js';

test('Undo never goes back over a Lantern check, so the holder learns one side only (R8)', () => {
  const L = new GameLog(newRoom('ABCDEF', 'HK'));
  const ids = [];
  for (let i = 0; i < 7; i++) ids.push(L.apply({ anon: true }, { type: 'join', name: `P${i}`, hostKey: i === 0 ? 'HK' : undefined }).data.playerId);
  const host = ids[0];
  const A = (who, m) => { const r = L.apply({ playerId: who }, m); assert.ok(!r.error, `${m.type}: ${r.error}`); };
  A(host, { type: 'house', house: { lantern: true } }); A(host, { type: 'start' }); A(host, { type: 'skipReveal' });
  const g = () => L.room.game;
  const quest = () => {
    A(viewForPlayer(L.room, host).game.leader, { type: 'propose', team: ids.slice(0, g().sizes[g().quest]) });
    for (const id of ids) A(id, { type: 'vote', approve: true });
    for (const id of g().team) A(id, { type: 'play', sabotage: false });
  };
  quest(); quest();
  assert.equal(L.room.phase, 'lantern');
  const holder = g().lantern.holder;
  A(holder, { type: 'examine', id: ids.find((x) => x !== holder) });
  const h = L.history();
  assert.equal(h.canUndo, false);
  assert.match(h.undoWhy, /Lantern/);
});

test('a seat the host opened that nobody took is dropped by End game, Play again and Restart', () => {
  for (const type of ['abandon', 'restart']) {
    const room = newRoom('ABCDEF', 'HK'); const ids = [];
    for (let i = 0; i < 6; i++) ids.push(reduce(room, { anon: true }, { type: 'join', name: `P${i}`, hostKey: i === 0 ? 'HK' : undefined }).data.playerId);
    const A = (m) => { const r = reduce(room, { playerId: ids[0] }, m); assert.ok(r.ok, `${m.type}: ${r.error}`); };
    A({ type: 'start' }); A({ type: 'kick', id: ids[5] });
    assert.equal(room.players.find((p) => p.id === ids[5]).open, true);
    A({ type });
    assert.ok(!room.players.some((p) => p.id === ids[5]), `${type} drops the open seat`);
    if (type === 'abandon') { assert.ok(reduce(room, { anon: true }, { type: 'join', name: 'P5' }).ok, 'P5 can come back under their own name'); A({ type: 'start' }); }
    assert.equal(room.game.n, type === 'abandon' ? 6 : 5);
  }
});

test('a Host who leads can pick quickly: picks are not refused as stale (no rev on pick)', () => {
  const src = fs.readFileSync(new URL('../public/js/app.js', import.meta.url), 'utf8');
  const set = src.match(/const HOST_REV = new Set\(\[([^\]]*)\]\)/)[1];
  assert.doesNotMatch(set, /'pick'/);
});
