// The people of the picture. Each figure is a jointed body in three dimensions, painted flat from five directions
// the way an illuminator builds a figure: a ground colour, a darker shadow side, fine light strokes, an ink outline.
// Body axes: x to the figure's left hand, y up, z the way it faces. A standing man is about 100 tall.
export const INK = '#2b1a14';
export const C = {
  steel: '#9aa9b8', steelDark: '#5f6f82', blue: '#2447a0', deepBlue: '#1a2f73', red: '#c4341f', deepRed: '#8f1f1a', green: '#3f7a4b',
  rose: '#c97f86', violet: '#7a4a78', gold: '#d9a531', white: '#f0e7d3', cream: '#e3d2ab', skin: '#e6b996', brown: '#7b4a2a', tan: '#b88a55',
  grey: '#8a8579', bay: '#8c4e2b', dun: '#c79a62', dapple: '#c9c4b8', black: '#3d332f', straw: '#d8b45c',
};
const channels = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
export const mix = (a, b, k) => { const p = channels(a), q = channels(b); return `rgb(${p.map((v, i) => Math.round(v + (q[i] - v) * k)).join()})`; };

const TILT = 0.5; // how far above the field the painter stands, in radians

// A brush holds the marks of one figure and lays them down from the back to the front.
function brush(g, yaw, { ink = false, lying = false, thin = 0.82 } = {}) {
  const c = Math.cos(yaw), s = Math.sin(yaw), ct = Math.cos(TILT), st = Math.sin(TILT), marks = [];
  const at = ([x, y, z]) => {
    y *= 1.12;
    if (lying) [x, y, z] = [x * 1.05, Math.max(0, 6 + z * 0.45), y - 50];
    const sx = x * c + z * s, near = z * c - x * s;
    return [sx, -(y * ct - near * st), near * ct + y * st];
  };
  const line = (w) => { g.lineWidth = w; g.strokeStyle = ink ? 'rgba(74,48,34,.85)' : INK; g.lineJoin = g.lineCap = 'round'; };
  const add = (depth, draw) => marks.push([depth, draw]);
  const fill = (colour) => (ink ? mix(colour, '#e6d8b8', 0.86) : colour);

  // A tapered roll between two points: limbs, bodies, necks, horses.
  const roll = (a, b, ra, rb, colour, { nudge = 0, plain = false } = {}) => {
    const [ax, ay, az] = at(a), [bx, by, bz] = at(b);
    ra *= thin; rb *= thin;
    add((az + bz) / 2 + nudge, () => {
      const t = Math.atan2(by - ay, bx - ax), d = Math.hypot(bx - ax, by - ay) || 0.01;
      const k = Math.acos(Math.max(-1, Math.min(1, (ra - rb) / d)));
      const form = new Path2D();
      if (d <= Math.abs(ra - rb)) form.arc(ra > rb ? ax : bx, ra > rb ? ay : by, Math.max(ra, rb), 0, 7);
      else { form.arc(ax, ay, ra, t + k, t - k + Math.PI * 2); form.arc(bx, by, rb, t - k, t + k); }
      form.closePath();
      g.fillStyle = fill(colour); g.fill(form);
      if (!ink && !plain) {
        g.save(); g.clip(form); g.lineCap = 'round';
        // The shadow lies on the right, the light on the left, laid in strokes along the form.
        const nx = -Math.sin(t), ny = Math.cos(t), side = nx > 0 ? 1 : -1, r = Math.max(ra, rb);
        const stroke = (off, w, col) => {
          g.beginPath(); g.moveTo(ax + nx * side * off * ra, ay + ny * side * off * ra); g.lineTo(bx + nx * side * off * rb, by + ny * side * off * rb);
          g.lineWidth = w; g.strokeStyle = col; g.stroke();
        };
        stroke(0.95, r * 0.8, mix(colour, '#1d1230', 0.4));
        for (const [o, k] of [[0.45, 0.24], [0.25, 0.13]]) stroke(o, 0.9, mix(colour, '#1d1230', k));
        stroke(-0.78, r * 0.3, mix(colour, '#fff6df', 0.3));
        for (const [o, k] of [[-0.48, 0.5], [-0.24, 0.32], [-0.02, 0.16]]) stroke(o, 0.8, mix(colour, '#fff6df', k));
        g.restore();
      }
      line(1.3); g.stroke(form);
    });
  };
  const ball = (p, r, colour, opt) => roll(p, [p[0], p[1] + 0.02, p[2]], r, r, colour, opt);
  // A thin line through points: shafts, strings, reins, belts.
  const thread = (points, w, colour, nudge = 0) => {
    const q = points.map(at);
    add(q.reduce((n, p) => n + p[2], 0) / q.length + nudge, () => {
      const run = () => { g.beginPath(); q.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.stroke(); };
      line(ink ? 1.3 : w + 1.3); run();
      if (!ink) { g.lineWidth = w; g.strokeStyle = colour; run(); }
    });
  };
  // A flat shape: blades, shields, cloth.
  const sheet = (points, colour, nudge = 0) => {
    const q = points.map(at);
    add(q.reduce((n, p) => n + p[2], 0) / q.length + nudge, () => {
      g.beginPath(); q.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath();
      g.fillStyle = fill(colour); g.fill(); line(1.2); g.stroke();
    });
  };
  // The skirt of a coat, hanging in the long narrow folds of the period.
  const skirt = (waist, hem, rw, rh, colour, nudge) => {
    const [wx, wy, wz] = at(waist), [hx, hy, hz] = at(hem);
    add((wz + hz) / 2 + nudge, () => {
      const form = new Path2D();
      form.moveTo(wx - rw, wy); form.quadraticCurveTo(hx - rh * 0.8, (wy + hy) / 2, hx - rh, hy);
      for (let i = 0; i < 4; i++) form.quadraticCurveTo(hx - rh + (i + 0.5) * rh * 0.5, hy + 7 - Math.abs(i - 1.5), hx - rh + (i + 1) * rh * 0.5, hy + (i < 3 ? 2.5 : 0));
      form.quadraticCurveTo(hx + rh * 0.8, (wy + hy) / 2, wx + rw, wy); form.closePath();
      g.fillStyle = fill(colour); g.fill(form);
      if (!ink) {
        g.save(); g.clip(form); g.lineCap = 'round';
        [[-0.72, '#fff6df', 0.4, 2.4], [-0.4, '#1d1230', 0.3, 1.8], [-0.12, '#fff6df', 0.35, 1.6], [0.2, '#1d1230', 0.35, 2.2], [0.55, '#1d1230', 0.25, 3], [0.88, '#1d1230', 0.45, 5]].forEach(([u, to, k, w]) => {
          g.beginPath(); g.moveTo(wx + u * rw, wy); g.lineTo(hx + u * rh, hy + 6); g.lineWidth = w; g.strokeStyle = mix(colour, to, k); g.stroke();
        });
        g.restore();
      }
      line(1.3); g.stroke(form);
    });
  };
  // Paint on the front or back of the chest, seen only from that side.
  const badge = (lines, w, colour) => {
    for (const face of [1, -1]) {
      if (lying || ink || face * c < 0.3) continue;
      const q = lines.map((l) => l.map(([x, y]) => at([x, y, face * 12])));
      add(at([0, 70, face * 13])[2] + 9, () => { g.lineWidth = w; g.strokeStyle = colour; g.lineCap = 'butt'; for (const l of q) { g.beginPath(); g.moveTo(l[0][0], l[0][1]); g.lineTo(l[1][0], l[1][1]); g.stroke(); } });
    }
  };
  return { roll, skirt, ball, thread, sheet, badge, lay: () => marks.sort((a, b) => a[0] - b[0]).forEach((m) => m[1]()) };
}

