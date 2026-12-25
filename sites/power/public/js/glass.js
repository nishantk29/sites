// Power in glass: the name and the menu are glass fuses with copper ends, and the page ends on a line of green glass insulators.
// Thick glass turns what is behind it upside down, so each one holds the hills and towers the wrong way up.
import { mountGlass, night, sheet } from '../ds/js/glass.js';
mountGlass({ round: 8, caps: 9, tint: () => (night() ? [0.05, 0.22, 0.18, 0.9] : [0.05, 0.27, 0.22, 0.94]) });

const FS = `precision highp float;uniform sampler2D pic;uniform vec2 size;uniform float dpr,at,many,dark;
const vec3 COPPER=vec3(.93,.52,.27);
// Half the insulator's width at each height, 0 at the crown and 1 at the foot: dome, groove for the wire, shoulder, skirt.
float wide(float v){float dome=.235*sqrt(max(0.,1.-pow(max(0.,.2-v)/.2,2.)));float groove=.065*exp(-pow((v-.31)/.05,2.));float skirt=.055*smoothstep(.38,.46,v)+.05*smoothstep(.55,.60,v)+.10*smoothstep(.58,.98,v)-.05*smoothstep(.965,1.,v);return dome-groove+skirt;}
vec3 back(vec2 p){return texture2D(pic,clamp(p/size,.002,.998)).rgb;}
// The wire hangs between the insulators, lowest half way.
float wireY(float x,float pitch,float y){float m=abs(fract(x/pitch)-.5)-.5;return y+pitch*.075*(1.-4.*m*m);}
void main(){vec2 p=vec2(gl_FragCoord.x,size.y*dpr-gl_FragCoord.y)/dpr;float pitch=size.x/many,arm=size.y*.13,tall=min(size.y*.66,pitch*1.12),foot=size.y-arm+tall*.03,crown=foot-tall;
 float cell=floor(p.x/pitch),mid=(cell+.5)*pitch,v=(p.y-crown)/tall,x=(p.x-mid)/tall;vec3 c=back(p);
 float groove=crown+tall*.31,go=exp(-pow((p.x-at*size.x)/(size.x*.13),2.)),px=1./dpr;
 // The wire between the poles, lit where the current is.
 float wy=wireY(p.x,pitch,groove),wt=max(1.8,tall*.017),dw=abs(p.y-wy);
 c=mix(c,COPPER*(.35+.8*clamp(1.-(p.y-wy+wt)/(2.*wt),0.,1.))+vec3(1.,.62,.3)*go*.6,1.-smoothstep(wt-px*.5,wt+px*.5,dw));c+=vec3(1.,.55,.2)*go*exp(-dw/(tall*.05))*mix(.2,.5,dark);
 // The arm they stand on.
 if(p.y>size.y-arm){float a=(p.y-size.y+arm)/arm;c=mix(vec3(.17,.23,.22),vec3(.05,.09,.085),a)+vec3(.35,.42,.4)*exp(-pow(a*12.,2.))*.7;float s=exp(-pow(x/.42,2.));c*=1.-.55*s*smoothstep(.6,0.,a);c+=vec3(.1,.5,.38)*s*.22*(.35+go)*smoothstep(1.,.0,a);}
 float r=v>0.&&v<1.?wide(v):0.;float edge=(r-abs(x))*tall;
 if(v>-.01&&v<1.&&r>0.){float cover=clamp(edge*dpr+.5,0.,1.);float u=clamp(x/r,-1.,1.),e=.012,sl=(wide(min(v+e,.999))-wide(max(v-e,.0)))/(2.*e);
  float z=sqrt(max(0.,1.-u*u));vec3 n=normalize(vec3(u,-sl*(.35+.65*z),z+.02));
  // Through the middle the view is upside down and small; toward the sides it is pulled in from far away.
  vec2 far=vec2(mid-(p.x-mid)*(1.3+1.5*u*u)-n.x*n.x*n.x*tall*.7,mix(size.y*.50,size.y*.38-(v-.5)*size.y*.8,.86)-n.y*tall*.3);
  vec3 g=vec3(back(far+vec2(2.*u,0.)).r,back(far).g,back(far-vec2(2.*u,0.)).b);
  float thick=.35+.65*pow(abs(u),2.4)+.35*smoothstep(.5,.59,v)*(1.-smoothstep(.6,.78,v));
  // Bottle green: the longer the way through, the less red comes out.
  g=g*exp(-thick*vec3(1.9,.52,.80))*1.12+vec3(.0,.075,.055)*thick;
  // The threaded hole for the pin, seen through the glass, as rings.
  float pin=smoothstep(.115,.085,abs(x))*smoothstep(.2,.26,v);float ring=sin(v*150.);g=mix(g,g*(.62+.2*ring)+vec3(.02,.06,.05),pin*.45);
  g+=vec3(1.,.55,.22)*go*(.55*exp(-pow((v-.31)/.13,2.))+.16);
  float l1=exp(-pow((u+.52-n.y*.12)*8.5,2.)),l2=exp(-pow((u-.72)*13.,2.));g+=vec3(.92,1.,.97)*(l1*.62+l2*.26)*smoothstep(0.,.1,v)*(1.-.75*smoothstep(.9,1.,v))*mix(1.,.62,dark);
  g+=vec3(.85,1.,.95)*exp(-pow((v-.075)/.03,2.))*exp(-pow((u+.2)*2.2,2.))*.7*mix(1.,.6,dark);
  g+=vec3(.6,1.,.86)*(.42*smoothstep(3.,0.,edge)+.36*exp(-pow((v-.575)/.012,2.))+.3*exp(-pow((v-.965)/.018,2.)));
  g*=1.-.35*smoothstep(2.,.0,edge)*step(0.,x);c=mix(c,g,cover);
  // The turn of wire that ties the line into the groove.
  float t=(p.y-groove-z*tall*.022)/wt;if(abs(t)<1.35){float w=1.-smoothstep(1.,1.3,abs(t));c=mix(c,COPPER*(.3+.95*exp(-pow((t+.35)*1.6,2.)))*(.55+.5*z)+vec3(1.,.6,.3)*go*.65,w*cover);}
 }
 // The sky has no top edge: it thins into the page above it. What stands in front of it does not.
 float haze=smoothstep(0.,size.y*.42,p.y),solid=max(1.-smoothstep(wt-px*.5,wt+px*.5,dw),r>0.?clamp(edge*dpr+.5,0.,1.):0.);
 float al=max(haze,solid);gl_FragColor=vec4(c*al,al);}`;

