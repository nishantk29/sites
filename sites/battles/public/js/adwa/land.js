// Adwa's ground: where the mountains, the stream, the town and the painted captions are. No drawing here, so the
// tests can ask it how high the land is. Heights are flattened on purpose: the real peaks rise 600 m and more above
// the valleys, which at this scale would hide the armies behind them.
import { PLACES } from './battle.js';

export const FIELD = { x: 75, z: 72 };

const hill = (place, rx, rz, h) => ({ x: place[0], z: place[1], rx, rz, h });
export const HILLS = [
  hill(PLACES.abbaGarima, 12, 9, 11), hill(PLACES.shelloda, 9, 10, 9), hill([-31, 8], 6, 6, 4),
  hill(PLACES.semayata, 15, 12, 12), hill(PLACES.raio, 7, 8, 9), hill(PLACES.belah, 6, 7, 7.4),
  hill(PLACES.belahSpur, 5, 5, 4.5), hill(PLACES.eshasho, 13, 11, 10), hill([-22, -12], 7, 7, 6),
  hill([-6, -24], 6, 5, 5), hill([-8, -62], 22, 7, 8), hill([48, -46], 8, 7, 6), hill([58, 22], 9, 7, 6),
  hill([56, 56], 12, 8, 7), hill([-66, 58], 9, 7, 6), hill([-66, -58], 10, 8, 7),
];

export function heightAt(x, z) {
  let y = 0;
  for (const m of HILLS) {
    const dx = (x - m.x) / m.rx, dz = (z - m.z) / m.rz, q = dx * dx + dz * dz;
    if (q < 9) y += m.h * Math.exp(-q);
  }
  return y;
}

// The Mai Assem, the stream that runs past the town, as a line of points from north to south.
export const STREAM = [[-74, -44], [-67, -24], [-64, -6], [-66, 10], [-71, 26], [-74, 44]];
export function streamDistance(x, z) {
  let best = Infinity;
  for (let i = 0; i < STREAM.length - 1; i++) {
    const [ax, az] = STREAM[i], [bx, bz] = STREAM[i + 1];
    const ux = bx - ax, uz = bz - az;
    const k = Math.min(1, Math.max(0, ((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz)));
    best = Math.min(best, Math.hypot(x - ax - ux * k, z - az - uz * k));
  }
  return best;
}

// Words painted on the cloth: [text, x, z, size]. Place names follow the spellings used in English accounts.
export const CAPTIONS = [
  ['Adwa', -61, 12, 3.4], ['Abba Garima', -42, 57, 2.6], ['Shelloda', -37, -19, 2.4], ['Semayata', 3, 59, 2.8],
  ['Raio', 27, 20, 2.4], ['Belah', 10, 3, 2.4], ['Eshasho', 31, -47, 2.6], ['Mariam Shavitu', -22, -33, 2.4],
  ['Rebbi Arienni', 25, -19, 2.2], ['Enda Kidane Meret', -25, 14, 2.2], ['Kidane Meret on the map', 15, 29, 2],
  ['Gundapta', 47, 9, 2.2], ['to Sauria', 66, 14, 2.2],
];
