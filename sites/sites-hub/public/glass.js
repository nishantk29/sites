// Leaded glass for the top and the foot: one pane in each site's own colour, and dark red glass wherever there are words.
// It is drawn once, and again only when the light behind it moves. Nothing here is needed to read or use the page: without it the
// top and the foot are the plain dark red of site.css.
const VS = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
// edge[i]: where lead i stands, at the top (x) and the bottom (y) of the panes. Pane i lies between lead i and lead i + 1.
const FS = `precision highp float;uniform vec2 size,sun;uniform float dpr,low,night;uniform vec2 edge[12];uniform vec3 pane[11],red;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
float wave(vec2 p){return noise(p*vec2(.058,.019)+p.yx*vec2(.012,0.))+.38*noise(p*vec2(.10,.034)+7.);}
void main(){vec2 p=vec2(gl_FragCoord.x,size.y*dpr-gl_FragCoord.y)/dpr;float y=p.y/low;
 vec3 c=red;float d=1e3,side=1.,seed=0.,on=0.;
 for(int i=0;i<12;i++){float x=mix(edge[i].x,edge[i].y,y);if(p.y>low)break;float k=(p.x-x)*low/length(vec2(low,edge[i].x-edge[i].y));if(abs(k)<abs(d)){d=k;side=sign(k);}
  if(i<11&&p.x>=x&&p.x<mix(edge[i+1].x,edge[i+1].y,y)&&p.y<low){c=pane[i];on=pane[i].r<0.?0.:1.;seed=float(i);}}
 if(on<.5)c=red;
 float grey=dot(c,vec3(.3,.59,.11));if(on>.5)c=clamp(mix(vec3(grey),c,1.35),0.,1.);
 float e=abs(d),f=abs(p.y-low);vec2 n=e<f?vec2(side,0.):vec2(0.,p.y<low?-1.:1.);side=e<f?side:(p.y<low?1.:-1.);e=min(e,f);
 // Old glass is uneven, so the light behind it is seen bent.
 vec2 q=p+seed*vec2(37.,91.);float h=wave(q);vec2 slope=vec2(wave(q+vec2(1.5,0.))-h,wave(q+vec2(0.,1.5))-h);
 float bevel=smoothstep(7.5,2.,e);vec2 at=p+slope*170.+n*bevel*26.;
 vec2 g=(at-sun)/vec2(size.x*.34+90.,120.);float glow=exp(-dot(g,g));
 vec3 lit=c*(mix(.60,.44,night)+glow*mix(.44,.50,night));
 lit+=pow(glow,3.)*vec3(1.,.96,.88)*mix(.12,.09,night);
 // Long soft glints where the wavy face turns to the light.
 lit+=vec3(1.,.98,.94)*smoothstep(.018,.045,slope.x*.8+slope.y*.4)*(.10+.22*glow);
 lit*=1.+(slope.x+slope.y)*3.;
 // The bevel: bright on the side that faces the light, darker on the other.
 float face=dot(n,normalize(vec2(sun.x-p.x,-60.)));lit+=bevel*face*mix(vec3(.5),c,.5)*.42;
 // A few bubbles, as in glass made by hand.
 vec2 b=q*.09,w=floor(b);float r=length(fract(b)-.5-.3*(vec2(hash(w+2.),hash(w+5.))-.5));lit+=step(.93,hash(w))*smoothstep(.13,.09,r)*smoothstep(.03,.10,r)*.22;
 // Behind words the glass is the dark red, with only a breath of the light in it.
 vec3 calm=red*(1.+.5*glow+(slope.x+slope.y)*.55)+vec3(.9,.45,.5)*bevel*max(face,0.)*.16;
 vec3 o=mix(calm,lit,on);
 float lead=clamp((1.9-e)*dpr+.5,0.,1.);o*=1.-.45*smoothstep(4.6,1.6,e);
 vec3 came=mix(vec3(.09,.085,.10),vec3(.44,.43,.47),pow(max(0.,1.-abs(e*side+.5)/1.7),2.)*(.45+.55*glow));
 gl_FragColor=vec4(mix(o,came,lead),1.);}`;

const root = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
const NONE = [-1, 0, 0];

