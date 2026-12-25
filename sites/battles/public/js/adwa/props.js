// Adwa's cut-outs that are not soldiers: the trees of the Tigray highlands, the people and beasts round the camps,
// dust, muzzle flash, the trodden ground, and the mountains themselves, painted as the church painters banded a
// mountain. sprites.js hands over its brush (`at`, `poly`, `oval` and the rest) so the line is the same everywhere.
const INK = '#1b1512', WHITE = '#f4ecd8', RED = '#b8291f', YELLOW = '#e8b530', GREEN = '#2f7a45', BLUE = '#27508f';
const WOOD = '#6b4423', EARTH = '#8a3b22', SKIN = '#7a4a2e', DUN = '#b08a5a';
export const PEAK_AT = { y: 1536, w: 256, h: 384 };

// The outlines of three peaks, after the spires east of Adwa: a needle, a pair of horns and a broken molar.
const PEAKS = [
  [[4, 384], [30, 250], [58, 272], [84, 120], [104, 172], [128, 14], [150, 150], [172, 96], [196, 240], [222, 212], [252, 384]],
  [[4, 384], [40, 200], [70, 60], [92, 160], [118, 212], [150, 90], [176, 20], [198, 150], [226, 232], [252, 384]],
  [[4, 384], [36, 180], [60, 92], [90, 70], [110, 112], [140, 60], [170, 64], [196, 122], [214, 232], [252, 384]],
];
const BANDS = [EARTH, GREEN, YELLOW, BLUE, EARTH, GREEN, '#5b3a7a', YELLOW, BLUE];