// The country behind: sky, hills, a line of towers walking away, and lit windows at night. Drawn once, then bent by the shader.
function country(w, h, dark) {
  const c = document.createElement('canvas'), k = Math.min(1.5, devicePixelRatio || 1); c.width = w * k; c.height = h * k; const x = c.getContext('2d'); x.scale(k, k);
  const sky = x.createLinearGradient(0, 0, 0, h * 0.8); for (const [at, tone] of dark ? [[0, '#05201d'], [0.55, '#0c3b3a'], [0.85, '#3c5a48'], [1, '#b98446']] : [[0, '#8fc3d2'], [0.6, '#cfe4df'], [1, '#fbe9c4']]) sky.addColorStop(at, tone);
  x.fillStyle = sky; x.fillRect(0, 0, w, h);
  const hill = (base, high, wave, tone) => { x.fillStyle = tone; x.beginPath(); x.moveTo(0, h); for (let i = 0; i <= w; i += 6) x.lineTo(i, h * base - Math.sin(i / wave + base * 9) * h * high - Math.sin(i / wave * 2.3) * h * high * 0.4); x.lineTo(w, h); x.fill(); };
  hill(0.72, 0.05, 150, dark ? '#0f3a33' : '#86b3a3');
  const gap = Math.max(120, w / 9), tower = (at, foot, s) => { x.save(); x.translate(at, foot); x.scale(s, s); x.beginPath(); x.moveTo(-9, 0); x.lineTo(-2.5, -62); x.lineTo(0, -74); x.lineTo(2.5, -62); x.lineTo(9, 0); for (const [y, r] of [[-62, 15], [-50, 19], [-38, 15]]) { x.moveTo(-r, y); x.lineTo(r, y); } x.moveTo(-8, -6); x.lineTo(5, -28); x.lineTo(-4, -46); x.moveTo(8, -6); x.lineTo(-5, -28); x.lineTo(4, -46); x.stroke(); x.restore(); };
  x.strokeStyle = dark ? '#061512' : '#2c4b47'; x.lineWidth = 1.7; const s = h / 190;
  for (let i = -0.3; i * gap < w + gap; i++) { tower(i * gap, h * 0.76, s); for (const [y, r] of [[-62, 15], [-50, 19], [-38, 15]]) for (const side of [-1, 1]) { x.save(); x.lineWidth = 0.7; x.beginPath(); x.moveTo((i * gap) + r * side * s, h * 0.76 + y * s); x.quadraticCurveTo((i + 0.5) * gap + r * side * s, h * 0.76 + (y + 17) * s, (i + 1) * gap + r * side * s, h * 0.76 + y * s); x.stroke(); x.restore(); } }
  hill(0.83, 0.03, 95, dark ? '#06231e' : '#3f7c68');
  if (dark) for (let i = 0; i < w / 7; i++) { const a = Math.sin(i * 91.7) * 0.5 + 0.5, b = Math.sin(i * 37.3) * 0.5 + 0.5; x.fillStyle = b > 0.7 ? '#ffe9b8' : '#ffb14a'; x.fillRect(a * w, h * (0.8 + b * 0.07), 2.4, 2); }
  return c;
}

