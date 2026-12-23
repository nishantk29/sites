// The small painted figures: every soldier, horse, gun and tree is drawn here with brush and pen strokes into one sheet,
// which the renderer then stands up on the ground. Uniforms follow 1805: French in blue with cocked hats, Russians in dark
// green with tall shakos, Austrians in white with crested helmets.
import { rng } from '../engine/timeline.js';

// Drawn on a grid of 96 to a cell, at twice that size so they stay crisp when the camera comes close.
export const CELL = 96, COLS = 15, ROWS = 6, FINE = 2;
export const POSES = { walk: 0, step: 1, fire: 2, fallen: 3, captive: 4 };
const INK = 'rgba(46,34,28,';

const COATS = {
  france: { coat: '#2f4a86', legs: '#efe9dc', trim: '#b5382c', hat: 'cocked' },
  russia: { coat: '#3c5a40', legs: '#eee8da', trim: '#b5382c', hat: 'shako' },
  austria: { coat: '#f1ecdf', legs: '#e9e2d2', trim: '#b4463a', hat: 'crest' },
};
const KINDS = [
  ['france', 'foot'], ['france', 'light', { legs: '#2f4a86', hat: 'shako', trim: '#c9a13b' }], ['france', 'guardFoot', { hat: 'bearskin', plume: '#c23a2c' }],
  ['france', 'horse', { coat: '#46694b', hat: 'brass', mount: '#7b4a2c' }], ['france', 'heavy', { hat: 'steel', plate: true, mount: '#2e2622' }], ['france', 'guardHorse', { coat: '#3f6446', hat: 'bearskin', plume: '#c23a2c', mount: '#6b4129' }],
  ['russia', 'foot'], ['russia', 'guardFoot', { hat: 'mitre' }], ['russia', 'horse', { mount: '#8a5a37', lance: true }],
  ['russia', 'guardHorse', { coat: '#f3eee2', hat: 'crest', mount: '#4a3022' }], ['austria', 'foot'], ['austria', 'horse', { coat: '#41583f', hat: 'shako', mount: '#6d452b' }],
  ['austria', 'heavy', { mount: '#33291f' }], ['france', 'gun'], ['russia', 'gun'], ['france', 'staff', { coat: '#8d8b83', hat: 'cocked', mount: '#e8e2d6' }],
];
const index = new Map(KINDS.map(([side, kind], i) => [`${side}-${kind}`, i]));
// First cell of a kind; its five poses follow. Sides that share a look (Austrian light infantry, say) fall back to foot.
export const cellOf = (side, kind) => (index.get(`${side}-${kind}`) ?? index.get(`${side}-foot`)) * 5;
export const TREES = KINDS.length * 5, TREE_KINDS = 6;

