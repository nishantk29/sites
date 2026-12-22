// The front page's pictures: each battle's own place at its own hour, painted on a canvas. The land and the armies are
// painted once; only what would move (fire, rain, dust, mist, arrows, glints) is painted again, and only for the scene
// on screen. Under reduced motion nothing moves. No library.
const TAU = Math.PI * 2;
const random = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let x = Math.imul(seed ^ (seed >>> 15), 1 | seed); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };

// --- small shapes. Each is drawn standing on (x, y), about s tall. ---
const line = (c, pts, w) => { c.lineWidth = w; c.beginPath(); pts.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x, y)); c.stroke(); };
const poly = (c, pts) => { c.beginPath(); pts.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x, y)); c.closePath(); c.fill(); };
const dot = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
function man(c, x, y, s, gear) {
  poly(c, [[x - s * 0.14, y], [x - s * 0.1, y - s * 0.62], [x + s * 0.1, y - s * 0.62], [x + s * 0.14, y], [x, y - s * 0.3]]);
  dot(c, x, y - s * 0.74, s * 0.11);
  if (gear === 'spear') line(c, [[x + s * 0.17, y], [x + s * 0.22, y - s * 1.5]], s * 0.05);
  if (gear === 'shield') { c.beginPath(); c.ellipse(x - s * 0.14, y - s * 0.38, s * 0.14, s * 0.25, 0, 0, TAU); c.fill(); line(c, [[x + s * 0.17, y], [x + s * 0.2, y - s * 1.3]], s * 0.05); }
  if (gear === 'bow') { c.lineWidth = s * 0.05; c.beginPath(); c.arc(x + s * 0.08, y - s * 0.55, s * 0.34, -1.2, 1.2); c.stroke(); }
}
function horse(c, x, y, s, way = 1) {
  c.save(); c.translate(x, y); c.scale(way * s, s);
  poly(c, [[-0.5, -0.62], [0.3, -0.66], [0.5, -1.0], [0.78, -0.82], [0.72, -0.74], [0.54, -0.82], [0.42, -0.44], [-0.44, -0.4], [-0.72, -0.22]]);
  for (const [a, b] of [[-0.4, -0.5], [-0.26, -0.16], [0.26, 0.42], [0.38, 0.28]]) line(c, [[a, -0.46], [b, 0]], 0.07);
  man(c, 0.02, -0.58, 0.7, 'spear');
  c.restore();
}
function elephant(c, x, y, s) {
  c.beginPath(); c.ellipse(x, y - s * 0.6, s * 0.55, s * 0.36, 0, 0, TAU); c.fill(); dot(c, x + s * 0.55, y - s * 0.72, s * 0.26);
  line(c, [[x + s * 0.74, y - s * 0.68], [x + s * 0.88, y - s * 0.34], [x + s * 0.8, y - s * 0.12]], s * 0.11);
  for (const dx of [-0.36, -0.16, 0.2, 0.4]) c.fillRect(x + dx * s - s * 0.07, y - s * 0.4, s * 0.14, s * 0.4);
  c.fillRect(x - s * 0.24, y - s * 1.1, s * 0.46, s * 0.18); man(c, x - s * 0.02, y - s * 1.06, s * 0.36, 'spear');
}
function junk(c, x, y, s, sail) {
  const dark = c.fillStyle;
  poly(c, [[x - s * 0.6, y - s * 0.16], [x - s * 0.44, y], [x + s * 0.4, y], [x + s * 0.64, y - s * 0.24], [x + s * 0.4, y - s * 0.12], [x - s * 0.42, y - s * 0.12]]);
  line(c, [[x, y - s * 0.1], [x, y - s * 1.06]], s * 0.035);
  c.fillStyle = sail; poly(c, [[x - s * 0.3, y - s * 0.2], [x - s * 0.24, y - s * 0.9], [x + s * 0.2, y - s * 0.98], [x + s * 0.32, y - s * 0.22]]);
  for (let i = 1; i < 5; i++) line(c, [[x - s * 0.29, y - s * (0.2 + i * 0.15)], [x + s * 0.29, y - s * (0.22 + i * 0.158)]], s * 0.02);
  c.fillStyle = dark;
}
function carrier(c, x, y, s) {
  poly(c, [[x - s, y - s * 0.16], [x + s, y - s * 0.16], [x + s * 0.82, y], [x - s * 0.86, y]]);
  c.fillRect(x + s * 0.2, y - s * 0.34, s * 0.16, s * 0.18); line(c, [[x + s * 0.28, y - s * 0.34], [x + s * 0.28, y - s * 0.52]], s * 0.015);
}
function plane(c, x, y, s, tip) {
  c.save(); c.translate(x, y); c.rotate(tip);
  poly(c, [[-s * 0.5, 0], [s * 0.45, -s * 0.07], [s * 0.55, 0], [s * 0.45, s * 0.07]]); poly(c, [[0, 0], [s * 0.12, -s * 0.45], [s * 0.22, 0], [s * 0.12, s * 0.45]]); poly(c, [[-s * 0.5, 0], [-s * 0.42, -s * 0.18], [-s * 0.34, 0], [-s * 0.42, s * 0.18]]);
  c.restore();
}
const cart = (c, x, y, s) => { c.fillRect(x - s * 0.5, y - s * 0.55, s, s * 0.3); for (const d of [-0.3, 0.3]) { dot(c, x + d * s, y - s * 0.18, s * 0.18); } line(c, [[x + s * 0.5, y - s * 0.4], [x + s * 0.86, y - s * 0.66]], s * 0.14); man(c, x - s * 0.1, y - s * 0.55, s * 0.55, 'spear'); };
const cannon = (c, x, y, s) => { dot(c, x, y - s * 0.3, s * 0.3); line(c, [[x - s * 0.5, y], [x, y - s * 0.34], [x + s * 0.72, y - s * 0.56]], s * 0.18); };

