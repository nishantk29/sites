// Read-only: pulls titles for the car and tool brands from the Internet Archive, runs them through the cleaner, and prints
// 50 random ones that pass, so a person can judge them. Touches no database.
import { BRANDS } from './brands.mjs';
import { items } from './adapters/internet-archive.mjs';
import { clean } from './clean.mjs';

const GROUPS = { cars: ['Vehicle'], tools: ['Power Tool', 'Lawn Mower'] };
const names = {
  cars: ['Toyota', 'Honda', 'Ford', 'Chevrolet', 'Nissan', 'BMW', 'Mercedes-Benz', 'Volkswagen', 'Hyundai', 'Kia', 'Mazda', 'Subaru', 'Jeep', 'Dodge', 'Chrysler', 'Volvo', 'Audi', 'Lexus', 'Acura', 'Suzuki', 'Kawasaki', 'Harley-Davidson', 'Buick', 'Cadillac', 'GMC', 'Pontiac', 'Mitsubishi', 'Porsche', 'Fiat', 'Ducati', 'Triumph'],
  tools: ['DeWalt', 'Makita', 'Milwaukee', 'Ryobi', 'Craftsman', 'Husqvarna', 'Stihl', 'Toro', 'John Deere', 'Troy-Bilt', 'Skil', 'Porter-Cable', 'Ridgid', 'Poulan', 'Briggs & Stratton', 'Kubota', 'Snapper', 'Cub Cadet'],
};
let seed = 11; const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32;

for (const [group, types] of Object.entries(GROUPS)) {
  const pool = []; let seen = 0; const per = {};
  for (const n of names[group]) {
    const brand = BRANDS.find((b) => b.name === n);
    if (!brand) continue;
    let got = 0;
    for await (const raw of items(brand, { limit: 1500 })) {
      seen += 1;
      const c = clean(raw);
      if (c && types.includes(c.type)) { pool.push({ raw, c }); got += 1; }
    }
    per[n] = got;
  }
  console.log(`\n== ${group}: read ${seen} titles, ${pool.length} pass the cleaner`);
  console.log('passing per brand:', Object.entries(per).map(([k, v]) => `${k} ${v}`).join(', '));
  pool.sort(() => rnd() - 0.5);
  for (const { raw, c } of pool.slice(0, 50)) console.log(`  ${String(raw.title).slice(0, 70).padEnd(70)} => ${c.brand} | ${c.model} | ${c.device} | ${c.kind}`);
}
