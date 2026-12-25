// The light of each hour. sun: how far round it is (0 is to the right, 90 is behind us) and how high. After dark it is the moon.
import { hex } from './shape.js';
const c = (s, k = 1) => hex(s).map((v) => (v / 255) ** 2.2 * k);
const hour = (round, high, sun, k, sky, low, fog, night, lit, o = {}) => {
  const a = round * Math.PI / 180, b = high * Math.PI / 180;
  return { sun: [Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b)], sunCol: c(sun, k), sky: c(sky), low: c(low), fog: c(fog), night, lit, clouds: 0.5, thick: 0.007, ...o };
};
export const HOURS = {
  1: hour(128, 38, '#A9C4FF', 0.42, '#1B2C5E', '#12162C', '#27396A', 1, 0.34, { clouds: 0.4 }),
  2: hour(40, 30, '#B4C9FF', 0.46, '#18285A', '#171530', '#2E366A', 1, 0.24, { clouds: 0.46 }),
  3: hour(146, 28, '#B9C6F5', 0.34, '#1E264F', '#2A1822', '#4A3558', 0.95, 0.36, { clouds: 0.55 }),
  4: hour(32, 22, '#A8CBE8', 0.40, '#234259', '#13212B', '#3E6272', 0.8, 0.30, { clouds: 0.62, thick: 0.013 }),
  5: hour(20, 13, '#FF9E86', 0.75, '#46558C', '#2E2540', '#C0848E', 0.45, 0.42, { clouds: 0.55, thick: 0.009 }),
  6: hour(24, 14, '#FF9A50', 1.5, '#5470A6', '#43303F', '#EDA678', 0.15, 0.22, { clouds: 0.52, thick: 0.008 }),
  7: hour(28, 19, '#FFB56C', 1.55, '#5680B8', '#443841', '#EFC596', 0, 0.06, { clouds: 0.48 }),
  8: hour(35, 25, '#FFCB8E', 1.5, '#4F82BE', '#463D3E', '#C6CBC6', 0, 0, { clouds: 0.46 }),
  9: hour(140, 32, '#FFD9A6', 1.5, '#467CC0', '#4A4139', '#B0C8D8', 0, 0, { clouds: 0.52 }),
  10: hour(48, 38, '#FFE3B8', 1.5, '#417DC8', '#454739', '#A4C6DE', 0, 0, { clouds: 0.42 }),
  11: hour(134, 44, '#FFE4BE', 1.45, '#4A7AB2', '#4B4337', '#B9C1BE', 0, 0, { clouds: 0.58, thick: 0.009 }),
  12: hour(56, 58, '#FFEBCB', 1.6, '#377ACF', '#4A473A', '#A2CAE8', 0, 0, { clouds: 0.38 }),
};