// --- the land ---
function sky(c, W, H, stops) { const g = c.createLinearGradient(0, 0, 0, H); stops.forEach((col, i) => g.addColorStop(i / (stops.length - 1), col)); c.fillStyle = g; c.fillRect(0, 0, W, H); }
function sun(c, x, y, r, col, glow) {
  const g = c.createRadialGradient(x, y, r * 0.6, x, y, r * 7); g.addColorStop(0, glow); g.addColorStop(1, 'transparent');
  c.fillStyle = g; c.fillRect(x - r * 7, y - r * 7, r * 14, r * 14); c.fillStyle = col; dot(c, x, y, r);
}
// A line of hills: each point the last one nudged, smoothed by two sizes of swell. sharp makes peaks.
function ridge(c, W, H, at, amp, col, seed, sharp = 0) {
  const r = random(seed), a = r() * 9, b = r() * 9;
  c.fillStyle = col; c.beginPath(); c.moveTo(0, H);
  for (let x = 0; x <= W + 6; x += 6) {
    const u = x / Math.max(W, 700);
    let v = Math.sin(u * 7 + a) * 0.55 + Math.sin(u * 17 + b) * 0.3 + Math.sin(u * 43 + a * b) * 0.12;
    if (sharp) v = 1 - 2 * Math.abs(Math.sin(u * sharp + a) * 0.7 + Math.sin(u * sharp * 2.7 + b) * 0.3);
    c.lineTo(x, H * at - v * amp * H + (r() - 0.5) * 2);
  }
  c.lineTo(W, H); c.fill();
}
const ground = (c, W, H, at, col) => { c.fillStyle = col; c.fillRect(0, H * at, W, H * (1 - at)); };
// A file of soldiers from one point to another, smaller as they go back.
function file(c, n, from, to, s, gear, r, draw = man) {
  const all = [];
  for (let i = 0; i < n; i++) { const u = r(); all.push([from[0] + (to[0] - from[0]) * u + (r() - 0.5) * s * 3, from[1] + (to[1] - from[1]) * u + (r() - 0.5) * s * 1.4]); }
  all.sort((a, b) => a[1] - b[1]).forEach(([x, y]) => draw(c, x, y, s * (0.85 + r() * 0.3), gear));
}

