// Builds the embedded worker (every file of public/ inlined as base64) and the upload function file for games-home.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const MIME = { '.js': 'text/javascript', '.txt': 'text/plain', '.woff2': 'font/woff2', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.html': 'text/html', '.webmanifest': 'application/manifest+json', '.css': 'text/css' };

export function listFiles(pub = 'public') {
  const out = [];
  (function walk(d) {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const f = path.join(d, e.name);
      if (e.isDirectory()) walk(f);
      else if (!e.name.startsWith('.') && e.name !== '_headers' && e.name !== '_redirects') out.push('/' + path.relative(pub, f).split(path.sep).join('/'));
    }
  })(pub);
  return out.sort();
}

// Security headers on every page and file (src/worker.js sends the same set). frame-ancestors 'none': nothing frames the hub.
export const SECURITY_HEADERS = {
  'strict-transport-security': 'max-age=31536000',
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'content-security-policy': "frame-ancestors 'none'",
};

// Same behaviour as src/worker.js: games.hatethespurs.com 301s to the hub; an unknown path answers /404.html with status 404; a throw answers /error.html with status 500.
// Found files carry a content-hash ETag; a matching If-None-Match answers 304 with no body. CSS and JS revalidate on every load (a deploy's markup, CSS and JS must arrive together). Fonts and icons keep the
// 5 minute cache (their names are not content-versioned, so they are never "immutable"); the ETag makes the recheck cheap.
export function workerCode(pub = 'public') {
  const F = {};
  for (const rel of listFiles(pub)) {
    const type = MIME[path.extname(rel)];
    if (!type) throw new Error('no content type for ' + rel);
    const bytes = fs.readFileSync(path.join(pub, rel));
    F[rel] = [type, bytes.toString('base64'), '"' + crypto.createHash('sha256').update(bytes).digest('hex').slice(0, 16) + '"'];
  }
  return 'const F=' + JSON.stringify(F) + ';\n'
    + 'const SEC=' + JSON.stringify(SECURITY_HEADERS) + ';\n'
    + `const fresh=(req,tag)=>{const m=req.headers.get('if-none-match');return !!m&&m.split(',').some(t=>{t=t.trim();return t==='*'||t.replace(/^W\\//,'')===tag})};\n`
    + `const send=(req,p,f,status)=>{const h={...SEC,'content-type':f[0]+(f[0].startsWith('text')||f[0].includes('javascript')?'; charset=utf-8':''),'cache-control':(status!==200||p.endsWith('.html')||p==='/sw.js'||p.endsWith('.webmanifest')||/\\.(css|js|mjs)$/.test(p))?'no-cache':'public, max-age=300'};if(status===200){h.etag=f[2];if(fresh(req,f[2]))return new Response(null,{status:304,headers:h})}const b=Uint8Array.from(atob(f[1]),c=>c.charCodeAt(0));return new Response(b,{status,headers:h})};\n`
    + `export default{async fetch(req){try{const u=new URL(req.url);if(u.hostname==='games.hatethespurs.com')return Response.redirect('https://gamenight.hatethespurs.com'+u.pathname+u.search,301);let p=u.pathname;if(p.endsWith('/'))p+='index.html';const f=F[p];if(!f)return send(req,'/404.html',F['/404.html'],404);return send(req,p,f,200)}catch(e){try{return send(req,'/error.html',F['/error.html'],500)}catch(_){return new Response('Something went wrong',{status:500,headers:SEC})}}}}`;
}

// Identical in shape to deploy-game-night-home-3.js: one async function, the worker as a string, PUT to games-home, then the subdomain POST.
// workersDev is { enabled, previews_enabled } from workersDevConfig(): posted exactly, never defaulted to on.
export function deployFunction(code, compat, workersDev) {
  if (!workersDev || typeof workersDev.enabled !== 'boolean' || typeof workersDev.previews_enabled !== 'boolean') throw new Error('deployFunction needs workersDev { enabled, previews_enabled } from workersDevConfig()');
  const sub = JSON.stringify({ enabled: workersDev.enabled, previews_enabled: workersDev.previews_enabled });
  return 'async () => { const code = ' + JSON.stringify(code) + "; const meta={main_module:'worker.js',compatibility_date:'" + compat + "'}; const b='F'+Date.now(); const body=['--'+b,'Content-Disposition: form-data; name=\"metadata\"','Content-Type: application/json','',JSON.stringify(meta),'--'+b,'Content-Disposition: form-data; name=\"worker.js\"; filename=\"worker.js\"','Content-Type: application/javascript+module','',code,'--'+b+'--'].join('\\r\\n'); const r=await cloudflare.request({method:'PUT',path:`/accounts/${accountId}/workers/scripts/games-home`,body,contentType:'multipart/form-data; boundary='+b,rawBody:true}); const s=await cloudflare.request({method:'POST',path:`/accounts/${accountId}/workers/scripts/games-home/subdomain`,body:" + sub + "}); return [r.success,s.success,r.result&&r.result.etag]; }";
}

// The workers.dev route and preview URLs as wrangler.jsonc declares them ("workers_dev", "preview_urls"); both must be set.
export function workersDevConfig(cfg) {
  for (const k of ['workers_dev', 'preview_urls']) if (typeof cfg[k] !== 'boolean') throw new Error(`wrangler.jsonc must set "${k}" to true or false (match the live worker); the deploy never guesses it`);
  return { enabled: cfg.workers_dev, previews_enabled: cfg.preview_urls };
}

export function wranglerConfig(file = 'wrangler.jsonc') { return JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\s*\/\/.*$/gm, '')); }
