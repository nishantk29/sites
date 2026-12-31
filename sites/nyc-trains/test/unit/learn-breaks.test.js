// Line breaks on the learn pages (docs/design-standard.md): dates, sums and numbered streets stay whole.
import { expect, test } from 'vitest';
import { unbroken, whole } from '../../src/lib/station-page.js';

test('a date and a sum are never split, and no other words are tied', () => {
  expect(unbroken('It opened on May 10, 1919, at noon.')).toBe('It opened on May&nbsp;10, 1919, at noon.');
  expect(unbroken('The city paid $317 million for both of them.')).toBe('The city paid $317&nbsp;million for both of them.');
});

test('a stop name breaks between its parts, not inside one', () => {
  expect(whole('Times Sq-42 St')).toBe('Times Sq-42&nbsp;St');
  expect(whole('34 St-Penn Station')).toBe('34&nbsp;St-Penn Station');
});