// Where hands and feet go in each pose: 0 standing, 1 walking, 2 weapon levelled (or bow drawn), 3 striking.
const POSES = [
  { feet: [[9, 0, 3], [-9, 0, -2]], hands: [[17, 52, 9], [-17, 56, 12]] },
  { feet: [[8, 3, 17], [-8, 0, -14]], hands: [[17, 54, 11], [-17, 58, 14]] },
  { feet: [[9, 0, 18], [-9, 0, -14]], hands: [[10, 58, 28], [-15, 54, 2]] },
  { feet: [[12, 0, 14], [-12, 0, -10]], hands: [[14, 62, 22], [-17, 106, 4]] },
];

function man(b, look, pose, base = 0) {
  const { feet, hands } = POSES[pose], hip = 47 + base, neck = 82 + base;
  const up = ([x, y, z]) => [x, y + base, z];
  for (const s of [0, 1]) {
    const side = s ? -1 : 1, foot = up(feet[s]), knee = [side * 9, foot[1] + 25, foot[2] * 0.62 + 5];
    if (!look.seated) {
      b.roll([side * 7, hip, 0], knee, 7.5, 6, look.thigh || look.legs); b.roll(knee, [foot[0], foot[1] + 5, foot[2]], 5.8, 4.2, look.bare && s ? C.skin : look.legs);
      b.roll([foot[0], foot[1] + 4, foot[2]], [foot[0] * 1.1, foot[1] + 2.5, foot[2] + 11], 4.2, 2.2, look.shoe || look.legs);
    } else {
      b.roll([side * 9, hip, 0], [side * 17, hip - 12, 13], 7.5, 6.5, look.legs); b.roll([side * 17, hip - 12, 13], [side * 18, hip - 36, 8], 6, 4, look.legs);
      b.roll([side * 18, hip - 36, 8], [side * 19, hip - 38, 18], 4, 2, look.legs);
    }
    const hand = up(hands[s]), shoulder = [side * 14, neck - 5, 0];
    const elbow = [side * 21, (hand[1] + shoulder[1]) / 2 - 5, (hand[2] + shoulder[2]) / 2 - 5];
    b.roll(shoulder, elbow, 6.8, 5.2, look.sleeve); b.roll(elbow, hand, 5.2, 3.8, look.forearm || look.sleeve); b.ball(hand, 4, look.glove || C.skin);
  }
  b.skirt([0, hip + 3, 0], [0, hip - (look.long ? 27 : 15), 0], 11.5, look.long ? 18 : 16, look.coat, look.seated ? -6 : 3);
  b.roll([0, hip + 3, 0], [0, neck - 9, 1], 11.5, 14.5, look.coat, { nudge: 2 });
  b.thread([-12, -6, 0, 6, 12].map((x) => [x, hip + 3 - Math.abs(x) * 0.1, Math.sqrt(150 - x * x)]), 2.4, look.belt || C.brown, 5);
  if (look.badge) b.badge(look.badge, 3.6, look.badgeColour);
  head(b, look, neck);
}