// --- what moves. Each draws one instant; time is in seconds. ---
const specks = (colour, n, vx, vy, size, len = 0) => (c, W, H, t) => {
  const r = random(7); c.fillStyle = colour; c.strokeStyle = colour;
  for (let i = 0; i < n; i++) {
    const k = 0.5 + r(), x = (((r() * W + t * vx * k) % W) + W) % W, y = (((r() * H + t * vy * k) % H) + H) % H;
    if (len) line(c, [[x, y], [x - vx * len, y - vy * len]], size); else dot(c, x, y, size * k);
  }
};
const flames = (spots) => (c, W, H, t) => {
  c.globalCompositeOperation = 'lighter';
  spots(W, H).forEach(([x, y, s], i) => {
    const f = 0.82 + 0.18 * Math.sin(t * 9 + i * 2.1);
    const g = c.createRadialGradient(x, y - s * 0.3, 0, x, y - s * 0.3, s * 1.5); g.addColorStop(0, 'rgba(255,120,30,.45)'); g.addColorStop(1, 'transparent');
    c.fillStyle = g; c.fillRect(x - s * 1.5, y - s * 1.8, s * 3, s * 3);
    for (const [col, k] of [['#b8240a', 1], ['#f5701a', 0.68], ['#ffd470', 0.38]]) {
      c.fillStyle = col; c.beginPath(); c.moveTo(x - s * 0.36 * k, y);
      c.quadraticCurveTo(x - s * 0.34 * k, y - s * k * 0.6, x + Math.sin(t * 6 + i) * s * 0.18, y - s * k * 1.25 * f);
      c.quadraticCurveTo(x + s * 0.34 * k, y - s * k * 0.55, x + s * 0.36 * k, y); c.fill();
    }
  });
  c.globalCompositeOperation = 'source-over';
};
const mist = (colour, at) => (c, W, H, t) => {
  for (let i = 0; i < 6; i++) {
    const x = ((i * 0.23 * W + t * (6 + i * 2)) % (W * 1.4)) - W * 0.2, y = H * (at + (i % 3) * 0.06), rx = W * 0.3;
    c.save(); c.translate(x, y); c.scale(1, 0.16);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, rx); g.addColorStop(0, colour); g.addColorStop(1, 'transparent');
    c.fillStyle = g; c.fillRect(-rx, -rx, rx * 2, rx * 2); c.restore();
  }
};
const both = (...fs) => (c, W, H, t) => fs.forEach((f) => f(c, W, H, t));

