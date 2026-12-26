// A river seen from straight above: flat bands of colour that slide along the channel, on solid land.
// One WebGL triangle and one shader. If WebGL is missing or the context is lost, the canvas goes and the flat channel in
// guide.css stays. The water rests when nobody has touched the page for a while, and never moves under reduced motion.
const FRAG = `precision highp float;
uniform vec2 res; uniform float dpr, time, front, len, base, half0, amp, off, vert, longp, red, dark, mouth, pool, share, ph;
uniform vec2 split, turn, slide; uniform vec4 stir; uniform vec3 zc[6]; uniform float ze[6];
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return noise(p)*.55+noise(p*2.1+7.)*.3+noise(p*4.3+3.)*.15;}
float bend(float s){return amp*(sin(s*6.2832/len*(longp>.5?1.:1.15)+.6+ph)*.62+sin(s*6.2832/len*2.3+2.+ph*1.7)*.3)-slide.y*smoothstep(slide.x,slide.x+260.,s);}
float width(float s){return half0*(1.+.12*sin(s*.011+1.)+.07*sin(s*.027));}
vec3 px(vec3 c,vec3 d,float a){return mix(c,d,clamp(a,0.,1.));}
void main(){
 vec2 p=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y)/dpr;
 float s=vert>.5?p.y+off:p.x; float down=s; float c=vert>.5?p.x:p.y;
 float mid=base+bend(s); float w=width(s); float d; float u; float seed=0.; float sl=bend(s+1.)-bend(s-1.); sl*=.5; float cs=1./sqrt(1.+sl*sl);
 u=(c-mid)*cs;  d=abs(u)-w;
 // on a phone the river comes in from the side and leaves by it
 if(s<turn.x||s>turn.y){
  float top=step(s,turn.x); float at=mix(turn.y,turn.x,top); float R=72.; float sg=mix(1.,-1.,top); w=width(at);
  vec2 q=vec2(c-(base+bend(at)-R),(s-at)*sg); float al;
  if(q.x>0.){float l=length(q);u=l-R;al=R*atan(q.y,q.x);}else{u=q.y-R;al=R*1.5708-q.x;}
  d=abs(u)-w; s=at+sg*al;
 }
 // the mouth: one river becomes five
 if(longp<.5&&s>mouth){
  float t=clamp((s-mouth)/(len-mouth),0.,1.2); float e=t*t*(3.-2.*min(t,1.)); d=1e5;
  for(int i=0;i<5;i++){float k=float(i)-2.; float m=mid+k*(w*.19+e*w*.85)+sin(s*.017+k*2.1)*w*.16*t; float ww=mix(w*.62,w*.3,min(1.,t*1.6))*(1.-.12*abs(k)*t); float q=abs(c-m)-ww; if(q<d){d=q;u=mix(c-mid,c-m,min(1.,t*5.));seed=k*3.*t;}}
 }
 // where a cost divides, the river divides in the same proportion
 float t0=smoothstep(split.x,split.x+150.,s)*(1.-smoothstep(split.y-150.,split.y,s));
 if(t0>.001){
  float full=w*2.; float a=full*share*.5; float b=full*(1.-share)*.5; float gap=t0*w*.4;
  float ca=mid-w+a-gap*.6; float cb=mid+w-b+gap*.8; float q1=abs(c-ca)-a; float q2=abs(c-cb)-b;
  float dd=min(q1,q2); if(t0<.12) dd=mix(d,dd,t0/.12); d=dd; if(q2<q1){u=c-cb;seed=5.*t0;}else u=c-ca; u=mix(c-mid,u,min(1.,t0*4.));
 }
 // the banks wander by a few pixels, which only matters near them
 if(d<56.) d+=((noise(vec2(s*.02,c*.02))-.5)*10.+(noise(vec2(s*.07,c*.07))-.5)*4.)*.55;
 // the land changes colour with each place the river passes
 vec3 land=zc[0]; float lip=0.; float edgeNear=1e6; for(int i=0;i<5;i++) edgeNear=min(edgeNear,abs(down-ze[i]));
 if(edgeNear<32.) lip=(noise(vec2(c*.012,3.))-.5)*48.+(noise(vec2(c*.05,9.))-.5)*12.;
 for(int i=1;i<6;i++) land=mix(land,zc[i],clamp((down+lip-ze[i-1])*dpr,0.,1.));
 // most of the page is plain land: past the last shoreline there is nothing left to work out
 if(d>47.){gl_FragColor=vec4(land,1.);return;}
 vec3 l2=dark>.5?land*1.35+.012:mix(land,pow(land,vec3(1.5)),.7);
 vec3 l3=dark>.5?land*1.75+.025:pow(land,vec3(1.95));
 vec3 bed=dark>.5?vec3(.13,.13,.33):vec3(.83,.53,.05);
 vec3 bed2=dark>.5?vec3(.16,.165,.4):vec3(.88,.6,.09);
 vec3 a0=dark>.5?vec3(.09,.2,.74):vec3(.05,.13,.5), a1=dark>.5?vec3(.16,.33,.95):vec3(.09,.21,.72), a2=dark>.5?vec3(.27,.47,1.):vec3(.14,.3,.89), a3=dark>.5?vec3(.55,.74,1.):vec3(.36,.58,1.), a4=vec3(.95,.98,1.);
 vec3 r0=vec3(.42,.02,.06), r1=vec3(.62,.04,.08), r2=vec3(.82,.07,.1), r3=vec3(.96,.3,.28);
 float rr=smoothstep(red*1.3-.15,red*1.3-.3,s/len*(longp>.5?0.:1.))*step(.001,red); a0=mix(a0,r0,rr);a1=mix(a1,r1,rr);a2=mix(a2,r2,rr);a3=mix(a3,r3,rr);
 vec3 col=land;
 // shorelines, as on a chart
 col=px(col,l2,.5+(46.-d)); col=px(col,land,.5+(43.-d)); col=px(col,l2,.5+(30.-d)); col=px(col,l3,.5+(14.-d));
 if(d>.5){gl_FragColor=vec4(col,1.);return;}
 float fr=front+(noise(vec2(c*.05,time*.8))-.5)*34.-u*u/(w*w)*16.;
 float wet=clamp((fr-s)*.8,0.,1.);
 // dry bed
 float cr=fbm(vec2(s*.012,u*.07)); vec3 dry=mix(bed,bed2,step(.5,cr));
 // moving water
 vec2 push=vec2(0.); vec2 sp=vec2(s,c)-stir.xy; float g=exp(-dot(sp,sp)/3600.); push=stir.zw*g;
 float near=smoothstep(-260.,0.,s-front)*pool; float edge=clamp(-d/w,0.,1.);
 float run=s-time*(120.); float y=u-push.y*1.2+seed*40.;
 float warp=fbm(vec2(run*.006-push.x*.01,y*.018))*2.-1.;
 float n=fbm(vec2(run*mix(.0052,.008,near)-push.x*.012,y*.05+warp*1.3));
 n+=edge*.1-near*.05+g*length(stir.zw)*.004;
 float e=.012; vec3 wa=a0; wa=mix(wa,a1,smoothstep(.36-e,.36+e,n)); wa=mix(wa,a2,smoothstep(.47-e,.47+e,n)); wa=mix(wa,a3,smoothstep(.635-e,.635+e,n)); wa=mix(wa,a4,smoothstep(.72-e,.72+e,n));
 float ln=1.+5.*smoothstep(.3,.75,noise(vec2(run*.022,seed+step(0.,u)*9.))); wa=mix(wa,a4,smoothstep(-ln-1.,-ln,d));
 float foam=smoothstep(-46.,-4.,s-fr)*step(.42,noise(vec2(run*.05+time,c*.09))+(s-fr+46.)*.008)*step(s,fr)*(1.-pool*.45); wa=mix(wa,a4,foam);
 vec3 inside=mix(dry,wa,wet); col=px(col,inside,.5-d);
 gl_FragColor=vec4(col,1.);
}`;
const REST_AFTER = 25000;
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const night = matchMedia('(prefers-color-scheme: dark)');
const root = document.documentElement;
const isDark = () => (root.dataset.theme || (night.matches ? 'dark' : 'light')) === 'dark';