function head(b, look, neck) {
  const y = neck + 9;
  if (look.helm === 'bascinet') {
    b.roll([0, neck - 3, 0], [0, neck + 5, 1], 11.5, 8, C.steelDark);
    b.roll([0, y + 2, 0], [0, y + 13, -3], 9.8, 2.6, C.steel, { nudge: 3 });
    b.roll([0, y, 6], [0, y - 2, 16], 7.6, 2, C.steel, { nudge: 6 }); // the pointed visor
    b.thread([[-6, y + 3, 11], [6, y + 3, 11]], 0.8, INK, 9);
    return;
  }
  b.roll([0, neck - 4, 0], [0, neck + 3, 0], 6, 5.5, look.hood || C.skin);
  b.roll([0, y - 1, 1.5], [0, y + 5, 0.5], 7.2, 7.6, C.skin, { nudge: 2 });
  for (const s of [-1, 1]) b.ball([s * 2.9, y + 3, 9], 0.6, INK, { nudge: 6, plain: true });
  if (look.helm === 'kettle') {
    b.roll([0, y + 8, 0], [0, y + 14, 0], 8.6, 5, C.steel, { nudge: 5 });
    b.thread([[-13, y + 7, 0], [-9, y + 7, 9], [0, y + 7, 13], [9, y + 7, 9], [13, y + 7, 0]], 3, C.steel, 6);
    b.thread([[-13, y + 7, 0], [-9, y + 7, -9], [0, y + 7, -13], [9, y + 7, -9], [13, y + 7, 0]], 3, C.steelDark, -4);
  } else if (look.helm === 'hood') {
    b.roll([0, y + 6, -3], [0, y - 9, -4], 9, 10.5, look.hood, { nudge: -3 }); b.roll([0, y + 11, -5], [3, y + 5, -17], 5, 2, look.hood, { nudge: -4 });
  } else b.roll([0, y + 7, -3], [0, y + 1, -5], 7.8, 7, look.hair || C.brown, { nudge: -2 });
  if (look.helm === 'crown') for (const x of [-7, -3.5, 0, 3.5, 7]) b.roll([x, y + 11, 5], [x * 1.15, y + 18, 6], 1.7, 1, C.gold, { nudge: 7 });
}

const shaft = (b, hand, from, to, head_ = true, base = 0) => {
  const along = (k) => [hand[0], hand[1] + base + (to[1] - from[1]) * k, hand[2] + (to[2] - from[2]) * k];
  b.thread([along(-0.38), along(0.62)], 2.2, C.tan, 4);
  if (head_) b.roll(along(0.62), along(0.7), 2.6, 0.6, C.white, { nudge: 4 });
};

