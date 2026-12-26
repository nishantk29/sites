// One glossy object per game, built from rounded solids, painted in the game's own colour (games.js) with white and ink.
// draw.js photographs them. A new game gets an entry here; until it has a picture its tile shows the flat mark.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { creatureSvg } from '../../../slack-tide/public/js/art.js';

const HALF = Math.PI / 2;
const WHITE = '#f6f5f2', INK = '#1d1b26', RED = '#d3202f', GOLD = '#e8b23c', STEEL = '#c9ced8';

// The tile colours in games/slack-tide/public/styles.css.
const SEA = { kelp: { ground: '#1C6647', ink: '#CDEB9A' }, mussel: { ground: '#2C3A8C', ink: '#C3CDF8' }, star: { ground: '#C9432B', ink: '#FFE4BF' },
  urchin: { ground: '#5B2A6E', ink: '#F3BEEB' }, crab: { ground: '#EDA62B', ink: '#3F1305' } };

const gloss = new Map();
export function mat(color, o = {}) {
  const key = color + JSON.stringify(o);
  if (!gloss.has(key)) gloss.set(key, new THREE.MeshPhysicalMaterial({ color, roughness: 0.3, clearcoat: 0.6, clearcoatRoughness: 0.2, ...o }));
  return gloss.get(key);
}
const group = (...kids) => { const g = new THREE.Group(); g.add(...kids); return g; };
function at(obj, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { obj.position.set(x, y, z); obj.rotation.set(rx, ry, rz); return obj; }
const mesh = (geo, c) => new THREE.Mesh(geo, typeof c === 'string' ? mat(c) : c);
const box = (w, h, d, c, r = 0.08) => mesh(new RoundedBoxGeometry(w, h, d, 8, Math.min(r, w / 2, h / 2, d / 2)), c);
const ball = (r, c) => mesh(new THREE.SphereGeometry(r, 64, 48), c);
const turned = (pts, c) => mesh(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 96), c);
const cyl = (r, h, c, e = 0.05) => turned([[0, -h / 2], [r - e, -h / 2], [r - e * 0.3, -h / 2 + e * 0.3], [r, -h / 2 + e], [r, h / 2 - e], [r - e * 0.3, h / 2 - e * 0.3], [r - e, h / 2], [0, h / 2]], c);
function solid(shape, depth, c, bevel = 0.1) {
  const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSize: bevel, bevelOffset: -bevel, bevelThickness: bevel, bevelSegments: 8, curveSegments: 48 });
  geo.translate(0, 0, -depth / 2);
  return mesh(geo, c);
}

