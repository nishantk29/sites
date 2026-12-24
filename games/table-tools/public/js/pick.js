// Fair random choices. crypto.getRandomValues with rejection sampling: a plain `value % n` would favour the low numbers,
// because 2^32 does not divide evenly by most n. Values in the uneven tail are thrown away and drawn again.
const RANGE = 2 ** 32;

export const cryptoU32 = () => globalThis.crypto.getRandomValues(new Uint32Array(1))[0];

// A whole number from 0 to n-1, each exactly as likely as the others.
export function randomBelow(n, next = cryptoU32) {
  if (!Number.isInteger(n) || n < 1 || n > RANGE) throw new RangeError(`randomBelow needs 1 to 2^32, got ${n}`);
  const limit = RANGE - (RANGE % n);
  let v = next();
  while (v >= limit) v = next();
  return v % n;
}

// Fisher-Yates: every order is equally likely. Returns a new array.
export function shuffle(list, next = cryptoU32) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = randomBelow(i + 1, next);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
