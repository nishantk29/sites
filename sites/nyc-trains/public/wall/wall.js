// A station's name on a wall of glazed tile. The tiles never move: a train's headlights cross them, each tile
// catches the light at its own tilt, and the train itself is a run of changing tile colours.
// One buffer and one draw call; nothing is drawn while the wall is at rest.
import { cut, layTiles, seeded, signedDistance } from './lay.js';

const FACE = '"Chau Philomene One", "Barlow Semi Condensed", sans-serif';
const DAY = {
  grout: '#cfdde3', sky: ['#5fb4e0', '#8fcdeb', '#c4e5f3', '#e9f4f6'], halo: ['#eaf6fa', '#f4fafb', '#dff0f7'],
  letter: ['#0a3aa6', '#0d47bd', '#08318c', '#1553c9'], disc: ['#ffd23d', '#ffc21f', '#ffdc66'], ring: ['#fff0b8', '#ffeaa0'],
  far: ['#8dbdd6', '#9cc8dd'], near: ['#3f7fa8', '#35719a', '#4c8cb3'], pane: ['#bfe0ee', '#d9eef6'], lit: 0.4,
  water: ['#1f78a4', '#2a88b3', '#176893', '#6fbad6'], steel: ['#1d5fa8', '#184f90', '#2a6fba'], bead: ['#1d5fa8'], glass: '#1c2f3f', body: ['#f2f6f8', '#cfd9df', '#a3b1ba'], ambient: 1.06, sheen: 0.3, head: 0.42,
};
const NIGHT = {
  grout: '#050a16', sky: ['#0a1a46', '#12265e', '#23327a', '#4a3f86'], halo: ['#1d4b96', '#2358a8', '#183f82'],
  letter: ['#f6f3e8', '#e6e8e6', '#fffbef', '#dce3e8'], disc: ['#f3eed7', '#fff8e0', '#e2dcc4'], ring: ['#3a4a92', '#32428a'],
  far: ['#1b2458', '#20295f'], near: ['#080e26', '#0a1230', '#0c1538'], pane: ['#ffc861', '#f0a63f'], lit: 0.42,
  water: ['#0a1c44', '#0e2452', '#081638', '#2b3f7d'], steel: ['#2c62ad', '#24549a', '#3670bf'], bead: ['#ffd98a'], glass: '#ffd98c', body: ['#97a6b8', '#75859a', '#55647a'], ambient: 0.84, sheen: 0.42, head: 1.1,
};

