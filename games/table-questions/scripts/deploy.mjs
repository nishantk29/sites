import { spawnSync } from 'node:child_process';

const test = spawnSync(process.execPath, ['--test', 'test/engine.test.js', 'test/room.test.js', 'test/offline.test.js', 'test/shape.test.js', 'test/design.test.js'], { stdio: 'inherit' });
if (test.status !== 0) {
  console.error('Deploy blocked: tests failed.');
  process.exit(test.status || 1);
}

if (!process.env.CLOUDFLARE_API_TOKEN) {
  console.error('Deploy blocked: CLOUDFLARE_API_TOKEN is not set.');
  process.exit(1);
}

const deploy = spawnSync('npx', ['wrangler', 'deploy'], { stdio: 'inherit' });
process.exit(deploy.status ?? 1);
