// Logic entry point. Pure ES modules with no dependencies and no DOM, so the same code runs in the browser and in a Worker.
export * from './cards.js';
export * from './piles.js';
export * from './machine.js';
export * from './curtain.js';
export * from './scoring.js';
export * from './layout.js';

// Selection for tap-to-select: returns a new Set. max caps how many cards may be selected at once.
export function toggleSelection(selected, id, { max = Infinity } = {}) {
  const next = new Set(selected);
  if (next.has(id)) {
    next.delete(id);
  } else if (next.size < max) {
    next.add(id);
  }
  return next;
}
