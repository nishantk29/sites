// Adwa's jointed figures: the pieces they are cut from (rig.js), the poses (joints.js) and the sheet they are painted on. Nothing is drawn.
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildArmy } from '../public/js/engine/timeline.js';
import { UNITS, FOLK, DURATION } from '../public/js/adwa/battle.js';
import { CAPTIONS } from '../public/js/adwa/land.js';
import { tables, unitMoves, figureMove } from '../public/js/adwa/moves.js';
import { manJoints, horseJoints, gunJoints } from '../public/js/adwa/joints.js';
import { RIGS, KINDS, PARTS, SOLE, rigTable, whereIs } from '../public/js/adwa/rig.js';
import { CAST } from '../public/js/adwa/puppets.js';
import { layout, SHEET } from '../public/js/adwa/sprites.js';

const army = [...buildArmy(UNITS, 1896), ...buildArmy(FOLK, 7)], paced = tables(army, DURATION);
// Who is seen in which unit, as painting.js deals them out, and the rig he is cut from where that has another name.
const HOLDS = { horse: ['horse'], gun: ['gun'], court: ['court', 'tablet', 'rifle'], water: ['water'], captive: ['captive'], foot: ['rifle', 'spear', 'chief', 'pennant'], askari: ['side', 'sabre', 'flag'], italian: ['side', 'sabre', 'flag'], staff: ['side', 'sabre', 'flag'] };
const rigOf = (hold) => ({ water: 'tablet', captive: 'side' })[hold] || hold;
const pose = (hold, m, f, t, a) => (hold === 'horse' ? horseJoints(m, f, 5.6, 1, t, a) : hold === 'gun' ? gunJoints(m, 4, a) : manJoints(hold, m, f, 4.6, 1, t, a));
const overlap = (a, b) => a[0] < b[0] + b[2] && b[0] < a[0] + a[2] && a[1] < b[1] + b[3] && b[1] < a[1] + a[3];

test('no two pictures share a place on the sheet or on a plate, and everything is on it', () => {
  const at = Object.entries(layout(CAPTIONS));
  for (const [name, [x, y, w, h]] of at) assert.ok(x >= 0 && y >= 0 && x + w <= SHEET.w && y + h <= SHEET.h, `${name} runs off the sheet`);
  at.forEach(([name, box], i) => { for (const [other, there] of at.slice(i + 1)) assert.ok(!overlap(box, there), `${name} lies on ${other}`); });
  for (const kind of KINDS) {
    const own = Object.entries(RIGS[kind].parts).filter(([, p]) => !p.like).map(([name, p]) => [name, [...p.spot, p.box[2], p.box[3]]]);
    own.forEach(([name, box], i) => { for (const [other, there] of own.slice(i + 1)) assert.ok(!overlap(box, there), `${kind}: ${name} lies on ${other}`); });
  }
});

test('every rig is whole: each piece hangs from one it has, is drawn once, and is painted or borrows a picture of its own size', () => {
  for (const [name, [kind]] of Object.entries(CAST)) assert.ok(RIGS[kind], `${name} is cut from ${kind}`);
  for (const kind of KINDS) {
    const { parts, order } = RIGS[kind];
    assert.ok(order.length <= PARTS && new Set(order).size === order.length, kind);
    for (const name of order) assert.ok(parts[name], `${kind} has no ${name}`);
    for (const [name, p] of Object.entries(parts)) {
      if (p.from) assert.ok(parts[p.from], `${kind}: ${name}`);
      if (p.like) assert.deepEqual(parts[p.like].box, p.box, `${kind}: ${name} is not the size of ${p.like}`);
    }
  }
  assert.ok(rigTable().every(Number.isFinite));
});

