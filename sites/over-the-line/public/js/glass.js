// Over the Line in glass: the name and the menu are two small goals with a net set in the glass, and the page ends in the back of
// a net knotted from glass cord. Scrolling to the end puts the ball in it.
import { above, mountGlass, night, sheet } from '../ds/js/glass.js';
import { HEX, PENT } from './scene.js';
const words = (e) => e.querySelector('.top__say > :first-child').getBoundingClientRect().top + scrollY - 40;
mountGlass({ round: 5, net: 9, tint: () => (night() ? [0.02, 0.17, 0.09, 0.8] : [0.03, 0.25, 0.14, 0.84]),
  sources: () => document.querySelectorAll('.cam'),
  // The open picture lasts until the first words come up to the glass; from there the stand's shade falls over the grass.
  under: () => [...document.querySelectorAll('.top')].filter((e) => e.offsetHeight).map((e) => [e.getBoundingClientRect().top + scrollY, words(e)]) });

const FS = `precision highp float;uniform sampler2D pic;uniform vec2 size,at;uniform float dpr,big,hit,cell,dark;uniform vec3 spot[32];
// The ball: 12 black patches among 20 orange ones, as on the pitch at the top of the page.
vec4 ball(vec2 p){vec2 q=(p-at)/big;float l=dot(q,q);if(l>1.)return vec4(0.);vec3 n=vec3(q,sqrt(1.-l));float one=-1.,two=-1.,who=0.;
 for(int i=0;i<32;i++){float k=dot(n,spot[i])-(i<12?.018:0.);if(k>one){two=one;one=k;who=i<12?1.:0.;}else if(k>two)two=k;}
 vec3 c=mix(vec3(1.,.50,.12),vec3(.07,.06,.05),who);c*=mix(.55,1.,smoothstep(0.,.022,one-two));
 vec3 L=normalize(vec3(-.45,-.7,.62));float lit=max(0.,dot(n,L));c*=.34+.86*lit;c+=vec3(1.,.95,.85)*pow(max(0.,dot(reflect(-L,n),vec3(0.,0.,1.))),26.)*.5;c*=1.-.4*pow(l,5.);
 return vec4(c,1.)*clamp((1.-sqrt(l))*big*dpr,0.,1.);}
vec4 view(vec2 p){vec4 c=texture2D(pic,clamp(p/size,.002,.998)),b=ball(p);return c*(1.-b.a)+b;}
void main(){vec2 p=vec2(gl_FragCoord.x,size.y*dpr-gl_FragCoord.y)/dpr;vec4 c=view(p);float top=size.y*.2;
 // The net hangs from a bar and gives where the ball has struck it: the squares over the ball are pulled wide.
 vec2 o=p-at;float r=length(o)/big,give=hit*exp(-r*r*.42);vec2 q=at+o*(1.-.36*give);q.y-=hit*big*.10*exp(-r*r*.2);
 q.y+=2.2*sin(q.x/cell*1.571+1.)*smoothstep(0.,60.,p.y-top);q.x+=1.6*sin(q.y/cell*1.3);
 float w=1.75*(1.+.75*give);vec2 g=(fract((q-vec2(0.,top))/cell+.5)-.5)*cell;
 if(p.y>top-3.5){
  float near=min(abs(g.x),abs(g.y));bool up=abs(g.x)<abs(g.y);float u=clamp((up?g.x:g.y)/w,-1.,1.);vec2 n=up?vec2(u,0.):vec2(0.,u);
  float cord=clamp((w-near)*dpr+.5,0.,1.),knot=length(g),kr=w*2.1,bead=clamp((kr-knot)*dpr+.5,0.,1.),fall=smoothstep(size.y,size.y*.86,p.y);
  // Each cord is a clear rod: it shows what is beside it, not what is behind it, with light down one side.
  vec4 s=view(p-n*26.);vec3 k=s.rgb*.86+vec3(.80,1.,.90)*(.10+.30*pow(abs(u),3.)+.62*exp(-pow((u+.38)*3.4,2.)))*mix(1.,.78,dark);
  k*=1.-.35*smoothstep(.3,1.,u);c=mix(c,vec4(k,1.),cord*fall*.92);
  // A bead at each knot, with the pitch upside down in it.
  vec2 m=g/kr;s=view(p-g*9.);k=s.rgb*.9+vec3(.82,1.,.92)*(.10+.34*pow(min(1.,length(m)),4.))+vec3(1.)*exp(-dot(m+vec2(.34,.40),m+vec2(.34,.40))*13.)*1.1;c=mix(c,vec4(k,1.),bead*fall);
  // The bar it hangs from.
  float b=(p.y-top)/3.5;if(abs(b)<1.2){float a=clamp((1.-abs(b))*3.5*dpr+.5,0.,1.);c=mix(c,vec4(mix(vec3(.98,1.,.98),vec3(.55,.66,.60),smoothstep(-.5,1.,b))*mix(1.,.86,dark),1.),a);}
 }
 gl_FragColor=c;}`;