// --- the ten. Words lie at the bottom on a phone and at the left on a wide screen, so the armies keep to the right and
// the upper part; k is the size of one man. ---
const boats = (W, H) => Array.from({ length: 9 }, (_, i) => [W * (0.3 + i * 0.085) + (i % 2) * 8, H * (0.55 + (i % 3) * 0.03), Math.min(W, H) * (0.05 + (i % 3) * 0.012)]);
const near = (W, H) => [[0.5, 0.56, 0.13], [0.97, 0.53, 0.14], [0.7, 0.585, 0.22]].map(([x, y, s]) => [W * x, H * y, Math.min(W * 1.2, H) * s]);
export const SCENES = {
  // The first screen: the fireships arriving, seen from close by.
  open: {
    lift: 0.04,
    paint(c, W, H, k, r) {
      sky(c, W, H, ['#05030b', '#200b17', '#5a1a10']); sun(c, W * 0.66, H * 0.2, k * 1.1, '#f3d695', 'rgba(243,214,149,.18)');
      ridge(c, W, H, 0.42, 0.09, '#2a0f18', 14); ridge(c, W, H, 0.47, 0.05, '#150811', 19);
      const g = c.createLinearGradient(0, H * 0.48, 0, H); g.addColorStop(0, '#5a1c10'); g.addColorStop(0.3, '#120810'); g.addColorStop(1, '#05040a'); c.fillStyle = g; c.fillRect(0, H * 0.48, W, H);
      for (let i = 0; i < 130; i++) { const y = r(); c.fillStyle = `rgba(255,${110 + (r() * 100 | 0)},40,${0.08 + r() * 0.35})`; c.fillRect(W * (0.3 + r() * 0.72), H * (0.55 + y * 0.3), k * (0.3 + y * 2), 2); }
      c.fillStyle = c.strokeStyle = '#08050a';
      near(W, H).forEach(([x, y, s], i) => junk(c, x, y, s, ['#3b1420', '#5a1810', '#a32410'][i]));
    },
    move: both(flames((W, H) => near(W, H).flatMap(([x, y, s]) => [[x + s * 0.24, y - s * 0.14, s * 0.3], [x - s * 0.18, y - s * 0.12, s * 0.17]])), specks('rgba(255,170,60,.85)', 110, -14, -40, 1.6)),
  },
  'red-cliffs': {
    paint(c, W, H, k, r) {
      sky(c, W, H, ['#07050d', '#1a0b18', '#3a1014']); sun(c, W * 0.82, H * 0.14, k * 0.8, '#f3d695', 'rgba(243,214,149,.16)');
      ridge(c, W, H, 0.45, 0.07, '#22101a', 4); ridge(c, W, H, 0.49, 0.04, '#120910', 9);
      const g = c.createLinearGradient(0, H * 0.5, 0, H); g.addColorStop(0, '#3a1210'); g.addColorStop(0.35, '#0d0810'); g.addColorStop(1, '#05040a'); c.fillStyle = g; c.fillRect(0, H * 0.5, W, H);
      c.fillStyle = c.strokeStyle = '#08050a';
      boats(W, H).forEach(([x, y, s], i) => junk(c, x, y, s * 2, i % 2 ? '#8f1f10' : '#3b1420'));
      for (let i = 0; i < 70; i++) { c.fillStyle = `rgba(255,${110 + (r() * 90 | 0)},40,${0.1 + r() * 0.3})`; c.fillRect(W * (0.28 + r() * 0.7), H * (0.57 + r() * 0.2), k * (0.2 + r() * 0.7), 2); }
    },
    move: both(flames((W, H) => boats(W, H).filter((_, i) => i % 2 === 0).map(([x, y, s]) => [x + s * 0.3, y - s * 0.2, s * 1.1])), specks('rgba(255,160,60,.8)', 70, -9, -26, 1.4)),
  },
  cannae: {
    paint(c, W, H, k, r) {
      sky(c, W, H, ['#8a3a10', '#d9861f', '#f2b84b']); sun(c, W * 0.72, H * 0.2, k * 1.5, '#fff2c4', 'rgba(255,224,140,.7)');
      ridge(c, W, H, 0.42, 0.06, '#b0611c', 11); ground(c, W, H, 0.46, '#8c4a16');
      // Hannibal's curve: the wings held forward, the centre bowed back, the Roman block pushing into it.
      c.fillStyle = c.strokeStyle = '#3c1606';
      for (let i = 0; i < 46; i++) { const u = i / 45, x = W * (0.3 + u * 0.68), y = H * (0.64 - Math.sin(u * Math.PI) * 0.12); man(c, x, y, k, 'spear'); man(c, x + k * 0.3, y + k * 0.9, k * 1.05, 'spear'); }
      c.fillStyle = c.strokeStyle = '#5d0f08';
      for (let row = 0; row < 4; row++) for (let i = 0; i < 13; i++) man(c, W * 0.5 + i * k * 0.9 + (row % 2) * k * 0.4, H * 0.64 + row * k * 0.85, k * (1 + row * 0.06), 'shield');
      c.fillStyle = c.strokeStyle = '#2a0f04';
      file(c, 8, [W * 0.3, H * 0.74], [W * 0.42, H * 0.7], k * 1.3, 1, r, horse); file(c, 8, [W * 0.99, H * 0.74], [W * 0.88, H * 0.7], k * 1.3, -1, r, horse);
    },
    move: specks('rgba(255,226,160,.45)', 130, 34, -4, 1.3),
  },
  agincourt: {
    paint(c, W, H, k, r) {
      sky(c, W, H, ['#27313f', '#4d5c6d', '#8b99a3']);
      ridge(c, W, H, 0.42, 0.04, '#2f4038', 21); ground(c, W, H, 0.46, '#3d3426');
      // The woods close in on both sides of the field.
      c.fillStyle = '#19261f'; for (let i = 0; i < 90; i++) { const left = i % 2, x = left ? r() * W * 0.22 : W - r() * W * 0.14, y = H * (0.46 + r() * 0.16); poly(c, [[x - k, y], [x, y - k * (2 + r() * 2)], [x + k, y]]); }
      c.fillStyle = c.strokeStyle = '#1d242c'; file(c, 90, [W * 0.3, H * 0.52], [W * 0.68, H * 0.5], k * 0.8, 'spear', r);
      c.fillStyle = c.strokeStyle = '#12100c';
      for (let i = 0; i < 24; i++) line(c, [[W * (0.66 + i * 0.014), H * 0.66 + (i % 2) * k], [W * (0.66 + i * 0.014) - k * 0.9, H * 0.66 - k * 0.9 + (i % 2) * k]], k * 0.14);
      file(c, 30, [W * 0.7, H * 0.68], [W * 0.99, H * 0.66], k * 1.3, 'bow', r);
    },
    move: both(specks('rgba(210,225,240,.32)', 200, -60, 620, 1, 0.02), (c, W, H, t) => {
      c.strokeStyle = '#10151c';
      for (let i = 0; i < 26; i++) { const u = (t * 0.34 + i * 0.077) % 1, x = W * (0.82 - u * 0.4) + (i % 7) * 9, y = H * (0.62 - Math.sin(u * Math.PI) * 0.3) + (i % 5) * 7, tip = Math.cos(u * Math.PI) * 0.7; line(c, [[x, y], [x + 14, y + tip * 14]], 1.6); }
    }),
  },
  panipat: {
    paint(c, W, H, k, r) {
      sky(c, W, H, ['#3b1d4e', '#c0456a', '#ffb35c']); sun(c, W * 0.64, H * 0.4, k * 1.8, '#ffe9a8', 'rgba(255,190,110,.6)');
      ridge(c, W, H, 0.46, 0.015, '#8d3450', 31); ground(c, W, H, 0.47, '#5b1f37');
      c.fillStyle = c.strokeStyle = '#3a1028'; file(c, 8, [W * 0.3, H * 0.53], [W * 0.95, H * 0.52], k * 1.9, 0, r, elephant);
      file(c, 70, [W * 0.28, H * 0.55], [W * 0.95, H * 0.54], k * 0.8, 'spear', r);
      // Babur's carts, roped into a wall, and the horsemen going round its ends.
      c.fillStyle = c.strokeStyle = '#1c0714';
      for (let i = 0; i < 16; i++) cart(c, W * (W < 700 ? 0.3 : 0.44) + i * k * 2, H * 0.66 + Math.sin(i * 0.3) * k * 0.4, k * 1.6);
      file(c, 9, W < 700 ? [W * 0.14, H * 0.68] : [W * 0.4, H * 0.64], W < 700 ? [W * 0.24, H * 0.58] : [W * 0.43, H * 0.57], k * 1.5, 1, r, horse); file(c, 9, [W * 0.99, H * 0.72], [W * 0.93, H * 0.58], k * 1.5, -1, r, horse);
    },
    move: specks('rgba(255,205,160,.4)', 110, 26, -6, 1.5),
  },
  malta: {
    paint(c, W, H, k, r) {
      sky(c, W, H, ['#04263a', '#0d6a7a', '#e7a15c']); sun(c, W * 0.34, H * 0.44, k, '#ffe2a6', 'rgba(255,190,110,.45)');
      ground(c, W, H, 0.48, '#063b4b');
      for (let i = 0; i < 130; i++) { c.fillStyle = `rgba(120,215,215,${r() * 0.35})`; c.fillRect(r() * W, H * (0.49 + r() * 0.3), k * (0.3 + r()), 1.5); }
      c.fillStyle = c.strokeStyle = '#d0a367';
      poly(c, [[W * 0.56, H * 0.64], [W * 0.6, H * 0.5], [W * 0.66, H * 0.52], [W * 0.68, H * 0.4], [W * 0.75, H * 0.4], [W * 0.76, H * 0.47], [W * 0.86, H * 0.47], [W * 0.87, H * 0.36], [W * 0.95, H * 0.36], [W * 0.96, H * 0.52], [W, H * 0.52], [W, H * 0.66]]);
      c.fillStyle = '#8e6a40'; for (let x = 0.69; x < 0.96; x += 0.025) c.fillRect(W * x, H * 0.54, k * 0.3, k * 0.7);
      c.fillStyle = c.strokeStyle = '#d0a367'; for (let x = 0.68; x < 0.75; x += 0.02) c.fillRect(W * x, H * 0.385, W * 0.01, H * 0.02); for (let x = 0.87; x < 0.95; x += 0.02) c.fillRect(W * x, H * 0.345, W * 0.01, H * 0.02);
      c.fillStyle = c.strokeStyle = '#03202b';
      for (let i = 0; i < 7; i++) junk(c, W * (0.22 + i * 0.05) + (i % 2) * k * 2, H * (0.55 + (i % 3) * 0.04), k * (2.4 + (i % 3) * 0.5), '#8c2a1c');
    },
    move: both(flames((W, H) => [[W * 0.64, H * 0.53, H * 0.03], [W * 0.84, H * 0.47, H * 0.022]]), specks('rgba(230,220,200,.22)', 60, 16, -20, 3)),
  },
  austerlitz: {
    light: true,
    paint(c, W, H, k, r) {
      sky(c, W, H, ['#9fc0d8', '#f6d9a0', '#fff3d6']); sun(c, W * 0.62, H * 0.3, k * 2.2, '#fffdf0', 'rgba(255,214,120,.95)');
      ridge(c, W, H, 0.47, 0.09, '#8aa0b2', 41); ridge(c, W, H, 0.57, 0.07, '#5c7288', 43);
      c.fillStyle = c.strokeStyle = '#1f2c44'; file(c, 110, [W * 0.42, H * 0.6], [W * 0.86, H * 0.46], k * 0.8, 'spear', r);
      file(c, 6, [W * 0.84, H * 0.5], [W * 0.96, H * 0.47], k, 1, r, horse);
      const g = c.createLinearGradient(0, H * 0.55, 0, H * 0.75); g.addColorStop(0, 'rgba(255,249,232,0)'); g.addColorStop(0.6, 'rgba(255,249,232,.92)'); g.addColorStop(1, '#fdf6e4'); c.fillStyle = g; c.fillRect(0, H * 0.55, W, H);
    },
    move: mist('rgba(255,252,240,.75)', 0.56),
  },
  ayacucho: {
    paint(c, W, H, k, r) {
      sky(c, W, H, ['#0a2f7a', '#2f77c8', '#b9dbf2']);
      ridge(c, W, H, 0.34, 0.11, '#7a8fc0', 51, 9); ridge(c, W, H, 0.42, 0.09, '#8a5a3c', 53, 6);
      c.fillStyle = '#7a4a28'; poly(c, [[0, H * 0.5], [W, H * 0.3], [W, H], [0, H]]);
      c.fillStyle = '#4f6a2c'; ground(c, W, H, 0.6, '#4f6a2c'); ridge(c, W, H, 0.6, 0.015, '#4f6a2c', 57);
      // The royal army comes down the slope; the patriots wait in line on the pampa.
      c.fillStyle = c.strokeStyle = '#7d0f12'; file(c, 70, [W * 0.95, H * 0.36], [W * 0.66, H * 0.58], k * 0.85, 'spear', r);
      c.fillStyle = c.strokeStyle = '#0c1c48'; for (let i = 0; i < 36; i++) man(c, W * 0.34 + i * k * 0.75, H * 0.67 + (i % 3) * k * 0.5, k * 1.15, 'spear');
      file(c, 7, [W * 0.3, H * 0.74], [W * 0.46, H * 0.72], k * 1.4, 1, r, horse);
    },
    move: specks('rgba(255,255,255,.3)', 40, 14, -2, 1.6),
  },
  gettysburg: {
    paint(c, W, H, k, r) {
      sky(c, W, H, ['#2a1030', '#9c2a1c', '#f08a2c']); sun(c, W * 0.4, H * 0.42, k * 1.4, '#ffd98a', 'rgba(255,150,50,.6)');
      ridge(c, W, H, 0.45, 0.04, '#5e1a1c', 61); ridge(c, W, H, 0.55, 0.07, '#270c12', 67); ground(c, W, H, 0.6, '#4a1c12');
      c.fillStyle = c.strokeStyle = '#120508';
      // The line along the ridge, its guns, and the long attack crossing the open ground.
      for (let i = 0; i < 40; i++) man(c, W * 0.62 + i * k * 0.55, H * 0.52 - Math.sin(i / 12) * k, k * 0.8, 'spear');
      for (let i = 0; i < 4; i++) cannon(c, W * (0.66 + i * 0.09), H * 0.55, k * 1.6);
      for (let i = 0; i < 3; i++) { const from = (W < 700 ? 0.2 : 0.46) + i * 0.04; file(c, 26, [W * from, H * (0.64 + i * 0.035)], [W * (from + 0.3), H * (0.6 + i * 0.035)], k, 'spear', r); }
      for (let i = 0; i < 30; i++) { const x = W * (i / 29); line(c, [[x, H * 0.78], [x, H * 0.78 - k * 1.2]], k * 0.16); } line(c, [[0, H * 0.78 - k * 0.9], [W, H * 0.78 - k * 0.9]], k * 0.1);
    },
    move: both(mist('rgba(235,205,190,.34)', 0.5), flames((W, H) => [0.66, 0.84].map((x, i) => [W * x + 30, H * 0.53 - 6, 9 + i * 3]))),
  },
  adwa: {
    paint(c, W, H, k, r) {
      sky(c, W, H, ['#12103a', '#4a2a78', '#f0925a']); sun(c, W * 0.54, H * 0.4, k * 1.2, '#ffe6a0', 'rgba(255,170,90,.55)');
      ridge(c, W, H, 0.36, 0.14, '#3a2466', 71, 11); ridge(c, W, H, 0.48, 0.09, '#201140', 73, 7); ground(c, W, H, 0.57, '#38224e');
      c.fillStyle = c.strokeStyle = '#4a0f1e'; file(c, 26, [W * 0.34, H * 0.57], [W * 0.5, H * 0.55], k, 'spear', r);
      c.fillStyle = c.strokeStyle = '#08040f';
      file(c, 130, [W * 0.98, H * 0.5], [W * 0.5, H * 0.68], k, 'shield', r); file(c, 60, W < 700 ? [W * 0.2, H * 0.68] : [W * 0.48, H * 0.76], [W * 0.72, H * 0.63], k * 1.2, 'spear', r);
      // The banner: green, gold and red.
      const x = W * 0.8, y = H * 0.62; line(c, [[x, y], [x, y - k * 5]], k * 0.16);
      ['#1f8a4c', '#f2c11f', '#c8261c'].forEach((col, i) => { c.fillStyle = col; c.fillRect(x, y - k * 5 + i * k * 0.55, k * 2.6, k * 0.55); });
    },
    move: specks('rgba(255,190,150,.35)', 90, 18, -10, 1.3),
  },
  midway: {
    paint(c, W, H, k, r) {
      sky(c, W, H, ['#063a8c', '#1f86d0', '#aee4f4']); sun(c, W * 0.3, H * 0.16, k, '#fffbe6', 'rgba(255,255,230,.5)');
      ground(c, W, H, 0.46, '#04305c');
      for (let i = 0; i < 260; i++) { const y = r(); c.fillStyle = `rgba(150,220,255,${r() * 0.4 * (1 - y * 0.6)})`; c.fillRect(r() * W, H * (0.47 + y * 0.4), k * (0.2 + y * 2), 1.5); }
      c.fillStyle = c.strokeStyle = '#0a1c33';
      [[0.44, 0.55, 3.4], [0.72, 0.61, 5.2], [0.93, 0.52, 2.8]].forEach(([x, y, s]) => { c.fillStyle = 'rgba(225,245,255,.5)'; poly(c, [[W * x - k * s * 0.8, H * y], [W * x - k * s * 3, H * y + k * 0.5], [W * x - k * s * 3, H * y - k * 0.2]]); c.fillStyle = c.strokeStyle = '#0a1c33'; carrier(c, W * x, H * y, k * s); });
      // Dive bombers falling out of the sun.
      for (let i = 0; i < 6; i++) plane(c, W * (0.54 + i * 0.045), H * (0.16 + i * 0.045), k * 2.2, 0.75);
    },
    move: both(flames((W, H) => [[W * 0.72, H * 0.585, H * 0.035]]), specks('rgba(20,24,34,.5)', 46, 12, -30, 4), (c, W, H, t) => {
      c.fillStyle = 'rgba(255,255,255,.8)';
      for (let i = 0; i < 40; i++) if (Math.sin(t * 3 + i * 7) > 0.92) dot(c, (i * 197) % W, H * (0.5 + ((i * 83) % 100) / 340), 1.6);
    }),
  },
};

