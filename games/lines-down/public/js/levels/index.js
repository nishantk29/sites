// The worlds in the order they are played, and what is said when each one is lit.
import { TERRACES } from './terraces.js';
import { GORGE } from './gorge.js';
import { PASS } from './pass.js';
import { WORKS } from './works.js';

export const WORLDS = [
  { name: 'The terraces', levels: TERRACES, ending: (more) => `The terraces have their lights back.${more ? ' The line goes on into the gorge.' : ''}` },
  { name: 'The gorge', levels: GORGE, ending: (more) => `The bridge is lit from end to end.${more ? ' The line climbs to the pass.' : ''}` },
  { name: 'The pass', levels: PASS, ending: (more) => `The pass is lit.${more ? ' Below it are the old works, where the power comes from.' : ''}` },
  { name: 'The old works', levels: WORKS, ending: () => 'The copper is back and the turbines are turning. Every line in the valley is up.' },
];
export const LEVELS = WORLDS.flatMap((w) => w.levels);
export const worldOf = (L) => WORLDS.find((w) => w.levels.includes(L));