export function paintSheet() {
  const cv = document.createElement('canvas');
  cv.width = CELL * COLS * FINE; cv.height = CELL * ROWS * FINE;
  const c = cv.getContext('2d');
  c.scale(FINE, FINE);
  c.lineCap = 'round'; c.lineJoin = 'round';
  const rand = rng(1805);
  const wob = (n = 1) => (rand() - 0.5) * n;

  const shape = (pts, fill, line = 0.55, w = 1) => {
    c.beginPath();
    pts.forEach(([x, y], i) => (i ? c.lineTo(x + wob(), y + wob()) : c.moveTo(x, y)));
    c.closePath();
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (line) { c.strokeStyle = `${INK}${line})`; c.lineWidth = w; c.stroke(); }
  };
  const stroke = (pts, colour, w) => {
    c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.strokeStyle = colour; c.lineWidth = w; c.stroke();
  };
  const dab = (x, y, rx, ry, fill, turn = 0) => { c.beginPath(); c.ellipse(x, y, rx, ry, turn, 0, 7); c.fillStyle = fill; c.fill(); };
  const shade = (pts) => shape(pts, 'rgba(38,34,60,.26)', 0);

  function hat(x, y, o) {
    if (o.hat === 'cocked') { shape([[x - 7, y + 1], [x - 4, y - 5], [x + 3, y - 6], [x + 8, y], [x, y + 1.5]], '#26221f', 0.5); dab(x + 3, y - 3, 1.4, 1.4, o.trim); }
    if (o.hat === 'shako') { shape([[x - 4.5, y + 1], [x - 5, y - 10], [x + 5, y - 10], [x + 4.5, y + 1]], '#23211f', 0.5); stroke([[x + 1, y - 10], [x + 1, y - 15]], o.trim, 2.4); stroke([[x + 4, y + 1], [x + 7, y + 2]], '#23211f', 1.6); }
    if (o.hat === 'bearskin') { dab(x, y - 6, 6.4, 8.5, '#241c18'); stroke([[x - 4, y - 12], [x - 5, y - 19]], o.plume, 2.6); }
    if (o.hat === 'mitre') { shape([[x - 5, y + 1], [x + 1, y - 15], [x + 5, y + 1]], '#c8973a', 0.6); stroke([[x + 1, y - 12], [x + 2, y - 1]], '#8c2c24', 1.6); }
    if (o.hat === 'crest') { dab(x, y - 2, 5, 4, '#2a2623'); stroke([[x - 5, y - 1], [x - 4, y - 8], [x + 2, y - 9], [x + 5, y - 4]], '#c9a13b', 2.4); }
    if (o.hat === 'brass' || o.hat === 'steel') { dab(x, y - 2, 5, 4.6, o.hat === 'brass' ? '#c79a3c' : '#aeb4b8'); stroke([[x + 2, y - 8], [x - 5, y - 6], [x - 9, y + 5]], '#241c18', 3); }
  }

  // One foot soldier facing right, h pixels tall to the crown of the head, standing at x, y.
  function man(x, y, h, o, pose) {
    const s = h / 60, at = (dx, dy) => [x + dx * s, y - dy * s];
    const gait = pose === POSES.step ? 5 : pose === POSES.walk ? -3 : 7;
    stroke([at(-1, 26), at(-3 - gait, 12), at(-4 - gait, 1)], INK + '.6)', 7.4 * s); stroke([at(1, 26), at(3 + gait, 12), at(4 + gait, 1)], INK + '.6)', 7.4 * s);
    stroke([at(-1, 26), at(-3 - gait, 13)], o.legs, 5.6 * s); stroke([at(1, 26), at(3 + gait, 13)], o.legs, 5.6 * s);
    stroke([at(-3 - gait, 12), at(-4 - gait, 2), at(-1 - gait, 1)], '#2a2421', 5 * s); stroke([at(3 + gait, 12), at(4 + gait, 2), at(7 + gait, 1)], '#2a2421', 5 * s);
    shape([at(-9, 46), at(-14, 45), at(-15, 34), at(-9, 32)], '#8a6240', 0.6);
    shape([at(-8, 47), at(6, 48), at(8, 38), at(7, 26), at(-3, 24), at(-12, 18), at(-9, 32)], o.coat, 0.7);
    shade([at(-8, 47), at(-2, 47), at(-2, 25), at(-12, 18), at(-9, 32)]);
    if (o.plate) shape([at(-5, 46), at(6, 46), at(7, 34), at(-4, 33)], '#b9bfc3', 0.6);
    else { stroke([at(-6, 46), at(6, 32)], '#f6f1e4', 2.2 * s); stroke([at(5, 46), at(-6, 33)], '#f6f1e4', 2 * s); }
    stroke([at(2, 47), at(6, 47)], o.trim, 2.4 * s);
    if (pose === POSES.fire) {
      stroke([at(0, 44), at(12, 43), at(17, 46)], INK + '.7)', 6 * s); stroke([at(0, 44), at(12, 43), at(17, 46)], o.coat, 4.4 * s);
      stroke([at(2, 46), at(36, 49)], '#3a2a20', 2.4 * s); stroke([at(20, 48), at(42, 50)], '#d8dadb', 1.3 * s);
    } else if (pose === POSES.captive) {
      stroke([at(3, 43), at(8, 34), at(6, 26)], INK + '.7)', 5.6 * s); stroke([at(3, 43), at(8, 34), at(6, 26)], o.coat, 4 * s);
    } else {
      stroke([at(3, 43), at(9, 35), at(5, 30)], INK + '.7)', 5.6 * s); stroke([at(3, 43), at(9, 35), at(5, 30)], o.coat, 4 * s);
      stroke([at(6, 30), at(-3, 66)], '#3a2a20', 2.4 * s); stroke([at(-3, 66), at(-6, 78)], '#d8dadb', 1.4 * s);
    }
    const hy = pose === POSES.captive ? 51 : 54, hx = pose === POSES.captive ? 4 : 1;
    dab(...at(hx, hy), 4.6 * s, 5.4 * s, '#d9a987'); dab(...at(hx - 2, hy + 1), 2.4 * s, 4.6 * s, 'rgba(60,34,30,.35)');
    if (pose !== POSES.captive) { c.save(); c.translate(...at(hx, hy + 4)); c.scale(s, s); hat(0, 0, o); c.restore(); } else dab(...at(hx - 1, hy + 4), 4.8 * s, 2.6 * s, '#4a3326');
  }

  function horse(x, y, o, pose, rider = true) {
    const far = pose === POSES.step ? 1 : -1, m = o.mount;
    const leg = (dx, k, tone) => { stroke([[x + dx, y - 26], [x + dx + k * 4, y - 13], [x + dx + k * 9, y - 1]], INK + '.6)', 5.6); stroke([[x + dx, y - 26], [x + dx + k * 4, y - 13], [x + dx + k * 9, y - 1]], tone, 4); };
    leg(-15, far, '#4b382e'); leg(13, -far, '#4b382e'); leg(-18, -far, m); leg(16, far, m);
    stroke([[x - 22, y - 36], [x - 30, y - 30], [x - 32, y - 15]], '#2b211c', 4.6);
    shape([[x - 23, y - 38], [x - 12, y - 43], [x + 8, y - 41], [x + 19, y - 44], [x + 22, y - 32], [x + 16, y - 23], [x - 4, y - 21], [x - 18, y - 22], [x - 25, y - 29]], m, 0.7, 1.2);
    shape([[x + 12, y - 42], [x + 24, y - 60], [x + 30, y - 62], [x + 40, y - 51], [x + 37, y - 47], [x + 29, y - 51], [x + 22, y - 34]], m, 0.7, 1.2);
    stroke([[x + 13, y - 43], [x + 25, y - 61]], '#2b211c', 3.4);
    shade([[x - 23, y - 31], [x + 18, y - 30], [x + 16, y - 23], [x - 4, y - 21], [x - 18, y - 22]]);
    dab(x - 8, y - 38, 7, 2.4, 'rgba(255,246,225,.28)');
    if (!rider) return;
    shape([[x - 11, y - 42], [x + 6, y - 42], [x + 5, y - 33], [x - 13, y - 33]], o.trim, 0.5);
    stroke([[x - 2, y - 42], [x + 6, y - 33], [x + 3, y - 22]], INK + '.6)', 6.8); stroke([[x - 2, y - 42], [x + 6, y - 33]], o.legs, 5.2); stroke([[x + 6, y - 33], [x + 3, y - 22], [x + 7, y - 21]], '#241d1a', 5);
    shape([[x - 8, y - 63], [x + 3, y - 64], [x + 5, y - 52], [x + 3, y - 41], [x - 9, y - 41]], o.coat, 0.7, 1.1);
    if (o.plate) shape([[x - 6, y - 62], [x + 4, y - 62], [x + 5, y - 48], [x - 6, y - 47]], '#c0c6ca', 0.6); else stroke([[x - 7, y - 62], [x + 3, y - 46]], '#f6f1e4', 2);
    shade([[x - 8, y - 63], [x - 3, y - 63], [x - 3, y - 41], [x - 9, y - 41]]);
    if (o.lance) stroke([[x + 2, y - 40], [x + 9, y - 92]], '#5b4330', 2);
    else if (pose === POSES.fire) stroke([[x + 8, y - 58], [x + 30, y - 74]], '#e6e8e8', 2); else stroke([[x + 8, y - 52], [x + 6, y - 78]], '#dcdedf', 1.8);
    stroke([[x + 1, y - 60], [x + 9, y - 53]], INK + '.7)', 5.4); stroke([[x + 1, y - 60], [x + 9, y - 53]], o.coat, 4);
    dab(x - 1, y - 69, 4.3, 5, '#d9a987'); dab(x - 3, y - 68, 2.2, 4.2, 'rgba(60,34,30,.35)');
    c.save(); c.translate(x - 1, y - 73); c.scale(0.9, 0.9); hat(0, 0, o); c.restore();
  }

  function gun(x, y) {
    stroke([[x - 30, y - 5], [x - 2, y - 17]], INK + '.75)', 6); stroke([[x - 30, y - 5], [x - 2, y - 17]], '#6d7a63', 4);
    shape([[x - 12, y - 24], [x + 28, y - 30], [x + 29, y - 24], [x - 11, y - 17]], '#a9853f', 0.8, 1.2);
    stroke([[x - 8, y - 23], [x + 24, y - 28]], 'rgba(255,240,190,.7)', 1.6);
    for (const [r, w, col] of [[13, 3.6, '#3b2f27'], [13, 1.6, '#7d8a72']]) { c.beginPath(); c.arc(x, y - 13, r, 0, 7); c.strokeStyle = col; c.lineWidth = w; c.stroke(); }
    for (let i = 0; i < 5; i++) { const a = (i * Math.PI) / 5; stroke([[x - Math.cos(a) * 12, y - 13 - Math.sin(a) * 12], [x + Math.cos(a) * 12, y - 13 + Math.sin(a) * 12]], '#5c5a48', 1.5); }
  }

  const inCell = (n, draw) => {
    c.save();
    c.beginPath(); c.rect((n % COLS) * CELL + 1, Math.floor(n / COLS) * CELL + 1, CELL - 2, CELL - 2); c.clip();
    c.translate((n % COLS) * CELL, Math.floor(n / COLS) * CELL);
    draw();
    // Loose washes over the whole figure, so no colour lies flat.
    c.globalCompositeOperation = 'source-atop';
    for (let k = 0; k < 16; k++) dab(rand() * CELL, 20 + rand() * 76, 5 + rand() * 11, 4 + rand() * 8, k % 2 ? 'rgba(255,244,218,.15)' : 'rgba(44,38,66,.13)', rand() * 3);
    c.restore();
  };

  KINDS.forEach(([side, kind, extra], i) => {
    const o = { ...COATS[side], ...extra };
    for (let pose = 0; pose < 5; pose++) inCell(i * 5 + pose, () => {
      const mounted = /horse|heavy|staff/i.test(kind);
      if (kind === 'gun') {
        if (pose !== POSES.fallen) { man(18, 90, 50, o, POSES.captive); man(78, 91, 50, o, POSES.walk); }
        gun(48, 93);
      } else if (pose === POSES.fallen) {
        // A fallen figure is kept small and quiet: a coat on the ground, nothing more.
        c.save(); c.globalAlpha = 0.85;
        if (mounted) shape([[24, 90], [30, 80], [52, 77], [68, 82], [80, 76], [84, 80], [72, 91]], o.mount, 0.5);
        else { shape([[28, 91], [34, 84], [54, 83], [60, 90]], o.coat, 0.5); stroke([[58, 88], [72, 90]], o.legs, 5); dab(26, 88, 4, 3.6, '#c99a7a'); }
        c.restore();
      } else if (mounted) {
        if (pose === POSES.captive) man(48, 92, 62, o, pose); else horse(46, 92, o, pose);
      } else {
        // Three men to a dab, as a surveyor would paint a rank.
        man(24, 88, 58, o, pose); man(48, 91, 59, o, pose === POSES.fire || pose === POSES.captive ? pose : 1 - pose); man(71, 93, 58, o, pose);
      }
    });
  });

  // Bare winter trees, some with a little rust-brown leaf left, and dark conifers for the northern hills.
  for (let n = 0; n < TREE_KINDS; n++) inCell(TREES + n, () => {
    if (n >= 4) {
      for (let k = 0; k < 7; k++) { const y = 84 - k * 11, w = 21 - k * 2.6; shape([[48 - w, y], [48, y - 20], [48 + w, y + wob(4)]], k % 2 ? '#4d6a5c' : '#5b7766', 0.35); }
      stroke([[48, 94], [48, 82]], '#4c392d', 4); return;
    }
    if (n % 2) for (let k = 0; k < 14; k++) dab(48 + wob(50), 38 + wob(38), 7 + wob(5), 5 + wob(3), `rgba(${150 + wob(30) | 0},${106 + wob(26) | 0},66,.34)`);
    const twig = (x, y, a, l, w) => {
      const x2 = x + Math.cos(a) * l, y2 = y - Math.sin(a) * l;
      stroke([[x, y], [(x + x2) / 2 + wob(3), (y + y2) / 2], [x2, y2]], w > 2 ? '#54402f' : 'rgba(70,52,42,.82)', w);
      if (w < 0.9) return;
      for (let k = 0; k < 3; k++) twig(x2, y2, a + (k - 1) * 0.52 + wob(0.4), l * (0.66 + rand() * 0.16), w * 0.6);
    };
    twig(48, 94, Math.PI / 2 + wob(0.2), 25 + rand() * 6, 5);
  });
  return cv;
}
