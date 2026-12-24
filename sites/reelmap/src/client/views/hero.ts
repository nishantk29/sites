/** The band that opens a page: a full width of colour with Reelmap's picture, a globe with film running round it. */
import { h, type Child } from '../dom';

export const globeArt = () => h('img', { class: 'hero-art', src: '/img/globe-film.webp', width: 900, height: 584, alt: '' });

export function hero(art: boolean, ...words: Child[]): HTMLElement {
  return h('div', { class: 'wrap hero' }, art ? globeArt() : null, h('div', { class: 'hero-words' }, words));
}
