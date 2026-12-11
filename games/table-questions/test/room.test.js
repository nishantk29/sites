// Table Questions in a room: every phone sees the same card, double taps do not skip a card, the Host changes the
// level, people can join and leave at any time, and the stored state is plain data.
import assert from 'node:assert/strict';
import test from 'node:test';
import { room, cardOf } from '../public/js/room.js';
import { cardsFor, mulberry32 } from '../public/js/engine.js';

const seq = (...values) => { let i = 0; return () => values[i++ % values.length]; };

function seated(n = 3) {
  const r = room.newRoom('ABCDEF', 'key');
  const ids = [];
  for (let i = 0; i < n; i++) {
    const out = room.reduce(r, {}, { type: 'join', name: `P${i}`, hostKey: i === 0 ? 'key' : undefined }, 0, seq(0.3));
    ids.push(out.data.playerId);
  }
  return { r, ids, all: new Set(ids) };
}

const say = (t, id, msg) => room.reduce(t.r, { playerId: id, connected: t.all }, msg, 0, seq(0.4, 0.6, 0.1, 0.9));
const look = (t, id) => room.viewFor(t.r, { playerId: id }, t.all, 0);

function started(n = 3, settings) {
  const t = seated(n);
  if (settings) assert.equal(say(t, t.ids[0], { type: 'settings', settings }).ok, true);
  assert.equal(say(t, t.ids[0], { type: 'start' }).ok, true);
  return t;
}

test('the Host picks the crowd and level in the lobby; bad values are refused', () => {
  const t = seated();
  assert.match(say(t, t.ids[1], { type: 'settings', settings: { crowd: 'friends' } }).error, /Only the Host/);
  assert.match(say(t, t.ids[0], { type: 'settings', settings: { crowd: 'aliens' } }).error, /family or friends/);
  assert.match(say(t, t.ids[0], { type: 'settings', settings: { level: 'spicy' } }).error, /level/);
  assert.equal(say(t, t.ids[0], { type: 'settings', settings: { crowd: 'friends', level: 'silly' } }).ok, true);
  assert.deepEqual(look(t, t.ids[2]).lobby.settings, { crowd: 'friends', level: 'silly' });
});

test('every phone sees the same card from the chosen crowd and level', () => {
  const t = started(3, { crowd: 'friends', level: 'deeper' });
  const views = t.ids.map((id) => look(t, id).game);
  assert.ok(views[0].card);
  for (const v of views) assert.deepEqual(v, views[0]);
  assert.equal(views[0].card.crowd, 'friends');
  assert.ok(cardsFor('friends', 'deeper').some((c) => c.id === views[0].card.id));
  assert.equal(look(t, t.ids[0]).lobby.roundWord, 'game');
});

test('anyone can tap Next question; a second tap on the same card does nothing', () => {
  const t = started();
  const first = cardOf(t.r.game);
  assert.equal(say(t, t.ids[2], { type: 'next', card: first }).ok, true);
  const second = cardOf(t.r.game);
  assert.notEqual(second, first);
  // Another phone also tapped Next on the first card, a moment later.
  assert.equal(say(t, t.ids[1], { type: 'next', card: first }).ok, true);
  assert.equal(cardOf(t.r.game), second);
  assert.equal(say(t, t.ids[1], { type: 'pass', card: first }).ok, true);
  assert.equal(cardOf(t.r.game), second);
});

test('Pass moves the card to the bottom of the deck: it comes back only after the rest', () => {
  const t = started();
  const passed = cardOf(t.r.game);
  assert.equal(say(t, t.ids[1], { type: 'pass', card: passed }).ok, true);
  const deck = t.r.game.decks[t.r.game.level];
  assert.equal(deck.queue.at(-1), passed);
  assert.notEqual(deck.current, passed);
});

test('a deck runs through every card before any repeats', () => {
  const t = started(2, { level: 'warmup' });
  const total = cardsFor('family', 'warmup').length;
  const seen = new Set([cardOf(t.r.game)]);
  for (let i = 1; i < total; i++) {
    say(t, t.ids[i % 2], { type: 'next', card: cardOf(t.r.game) });
    seen.add(cardOf(t.r.game));
  }
  assert.equal(seen.size, total);
});

test('only the Host changes the level; each level keeps its place', () => {
  const t = started();
  const warm = cardOf(t.r.game);
  assert.match(say(t, t.ids[1], { type: 'level', level: 'silly' }).error, /Only the Host/);
  assert.match(say(t, t.ids[0], { type: 'level', level: 'nope' }).error, /level/);
  assert.equal(say(t, t.ids[0], { type: 'level', level: 'silly' }).ok, true);
  assert.equal(look(t, t.ids[2]).game.level, 'silly');
  assert.ok(cardsFor('family', 'silly').some((c) => c.id === cardOf(t.r.game)));
  assert.equal(say(t, t.ids[0], { type: 'level', level: 'warmup' }).ok, true);
  assert.equal(cardOf(t.r.game), warm);
});

