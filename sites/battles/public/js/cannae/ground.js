// The floor itself: a picture painted once on a hidden canvas (plain, scrub, river, the hill of Cannae, the border and the
// lettering), which the drawing program then cuts into stones, one colour to a stone. It also draws the room the floor lies in.
import { rng } from '../engine/timeline.js';
import { HEAD, NOISE, SET } from './stones.js';

export const FIELD = { x: 70, z: 68 }, EDGE = 86; // the picture's field, and the outside of its border
export const riverX = (z) => -60 + 4.5 * Math.sin(z / 24) + 2 * Math.sin(z / 9 + 1.4);
export const RIVER = 5.2, HILL_AT = { x: 57, z: 36, r: 15 };

/** Paints the floor, `size` dots square, covering EDGE each way. Lettering needs the page's Roman capitals. */
export function paintFloor(size, letters = true) {
  const cv = document.createElement('canvas'); cv.width = cv.height = size;
  const g = cv.getContext('2d'), k = size / (2 * EDGE), rand = rng(1831);
  g.setTransform(k, 0, 0, k, size / 2, size / 2);
  const blob = (x, z, r, colour, a = 1) => { g.globalAlpha = a; g.fillStyle = colour; g.beginPath(); g.ellipse(x, z, r, r * (0.5 + rand() * 0.5), rand() * 3, 0, 7); g.fill(); g.globalAlpha = 1; };
  g.fillStyle = '#ece0c2'; g.fillRect(-EDGE, -EDGE, 2 * EDGE, 2 * EDGE);
  // The plain in August: pale stubble and bare earth, olive scrub, a few poppies.
  for (let i = 0; i < 260; i++) blob((rand() - 0.5) * 150, (rand() - 0.5) * 146, 3 + rand() * 11, ['#e2cfa2', '#f1e6cc', '#dcc392', '#eedfb8', '#e3cb9c', '#d8bd8a'][i % 6], 0.45);
  for (let i = 0; i < 60; i++) { const x = (rand() - 0.5) * 146, z = (rand() - 0.5) * 140, r = 2 + rand() * 4; for (let j = 0; j < 14; j++) blob(x + (rand() - 0.5) * r * 2.4, z + (rand() - 0.5) * r * 1.6, 0.5 + rand() * r * 0.45, ['#a3aa6a', '#8c9a58', '#bdb777', '#96a462', '#b4bd82', '#c9c08a'][(i + j) % 6], 0.6); }
  for (let i = 0; i < 70; i++) blob((rand() - 0.5) * 140, (rand() - 0.5) * 136, 0.32, ['#c2412c', '#d9a03a', '#f4efe2'][i % 3]);
  // The Aufidus: sand, a dark bank, and water in bands of blue and green glass with pale crests.
  const river = (wide, colour) => { g.strokeStyle = colour; g.lineWidth = wide * 2; g.lineJoin = 'round'; g.beginPath(); for (let z = -EDGE; z <= EDGE; z += 1) g.lineTo(riverX(z), z); g.stroke(); };
  river(RIVER + 2.6, '#efe2bd'); river(RIVER + 1.2, '#7d8f5a'); river(RIVER + 0.3, '#1d4f66'); river(RIVER - 0.6, '#2f7f96'); river(RIVER - 2.2, '#3f9fa8'); river(RIVER - 3.8, '#2b6f93');
  for (let z = -EDGE; z < EDGE; z += 2.2) { const x = riverX(z) + (rand() - 0.5) * 7; g.strokeStyle = z % 3 < 1.5 ? '#d7eee6' : '#8fd0cf'; g.lineWidth = 0.5; g.beginPath(); g.moveTo(x - 1.4, z); g.quadraticCurveTo(x, z - 0.9, x + 1.4, z); g.stroke(); }
  // The hill of Cannae: rings of warm stone climbing to the little walled town.
  for (let r = HILL_AT.r, n = 0; r > 1; r -= 2.1, n++) { g.fillStyle = ['#b98a5c', '#a8754c', '#c9a071', '#94623f', '#d2ad7e', '#b0794c', '#dcbb8c'][n % 7]; g.beginPath(); g.ellipse(HILL_AT.x, HILL_AT.z, r, r * 0.92, 0, 0, 7); g.fill(); }
  // Olive trees, side-on as Roman floors show them, where no one fights.
  for (const [x, z, s] of [[61, -51, 1.15], [65, -19, 0.9], [66, 9, 1], [-36, 64, 0.9], [-48, -61, 0.9], [64, 62, 1]]) {
    g.fillStyle = '#4d3022'; g.fillRect(x - 0.4 * s, z - 0.6 * s, 0.8 * s, 2.8 * s);
    for (const [dx, dz, r, c] of [[0, -2.4, 2.9, '#2f3a24'], [0, -2.4, 2.3, '#6f8052'], [-0.7, -3.1, 1.1, '#9aa873']]) { g.fillStyle = c; g.beginPath(); g.arc(x + dx * s, z + dz * s, r * s, 0, 7); g.fill(); }
  }
  if (letters) {
    g.textAlign = 'center'; g.textBaseline = 'middle'; if ('letterSpacing' in g) g.letterSpacing = '0.9px';
    const write = (text, x, z, high, colour, turn = 0) => { g.save(); g.translate(x, z); g.rotate(turn); g.font = `700 ${high}px Cinzel, serif`; g.lineWidth = 0.7; g.strokeStyle = '#f1e6ca'; g.strokeText(text, 0, 0); g.fillStyle = colour; g.fillText(text, 0, 0); g.restore(); };
    // Roman stonecutters had no letter U: the river Aufidus is AVFIDVS.
    write('ROMA', 12, -57, 9, '#8e2a1d'); write('HANNIBAL', -4, 57, 9, '#17474a'); write('AVFIDVS', -42, 40, 7, '#1d4f66', -Math.PI / 2); write('CANNAE', 28, 45, 5.5, '#3a2d24');
  }
  // The frame: red, a wave of sea-green and gold, white, a meander in black on white, white, red, black.
  const F = FIELD.x + 0.8, band = (from, wide, colour) => { g.strokeStyle = colour; g.lineWidth = wide; g.strokeRect(-(F + from + wide / 2), -(FIELD.z + 0.8 + from + wide / 2), 2 * (F + from + wide / 2), 2 * (FIELD.z + 0.8 + from + wide / 2)); };
  band(0, 15.2, '#f1e6ca'); band(0, 1, '#2a2320'); band(1, 1.5, '#a3301f'); band(10.5, 2.5, '#1d8580'); band(13, 1.2, '#a3301f'); band(14.2, 1.5, '#2a2320');
  const MEANDER = ['11111111', '10000000', '10111110', '10100010', '10101110', '10111000'];
  g.fillStyle = '#2a2320';
  for (let depth = 0; depth < 6; depth++) { const o = F + 3.4 + depth, oz = FIELD.z + 4.2 + depth; for (let i = -Math.floor(o); i <= o; i++) if (MEANDER[depth][((i % 8) + 8) % 8] === '1') for (const s of [-1, 1]) { g.fillRect(i - 0.5, s * oz - 0.5, 1.02, 1.02); if (Math.abs(i) < oz) g.fillRect(s * o - 0.5, i - 0.5, 1.02, 1.02); } }
  g.fillStyle = '#e2ad3e'; for (let i = -84; i <= 84; i += 3) for (const s of [-1, 1]) { g.beginPath(); g.arc(i, s * (FIELD.z + 12.5), 0.8, 0, 7); g.arc(s * (F + 11.7), i * 0.97, 0.8, 0, 7); g.fill(); }
  return cv;
}

