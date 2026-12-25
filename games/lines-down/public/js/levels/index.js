// The worlds in the order they are played, and what is said when each one is lit.
import { TERRACES } from './terraces.js';
import { GORGE } from './gorge.js';

export const WORLDS = [
  { name: 'The terraces', levels: TERRACES, ending: (more) => `The terraces have their lights back.${more ? ' The line goes on into the gorge.' : ''}` },
  { name: 'The gorge', levels: GORGE, ending: (more) => (more ? 'The bridge is lit from end to end. The line climbs to the pass.' : 'The bridge is lit from end to end. The pass is next, and it is still being built.') },
];
export const LEVELS = WORLDS.flatMap((w) => w.levels);
export const worldOf = (L) => WORLDS.find((w) => w.levels.includes(L));