test('nobody snaps from one pose to another: no hand, foot, head or weapon ever moves faster than it could', () => {
  // In units of the drawing a second. A man is about 160 of them high, so a metre is close to 95.
  const LIMIT = { foreR: 1100, foreF: 1100, shinA: 720, shinB: 720, head: 420, tool: 1900, shankA: 420, cannonA: 420, neck: 200, spear: 400, body: 260 }, STEP = 1 / 30;
  army.forEach((unit, ui) => {
    const ranked = [...unit.figures].sort((a, b) => a.falls - b.falls), some = new Set([ranked[0], ranked[ranked.length >> 2], ranked[ranked.length - 1]]);
    for (const f of some) {
      const cast = HOLDS[unit.kind].map((hold) => {
        const { parts } = RIGS[rigOf(hold)], end = (name, y) => [name, [parts[name].at[0], y]];
        const ends = hold === 'horse' ? [end('shankA', 178), end('cannonA', 178), ['neck', [10, 70]], end('spear', 0)] : hold === 'gun' ? [['body', [6, 130]]] : [end('foreR', 125), end('foreF', 125), end('shinA', 178), end('shinB', 178), end('head', 20), ...(parts.tool ? [end('tool', parts.tool.at[1] + parts.tool.box[1])] : [])];
        return { hold, rig: rigOf(hold), ends, was: ends.map(() => null), a: new Float32Array(16) };
      });
      const m = {}; let moves;
      for (let t = 0; t <= DURATION; t += STEP) {
        moves = unitMoves(unit, paced[ui], t, moves); figureMove(unit, f, moves, t, m);
        for (const one of cast) {
          pose(one.hold, m, f, t, one.a);
          one.ends.forEach(([name, point], i) => {
            const [x, y] = whereIs(one.rig, name, point, one.a), was = one.was[i];
            assert.ok(Number.isFinite(x + y), `${unit.id} ${one.hold} ${name} at ${t.toFixed(2)}s`);
            if (was) { const v = Math.hypot(x - was[0], y - was[1]) / STEP; assert.ok(v < LIMIT[name], `${unit.id} at ${t.toFixed(2)}s: the ${name} of a ${one.hold} goes ${v.toFixed(0)}`); }
            one.was[i] = [x, y];
          });
        }
      }
    }
  });
});

test('feet stand on the ground: both when he stands, one at least when he goes, and never below it', () => {
  army.forEach((unit, ui) => {
    if (unit.kind === 'horse' || unit.kind === 'gun') return;
    const f = unit.figures[0], a = new Float32Array(16), m = {};
    for (let t = 0; t < Math.min(DURATION, f.falls); t += 0.37) for (const hold of HOLDS[unit.kind]) {
      figureMove(unit, f, unitMoves(unit, paced[ui], t), t, m); pose(hold, m, f, t, a);
      const { parts } = RIGS[rigOf(hold)], feet = ['shinA', 'shinB'].map((n) => whereIs(rigOf(hold), n, [parts[n].at[0], SOLE], a, [0, 0])[1]);
      assert.ok(Math.max(...feet) < SOLE + 0.5 && Math.max(...feet) > SOLE - 5, `${unit.id} ${hold} at ${t.toFixed(1)}s: ${feet}`);
      if (m.go === 0) assert.ok(Math.min(...feet) > SOLE - 5, `${unit.id} ${hold} stands at ${t.toFixed(1)}s: ${feet}`);
    }
  });
});

test('a man who aims has both hands on his rifle and points it ahead of him', () => {
  const still = { move: { beat: 0, stride: 1 }, go: 0, hot: 0, fight: 1, since: -1, down: 0, round: 0.33, seconds: 3 }, a = new Float32Array(16);
  for (const kind of ['rifle', 'side']) for (const f of army.find((u) => u.kind === (kind === 'side' ? 'italian' : 'foot')).figures) {
    manJoints(kind, still, f, 4.6, 1, 2, a);
    const { parts } = RIGS[kind], butt = parts.tool.at, grip = whereIs(kind, 'tool', butt, a, [0, 0]), muzzle = whereIs(kind, 'tool', [butt[0], butt[1] - 90], a, [0, 0]), hand = whereIs(kind, 'foreF', [parts.foreF.at[0], parts.foreF.at[1] + 20], a, [0, 0]);
    const long = Math.hypot(muzzle[0] - grip[0], muzzle[1] - grip[1]), off = Math.abs((hand[0] - grip[0]) * (muzzle[1] - grip[1]) - (hand[1] - grip[1]) * (muzzle[0] - grip[0])) / long;
    assert.ok(off < 8, `${kind}: the front hand is ${off.toFixed(1)} from the barrel`);
    assert.ok(muzzle[0] < grip[0] - 80 && Math.abs(muzzle[1] - grip[1]) < 30, `${kind}: it points ahead, about level`);
  }
});
