/** The band that opens a page: a full width of colour, with the globe's shadow beside the words. */
import { h, type Child } from '../dom';
import { globeLight, type Light } from './light';

export function hero(art: boolean | Light, ...words: Child[]): HTMLElement {
  return h('div', { class: 'wrap hero' }, art ? (art === true ? globeLight() : art).el : null, h('div', { class: 'hero-words' }, words));
}