function horse(b, coat, cloth, pose) {
  const run = pose ? 1 : 0;
  const legs = run ? [[9, 30, 34, -14], [-9, 30, 22, -8], [9, -28, -42, 6], [-9, -28, -30, 2]] : [[9, 28, 30, 0], [-9, 28, 25, 0], [9, -27, -28, 0], [-9, -27, -24, 0]];
  legs.forEach(([x, z, fz, bend], i) => {
    const lift = run && i % 2 ? 10 : 0;
    b.roll([x, 50, z], [x, 27, (z + fz) / 2 - bend], 7.5, 4.6, coat); b.roll([x, 27, (z + fz) / 2 - bend], [x, 5 + lift, fz], 4.4, 3.2, coat);
    b.roll([x, 5 + lift, fz], [x, 2 + lift, fz + 3], 4, 4.4, C.black);
  });
  b.roll([0, 60, -26], [0, 59, 27], 17.5, 16, coat);
  if (cloth) { b.roll([0, 62, -20], [0, 61, 14], 18.6, 18, cloth, { nudge: 1 }); for (const s of [-1, 1]) b.sheet([[s * 14, 64, -30], [s * 14, 64, 22], ...[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => [s * 17, i % 2 ? 25 : 31, 24 - i * 7])], cloth, 0.5); }
  b.roll([0, 66, 28], [0, 96, 46], 12.5, 7.8, coat); b.roll([0, 97, 45], [0, 83, 65], 7.6, 4.4, coat, { nudge: 3 });
  for (const s of [-1, 1]) { b.roll([s * 4, 103, 43], [s * 5, 111, 42], 2.4, 0.8, coat); b.ball([s * 6.2, 95, 52], 0.9, INK, { nudge: 5, plain: true }); }
  b.thread([[0, 74, 24], [0, 90, 34], [0, 104, 42]], 4.5, mix(coat, '#1d1210', 0.6), -3);
  b.thread([[0, 66, -42], [0, 58, -52], [0, 34, -54 - run * 8]], 5.5, mix(coat, '#1d1210', 0.55), -2);
  b.thread([[6, 88, 60], [9, 84, 34], [4, 86, 12]], 1.2, C.deepRed, 5); b.thread([[-6, 88, 60], [-9, 84, 34], [-4, 86, 12]], 1.2, C.deepRed, 5);
}

// --- what each kind wears -------------------------------------------------------------------------------------
const CROSS = [[[0, 82], [0, 52]], [[-10, 70], [10, 70]]];
const LILY = [[[-6, 76], [-3, 71]], [[4, 76], [7, 71]], [[-1.5, 66], [1.5, 61]]];
const plate = { legs: C.steel, sleeve: C.steel, glove: C.steelDark, helm: 'bascinet', belt: C.gold };
const jack = (coat, legs, more) => ({ coat, sleeve: coat, legs, shoe: C.brown, badge: CROSS.map((l) => l.map(([x, y]) => [x * 0.6, 58 + (y - 52) * 0.7])), badgeColour: C.red, ...more });
const arms = (look, spear = true) => (b, pose) => {
  man(b, look, pose);
  if (pose < 2) { if (spear) shaft(b, POSES[pose].hands[1], [0, 0, 0], [0, 128, 0]); } else if (pose === 2) shaft(b, [-4, 56, 18], [0, 0, 0], [0, 4, 118]);
  else b.roll([-17, 108, 4], [-21, 146, 22], 2, 1, C.white, { nudge: 5 });
};
const archer = (look) => (b, pose) => {
  man(b, look, pose);
  const h = POSES[pose].hands[0];
  if (pose === 3) { b.thread([[-17, 100, 2], [-19, 126, 12]], 2.6, C.tan, 5); b.roll([-19, 126, 6], [-19, 127, 20], 5, 5, C.grey, { nudge: 6 }); return; }
  const drawn = pose === 2, mid = drawn ? [6, 78, 34] : h, len = 50;
  if (drawn) { b.roll([14, 77, 0], mid, 5.4, 3.8, look.sleeve, { nudge: 2 }); b.roll([-14, 77, 0], [-6, 80, 8], 5.4, 3.8, look.sleeve, { nudge: 3 }); }
  const bow = [-1, -0.6, 0, 0.6, 1].map((k) => [mid[0], mid[1] + k * len, mid[2] + (1 - k * k) * 10 - 6]);
  b.thread(bow, 2.6, C.tan, 3);
  b.thread([bow[0], drawn ? [-5, 80, 9] : bow[0], bow[4]], 0.7, C.white, 2);
  if (drawn) b.thread([[-5, 80, 9], [mid[0], mid[1] + 1, mid[2] + 8]], 1.2, C.white, 4);
  b.roll([-13, 56, -8], [-16, 34, -14], 4.2, 3.4, C.white); // arrow bag
};
const mounted = (coat, cloth, look, spear) => (b, pose) => {
  horse(b, coat, cloth, pose);
  if (!look) return;
  man(b, { ...look, seated: true }, 0, 32);
  if (spear && pose !== 1) shaft(b, POSES[0].hands[1], [0, 0, 0], [0, 120, 0], true, 32);
  else if (spear) shaft(b, [-16, 62, 10], [0, 0, 0], [0, -14, 140], true, 32);
};
const french = (coat, more) => ({ ...plate, coat, ...more });

