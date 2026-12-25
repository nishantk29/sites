// Battles in glass: the name and the menu are two cut stones that take their colour from the battle behind them, and the page
// ends on the side of a cut-crystal bowl: ten tall flutes, each bending the light of one battle.
import { mountGlass, sheet } from '../ds/js/glass.js';
const head = document.querySelector('.nk-top'), rgb = (h, a = 0.87) => [...[1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255), a];
const STONE = { cannae: '#5c2b06', 'red-cliffs': '#64100c', agincourt: '#3a2a10', panipat: '#5a0f35', malta: '#053f50', austerlitz: '#0e2f75', ayacucho: '#1f4415', gettysburg: '#4a0c1e', adwa: '#3a1360', midway: '#04386e' }, RUBY = '#5a0a16';
const all = (q) => [...document.querySelectorAll(q)], stone = STONE[location.pathname.split('/').find((s) => STONE[s])] ?? RUBY, own = rgb(stone);
const menu = (hex) => head.style.setProperty('--glass-deep', `color-mix(in srgb, ${hex} 62%, #000)`); menu(stone);
// On the front page the stones change with the battle on screen, and so does the ground its words fade into.
let here = null, spots = [];
const spot = () => { spots = all('.scene, .find').map((e) => { const scene = e.matches('.scene'); return [e.getBoundingClientRect().top + scrollY - (scene ? 34 : 84), rgb(STONE[e.id] ?? RUBY), scene ? getComputedStyle(e).backgroundColor : 'var(--page)', STONE[e.id] ?? RUBY]; }); };
spot(); if (spots.length) new ResizeObserver(spot).observe(document.body);
// Each battle's still stands in for its moving picture: the same scene, and under tinted glass the difference is not seen.
mountGlass({ gem: true, round: 11, under: () => all('.strips, .scene__plate, .nk-foot__art'),
  sources: () => [...all('.strips img'), ...all('.scene__plate').map((box) => [box, box.querySelector('img')])],
  tint(y) { if (!spots.length) return own; const at = spots.findLast((s) => s[0] <= y) ?? spots[0]; if (at !== here) { here = at; head.style.setProperty('--ground', at[2]); menu(at[3]); } return at[1]; } });

const FS = `precision highp float;uniform sampler2D pic;uniform vec2 size;uniform float dpr,light;
float h(vec2 q){return fract(sin(dot(q,vec2(12.99,78.23)))*43758.5);}
vec3 see(vec2 p,vec2 far,float part){vec2 a=(p+far*(1.-part))/size,b=(p+far)/size,c=(p+far*(1.+part))/size;return vec3(texture2D(pic,a).r,texture2D(pic,b).g,texture2D(pic,c).b);}
void main(){vec2 p=vec2(gl_FragCoord.x,size.y*dpr-gl_FragCoord.y)/dpr;float w=size.x/10.,x=p.x/w,cell=floor(x),u=(fract(x)-.5)*2.;
 // Ten tall hollow flutes, one for each battle, under a scalloped rim.
 float rim=w*.5,top=rim*(1.-sqrt(max(0.,1.-u*u)));float in_=p.y-top;float cover=clamp(in_*dpr*.5+.5,0.,1.);if(cover<=0.){gl_FragColor=vec4(0.);return;}
 vec2 L=normalize(vec2(cos(light),sin(light)));float band=size.y-max(26.,w*.5),m=(size.y-band);vec3 c;
 if(p.y<band){
  // Each flute is a tall lens: its own battle large in the middle, its neighbours squeezed into the two edges.
  float k=u*u,mid=(cell+.5)*w,sx=mid+u*w*(.34+.62*k*k*k),ry=smoothstep(rim*1.1,0.,in_),sy=p.y-ry*ry*rim*.7;
  float foot_=smoothstep(band-w*.35,band,p.y);sy-=foot_*foot_*w*.3;
  vec2 at=vec2(sx,sy);c=see(at,vec2(u*k*w*.05,0.),.6);
  float turn=-u*L.x*.9-ry*.5*L.y;c*=.90+.34*turn*(.3+k)-.38*pow(abs(u),7.);
  // A long reflection that slides round the flute as you scroll, and the bright ridge between two cuts.
  float r1=(u-L.x*.62)*9.;c+=vec3(1.,.98,.94)*exp(-r1*r1)*.34*(.5+.5*smoothstep(band,rim,p.y));
  c+=vec3(1.)*smoothstep(1.-3./w,1.,abs(u))*.34+vec3(1.,.99,.96)*smoothstep(3.,0.,in_)*.65;
 }else{ // One course of diamonds, each ground to four faces.
  vec2 g=vec2(p.x/m,(p.y-band)/m);vec2 f=vec2(fract(g.x)-.5,g.y-.5);float s=abs(f.x)+abs(f.y);vec2 n=vec2(sign(f.x),sign(f.y))*.7071*(s<.5?1.:-1.);
  c=see(p,n*m*.7,.12);c*=.72+.42*dot(n,-L);float line=smoothstep(1.6/m,0.,abs(s-.5))*.55+smoothstep(1.4/m,0.,min(abs(f.x),abs(f.y)))*.22*step(s,.5)+smoothstep(2./m,0.,g.y)*.6;c+=vec3(1.,.98,.95)*line*(.4+.6*max(0.,dot(n,-L)));}
 gl_FragColor=vec4(c*cover,cover);}`;
