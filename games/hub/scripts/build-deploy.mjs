// usage: node scripts/build-deploy.mjs <outFile>
// Writes the Cloudflare-API deploy function file for the games-home worker (every file of public/ embedded). No bindings, no migrations, no tokens.
import fs from 'node:fs';
import { workerCode, deployFunction, wranglerConfig, workersDevConfig } from './embed.mjs';
import { stampAssets } from '../../../scripts/stamp-assets.mjs';
import { runGate } from './test-gate.mjs';

const out = process.argv[2];
if (!out) { console.error('usage: node scripts/build-deploy.mjs <outFile>'); process.exit(1); }
// The test gate runs before anything is written, and there is no flag to skip it: a red suite never produces a deploy file.
const gate = await runGate({ cwd: process.cwd(), files: 'test/*.test.js' });
if (!gate.ok) {
  console.error(`Deploy file NOT written: ${gate.fail} test(s) failed`); process.exit(1);
}
// The service-worker version is stamped at build time (fail closed: no placeholder, no deploy file). The file embeds the stamped copy.
try { stampAssets(process.cwd()); } catch (e) { console.error('DEPLOY BLOCKED: ' + e.message); process.exit(1); }
const cfg = wranglerConfig();
if (cfg.name !== 'games-home') { console.error('wrangler.jsonc name must be games-home'); process.exit(1); }
const workersDev = workersDevConfig(cfg);
const fn = deployFunction(workerCode('dist/public'), cfg.compatibility_date, workersDev);
try { fs.writeFileSync(out, fn); } catch (e) { fs.rmSync(out, { force: true }); throw e; } // never leave a half-written deploy file
console.log(out, fn.length, 'worker=' + cfg.name, 'workers.dev=' + JSON.stringify(workersDev));
