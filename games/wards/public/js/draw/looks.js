// The metal and the enamel of each lock, and the light it is seen by.
import { hex } from './shape.js';

export const METAL = { brass: hex('#DDA046'), copper: hex('#D88258'), iron: hex('#8F98A3'), steel: hex('#C2CFDB') };
export const LOOKS = {
  latch: { floor: '#246050', wall: '#0F3A31', deep: '#07130F' },
  levers: { floor: '#304C82', wall: '#162A55', deep: '#070C18' },
  warded: { floor: '#792F36', wall: '#451820', deep: '#12060A', dark: true },
  pins: { floor: '#266B75', wall: '#0E3F49', deep: '#061216' },
  wheel: { floor: '#374E94', wall: '#1A2A63', deep: '#080C1C' },
  padlock: { floor: '#3E7D6A', wall: '#1A463C', deep: '#071512' },
  timelock: { floor: '#644274', wall: '#38204A', deep: '#0E0714' },
  box: { floor: '#944633', wall: '#55211A', deep: '#160806' },
  letters: { floor: '#474D58', wall: '#23262F', deep: '#0A0B0E' },
  magnet: { floor: '#2F55A1', wall: '#152C66', deep: '#070D1D' },
  skeleton: { floor: '#62485C', wall: '#352433', deep: '#0E090D', dark: true },
  master: { floor: '#7F2530', wall: '#2B1A20', deep: '#100609' },
};
// Things that belong together share a colour: a lever's knob, the lamps on the doors it works and the rim of what it moves.
// Doors also carry a mark for each key, so nobody has to go by colour alone.
export const LINKS = ['#F4E6C0', '#F0603C', '#4FC9C0', '#F2C230', '#B08CF0', '#8FD05A'].map(hex);
export const linkOf = (lock, name) => LINKS[Math.max(0, Object.keys(lock.dials || {}).indexOf(name)) % LINKS.length];
export const MARKS = { a: 26, b: 27, c: 28, d: 29 }; // where each key's mark is on the sheet of letters
export const linear = (c, k = 1) => c.map((v) => Math.pow(v / 255, 2.2) * k);
