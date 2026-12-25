// NYC Trains: the station wall in glazed tile, with a train crossing the bridge every few seconds.
import { layTiles, seeded, signedDistance } from '../../../../nyc-trains/public/wall/lay.js';
import { tileWall } from '../../../../nyc-trains/public/wall/wall.js';
import letters from '../fonts/chau-letters.woff2';
import { card, dress, face } from './kit.js';

// The wall lays its tiles in a worker. The homepage copies one file, so this file is its own worker.
if (typeof document === 'undefined') self.onmessage = ({ data }) => postMessage({ id: data.id, tiles: layTiles({ ...data, d: signedDistance(data.alpha, data.across, data.down), random: seeded(data.seed) }) });

const WIDE = 660, EVERY = 10.5, RUN = 7;

export function mount(canvas, { dark }) {
  return card(async (w, h) => {
    await face('Chau Philomene One', letters);
    const wall = await tileWall(dress(canvas, WIDE, Math.round((WIDE * h) / w)), { name: 'Brooklyn Bridge', colors: ['#00933c'], night: dark, picture: true, loose: true });
    return wall && { draw(t) { const at = ((t + EVERY - 1.2) % EVERY) / RUN, n = Math.floor((t + EVERY - 1.2) / EVERY); wall.draw(at < 1 && t > 1.2 ? at : null, n % 2 ? 1 : -1); }, destroy: wall.destroy };
  });
}
