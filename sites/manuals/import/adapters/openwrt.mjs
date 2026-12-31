// OpenWrt Table of Hardware (CC BY-SA 4.0: credit OpenWrt, keep these rows in their own file). The counting run only
// prints the shape and how many entries carry a manual-looking field, so the loader is written against real data.
export async function fetchToh(fetchFn = fetch) {
  const res = await fetchFn('https://openwrt.org/toh.json', { headers: { 'user-agent': 'manuals.hatethespurs.com library loader' } });
  if (!res.ok) throw new Error(`OpenWrt answered ${res.status}`);
  return res.json();
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const toh = await fetchToh();
  const cols = toh.columns ?? Object.keys(toh);
  const entries = toh.entries ?? toh;
  console.log('top level:', Array.isArray(toh) ? `array of ${toh.length}` : Object.keys(toh).join(', '));
  console.log('columns:', JSON.stringify(cols).slice(0, 700));
  console.log('entries:', entries.length, 'first:', JSON.stringify(entries[0]).slice(0, 600));
  const text = JSON.stringify(entries);
  console.log('mentions manual:', (text.match(/manual/gi) ?? []).length, 'pdf links:', (text.match(/\.pdf/gi) ?? []).length);
}
