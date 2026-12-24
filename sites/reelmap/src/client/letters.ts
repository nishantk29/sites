/** Where each letter on the cinema sign goes. No drawing here, so it can be tested. */
export interface Placed { char: string; x: number; size: number }
export interface Letter { char: string; slot: number; from: number; to: number; fromSize: number; size: number; wait: number; leaving: boolean }

const GAP = 0.035;

/** Centres `text` in `width`, as large as `size` allows. `wide` measures one letter at a size. */
export function fit(text: string, width: number, size: number, wide: (char: string, size: number) => number): Placed[] {
  const chars = [...text], room = width * 0.92;
  const long = (s: number) => chars.reduce((a, c) => a + wide(c, s) + s * GAP, 0);
  const s = long(size) > room ? (size * room) / long(size) : size;
  let x = (width - long(s)) / 2;
  return chars.map((char) => {
    const placed = { char, x, size: s };
    x += wide(char, s) + s * GAP;
    return placed;
  });
}

const now = (l: Letter, p: number) => {
  const k = Math.max(0, Math.min(1, (p - l.wait) / (1 - l.wait || 1))), e = 1 - (1 - k) ** 3;
  return { x: l.from + (l.to - l.from) * e, size: l.fromSize + (l.size - l.fromSize) * e };
};

/**
 * The moves from the letters hanging now to the ones wanted. Letters shared at the start stay on the rail and glide.
 * The rest are pulled off, and new ones come in from the right. Nothing passes through a letter that stays: when some
 * stay, the others leave by the right, the last one first.
 */
export function moves(old: Letter[], next: Placed[], width: number, atOnce = false, p = 1): Letter[] {
  if (atOnce) return next.map((n, slot) => ({ char: n.char, slot, from: n.x, to: n.x, fromSize: n.size, size: n.size, wait: 0, leaving: false }));
  const had = old.filter((l) => !l.leaving), away = width * 1.2;
  let same = 0;
  while (same < had.length && same < next.length && had[same]!.char === next[same]!.char) same++;
  const going = had.slice(same), coming = next.length - same, step = (n: number) => 0.3 / Math.max(1, n);
  const out: Letter[] = [...old.filter((l) => l.leaving), ...going].map((l) => {
    const at = now(l, p), i = going.indexOf(l), turn = same ? going.length - 1 - i : i;
    return { ...l, from: at.x, to: l.leaving ? l.to : (same ? Math.max(0, at.x) + away : Math.min(width, at.x) - away), fromSize: at.size, size: at.size, wait: l.leaving ? 0 : turn * step(going.length) * 0.8, leaving: true };
  });
  next.forEach((n, slot) => {
    const at = slot < same ? now(had[slot]!, p) : { x: n.x + away, size: n.size };
    out.push({ char: n.char, slot, from: at.x, to: n.x, fromSize: at.size, size: n.size, wait: slot < same ? (going.length ? 0.4 : 0) : (going.length ? 0.4 : 0) + (slot - same) * step(coming), leaving: false });
  });
  return out;
}