test('Pick someone chooses a player in the room, and everyone sees who', () => {
  const t = started();
  assert.equal(say(t, t.ids[1], { type: 'pick' }).ok, true);
  const picked = look(t, t.ids[2]).game.picked;
  assert.ok(t.ids.includes(picked.id));
  assert.equal(picked.n, 1);
  say(t, t.ids[2], { type: 'pick' });
  assert.equal(t.r.game.picked.n, 2);
  // A new card clears the pick.
  say(t, t.ids[0], { type: 'next', card: cardOf(t.r.game) });
  assert.equal(t.r.game.picked, null);
});

test('someone who joins mid-game sits down at once and sees the card', () => {
  const t = started(2);
  const out = room.reduce(t.r, {}, { type: 'join', name: 'Late' }, 0, seq(0.5));
  assert.equal(out.ok, true);
  assert.equal(out.data.waiting, false);
  const id = out.data.playerId;
  t.all.add(id);
  const v = look(t, id);
  assert.equal(v.me.waiting, false);
  assert.equal(v.game.card.id, cardOf(t.r.game));
  assert.ok(t.r.game.players.some((p) => p.id === id));
  assert.equal(say(t, id, { type: 'next', card: cardOf(t.r.game) }).ok, true);
});

test('a player can leave or be removed mid-game; the Host passes on and play goes on', () => {
  const t = started(3);
  t.r.game.picked = { id: t.ids[2], name: 'P2', n: 1 };
  assert.equal(say(t, t.ids[0], { type: 'kick', id: t.ids[2] }).ok, true);
  assert.equal(t.r.game.picked, null);
  assert.equal(t.r.game.players.length, 2);
  t.all.delete(t.ids[2]);
  assert.equal(say(t, t.ids[0], { type: 'leave' }).ok, true);
  t.all.delete(t.ids[0]);
  assert.equal(t.r.players.find((p) => p.host).id, t.ids[1]);
  assert.equal(say(t, t.ids[1], { type: 'next', card: cardOf(t.r.game) }).ok, true);
});

test('the Host can end the game and start again with other settings', () => {
  const t = started();
  assert.match(say(t, t.ids[0], { type: 'start' }).error, /Finish this game/);
  assert.equal(say(t, t.ids[0], { type: 'lobby' }).ok, true);
  assert.equal(say(t, t.ids[0], { type: 'settings', settings: { crowd: 'friends' } }).ok, true);
  assert.equal(say(t, t.ids[0], { type: 'start' }).ok, true);
  assert.equal(t.r.game.crowd, 'friends');
});

test('the stored game is plain data, so the room server can keep it', () => {
  const t = started();
  say(t, t.ids[0], { type: 'pass', card: cardOf(t.r.game) });
  say(t, t.ids[0], { type: 'level', level: 'mix' });
  assert.deepEqual(JSON.parse(JSON.stringify(t.r)), t.r);
});

test('Pick someone never names the same person twice running', () => {
  const t = started(3);
  const rng = mulberry32(11);
  let last = null;
  for (let i = 0; i < 60; i++) {
    assert.equal(room.reduce(t.r, { playerId: t.ids[0], connected: t.all }, { type: 'pick' }, 0, rng).ok, true);
    const { id } = t.r.game.picked;
    assert.notEqual(id, last, `repeat at pick ${i}`);
    last = id;
  }
});

test('only the Host starts a new round, and it clears the pick', () => {
  const t = started(3);
  say(t, t.ids[1], { type: 'pick' });
  assert.match(say(t, t.ids[1], { type: 'reshuffle' }).error, /Only the Host/);
  assert.equal(say(t, t.ids[0], { type: 'reshuffle' }).ok, true);
  assert.equal(t.r.game.picked, null);
  assert.ok(cardOf(t.r.game));
});

test('Settings during a game keep the game going; the new audience waits for the next game', () => {
  const t = started(3);
  const card = cardOf(t.r.game);
  assert.equal(say(t, t.ids[0], { type: 'settings', settings: { crowd: 'friends' } }).ok, true);
  assert.equal(look(t, t.ids[1]).game.crowd, 'family');
  assert.equal(cardOf(t.r.game), card);
  assert.equal(look(t, t.ids[1]).lobby.settings.crowd, 'friends');
});
