import { layTiles, seeded, signedDistance } from './lay.js';

onmessage = ({ data: { id, alpha, across, down, seed, ...job } }) => {
  postMessage({ id, tiles: layTiles({ ...job, d: signedDistance(alpha, across, down), random: seeded(seed) }) });
};
