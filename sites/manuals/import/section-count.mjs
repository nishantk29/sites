// Read-only: what the Internet Archive's manuals collection holds for sections the library is thin in. Prints a count,
// a sample of titles and whether each sampled item really has a document file. Touches no database.
const AGENT = 'manuals-import/1.0 (+https://manuals.hatethespurs.com)';
const OTHER_LANGUAGES = 'ger OR fre OR ita OR spa OR dut OR por OR rus OR jpn OR chi';
const SECTIONS = {
  cars: ['Toyota', 'Honda', 'Ford', 'Chevrolet', 'Nissan', 'BMW', 'Mercedes-Benz', 'Volkswagen', 'Hyundai', 'Kia', 'Mazda', 'Subaru', 'Jeep', 'Dodge', 'Chrysler', 'Volvo', 'Audi', 'Lexus', 'Acura', 'Tesla', 'Suzuki', 'Kawasaki', 'Harley-Davidson', 'Yamaha motorcycle', 'Buick', 'Cadillac', 'GMC', 'Pontiac', 'Saturn', 'Mitsubishi', 'Land Rover', 'Porsche', 'Mini Cooper', 'Fiat', 'Peugeot', 'Renault'],
  tools: ['DeWalt', 'Makita', 'Milwaukee', 'Bosch', 'Ryobi', 'Craftsman', 'Husqvarna', 'Stihl', 'Toro', 'John Deere', 'Troy-Bilt', 'Black & Decker', 'Skil', 'Porter-Cable', 'Hitachi', 'Ridgid', 'Echo', 'Poulan', 'Briggs & Stratton', 'Kubota', 'Snapper', 'Cub Cadet', 'Kohler'],
  networking: ['Netgear', 'Linksys', 'D-Link', 'TP-Link', 'Cisco', 'Ubiquiti', 'Asus router', 'Belkin', 'Zyxel', 'Arris', 'Motorola modem', 'Actiontec', 'Synology', 'MikroTik', 'Juniper', 'Aruba', 'Netgear'],
  dj: ['Pioneer DJ', 'Numark', 'Denon DJ', 'Akai', 'Behringer', 'Native Instruments', 'Technics', 'Roland', 'Korg', 'Reloop', 'Gemini', 'Stanton', 'Rane', 'Allen & Heath', 'Shure', 'Yamaha mixer', 'Mackie'],
  smarthome: ['Nest', 'Ring', 'Philips Hue', 'Ecobee', 'SmartThings', 'Z-Wave', 'Zigbee', 'Sonos', 'Alexa', 'Wyze', 'Arlo', 'August lock', 'Schlage', 'Kwikset', 'Honeywell thermostat', 'Lutron', 'Insteon', 'Control4', 'Vivint', 'ADT'],
  furniture: ['IKEA', 'Ashley', 'Herman Miller', 'La-Z-Boy', 'Steelcase', 'Sauder', 'Bush Furniture', 'Lifetime', 'Costco', 'Wayfair', 'Whittier', 'Bestar', 'Dorel', 'Cosco', 'Graco', 'Pottery Barn', 'West Elm', 'Crate & Barrel'],
};
const SKIP_TITLE = /haynes|chilton|workshop|clymer|bentley|motor manual|repair manual|shop manual/i;

const q = (names) => `collection:manuals AND mediatype:texts AND title:(${names.map((n) => `"${n}"`).join(' OR ')}) AND -subject:manualzilla AND -language:(${OTHER_LANGUAGES})`;
const search = async (names, rows, extra = []) => {
  const p = new URLSearchParams([['q', q(names)], ['fl[]', 'identifier'], ['fl[]', 'title'], ['fl[]', 'downloads'], ['sort[]', 'downloads desc'], ['rows', String(rows)], ['output', 'json'], ...extra]);
  const r = await fetch(`https://archive.org/advancedsearch.php?${p}`, { headers: { 'user-agent': AGENT } });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return (await r.json()).response;
};
const real = async (id) => {
  try {
    const m = await (await fetch(`https://archive.org/metadata/${encodeURIComponent(id)}`, { headers: { 'user-agent': AGENT } })).json();
    return (m.files ?? []).some((f) => /\.pdf$/i.test(f.name)) ? 'pdf' : (m.files ?? []).length ? 'files, no pdf' : 'empty';
  } catch { return 'error'; }
};

for (const [section, names] of Object.entries(SECTIONS)) {
  const head = await search([...new Set(names)], 1000);
  const docs = head.docs;
  const skipped = docs.filter((d) => SKIP_TITLE.test(d.title ?? ''));
  const kept = docs.filter((d) => !SKIP_TITLE.test(d.title ?? ''));
  console.log(`\n== ${section}: ${head.numFound} items match; of the top ${docs.length}, ${skipped.length} look like workshop or publisher manuals (skipped), ${kept.length} kept`);
  const sample = kept.slice(0, 20);
  const checks = await Promise.all(sample.map((d) => real(d.identifier)));
  sample.forEach((d, i) => console.log(`  ${checks[i].padEnd(13)} ${String(d.downloads).padStart(7)}  ${String(d.title).slice(0, 80)}  [${d.identifier}]`));
  console.log(`  skipped samples: ${skipped.slice(0, 5).map((d) => String(d.title).slice(0, 50)).join(' | ')}`);
}
