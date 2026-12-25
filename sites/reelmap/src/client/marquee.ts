// The front of a cinema, drawn in one WebGL pass: a sign of milk glass with letters that slide along its rails, bulbs
// round the frame, and the lit underside seen from the pavement. More services light more bulbs.
import { fit, moves, type Letter } from './letters';

const FRAGMENT = `precision highp float;const float FLUTE=44.;uniform vec2 res;uniform float t;uniform float dpr;
uniform sampler2D tex0;uniform float n;uniform float night;uniform float flick;uniform float alone;uniform float wall;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float box(vec2 p,vec2 b,float r){vec2 d=abs(p)-b+r;return length(max(d,0.))+min(max(d.x,d.y),0.)-r;}
// One frosted bulb: the lit glass, the hot wire in it, and the light around it.
vec3 bulb(vec2 d,float r,float on){float l=length(d)/r;vec3 warm=vec3(1.,.70,.34);vec3 c=vec3(0.);float glass=smoothstep(1.,.86,l);
 vec3 off=vec3(.16,.13,.11)+vec3(.5)*smoothstep(.35,0.,length(d/r-vec2(-.32,.36)));vec3 lit=mix(warm*1.1,vec3(1.,.96,.84)*1.5,smoothstep(.95,.1,l));c=mix(off,lit,on)*glass;c+=warm*on*(1.-glass)*(.50*exp(-(l-1.)*1.5)+.10*exp(-(l-1.)*.35));return c;}
// The light runs along the row. More services light more of it.
float run(float i,float share){float lit=step(h1(vec2(i*1.7,3.3)),share);float chase=.55+.45*smoothstep(.2,.8,.5+.5*cos((i/3.-t*1.1)*6.28318));return lit*chase;}
// A fan of red and cream ribs on a stepped foot, with bulbs along its rim. It stands on the sign when there is no wall behind.
vec3 crest(vec2 o,float H,float R,float share,out float cover){float rim=H*.215;float l=length(o);float a=atan(o.y,o.x)/3.14159;cover=0.;vec3 c=vec3(0.);vec3 red=vec3(.52,.04,.05);
 float s1=box(o,vec2(H*.62,H*.030),2.);float s2=box(o,vec2(H*.44,H*.062),2.);float step_=min(s1,s2);
 if(step_<0.){cover=smoothstep(0.,-1.,step_);c=mix(red*.8,vec3(.95,.72,.40),smoothstep(-2.6,-1.6,step_))*(.8+o.y/H*3.);}
 if(l<rim){cover=max(cover,smoothstep(0.,-1.,l-rim));float ribs=fract(a*9.);float edge=min(ribs,1.-ribs)*l*3.14159/9.;float odd=mod(floor(a*9.),2.);c=mix(red,vec3(1.,.90,.70)*.72,odd)*(.55+.6*l/rim)*(.55+.45*smoothstep(0.,1.6,edge));
  c=mix(c,red*.62,smoothstep(rim-R*3.1,rim-R*2.9,l));c=mix(c,vec3(.95,.72,.40),smoothstep(1.,0.,abs(l-rim+R*3.)-.6));
  for(int k=-1;k<=1;k++){float i=clamp(floor(a*13.)+float(k),0.,12.);float t_=(i+.5)/13.*3.14159;c+=bulb(o-(rim-R*1.5)*vec2(cos(t_),sin(t_)),R*.92,run(i,share));}
  float hub=l-H*.052;c=mix(c,vec3(1.,.80,.46)*(.65+.35*smoothstep(-H*.05,0.,-hub-o.y*.4)),smoothstep(.8,-.8,hub));}
 return c;}
// The fluted front of the cinema. The colours are the page's own (public/img/wall-*.png), so the wall goes on past the picture.
vec3 flute(float x,out float nx){float s=fract(x/FLUTE)*2.-1.;nx=s;float groove=smoothstep(1.,.84,abs(s));
 vec3 day=vec3(.858,.918,.918)*(.985+.030*-s)*(.93+.07*groove);vec3 dark=vec3(.050,.145,.160)*(1.-.16*s)*(.66+.34*groove);return mix(day,dark,night);}
void main(){vec2 p=gl_FragCoord.xy/dpr-vec2(0.,wall);float W=res.x,H=res.y;float cx=W*.5;float share=clamp(.22+n*.2,0.,1.);
 float low=H*mix(.37,.31,alone);float high=H*mix(.955,.755,alone);float half_=min(W*.5-mix(14.,34.,alone),H*1.45);vec2 mid=vec2(cx,low+(high-low)*.5);vec2 b=vec2(half_,(high-low)*.5);float cover=0.;
 // The wall behind the sign and below it. It is already in screen colours, so it goes round the exposure at the end.
 float nx;vec3 front=flute(p.x,nx);vec3 c=vec3(0.);
 float R=H*.0205;float pitch=R*3.05;float frame=pitch*1.05;
 // Underside, seen from the pavement: rows of bulbs going back to the doors.
 float vy=-H*.10;float far=H*mix(.045,.05,alone);if(p.y<low){float z=(low-vy)/(p.y-vy);float x=(p.x-cx)*z;float side=half_*1.;
  if(abs(x)<side&&p.y>far){vec2 g=vec2(x/(pitch*1.75),(z-1.)*5.2);vec3 metal=vec3(.17,.062,.045)*(1.+.25*sin(g.x*3.14159*2.)*.2);float back=exp(-(z-1.)*.55);vec3 u=metal*(.25+.75*back)*(.35+.9*share);
   for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 id=floor(g)+vec2(float(i),float(j));vec2 o=(g-id-.5);vec2 q=vec2(o.x*pitch*1.75/z,-o.y/5.2*(low-vy)/(z*z));float r=R*1.05/z;q.y*=1.25;float on=run(id.x+id.y*2.,share)*step(id.y,.5+n*1.9);u+=bulb(q,r,on)*step(0.,id.y)*(.5+.5*back);}
   c=u;cover=1.;}
}
 vec2 q=p-mid;float d=box(q,b,6.);
 float glow=exp(-max(d,0.)/(H*.11));
 if(alone<.5&&cover<.5){
  // By day the sign and its canopy throw a soft shadow down and to the right. By night the bulbs wash the flutes from above.
  vec2 sh=p-vec2(cx+H*.05,mid.y-H*.13);float shade=smoothstep(H*.10,-H*.10,box(sh,vec2(half_*.97,b.y+H*.06),8.));front*=1.-.20*shade*(1.-night);
  float in_x=max(abs(p.x-cx)-half_*.72,0.);float below=max(far-p.y,0.);float side=(p.x-cx)/half_;
  float wash=exp(-below/(H*.55))*exp(-in_x/(H*.75));float face=clamp(.62-nx*sign(side)*.34*min(1.,abs(side)*3.),0.,1.);
  float beat=run(floor(p.x/FLUTE),share);float streak=exp(-pow((nx+clamp(side,-1.,1.)*.55)*7.,2.))*exp(-below/(H*.42))*exp(-in_x/(H*.5));
  vec3 warm=vec3(1.,.60,.29);front+=warm*night*share*(.34*wash*face+.30*streak*beat);front+=warm*night*(.05+.24*share)*glow*smoothstep(low-H*.16,low+H*.10,p.y)*smoothstep(0.,H*.07,H-p.y);front+=vec3(1.,.80,.50)*(1.-night)*share*(.05*wash*face+.05*glow);
 }
 if(alone>.5&&p.y>=high)c=crest(p-vec2(cx,high),H,R,share,cover);
 if(d<0.){cover=1.;vec3 red=vec3(.50,.035,.045)*(.75+.5*smoothstep(-b.y,b.y,q.y));c=red*(1.+.10*sin(q.y*.9));
  float in_=box(q,b-frame,3.);
  // Bulbs march round the frame.
  if(in_>-1.){vec2 e=b-frame*.5;float nx=floor(2.*e.x/pitch);float px=2.*e.x/nx;float ny=max(1.,floor(2.*e.y/pitch));float py=2.*e.y/ny;
   for(int s=0;s<2;s++){float sg=s==0?1.:-1.;for(int k=-1;k<=1;k++){float i=clamp(floor((q.x+e.x)/px+.5)+float(k),0.,nx);c+=bulb(q-vec2(-e.x+i*px,sg*e.y),R,run(i*sg+(sg<0.?ny+nx:0.),share));
    float j=clamp(floor((q.y+e.y)/py+.5)+float(k),1.,ny-1.);c+=bulb(q-vec2(sg*e.x,-e.y+j*py),R,run(-j*sg+nx,share));}}}
  float steel=smoothstep(-5.,-4.,in_)*smoothstep(0.5,-.5,in_);
  if(in_<0.){vec2 bb=b-frame;vec2 u=(q/bb)*.5+.5;
   // Milk glass over tubes: bright, not even, a little yellow at the ends.
   float tube=.5+.5*cos(q.x/(H*.155)*6.28318);float lit=mix(.50,1.,smoothstep(0.,1.,n*.8+.35));float hum=1.-.10*flick*step(.5,fract(t*17.));
   vec3 milk=vec3(1.,.93,.78)*(1.12+.10*tube)*lit*hum;milk*=1.-.20*pow(abs(u.x*2.-1.),5.);milk*=.97+.03*ns(q*.045);milk*=1.-.10*smoothstep(.75,1.,abs(u.y*2.-1.));
   float rows=2.;float ry=fract(u.y*rows);float rail=min(ry,1.-ry)*2.*bb.y/rows;milk*=1.-.30*smoothstep(3.2,1.8,rail)*step(.02,u.y)*step(u.y,.98);milk+=.10*smoothstep(1.2,.2,abs(rail-3.2))*step(.02,u.y);
   vec2 tu=vec2(u.x,1.-u.y);vec4 a=texture2D(tex0,tu);vec4 sh=texture2D(tex0,tu+vec2(-2.2,-2.6)/(2.*bb));milk*=1.-.20*sh.a;
   vec4 ed=texture2D(tex0,tu+vec2(1.1,1.2)/(2.*bb));vec3 ink=a.rgb/max(a.a,.001);ink=ink*(.86+.1*tube)+vec3(.24,.20,.16)*(a.a-ed.a)*a.a;c=mix(milk,ink,a.a);
   c=mix(c,vec3(.72,.66,.60)*(.6+.5*u.y),steel);}
 }
 c+=(h1(gl_FragCoord.xy+fract(t))-.5)*.012;c=1.-exp(-pow(max(c,0.),vec3(1.12))*1.75);
 if(alone<.5){c=mix(front,c,step(.5,cover));float end=wall>0.?smoothstep(0.,wall*.55,p.y+wall):1.;gl_FragColor=vec4(c*end,end);return;}
 // Alone, the sign ends at its own outline, with its light on whatever is behind it.
 float halo=(1.-cover)*glow*glow*.5*night*smoothstep(0.,34.,min(min(p.x,W-p.x),min(p.y,H-p.y)));gl_FragColor=vec4(c*cover+vec3(1.,.66,.34)*halo,cover+halo);}`;