// A pillow shape from a flat outline: smooth all over, where an extruded bevel creases and knots at a heart's two points.
function puffy(shape, depth, c) {
  const outline = shape.getSpacedPoints(240).slice(0, -1);
  const n = outline.length, rings = 48, pos = [], index = [];
  for (let r = 0; r <= rings; r++) {
    const t = (r / rings - 0.5) * Math.PI;
    const s = Math.cos(t) ** 0.55, z = (depth / 2) * Math.sin(t);
    for (const p of outline) pos.push(p.x * s, p.y * s, z);
  }
  for (let r = 0; r < rings; r++) for (let i = 0; i < n; i++) {
    const a = r * n + i, b = r * n + ((i + 1) % n);
    index.push(a, b, b + n, a, b + n, a + n);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(index);
  geo.computeVertexNormals();
  return mesh(geo, c);
}

// A spade is a heart turned over on a flared stem: two smooth pieces.
function spade3d(c, s = 1) {
  const head = puffy(heartShape(s), 0.85 * s, c);
  head.rotation.z = Math.PI;
  const stem = turned([[0, 0], [0.5, 0], [0.52, 0.04], [0.47, 0.09], [0.3, 0.2], [0.18, 0.4], [0.12, 0.7], [0.1, 1], [0, 1]], c);
  stem.scale.set(s, s, 0.7 * s);
  stem.position.y = -1.45 * s;
  head.position.y = 0.15 * s;
  return group(head, stem);
}

const pawn = (c) => {
  const body = turned([[0, 0], [0.55, 0], [0.6, 0.08], [0.54, 0.2], [0.36, 0.55], [0.22, 0.95], [0.2, 1.15], [0.36, 1.22], [0.34, 1.3], [0.2, 1.34], [0.2, 1.45], [0, 1.45]], c);
  const head = ball(0.37, c);
  head.position.y = 1.65;
  return group(body, head);
};

function heartShape(s = 1) {
  const p = new THREE.Shape();
  p.moveTo(0, -1.15 * s);
  p.bezierCurveTo(-0.5 * s, -0.75 * s, -1.35 * s, -0.2 * s, -1.3 * s, 0.45 * s);
  p.bezierCurveTo(-1.25 * s, 1.15 * s, -0.3 * s, 1.25 * s, 0, 0.6 * s);
  p.bezierCurveTo(0.3 * s, 1.25 * s, 1.25 * s, 1.15 * s, 1.3 * s, 0.45 * s);
  p.bezierCurveTo(1.35 * s, -0.2 * s, 0.5 * s, -0.75 * s, 0, -1.15 * s);
  return p;
}
function spadeShape() {
  const p = new THREE.Shape();
  p.moveTo(0, 1.3);
  p.bezierCurveTo(0.5, 0.75, 1.3, 0.3, 1.27, -0.3);
  p.bezierCurveTo(1.24, -0.95, 0.4, -1.0, 0.1, -0.55);
  p.bezierCurveTo(0.15, -0.95, 0.25, -1.15, 0.5, -1.35);
  p.lineTo(-0.5, -1.35);
  p.bezierCurveTo(-0.25, -1.15, -0.15, -0.95, -0.1, -0.55);
  p.bezierCurveTo(-0.4, -1.0, -1.24, -0.95, -1.27, -0.3);
  p.bezierCurveTo(-1.3, 0.3, -0.5, 0.75, 0, 1.3);
  return p;
}

// Flat pictures for card faces and block faces.
function paint(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16;
  return t;
}
function suit(x, ctx, cx, cy, s) {
  ctx.save(); ctx.translate(cx, cy); ctx.scale(s / 2.5, -s / 2.5); ctx.beginPath();
  if (x === 'd') { ctx.moveTo(0, 1.35); ctx.lineTo(1, 0); ctx.lineTo(0, -1.35); ctx.lineTo(-1, 0); ctx.closePath(); } else {
    const curves = (x === 'h' ? heartShape() : spadeShape()).getPoints(24);
    curves.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  }
  ctx.fill(); ctx.restore();
}
const face = (texture) => new THREE.MeshPhysicalMaterial({ map: texture, roughness: 0.35, clearcoat: 0.4 });
// The back of a card that can fall face down: a violet field crossed by fine lines, inside a white margin.
let backing;
const cardBack = () => (backing ||= paint(500, 700, (ctx) => {
  ctx.fillStyle = WHITE; ctx.fillRect(0, 0, 500, 700); ctx.fillStyle = '#4a37b8'; ctx.beginPath(); ctx.roundRect(38, 38, 424, 624, 26); ctx.fill(); ctx.clip();
  ctx.strokeStyle = '#8f80ea'; ctx.lineWidth = 5; ctx.beginPath();
  for (let i = -700; i < 1200; i += 53) { ctx.moveTo(i, 0); ctx.lineTo(i + 700, 700); ctx.moveTo(i + 700, 0); ctx.lineTo(i, 700); }
  ctx.stroke();
}));
// A playing card: a thin rounded slab with the picture on its front.
function card(rank, s, { ground = WHITE, ink, back } = {}) {
  const colour = ink || (s === 'h' || s === 'd' ? RED : INK);
  const tex = paint(500, 700, (ctx) => {
    ctx.fillStyle = ground; ctx.fillRect(0, 0, 500, 700); ctx.fillStyle = colour;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = '800 130px Rubik, system-ui, Arial';
    ctx.fillText(rank, 92, 96); suit(s, ctx, 92, 210, 80);
    suit(s, ctx, 280, 420, 260);
  });
  const shape = new THREE.Shape(), w = 1.6, h = 2.24, r = 0.14, x = -w / 2, y = -h / 2;
  shape.moveTo(x + r, y); shape.lineTo(x + w - r, y); shape.absarc(x + w - r, y + r, r, -HALF, 0); shape.lineTo(x + w, y + h - r);
  shape.absarc(x + w - r, y + h - r, r, 0, HALF); shape.lineTo(x + r, y + h); shape.absarc(x + r, y + h - r, r, HALF, Math.PI); shape.lineTo(x, y + r); shape.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5);
  const front = new THREE.ShapeGeometry(shape, 24), uv = front.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) - x) / w, (uv.getY(i) - y) / h);
  const kids = [solid(shape, 0.03, ground, 0.015), at(mesh(front, face(tex)), 0, 0, 0.032)];
  if (back) kids.push(at(mesh(front, face(cardBack())), 0, 0, -0.032, 0, Math.PI));
  return group(...kids);
}
// Cards held as a fan, turned about a point below them.
const fan = (cards, spread = 0.26) => group(...cards.map((c, i) => {
  const a = (i - (cards.length - 1) / 2) * spread;
  return at(c, -Math.sin(a) * -2.4, Math.cos(a) * 2.4 - 2.4, i * 0.09, 0, 0, -a);
}));
// A Slack Tide tile: a thick rounded square with its creature (the game's own drawing, games/slack-tide/public/js/art.js)
// painted on the front.
function seaTile(kind) {
  const { ground, ink } = SEA[kind];
  const tex = paint(512, 512, (ctx) => {
    ctx.fillStyle = ground; ctx.fillRect(0, 0, 512, 512);
    ctx.translate(40, 40); ctx.scale(9, 9);
    const doc = new DOMParser().parseFromString(creatureSvg(kind), 'image/svg+xml');
    const walk = (el, look) => {
      const get = (n) => { const v = el.getAttribute(n) ?? look[n]; return v === 'currentColor' ? ink : v === 'var(--tile)' ? ground : v; };
      const mine = Object.fromEntries(['fill', 'stroke', 'stroke-width'].map((n) => [n, get(n)]));
      const tag = el.localName;
      let p = null;
      if (tag === 'path') p = new Path2D(el.getAttribute('d'));
      if (tag === 'circle') { p = new Path2D(); p.arc(+el.getAttribute('cx'), +el.getAttribute('cy'), +el.getAttribute('r'), 0, 7); }
      if (tag === 'ellipse') { p = new Path2D(); p.ellipse(+el.getAttribute('cx'), +el.getAttribute('cy'), +el.getAttribute('rx'), +el.getAttribute('ry'), 0, 0, 7); }
      if (p) {
        if (mine.fill !== 'none') { ctx.fillStyle = mine.fill || ink; ctx.fill(p); }
        if (mine.stroke && mine.stroke !== 'none') { ctx.strokeStyle = mine.stroke; ctx.lineWidth = +(mine['stroke-width'] || 1); ctx.lineCap = ctx.lineJoin = 'round'; ctx.stroke(p); }
      }
      for (const kid of el.children) walk(kid, mine);
    };
    walk(doc.documentElement, {});
  });
  const w = 1, r = 0.18, shape = new THREE.Shape(), a = -w / 2;
  shape.moveTo(a + r, a); shape.lineTo(-a - r, a); shape.absarc(-a - r, a + r, r, -HALF, 0); shape.lineTo(-a, -a - r);
  shape.absarc(-a - r, -a - r, r, 0, HALF); shape.lineTo(a + r, -a); shape.absarc(a + r, -a - r, r, HALF, Math.PI); shape.lineTo(a, a + r); shape.absarc(a + r, a + r, r, Math.PI, Math.PI * 1.5);
  const front = new THREE.ShapeGeometry(shape, 24), uv = front.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) - a, uv.getY(i) - a);
  return group(solid(shape, 0.26, ground, 0.03), at(mesh(front, face(tex)), 0, 0, 0.17));
}
// A cube with a character on the front.
function block(text, c, ink = WHITE, size = 1) {
  const tex = paint(256, 256, (ctx) => { ctx.fillStyle = c; ctx.fillRect(0, 0, 256, 256); ctx.fillStyle = ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = '800 170px system-ui, Arial'; ctx.fillText(text, 128, 140); });
  return group(box(size, size, size, c, size * 0.14), at(mesh(new THREE.PlaneGeometry(size * 0.7, size * 0.7), face(tex)), 0, 0, size / 2 + 0.003));
}
function die(c, dots, pips = WHITE) {
  const g = group(box(1.3, 1.3, 1.3, c, 0.26));
  const spots = { 1: [[0, 0]], 2: [[-1, 1], [1, -1]], 3: [[-1, 1], [0, 0], [1, -1]], 4: [[-1, 1], [1, 1], [-1, -1], [1, -1]], 5: [[-1, 1], [1, 1], [0, 0], [-1, -1], [1, -1]], 6: [[-1, 1], [1, 1], [-1, 0], [1, 0], [-1, -1], [1, -1]] };
  // Front, top and right, then the three behind them, which only a die that rolls needs.
  const sides = [(x, y) => [x, y, 0.62], (x, y) => [x, 0.62, -y], (x, y) => [0.62, y, -x], (x, y) => [x, y, -0.62], (x, y) => [x, -0.62, -y], (x, y) => [-0.62, y, -x]];
  const turn = [[HALF, 0, 0], [0, 0, 0], [0, 0, HALF], [HALF, 0, 0], [0, 0, 0], [0, 0, HALF]];
  dots.forEach((n, i) => spots[n].forEach(([x, y]) => { const d = cyl(0.12, 0.08, pips, 0.02); d.position.set(...sides[i](x * 0.32, y * 0.32)); d.rotation.set(...turn[i]); g.add(d); }));
  return g;
}
const coin = (c = GOLD) => group(cyl(0.8, 0.22, c, 0.06), at(mesh(new THREE.TorusGeometry(0.55, 0.045, 16, 96), c), 0, 0.115, 0, HALF));
const house = (c, roof) => {
  const p = new THREE.Shape(); p.moveTo(-0.75, 0); p.lineTo(0.75, 0); p.lineTo(0.75, 0.9); p.lineTo(0, 1.6); p.lineTo(-0.75, 0.9); p.closePath();
  const r = new THREE.Shape(); r.moveTo(-0.98, 0.82); r.lineTo(0, 1.74); r.lineTo(0.98, 0.82); r.lineTo(0.84, 0.68); r.lineTo(0, 1.46); r.lineTo(-0.84, 0.68); r.closePath();
  return group(solid(p, 1.1, c, 0.06), solid(r, 1.34, roof, 0.05), at(box(0.34, 0.52, 0.06, INK, 0.03), 0, 0.27, 0.57));
};

