// The rooms' colours. stone: which pattern (paint.js) and its three colours. wall: skirting, side, rim, top.
import { hex } from './form.js';
const c = (...a) => a.map(hex);
export const LOOKS = {
  green: { stone: { kind: 0, on: c('#D9CDB4', '#1F4A3C', '#8E9A86') }, wall: c('#141B18', '#1E5342', '#C79A4B', '#1A4637'), tall: hex('#1B4A3B'), lamp: [1.5, 1.12, .68], air: [.17, .22, .25], back: '#07100E', wet: 1 },
  red: { stone: { kind: 1, on: c('#7A4526', '#B87A43', '#3C1E10') }, wall: c('#1B0E0E', '#7C2230', '#C79A4B', '#6B1E2A'), tall: hex('#6E1D2A'), lamp: [1.6, 1.10, .62], air: [.22, .18, .21], back: '#120709', wet: .8 },
  white: { stone: { kind: 2, on: c('#D8D6D0', '#23282D', '#7D8790') }, wall: c('#20262C', '#5F7480', '#D8C08A', '#5F737E'), tall: hex('#50636E'), lamp: [1.35, 1.12, .80], air: [.21, .25, .30], back: '#0A0E11', wet: 1.1 },
  blue: { stone: { kind: 3, on: c('#8C97A0', '#2F5872', '#D8C7A4') }, wall: c('#0E141D', '#1F3F66', '#C9A356', '#1D3D61'), tall: hex('#1B3759'), lamp: [1.5, 1.12, .70], air: [.16, .22, .31], back: '#060B13', wet: 1 },
  sand: { stone: { kind: 4, on: c('#C99A5E', '#E0BE86', '#7A3B22') }, wall: c('#1C1712', '#1F6468', '#D6A650', '#1C5759'), tall: hex('#1B5558'), lamp: [1.6, 1.08, .58], air: [.23, .20, .19], back: '#0D0B08', wet: .9 },
  dark: { stone: { kind: 5, on: c('#77797A', '#4E5254', '#C9A640') }, wall: c('#101214', '#3B4650', '#9A7B45', '#38434D'), tall: hex('#2C353D'), lamp: [.7, .55, .36], air: [.16, .19, .24], back: '#040506', wet: .14 },
};
// The four cleaners: coat, hat, hair, and the colour their name is written in.
export const CREW = [
  { name: 'Odile', coat: '#E8B23A', hat: '#7A2E3A', hair: '#3A2218', skin: '#C98D63', ink: '#F2C152' },
  { name: 'Bram', coat: '#4FA3D8', hat: '#F1E7D2', hair: '#B4542A', skin: '#F0C5A0', ink: '#7CC3F0' },
  { name: 'Tavi', coat: '#E2664F', hat: '#23454F', hair: '#14100E', skin: '#8A5636', ink: '#FF9A84' },
  { name: 'June', coat: '#8FBF5A', hat: '#5B3F86', hair: '#D9D4CC', skin: '#E3B08B', ink: '#B5DE82' },
];