const rgb = (c) => { const n = parseInt(c.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

/** Splits a long name where it reads best, so letters stay large on a phone. */
export function lines(name, measure, width, most) {
  const parts = name.replace(/([-/])/g, '$1\u0000').split(/\u0000| /).filter(Boolean);
  const join = (p) => p.reduce((s, x) => (s && !/[-/]$/.test(s) ? `${s} ${x}` : s + x), '');
  let best = null;
  const n = parts.length, sets = [];
  for (let mask = 0; mask < 1 << Math.max(0, n - 1); mask++) {
    const rows = [[]];
    parts.forEach((p, i) => { rows.at(-1).push(p); if (i < n - 1 && mask & (1 << i)) rows.push([]); });
    if (rows.length <= most) sets.push(rows.map((r) => join(r).replace(/-$/, '')));
  }
  for (const rows of sets) {
    const size = Math.min(width.max, width.w / Math.max(...rows.map(measure)), width.h / rows.length / 0.98);
    if (!best || size > best.size * 1.04) best = { rows, size };
  }
  return best;
}

// What the straight courses show: sky, towers across the river, water. Drawn once, then read back a tile at a time.
function view(ctx, w, h, deck, t, pal, random) {
  const sky = pal.sky.map(rgb);
  for (let y = 0; y < deck; y++) { const k = (y / deck) ** 1.15 * (sky.length - 1.001), c = mix(sky[k | 0], sky[(k | 0) + 1], k % 1); ctx.fillStyle = `rgb(${c.map(Math.round)})`; ctx.fillRect(0, y, w, 1); }
  const snap = (v) => Math.round(v / t) * t;
  const towers = (colors, low, high, wide, windows, open) => {
    for (let x = -snap(random() * 30); x < w;) {
      const bw = t * Math.round(wide[0] + random() * wide[1]), hill = 0.35 + 0.65 * Math.sin((x / w) * 5.2 + wide[0]) ** 2, bh = snap(h * (low + (high - low) * hill * (0.45 + 0.55 * random()))), y = deck - bh;
      if (random() > open) {
        ctx.fillStyle = colors[(random() * colors.length) | 0]; ctx.fillRect(x, y, bw, bh);
        if (bw >= 5 * t && random() < 0.55) { ctx.fillRect(x + t, y - 2 * t, bw - 2 * t, 2 * t); if (random() < 0.5) { ctx.fillRect(x + 2 * t, y - 4 * t, bw - 4 * t, 2 * t); ctx.fillRect(x + t * ((bw / t) >> 1), y - 8 * t, t, 4 * t); } }
        if (windows) for (let v = y + t; v < deck - t; v += 2 * t) for (let u = x + t; u < x + bw - t * 1.5; u += 2 * t) if (random() < pal.lit) { ctx.fillStyle = pal.pane[(random() * 2) | 0]; ctx.fillRect(u, v, t, t); }
      }
      x += bw;
    }
  };
  towers(pal.far, 0.1, 0.34, [4, 4], false, 0.12);
  towers(pal.near, 0.05, 0.24, [5, 4], true, 0.18);
  ctx.fillStyle = pal.water[0]; ctx.fillRect(0, deck, w, h - deck);
  for (let i = 0; i < (w * (h - deck)) / (t * t * 5); i++) { ctx.fillStyle = pal.water[random() < 0.12 ? 3 : 1 + ((random() * 2) | 0)]; ctx.fillRect(snap(random() * w), deck + snap(random() * (h - deck)), t * (2 + ((random() * 4) | 0)), t); }
}

// The bridge as rows of tile: two legs and their braces, the cable each side, its hangers and the deck.
function bridge(w, h, deck, t, narrow) {
  const x = w * (narrow ? 0.76 : 0.79), top = h * (narrow ? 0.52 : 0.13), foot = w * (narrow ? 0.02 : 0.47), rows = [], leg = t * (narrow ? 5 : 6);
  const left = (u) => { const k = (u - foot) / (x - foot); return deck - (deck - top - t * 3) * (0.62 * k * k + 0.38 * k); };
  const right = (u) => { const k = Math.max(0, 1 - (u - x) / (w * (narrow ? 0.75 : 0.5))); return deck - t - (deck - top - t * 4) * k * k; };
  const line = (f, a, b) => Array.from({ length: 60 }, (_, i) => { const u = a + ((b - a) * i) / 59; return [u, f(u)]; });
  for (const s of [-1, 1]) for (let i = 0; i < 2; i++) rows.push({ path: [[x + s * leg + (i - 0.5) * t, top], [x + s * leg + (i - 0.5) * t, h]], size: t, zone: 'steel' });
  for (const y of [top, top + t, top + (deck - top) * 0.36, top + (deck - top) * 0.72]) rows.push({ path: [[x - leg - t * 2, y], [x + leg + t * 2, y]], size: t, zone: 'steel' });
  for (const [a, b] of [[0.04, 0.36], [0.4, 0.72]]) for (const s of [-1, 1]) rows.push({ path: [[x - s * (leg - t), top + (deck - top) * a + t], [x + s * (leg - t), top + (deck - top) * b - t * 0.5]], size: t * 0.72, zone: 'steel' });
  rows.push({ path: line(left, x - leg, foot), size: t * 1.05, zone: 'cable' }, { path: line(right, x + leg, w + t * 4), size: t * 1.05, zone: 'cable' });
  const gap = t * (narrow ? 5 : 6);
  for (let u = x - leg - gap; u > foot + gap; u -= gap) rows.push({ path: [[u, left(u) + t * 0.6], [u, deck]], size: t * 0.5, long: t * 1.5, zone: 'steel' });
  for (let u = x + leg + gap; u < w; u += gap) if (right(u) < deck - t * 2) rows.push({ path: [[u, right(u) + t * 0.6], [u, deck]], size: t * 0.5, long: t * 1.5, zone: 'steel' });
  return { rows, x, top };
}

// The train, side on, drawn four samples to a tile so every window and door lands on whole tiles.
const CAR = 192, CARS = 4, TH = 48;
function train(color, { glass, body }) {
  const c = document.createElement('canvas'); c.width = CAR * CARS; c.height = TH;
  const x = c.getContext('2d'), box = (f, u, v, a, b) => { x.fillStyle = f; x.fillRect(u * 4, v * 4, a * 4, b * 4); };
  for (let i = 0; i < CARS; i++) {
    const o = i * 48, lead = i === CARS - 1;
    box(body[0], o + 1, 0, lead ? 43 : 46, 1);
    box(body[1], o + (lead ? 0.5 : 1), 1, lead ? 45 : 46, 9);
    if (lead) { box(body[1], o + 45, 3, 1, 7); box(body[1], o + 46, 5, 1, 5); }
    box(color, o + 1, 7, lead ? 46 : 46, 2);
    for (let d = 0; d < 4; d++) {
      const m = o + 3 + d * 11;
      if (lead && d === 3) break;
      box(body[2], m, 2, 4, 8); box(glass, m, 3, 1.5, 3); box(glass, m + 2.5, 3, 1.5, 3); box(color, m, 7, 4, 2); box(body[2], m + 1.75, 2, 0.5, 8);
      if (d < 3) box(glass, m + 5, 3, 5, 3);
    }
    if (lead) { box(glass, o + 34, 3, 4, 3); box('#141c24', o + 41, 2, 3, 4); box('#141c24', o + 44, 3, 1, 3); box('#fffff2', o + 45, 7, 2, 2); }
    box('#5c6a73', o + 1, 10, lead ? 46 : 46, 1);
    for (const u of [5, 9, 37, 41]) box('#1a2026', o + u, 10, 2, 2);
  }
  return c;
}

const VS = `attribute vec2 p;attribute vec2 c;attribute vec4 col;attribute vec4 e;attribute vec4 k;
uniform vec2 size;varying vec3 vc;varying vec2 vp;varying vec3 ve;varying vec2 vt;varying float vf;varying vec2 vk;
uniform sampler2D cars;uniform vec4 train;
void main(){vp=p;vc=col.rgb;ve=vec3((e.xy*2.-1.),e.z*24.);vt=(k.xy*2.-1.);vf=0.;vk=vec2(k.z,col.a);
 if(col.a>.5&&train.w>0.){vec2 u=vec2((c.x-train.x)*train.w/${(CAR * CARS).toFixed(1)},(c.y-train.y)*abs(train.z)/${TH.toFixed(1)});
  if(train.w<0.)u.x=-u.x; if(u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.){vec4 t=texture2D(cars,vec2(u.x,u.y));if(t.a>.5){vc=t.rgb;vf=smoothstep(.12,.3,t.r-t.b)+step(.97,t.r)*step(.9,t.b);}}}
 gl_Position=vec4(p.x/size.x*2.-1.,1.-p.y/size.y*2.,0.,1.);}`;
const FS = `precision highp float;varying vec3 vc;varying vec2 vp;varying vec3 ve;varying vec2 vt;varying float vf;varying vec2 vk;
uniform vec2 size;uniform vec4 head;uniform vec4 lamp;uniform vec3 mood;uniform float px;uniform float dir;uniform vec4 glow;
float h(vec2 q){return fract(sin(dot(q,vec2(12.99,78.23)))*43758.5);}
float noise(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
vec3 one(vec3 L,vec3 n,vec3 v,float gloss,out float s){vec3 l=normalize(L);vec3 hh=normalize(l+v);s=pow(max(dot(n,hh),0.),gloss);return vec3(max(dot(n,l),0.));}
void main(){float edge=ve.z;float bev=1.-smoothstep(0.,px,edge);
 vec2 wob=vec2(noise(vp*.33+vk.x*90.),noise(vp*.33+40.+vk.x*70.))-.5;
 vec3 n=normalize(vec3(vt*.24+ve.xy*bev*.62+wob*.13,1.));vec3 v=normalize(vec3((size.x*.5-vp.x)/size.x*.35,(size.y*.45-vp.y)/size.x*.35,1.));
 vec3 base=vc*(.93+.14*noise(vp*.5+vk.x*50.));float s;
 // Daylight from high on the left, and a long soft lamp whose reflection breaks up over the tiles.
 vec3 d0=one(vec3(-.45,-.8,1.),n,v,40.,s);vec3 c=base*mood.x*(.62+.46*d0.x)+vec3(.95,.98,1.)*s*mood.y*.55;
 float strip=exp(-pow((n.y+.17+ (vp.y/size.y-.5)*.12)*13.,2.));c+=vec3(.9,.96,1.)*strip*mood.y*.42;
 // The light under a finger or pointer.
 if(lamp.w>0.){vec3 L=vec3(lamp.xy-vp,lamp.z);float f=lamp.w/(1.+dot(L,L)/(lamp.z*lamp.z*1.6));vec3 q=one(L,n,v,70.,s);c+=(base*q.x*.85+vec3(1.,.96,.88)*s*1.5)*f*mood.z;}
 // Headlights: a pool that runs ahead of the train and a hard glint off every tile that faces it.
 if(head.w>0.){vec3 L=vec3(head.xy-vp,head.z);float far=length(L.xy*vec2(1.,1.25));float ahead=dir*(vp.x-head.x);float beam=smoothstep(-90.,60.,ahead)*exp(-far/(size.x*.13+130.));
  vec3 q=one(L,n,v,26.,s);c+=(base*(.25+q.x)*1.15+vec3(1.,.95,.82)*s*2.1)*beam*head.w*mood.z;}
 // Lit windows spill on the tiles around them.
 if(glow.w>0.){float in1=smoothstep(glow.x-40.,glow.x+30.,vp.x)*(1.-smoothstep(glow.y-30.,glow.y+40.,vp.x));float dy=abs(vp.y-glow.z);c+=base*vec3(1.,.84,.55)*in1*exp(-dy/70.)*.75*glow.w*mood.z;}
 c=mix(c,vc*1.12+.05,clamp(vf,0.,1.)*.8);
 c*=mix(.88,1.,smoothstep(0.,px*.8,edge));
 gl_FragColor=vec4(c,1.);}`;

function program(gl) {
  const p = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    gl.attachShader(p, s);
  }
  gl.linkProgram(p); return p;
}

/**
 * Tiles `canvas` with a station's name. o: { name, colors: ['#ee352e', …], night, picture (show the train's view), align }.
 * Returns { pass({ dir, color }), light(x, y), draw(state), destroy } or null when the browser cannot draw it.
 */
export function tileWall(canvas, o) {
  const w = canvas.clientWidth, h = canvas.clientHeight, dpr = Math.min(3, window.devicePixelRatio || 1);
  if (!w || !h) return null;
  const gl = canvas.getContext('webgl', { antialias: true, alpha: false, preserveDrawingBuffer: true });
  if (!gl) return null;
  const pal = o.night ? NIGHT : DAY, random = seeded(o.name), scale = 2;
  const narrow = w < 640, margin = o.margin ?? (narrow ? 20 : 48);

  // The name stands in the sky; the bridge, the river and one line of the station's colours run below it.
  const small = Math.max(3.7, Math.min(6.4, w / 180)), trim = small * 2, rows = narrow ? 5 : 6;
  const foot = h - trim, deck = o.picture ? foot - rows * small : foot, sky = o.picture ? (narrow ? h * 0.56 : h * 0.7) : foot;
  const text = document.createElement('canvas'); text.width = Math.round(w * scale); text.height = Math.round(h * scale);
  const t = text.getContext('2d', { willReadFrequently: true });
  t.font = `100px ${FACE}`;
  const wide = narrow || !o.picture ? w - 2 * margin : w * 0.62 - margin, high = sky * (narrow ? 0.86 : 0.74);
  const set = lines(o.name, (s) => t.measureText(s).width / 100, { w: wide, h: high, max: narrow ? 120 : 210 }, narrow ? 3 : 2);
  t.scale(scale, scale); t.fillStyle = '#fff'; t.textBaseline = 'alphabetic'; t.font = `${set.size}px ${FACE}`;
  const lead = set.size * 0.94, capH = set.size * 0.7, block = capH + lead * (set.rows.length - 1);
  set.rows.forEach((r, i) => t.fillText(r, margin - set.size * 0.03, sky * 0.5 - block / 2 + capH + i * lead));
  const bits = t.getImageData(0, 0, text.width, text.height).data, alpha = new Uint8Array(text.width * text.height);
  for (let i = 0; i < alpha.length; i++) alpha[i] = bits[i * 4 + 3];
  const d = signedDistance(alpha, text.width, text.height);
  const size = Math.max(2.9, Math.min(8.4, (set.size * 0.137) / (set.size > 95 ? 3 : 2)));

  let strands = [], split = foot;
  if (o.picture) {
    const b = bridge(w, h, deck, small, narrow), r = narrow ? w * 0.085 : Math.min(h * 0.15, w * 0.05), cx = narrow ? w * 0.93 : w * 0.925, cy = narrow ? h * 0.62 : h * 0.3;
    split = deck - Math.round((deck - sky * (narrow ? 0.92 : 0.86)) / small) * small;
    strands = b.rows.filter((q) => q.zone !== 'steel' || q.size > small * 0.6);
    const ring = (q, zone) => ({ path: Array.from({ length: 73 }, (_, i) => [cx + Math.cos((i / 72) * 6.2832) * q, cy + Math.sin((i / 72) * 6.2832) * q]), size: small, zone });
    for (let q = r; q > small * 0.4; q -= small) strands.push(ring(q, 'disc'));
    for (let k = 1; k <= 2; k++) strands.push(ring(r + k * small, 'ring'));
    strands.push(...b.rows.filter((q) => q.zone === 'steel' && q.size <= small * 0.6), { path: [[-small, deck + small * 0.5], [w + small, deck + small * 0.5]], size: small, zone: 'steel' });
  }
  const courses = [{ from: 0, to: split, size: size * 1.08, zone: 'view' }];
  if (o.picture) courses.push({ from: split, to: deck, size: small, zone: 'view', even: true, stack: true }, { from: deck, to: foot, size: small, zone: 'view', even: true });
  courses.push({ from: foot, to: h, size: trim / 2, zone: 'trim', even: true });
  const tiles = layTiles({ w, h, d, scale, size, courses, strands, random });

  const pic = document.createElement('canvas'); pic.width = w; pic.height = Math.round(h);
  const p2 = pic.getContext('2d', { willReadFrequently: true });
  view(p2, w, h, o.picture ? deck : h * 1.6, small, o.picture ? pal : { ...pal, far: [], near: [] }, random);
  const picBits = p2.getImageData(0, 0, pic.width, pic.height).data;
  const lineColors = (o.colors?.length ? o.colors : ['#0039a6']);
  const pick = (list) => rgb(list[(random() * list.length) | 0]);
  const colorOf = (q) => {
    if (q.zone === 'view') { const i = (Math.min(pic.height - 1, Math.max(0, Math.floor(q.y))) * w + Math.min(w - 1, Math.max(0, Math.floor(q.x)))) * 4; return [picBits[i], picBits[i + 1], picBits[i + 2]]; }
    if (q.zone === 'trim') return rgb(lineColors[Math.min(lineColors.length - 1, Math.floor((Math.max(0, q.x) / w) * lineColors.length))]);
    if (q.zone === 'cable') return pick(q.nth % 4 === 1 ? pal.bead : pal.steel);
    return pick(pal[q.zone]);
  };

  // position, tile centre, colour + zone, edge normal + depth, tilt + seed
  const verts = [], V = 8, F = new Float32Array(1), out = [];
  for (const q of tiles) {
    const base = colorOf(q), live = o.picture && q.y > deck - small * 14 && q.y < deck + small * 0.3 && q.zone === 'view', j = 0.05, l = 1 + (random() * 2 - 1) * j, warm = (random() - 0.5) * 7;
    const c = [base[0] * l + warm, base[1] * l, base[2] * l - warm].map((x) => Math.max(0, Math.min(255, x)));
    const tx = random(), ty = random(), seed = random(), gap = Math.min(0.42, size * 0.075);
    let poly = q.poly;
    for (let i = 0; i < q.poly.length; i++) { const a = q.poly[i], b = q.poly[(i + 1) % q.poly.length], len = Math.hypot(b[0] - a[0], b[1] - a[1]); if (len < 0.2) continue; const nx = (b[1] - a[1]) / len, ny = -(b[0] - a[0]) / len; poly = cut(poly, nx, ny, a[0] * nx + a[1] * ny - gap); }
    if (poly.length < 3) continue;
    let cx = 0, cy = 0; for (const v of poly) { cx += v[0] / poly.length; cy += v[1] / poly.length; }
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length], len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (b[1] - a[1]) / len, ny = -(b[0] - a[0]) / len, deep = Math.max(0, (a[0] - cx) * nx + (a[1] - cy) * ny);
      for (const [v, e] of [[a, 0], [b, 0], [[cx, cy], deep]]) verts.push(v[0], v[1], q.x, q.y, c, live ? 255 : 0, nx, ny, e, tx, ty, seed);
    }
  }
  const N = verts.length / 12, stride = 28, buf = new ArrayBuffer(N * stride), f32 = new Float32Array(buf), u8 = new Uint8Array(buf);
  for (let i = 0; i < N; i++) {
    const s = i * 12, f = (i * stride) / 4, b = i * stride;
    f32.set([verts[s], verts[s + 1], verts[s + 2], verts[s + 3]], f);
    const c = verts[s + 4]; u8.set([c[0], c[1], c[2], verts[s + 5]], b + 16);
    u8.set([(verts[s + 6] + 1) * 127.5, (verts[s + 7] + 1) * 127.5, Math.min(255, (verts[s + 8] / 24) * 255), 0], b + 20);
    u8.set([verts[s + 9] * 255, verts[s + 10] * 255, verts[s + 11] * 255, 0], b + 24);
  }

  canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
  const prog = program(gl); gl.useProgram(prog); gl.viewport(0, 0, canvas.width, canvas.height);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, buf, gl.STATIC_DRAW);
  [['p', 2, gl.FLOAT, 0], ['c', 2, gl.FLOAT, 8], ['col', 4, gl.UNSIGNED_BYTE, 16], ['e', 4, gl.UNSIGNED_BYTE, 20], ['k', 4, gl.UNSIGNED_BYTE, 24]].forEach(([n, c, type, off]) => { const at = gl.getAttribLocation(prog, n); if (at < 0) return; gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, c, type, type !== gl.FLOAT, stride, off); });
  const U = (n) => gl.getUniformLocation(prog, n), u = { size: U('size'), head: U('head'), lamp: U('lamp'), mood: U('mood'), px: U('px'), train: U('train'), dir: U('dir'), glow: U('glow') };
  gl.uniform2f(u.size, w, h); gl.uniform1f(u.px, Math.max(1.1, size * 0.24)); gl.uniform3f(u.mood, pal.ambient, pal.sheen, pal.head);
  const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  const paint = (color) => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, train(color, pal));
  paint(lineColors[0]);

  const tall = o.picture ? small * 12 : 0, trackY = deck, zoom = o.picture ? TH / tall : 1, long = (CAR * CARS) / zoom, clear = rgb(pal.grout).map((x) => x / 255);
  const lamp = { x: 0, y: 0, z: Math.max(60, h * 0.3), on: 0 };
  /** Draws one instant. `run` goes from 0, headlights just showing, to 1, train gone. */
  function draw(run = null, dir = 1) {
    gl.clearColor(...clear, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    const going = run !== null && run > 0 && run < 1, lead = 240, nose = going ? -lead + (w + long + lead * 1.6) * run : 0, x = dir > 0 ? nose : w - nose;
    gl.uniform1f(u.dir, dir);
    const fade = going ? Math.min(1, run * 14, (1 - run) * 14) : 0;
    gl.uniform4f(u.head, x, o.picture ? trackY - tall * 0.33 : h * 0.55, 46, fade);
    // train: x of the tail end that maps to the picture's left, top, samples a pixel, direction
    gl.uniform4f(u.train, dir > 0 ? x - long : x + long, trackY - tall, zoom, going && o.picture ? dir * zoom : 0);
    gl.uniform4f(u.glow, dir > 0 ? x - long : x, dir > 0 ? x : x + long, trackY - tall * 0.6, going && o.picture ? fade : 0);
    gl.uniform4f(u.lamp, lamp.x, lamp.y, lamp.z, lamp.on);
    gl.drawArrays(gl.TRIANGLES, 0, N);
  }
  draw();

  let raf = 0, passing = null, target = 0, goal = null;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  function frame(now) {
    raf = 0;
    if (passing) { passing.at ??= now; const r = (now - passing.at) / passing.ms; if (r >= 1) { const done = passing.done; passing = null; done(); } else passing.run = Math.max(0.0001, r); }
    lamp.on += (target - lamp.on) * 0.12; if (goal) { lamp.x += (goal[0] - lamp.x) * 0.2; lamp.y += (goal[1] - lamp.y) * 0.2; }
    const moving = passing || Math.abs(target - lamp.on) > 0.01 || (goal && Math.hypot(goal[0] - lamp.x, goal[1] - lamp.y) > 0.5);
    if (!moving) lamp.on = target;
    draw(passing?.run ?? null, passing?.dir);
    if (moving) raf = requestAnimationFrame(frame);
  }
  const wake = () => { raf ||= requestAnimationFrame(frame); };
  return {
    tiles: tiles.length, draw, rows: set.rows,
    /** Runs one train past. Resolves when it has gone; does nothing when the visitor asked for less motion. */
    pass({ dir = 1, color = lineColors[0], ms = 5200 + w * 1.6 } = {}) {
      if (still.matches || passing) return Promise.resolve(false);
      paint(color);
      return new Promise((done) => { passing = { dir, ms, run: 0.0001, done: () => done(true) }; wake(); });
    },
    /** Moves a light over the wall; call with nothing to put it out. */
    light(x, y) { if (still.matches) return; if (x === undefined) target = 0; else { if (lamp.on < 0.02) { lamp.x = x; lamp.y = y; } goal = [x, y]; target = 1; } wake(); },
    destroy() { cancelAnimationFrame(raf); gl.getExtension('WEBGL_lose_context')?.loseContext(); },
  };
}
