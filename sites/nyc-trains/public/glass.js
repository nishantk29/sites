// NYC Trains in glass: the site's name and the menu are two glazed tiles, and the page ends under the sidewalk, looking up
// through the round glass lenses set in iron that let daylight into the city's vaults and platforms.
import { mountGlass, night, sheet } from './ds/js/glass.js';
const rgb = (h, a) => [...[1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255), a], map = document.getElementById('tab-map');
// The wall runs up under the glass; the map keeps a plain bar, so nothing covers its controls.
function tab() { if (document.querySelector('.hero')) { if (map?.getAttribute('aria-selected') === 'true') delete document.body.dataset.glass; else document.body.dataset.glass = 'over'; } }
tab(); if (map) new MutationObserver(tab).observe(map, { attributes: true, attributeFilter: ['aria-selected'] });
mountGlass({ under: () => [...document.querySelectorAll('.hero, .nk-foot__art')], sources: () => [...document.querySelectorAll('.hero canvas.is-laid')], tint: () => (night() ? rgb('#0a1a4a', 0.74) : rgb('#0a3192', 0.86)) });

const FS = `precision highp float;uniform sampler2D pic;uniform vec2 size;uniform float dpr,pitch,light,dark;
float h(vec2 q){return fract(sin(dot(q,vec2(12.99,78.23)))*43758.5);}
float noise(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){vec2 p=vec2(gl_FragCoord.x,size.y*dpr-gl_FragCoord.y)/dpr;float off=mod(size.x,pitch)*.5;vec2 g=(p-vec2(off,0.))/pitch,id=floor(g),q=(fract(g)-.5)*2.;float r=length(q),px=2./(pitch*dpr);
 vec2 L=vec2(cos(light),sin(light));
 // Cast iron: grainy, a raised stud where four lenses meet, a lip round every lens.
 float grain=noise(p*1.7)*.5+noise(p*.6)*.5;vec3 iron=mix(vec3(.105,.125,.155),vec3(.055,.065,.085),dark)*(.8+.4*grain);
 vec2 s=abs(q)-1.;float stud=length(s);vec2 sn=(q-sign(q))/max(stud,.01);iron+=smoothstep(.2,.12,stud)*(.05+.10*max(0.,dot(sn,-L)));
 float lip=smoothstep(.97,.93,r)*smoothstep(.80,.86,r);iron+=lip*(.03+.16*max(0.,dot(q/max(r,.01),L)));
 float R=.84,k=r/R;vec3 c=iron;
 if(k<1.05){float z=sqrt(max(0.,1.-k*k));vec2 mid=(id+.5)*pitch+vec2(off,0.);
  // A thick lens: a wide, bent look at the street above it, more bent towards its edge, with the colours just parting.
  float bend=.46+.95*k*k*k;vec2 far=q*bend*pitch*.62;vec3 w;w.r=texture2D(pic,(mid+far*.95)/size).r;w.g=texture2D(pic,(mid+far)/size).g;w.b=texture2D(pic,(mid+far*1.06)/size).b;
  float own=h(id+3.);vec3 old=mix(vec3(1.),own>.86?vec3(.86,.78,1.02):own<.14?vec3(.80,1.,.94):vec3(1.),.8);w*=old*(.86+.26*h(id+9.));
  w*=.70+.42*z;w+=vec3(1.)*pow(max(0.,1.-length(q*vec2(1.,1.)+L*.50)*2.6),2.)*mix(.75,.4,dark);
  w+=w*smoothstep(.45,1.,dot(q/max(r,.01),L)*k)*.75;w*=1.-.55*smoothstep(.86,1.,k);
  c=mix(c,w,smoothstep(R+px,R-px,r));}
 c*=smoothstep(-2.,10.,p.y)*.5+.5;gl_FragColor=vec4(c,1.);}`;

