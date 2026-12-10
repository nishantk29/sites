// Rules approved by Nishant on 2026-12-10: the Doctor can't protect the same player two nights running (a setting, on by
// default), a tied day vote condemns nobody, and the parity and Executioner cases from the open-source logic check.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { resolveNight, checkWin, nightScript, stepScript, rulesOf, DEFAULT_RULES, lastProtectOf } from '../public/js/engine.js';
import { newRoom, reduce, viewForHost } from '../public/js/room.js';
import { SETUP_ADVANCED_DEFAULTS } from '../public/js/config-defaults.js';
import { roleGuide } from '../public/js/role_guide.js';
import { stepBody } from '../public/js/host-timeline.js';

const host = { host: true };
function mk(spec, phase = 'night') {
  const room = newRoom('TEST', 'hostkey-secret');
  for (const [name, roleId] of spec) {
    assert.ok(reduce(room, { anon: true }, { type: 'join', name }).ok);
    room.players.find((p) => p.name === name).roleId = roleId;
  }
  room.phase = phase; room.night = 1; room.day = 0;
  return room;
}
const P = (room, name) => room.players.find((p) => p.name === name);
const id = (room, name) => P(room, name).id;
const town = (n) => Array.from({ length: n }, (_, i) => [`V${i + 1}`, 'villager']);
const docKey = (room) => nightScript(room).find((s) => s.type === 'protect').key;

// Night: the Mafia go for `victim`, the Doctor protects `saved`. Then day, then the next night.
function night(room, victim, saved) {
  const acts = { 'meeting:mafia': { targets: victim ? [id(room, victim)] : [] } };
  acts[docKey(room)] = { targets: saved ? [id(room, saved)] : [] };
  resolveNight(room, acts);
}
function nextNight(room) {
  if (room.phase === 'day') assert.ok(reduce(room, host, { type: 'noCondemn' }).ok);
  assert.ok(reduce(room, host, { type: 'startNight' }).ok);
}

describe('Doctor can’t repeat (on by default)', () => {
  test('the setting is on by default, and a room saved without it reads as on', () => {
    assert.equal(DEFAULT_RULES.doctorNoRepeat, true);
    assert.equal(SETUP_ADVANCED_DEFAULTS.doctorNoRepeat, true);
    const room = mk([['M', 'mafia'], ['Doc', 'doctor'], ...town(4)]);
    delete room.config.rules.doctorNoRepeat; // an old saved room
    assert.equal(rulesOf(room).doctorNoRepeat, true);
  });

  test('night 1 protects A; night 2 on A is ignored, so A dies', () => {
    const room = mk([['M', 'mafia'], ['Doc', 'doctor'], ['A', 'villager'], ...town(4)]);
    night(room, 'V1', 'A');
    assert.ok(P(room, 'V1').alive === false && P(room, 'A').alive);
    nextNight(room);
    night(room, 'A', 'A');
    assert.equal(P(room, 'A').alive, false, 'a repeat protection saves nobody');
    assert.ok(room.lastReport.notes.some((n) => /last night too/.test(n)), 'the Host is told why');
  });

  test('with the setting off, night 2 on A saves A', () => {
    const room = mk([['M', 'mafia'], ['Doc', 'doctor'], ['A', 'villager'], ...town(4)]);
    assert.ok(reduce(room, host, { type: 'setConfig', rules: { doctorNoRepeat: false } }).error, 'mid-game: refused');
    room.config.rules.doctorNoRepeat = false;
    night(room, 'V1', 'A');
    nextNight(room);
    night(room, 'A', 'A');
    assert.equal(P(room, 'A').alive, true);
  });

  test('the setting can be changed in the lobby', () => {
    const room = mk([['M', 'mafia'], ['Doc', 'doctor'], ...town(4)], 'lobby');
    assert.ok(reduce(room, host, { type: 'setConfig', rules: { doctorNoRepeat: false } }).ok);
    assert.equal(rulesOf(room).doctorNoRepeat, false);
  });

  test('a skipped night or an ignored repeat frees the player again; another player is always fine', () => {
    const room = mk([['M', 'mafia'], ['Doc', 'doctor'], ['A', 'villager'], ['B', 'villager'], ...town(4)]);
    night(room, null, 'A');
    nextNight(room);
    night(room, 'A', 'B'); // the Doctor moves on to B, so A is unprotected and dies
    assert.equal(P(room, 'A').alive, false);
    nextNight(room);
    night(room, 'B', null); // a skip
    assert.equal(P(room, 'B').alive, false);
    const room2 = mk([['M', 'mafia'], ['Doc', 'doctor'], ['A', 'villager'], ...town(4)]);
    night(room2, null, 'A');
    nextNight(room2);
    night(room2, null, 'A'); // ignored repeat
    assert.equal(lastProtectOf(room2, nightScript(room2).find((s) => s.type === 'protect')), null);
    nextNight(room2);
    night(room2, 'A', 'A'); // allowed again
    assert.equal(P(room2, 'A').alive, true);
  });

  test('two Doctors each remember their own pick', () => {
    const room = mk([['M', 'mafia'], ['D1', 'doctor'], ['D2', 'doctor'], ['A', 'villager'], ...town(4)]);
    const keys = nightScript(room).filter((s) => s.type === 'protect').map((s) => s.key);
    assert.equal(keys.length, 2);
    resolveNight(room, { [keys[0]]: { targets: [id(room, 'A')] } });
    nextNight(room);
    resolveNight(room, { 'meeting:mafia': { targets: [id(room, 'A')] }, [keys[1]]: { targets: [id(room, 'A')] } });
    assert.equal(P(room, 'A').alive, true, 'the second Doctor did not protect A last night');
  });

  test('the Host is warned on the card, and the private note names last night’s player', () => {
    const room = mk([['M', 'mafia'], ['Doc', 'doctor'], ['A', 'villager'], ...town(4)]);
    night(room, null, 'A');
    nextNight(room);
    const step = nightScript(room).find((s) => s.type === 'protect');
    assert.ok(stepScript(step, room).notes.some((n) => n.includes('Last night they protected A')));
    const v = viewForHost(room);
    const html = stepBody(v, v.script.find((s) => s.type === 'protect'), { actions: {}, picks: {} });
    assert.match(html, /Not the same player as last night/);
    assert.doesNotMatch(html.split('</p>')[0], /\bA\b/, 'the table-safe line names nobody');
  });

  test('a new game forgets last night', () => {
    const room = mk([['M', 'mafia'], ['Doc', 'doctor'], ['A', 'villager'], ...town(4)]);
    night(room, null, 'A');
    assert.ok(Object.keys(room.lastProtect).length);
    assert.ok(reduce(room, host, { type: 'restart' }).ok);
    assert.deepEqual(room.lastProtect, {});
  });

  test('the Doctor’s phone guide states the rule only when it is on', () => {
    const on = roleGuide('doctor', { ...DEFAULT_RULES });
    const off = roleGuide('doctor', { ...DEFAULT_RULES, doctorNoRepeat: false });
    const text = (g) => JSON.stringify(g);
    assert.match(text(on), /two nights in a row/);
    assert.doesNotMatch(text(off), /two nights in a row/);
  });
});

