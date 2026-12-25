// Where a plan stands, worked out from its gates (data/guide/status.json). The page and the drawing both use this.

/** A gate is drawn open only where the body is on record as having said yes. */
export const start = (route) => route.map((s) => s.yes === true);

export const the = (name) => (name === 'City agencies' ? name : `the ${name}`);

export const WORDS = { true: 'said yes', false: 'not yet', null: 'not confirmed' };

/** The water stops at the first gate without a yes. A later yes is named, so it still makes sense. */
export function today(route) {
  const at = start(route).indexOf(false);
  if (at < 0) return { title: 'Every gate has said yes', also: '' };
  const held = route[at];
  const later = route.slice(at + 1).filter((s) => s.yes === true).map((s) => s.name);
  return {
    title: held.yes === null ? `Not confirmed: ${the(held.name)}` : `Waiting on ${the(held.name)}`,
    also: later.length ? `Already said yes: ${later.join(', ')}.` : '',
  };
}