// Paints every canvas that names a scene, and keeps the one on screen moving.
export function mountScenes(root = document) {
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const live = new Set();
  const list = [...root.querySelectorAll('canvas[data-paint]')].map((canvas) => ({ canvas, scene: SCENES[canvas.dataset.paint], back: document.createElement('canvas'), W: 0, H: 0 }));
  function size(s) {
    const W = s.canvas.clientWidth, H = s.canvas.clientHeight, ratio = Math.min(1.5, devicePixelRatio || 1);
    if (!W || (W === s.W && H === s.H)) return;
    Object.assign(s, { W, H, ratio });
    for (const cv of [s.canvas, s.back]) { cv.width = W * ratio; cv.height = H * ratio; }
    const c = s.back.getContext('2d'), lift = s.lift = W < 700 ? H * (s.scene.lift ?? 0.1) : 0;
    c.setTransform(ratio, 0, 0, ratio, 0, -lift * ratio);
    s.scene.paint(c, W, H, Math.max(9, Math.min(W * 0.022, H * 0.026)), random(216));
    if (lift) { c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(s.back, 0, (H - lift) * ratio - 3, W * ratio, 1, 0, (H - lift) * ratio - 3, W * ratio, lift * ratio + 3); }
    paint(s, 4);
  }
  function paint(s, t) {
    const c = s.canvas.getContext('2d');
    c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(s.back, 0, 0); c.setTransform(s.ratio, 0, 0, s.ratio, 0, -s.lift * s.ratio);
    s.scene.move(c, s.W, s.H, t);
  }
  // A scene is painted when it first comes near the screen, so a phone does not paint eleven at once.
  const watch = new IntersectionObserver((entries) => {
    for (const e of entries) {
      const s = list.find((item) => item.canvas === e.target);
      if (e.isIntersecting) { live.add(s); size(s); } else live.delete(s);
    }
  }, { rootMargin: '10% 0px' });
  for (const s of list) watch.observe(s.canvas);
  new ResizeObserver(() => { for (const s of live) size(s); }).observe(document.body);
  let last = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    if (still.matches || document.hidden || now - last < 33) return;
    last = now;
    for (const s of live) if (s.W) paint(s, now / 1000);
  }
  requestAnimationFrame(frame);
}
