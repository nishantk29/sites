// Reelmap in glass: a neon tube round the name and the menu, and the cinema's glass doors after rain at the end of the page.
// Every drop is a small lens, so it holds the street outside upside down. Scrolling is what makes the drops run.
import { mountGlass, night, sheet } from '../../../../packages/nk-design-system/js/glass.js';
import { software } from './marquee';

// As with the sign, nothing is drawn where there is no graphics chip to draw it: the two pieces are solid and the foot is plain.
const gl = document.createElement('canvas').getContext('webgl'), able = !!gl && !software(gl);
gl?.getExtension('WEBGL_lose_context')?.loseContext();

if (able) mountGlass({ round: 12, tint: () => [0.03, 0.1, 0.115, 0.95], tube: () => (night() ? [1, 0.23, 0.17] : [1, 0.27, 0.2]) });

const FS = `precision highp float;uniform sampler2D pic;uniform vec2 size;uniform float dpr,run;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
// The picture holds the street twice: out of focus on the left, sharp on the right.
vec3 soft(vec2 p){vec2 u=clamp(p/size,.004,.996);return texture2D(pic,vec2(u.x*.5,u.y)).rgb;}
vec3 sharp(vec2 p){vec2 u=clamp(p/size,.004,.996);return texture2D(pic,vec2(.5+u.x*.5,u.y)).rgb;}
// The nearest drop: from its middle to here, in drops, and how big it is. z is 0 where there is none.
vec3 near(vec3 best,vec2 d,float r){float l=dot(d,d)/(r*r);return l<1.&&r>best.z?vec3(d/r,r):best;}
vec3 still_(vec3 best,vec2 p,float cell,float seed,float share){vec2 g=p/cell,i=floor(g);float a=h(i+seed),b=h(i+seed+7.7),c=h(i+seed+3.1);if(a>share)return best;float r=cell*(.10+.17*c*c);vec2 m=(i+.5+(vec2(b,fract(a*17.))-.5)*.44)*cell;vec2 d=p-m;d.x*=1.08;d.y+=d.y<0.?0.:-.0;return near(best,d,r);}
void main(){vec2 p=vec2(gl_FragCoord.x,size.y*dpr-gl_FragCoord.y)/dpr;float rail=max(9.,size.y*.045);vec3 drop=vec3(0.);float clear=0.;
 drop=still_(drop,p,13.,1.,.62);drop=still_(drop,p+5.,23.,9.,.50);drop=still_(drop,p+11.,47.,21.,.42);drop=still_(drop,p+29.,83.,33.,.34);
 // The ones heavy enough to run: a head, and the clean path it has wiped with small beads left in it.
 float wide=58.;for(int k=-1;k<=1;k++){float i=floor(p.x/wide)+float(k),a=h(vec2(i,2.3)),b=h(vec2(i,8.1));float go=fract(b+run*(.35+.5*a)),y=rail+(go*1.25-.1)*(size.y-rail),x=(i+.5+(a-.5)*.5)*wide;
  float bend=sin(p.y*.045+a*40.)*3.+sin(p.y*.017+b*30.)*5.,hb=sin(y*.045+a*40.)*3.+sin(y*.017+b*30.)*5.,r=6.5+4.5*b;
  vec2 d=p-vec2(x+hb,y);d.y*=d.y<0.?.62:1.;drop=near(drop,d,r);
  float up=y-p.y,path=smoothstep(r*.72,r*.45,abs(p.x-x-bend))*step(0.,up)*smoothstep(size.y*(.35+.4*a),0.,up);clear=max(clear,path);
  float bead=11.+6.*a,bi=floor(p.y/bead),br=1.1+2.*h(vec2(i,bi));if(up>r&&path>0.&&h(vec2(bi,i))>.35)drop=near(drop,p-vec2(x+bend+(h(vec2(bi,i+5.))-.5)*3.,(bi+.5)*bead),br);}
 // Misted glass between the drops, clean where one has run.
 float n=h(floor(p*1.5));vec3 mist=soft(p)*.80+vec3(.045,.075,.085)*(.8+.4*n);vec3 c=mix(mist,sharp(p)*1.02,clear*.82);
 if(drop.z>0.){vec2 q=drop.xy;float l=length(q),z=sqrt(max(0.,1.-l*l));
  // Upside down, and the whole street in one drop.
  vec2 at=vec2(p.x-q.x*size.y*.62,size.y*(.54-q.y*.44));vec3 s=sharp(at)*1.18+soft(at)*.22;
  s*=mix(1.,.30,smoothstep(.62,1.,l)*(.55-.45*q.y));s+=vec3(.70,.86,.90)*smoothstep(.55,1.,l)*max(0.,q.y)*.34;
  s+=vec3(1.,.98,.94)*exp(-dot(q-vec2(-.32,-.42),q-vec2(-.32,-.42))*26.)*.85*smoothstep(2.,4.,drop.z);
  c=mix(c,s,clamp((1.-l)*drop.z*dpr*.8,0.,1.));}
 else{c*=.97;}
 // The top rail of the doors: red enamel between two lines of brass.
 if(p.y<rail){float v=p.y/rail;c=vec3(.56,.05,.06)*(1.15-.65*v)+vec3(.35,.12,.10)*exp(-pow((v-.32)*9.,2.));float b=min(p.y,rail-p.y);c=mix(c,vec3(.93,.70,.36)*(1.15-.4*v),smoothstep(2.1,1.5,b));}
 else c*=.62+.38*smoothstep(0.,9.,p.y-rail);
 c=mix(c,vec3(.0196,.0588,.0784),smoothstep(size.y*.80,size.y,p.y));gl_FragColor=vec4(c,1.);}`;

