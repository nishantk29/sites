// The table: what every block weighs, where it starts and how it falls. No drawing here.
import { Body, Box, ContactMaterial, DistanceConstraint, Material, Plane, Quaternion, Sphere, Vec3, World } from 'cannon-es';

export const FLOOR = 0, STEP = 1 / 120, U = 0.56, BRICK = [0.92, 0.42, 0.5], PADDLE = [1.7, 0.3, 0.46], BALL = 0.3, FRUIT = 0.24;
export const C = { clay: '#E39A78', pine: '#9CCB8F', sky: '#8FB5E0', lilac: '#B9A6E0', gold: '#EFCB6A', teal: '#7FC6C0', rose: '#D9A3C7', moss: '#6FA35F', white: '#F7F6F2' };
const ROWS = [C.sky, C.pine, C.gold, C.clay, C.rose];
const turned = (x, z, ry, [cx, cz]) => [cx + x * Math.cos(ry) + z * Math.sin(ry), cz - x * Math.sin(ry) + z * Math.cos(ry)];

/** Everything on the table: a wall of bricks, a pile with one piece still falling, a line that follows its head, and the ball. */
export function layout() {
  const list = [], add = (kind, id, at, more) => list.push({ kind, id, at, turn: [0, 0, 0], ...more });
  ROWS.forEach((color, r) => { for (let i = 0; i < 4; i++) { const [x, z] = turned((i - 1.5) * (BRICK[0] + 0.012), 0, 0.2, [-1.95, -1.35]); add('brick', `brick${r}${i}`, [x, BRICK[1] / 2 + r * (BRICK[1] + 0.004), z], { color, turn: [0, 0.2, 0] }); } });
  const pile = [2.15, -1.2], piece = (id, color, cells, lift = 0, turn = [0, -0.16, 0]) => {
    const mx = cells.reduce((s, c) => s + c[0], 0) / cells.length, my = cells.reduce((s, c) => s + c[1], 0) / cells.length, [x, z] = turned((mx - 1.5) * U, 0, -0.16, pile);
    add('piece', id, [x, U / 2 + my * (U + 0.003) + lift, z], { color, turn, cells: cells.map(([a, b]) => [(a - mx) * U, (b - my) * U, 0]) });
  };
  piece('bar', C.sky, [[0, 0], [1, 0], [2, 0], [3, 0]]);
  piece('ell', C.clay, [[0, 1], [0, 2], [1, 1], [0, 3]]);
  piece('hook', C.pine, [[2, 1], [3, 1], [3, 2], [3, 3]]);
  piece('falling', C.lilac, [[1, 2], [2, 2], [1, 3], [2, 3]], 1.35);
  [[2.95, 1.5], [2.37, 1.62], [1.8, 1.75], [1.24, 1.62], [0.74, 1.32], [0.3, 0.94], [-0.2, 0.66], [-0.76, 0.6]].forEach(([x, z], i, all) => {
    const [bx, bz] = all[Math.max(0, i - 1)], [ax, az] = all[Math.min(all.length - 1, i + 1)]; add('link', `link${i}`, [x, U / 2, z], { color: i ? C.pine : C.moss, turn: [0, -Math.atan2(bz - az, bx - ax), 0] });
  });
  add('fruit', 'fruit', [3.55, FRUIT, 0.75], { color: C.clay });
  add('ball', 'ball', [-1.35, BALL, 1.15], { color: C.white });
  add('paddle', 'paddle', [-2.1, PADDLE[1] / 2, 2.15], { color: C.gold, turn: [0, 0.1, 0] });
  return list;
}
const MASS = { brick: 0.35, piece: 1.1, link: 0.4, fruit: 0.25, ball: 2.6, paddle: 0.9 }, SIZE = { brick: 0.62, piece: 1, link: 0.4, fruit: 0.3, ball: 0.35, paddle: 0.8 };
const half = ([x, y, z]) => new Vec3(x / 2, y / 2, z / 2);
function shapes(body, p) {
  if (p.kind === 'brick') body.addShape(new Box(half(BRICK))); if (p.kind === 'paddle') body.addShape(new Box(half(PADDLE)));
  if (p.kind === 'link') body.addShape(new Box(half([U * 0.96, U, U * 0.96]))); if (p.kind === 'ball') body.addShape(new Sphere(BALL)); if (p.kind === 'fruit') body.addShape(new Sphere(FRUIT));
  if (p.kind === 'piece') for (const c of p.cells) body.addShape(new Box(half([U * (p.id === 'falling' ? 0.93 : 1), U, U])), new Vec3(...c));
}
// Past an edge a piece loses most of its speed and is drawn back, faster the further out it is.
const inside = (at, v, low, high) => (at < low ? Math.max(Math.abs(v) * 0.35, (low - at) * 5) : at > high ? -Math.max(Math.abs(v) * 0.35, (at - high) * 5) : v);

