// Builds the embedded worker (every file of public/ inlined as base64) and the upload function file for games-home.
import fs from 'node:fs';
import path from 'node:path';

const MIME = { '.js': 'text/javascript', '.txt': 'text/plain', '.woff2': 'font/woff2', '.png': 'image/png', '.svg': 'image/svg+xml', '.html': 'text/html', '.webmanifest': 'application/manifest+json', '.css': 'text/css' };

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

// Same behaviour as src/worker.js: games.hatethespurs.com 301s to the hub; an unknown path answers /404.html with status 404; a throw answers /error.html with status 500.
export function workerCode(pub = 'public') {
  const F = {};
  for (const rel of listFiles(pub)) {
    const type = MIME[path.extname(rel)];
    if (!type) throw new Error('no content type for ' + rel);
    F[rel] = [type, fs.readFileSync(path.join(pub, rel)).toString('base64')];
  }
  return 'const F=' + JSON.stringify(F) + ';\n'
    + `const send=(p,f,status)=>{const b=Uint8Array.from(atob(f[1]),c=>c.charCodeAt(0));return new Response(b,{status,headers:{'content-type':f[0]+(f[0].startsWith('text')||f[0].includes('javascript')?'; charset=utf-8':''),'cache-control':(status!==200||p.endsWith('.html')||p==='/sw.js'||p.endsWith('.webmanifest'))?'no-cache':'public, max-age=300','x-content-type-options':'nosniff'}})};\n`
    + `export default{async fetch(req){try{const u=new URL(req.url);if(u.hostname==='games.hatethespurs.com')return Response.redirect('https://gamenight.hatethespurs.com'+u.pathname+u.search,301);let p=u.pathname;if(p.endsWith('/'))p+='index.html';const f=F[p];if(!f)return send('/404.html',F['/404.html'],404);return send(p,f,200)}catch(e){try{return send('/error.html',F['/error.html'],500)}catch(_){return new Response('Something went wrong',{status:500})}}}}`;
}

// Identical in shape to deploy-game-night-home-3.js: one async function, the worker as a string, PUT to games-home, then the subdomain POST.
export function deployFunction(code, compat) {
  return 'async () => { const code = ' + JSON.stringify(code) + "; const meta={main_module:'worker.js',compatibility_date:'" + compat + "'}; const b='F'+Date.now(); const body=['--'+b,'Content-Disposition: form-data; name=\"metadata\"','Content-Type: application/json','',JSON.stringify(meta),'--'+b,'Content-Disposition: form-data; name=\"worker.js\"; filename=\"worker.js\"','Content-Type: application/javascript+module','',code,'--'+b+'--'].join('\\r\\n'); const r=await cloudflare.request({method:'PUT',path:`/accounts/${accountId}/workers/scripts/games-home`,body,contentType:'multipart/form-data; boundary='+b,rawBody:true}); const s=await cloudflare.request({method:'POST',path:`/accounts/${accountId}/workers/scripts/games-home/subdomain`,body:{enabled:true}}); return [r.success,s.success,r.result&&r.result.etag]; }";
}

export function wranglerConfig(file = 'wrangler.jsonc') { return JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\s*\/\/.*$/gm, '')); }
