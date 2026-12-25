// What stands or moves on the plain outside the two armies: the cart line, the town, both camps, trees, a well,
// the baggage oxen, the cut branches by the ditch, and the birds. None of it is counted in the armies.
import { cartLine, PICTURE } from './ground.js';
import { CARTS, TOWN, DITCH } from './battle.js';

// Things that never move. [sprite, x, z, scale, flip]
export function scenery(rand) {
  const out = [];
  const side = () => (rand() < 0.5 ? 1 : -1);
  for (const spot of cartLine(CARTS)) out.push([spot.kind, spot.x, spot.z, spot.kind === 'cart' ? 1.5 : 1.25, 1]);
  out.push(['town', TOWN.x, TOWN.z, 1, 1]);
  for (const [dx, dz, kind] of [[-17, 3, 0], [16, 2.4, 1], [-9, 5, 2], [19, -5, 0], [-20, -8, 1], [8, 6, 0], [-3, -12, 2], [12, -14, 0], [-14, -15, 1]]) out.push([`tree${kind}`, TOWN.x + dx, TOWN.z + dz, 0.8 + rand() * 0.3, side()]);
  for (let i = 0; i < 16; i++) {
    const x = -72 + i * 9.6 + rand() * 4;
    if (x > 36 && x < PICTURE.x) continue; // the text panel sits here
    out.push([`tree${i % 3}`, x, -60 - rand() * 4, 0.75 + rand() * 0.35, side()]);
  }
  for (const [x, z] of [[70, -30], [73, -8], [71, 14], [-72, 10], [-70, 30], [-73, 52], [72, 34], [-66, 68], [-50, 2], [52, 22], [58, -52], [-46, -48]]) out.push([`tree${Math.floor(rand() * 3)}`, x, z, 0.8 + rand() * 0.3, side()]);
  for (const [x, z, k] of [[-66, -58, 0], [-20, -60, 1], [22, -59, 0], [66, -56, 1], [-73, -44, 1], [74, 44, 1], [-74, 40, 0]]) out.push([`rocks${k}`, x, z, 0.9 + rand() * 0.3, side()]);
  // The Sultan's camp to the south, Babur's to the north behind his line, with the oxen that drew the carts.
  for (let x = -64; x <= 40; x += 13) out.push([`tent${Math.abs(Math.round(x / 13)) % 2}`, x + rand() * 3, 73.2 - rand() * 1.4, 0.9 + rand() * 0.25, 1]);
  for (const [x, z, k] of [[-20, -52, 2], [-8, -55, 3], [6, -53, 2], [20, -55, 3], [32, -51, 2]]) out.push([`tent${k}`, x, z, 0.9 + rand() * 0.2, 1]);
  for (const [x, z, k] of [[-30, -47, 0], [-26, -49, 1], [13, -48, 1], [27, -46, 0], [40, -47, 0], [43, -49, 1]]) out.push([`ox${k}`, x, z, 1, side()]);
  out.push(['well', -42, -6, 1, 1], ['tree1', -45.5, -8, 0.9, 1]);
  // Felled branches along the ditch on the left.
  for (let x = DITCH.from + 1; x < DITCH.to; x += 3.6) out.push([`branches${Math.floor(rand() * 2)}`, x + rand(), DITCH.z + 2.4, 0.9 + rand() * 0.3, side()]);
  for (let z = DITCH.z - 2; z > DITCH.back; z -= 3.8) out.push([`branches${Math.floor(rand() * 2)}`, DITCH.to + 2.4, z + rand(), 0.9 + rand() * 0.3, side()]);
  // Grass and flowers, thickest where no one rides.
  for (let i = 0; i < 150; i++) {
    const x = (rand() - 0.5) * 2 * (PICTURE.x - 3), z = -56 + rand() * 126;
    out.push([`tuft${rand() < 0.45 ? 0 : 1 + Math.floor(rand() * 4)}`, x, z, 0.7 + rand() * 0.6, side()]);
  }
  return out;
}

// Kites over the plain. They ride round slowly; once the fighting is done they gather over the field.
export function birds(put, sprite, t, clock) {
  const gather = Math.min(1, Math.max(0, (t - 80) / 10));
  for (let i = 0; i < 9; i++) {
    if (i > 3 && gather < (i - 3) / 6) continue;
    const a = clock * (0.16 + i * 0.013) + i * 2.4, r = 9 + (i % 4) * 5;
    const cx = i < 4 ? -44 + i * 30 : -14 + (i - 4) * 7, cz = i < 4 ? -30 + (i % 2) * 44 : 16 + (i % 3) * 5;
    const flap = Math.sin(clock * 1.3 + i * 1.7) > 0.5 ? 1 : 0;
    put(sprite[`bird${flap}`], cx + Math.cos(a) * r, 9 + (i % 3) * 2.2, cz + Math.sin(a) * r, 1, 0, Math.sin(a) > 0 ? -1 : 1, 0.9, 0, -4);
  }
}
