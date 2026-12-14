// The TV screen must never show a secret. viewForTv (room.js) is the only thing a TV socket is ever sent, so these tests
// serialize it in every phase of seeded games and check it against the room's secrets, and check the wire path
// (messagesFor and the Worker) gives a TV socket nothing else and lets it do nothing.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { newRoom, reduce, viewForTv, viewForHost, messagesFor } from '../public/js/room.js';
import { ROLES } from '../public/js/roles.js';
import { withEntropy, seededEntropy } from '../public/js/entropy.js';
import { pickNightActions, rng } from '../scripts/sim-lib.mjs';

const H = (room, a) => reduce(room, { host: true }, a);
const NAMES = ['Zed Quill', 'Ona Brisk', 'Tam Wick', 'Ivo Marsh', 'Lux Fern', 'Pia Dunn', 'Kit Moss', 'Ari Cole'];
const SECRET_NOTE = 'CANARY-NOTE-7731';
const SECRET_TAG = 'red';
const ROLE_SETS = [
  ['mafia', 'doctor', 'cop', 'villager', 'villager', 'villager', 'villager', 'villager'],
  ['mafia', 'mafia', 'doctor', 'detective', 'villager', 'villager', 'villager', 'villager'],
];
const roleWords = [...new Set(ROLES.flatMap((r) => [r.id, r.name]))].filter((w) => w.length > 3);

// Every key path the TV may ever carry, per phase. Anything else is a leak by definition.
const KEYS = {
  base: ['kind', 'code', 'gameNo', 'phase', 'theme'],
  lobby: ['names'],
  day: ['day', 'players', 'alive', 'nightDeaths', 'dawn', 'condemned', 'stage', 'now'],
  over: ['day', 'players', 'alive', 'nightDeaths', 'dawn', 'condemned', 'winner'],
};
const allowed = (phase) => new Set([...KEYS.base, ...(phase === 'lobby' ? KEYS.lobby : ['night', 'dealt'].includes(phase) ? [] : phase === 'over' ? KEYS.over : KEYS.day)]);

function playGame(seed, roles) {
  const t = 1_800_000_000_000;
  return withEntropy(seededEntropy([seed, seed + 1, seed + 2, seed + 3], t), () => {
    const room = newRoom('TVTEST', 'hostkey-SECRET-xyz');
    room.nightVersion = 10;
    const frames = [];
    const snap = (label) => frames.push({ label, room: structuredClone(room), tv: JSON.parse(JSON.stringify(viewForTv(room))) });
    for (const n of NAMES) assert.ok(reduce(room, { anon: true }, { type: 'join', name: n }).ok);
    snap('lobby');
    assert.ok(H(room, { type: 'setConfig', roles, mode: 'app', deckStyle: 'random', cardFlow: 'claim' }).ok);
    assert.ok(H(room, { type: 'deal' }).ok); snap('dealt');
    for (const p of room.players) { H(room, { type: 'setNote', playerId: p.id, note: SECRET_NOTE }); H(room, { type: 'toggleTag', playerId: p.id, tag: SECRET_TAG }); }
    const R = rng(seed);
    for (let round = 0; round < 6 && room.phase !== 'over'; round++) {
      assert.ok(H(room, { type: 'startNight' }).ok); snap(`night ${round + 1}`);
      const actions = pickNightActions(R, viewForHost(room, new Set()), { skip: 0.1 });
      H(room, { type: 'nightUi', ui: { n: room.night, actions, picks: {} } }); snap(`night ${round + 1} picks`);
      const r = H(room, { type: 'submitNight', actions });
      if (!r.ok) { H(room, { type: 'submitNight', actions: {} }); }
      snap(`day ${room.day}`);
      if (room.phase !== 'day') continue;
      H(room, { type: 'dayStage', stage: 'talk', minutes: 5 }); snap(`talk ${room.day}`);
      H(room, { type: 'dayStage', stage: 'vote' }); snap(`vote ${room.day}`);
      const alive = room.players.filter((p) => p.alive);
      const c = H(room, { type: 'condemn', playerId: alive[R.int(alive.length)].id }); snap(`condemned ${room.day}`);
      for (const pr of [...room.pending]) H(room, { type: 'resolvePending', pendingId: pr.id, targetId: room.players.find((p) => p.alive)?.id });
      void c;
    }
    if (room.phase !== 'over') { H(room, { type: 'declareWinner', side: 'draw' }); }
    snap('end');
    return frames;
  });
}

