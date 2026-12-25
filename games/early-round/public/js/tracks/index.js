import { FIRST } from './first.js';
import { SECOND } from './second.js';
import { THIRD } from './third.js';
export const TRACKS = [...FIRST, ...SECOND, ...THIRD];
export const find = (id) => Math.max(0, TRACKS.findIndex((t) => t.id === id));
