// Feed catalogue. MTA feeds need no API key (api.mta.info: "Accounts and API keys are no longer
// required to access these feeds"). PATH has no official GTFS-realtime feed; ridepath.json is the
// unofficial JSON behind panynj.gov's PATH page, so the app falls back to the static timetable.
export const MTA_BASE = 'https://api-endpoint.mta.info/Dataservice/mtagtfsfeeds/';

/** feed key -> upstream URL */
export const FEEDS = {
  '1234567': `${MTA_BASE}nyct%2Fgtfs`,
  ace: `${MTA_BASE}nyct%2Fgtfs-ace`,
  bdfm: `${MTA_BASE}nyct%2Fgtfs-bdfm`,
  g: `${MTA_BASE}nyct%2Fgtfs-g`,
  jz: `${MTA_BASE}nyct%2Fgtfs-jz`,
  nqrw: `${MTA_BASE}nyct%2Fgtfs-nqrw`,
  l: `${MTA_BASE}nyct%2Fgtfs-l`,
  si: `${MTA_BASE}nyct%2Fgtfs-si`,
  lirr: `${MTA_BASE}lirr%2Fgtfs-lirr`,
  path: 'https://www.panynj.gov/bin/portauthority/ridepath.json',
};

/** The subway feeds, for the live map of every train. */
export const SUBWAY_FEEDS = ['1234567', 'ace', 'bdfm', 'g', 'jz', 'l', 'nqrw', 'si'];

export const ALERT_FEEDS = {
  subway: `${MTA_BASE}camsys%2Fsubway-alerts.json`,
  lirr: `${MTA_BASE}camsys%2Flirr-alerts.json`,
};

/** Subway route_id -> feed key (checked against the live feeds on 2026-11-19). */
export const SUBWAY_ROUTE_FEED = {
  1: '1234567', 2: '1234567', 3: '1234567', 4: '1234567', 5: '1234567', 6: '1234567', '6X': '1234567',
  7: '1234567', '7X': '1234567', GS: '1234567',
  A: 'ace', C: 'ace', E: 'ace', H: 'ace',
  B: 'bdfm', D: 'bdfm', F: 'bdfm', FX: 'bdfm', M: 'bdfm', FS: 'bdfm',
  G: 'g', J: 'jz', Z: 'jz', N: 'nqrw', Q: 'nqrw', R: 'nqrw', W: 'nqrw', L: 'l', SI: 'si',
};