export const LOOKS = {
  englishArms: [arms({ ...plate, coat: C.white, badge: CROSS, badgeColour: C.red }), arms({ ...plate, coat: C.steel, badge: CROSS, badgeColour: C.red }), arms({ ...plate, coat: C.red, badge: LILY, badgeColour: C.gold })],
  archer: [archer(jack(C.white, C.deepRed, { helm: 'kettle' })), archer(jack(C.cream, C.grey, { helm: 'hood', hood: C.green, bare: true })), archer(jack(C.tan, C.white, { helm: 'hood', hood: C.red })), archer(jack(C.white, C.green, { hair: C.straw, bare: true }))],
  frenchArms: [arms(french(C.blue, { badge: LILY, badgeColour: C.gold })), arms(french(C.deepBlue, { long: true, badge: LILY, badgeColour: C.gold })), arms(french(C.rose)), arms(french(C.green, { long: true })), arms(french(C.steel)), arms(french(C.blue))],
  crossbow: [(b, pose) => {
    man(b, { coat: C.blue, sleeve: C.blue, legs: C.red, helm: 'kettle', shoe: C.black }, Math.min(pose, 1));
    b.thread([[0, 60, 10], [0, 62, 34]], 4, C.brown, 5); b.thread([[-18, 62, 24], [0, 62, 33], [18, 62, 24]], 2.4, C.steelDark, 6);
  }, archer({ coat: C.violet, sleeve: C.violet, legs: C.cream, helm: 'hood', hood: C.blue, shoe: C.brown })],
  knight: [mounted(C.bay, C.blue, french(C.blue, { badge: null }), true), mounted(C.dapple, C.rose, french(C.rose), true), mounted(C.dun, null, french(C.steel), true)],
  loose: [mounted(C.bay, C.blue), mounted(C.dapple, null), mounted(C.dun, C.rose)],
  rider: [mounted(C.dun, null, french(C.green), true), mounted(C.bay, null, french(C.blue), true)],
  servant: [arms({ coat: C.tan, sleeve: C.steelDark, legs: C.blue, helm: 'kettle', shoe: C.brown }), arms({ coat: C.green, sleeve: C.green, legs: C.brown, helm: 'hood', hood: C.violet, shoe: C.black }), arms({ coat: C.blue, sleeve: C.steelDark, legs: C.cream, helm: 'kettle', shoe: C.brown })],
  prisoner: [(b) => man(b, { ...plate, helm: null, coat: C.blue, hair: C.brown }, 0), (b) => man(b, { ...plate, helm: null, coat: C.rose, hair: C.straw }, 0), (b) => man(b, { ...plate, helm: null, coat: C.steel, hair: C.grey }, 0)],
};
const HORSED = new Set(['knight', 'rider', 'loose']);

// Paint one cell. `pose` 'fallen' leaves only the pen drawing, as on a page whose colours were never filled in.
export function paintFigure(g, kind, look, dir, pose) {
  const fallen = pose === 'fallen', yaw = (dir * Math.PI) / 4;
  if (!fallen) { // a little wet earth under the feet
    g.fillStyle = 'rgba(40,28,20,.28)'; g.beginPath(); g.ellipse(3, 0, HORSED.has(kind) ? 44 : 19, HORSED.has(kind) ? 19 : 9, 0, 0, 7); g.fill();
  }
  const b = brush(g, yaw, { ink: fallen, lying: fallen, thin: HORSED.has(kind) && !fallen ? 0.9 : 0.82 });
  if (fallen) man(b, { legs: C.steel, sleeve: C.steel, coat: [C.blue, C.rose, C.white][look % 3], helm: kind === 'archer' ? null : 'bascinet' }, look % 2 ? 1 : 3);
  else LOOKS[kind][look](b, pose);
  b.lay();
}
export const cellFor = (kind, pose) => (pose === 'fallen' ? { w: 176, h: 126, ox: 88, oy: 66 } : HORSED.has(kind) ? { w: 236, h: 256, ox: 118, oy: 206 } : { w: 176, h: 206, ox: 88, oy: 174 });