const foot = document.querySelector('.nk-foot'), canvas = document.createElement('canvas'); canvas.className = 'nk-foot__art'; canvas.setAttribute('aria-hidden', 'true'); foot.prepend(canvas);
const art = sheet(canvas, FS, ['size', 'dpr', 'pitch', 'light', 'dark']), scene = document.createElement('canvas'), still = matchMedia('(prefers-reduced-motion: reduce)');
let W = 0, H = 0, back = null, inView = false, raf = 0, until = 0, last = '';
const seeded = (n) => () => { n = (n * 16807) % 2147483647; return n / 2147483647; };
function street() {
  // The street that stays put: sky, two rows of buildings, the far kerb.
  back = document.createElement('canvas'); back.width = W; back.height = H; const x = back.getContext('2d'), dark = night(), r = seeded(77);
  const sky = x.createLinearGradient(0, 0, 0, H); (dark ? ['#0b1e58', '#30408f', '#7a5aa0'] : ['#2f9bdc', '#8fd0f0', '#fbeec2']).forEach((c, i) => sky.addColorStop(i / 2, c)); x.fillStyle = sky; x.fillRect(0, 0, W, H);
  x.fillStyle = dark ? '#fff3cf' : '#ffd84a'; x.beginPath(); x.arc(W * 0.8, H * 0.24, H * 0.13, 0, 7); x.fill();
  for (const [tone, tall, wide] of dark ? [['#1c2a6a', 0.72, 60], ['#101a48', 0.5, 84]] : [['#7fb2d0', 0.72, 60], ['#c8583a', 0.5, 84]]) for (let u = -20; u < W; ) { const bw = wide * (0.6 + r() * 0.8), bh = H * tall * (0.45 + r() * 0.55), y = H * 0.86 - bh; if (r() > 0.18) { x.fillStyle = tone; x.fillRect(u, y, bw - 3, bh); x.fillStyle = dark ? '#ffc55c' : tone === '#c8583a' ? '#ffe3b0' : '#d4ecf7'; for (let v = y + 9; v < H * 0.8; v += 19) for (let t = u + 8; t < u + bw - 14; t += 17) if (r() < (dark ? 0.5 : 0.7)) x.fillRect(t, v, 8, 11); } u += bw; }
  x.fillStyle = dark ? '#0a0f24' : '#39424d'; x.fillRect(0, H * 0.86, W, H);
}
function cab(x, at, y, s, dark, color = '#ffc400') { x.save(); x.translate(at, y); x.scale(s, s); x.fillStyle = color; x.beginPath(); x.roundRect(-62, -34, 124, 25, 7); x.fill(); x.beginPath(); x.moveTo(-38, -32); x.lineTo(-24, -56); x.lineTo(20, -56); x.lineTo(38, -32); x.fill(); x.fillStyle = dark ? '#ffe9b0' : '#17324a'; x.fillRect(-23, -51, 20, 17); x.fillRect(1, -51, 19, 17); x.fillStyle = '#111'; for (const u of [-36, 36]) { x.beginPath(); x.arc(u, -9, 12, 0, 7); x.fill(); } x.fillStyle = '#fff'; x.fillRect(54, -29, 9, 8); x.fillRect(-10, -64, 18, 8); x.restore(); }
function walker(x, at, y, s, coat, step) { const k = Math.sin(step) * 13; x.save(); x.translate(at, y); x.scale(s, s); x.lineCap = 'round'; x.lineWidth = 10; x.strokeStyle = '#121a2c'; x.beginPath(); x.moveTo(0, -40); x.lineTo(k, 0); x.moveTo(0, -40); x.lineTo(-k, 0); x.stroke(); x.fillStyle = coat; x.beginPath(); x.roundRect(-14, -92, 28, 58, 11); x.fill(); x.fillStyle = '#6b3f2a'; x.beginPath(); x.arc(0, -106, 12, 0, 7); x.fill(); x.restore(); }
function draw(t) {
  const x = scene.getContext('2d'), dark = night(), s = H / 190, across = scrollY * 0.55, wrap = (v, w) => ((v % w) + w) % w; x.drawImage(back, 0, 0);
  const road = H * 0.97, w = W + 300;
  cab(x, W + 150 - wrap(t * 62 + across + 260, w), road - 16 * s, s * 0.86, dark, dark ? '#c23a3a' : '#d8322a'); cab(x, wrap(t * 74 + across + W * 0.62, w) - 150, road, s * 1.12, dark);
  const coats = dark ? ['#e2574c', '#3fa7a0', '#e9e3d0', '#5c7ff0'] : ['#0b57b8', '#e4342b', '#0f8a5f', '#f3f0e6'];
  for (let i = 0; i < Math.max(3, Math.round(W / 170)); i++) { const dir = i % 2 ? 1 : -1, u = wrap(dir * (t * (24 + i * 3) + across * 0.35) + i * 171 + 40, W + 80) - 40; walker(x, u, H * 1.02, s * 1.08, coats[i % 4], (t * 4 + across * 0.05) + i); }
  art.picture(scene); const { gl, U } = art; gl.uniform1f(U.light, 0.9 + (still.matches ? 0 : Math.sin(scrollY * 0.006) * 0.9)); gl.uniform1f(U.dark, dark ? 1 : 0); art.draw();
}
function frame(now) { raf = 0; if (!inView || !W) return; draw(still.matches ? 0 : now / 1000); if (!still.matches && now < until) ask(); }
function ask() { raf ||= requestAnimationFrame(frame); }
function size() {
  const w = canvas.clientWidth, h = canvas.clientHeight, key = `${w} ${h} ${night()}`; if (!w || key === last) return; last = key; W = w; H = h; const dpr = Math.min(2, devicePixelRatio || 1);
  canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); scene.width = W; scene.height = H; street();
  const { gl, U } = art; gl.uniform2f(U.size, W, H); gl.uniform1f(U.dpr, dpr); gl.uniform1f(U.pitch, H / (W < 700 ? 6 : 6)); draw(performance.now() / 1000 * !still.matches);
}
if (art) {
  size(); new ResizeObserver(size).observe(canvas); addEventListener('scroll', () => { if (inView) { until = performance.now() + 9000; ask(); } }, { passive: true });
  new IntersectionObserver(([e]) => { inView = e.isIntersecting; until = performance.now() + 9000; if (inView) ask(); }).observe(canvas);
  new MutationObserver(size).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] }); matchMedia('(prefers-color-scheme: dark)').addEventListener('change', size);
}
