// The table: what each piece weighs, how it stands and how it falls. No drawing here, so the tests can play with it.
import { Body, Box, ContactMaterial, Cylinder, Material, Plane, Quaternion, Sphere, Vec3, World } from 'cannon-es';

export const FLOOR = -1, STEP = 1 / 120;
const turn = (x, y, z) => new Quaternion().setFromEuler(x, y, z, 'XYZ');
const fanned = (i) => { const a = (i - 1) * 0.34; return { at: [0.1 + Math.sin(a) * 2.4, 0.55 + Math.cos(a) * 2.4 - 2.4, -0.9 + i * 0.09], turn: [0, 0, -a] }; };

/** Where every piece is when the page opens: the same picture as the still. Pawns are placed by the foot. */
export const PIECES = [
  { id: 'ace', kind: 'card', ...fanned(0) }, { id: 'king', kind: 'card', ...fanned(1) }, { id: 'queen', kind: 'card', ...fanned(2) },
  { id: 'red', kind: 'die', at: [-1.55, -0.35, 0.55], turn: [0, 0.45, 0] }, { id: 'white', kind: 'die', at: [-2.75, -0.35, -0.3], turn: [0, -0.2, 0] },
  { id: 'yellow', kind: 'pawn', at: [1.75, FLOOR, 0.35], turn: [0, 0, 0] }, { id: 'blue', kind: 'pawn', at: [2.75, FLOOR, -0.35], turn: [0, 0, 0] },
  { id: 'gold', kind: 'chip', at: [0.35, -0.89, 1.15], turn: [0, 0, 0] }, { id: 'rose', kind: 'chip', at: [0.45, -0.67, 1.1], turn: [0, 0, 0] },
];
/** How far a pawn's balance point is above its foot. A real one is weighted low, so it rocks before it falls. */
export const BALANCE = 0.5;
/** Half of the widest a piece gets, for the edge of the picture. */
const SIZE = { card: 1, die: 0.8, pawn: 0.8, chip: 0.8 };
// Past an edge a piece loses most of its speed and is drawn back, faster the further out it is.
const inside = (at, v, low, high) => (at < low ? Math.max(Math.abs(v) * 0.35, (low - at) * 5) : at > high ? -Math.max(Math.abs(v) * 0.35, (at - high) * 5) : v);
const MASS = { card: 0.12, die: 1, pawn: 0.9, chip: 0.35 };

function shapes(body, kind) {
  if (kind === 'card') body.addShape(new Box(new Vec3(0.8, 1.12, 0.035)));
  if (kind === 'die') body.addShape(new Box(new Vec3(0.65, 0.65, 0.65)));
  if (kind === 'chip') body.addShape(new Cylinder(0.8, 0.8, 0.22, 24));
  if (kind === 'pawn') {
    body.addShape(new Cylinder(0.5, 0.58, 0.26, 24), new Vec3(0, 0.13 - BALANCE, 0));
    body.addShape(new Cylinder(0.2, 0.42, 0.95, 12), new Vec3(0, 0.73 - BALANCE, 0));
    body.addShape(new Sphere(0.37), new Vec3(0, 1.65 - BALANCE, 0));
  }
}

