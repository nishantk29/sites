// usage: node scripts/build-deploy.mjs <outFile>
// Writes the Cloudflare-API deploy function file for the games-home worker (every file of public/ embedded). No bindings, no migrations, no tokens.
import fs from 'node:fs';
import { workerCode, deployFunction, wranglerConfig, workersDevConfig } from './embed.mjs';
import { computeVersion, swVersion, FIX_HINT } from './sw-version.mjs';
import { runGate } from './test-gate.mjs';

const out = process.argv[2];
if (!out) { console.error('usage: node scripts/build-deploy.mjs <outFile>'); process.exit(1); }
// The test gate runs before anything is written, and there is no flag to skip it: a red suite never produces a deploy file.
const gate = await runGate({ cwd: process.cwd(), files: 'test/*.test.js' });
if (!gate.ok) {
  console.error(`Deploy file NOT written: ${gate.fail} test(s) failed`); process.exit(1);
}
if (swVersion() !== computeVersion()) { console.error('public/sw.js VERSION is stale (public/ changed since make-pwa); installed PWAs would keep old files.\n' + FIX_HINT); process.exit(1); }
const cfg = wranglerConfig();
if (cfg.name !== 'games-home') { console.error('wrangler.jsonc name must be games-home'); process.exit(1); }
const workersDev = workersDevConfig(cfg);
const fn = deployFunction(workerCode(), cfg.compatibility_date, workersDev);
try { fs.writeFileSync(out, fn); } catch (e) { fs.rmSync(out, { force: true }); throw e; } // never leave a half-written deploy file
console.log(out, fn.length, 'worker=' + cfg.name, 'workers.dev=' + JSON.stringify(workersDev));