export const FLOOR_V = `${HEAD}
layout(location=0) in vec2 aP; uniform mat4 uView; out vec2 vW;
void main() { vW = aP; gl_Position = uView * vec4(aP.x, 0.0, aP.y, 1.0); }`;

// uWorn: places where the floor is trodden bare (x, z, reach, how much). Stones there come loose and leave the mortar.
export const FLOOR_F = `${HEAD}${NOISE}${SET}
in vec2 vW; out vec4 oC;
uniform sampler2D uPaint; uniform float uClock; uniform vec4 uWorn[14];
const float S = 0.3;
float river(float z) { return -60.0 + 4.5 * sin(z / 24.0) + 2.0 * sin(z / 9.0 + 1.4); }
void main() {
  vec2 p = vW; float inside = step(max(abs(p.x), abs(p.y)), ${EDGE}.0), rx = river(p.y), wet = inside * smoothstep(${RIVER + 0.4}, ${RIVER - 0.4}, abs(p.x - rx));
  // The courses run in gentle waves, and bend to follow the river where it passes.
  float by = exp(-pow((p.x - rx) / 10.0, 2.0)) * inside;
  vec2 q = vec2(p.x - (rx + 60.0) * by + 0.35 * sin(p.y * 0.19), p.y + 0.45 * sin(p.x * 0.17) * (1.0 - by)) / S;
  float size = inside > 0.5 ? 1.0 : 2.0; q /= size;
  float row = floor(q.y); vec2 qq = q; qq.x += mod(row, 2.0) * 0.5 + hash(vec2(row, 0.0)) * 0.3; vec2 cell = floor(qq), f = fract(qq);
  vec2 mid = p - (f - 0.5) * S * size; float w = max(fwidth(q.x), fwidth(q.y));
  vec3 base;
  if (inside > 0.5) base = mix(textureLod(uPaint, mid / ${2 * EDGE}.0 + 0.5, 0.0).rgb, texture(uPaint, p / ${2 * EDGE}.0 + 0.5).rgb, clamp(w * 1.6 - 0.4, 0.0, 1.0));
  else { vec2 d = abs(fract(cell / 9.0) - 0.5); base = max(d.x, d.y) > 0.44 ? vec3(0.60, 0.42, 0.33) : vec3(0.87, 0.81, 0.68); }
  // Blue glass in the river: the glints run downstream.
  float shine = wet * 0.85; base *= 1.0 + wet * 0.22 * sin(cell.y * 0.8 + cell.x * 1.3 - uClock * 2.2 + hash(cell) * 2.0);
  float worn = 0.0; for (int i = 0; i < 14; i++) { vec4 b = uWorn[i]; worn = max(worn, b.w * smoothstep(b.z, b.z * 0.25, length(p - b.xy) + (noise(p * 0.35) - 0.5) * b.z * 0.7)); }
  worn *= inside * (1.0 - wet); float gone = step(hash(cell + 3.3), worn * worn * 0.4);
  base = mix(base, vec3(0.86, 0.79, 0.66) * (0.9 + 0.2 * hash(cell + 1.7)), min(1.0, worn) * 0.6);
  // Window light: a broad bright patch over the picture, dimmer floor towards the walls.
  float lit = 0.55 + 0.45 * smoothstep(150.0, 96.0, length(p * vec2(0.85, 1.0) - vec2(8.0, -6.0)));
  // The bars of the window lie across it, soft and far apart.
  float bar = dot(p, vec2(0.83, 0.56)); lit *= 1.0 - 0.13 * smoothstep(0.38, 0.5, abs(fract(bar / 46.0) - 0.5)) - 0.07 * smoothstep(0.4, 0.5, abs(fract(dot(p, vec2(-0.56, 0.83)) / 120.0) - 0.5));
  vec3 c = setStone(base, q, shine, vec3(0.0, 1.0, 0.0), vec3(p.x, 0.0, p.y), 0.0, lit, 0.42 + 0.5 * wet);
  // Where a stone is gone the bed shows, a little lower, with the shadow of its edge.
  vec3 bed = vec3(0.58, 0.49, 0.38) * (0.75 + 0.4 * noise(p * 5.0)) * (0.62 + 0.38 * smoothstep(0.0, 0.3, min(f.x, 1.0 - f.y))) * lit;
  c = mix(c, bed, gone * (1.0 - clamp(w * 1.5 - 0.3, 0.0, 1.0) * 0.5));
  float far = length(p - uEye.xz); c = mix(c, vec3(0.36, 0.2, 0.15), smoothstep(170.0, 330.0, far) * 0.5);
  oC = vec4(c, 1.0);
}`;