export function table() {
  const world = new World({ gravity: new Vec3(0, -20, 0), allowSleep: true }), felt = new Material('felt'), gloss = new Material('gloss');
  world.solver.iterations = 14; world.solver.tolerance = 0.0005;
  world.addContactMaterial(new ContactMaterial(felt, gloss, { friction: 0.4, restitution: 0.15 })); world.addContactMaterial(new ContactMaterial(gloss, gloss, { friction: 0.3, restitution: 0.12 }));
  const ground = new Body({ mass: 0, material: felt }); ground.addShape(new Plane()); ground.quaternion.setFromEuler(-Math.PI / 2, 0, 0); world.addBody(ground);
  const pieces = layout().map((p) => {
    const round = p.kind === 'ball' || p.kind === 'fruit', body = new Body({ mass: MASS[p.kind], material: gloss, linearDamping: round ? 0.25 : 0.12, angularDamping: round ? 0.35 : 0.2, allowSleep: true, sleepSpeedLimit: 0.22, sleepTimeLimit: 0.35 });
    shapes(body, p); world.addBody(body); return { ...p, body };
  });
  const links = pieces.filter((p) => p.kind === 'link');
  links.slice(1).forEach((p, i) => { const gap = Math.hypot(p.at[0] - links[i].at[0], p.at[2] - links[i].at[2]); world.addConstraint(new DistanceConstraint(links[i].body, p.body, gap, 40)); });
  const home = (p) => { const b = p.body; b.position.set(...p.at); b.quaternion.copy(new Quaternion().setFromEuler(...p.turn, 'XYZ')); b.velocity.setZero(); b.angularVelocity.setZero(); b.sleep(); };
  pieces.forEach(home);
  const find = (id) => pieces.find((p) => p.id === id), ball = find('ball');
  let edge = null, scored = false;
  const bounds = (z, room) => { const far = (edge.near - z) / (edge.near - edge.far); return [edge.left[0] + (edge.left[1] - edge.left[0]) * far + room, edge.right[0] + (edge.right[1] - edge.right[0]) * far - room]; };
  return {
    world, pieces, find,
    /** The part of the table in the picture: near and far edges, and how far each side reaches at both. */
    fence(shape) { edge = shape; },
    knock(p, push, from = [0, 0, 0], spin = [0, 0, 0]) { const b = p.body; b.wakeUp(); b.applyImpulse(new Vec3(...push).scale(b.mass), new Vec3(...from)); b.angularVelocity.vadd(new Vec3(...spin), b.angularVelocity); },
    drop() { find('falling').body.wakeUp(); },
    step() {
      world.step(STEP); if (!edge) return;
      for (const p of pieces) { const { position: at, velocity: v } = p.body, room = SIZE[p.kind], [low, high] = bounds(at.z, room); v.x = inside(at.x, v.x, low, high); v.z = inside(at.z, v.z, edge.far + room, edge.near - room); }
      const b = ball.body.position; if (b.z < edge.far + BALL + 0.6 && b.x > bounds(b.z, 0)[1] - BALL - 0.6) scored = true;
    },
    /** The ball has gone into the top corner. */
    get scored() { return scored; },
    resting: () => pieces.every((p) => p.body.sleepState === Body.SLEEPING),
    reset() { scored = false; pieces.forEach(home); },
  };
}