export function paintProps(c, { at, poly, path, oval, stick, fill, line, face, eye, horse, X }) {
  // The candelabra tree (a euphorbia): arms that turn upwards from one trunk.
  at('euphorbia', () => {
    stick([X, 182], [X, 132], WOOD, 7);
    for (const k of [-3, -2, -1, 0, 1, 2, 3]) {
      const top = [X + k * 15, 44 + Math.abs(k) * 12];
      for (const [w, colour] of [[11, INK], [7, GREEN]]) { c.beginPath(); c.moveTo(X, 138); c.quadraticCurveTo(X + k * 15, 136, top[0], top[1]); line(w, colour); }
      oval(top[0], top[1] - 2, 3, 3, YELLOW, 1.4);
    }
  });
  at('fire', () => {
    stick([40, 178], [88, 168], WOOD, 6); stick([88, 178], [40, 168], WOOD, 6);
    poly([[40, 170], [48, 128], [58, 146], [64, 100], [74, 140], [84, 122], [90, 170]], RED, 2.6);
    poly([[52, 170], [58, 146], [64, 128], [72, 150], [78, 170]], YELLOW, 0);
  });
  // A woman of the camp with a water jar on her head.
  at('woman', () => {
    oval(X - 9, 181, 8, 4.2, SKIN, 2.4); oval(X + 9, 181, 8, 4.2, SKIN, 2.4);
    poly([[X - 19, 76], [X + 19, 76], [X + 26, 178], [X - 26, 178]], WHITE);
    poly([[X - 25, 168], [X + 25, 168], [X + 26, 178], [X - 26, 178]], GREEN, 2.4);
    path([[X - 16, 80], [X + 12, 150]], 2.2); path([[X + 6, 90], [X - 6, 168]], 1.6);
    face(X, 52, 0.94, SKIN);
    oval(X, 18, 15, 17, EARTH); oval(X, 3, 8, 4, EARTH, 2.4); path([[X - 12, 16], [X + 12, 16]], 2, YELLOW);
    stick([X + 22, 84], [X + 15, 22], WHITE, 7); oval(X + 15, 22, 5, 5, SKIN, 2.2);
  });
  // A pack mule: the mountain guns and the cartridges went on mules.
  at('mule', () => {
    horse(DUN, BLUE, 0, true);
    poly([[42, 86], [70, 80], [94, 88], [92, 110], [44, 110]], WHITE); path([[56, 84], [56, 110]], 2); path([[78, 84], [78, 110]], 2);
    poly([[26, 66], [20, 44], [30, 62]], DUN, 2.4);
  });
  at('zebu', () => {
    for (const x of [34, 46, 84, 96]) stick([x, 138], [x - 2, 178], WHITE, 7);
    oval(66, 128, 40, 20, WHITE); oval(50, 108, 14, 11, WHITE);
    poly([[30, 120], [10, 112], [6, 130], [18, 140], [32, 138]], WHITE);
    for (const k of [-1, 1]) { c.beginPath(); c.moveTo(16, 112); c.quadraticCurveTo(16 + k * 16, 96, 12 + k * 8, 78); line(5); c.beginPath(); c.moveTo(16, 112); c.quadraticCurveTo(16 + k * 16, 96, 12 + k * 8, 78); line(2.4, YELLOW); }
    oval(15, 122, 2.2, 2.2, INK, 0); oval(78, 124, 10, 7, EARTH, 0); oval(58, 134, 6, 5, EARTH, 0);
    path([[104, 118], [116, 150]], 3);
  });
  // A vulture on the wing, seen from below.
  at('bird', () => {
    c.beginPath(); c.moveTo(6, 96); c.quadraticCurveTo(34, 62, 60, 92); c.lineTo(64, 84); c.lineTo(68, 92); c.quadraticCurveTo(94, 62, 122, 96);
    c.quadraticCurveTo(92, 86, 70, 108); c.lineTo(64, 122); c.lineTo(58, 108); c.quadraticCurveTo(36, 86, 6, 96); c.closePath(); fill(INK, 0);
  });
  // Ground that feet have gone over: a scatter of prints, laid flat on the cloth.
  at('track', () => {
    for (let k = 0; k < 26; k++) {
      const x = 14 + ((k * 53) % 100), y = 12 + ((k * 89) % 168);
      c.beginPath(); c.ellipse(x, y, 5.5, 2.8, (k % 5) * 0.3 - 0.6, 0, Math.PI * 2); c.fillStyle = 'rgba(84, 46, 20, 0.8)'; c.fill();
    }
  });
  at('dust', () => {
    for (const [x, y, r] of [[40, 130, 24], [72, 112, 30], [94, 136, 22], [60, 148, 26]]) { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fillStyle = 'rgba(214, 170, 96, 0.5)'; c.fill(); }
    c.beginPath(); c.arc(70, 122, 16, 3.4, 5.6); line(2, 'rgba(120, 78, 36, 0.6)');
  });
  at('flash', () => {
    const star = [];
    for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2, r = k % 2 ? 16 : 44; star.push([64 + Math.cos(a) * r, 110 + Math.sin(a) * r]); }
    poly(star, YELLOW, 2.4); oval(64, 110, 10, 10, WHITE, 0);
  });

  // The mountains: a jagged outline filled with bands of colour, each band cut to a zigzag and marked with dots.
  PEAKS.forEach((outline, k) => {
    c.save(); c.translate(k * PEAK_AT.w, PEAK_AT.y);
    const trace = () => { c.beginPath(); outline.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); };
    c.save(); trace(); c.clip();
    for (let b = BANDS.length - 1; b >= 0; b--) {
      const top = 384 - (b + 1) * 43, zig = [];
      for (let x = -8; x <= 264; x += 17) zig.push([x, top + ((x / 17 + b) & 1 ? 9 : -9)]);
      c.beginPath(); zig.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.lineTo(264, 400); c.lineTo(-8, 400); c.closePath();
      c.fillStyle = BANDS[(b + k * 2) % BANDS.length]; c.fill(); c.lineWidth = 4; c.strokeStyle = INK; c.stroke();
      for (let x = 8 + (b % 2) * 8; x < 256; x += 17) { c.beginPath(); c.arc(x, top + 26, 3.2, 0, Math.PI * 2); c.fillStyle = b % 2 ? WHITE : INK; c.fill(); }
    }
    c.restore();
    trace(); c.lineWidth = 7; c.strokeStyle = INK; c.stroke();
    c.restore();
  });
  // The moon and the sun with faces, as they look down from the corners of the old paintings.
  const brow = (y) => { c.beginPath(); c.moveTo(X - 22, y - 9); c.quadraticCurveTo(X - 11, y - 16, X - 2, y - 7); c.lineTo(X - 2, y + 16); c.lineTo(X + 4, y + 17); c.moveTo(X + 22, y - 9); c.quadraticCurveTo(X + 11, y - 16, X + 2, y - 8); line(2.6); path([[X - 8, y + 26], [X + 8, y + 26]], 2.6); };
  at('moon', () => {
    oval(X, 96, 52, 52, WHITE, 4);
    c.beginPath(); c.arc(X, 96, 50, -1.2, 1.2); c.quadraticCurveTo(X + 14, 96, X + 18, 50); c.closePath(); c.fillStyle = '#b9c4dc'; c.fill();
    eye(X - 13, 92, 1.7); eye(X + 13, 92, 1.7); brow(92);
  });
  at('sun', () => {
    const rays = [];
    for (let k = 0; k < 24; k++) { const a = (k / 24) * Math.PI * 2, r = k % 2 ? 40 : 60; rays.push([X + Math.cos(a) * r, 96 + Math.sin(a) * r]); }
    poly(rays, RED, 3); oval(X, 96, 38, 38, YELLOW, 3.4);
    eye(X - 12, 92, 1.5); eye(X + 12, 92, 1.5); brow(92);
  });
}
