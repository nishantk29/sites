"""Turns render.mjs's drawings into what the front page loads: python3 finish.py <the folder render.mjs wrote>
Writes public/img/town/*.webp and public/js/town-points.js. The lit pictures keep only what differs from the plain ones."""
import json, sys
from pathlib import Path
import numpy as np
from PIL import Image

src, public = Path(sys.argv[1]), Path(__file__).resolve().parents[3] / 'public'
out = public / 'img/town'
out.mkdir(parents=True, exist_ok=True)
points = {}
for name in ['tall', 'wide']:
    plain, lit = (Image.open(src / f'{name}{end}.png').convert('RGBA') for end in ['', '-lit'])
    plain.save(out / f'{name}.webp', quality=84, alpha_quality=80, method=6)
    a, b = np.asarray(plain).astype(np.int16), np.asarray(lit).astype(np.int16)
    gap = np.abs(a - b)[..., :3].max(axis=2)
    only = b.copy()
    only[..., 3] = np.clip((gap - 3) * 24, 0, 255) * b[..., 3] // 255
    Image.fromarray(only.astype(np.uint8)).save(out / f'{name}-lit.webp', quality=84, alpha_quality=80, method=6)
    p = json.loads((src / f'{name}.json').read_text())
    points[name] = {k: p[k] for k in ['size', 'span', 'line', 'stops', 'hubs', 'lit', 'floods']}
for name in ['rotor', 'make', 'move', 'keep', 'pay', 'run']:
    Image.open(src / f'{name}.png').convert('RGBA').save(out / f'{name}.webp', quality=84, alpha_quality=80, method=6)
for name in ['make', 'up', 'carry', 'down', 'deliver', 'use']:  # the path page's six stops
    Image.open(src / f'stop-{name}.png').convert('RGBA').save(out / f'stop-{name}.webp', quality=82, alpha_quality=80, method=6)
(public / 'js/town-points.js').write_text(
    '// Where things are in the front page\'s picture, in hundredths of its width and height. Written by tools/web/front/finish.py.\n'
    f'export default {json.dumps(points, separators=(",", ":"))};\n')