/** One flute of the wall, in pixels. The still pictures of the wall are drawn at the same width. */
export const FLUTE = 44;
const RED = '#a5101c', BLACK = '#17120f', SLIDE = 1100;
/** The steel round the milk glass is wider than the rail between the rows, by twice this many pixels; the letters keep clear of both. */
const TRIM = 1.5;

export interface Marquee {
  /** The two lines on the sign. Letters already there glide to their new place. */
  say(lines: [string, string]): void;
  /** How many services are lit, from none to four and more. */
  light(services: number): void;
  resize(): void;
  destroy(): void;
}

/** True where the browser draws 3D without a graphics chip, which is too slow for moving pictures. */
export const software = (gl: WebGLRenderingContext) => {
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  return /swiftshader|llvmpipe|software|basic render/i.test(String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER)));
};

function compile(gl: WebGLRenderingContext): WebGLProgram {
  const p = gl.createProgram()!;
  const parts: [number, string][] = [[gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'], [gl.FRAGMENT_SHADER, FRAGMENT]];
  for (const [kind, text] of parts) {
    const s = gl.createShader(kind)!;
    gl.shaderSource(s, text);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? 'shader');
    gl.attachShader(p, s);
  }
  gl.linkProgram(p);
  gl.useProgram(p);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.bindAttribLocation(p, 0, 'a');
  gl.vertexAttribPointer(gl.getAttribLocation(p, 'a'), 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]] as const) gl.texParameteri(gl.TEXTURE_2D, k, v);
  return p;
}

