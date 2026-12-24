// The map (public/map-view.js) loads MapLibre from our own assets and OpenFreeMap tiles, styles, fonts and sprites from one host.
// Directions look up a typed address at NYC Planning Labs' GeoSearch (public/directions.js); that is the only place typed text goes.
// Its tile worker is a same-origin module (vendor/maplibre-gl/maplibre-gl-worker.mjs), so no blob: and no 'unsafe-eval' are needed.
// Pinned by test/unit/headers.test.js.
export const CSP = [
  "frame-ancestors 'none'",
  "worker-src 'self'",
  "child-src 'self'",
  "connect-src 'self' https://tiles.openfreemap.org https://geosearch.planninglabs.nyc",
  "img-src 'self' data: https://tiles.openfreemap.org",
].join('; ');