type Lamp = [number, number, number, string];

/** The street outside: another cinema over the road, windows, traffic lights and cars, and all of it again in the wet road. */
function street(w: number, h: number, dark: boolean): HTMLCanvasElement {
  const c = document.createElement('canvas'), k = Math.min(1.25, devicePixelRatio || 1), one = document.createElement('canvas');
  one.width = Math.round(w * k); one.height = Math.round(h * k); c.width = one.width * 2; c.height = one.height;
  const x = one.getContext('2d')!; x.scale(k, k);
  let seed = 5; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const road = h * 0.6, lamps: Lamp[] = [], lamp = (lx: number, ly: number, r: number, tone: string) => { lamps.push([lx, ly, r, tone]); };
  const sky = x.createLinearGradient(0, 0, 0, road); sky.addColorStop(0, dark ? '#04121b' : '#17495c'); sky.addColorStop(1, dark ? '#0d3340' : '#5b8d93'); x.fillStyle = sky; x.fillRect(0, 0, w, road);
  // the houses, with some windows lit
  for (let at = -20; at < w;) { const wide = 46 + rnd() * 70, top = h * (0.12 + rnd() * 0.2); x.fillStyle = dark ? '#071a22' : '#123844'; x.fillRect(at, top, wide - 3, road - top); for (let wy = top + 10; wy < road - 26; wy += 17) for (let wx = at + 8; wx < at + wide - 14; wx += 15) if (rnd() < 0.3) { x.fillStyle = rnd() < 0.7 ? '#ffc877' : '#9fe3e6'; x.fillRect(wx, wy, 7, 9); if (rnd() < 0.4) lamp(wx + 3, wy + 4, 5, '255,196,112'); } at += wide; }
  // the cinemas over the road, one about every 420 pixels
  const many = Math.max(1, Math.round(w / 420));
  for (let i = 0; i < many; i++) {
    const cx = ((i + 0.5) * w) / many + (many > 1 ? 0 : w * 0.06), half = Math.min(118, w * 0.27), top = h * 0.27, tall = h * 0.13;
    x.fillStyle = '#8c1019'; x.fillRect(cx - half, top, half * 2, tall); x.fillStyle = '#fff0cf'; x.fillRect(cx - half + 8, top + 7, half * 2 - 16, tall - 14);
    x.fillStyle = '#a5101c'; for (let j = 0; j < 9; j++) x.fillRect(cx - half * 0.72 + j * half * 0.16, top + tall * 0.33, half * 0.1, tall * 0.34);
    const doors = x.createLinearGradient(0, top + tall, 0, road); doors.addColorStop(0, '#ffd48a'); doors.addColorStop(1, '#b4571f'); x.fillStyle = doors; x.fillRect(cx - half * 0.7, top + tall + 3, half * 1.4, road - top - tall - 3);
    x.fillStyle = '#3a130d'; for (let j = -2; j <= 2; j++) x.fillRect(cx + j * half * 0.28 - 1.5, top + tall + 3, 3, road - top - tall);
    for (let j = 0; j <= 14; j++) for (const by of [top, top + tall]) { const bx = cx - half + (j * half) / 7; x.fillStyle = '#fff3d0'; x.beginPath(); x.arc(bx, by, 3, 0, 7); x.fill(); if (j % 2 === 0) lamp(bx, by, 9, '255,186,96'); }
    x.fillStyle = '#ff4433'; x.fillRect(cx - 7, h * 0.08, 14, top - h * 0.08); lamp(cx, h * 0.12, 14, '255,72,56'); lamp(cx, h * 0.2, 14, '255,72,56');
  }
  for (let i = 0; i < w / 120; i++) { const lx = rnd() * w, kind = Math.floor(rnd() * 4), tone = ['255,236,200', '255,64,50', '70,224,190', '116,212,218'][kind]!, ly = kind === 2 || kind === 3 ? h * (0.3 + rnd() * 0.15) : road - 6; for (const off of kind < 2 ? [-9, 9] : [0]) { x.fillStyle = `rgb(${tone})`; x.beginPath(); x.arc(lx + off, ly, 4, 0, 7); x.fill(); lamp(lx + off, ly, 12, tone); } }
  // the wet road gives it all back, drawn out long
  x.save(); x.beginPath(); x.rect(0, road, w, h - road); x.clip(); x.translate(0, road); x.scale(1, -1.15); x.drawImage(one, 0, 0, one.width, road * k, 0, -road, w, road); x.restore();
  x.fillStyle = dark ? 'rgba(3,14,20,.42)' : 'rgba(6,28,36,.42)'; x.fillRect(0, road, w, h - road);
  for (const [lx, ly, r, tone] of lamps) { const f = x.createLinearGradient(0, road, 0, road + (h - road) * 0.9); f.addColorStop(0, `rgba(${tone},.34)`); f.addColorStop(1, `rgba(${tone},0)`); x.fillStyle = f; x.fillRect(lx - r * 0.32, road + (road - ly) * 0.1, r * 0.64, h - road); }
  // out of focus: made very small and stretched again, then each light as a soft disc
  const y = c.getContext('2d')!, small = document.createElement('canvas'), tiny = document.createElement('canvas');
  small.width = Math.max(8, Math.round(w / 9)); small.height = Math.max(8, Math.round(h / 9)); small.getContext('2d')!.drawImage(one, 0, 0, small.width, small.height);
  tiny.width = Math.max(6, Math.round(w / 20)); tiny.height = Math.max(6, Math.round(h / 20)); tiny.getContext('2d')!.drawImage(small, 0, 0, tiny.width, tiny.height);
  y.imageSmoothingQuality = 'high'; y.drawImage(tiny, 0, 0, one.width, one.height); y.save(); y.beginPath(); y.rect(0, 0, one.width, one.height); y.clip(); y.scale(k, k); y.globalCompositeOperation = 'lighter';
  for (const [lx, ly, r, tone] of lamps) for (const [by, a] of [[ly, 0.26], [road + (road - ly) * 1.1, 0.09]] as const) { const size = r * 1.35; y.fillStyle = `rgba(${tone},${a})`; y.beginPath(); y.arc(lx, by, size, 0, 7); y.fill(); y.strokeStyle = `rgba(${tone},${a * 0.8})`; y.lineWidth = 1.2; y.stroke(); }
  y.restore(); y.drawImage(one, one.width, 0);
  return c;
}

