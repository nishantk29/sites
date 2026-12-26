// Austerlitz's ground is a picture that only a browser can read, so the tests keep a coarse copy of its heights beside this file:
// every 2 units, in tenths of a unit, read from the scene's own heightAt. Take it again if public/austerlitz/ground.webp changes.
import { readFileSync } from 'node:fs';

const { from: [x0, z0], step, tenths } = JSON.parse(readFileSync(new URL('./austerlitz-ground.json', import.meta.url)));
export const ground = (x, z) => {
  const u = Math.min(tenths[0].length - 1.001, Math.max(0, (x - x0) / step)), v = Math.min(tenths.length - 1.001, Math.max(0, (z - z0) / step)), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j;
  return ((tenths[j][i] * (1 - a) + tenths[j][i + 1] * a) * (1 - b) + (tenths[j + 1][i] * (1 - a) + tenths[j + 1][i + 1] * a) * b) / 10;
};
