// Game Night: the pieces from its own front page (games/hub/tools/art/objects.js), so the panel is the table it opens.
// The hand fans out, the dice roll in and the pawns hop up beside them as it arrives.
import * as THREE from 'three';
import { card, coin, die, pawn } from '../../../../../games/hub/tools/art/objects.js';
import { out, smooth, clamp } from './kit.js';

const WHITE = '#f6f5f2', INK = '#1d1b26', FLOOR = -1;
// Each one: what it is, where it rests, how far round it is turned, and when it arrives. The same pieces as its table, closer together.
const DICE = [
  { make: () => die('#e5484d', [5, 1, 3, 2, 6, 4]), at: [-1.25, FLOOR + 0.65, 1.05], turn: 0.45, wait: 0.1, roll: -1 },
  { make: () => die(WHITE, [3, 6, 2, 4, 1, 5], INK), at: [-2.1, FLOOR + 0.65, -0.1], turn: -0.2, wait: 0.22, roll: -1 },
];
const PAWNS = [
  { make: () => pawn('#f5b82e'), at: [1.45, FLOOR, 0.75], wait: 0.3 },
  { make: () => pawn('#4f7df5'), at: [2.2, FLOOR, -0.15], wait: 0.42 },
];
const COINS = [[coin(), [0.3, FLOOR + 0.11, 1.5]], [coin('#e5484d'), [0.4, FLOOR + 0.33, 1.45]]];
const HAND = [() => card('A', 's', { back: true }), () => card('K', 'h', { back: true }), () => card('Q', 'd', { ground: '#2fb187', ink: WHITE, back: true })];

export function games() {
  const g = new THREE.Group(), all = new THREE.Group();
  const cards = HAND.map((make) => make()), dice = DICE.map((d) => ({ ...d, it: d.make() })), pawns = PAWNS.map((p) => ({ ...p, it: p.make() }));
  for (const [it, at] of COINS) it.position.set(...at);
  all.add(...cards, ...[...dice, ...pawns].map((p) => p.it), ...COINS.map(([it]) => it));
  all.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; });
  const act = (t) => {
    const fan = 0.3 * out(t * 1.25);
    cards.forEach((c, i) => { const a = (i - 1) * fan; c.position.set(Math.sin(a) * 2.4, Math.cos(a) * 2.4 - 2.05, i * 0.09 - 0.5); c.rotation.set(-0.08, 0, -a); });
    for (const { it, at: [x, y, z], turn, wait, roll } of dice) {
      const u = clamp((t - wait) / 0.6), left = 1 - out(u), hop = Math.abs(Math.cos(u * Math.PI * 1.5)) * (1 - smooth(u)) * 2;
      it.visible = t > wait; it.position.set(x + left * 1.4 * roll, y + hop, z); it.rotation.set(left * 8, turn + left * 2, left * 5 * roll);
    }
    for (const { it, at: [x, y, z], wait } of pawns) {
      const u = clamp((t - wait) / 0.4);
      it.visible = t > wait; it.position.set(x, y + Math.sin(Math.PI * smooth(u)) * 0.7, z); it.rotation.z = Math.sin(Math.PI * u) * -0.16;
    }
  };
  act(1); all.position.y = -FLOOR; g.add(all);
  g.rotation.y = -0.12; g.scale.setScalar(0.66);
  return { group: g, height: 2.4, act };
}