export function table() {
  const world = new World({ gravity: new Vec3(0, -22, 0), allowSleep: true }), felt = new Material('felt'), gloss = new Material('gloss');
  world.solver.iterations = 24; world.solver.tolerance = 0.0001;
  world.addContactMaterial(new ContactMaterial(felt, gloss, { friction: 0.42, restitution: 0.22 }));
  world.addContactMaterial(new ContactMaterial(gloss, gloss, { friction: 0.18, restitution: 0.3 }));
  const ground = new Body({ mass: 0, material: felt }); ground.addShape(new Plane()); ground.position.y = FLOOR; ground.quaternion.setFromEuler(-Math.PI / 2, 0, 0); world.addBody(ground);

  const pieces = PIECES.map((p) => {
    const body = new Body({ mass: MASS[p.kind], material: gloss, linearDamping: 0.12, angularDamping: p.kind === 'pawn' ? 0.22 : 0.18, allowSleep: true, sleepSpeedLimit: 0.25, sleepTimeLimit: 0.4 });
    shapes(body, p.kind); world.addBody(body); return { ...p, body, fallen: false, rise: null };
  });
  const home = (p) => { const b = p.body; b.position.set(p.at[0], p.at[1] + (p.kind === 'pawn' ? BALANCE : 0), p.at[2]); b.quaternion.copy(turn(...p.turn)); b.velocity.setZero(); b.angularVelocity.setZero(); b.sleep(); };
  pieces.forEach(home);
  const upright = (p) => p.body.quaternion.vmult(new Vec3(0, 1, 0)).y;
  const cards = pieces.filter((p) => p.kind === 'card');
  // The fan is held up by nothing, so one card falling lets all three go.
  cards.forEach((c) => c.body.addEventListener('wakeup', () => cards.forEach((o, i) => {
    if (o.body.sleepState !== Body.SLEEPING || upright(o) < 0.5) return;
    o.body.wakeUp(); o.body.angularVelocity.set(-0.9 - i * 0.25, 0, (1 - i) * 0.5);
  })));

  let edge = null;
  // Pieces turn back at the edge of the picture by the middle, so nothing ever leans on a wall that isn't there.
  const hold = (p) => {
    const { position: at, velocity: v } = p.body, far = (edge.near - at.z) / (edge.near - edge.far), room = p.kind === 'pawn' && upright(p) < 0.7 ? 1.4 : SIZE[p.kind];
    const left = edge.left[0] + (edge.left[1] - edge.left[0]) * far + room, right = edge.right[0] + (edge.right[1] - edge.right[0]) * far - room;
    v.x = inside(at.x, v.x, left, right); v.z = inside(at.z, v.z, edge.far + room, edge.near - room);
  };
  return {
    world, pieces, upright,
    find: (id) => pieces.find((p) => p.id === id),
    /** The part of the table in the picture: near and far edges, and how far each side reaches at both. */
    fence(shape) { edge = shape; },
    /** A knock on a piece: a push in table units a second, felt at a point measured from its middle. */
    knock(p, push, from = [0, 0, 0], spin = [0, 0, 0]) { const b = p.body; b.wakeUp(); b.applyImpulse(new Vec3(...push).scale(b.mass), new Vec3(...from)); b.angularVelocity.vadd(new Vec3(...spin), b.angularVelocity); },
    /** Picks a fallen pawn up and sets it on its foot. */
    stand(p) { const b = p.body; if (p.rise) return; p.rise = { t: 0, from: b.quaternion.clone(), y: b.position.y }; b.type = Body.KINEMATIC; b.velocity.setZero(); b.angularVelocity.setZero(); b.wakeUp(); },
    step() {
      for (const p of pieces) {
        if (p.rise) {
          const b = p.body, r = p.rise; r.t = Math.min(1, r.t + STEP / 0.42); const e = r.t * r.t * (3 - 2 * r.t);
          r.from.slerp(new Quaternion(), e, b.quaternion); b.position.y = r.y + (FLOOR + BALANCE + 0.02 - r.y) * e + Math.sin(e * Math.PI) * 0.7;
          if (r.t === 1) { b.type = Body.DYNAMIC; b.velocity.setZero(); b.angularVelocity.setZero(); b.wakeUp(); p.rise = null; p.stood = true; }
        } else if (p.kind === 'pawn' && upright(p) < 0.4) { p.fallen = true; p.stood = false; }
      }
      world.step(STEP);
      if (edge) pieces.forEach(hold);
    },
    resting: () => pieces.every((p) => !p.rise && p.body.sleepState === Body.SLEEPING),
    reset() { pieces.forEach((p) => { p.rise = null; p.fallen = p.stood = false; p.body.type = Body.DYNAMIC; home(p); }); },
  };
}
