// PATH: live times from the unofficial ridepath.json (no published terms; may change or vanish),
// else scheduled times from the static GTFS timetable. Every result says which one it is.
const DIR_LABEL = { ToNY: 'To New York', ToNJ: 'To New Jersey' };

/**
 * Parse ridepath.json into per-station groups.
 * @param {any} json
 * @param {number} now epoch seconds
 * @returns {Record<string, { updated: number, groups: Array<{ route: string, color: string, dir: string, dirLabel: string, headsign: string, times: number[] }> }>}
 */
export function parseRidepath(json, now) {
  if (!json || !Array.isArray(json.results)) throw new Error('ridepath: unexpected shape');
  const out = {};
  for (const r of json.results) {
    const code = r && r.consideredStation;
    if (!code) continue;
    let updated = 0;
    const groups = new Map();
    for (const d of r.destinations || []) {
      for (const m of d.messages || []) {
        const secs = Number(m.secondsToArrival);
        if (!Number.isFinite(secs) || secs < 0) continue;
        const u = Date.parse(m.lastUpdated);
        if (Number.isFinite(u)) updated = Math.max(updated, Math.floor(u / 1000));
        // secondsToArrival is relative to lastUpdated; age it to `now`.
        const age = Number.isFinite(u) ? Math.max(0, now - Math.floor(u / 1000)) : 0;
        const left = Math.max(0, secs - age);
        const color = String(m.lineColor || '').split(',')[0].toUpperCase();
        const key = `${d.label}|${m.headSign}|${color}`;
        if (!groups.has(key)) groups.set(key, { route: 'PATH', color, dir: d.label, dirLabel: DIR_LABEL[d.label] || d.label, headsign: m.headSign, times: [] });
        groups.get(key).times.push(left);
      }
    }
    const list = [...groups.values()];
    for (const g of list) g.times = g.times.sort((a, b) => a - b).slice(0, 3);
    list.sort((a, b) => a.dir.localeCompare(b.dir) || a.times[0] - b.times[0]);
    out[code] = { updated, groups: list };
  }
  return out;
}

const DAY_OF_WEEK = { Mon: 'weekday', Tue: 'weekday', Wed: 'weekday', Thu: 'weekday', Fri: 'weekday', Sat: 'saturday', Sun: 'sunday' };
const PREV_DAY = { Mon: 'sunday', Tue: 'weekday', Wed: 'weekday', Thu: 'weekday', Fri: 'weekday', Sat: 'weekday', Sun: 'saturday' };

/** New York wall-clock parts for an epoch second (no Temporal dependency). */
export function nyClock(epochS) {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', weekday: 'short', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' })
    .formatToParts(new Date(epochS * 1000));
  const get = (t) => parts.find((p) => p.type === t)?.value;
  return { weekday: get('weekday'), minutes: Number(get('hour')) * 60 + Number(get('minute')), seconds: Number(get('second')) };
}

/**
 * Scheduled departures from the static timetable.
 * @param {{ days: Record<string, Array<[number, string, string, string]>> }} file per-station schedule
 * @param {number} now epoch seconds
 */
export function scheduledPath(file, now, horizonMin = 60) {
  const { weekday, minutes, seconds } = nyClock(now);
  const nowMin = minutes + seconds / 60;
  const candidates = [];
  // Service after midnight belongs to the previous service day (GTFS times > 24:00).
  for (const [day, offset] of [[PREV_DAY[weekday], 24 * 60], [DAY_OF_WEEK[weekday], 0]]) {
    for (const [m, headsign, color, dir] of file.days?.[day] || []) {
      const delta = m - offset - nowMin;
      if (delta >= 0 && delta <= horizonMin) candidates.push({ secs: Math.round(delta * 60), headsign, color, dir });
    }
  }
  const groups = new Map();
  for (const c of candidates.sort((a, b) => a.secs - b.secs)) {
    const key = `${c.dir}|${c.headsign}|${c.color}`;
    if (!groups.has(key)) groups.set(key, { route: 'PATH', color: c.color, dir: c.dir, dirLabel: DIR_LABEL[c.dir] || c.dir, headsign: c.headsign, times: [] });
    const g = groups.get(key);
    if (g.times.length < 3 && !g.times.includes(c.secs)) g.times.push(c.secs);
  }
  return [...groups.values()].sort((a, b) => a.dir.localeCompare(b.dir) || a.times[0] - b.times[0]);
}
