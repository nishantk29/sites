// node tools/names.mjs: cuts each site's typeface down to the letters of its own name, so the homepage can set every name in
// its site's lettering for a few KB. Run it after a site changes its name or typeface (the tests say when).
// Needs Python with fonttools and brotli (pip install fonttools brotli).
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadSites, NAMES } from '../scripts/cards.mjs';

const dir = fileURLToPath(new URL('../public/fonts/names/', import.meta.url));
fs.rmSync(dir, { recursive: true, force: true });
fs.mkdirSync(dir, { recursive: true });
const stamps = {};
for (const s of loadSites().filter((x) => x.font?.file)) {
  const file = path.join(dir, `${s.host}.woff2`), whole = `${file}.tmp`;
  execFileSync('python3', ['-m', 'fontTools.subset', s.font.file, `--text=${s.name}`, '--flavor=woff2', '--layout-features=kern,liga', `--output-file=${whole}`]);
  // a variable font keeps only the one weight the name uses
  const variable = execFileSync('python3', ['-c', 'import sys;from fontTools.ttLib import TTFont;f=TTFont(sys.argv[1]);print(any(a.axisTag=="wght" for a in f["fvar"].axes) if "fvar" in f else False)', whole], { encoding: 'utf8' }).trim() === 'True';
  if (variable) execFileSync('python3', ['-m', 'fontTools.varLib.instancer', whole, `wght=${s.font.weight}`, '-o', file], { stdio: 'ignore' });
  else fs.renameSync(whole, file);
  fs.rmSync(whole, { force: true });
  stamps[s.host] = s.font.stamp;
  console.log(s.name, fs.statSync(file).size, 'bytes');
}
fs.writeFileSync(NAMES, `${JSON.stringify(stamps, null, 2)}\n`);