const canvas = document.createElement('canvas'); canvas.className = 'nk-foot__art'; canvas.setAttribute('aria-hidden', 'true'); const foot = document.querySelector('.nk-foot'); foot.prepend(canvas);
const art = sheet(canvas, FS, ['size', 'dpr', 'at', 'many', 'dark']), still = matchMedia('(prefers-reduced-motion: reduce)');
// The sky fades into whatever colour the page ends on, which differs from page to page.
function above() {
  let tone = ''; const clear = /^rgba\(.*, 0\)$|^transparent$/;
  for (let e = foot.previousElementSibling; e; e = [...e.children].findLast((n) => n.offsetHeight)) { const c = getComputedStyle(e).backgroundColor; if (!clear.test(c)) tone = c; }
  canvas.style.backgroundColor = tone || getComputedStyle(document.body).backgroundColor;
}
let W = 0, H = 0, inView = false, raf = 0, was = null, spot = 0.5, goal = 0.5;
// The current is where you have scrolled to: it runs along the wire as the end of the page comes up, and rests in the middle.
function draw() {
  raf = 0; if (!W || !inView) return; const r = canvas.getBoundingClientRect(), up = Math.max(0, Math.min(1, (innerHeight - r.top) / (r.height + 130)));
  const to = still.matches ? 0.5 : goal === 0.5 ? up * 1.2 - 0.5 : goal; spot += (to - spot) * (still.matches ? 1 : 0.18);
  const dark = night(); if (dark !== was) { was = dark; above(); art.picture(country(W, H, dark)); art.gl.uniform1f(art.U.dark, dark ? 1 : 0); }
  art.gl.uniform1f(art.U.at, spot); art.draw(); if (Math.abs(to - spot) > 0.002) ask();
}
function ask() { raf ||= requestAnimationFrame(draw); }
function size() {
  const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || (w === W && h === H)) return; W = w; H = h; const dpr = Math.min(2, devicePixelRatio || 1); canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
  const { gl, U } = art; gl.uniform2f(U.size, W, H); gl.uniform1f(U.dpr, dpr); gl.uniform1f(U.many, Math.max(3, Math.round(W / Math.max(118, H * 0.72)))); was = null; const v = inView; inView = true; draw(); inView = v;
}
if (art) {
  new ResizeObserver(size).observe(canvas); size(); addEventListener('scroll', () => { if (inView) ask(); }, { passive: true });
  new IntersectionObserver(([e]) => { inView = e.isIntersecting; if (inView) ask(); }).observe(canvas);
  canvas.addEventListener('pointermove', (e) => { if (still.matches) return; goal = e.clientX / W; ask(); }, { passive: true }); canvas.addEventListener('pointerleave', () => { goal = 0.5; ask(); });
  new MutationObserver(ask).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] }); matchMedia('(prefers-color-scheme: dark)').addEventListener('change', ask);
}