/** Draws the sign on `canvas`, or returns null where WebGL is missing or done in software, which is too slow. `night` is the dark look; `still` does not move; `alone` leaves out the wall, so the sign stands on whatever is behind the canvas. `high` is how much of the canvas the sign itself takes; the wall below it has the rest. */
export function marquee(canvas: HTMLCanvasElement, { night = false, still = false, alone = false, lines = ['', ''] as [string, string], services = 0, high = () => canvas.clientHeight } = {}): Marquee | null {
  const gl = canvas.getContext('webgl', { antialias: false });
  if (!gl || software(gl)) return null;
  const program = compile(gl), at = (n: string) => gl.getUniformLocation(program, n);
  const u = { res: at('res'), t: at('t'), dpr: at('dpr'), n: at('n'), night: at('night'), flick: at('flick') };
  const pic = document.createElement('canvas'), pen = pic.getContext('2d')!;
  const calm = still;
  let now: [string, string] = ['', ''], rows: Letter[][] = [[], []], since = -SLIDE * 2, lit = services, want = services, flick = 0, clock = 0, last = 0, drawn = 0, raf = 0, visible = true, dense = 1;

  const measure = (text: string) => {
    const high = pic.height / 2;
    return fit(text.toUpperCase(), pic.width, Math.min(high * 0.9, (high - 8 * dense) / 0.76), (c, px) => { pen.font = `800 ${px}px "Big Shoulders"`; return pen.measureText(c).width; });
  };
  /** Paints the letters where they are `p` of the way through their move. */
  const letters = (p: number) => {
    pen.clearRect(0, 0, pic.width, pic.height);
    pen.textBaseline = 'alphabetic';
    rows.forEach((row, r) => {
      pen.fillStyle = r ? RED : BLACK;
      for (const l of row) {
        const k = Math.max(0, Math.min(1, (p - l.wait) / (1 - l.wait || 1))), e = 1 - (1 - k) ** 3, px = l.fromSize + (l.size - l.fromSize) * e;
        // Nobody hangs letters perfectly straight.
        const lean = Math.sin(l.char.charCodeAt(0) * 12.9 + l.slot * 78.2) * 0.011;
        pen.save();
        pen.translate(l.from + (l.to - l.from) * e, pic.height * (r / 2 + 0.25) + (r ? -TRIM : TRIM) * dense + px * (0.4 + lean * 0.6));
        pen.rotate(lean);
        pen.font = `800 ${px}px "Big Shoulders"`;
        pen.fillText(l.char, 0, 0);
        pen.restore();
      }
    });
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, pic);
  };
  const paint = () => {
    gl.uniform1f(u.t, clock);
    gl.uniform1f(u.n, Math.min(4, lit));
    gl.uniform1f(u.flick, flick);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const frame = (ts: number) => {
    raf = requestAnimationFrame(frame);
    const moving = ts - since < SLIDE * 1.1;
    // The bulbs need no more than thirty frames a second.
    if (!moving && ts - drawn < 30) return;
    const dt = Math.min(0.06, (ts - (last || ts)) / 1000);
    last = drawn = ts;
    clock += dt;
    lit += (want - lit) * (1 - Math.exp(-dt * 2.6));
    flick *= Math.exp(-dt * 2.5);
    if (moving) letters(Math.min(1, (ts - since) / SLIDE));
    paint();
  };
  const settle = () => { rows = now.map((text) => moves([], measure(text), pic.width, true)); letters(1); lit = calm ? want : lit; paint(); };
  const run = () => {
    const go = visible && !document.hidden && !calm;
    if (go && !raf) { last = 0; raf = requestAnimationFrame(frame); }
    if (!go && raf) { cancelAnimationFrame(raf); raf = 0; }
  };
  const resize = () => {
    const d = Math.min(2, devicePixelRatio || 1), w = canvas.clientWidth, h = canvas.clientHeight, tall = high();
    if (!w || !h) return;
    dense = d;
    canvas.width = Math.round(w * d);
    canvas.height = Math.round(h * d);
    // The letters are painted at the size of the milk glass itself, so the shader never stretches them. The sums are the shader's.
    const frame = tall * 0.0657, side = Math.min(w / 2 - (alone ? 34 : 14), tall * 1.45);
    pic.width = Math.max(2, Math.round((side - frame) * 2 * d));
    pic.height = Math.max(2, Math.round((tall * (alone ? 0.445 : 0.585) - frame * 2) * d));
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(u.res, w, tall);
    gl.uniform1f(at('wall'), h - tall);
    gl.uniform1f(u.dpr, d);
    settle();
  };
  gl.uniform1f(u.night, night ? 1 : 0);
  gl.uniform1f(at('alone'), alone ? 1 : 0);
  now = lines;
  resize();
  const sizes = new ResizeObserver(resize), sight = new IntersectionObserver(([e]) => { visible = !!e?.isIntersecting; run(); });
  sizes.observe(canvas);
  sight.observe(canvas);
  document.addEventListener('visibilitychange', run);
  run();
  return {
    say(next) {
      if (next[0] === now[0] && next[1] === now[1]) return;
      now = next;
      if (calm) return settle();
      const p = Math.min(1, (performance.now() - since) / SLIDE);
      rows = now.map((text, r) => moves(rows[r]!, measure(text), pic.width, false, p));
      since = performance.now();
    },
    light(n) { if (n === want) return; want = n; if (calm) settle(); else flick = 1; },
    resize,
    destroy() {
      cancelAnimationFrame(raf);
      sizes.disconnect();
      sight.disconnect();
      document.removeEventListener('visibilitychange', run);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}
