// Every level, in the order the clock takes them.
import { observatory, roofs, bakers } from './night.js';
import { dock, trams, bell } from './dawn.js';
import { aqueduct, rush, exchange } from './morning.js';
import { glasshouse, works, noon } from './noon.js';

export const LEVELS = [observatory, roofs, bakers, dock, trams, bell, aqueduct, rush, exchange, glasshouse, works, noon];
export const PARTS = [{ name: 'Night', levels: LEVELS.slice(0, 3) }, { name: 'First light', levels: LEVELS.slice(3, 6) }, { name: 'Morning', levels: LEVELS.slice(6, 9) }, { name: 'Up to noon', levels: LEVELS.slice(9) }];
