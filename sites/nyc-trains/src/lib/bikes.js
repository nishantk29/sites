// Bike share docks from the system's public GBFS feed -> small, cacheable JSON. Pure: no I/O, no clock.
// The two GBFS files are about 1 MB each; the map needs a few numbers per dock, so the Worker keeps the dock list
// (names and places, changes rarely) apart from the counts (change every minute) and sends both compact.
// Data licence: https://citibikenyc.com/data-sharing-policy (no stand-alone redistribution, no use of the brand's
// marks, no implied endorsement), so the page calls it "bike share" and credits the operator's data in words.
export const GBFS = {
  info: 'https://gbfs.lyft.com/gbfs/2.3/bkn/en/station_information.json',
  status: 'https://gbfs.lyft.com/gbfs/2.3/bkn/en/station_status.json',
  // discovery file, as linked from the operator's system data page (checked 2026-12-21)
  discovery: 'https://gbfs.citibikenyc.com/gbfs/2.3/gbfs.json',
};

const r5 = (x) => Math.round(x * 1e5) / 1e5;

/**
 * station_information.json -> { v, ids (feed ids, server side only), docks: [[id, name, lon, lat, capacity]] }.
 * id is the dock's short number (what riders see on the kiosk), falling back to the feed id.
 */
export function compactInfo(json) {
  const list = (json?.data?.stations || []).filter((s) => Number.isFinite(s.lat) && Number.isFinite(s.lon) && s.name);
  list.sort((a, b) => String(a.short_name || a.station_id).localeCompare(String(b.short_name || b.station_id)));
  const docks = list.map((s) => [String(s.short_name || s.station_id), s.name, r5(s.lon), r5(s.lat), s.capacity || 0]);
  // The version is the list's content, not the feed's last_updated (which ticks every minute with nothing changed),
  // so a phone re-downloads the dock list only when a dock really moves, opens or closes.
  return { v: hash(JSON.stringify(docks)), ids: list.map((s) => s.station_id), docks };
}

/** FNV-1a, 32 bit. */
export function hash(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h;
}

/**
 * station_status.json, aligned to a compactInfo -> { ts, v, s: [bikes, ebikes, freeDocks, open, ...] } (4 numbers per
 * dock, in the dock list's order). open is 0 when the dock is not installed or not renting; a dock missing from the
 * status file reads 0, 0, 0, 0.
 */
export function compactStatus(json, info) {
  const by = new Map((json?.data?.stations || []).map((s) => [s.station_id, s]));
  const s = [];
  for (const id of info.ids) {
    const x = by.get(id);
    if (!x) { s.push(0, 0, 0, 0); continue; }
    const e = x.num_ebikes_available || 0;
    s.push(Math.max(0, (x.num_bikes_available || 0) - e), e, x.num_docks_available || 0, x.is_installed && x.is_renting ? 1 : 0);
  }
  return { ts: Number(json?.last_updated) || 0, v: info.v, s };
}