/** The channel's middle and half width at a distance along it; the shader holds the same curve. */
export function channel({ len, base, amp, half, long, phase, slide }, s) {
  const t = slide ? Math.max(0, Math.min(1, (s - slide[0]) / 260)) : 0;
  const k = 6.2832 / len;
  return {
    mid: base - (slide ? slide[1] : 0) * t * t * (3 - 2 * t) + amp * (Math.sin(s * k * (long ? 1 : 1.15) + 0.6 + phase) * 0.62 + Math.sin(s * k * 2.3 + 2 + phase * 1.7) * 0.3),
    half: half * (1 + 0.12 * Math.sin(s * 0.011 + 1) + 0.07 * Math.sin(s * 0.027)),
  };
}

const landColour = (name) => {
  const hex = getComputedStyle(root).getPropertyValue(`--land-${name}`).trim();
  return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
};

function program(g) {
  const shader = (type, text) => {
    const o = g.createShader(type);
    g.shaderSource(o, text);
    g.compileShader(o);
    return o;
  };
  const p = g.createProgram();
  g.attachShader(p, shader(g.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'));
  g.attachShader(p, shader(g.FRAGMENT_SHADER, FRAG));
  g.bindAttribLocation(p, 0, 'a');
  g.linkProgram(p);
  if (!g.getProgramParameter(p, g.LINK_STATUS)) return null;
  g.useProgram(p);
  g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer());
  g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
  g.enableVertexAttribArray(0);
  g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
  return p;
}

export class River {
  /**
   * long: the river runs down the page and the canvas follows the scroll (off). Otherwise it crosses the front page.
   * measure(river): sets len, base, half, amp, gates and so on for the current size; place(river): moves the labels.
   */
  constructor(canvas, { long = false, phase = 0, measure, place = () => {} }) {
    Object.assign(this, { canvas, long, phase, measure, place, gates: [], zones: [{ land: 'city', to: 1e6 }], goal: 0, front: 0, off: 0, red: 0, redNow: 0, split: null, turn: null, slide: null, mouth: 1e6, share: 0.5, time: 20, stir: [0, 0, 0, 0], pool: 0, speed: 1, touched: performance.now(), on: true, raf: 0, last: 0 });
    const g = this.g = canvas.getContext('webgl', { antialias: false, powerPreference: 'low-power' });
    this.zoom = 1;
    this.p = g && program(g);
    if (!this.p) return this.lose();
    this.u = {};
    canvas.addEventListener('webglcontextlost', () => this.lose());
    new IntersectionObserver(([e]) => { this.on = e.isIntersecting; this.wake(); }).observe(canvas);
    new ResizeObserver(() => this.resize()).observe(this.box = canvas.parentElement);
    const recolour = () => { this.colours = null; this.wake(); };
    // Its own query: Chromium drops the change event on one whose .matches is read every frame, as isDark() reads night.
    matchMedia('(prefers-color-scheme: dark)').addEventListener('change', recolour);
    new MutationObserver(recolour).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
    document.addEventListener('visibilitychange', () => this.wake());
    ['pointermove', 'pointerdown', 'keydown', 'scroll'].forEach((t) => addEventListener(t, () => { this.touched = performance.now(); this.wake(); }, { passive: true }));
    addEventListener('pointermove', (e) => this.push(e), { passive: true });
  }

  /** No WebGL: without its canvas a page falls back to the flat channel in guide.css. */
  lose() {
    this.g = null;
    this.canvas.remove();
  }

  /** The water parts round a finger or the mouse. */
  push(e) {
    if (!this.on || !this.w) return;
    const r = this.box.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    const s = (this.vertical ? [y + this.off, x] : [x, y]).map((n) => n / this.zoom);
    const was = this.was;
    const pull = (now, d) => Math.max(-60, Math.min(60, now + d * 1.4));
    if (was) { this.stir[2] = pull(this.stir[2], s[0] - was[0]); this.stir[3] = pull(this.stir[3], s[1] - was[1]); }
    this.stir[0] = s[0];
    this.stir[1] = s[1];
    this.was = s;
  }

  resize() {
    const w = this.box.clientWidth;
    const h = this.box.clientHeight;
    if (!w || !h) return;
    const phone = innerWidth <= 900;
    // A phone shows the river twice life size, and flat bands of colour need no more than one dot to a point there.
    Object.assign(this, { w, h, phone, vertical: this.long || phone, dpr: Math.min(phone ? 1 : 1.25, devicePixelRatio), zoom: phone ? 2 : 1 });
    const cw = Math.round(w * this.dpr);
    const ch = Math.round(h * this.dpr);
    if (this.canvas.width !== cw || this.canvas.height !== ch) { this.canvas.width = cw; this.canvas.height = ch; }
    this.g?.viewport(0, 0, cw, ch);
    this.measure(this);
    if (this.front > 1) this.front = this.aim();
    this.place(this);
    // A new size empties the canvas: draw now, or the river blinks out for a frame.
    if (this.g) this.draw();
    this.wake();
  }

  point(s) {
    const { mid, half } = channel(this, s);
    return this.vertical ? { x: mid, y: s, half } : { x: s, y: mid, half };
  }

  /** The two leaves of a gate as styles: they meet across the channel and swing downstream as open goes from 0 to 1. */
  leaves(s, open) {
    const p = this.point(s);
    const q = this.point(s + 2);
    const across = Math.atan2(q.y - p.y, q.x - p.x) + Math.PI / 2;
    const reach = p.half + 8;
    return [1, -1].map((k) => ({
      width: `${reach}px`,
      left: `${p.x + k * Math.cos(across) * reach}px`,
      top: `${p.y - this.off + k * Math.sin(across) * reach - 6.5}px`,
      transform: `rotate(${across + (k > 0 ? Math.PI : 0) - k * 1.45 * open}rad)`,
    }));
  }

  aim() { return this.goal === Infinity ? this.len + 300 : (this.gates[this.goal] ?? 0) - 4; }

  wake() {
    if (this.raf || !this.on || document.hidden || !this.g || !this.w) return;
    this.last = performance.now();
    this.raf = requestAnimationFrame((t) => this.tick(t));
  }

  tick(t) {
    this.raf = 0;
    if (!this.g) return;
    const dt = Math.min(0.05, Math.max(0, (t - this.last) / 1000) || 0.016);
    this.last = t;
    const busy = this.step(dt);
    this.draw();
    if (busy && this.on && !this.raf) this.raf = requestAnimationFrame((n) => this.tick(n));
  }

  /** Moves everything on by dt seconds. Returns false when there is nothing left to move. */
  step(dt) {
    const still = calm.matches;
    let held = 0;
    if (!this.long) {
      const d = this.aim() - this.front;
      this.front += still ? d : Math.sign(d) * Math.min(Math.abs(d), Math.max(60, Math.abs(d) * 1.9) * dt);
      held = Math.abs(d) < 60 && this.goal !== Infinity ? 1 : 0;
      this.moving = Math.abs(d) > 1;
    }
    const rest = performance.now() - this.touched > REST_AFTER && !this.moving;
    this.speed += ((rest ? 0 : 1) - this.speed) * Math.min(1, dt * 1.2);
    this.pool += (held - this.pool) * Math.min(1, dt * 2);
    const r = this.red - this.redNow;
    this.redNow = still ? this.red : this.redNow + Math.sign(r) * Math.min(Math.abs(r), dt * 0.7);
    if (!still) this.time += dt * this.speed * (1 - this.pool * 0.72);
    this.stir[2] *= 0.95;
    this.stir[3] *= 0.95;
    return !still && !(rest && this.speed < 0.02);
  }

  draw() {
    const { g } = this;
    const at = (k) => (this.u[k] ??= g.getUniformLocation(this.p, k));
    const f = (k, v) => g.uniform1f(at(k), v);
    if (!this.colours) this.colours = Object.fromEntries(['washington', 'albany', 'authority', 'city', 'neighborhood', 'voters'].map((n) => [n, landColour(n)]));
    const zones = Array.from({ length: 6 }, (_, i) => this.zones[Math.min(i, this.zones.length - 1)]);
    g.uniform3fv(at('zc'), zones.flatMap((z) => this.colours[z.land]));
    g.uniform1fv(at('ze'), zones.map((z, i) => (i < this.zones.length - 1 ? z.to / this.zoom : 1e6)));
    g.uniform2f(at('res'), this.canvas.width, this.canvas.height);
    f('dpr', this.dpr * this.zoom); f('time', this.time); f('front', this.long ? 1e6 : this.front); f('len', this.len); f('base', this.base);
    f('half0', this.half); f('amp', this.amp); f('off', this.off / this.zoom); f('vert', +this.vertical); f('longp', +this.long);
    f('red', this.redNow); f('dark', +isDark()); f('mouth', this.mouth); f('pool', this.pool); f('share', this.share); f('ph', this.phase);
    g.uniform2f(at('split'), ...(this.split || [1e7, 1e7 + 400]).map((n) => n / this.zoom));
    g.uniform2f(at('slide'), ...(this.slide || [1e7, 0]));
    g.uniform2f(at('turn'), ...(this.turn || [-1e5, 1e5]));
    g.uniform4f(at('stir'), ...this.stir);
    g.drawArrays(g.TRIANGLES, 0, 3);
  }
}
