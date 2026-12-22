#!/usr/bin/env node
// Deep seeded playthroughs across every game with an engine (packages/playthrough).
//   npm run playthrough                       50 games each (what each game's `npm test` plays)
//   npm run playthrough -- --games=500        a deep run
//   npm run playthrough -- --game=hearts      one game
//   npm run playthrough -- --game=hearts --seed=hearts-17   replay one seed exactly
// Runs the games one after another (the machine is often busy) and prints the time each took.
import { readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { runPlaythroughs } from '../packages/playthrough/index.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = Object.fromEntries(process.argv.slice(2).map((a) => a.replace(/^--/, '').split('=')).map(([k, v]) => [k, v ?? true]));
const games = args.games ? Number(args.games) : undefined;
const only = args.game ? String(args.game).split(',') : null;

const adapters = [];
for (const app of readdirSync(join(root, 'games')).sort()) {
  const dir = join(root, 'games', app, 'test');
  if (!existsSync(dir)) continue;
  for (const file of readdirSync(dir).filter((f) => /^playthrough.*\.adapter\.js$/.test(f)).sort()) {
    if (!only || only.includes(app)) adapters.push({ app, file: join(dir, file) });
  }
}
if (!adapters.length) { console.error('No playthrough adapters matched.'); process.exit(1); }

let failed = 0;
for (const { app, file } of adapters) {
  const mod = await import(pathToFileURL(file).href);
  const list = Array.isArray(mod.default) ? mod.default : [mod.default];
  for (const adapter of list) {
    const started = Date.now();
    try {
      const out = runPlaythroughs(adapter, { games, seed: args.seed });
      console.log(`ok    ${adapter.name.padEnd(22)} ${String(out.games).padStart(4)} games ${String(out.steps).padStart(8)} moves ${((Date.now() - started) / 1000).toFixed(1).padStart(6)} s`);
    } catch (e) {
      failed += 1;
      console.log(`FAIL  ${adapter.name.padEnd(22)} ${((Date.now() - started) / 1000).toFixed(1)} s (${app})\n  ${e.message.replace(/\n/g, '\n  ')}`);
      if (e.cause?.stack) console.log(`  cause: ${e.cause.stack.split('\n').slice(0, 5).join('\n    ')}`);
    }
  }
}
process.exit(failed ? 1 : 0);
