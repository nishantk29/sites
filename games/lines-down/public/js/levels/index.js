// The worlds in the order they are played, and what is said when each one is lit.
import { TERRACES } from './terraces.js';
import { GORGE } from './gorge.js';
import { PASS } from './pass.js';

export const WORLDS = [
  { name: 'The terraces', levels: TERRACES, ending: (more) => `The terraces have their lights back.${more ? ' The line goes on into the gorge.' : ''}` },
  { name: 'The gorge', levels: GORGE, ending: (more) => `The bridge is lit from end to end.${more ? ' The line climbs to the pass.' : ''}` },
  { name: 'The pass', levels: PASS, ending: (more) => (more ? 'The pass is lit. Below it are the old works, where the power comes from.' : 'The pass is lit. The old works are next, and they are still being built.') },
];
export const LEVELS = WORLDS.flatMap((w) => w.levels);
export const worldOf = (L) => WORLDS.find((w) => w.levels.includes(L));