describe('TV view: no secret in any phase of seeded games', () => {
  for (const [i, roles] of ROLE_SETS.entries()) for (const seed of [11, 202, 3303]) {
    test(`set ${i} seed ${seed}`, () => {
      const frames = playGame(seed, roles);
      const phases = new Set(frames.map((f) => f.tv.phase));
      for (const ph of ['lobby', 'dealt', 'night', 'day']) assert.ok(phases.has(ph), `reached ${ph}`);
      for (const f of frames) {
        const { room, tv } = f; const json = JSON.stringify(tv); const bare = json.replace(/"(theme|winner|phase)":"[a-z]+"/g, ''); // the winning side is public and may share a word with a role id
        // 1. only the allowed keys, and nothing nested beyond players
        const ok = allowed(tv.phase);
        for (const k of Object.keys(tv)) assert.ok(ok.has(k), `${f.label}: key ${k} is not allowed on the TV`);
        for (const p of tv.players || []) assert.deepEqual(Object.keys(p).sort(), ['alive', 'name'], `${f.label}: a tile carries only a name and in/out`);
        if (tv.stage) assert.ok(Object.keys(tv.stage).every((k) => ['step', 'minutes', 'startedAt'].includes(k)));
        // 2. canaries: no token, host key, note, tag, role id or role name for anyone in play
        assert.ok(!json.includes('hostkey') && !json.includes(SECRET_NOTE), `${f.label}: host key or note on the TV`);
        for (const p of room.players) {
          assert.ok(!json.includes(p.token), `${f.label}: token`);
          assert.ok(!json.includes(p.id), `${f.label}: player id`);
          if (p.roleId) assert.ok(!bare.toLowerCase().includes(`"${p.roleId}"`), `${f.label}: role id ${p.roleId}`);
        }
        for (const w of roleWords) assert.ok(!new RegExp(`\\b${w}\\b`, 'i').test(json.replace(/"(theme|winner|phase)":"[a-z]+"/g, '')), `${f.label}: role word "${w}" on the TV`);
        // 3. night and dealt are one fixed shape with no player in it
        if (tv.phase === 'night' || tv.phase === 'dealt') assert.deepEqual(tv, { kind: 'tv', code: 'TVTEST', gameNo: 1, phase: tv.phase, theme: 'city' }, `${f.label}: neutral shape`);
        // 4. scramble: change every secret on a copy; the TV must come out byte-identical
        const c = structuredClone(room); const ids = c.players.map((p) => p.roleId);
        c.players.forEach((p, k) => { p.roleId = ids[(k + 3) % ids.length]; p.token = 'x' + k; p.note = 'other'; p.tags = ['blue']; p.target = null; p.card = null; });
        c.pending = [{ id: 'pz', playerId: c.players[0].id, text: 'secret' }]; c.usage = { a: 1 }; c.framed = ['q']; c.results = [{ night: 1, ids: [], text: 'secret' }]; c.nightUi = { secret: 1 }; c.hostKey = 'other';
        c.config.roles = ['jester']; c.config.customRoles = [];
        const noNow = (x) => JSON.stringify({ ...x, now: undefined }); // the clock reading is the only thing that differs between two calls
        assert.equal(noNow(viewForTv(c)), noNow(tv), `${f.label}: the TV depends on a secret`);
        // 5. the day's public facts are right: the dead are the ones the room says are dead
        if (tv.players) assert.deepEqual(tv.players.map((p) => p.alive), room.players.map((p) => p.alive));
      }
    });
  }

  test('winner is a public side name only (no reason text)', () => {
    const f = playGame(5, ROLE_SETS[0]).at(-1);
    if (f.tv.phase === 'over') assert.ok(['town', 'mafia', 'killer', 'cult', 'none', 'draw', 'other'].includes(f.tv.winner));
    assert.ok(!JSON.stringify(f.tv).includes('reason'));
  });
});

describe('TV view: the wire', () => {
  const room = (() => {
    const r = newRoom('WIRE01', 'hostkey-SECRET-xyz'); r.nightVersion = 10;
    for (const n of NAMES) reduce(r, { anon: true }, { type: 'join', name: n });
    H(r, { type: 'setConfig', roles: ROLE_SETS[0], mode: 'app', deckStyle: 'random', cardFlow: 'claim' }); H(r, { type: 'deal' });
    return r;
  })();
  test('a TV socket is sent exactly one TV view, never a graveyard, a host or a player view', () => {
    room.graveyard = [{ text: 'dead chat' }];
    const msgs = messagesFor(room, { who: 'tv' }, new Set(), true);
    assert.equal(msgs.length, 1); assert.equal(msgs[0].type, 'view'); assert.equal(msgs[0].view.kind, 'tv');
    assert.equal(messagesFor({ ...room, phase: 'over', winner: { side: 'town' } }, { who: 'tv' }, new Set(), true).length, 1, 'no game-over card with roles');
  });
  test('the Worker only listens to a TV socket: hello { tv: true } and nothing after it reaches the room', () => {
    const src = readFileSync(new URL('../src/worker.js', import.meta.url), 'utf8');
    assert.match(src, /msg\.tv === true/);
    const afterHello = src.indexOf("if (att.who === 'tv') return;");
    assert.ok(afterHello > src.indexOf("if (!att.who) return;") && afterHello < src.indexOf('---- end the game (host only)'), 'the TV guard sits right after the handshake, before every action');
    assert.ok(src.indexOf('msg.tv === true') < src.indexOf('msg.playerId'), 'a hello with tv never needs a host key or a seat');
  });
  test('the TV client sends only its hello', () => {
    const src = readFileSync(new URL('../public/js/tv.js', import.meta.url), 'utf8');
    assert.equal([...src.matchAll(/\.send\(/g)].length, 1);
    assert.match(src, /send\(JSON\.stringify\(\{ type: 'hello', tv: true \}\)\)/);
    assert.ok(!/data-a=/.test(src) && !/<button|<input|<a /.test(src), 'no control on the TV');
  });
});
