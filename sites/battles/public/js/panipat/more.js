// More of Panipat's paintings: the fallen, and the things on the plain that belong to neither army. They go on the
// same sheet as the figures (sprites.js) and are drawn the same way: flat colour, a fine dark line, in profile.
import { INK, P, shade, shape, stroke, dot, limb } from './sprites.js';

// A horse lying on its side, legs out stiff towards the viewer. 100 by 46, ground at 44.
function deadHorse(c, { coat, hair }, cloth) {
  for (const [x0, x1, x2] of [[30, 27, 21], [38, 37, 33], [60, 65, 71], [67, 74, 81]]) { limb(c, [[x0, 26], [x1, 35], [x2, 42]], 2.2, 1.3, shade(coat, 0.8)); dot(c, x2, 42.4, 1.4, '#241a14'); }
  shape(c, 'M16 20 C7 21 3 28 3 37 C8 30 13 27 20 26 Z', hair, 0.6);
  c.beginPath(); c.ellipse(45, 21, 30, 11, 0, 0, 7); c.fillStyle = coat; c.fill(); c.lineWidth = 0.85; c.strokeStyle = INK; c.stroke();
  shape(c, 'M68 13 C79 12 88 17 94 25 C97 30 96 35 92 34.4 C87 33.6 83 28 77 28.4 C72 28.6 69 24 68 13 Z', coat, 0.85);
  stroke(c, 'M68 12 C78 10.6 86 13.6 92 20', hair, 2.1);
  stroke(c, 'M88.6 27.6 l1.8 1.2', '#1b1411', 0.6);
  shape(c, 'M30 11.6 C38 9.6 50 9.6 59 11.6 L61 29.6 C51 32.4 39 32.4 29 29.6 Z', cloth, 0.8);
  stroke(c, 'M32 13.6 C39 12 50 12 57.4 13.6 L59 27.8 C50 30 40 30 31 27.8 Z', P.gilt, 0.8);
}

// A man lying on his back, one arm flung out, his turban and his weapon beside him. 76 by 30, ground at 28.
function deadMan(c, { coat, hat = P.white, skin = P.skin, weapon, bare }) {
  if (weapon === 'lance') { stroke(c, 'M4 7 L72 3.4', '#4a2f1c', 0.9); shape(c, 'M72 3.4 L76 2.6 L72.4 4.8 Z', P.steel, 0.4); }
  if (weapon === 'bow') stroke(c, 'M50 3 C58 6 60 12 55 16 C62 16 66 20 62 26', '#3a2415', 1.2);
  if (weapon === 'sword') { stroke(c, 'M50 8 C56 5 63 4 70 5', INK, 1.6); stroke(c, 'M50 8 C56 5 63 4 70 5', '#dfe3e2', 0.9); }
  if (weapon === 'gun') { stroke(c, 'M30 6 L74 9', '#3a2415', 1.8); stroke(c, 'M48 7 L74 8.6', P.steel, 0.8); }
  const legs = bare ? skin : P.white;
  limb(c, [[42, 19], [55, 17], [67, 20]], 2, 1.5, shade(legs, 0.88)); limb(c, [[42, 22], [54, 25], [65, 25]], 2, 1.5, legs);
  stroke(c, 'M66.4 18 L67.6 22 M64.4 23 L65.6 27', '#2a1f1b', 1.8);
  shape(c, 'M19 15 C27 12 37 13 44 16 L44 25 C36 27.4 27 27.4 19 25 Z', coat, 0.8);
  stroke(c, 'M38 14.4 L38 26.4', P.gold, 1.8, 'butt');
  limb(c, [[25, 16], [20, 9], [11, 6]], 1.6, 1.3, coat); dot(c, 10.6, 5.8, 1.3, skin, 0.5);
  dot(c, 14.6, 21, 3.4, skin, 0.7); stroke(c, 'M12.4 23.4 C13.6 25 16 24.6 16.8 23', '#2a1d16', 1.3);
  c.beginPath(); c.ellipse(6.4, 25, 4.4, 2.6, 0.2, 0, 7); c.fillStyle = hat; c.fill(); c.lineWidth = 0.7; c.strokeStyle = INK; c.stroke();
}

