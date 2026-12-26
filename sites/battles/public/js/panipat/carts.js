// Where the carts and the wooden screens stand: about 700 carts, drawn as far fewer. Gaps are left for the guns and for horsemen
// to ride out.
export function cartLine({ from, to, z, gaps }, pitch = 4.4) {
  const out = [];
  for (let x = from + pitch / 2; x < to; x += pitch) {
    const open = gaps.some((g) => Math.abs(x - g) < 2.9);
    if (!open) out.push({ kind: 'cart', x, z });
    if (!open && x + pitch < to && !gaps.some((g) => Math.abs(x + pitch - g) < 2.9)) out.push({ kind: 'mantlet', x: x + pitch / 2, z: z - 1.2, tied: true });
  }
  return out;
}