// Behind it, looking out from the goal: the stand and its lamps, then grass, cut in stripes. Drawn once for each size and theme.
function ground(w, h, dark) {
  const c = document.createElement('canvas'), k = Math.min(1.5, devicePixelRatio || 1); c.width = w * k; c.height = h * k; const x = c.getContext('2d'); x.scale(k, k);
  let seed = 9; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const roof = h * 0.13, edge = h * 0.56, fill = (list, y0, y1) => { const f = x.createLinearGradient(0, y0, 0, y1); list.forEach(([a, t]) => f.addColorStop(a, t)); x.fillStyle = f; };
  fill(dark ? [[0, '#0a331c'], [1, '#041a0c']] : [[0, '#12532f'], [1, '#0a3a20']], roof, edge); x.beginPath(); x.moveTo(0, roof); x.quadraticCurveTo(w / 2, roof - h * 0.07, w, roof); x.lineTo(w, edge); x.lineTo(0, edge); x.fill();
  // the crowd, far out of focus
  const tones = dark ? ['190,215,196', '255,170,90', '120,170,140'] : ['225,240,229', '255,175,96', '150,205,170'];
  for (let i = 0; i < w * h / 260; i++) { const v = rnd() ** 0.7; x.fillStyle = `rgba(${tones[Math.floor(rnd() * 3)]},${(0.05 + rnd() * 0.2) * v})`; x.beginPath(); x.arc(rnd() * w, roof + h * 0.09 + v * (edge - roof - h * 0.1), 1.4 + rnd() * 2.6, 0, 7); x.fill(); }
  // lamps along the roof
  const banks = Math.max(3, Math.round(w / 210));
  for (let i = 0; i < banks; i++) { const cx = (i + 0.5) * w / banks, t = cx / w, cy = roof - h * 0.035 * 4 * t * (1 - t) + 2; const f = x.createRadialGradient(cx, cy, 0, cx, cy, h * 0.3); f.addColorStop(0, dark ? 'rgba(240,255,244,.55)' : 'rgba(255,255,245,.34)'); f.addColorStop(1, 'rgba(240,255,244,0)'); x.save(); x.globalCompositeOperation = 'source-atop'; x.fillStyle = f; x.fillRect(cx - h * 0.3, cy - h * 0.3, h * 0.6, h * 0.6); x.restore(); x.fillStyle = '#fbfff9'; for (let j = -2; j <= 2; j++) { x.beginPath(); x.arc(cx + j * 7, cy + 3, 2.6, 0, 7); x.fill(); } }
  // stripes of mown grass, wider the nearer they are
  const near = h - edge, line = dark ? '#dfeae2' : '#f6fbf7'; let y = edge, n = 0;
  while (y < h) { const d = Math.max(3, (y - edge) * 0.42 + 3); x.fillStyle = dark ? (n % 2 ? '#0f4a2a' : '#0b3c21') : (n % 2 ? '#22804a' : '#186a3b'); x.fillRect(0, y, w, d + 1); y += d; n++; }
  for (let i = 0; i < w * near / 34; i++) { const v = rnd() ** 0.8, gy = edge + v * near, tall = 1 + v * 8; x.strokeStyle = `rgba(${dark ? '60,135,88' : '110,190,130'},${0.1 + rnd() * 0.25})`; x.lineWidth = 0.5 + v * 0.8; const gx = rnd() * w; x.beginPath(); x.moveTo(gx, gy); x.lineTo(gx + (rnd() - 0.5) * tall, gy - tall); x.stroke(); }
  // the two boxes, painted, seen from inside the goal
  x.strokeStyle = line; x.lineJoin = 'round'; for (const [far, wide, spread, lw] of [[0.13, 0.36, 0.62, 1.8], [0.36, 0.24, 0.40, 3.2]]) { const fy = edge + near * far, sx = Math.min(w, h * 4.4); x.lineWidth = lw; x.beginPath(); x.moveTo(w / 2 - sx * spread, h); x.lineTo(w / 2 - sx * wide, fy); x.lineTo(w / 2 + sx * wide, fy); x.lineTo(w / 2 + sx * spread, h); x.stroke(); }
  fill([[0, 'rgba(4,25,12,0)'], [1, '#04190c']], h * 0.8, h); x.fillRect(0, h * 0.8, w, h * 0.2);
  return c;
}