// The two paintings a fallen figure is swapped for. A figure on foot has no horse.
export function fallen(add, name, coat, cloth, man) {
  if (coat) add(`${name}horse`, 100, 46, 1.4, 0.05, (c) => deadHorse(c, coat, cloth));
  add(`${name}man`, 76, 30, 1.6, 0.046, (c) => deadMan(c, man));
}

// A village well: a stone ring, a beam on two posts, a rope and a pot. 80 by 80, ground at 74.
function well(c) {
  stroke(c, 'M22 62 L22 18 M58 62 L58 18', INK, 3); stroke(c, 'M22 62 L22 18 M58 62 L58 18', P.wood, 1.8);
  stroke(c, 'M16 18 L64 18', INK, 3.6); stroke(c, 'M16 18 L64 18', P.woodPale, 2.4);
  stroke(c, 'M40 18 L40 44', P.rope, 0.8); shape(c, 'M36 44 C35 51 45 51 44 44 Z', '#b5643a', 0.7);
  shape(c, 'M12 58 C12 50 68 50 68 58 L68 70 C68 78 12 78 12 70 Z', '#d9cdb6', 0.9);
  c.beginPath(); c.ellipse(40, 58, 24, 6, 0, 0, 7); c.fillStyle = '#3f4a52'; c.fill(); c.lineWidth = 0.8; c.strokeStyle = INK; c.stroke();
  for (let x = 16; x < 66; x += 8) stroke(c, `M${x} 66 l0 8`, shade('#d9cdb6', 0.8), 0.6);
  stroke(c, 'M12.6 66 C30 71 50 71 67.4 66', shade('#d9cdb6', 0.8), 0.6);
  shape(c, 'M70 62 C66 68 68 76 74 76 C79 76 80 68 76 62 Z', '#b5643a', 0.7);
}

// A white humped ox of the baggage train. 100 by 70, ground at 66.
function ox(c, lying) {
  const body = '#efe9dc', y = lying ? 12 : 0;
  if (!lying) for (const x of [26, 34, 62, 70]) { limb(c, [[x, 40], [x + 1, 62]], 2.2, 1.6, x % 3 ? body : shade(body, 0.85)); dot(c, x + 1, 63.4, 1.6, '#241a14'); }
  stroke(c, `M18 ${30 + y} C12 ${36 + y} 13 ${46 + y} 15 ${52 + y}`, INK, 1.4); dot(c, 15, 53 + y, 1.5, '#2a1d16');
  c.beginPath(); c.ellipse(46, 34 + y, 30, 13, 0, 0, 7); c.fillStyle = body; c.fill(); c.lineWidth = 0.85; c.strokeStyle = INK; c.stroke();
  shape(c, `M56 ${23 + y} C60 ${13 + y} 68 ${13 + y} 71 ${23 + y} Z`, body, 0.8);
  shape(c, `M68 ${24 + y} C76 ${18 + y} 86 ${20 + y} 92 ${28 + y} C96 ${34 + y} 93 ${39 + y} 88 ${38 + y} C82 ${37 + y} 78 ${40 + y} 72 ${40 + y} Z`, body, 0.85);
  stroke(c, `M82 ${21 + y} C82 ${14 + y} 88 ${11 + y} 92 ${13 + y}`, INK, 2); stroke(c, `M82 ${21 + y} C82 ${14 + y} 88 ${11 + y} 92 ${13 + y}`, '#d9c08a', 1);
  dot(c, 86, 27 + y, 0.8, '#1b1411'); stroke(c, `M72 ${25 + y} C72 ${33 + y} 74 ${38 + y} 76 ${40 + y}`, P.vermilion, 1);
  dot(c, 75.6, 41.4 + y, 1.4, P.gilt, 0.4);
  if (lying) { limb(c, [[30, 56], [40, 60], [50, 58]], 2, 1.6, body); limb(c, [[60, 56], [70, 60], [78, 57]], 2, 1.6, body); }
}

// A kite on the wing, seen small against the page. 40 by 24.
function bird(c, up) {
  const d = up ? 'M2 6 C10 4 16 8 20 13 C24 8 30 4 38 6 C31 8 25 12 21 17 L24 22 L20 19.6 L16 22 L19 17 C15 12 9 8 2 6 Z' : 'M2 16 C10 11 16 11 20 13 C24 11 30 11 38 16 C30 15 24 15.6 21 17 L24 22 L20 19.6 L16 22 L19 17 C16 15.6 10 15 2 16 Z';
  shape(c, d, '#3a3230', 0.5);
}

