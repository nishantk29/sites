// Fan layout for a hand. Pure geometry, so it runs in Node and is tested without a browser.
// Rule: an exposed card edge (the strip you tap) is never narrower than TAP_MIN (44px). When the hand cannot fit in
// one row at that strip, the hand wraps onto more rows, so no card ever sits under a 44px tap target's neighbour.
export const TAP_MIN = 44;

export function fanLayout({ count, width, cardWidth = 64, aspect = 1.5, rowGap = 12 }) {
  if (!Number.isInteger(count) || count < 0) throw new RangeError('count must be a whole number of 0 or more');
  if (!(width > 0)) throw new RangeError('width must be positive');
  const cw = Math.min(cardWidth, width);
  const ch = Math.round(cw * aspect);
  if (count === 0) return { cardWidth: cw, cardHeight: ch, perRow: 0, rows: 0, step: 0, height: 0, positions: [] };

  // the most cards in one row whose exposed strips stay at least TAP_MIN wide
  // rows are balanced (13 cards in 3 rows is 5, 5, 3, not 6, 6, 1), and no row is wider than the most that fit
  const maxPerRow = count === 1 ? 1 : Math.min(count, Math.max(1, Math.floor((width - cw) / TAP_MIN) + 1));
  const rows = Math.ceil(count / maxPerRow);
  const perRow = Math.ceil(count / rows);
  const step = perRow === 1 ? 0 : Math.min(cw, (width - cw) / (perRow - 1));
  const rowHeight = ch + rowGap;

  const positions = [];
  for (let i = 0; i < count; i += 1) {
    const row = Math.floor(i / perRow);
    const col = i % perRow;
    positions.push({ x: Math.round(col * step * 100) / 100, y: row * rowHeight, row, col });
  }
  const exposed = perRow > 1 ? step : cw;
  return {
    cardWidth: cw,
    cardHeight: ch,
    perRow,
    rows,
    step: Math.round(step * 100) / 100,
    exposed: Math.round(exposed * 100) / 100,
    height: rows * rowHeight - rowGap,
    positions,
  };
}