const canvas = document.createElement('canvas'), foot = document.querySelector('.nk-foot')!;
canvas.className = 'nk-foot__art'; canvas.setAttribute('aria-hidden', 'true'); if (able) foot.prepend(canvas);
const art = able ? sheet(canvas, FS, ['size', 'dpr', 'run']) : null, still = matchMedia('(prefers-reduced-motion: reduce)');
let W = 0, H = 0, inView = false, raf = 0, was: boolean | null = null, run = 0.3;
function draw(): void {
  raf = 0; if (!art || !W || !inView) return;
  const dark = night(); if (dark !== was) { was = dark; art.picture(street(W, H, dark)); }
  const r = canvas.getBoundingClientRect(), to = still.matches ? 0.3 : 0.3 - (r.top - innerHeight * 0.4) / 900; run += (to - run) * (still.matches ? 1 : 0.14); if (Math.abs(to - run) < 0.0008) run = to;
  art.gl.uniform1f(art.U.run!, run); art.draw(); if (run !== to) ask();
}
function ask(): void { raf ||= requestAnimationFrame(draw); }
function size(): void {
  const w = canvas.clientWidth, h = canvas.clientHeight; if (!art || !w || (w === W && h === H)) return; W = w; H = h; const dpr = Math.min(2, devicePixelRatio || 1); canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
  art.gl.uniform2f(art.U.size!, W, H); art.gl.uniform1f(art.U.dpr!, dpr); was = null; const v = inView; inView = true; draw(); inView = v;
}
if (art) {
  new ResizeObserver(size).observe(canvas); size(); addEventListener('scroll', () => { if (inView) ask(); }, { passive: true });
  new IntersectionObserver(([e]) => { inView = !!e?.isIntersecting; if (inView) ask(); }).observe(canvas);
  new MutationObserver(ask).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] }); matchMedia('(prefers-color-scheme: dark)').addEventListener('change', ask);
}