// id: (colour) => { g, view }
export const OBJECTS = {
  mafia(c) {
    const blade = new THREE.Shape(); blade.moveTo(0, 2.6); blade.quadraticCurveTo(0.34, 1.9, 0.3, 0); blade.lineTo(-0.3, 0); blade.quadraticCurveTo(-0.34, 1.9, 0, 2.6);
    const g = group(solid(blade, 0.1, mat(STEEL, { metalness: 0.85, roughness: 0.22 }), 0.06), at(box(1.35, 0.24, 0.36, GOLD, 0.12), 0, -0.05), at(cyl(0.19, 0.95, c, 0.08), 0, -0.64), at(ball(0.25, GOLD), 0, -1.24));
    return { g: group(at(g, 0, 0, 0, 0, -0.3, -0.62)), view: [0.1, 0.25, 1.7] };
  },
  imposter(c) { return { g: group(at(pawn(WHITE), -1.25, 0, -0.2), at(pawn(c), 0, 0, 0.7), at(pawn(WHITE), 1.25, 0, -0.2)), view: [0.15, 0.5, 1.6] }; },
  odd(c) { return { g: fan([card('A', 's'), card('A', 's'), card('?', 'd', { ground: c, ink: WHITE })], 0.36), view: [0.15, 0.2, 1.7] }; },
  clue(c) {
    const dome = mesh(new THREE.SphereGeometry(0.98, 96, 48, 0, Math.PI * 2, 0, Math.PI / 2), c);
    dome.scale.y = 0.87;
    return { g: group(at(cyl(1.6, 0.5, INK, 0.16), 0, 0), at(cyl(1.15, 0.22, WHITE, 0.08), 0, 0.34), at(dome, 0, 0.42)), view: [0.35, 0.6, 1.5] };
  },
  bluff(c) { return { g: group(at(die(c, [5, 1, 3]), -0.7, 0, 0.2, 0, 0.35), at(die(WHITE, [3, 6, 2], INK), 0.85, 0.02, -0.35, 0, -0.45)), view: [0.3, 0.75, 1.4] }; },
  lastletter(c) { return { g: group(at(block('A', WHITE, INK, 1.2), -0.75, 0, 0.1, 0, 0.3), at(block('Z', c, WHITE, 1.2), 0.65, 0, 0, 0, -0.2), at(block('E', INK, WHITE, 1.2), -0.05, 1.21, 0, 0, 0.12)), view: [0.3, 0.35, 1.7] }; },
  'gin-rummy'(c) { return { g: group(fan([card('5', 'h'), card('6', 'h'), card('7', 'h')], 0.3), at(card('K', 'd', { ground: c, ink: WHITE }), 1.75, -0.1, -0.5, 0, -0.2, -0.45)), view: [0.1, 0.25, 1.7] }; },
  hearts(c) { return { g: group(at(card('Q', 's'), -0.95, 0.05, -0.55, 0, 0.15, 0.22), at(puffy(heartShape(), 0.82, c), 0.35, -0.25, 0.45, 0, -0.25, -0.1)), view: [0.2, 0.25, 1.7] }; },
  spades(c) { return { g: group(at(card('K', 'h'), 0.95, 0.05, -0.55, 0, -0.15, -0.22), at(spade3d(c), -0.35, -0.15, 0.45, 0, 0.25, 0.1)), view: [-0.15, 0.25, 1.7] }; },
  cribbage(c) {
    const g = group(box(3.8, 0.4, 1.6, c, 0.18));
    for (let i = 0; i < 12; i++) for (const z of [-0.45, 0, 0.45]) g.add(at(cyl(0.065, 0.02, INK, 0.005), -1.55 + i * 0.282, 0.205, z));
    for (const [x, z, p] of [[-0.14, -0.45, WHITE], [0.7, 0, RED], [1.27, 0.45, INK]]) g.add(at(cyl(0.09, 0.55, p, 0.04), x, 0.45, z), at(ball(0.15, p), x, 0.78, z));
    return { g, view: [0.55, 0.85, 1.3] };
  },
  eightswild(c) { return { g: fan([card('8', 'h'), card('8', 'd', { ground: c, ink: WHITE }), card('8', 's')], 0.42), view: [-0.15, 0.2, 1.7] }; },
  propertydeal(c) { return { g: group(at(house(WHITE, c), -0.75, 0, 0.2, 0, 0.3), at(house(c, INK), 0.95, 0, -0.45, 0, -0.15), at(coin(), 0.55, 0.12, 1.0)), view: [0.3, 0.55, 1.55] }; },
  fourgroups(c) { return { g: group(at(box(1.1, 1.1, 0.6, c, 0.16), -0.6, 0.6), at(box(1.1, 1.1, 0.6, GOLD, 0.16), 0.6, 0.6), at(box(1.1, 1.1, 0.6, '#3aa6a0', 0.16), -0.6, -0.6), at(box(1.1, 1.1, 0.6, WHITE, 0.16), 0.6, -0.6)), view: [0.45, 0.35, 1.6] }; },
  whodunit(c) {
    // False Alibi: five people who agree, and one in red who does not.
    const g = group();
    [[-1.7, WHITE], [-0.85, c], [0, '#e2543f'], [0.85, c], [1.7, WHITE]].forEach(([x, tone], i) => {
      const odd = i === 2;
      g.add(at(group(at(cyl(0.34, 0.9, tone, 0.16), 0, 0), at(ball(0.3, tone), 0, 0.78)), x, odd ? 0.45 : 0, odd ? 0.5 : 0, 0, 0, odd ? -0.18 : 0));
    });
    return { g: group(at(g, 0, 0, 0, 0, -0.25)), view: [0.25, 0.4, 1.7] };
  },
  numberpath(c) {
    // Threestep: a circle, a triangle and a square joined by one ribbon.
    const tri = new THREE.Shape([new THREE.Vector2(0, 0.62), new THREE.Vector2(0.6, -0.42), new THREE.Vector2(-0.6, -0.42)]);
    const prism = mesh(new THREE.ExtrudeGeometry(tri, { depth: 0.3, bevelEnabled: true, bevelThickness: 0.1, bevelSize: 0.1, bevelSegments: 8 }), WHITE);
    const ribbon = new THREE.CatmullRomCurve3([[-1.55, -0.75, 0], [-0.2, -0.75, 0], [0.05, 0.1, 0], [0.3, 0.8, 0], [1.6, 0.8, 0]].map((p) => new THREE.Vector3(...p)));
    const g = group(mesh(new THREE.TubeGeometry(ribbon, 80, 0.2, 24), c), at(cyl(0.56, 0.4, '#e2543f', 0.12), -1.55, -0.75, 0, HALF), at(prism, 0.05, 0.1, -0.15), at(box(1, 1, 0.45, '#2aa79d', 0.18), 1.6, 0.8));
    return { g: group(at(g, 0, 0, 0, -0.25, 0.35)), view: [0.3, 0.45, 1.6] };
  },
  wordladder(c) {
    const g = group(at(box(0.28, 3.4, 0.28, c, 0.13), -0.8, 0), at(box(0.28, 3.4, 0.28, c, 0.13), 0.8, 0));
    for (let i = 0; i < 4; i++) g.add(at(cyl(0.11, 1.5, WHITE, 0.03), 0, -1.2 + i * 0.8, 0, 0, 0, HALF));
    return { g: group(at(g, 0, 0, 0, -0.18, 0.45, -0.08)), view: [0.1, 0.25, 1.7] };
  },
  // Running Order: an engine and three freight cars on a length of rail, one lifted out to be moved.
  breaker(c) {
    const g = group(box(5.6, 0.1, 0.12, INK, 0.04));
    const wheels = (x, y) => { for (const dx of [-0.3, 0.3]) g.add(at(ball(0.16, INK), x + dx, y - 0.34, 0.34)); };
    g.add(at(box(0.6, 0.55, 0.62, c, 0.1), -2.05, 0.5, 0), at(box(0.5, 0.95, 0.66, c, 0.1), -1.55, 0.72, 0), at(box(0.18, 0.3, 0.18, INK, 0.05), -2.2, 0.92, 0));
    wheels(-1.8, 0.56);
    [[RED, -0.55, 0.52], ['#3aa6a0', 0.55, 1.12], [WHITE, 1.65, 0.52]].forEach(([p, x, y]) => { g.add(at(box(0.92, 0.6, 0.64, p, 0.12), x, y, 0)); wheels(x, y); });
    return { g, view: [0.4, 0.75, 1.4] };
  },
  brass() {
    const g = group();
    for (let i = 0; i < 5; i++) g.add(at(coin('#b98a42'), -0.55 + Math.sin(i * 2.1) * 0.05, i * 0.23, Math.cos(i * 1.7) * 0.05));
    for (let i = 0; i < 3; i++) g.add(at(coin(STEEL), 0.95 + Math.cos(i * 2) * 0.05, i * 0.23, 0.45));
    g.add(at(coin(GOLD), 0.35, 0.55, 1.15, HALF - 0.25, 0, 0));
    return { g, view: [0.3, 0.7, 1.45] };
  },
  // The council's seal: a stack of gold coins with a gavel lying across them.
  gilded(c) {
    const stack = group(...[0, 1, 2, 3].map((i) => at(coin(c), -0.3 + (i % 2) * 0.06, i * 0.23, 0)));
    const gavel = group(at(cyl(0.34, 1.2, INK, 0.1), 0, 0, 0, 0, 0, HALF), at(cyl(0.11, 1.8, WHITE, 0.05), 0, -0.9));
    return { g: group(at(stack, -0.4, -0.6, 0.2), at(gavel, 0.7, 0.75, 0, 0, -0.3, -0.7)), view: [0.3, 0.5, 1.6] };
  },
  quest(c) {
    const shield = new THREE.Shape();
    shield.moveTo(-1.15, 1.1); shield.lineTo(1.15, 1.1); shield.bezierCurveTo(1.15, -0.2, 0.75, -0.9, 0, -1.4); shield.bezierCurveTo(-0.75, -0.9, -1.15, -0.2, -1.15, 1.1);
    return { g: group(at(solid(shield, 0.28, c, 0.2), 0, 0), at(ball(0.34, WHITE), 0, 0.15, 0.3)), view: [0.3, 0.25, 1.7] };
  },
  // Lines Down: a wire pole with one bulb lit again.
  linesdown(c) {
    const wire = (pts) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 64, 0.045, 12), INK);
    const bulb = mat(GOLD, { emissive: '#ffb02e', emissiveIntensity: 0.55 });
    return { g: group(at(box(0.3, 3.1, 0.3, c, 0.14), -1.2, 0), at(box(1.3, 0.24, 0.3, c, 0.11), -1.2, 1.2), wire([[-0.7, 1.3, 0], [0.2, 0.75, 0], [1.9, 1.05, 0]]),
      at(cyl(0.22, 0.34, INK, 0.05), 0.55, 0.62), at(ball(0.56, bulb), 0.55, -0.02)), view: [0.2, 0.25, 1.7] };
  },
  // Beeswax: three cells of the floor, and the polish tin standing on them.
  beeswax(c) {
    const cell = (x, z, p) => at(mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.34, 6), p), x, -0.6, z);
    return { g: group(cell(-0.83, -0.45, c), cell(0.83, -0.45, c), cell(0, 0.98, GOLD), at(cyl(0.62, 0.7, WHITE, 0.14), -0.1, 0.06, 0.05), at(cyl(0.66, 0.24, GOLD, 0.08), -0.1, 0.5, 0.05)), view: [0.3, 0.75, 1.4] };
  },
  // On the Hour: the one right watch, at one o'clock.
  onthehour(c) {
    const g = group(at(cyl(1.35, 0.42, c, 0.14), 0, 0, 0, HALF), at(cyl(1.1, 0.1, WHITE, 0.03), 0, 0, 0.21, HALF), at(cyl(0.2, 0.34, GOLD, 0.06), 0, 1.5), at(mesh(new THREE.TorusGeometry(0.28, 0.07, 16, 64), GOLD), 0, 1.86),
      at(box(0.11, 0.8, 0.08, INK, 0.04), 0.18, 0.33, 0.3, 0, 0, -0.52), at(box(0.13, 0.55, 0.08, INK, 0.04), 0, 0.24, 0.32), at(ball(0.11, INK), 0, 0, 0.32));
    for (let i = 0; i < 12; i++) g.add(at(ball(0.055, INK), Math.sin(i * Math.PI / 6) * 0.92, Math.cos(i * Math.PI / 6) * 0.92, 0.27));
    return { g: group(at(g, 0, 0, 0, -0.08, -0.25, -0.1)), view: [0.1, 0.2, 1.7] };
  },
  // Wards: one great lock and its key.
  wards(c) {
    const lock = group(at(box(2.1, 1.75, 0.75, c, 0.28), 0, 0), at(mesh(new THREE.TorusGeometry(0.66, 0.17, 24, 64, Math.PI), STEEL), 0, 1.12), at(cyl(0.17, 0.3, STEEL, 0.03), -0.66, 0.98), at(cyl(0.17, 0.3, STEEL, 0.03), 0.66, 0.98),
      at(cyl(0.24, 0.08, INK, 0.02), 0, 0.12, 0.38, HALF), at(box(0.17, 0.5, 0.08, INK, 0.04), 0, -0.2, 0.38));
    const key = group(at(mesh(new THREE.TorusGeometry(0.34, 0.11, 16, 64), GOLD), 0, 0.85), at(cyl(0.1, 1.2, GOLD, 0.03), 0, 0), at(box(0.34, 0.14, 0.14, GOLD, 0.05), 0.2, -0.45), at(box(0.26, 0.14, 0.14, GOLD, 0.05), 0.16, -0.18));
    return { g: group(at(lock, -0.35, 0, 0, 0, 0.25), at(key, 1.35, -0.25, 0.65, 0, -0.2, 0.55)), view: [0.2, 0.3, 1.7] };
  },
  // Early Round: the milk float.
  earlyround(c) {
    const g = group(at(box(2.5, 0.4, 1.3, c, 0.14), 0.15, 0), at(box(0.85, 0.85, 1.2, c, 0.24), -1.05, 0.5), at(box(1.75, 0.16, 1.3, WHITE, 0.07), 0.55, 1.45));
    for (const x of [-0.28, 1.38]) for (const z of [-0.55, 0.55]) g.add(at(cyl(0.05, 1.25, INK, 0.01), x, 0.8, z));
    for (const x of [0.05, 0.55, 1.05]) for (const z of [-0.28, 0.28]) g.add(at(cyl(0.17, 0.55, WHITE, 0.07), x, 0.47, z), at(cyl(0.09, 0.16, RED, 0.03), x, 0.8, z));
    for (const x of [-0.9, 0.95]) for (const z of [-0.68, 0.68]) g.add(at(cyl(0.38, 0.26, INK, 0.1), x, -0.25, z, HALF), at(cyl(0.15, 0.3, STEEL, 0.03), x, -0.25, z, HALF));
    return { g: group(at(g, 0, 0, 0, 0, 0.55)), view: [0.1, 0.45, 1.7] };
  },
  // Right of Way: a car on its lane.
  rightofway(c) {
    const g = group(at(box(2.3, 0.16, 4.2, INK, 0.06), 0, -0.5), at(box(1.25, 0.5, 2.3, c, 0.22), 0, 0.02), at(box(1.05, 0.48, 1.15, c, 0.22), 0, 0.42, 0.1), at(box(1.09, 0.28, 0.85, '#2b3550', 0.1), 0, 0.46, 0.1));
    for (const z of [-1.75, 1.75]) g.add(at(box(0.12, 0.03, 0.5, WHITE, 0.01), -0.85, -0.41, z), at(box(0.12, 0.03, 0.5, WHITE, 0.01), 0.85, -0.41, z));
    for (const x of [-0.62, 0.62]) for (const z of [-0.72, 0.72]) g.add(at(cyl(0.3, 0.22, '#111018', 0.08), x, -0.14, z, 0, 0, HALF));
    for (const x of [-0.4, 0.4]) g.add(at(box(0.26, 0.14, 0.05, RED, 0.02), x, 0.08, 1.16));
    return { g: group(at(g, 0, 0, 0, 0, -0.45)), view: [0.15, 0.7, 1.55] };
  },
  // Hidden games: their front pictures only.
  truths(c) { return { g: group(at(block('1', WHITE, INK, 1.1), -1.3, 0, 0, 0, 0.35), at(block('2', WHITE, INK, 1.1), 0, 0, 0.35, 0, -0.1), at(block('?', c, WHITE, 1.1), 1.3, 0, 0, 0, -0.35)), view: [0.25, 0.45, 1.7] }; },
  table(c) { return { g: group(at(block('?', c, WHITE, 1.5), -0.85, 0, 0.1, 0, 0.35), at(block('!', WHITE, INK, 1.2), 0.85, -0.15, 0.2, 0, -0.3), at(block('?', INK, WHITE, 0.8), 0.2, 1.05, -0.3, 0, 0.2, 0.2)), view: [0.25, 0.4, 1.7] }; },
  waystone(c) {
    const stone = (r, y, x, p) => { const m = ball(r, p); m.scale.set(1.45, 0.62, 1.2); m.position.set(x, y, 0); return m; };
    return { g: group(stone(0.95, -0.9, 0, c), stone(0.7, 0.05, 0.12, WHITE), stone(0.5, 0.75, -0.05, c), stone(0.3, 1.22, 0.06, GOLD)), view: [0.2, 0.3, 1.7] };
  },
  // Slack Tide's front picture: the five creature tiles, the last two still sinking into place.
  slacktideTable() {
    const piece = (kind, x, y, z, turn = 0) => at(seaTile(kind), x, y, z, -0.06, -0.12, turn);
    return { g: group(piece('kelp', -1.12, -1.1, 0), piece('mussel', 0, -1.1, 0), piece('star', 1.12, -1.1, 0), piece('urchin', -0.62, 0.12, 0.05, 0.14), piece('crab', 0.7, 0.78, 0.1, -0.2)), view: [0.22, 0.3, 1.7] };
  },
  // Hearts' own front picture (games/hearts/tools/art.mjs): a fanned hand with the Queen of Spades, and one big heart.
  heartsTable(c) {
    const hand = fan([card('10', 'h'), card('J', 'h'), card('Q', 's'), card('K', 'h'), card('A', 'h')], 0.24);
    const g = group(at(hand, 0, 0.3, -0.4), at(puffy(heartShape(), 0.9, c), 1.25, -0.95, 0.9, 0, -0.3, -0.12), at(puffy(heartShape(0.42), 0.4, c), -1.7, -1.35, 0.75, 0, 0.3, 0.2));
    return { g, view: [0.05, 0.3, 1.7] };
  },
  spadesTable(c) {
    const hand = fan([card('10', 's'), card('J', 's'), card('Q', 's'), card('K', 's'), card('A', 's')], 0.24);
    return { g: group(at(hand, 0, 0.35, -0.4), at(spade3d(c), 1.3, -0.85, 0.9, 0, -0.3, -0.1), at(spade3d(c, 0.42), -1.7, -1.3, 0.75, 0, 0.35, 0.2)), view: [0.05, 0.3, 1.7] };
  },
  cribbageTable(c) {
    const board = group(box(4.4, 0.42, 1.7, c, 0.2));
    for (let i = 0; i < 14; i++) for (const z of [-0.48, 0, 0.48]) board.add(at(cyl(0.065, 0.02, INK, 0.005), -1.84 + i * 0.283, 0.215, z));
    for (const [x, z, p] of [[-0.42, -0.48, WHITE], [0.71, 0, RED], [1.28, 0.48, INK]]) board.add(at(cyl(0.1, 0.6, p, 0.04), x, 0.47, z), at(ball(0.17, p), x, 0.83, z));
    const hand = fan([card('5', 'h'), card('5', 's'), card('5', 'd'), card('J', 'c')], 0.3);
    return { g: group(at(hand, 0, 0.75, -1.3), at(board, 0, -1.0, 0.5, 0, 0.18)), view: [0.3, 0.75, 1.5] };
  },
  eightswildTable(c) {
    const hand = fan([card('8', 'h'), card('8', 's'), card('8', 'd', { ground: c, ink: WHITE }), card('8', 'c')], 0.4);
    return { g: group(at(hand, 0, 0.1, 0)), view: [-0.1, 0.25, 1.7] };
  },
  // The front page's lead picture: the pieces of a game night, together.
  hero() {
    const cards = fan([card('A', 's'), card('K', 'h'), card('Q', 'd', { ground: '#2fb187', ink: WHITE })], 0.34);
    const g = group(at(cards, 0.1, 0.55, -0.9), at(die('#e5484d', [5, 1, 3]), -1.55, -0.35, 0.55, 0, 0.45), at(die(WHITE, [3, 6, 2], INK), -2.75, -0.35, -0.3, 0, -0.2),
      at(pawn('#f5b82e'), 1.75, -1.0, 0.35), at(pawn('#4f7df5'), 2.75, -1.0, -0.35), at(coin(), 0.35, -0.89, 1.15), at(coin('#e5484d'), 0.45, -0.66, 1.1));
    return { g, view: [0.08, 0.42, 1.6] };
  },
};
export { card, coin, die, pawn };