describe('tied day vote', () => {
  test('No one condemns nobody, and the night can start', () => {
    const room = mk([['M', 'mafia'], ...town(5)], 'day');
    room.day = 1;
    assert.ok(reduce(room, host, { type: 'noCondemn' }).ok);
    assert.ok(room.players.every((p) => p.alive));
    assert.ok(reduce(room, host, { type: 'startNight' }).ok);
  });
});

describe('parity', () => {
  test('2 Mafia and 2 Town alive after a condemn: the Mafia win at once', () => {
    const room = mk([['M1', 'mafia'], ['M2', 'mafia'], ...town(3)], 'day');
    room.day = 1;
    assert.ok(reduce(room, host, { type: 'condemn', playerId: id(room, 'V1') }).ok);
    assert.equal(room.phase, 'over');
    assert.equal(room.winner.side, 'mafia');
  });
  test('1 Mafia, 1 Town and 1 Serial Killer: no winner yet', () => {
    const room = mk([['M', 'mafia'], ['V', 'villager'], ['SK', 'killer']], 'day');
    assert.equal(checkWin(room), null);
  });
});

describe('Executioner', () => {
  test('an Executioner who dies at night gets no side win when the target is condemned next day', () => {
    const room = mk([['M', 'mafia'], ['Ex', 'executioner'], ['T', 'villager'], ...town(3)]);
    P(room, 'Ex').target = id(room, 'T');
    resolveNight(room, { 'meeting:mafia': { targets: [id(room, 'Ex')] } });
    assert.equal(P(room, 'Ex').alive, false);
    assert.ok(reduce(room, host, { type: 'condemn', playerId: id(room, 'T') }).ok);
    assert.equal(room.sideWins.length, 0);
  });
  test('a target who dies at night first still turns a living Executioner into a Jester (v8)', () => {
    const room = mk([['M', 'mafia'], ['Ex', 'executioner'], ['T', 'villager'], ...town(3)]);
    P(room, 'Ex').target = id(room, 'T');
    resolveNight(room, { 'meeting:mafia': { targets: [id(room, 'T')] } });
    assert.equal(P(room, 'T').alive, false);
    nextNight(room);
    resolveNight(room, {});
    assert.ok(reduce(room, host, { type: 'condemn', playerId: id(room, 'Ex') }).ok);
    assert.ok(room.sideWins.some((w) => w.id === id(room, 'Ex')), 'the converted Executioner wins as a Jester');
  });
});