// The room: a dark dado, panels of Pompeian red parted by gold lines, a pale frieze. It stands in shade; the sun is on the floor.
export const WALL_V = `${HEAD}
layout(location=0) in vec3 aP; layout(location=1) in vec2 aU; uniform mat4 uView; out vec2 vU;
void main() { vU = aU; gl_Position = uView * vec4(aP, 1.0); }`;
export const WALL_F = `${HEAD}${NOISE}
in vec2 vU; out vec4 oC;
void main() {
  float y = vU.y, x = fract(vU.x / 70.0), post = smoothstep(0.035, 0.03, abs(x - 0.5) - 0.44);
  vec3 c = y < 7.0 ? vec3(0.17, 0.13, 0.12) : y < 8.5 ? vec3(0.83, 0.66, 0.3) : y > 92.0 ? vec3(0.86, 0.79, 0.62) : mix(vec3(0.66, 0.17, 0.11), vec3(0.2, 0.15, 0.13), 1.0 - post);
  float line = smoothstep(0.6, 0.2, abs(abs(x - 0.5) * 70.0 - 26.0)) * step(14.0, y) * step(y, 86.0) + smoothstep(0.6, 0.2, min(abs(y - 14.0), abs(y - 86.0))) * step(abs(x - 0.5) * 70.0, 26.0);
  c = mix(c, vec3(0.83, 0.66, 0.3), line * 0.8 * post); c *= 0.62 + 0.3 * noise(vU * 0.35) + 0.12 * noise(vU * 3.0);
  oC = vec4(c * (0.72 + 0.3 * smoothstep(120.0, 0.0, y)), 1.0);
}`;

export const STONE_F = `${HEAD}${NOISE}${SET}
in vec3 vP; in vec3 vN; in vec3 vC; in vec3 vS; in vec2 vOwn; out vec4 oC;
uniform float uFlat;
void main() {
  if (uFlat > 0.5) { oC = vec4(0.17, 0.08, 0.10, 0.46); return; }
  vec3 n = normalize(gl_FrontFacing ? vN : -vN), base = vC; if (vOwn.y > 0.5) n.y = abs(n.y);
  // The fallen lose their colour and lie as grey stone.
  base = mix(base, vec3(dot(base, vec3(0.3, 0.5, 0.2))) * vec3(0.78, 0.76, 0.72) + 0.12, vOwn.y * 0.82);
  oC = vec4(setStone(base, vS.xy, vS.z * (1.0 - vOwn.y), n, vP, vOwn.x, 1.0, 0.7), 1.0);
}`;