// Dust thrown up by hooves, as the painters showed it: small curled clouds the colour of the ground. 100 by 70.
function dust(c) {
  const lobes = [[50, 44, 20], [28, 50, 14], [72, 50, 15], [38, 30, 13], [62, 28, 14], [16, 56, 8], [86, 56, 8]];
  for (const [x, y, r] of lobes) dot(c, x, y, r + 0.8, 'rgba(120,92,56,0.55)');
  for (const [x, y, r] of lobes) dot(c, x, y, r, '#e2cfa2');
  for (const [x, y, r] of lobes) stroke(c, `M${x + r * 0.5} ${y} C${x + r * 0.5} ${y - r * 0.6} ${x - r * 0.5} ${y - r * 0.6} ${x - r * 0.5} ${y} C${x - r * 0.5} ${y + r * 0.4} ${x + r * 0.2} ${y + r * 0.4} ${x + r * 0.2} ${y}`, '#b79a66', 0.8);
}

// A clump of grass with flowers in it, the way the foreground of a page is filled. 50 by 44, ground at 42.
function tuft(c, rand, bloom) {
  for (let i = 0; i < 13; i++) {
    const x = 14 + rand() * 22, lean = (x - 25) * 0.5 + (rand() - 0.5) * 8, h = 14 + rand() * 20;
    stroke(c, `M${x} 42 Q${x + lean * 0.3} ${42 - h * 0.6} ${x + lean} ${42 - h}`, i % 3 ? '#557a48' : '#3f6d3f', 1.1);
  }
  if (!bloom) return;
  for (let i = 0; i < 4; i++) {
    const x = 12 + rand() * 26, y = 8 + rand() * 16;
    stroke(c, `M${25 + (x - 25) * 0.3} 42 Q${x} 30 ${x} ${y + 2}`, '#3f6d3f', 0.8);
    for (let a = 0; a < 5; a++) dot(c, x + Math.cos(a * 1.257) * 2.2, y + Math.sin(a * 1.257) * 2.2, 1.5, bloom, 0.4);
    dot(c, x, y, 1.1, P.saffron, 0.3);
  }
}

// Cut branches heaped along the ditch, leaves still on them. 90 by 50, ground at 48.
function branches(c, rand) {
  for (let i = 0; i < 7; i++) {
    const x0 = 8 + rand() * 30, x1 = x0 + 26 + rand() * 30, y1 = 8 + rand() * 24;
    stroke(c, `M${x0} 47 Q${(x0 + x1) / 2} ${y1 + 16} ${x1} ${y1}`, INK, 2); stroke(c, `M${x0} 47 Q${(x0 + x1) / 2} ${y1 + 16} ${x1} ${y1}`, '#6a4a2e', 1.2);
    for (let k = 0; k < 6; k++) {
      const u = 0.35 + k * 0.12, x = x0 + (x1 - x0) * u, y = 47 + (y1 - 47) * u * u + (rand() - 0.5) * 8;
      c.save(); c.translate(x, y); c.rotate(rand() * 3); c.beginPath(); c.ellipse(0, 0, 3.4, 1.5, 0, 0, 7);
      c.fillStyle = k % 2 ? '#5d8a4a' : '#3f6d3f'; c.fill(); c.lineWidth = 0.4; c.strokeStyle = INK; c.stroke(); c.restore();
    }
  }
}

export function extras(add, rand) {
  add('well', 80, 80, 1.6, 0.075, well);
  add('ox0', 100, 70, 1.4, 0.05, (c) => ox(c, false));
  add('ox1', 100, 70, 1.4, 0.05, (c) => ox(c, true));
  add('bird0', 40, 24, 1.6, 0.06, (c) => bird(c, true));
  add('bird1', 40, 24, 1.6, 0.06, (c) => bird(c, false));
  add('dust', 100, 70, 1.3, 0.06, dust);
  [null, P.vermilion, '#f4eee0', '#8a63a0', '#d9667a'].forEach((bloom, i) => add(`tuft${i}`, 50, 44, 1.6, 0.05, (c) => tuft(c, rand, bloom)));
  add('branches0', 90, 50, 1.5, 0.06, (c) => branches(c, rand));
  add('branches1', 90, 50, 1.5, 0.06, (c) => branches(c, rand));
}
