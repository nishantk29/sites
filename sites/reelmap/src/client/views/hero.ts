/** The band that opens a page: the cinema sign across the full width where there is one, then the words. */
import { h, type Child } from '../dom';
import type { Sign } from './sign';

export function hero(art: Sign | null, ...words: Child[]): Child[] {
  return [art?.el ?? null, h('div', { class: 'wrap hero' }, h('div', { class: 'hero-words' }, words))];
}