const foot = document.querySelector('.nk-foot'), canvas = document.createElement('canvas'); canvas.className = 'nk-foot__art'; canvas.setAttribute('aria-hidden', 'true'); foot.prepend(canvas);
const art = sheet(canvas, FS, ['size', 'dpr', 'light']), still = matchMedia('(prefers-reduced-motion: reduce)');
let strips = null, W = 0, H = 0, inView = false, raf = 0, tilt = 0, goal = 0;
function draw() {
  raf = 0; if (!W || !inView) return; tilt += (goal - tilt) * 0.12; const { gl, U } = art;
  gl.uniform1f(U.light, 0.95 + (still.matches ? 0 : Math.sin(scrollY * 0.007) * 0.9 + tilt)); art.draw(); if (Math.abs(goal - tilt) > 0.005) ask();
}
function ask() { raf ||= requestAnimationFrame(draw); }
// The ten pictures are fetched when the end of the page is near, not before (the front page already has them).
const load = () => Promise.all(Object.keys(STONE).map((name) => { const i = new Image(); i.src = `/plates/${name}-strip.webp`; return i.decode().then(() => i, () => i); }));
async function size() {
  const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || (w === W && h === H)) return; W = w; H = h; const dpr = Math.min(2, devicePixelRatio || 1);
  const pics = await (strips ??= load()); if (w !== W || h !== H) return; const c = document.createElement('canvas'); c.width = W * Math.min(1.5, dpr); c.height = H * Math.min(1.5, dpr); const x = c.getContext('2d'), sw = c.width / pics.length;
  pics.forEach((i, n) => { const z = Math.max(sw / i.naturalWidth, c.height / i.naturalHeight), iw = sw / z, ih = c.height / z; if (i.naturalWidth) x.drawImage(i, (i.naturalWidth - iw) / 2, (i.naturalHeight - ih) * 0.55, iw, ih, n * sw, 0, sw + 1, c.height); });
  canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); const { gl, U } = art; gl.uniform2f(U.size, W, H); gl.uniform1f(U.dpr, dpr); art.picture(c); const was = inView; inView = true; draw(); inView = was;
}
if (art) {
  let near = false; const ready = () => near && size();
  new IntersectionObserver((seen, watch) => { if (seen.some((e) => e.isIntersecting)) { near = true; watch.disconnect(); size(); } }, { rootMargin: '900px 0px' }).observe(canvas);
  new ResizeObserver(ready).observe(canvas); addEventListener('scroll', () => { if (inView) ask(); }, { passive: true });
  new IntersectionObserver(([e]) => { inView = e.isIntersecting; if (inView) ask(); }).observe(canvas);
  canvas.addEventListener('pointermove', (e) => { if (still.matches) return; goal = (e.clientX / W - 0.5) * 1.6; ask(); }, { passive: true });
}
