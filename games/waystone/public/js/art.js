// Waystone's words for its stones and waystones. The pieces themselves are drawn by styles.css.
export const KIND_WORD = { slate: 'Slate', flint: 'Flint', chalk: 'Chalk' };
export const SIZE_WORD = { low: 'Low', broad: 'Broad', tall: 'Tall' };
export const stoneName = (stone) => `${stone.kind} ${stone.n}`;