// Where the leads stand. The top has its panes beside the menu button. The foot has half on each side of COYG,
// leaning outwards like a rising sun; on the pages without COYG they meet in the middle.
function layout(bar, colours) {
  const box = bar.getBoundingClientRect(), at = (sel) => bar.querySelector(sel)?.getBoundingClientRect();
  const n = colours.length, edge = [], pane = [];
  if (bar.matches('.nk-top')) {
    const a = at('.nk-top__name').right - box.left + 14, b = at('.nk-nav-btn').left - box.left - 2;
    if (b - a < n * 7) return null;
    const each = Math.min((b - a) / n, 38);
    for (let i = n; i >= 0; i--) edge.push([b - each * i, b - each * i]);
    return { box, edge, pane: colours, low: box.height, sun: [b - each * n / 2, -12] };
  }
  const why = at('.why svg'), mid = box.width / 2, half = Math.ceil(n / 2), clear = why ? why.width / 2 + 14 : 0;
  // The room left on each side, shared out at the top; at the bottom the panes draw in.
  const each = Math.min((mid + 2 - clear) / half, 64), low = why ? why.bottom - box.top + 9 : 30;
  const x = (k, w) => clear + each * k * (w ? 1 - .38 * low / 88 : 1) - (w && why ? 5 : 0);
  for (let k = half; k >= (why ? 0 : 1); k--) edge.push([mid - x(k, 0), mid - x(k, 1)]);
  for (let k = 0; k <= half; k++) edge.push([mid + x(k, 0), mid + x(k, 1)]);
  if (!why) return { box, edge, pane: colours, low, sun: [mid, 0] };
  pane.push(...colours.slice(0, half), NONE, ...colours.slice(half));
  return { box, edge, pane, low, sun: [mid, low + 6] };
}

function mount(bar) {
  const canvas = document.createElement('canvas');
  canvas.className = 'pane'; canvas.setAttribute('aria-hidden', 'true');
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' });
  if (!gl) return;
  const program = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(program, s); }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.bindAttribLocation(program, 0, 'a'); gl.vertexAttribPointer(gl.getAttribLocation(program, 'a'), 2, gl.FLOAT, false, 0, 0);
  const u = (name) => gl.getUniformLocation(program, name);
  bar.prepend(canvas);
  let set = null, queued = 0, lean = 0, seen = true;
  const draw = () => {
    if (!set) return;
    gl.uniform2f(u('sun'), set.sun[0] + lean * set.box.width * .4, set.sun[1]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  // Safari can keep the picture before last on screen, so the last one is drawn twice.
  const soon = () => { if (queued || !seen) return; queued = requestAnimationFrame(() => { draw(); queued = requestAnimationFrame(() => { queued = 0; draw(); }); }); };
  const fit = () => {
    const style = getComputedStyle(root), colours = (style.getPropertyValue('--panes').match(/#[0-9a-f]{6}/gi) ?? []).slice(0, 10).map(rgb);
    set = colours.length > 1 ? layout(bar, colours) : null;
    canvas.hidden = !set;
    if (!set) return;
    const dpr = Math.min(devicePixelRatio || 1, 2), { width: w, height: h } = set.box;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
    while (set.edge.length < 12) set.edge.push([1e5, 1e5]);
    while (set.pane.length < 11) set.pane.push(NONE);
    gl.uniform2f(u('size'), w, h); gl.uniform1f(u('dpr'), dpr); gl.uniform1f(u('low'), set.low);
    gl.uniform1f(u('night'), +(getComputedStyle(bar).getPropertyValue('--night') || 0));
    gl.uniform3fv(u('red'), rgb(getComputedStyle(bar).getPropertyValue('--band').trim()));
    gl.uniform2fv(u('edge'), set.edge.flat()); gl.uniform3fv(u('pane'), set.pane.flat());
    soon();
  };
  canvas.addEventListener('webglcontextlost', () => canvas.remove());
  new ResizeObserver(fit).observe(bar);
  new MutationObserver(fit).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', fit);
  document.fonts?.ready.then(fit);
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; soon(); }).observe(bar);
  // The light behind the glass follows the pointer, or the page on a phone.
  const move = (to) => { if (calm.matches || !seen || Math.abs(to - lean) < .004) return; lean = to; soon(); };
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') move(e.clientX / innerWidth * 2 - 1); }, { passive: true });
  if (matchMedia('(pointer: coarse)').matches) addEventListener('scroll', () => move(Math.sin(scrollY / innerHeight * 3)), { passive: true });
}
for (const bar of document.querySelectorAll('.nk-top,.nk-foot')) mount(bar);