const canvas = document.createElement('canvas'); canvas.className = 'nk-foot__art'; canvas.setAttribute('aria-hidden', 'true'); const foot = document.querySelector('.nk-foot'); foot.prepend(canvas);
const art = sheet(canvas, FS, ['size', 'dpr', 'at', 'big', 'hit', 'cell', 'dark', 'spot']), still = matchMedia('(prefers-reduced-motion: reduce)'), SPOTS = [...PENT, ...HEX];
let W = 0, H = 0, inView = false, raf = 0, was = null, shot = 0;
// The end of the page coming up is the shot: small and far off at first, then in the net.
function draw() {
  raf = 0; if (!W || !inView) return; const r = canvas.getBoundingClientRect(), to = still.matches ? 1 : Math.max(0, Math.min(1, (innerHeight - r.top) / (r.height + 70)));
  shot += (to - shot) * (still.matches ? 1 : 0.2); if (Math.abs(to - shot) < 0.002) shot = to;
  const dark = night(); if (dark !== was) { was = dark; above(canvas, foot); art.picture(ground(W, H, dark)); art.gl.uniform1f(art.U.dark, dark ? 1 : 0); }
  const t = Math.max(0, Math.min(1, (shot - 0.25) / 0.75)), near = t * t, x = W * (0.42 + 0.24 * near), y = H * (0.60 - 0.34 * t * (1 - t) - 0.01 * t), turn = (1 - t) * 7, tilt = 0.5 + (1 - t) * 2;
  const ca = Math.cos(turn), sa = Math.sin(turn), cb = Math.cos(tilt), sb = Math.sin(tilt), { gl, U } = art;
  gl.uniform3fv(U.spot, SPOTS.flatMap(([a, b, c]) => { const a2 = a * ca + c * sa, c2 = c * ca - a * sa; return [a2, b * cb - c2 * sb, b * sb + c2 * cb]; }));
  gl.uniform2f(U.at, x, y); gl.uniform1f(U.big, H * (0.03 + 0.21 * near)); gl.uniform1f(U.hit, Math.max(0, Math.min(1, (t - 0.72) / 0.28)) ** 1.5);
  art.draw(); if (shot !== to) ask();
}
function ask() { raf ||= requestAnimationFrame(draw); }
function size() {
  const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || (w === W && h === H)) return; W = w; H = h; const dpr = Math.min(2, devicePixelRatio || 1); canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
  const { gl, U } = art; gl.uniform2f(U.size, W, H); gl.uniform1f(U.dpr, dpr); gl.uniform1f(U.cell, H / 9.2); was = null; const v = inView; inView = true; draw(); inView = v;
}
if (art) {
  new ResizeObserver(size).observe(canvas); size(); addEventListener('scroll', () => { if (inView) ask(); }, { passive: true });
  new IntersectionObserver(([e]) => { inView = e.isIntersecting; if (inView) ask(); }).observe(canvas);
  new MutationObserver(ask).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] }); matchMedia('(prefers-color-scheme: dark)').addEventListener('change', ask);
}
