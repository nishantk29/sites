// NYC Trains: the station wall in glazed tile, with a train crossing the bridge every few seconds.
import { layTiles, seeded, signedDistance } from '../../../../nyc-trains/public/wall/lay.js';
import { tileWall } from '../../../../nyc-trains/public/wall/wall.js';
import letters from '../fonts/righteous-letters.woff2';
import { card, dress, face } from './kit.js';

// The wall lays its tiles in a worker. The homepage copies one file, so this file is its own worker.
if (typeof document === 'undefined') self.onmessage = ({ data }) => postMessage({ id: data.id, tiles: layTiles({ ...data, d: signedDistance(data.alpha, data.across, data.down), random: seeded(data.seed) }) });

const EVERY = 10.5, RUN = 7, LEAST = 480;

// `sign` is the short name on a plain wall, for the small picture in the homepage's list.
export function mount(canvas, { dark, sign = false }) {
  return card(async (w, h, dense) => {
    // A small picture is laid with fewer tiles, so each one is still a tile and not a speck. The wall reads how dense to draw from here (build.mjs).
    const WIDE = sign ? 200 : Math.min(660, Math.max(LEAST, w / dense)); globalThis.cardDense = w / WIDE;
    await face('Righteous', letters);
    const wall = await tileWall(dress(canvas, WIDE, Math.round((WIDE * h) / w)), sign ? { name: 'NYC', colors: ['#00933c'], night: dark, margin: 14 } : { name: 'Brooklyn Bridge', colors: ['#00933c'], night: dark, picture: true, loose: true });
    return wall && { draw(t) { const at = ((t + EVERY - 1.2) % EVERY) / RUN, n = Math.floor((t + EVERY - 1.2) / EVERY); wall.draw(at < 1 && t > 1.2 ? at : null, n % 2 ? 1 : -1); }, destroy: wall.destroy };
  });
}
