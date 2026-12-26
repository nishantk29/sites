// Starts one app with `wrangler dev --local` for the browser checks. On CI runners the server sometimes never answers
// (three times on 2026-12-26, each costing a whole re-run), so a start that fails is tried once more on fresh ports,
// and what wrangler printed is shown so the cause can be found. The checks themselves are not retried.
import net from 'node:net';
import { spawn } from 'node:child_process';

const freePort = () => new Promise((r) => { const s = net.createServer().listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => r(port)); }); });
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

async function launchWrangler(cwd) {
  const port = await freePort();
  const child = spawn('npx', ['wrangler', 'dev', '--local', '--ip', '127.0.0.1', '--port', String(port), '--inspector-port', String(await freePort())], { cwd, stdio: ['ignore', 'pipe', 'pipe'], detached: true });
  let said = '';
  let exited = false;
  for (const stream of [child.stdout, child.stderr]) stream.on('data', (d) => { said = (said + d).slice(-3000); });
  child.on('exit', () => { exited = true; });
  const stop = () => { try { process.kill(-child.pid); } catch {} };
  return { base: `http://127.0.0.1:${port}`, stop, exited: () => exited, said: () => said };
}

export async function startApp(cwd, { launch = launchWrangler, ping = (base) => fetch(`${base}/`), tries = 2, waits = 160, gap = 500 } = {}) {
  for (let attempt = 1; attempt <= tries; attempt++) {
    const server = await launch(cwd);
    for (let i = 0; i < waits && !server.exited(); i++) {
      try { await ping(server.base); return { base: server.base, stop: server.stop }; } catch { await pause(gap); }
    }
    server.stop();
    console.log(`wrangler dev did not start (try ${attempt} of ${tries}). It printed:\n${server.said() || '(nothing)'}`);
  }
  throw new Error(`wrangler dev did not start in ${tries} tries`);
}
