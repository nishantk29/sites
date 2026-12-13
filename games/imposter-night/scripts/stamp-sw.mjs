// Retired: the service-worker version is stamped at build time (scripts/stamp-assets.mjs, run by wrangler), never committed.
console.error('Nothing to stamp by hand: keep const VERSION = \'dev\'; in public/sw.js. See docs/deploying.md, "Service-worker stamps".');
process.exit(1);
