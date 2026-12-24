/**
 * Reelmap's picture: the shadow of a globe cut from thin metal, with a loop of film running round it.
 * Nothing is drawn but light. For every point on the wall the shader looks back at each lamp and asks what is in
 * the way: land, a wire of the globe, the film's edge, or one of its coloured frames. One lamp per service, so
 * the shadows pick up colour as services are added. It draws only while something moves.
 */
import world from './world.json';

type Point = [lon: number, lat: number];
const shapes = world.shapes as Record<string, number[][]>;
const centres = world.at as unknown as Record<string, Point>;

/** Lamp colours, in the order services are added. Neighbours are far apart so two lamps already read as two. */
const LAMPS = ['#ff5a36', '#1fa8c9', '#ffb81f', '#7a4be0', '#2fae66', '#e83e8c'];
export const MOST_LAMPS = LAMPS.length;

const TW = 1024;
const TH = 512;

const VS = 'attribute vec2 p;varying vec2 v;void main(){v=p;gl_Position=vec4(p,0.,1.);}';
const FS = `precision highp float;varying vec2 v;
uniform vec2 half_;uniform vec2 mid;uniform mat3 turn;uniform mat3 film;uniform float run;uniform float px;
uniform vec3 lampAt[${MOST_LAMPS}];uniform vec4 lampCol[${MOST_LAMPS}];uniform sampler2D map;
uniform vec3 page;uniform float dark;uniform float open_;uniform float ball;uniform float shade;
const float PI=3.14159265;const float Z=1.75;const float RF=1.42;const float HB=.2;
float line(float d,float w,float s){return 1.-smoothstep(w-s,w+s,abs(d));}
float ballCut(vec3 q,float s){float g=1.61803399;vec3 a=abs(q);float n1=1./sqrt(1.+g*g);
 float p1=max(max(a.y+g*a.x,a.z+g*a.y),a.x+g*a.z)*n1/2.32744;
 float b=max(max(max(a.x,a.y),a.z),0.);float t=0.;float k=1./2.26728;float h1=0.,h2=0.;
 vec3 u=a;float c0=(u.x+u.y+u.z)/1.7320508;float w=sqrt(1./3.);float i1=w/g,i2=w*g;
 float c1=u.x*i2+u.z*i1;float c2=u.y*i2+u.x*i1;float c3=u.z*i2+u.y*i1;
 float c4=abs(u.x*i2-u.z*i1),c5=abs(u.y*i2-u.x*i1),c6=abs(u.z*i2-u.y*i1);float c7=abs(-u.x+u.y+u.z)/1.7320508,c8=abs(u.x-u.y+u.z)/1.7320508,c9=abs(u.x+u.y-u.z)/1.7320508;
 float arr[10];arr[0]=c0;arr[1]=c1;arr[2]=c2;arr[3]=c3;arr[4]=c4;arr[5]=c5;arr[6]=c6;arr[7]=c7;arr[8]=c8;arr[9]=c9;
 for(int i=0;i<10;i++){float x=arr[i]*k;if(x>h1){h2=h1;h1=x;}else if(x>h2)h2=x;}
 float pent=smoothstep(-s*.5,s*.5,p1-h1);float seam=line(h1-h2,.006,s*.4)*(1.-pent);return max(pent,seam);}
// How much of the light a point on the globe lets through. q is on the unit sphere, in the globe's own turn.
vec3 cutout(vec3 q,float s,float back){
 if(ball>.5)return vec3(1.-ballCut(q,s)*mix(1.,.25,back));
 float lon=atan(q.x,q.z),lat=asin(clamp(q.y,-1.,1.));vec2 uv=vec2(lon/(2.*PI)+.5,.5-lat/PI);
 vec4 m=texture2D(map,uv);float land=(m.r-.5)*32.*PI/${(TH).toFixed(1)}*1.;float here=(m.g-.5)*32.*PI/${(TH).toFixed(1)};
 float g=PI/9.;float c=max(cos(lat),.02);float mer=abs(fract(lon/g+.5)-.5)*g*c,par=abs(fract(lat/g+.5)-.5)*g;
 float wire=max(line(mer,.0045,s*.6)*smoothstep(.12,.3,c),line(par,.0045,s*.6));
 float solid=smoothstep(-s,s,land)*(1.-back);
 float coast=line(land,.006,s)*(1.-back);
 float k=max(max(solid*.96,wire*mix(.8,.42,back)),coast*.96);
 return mix(vec3(1.-k),vec3(1.,.74,.16)*(1.-wire*.0),open_*smoothstep(-s,s,here)*(1.-back));}
// The film: clear holes down both edges, a dark base, and frames of coloured gel with a small scene in each.
vec3 strip(vec3 q,float s){float d=q.y/RF;float e=smoothstep(HB+s,HB-s,abs(d));if(e<=0.)return vec3(1.);
 float a=atan(q.x,q.z)/(2.*PI);float f=(a+run)*22.;float id=mod(floor(f),22.);vec2 c=vec2(fract(f)-.5,d/HB);
 float hx=abs(fract(f*4.)-.5),hy=abs(abs(c.y)-.82);float hole=smoothstep(.27+s,.27-s,hx)*smoothstep(.085+s*3.,.085-s*3.,hy);
 float fr=smoothstep(.45+s*3.,.45-s*3.,abs(c.x))*smoothstep(.62+s*3.,.62-s*3.,abs(c.y));
 float k=mod(id,6.);vec3 g1=k<1.?vec3(1.,.62,.12):k<2.?vec3(.16,.62,.78):k<3.?vec3(.95,.3,.2):k<4.?vec3(.45,.3,.85):k<5.?vec3(.98,.78,.25):vec3(.15,.66,.45);
 float w=fract(id*.37);float hill=-.12+.3*sin(c.x*5.+id*1.7)*.5+.16*sin(c.x*11.+id*3.1);float ground=smoothstep(s*2.,-s*2.,c.y-hill);
 float sun=smoothstep(.17+s*2.,.17-s*2.,length(vec2((c.x-(w-.5)*.45)*1.35,(c.y-.28)*.62)));
 vec3 pic=mix(mix(g1,vec3(1.,.98,.9),sun*.9),g1*g1*.28,ground);
 return mix(vec3(1.),mix(vec3(.05),pic,fr)+hole*(1.-fr),e);}
void main(){vec2 P=v*half_-mid;vec3 sum=vec3(0.),full=vec3(0.);float lit=0.;
 for(int i=0;i<${MOST_LAMPS};i++){float a=lampCol[i].a;if(a<.004)continue;vec3 L=lampAt[i];vec3 D=vec3(P,0.)-L;float len=length(D);D/=len;vec3 O=L-vec3(0.,0.,Z);
  float b=dot(O,D),c=dot(O,O);vec3 T=vec3(1.);
  float h=b*b-c+1.;if(h>0.){float r=sqrt(h);vec3 q1=O+D*(-b-r),q2=O+D*(-b+r);float s1=px+.0065,s2=px+.004;float rim=smoothstep(.0,.055,r);
   T*=cutout(turn*q1,s1/max(.28,r),0.);T*=mix(.12,1.,rim)*cutout(turn*q2,s2/max(.28,r),1.);}
  else T*=1.;
  T*=1.-line(sqrt(max(c-b*b,0.))-1.,.004,px+.004)*.9;
  float hf=b*b-c+RF*RF;if(hf>0.&&ball<.5){float r=sqrt(hf);T*=strip(film*(O+D*(-b-r)),(px+.008)*1.1);T*=strip(film*(O+D*(-b+r)),(px+.004)*1.1);}
  vec3 col=lampCol[i].rgb*a;sum+=col*T;full+=col;lit+=a;}
 vec3 I=sum/max(full,vec3(.001));
 vec3 day=mix(page,mix(vec3(.02,.13,.15),page,mix(vec3(1.),pow(I,vec3(.8)),shade)),smoothstep(1.,.93,abs(v.x))*smoothstep(1.,.93,abs(v.y)));
 // In a dark room the wall is only as bright as the lamps make it: a round pool that fades into the page.
 float R=length(v);float pool=(1.-smoothstep(.34,1.,R));pool*=pool*(.9+lit*.035)+(1.-pool)*.62;
 vec3 night=page+I*(vec3(1.,.93,.8)-page)*pool;
 vec3 o=mix(day,night,dark);
 gl_FragColor=vec4(o+(fract(sin(dot(gl_FragCoord.xy,vec2(12.9,78.2)))*43758.5)-.5)/255.,1.);}`;

type Mat = number[];
const mul = (a: Mat, b: Mat): Mat => [0, 1, 2].flatMap((r) => [0, 1, 2].map((c) => a[r * 3]! * b[c]! + a[r * 3 + 1]! * b[3 + c]! + a[r * 3 + 2]! * b[6 + c]!));
const rx = (t: number): Mat => [1, 0, 0, 0, Math.cos(t), -Math.sin(t), 0, Math.sin(t), Math.cos(t)];
const ry = (t: number): Mat => [Math.cos(t), 0, Math.sin(t), 0, 1, 0, -Math.sin(t), 0, Math.cos(t)];
const rz = (t: number): Mat => [Math.cos(t), -Math.sin(t), 0, Math.sin(t), Math.cos(t), 0, 0, 0, 1];
/** WebGL wants columns first. */
const columns = (m: Mat) => new Float32Array([m[0]!, m[3]!, m[6]!, m[1]!, m[4]!, m[7]!, m[2]!, m[5]!, m[8]!]);
const rad = Math.PI / 180;

function outline(ctx: CanvasRenderingContext2D, rings: number[][]): void {
  for (const r of rings) {
    let x = 0;
    let y = 0;
    for (let i = 0; i < r.length; i += 2) {
      x += r[i]!;
      y += r[i + 1]!;
      const u = ((x / 10 + 180) / 360) * TW;
      const v = ((90 - y / 10) / 180) * TH;
      if (i) ctx.lineTo(u, v);
      else ctx.moveTo(u, v);
    }
    ctx.closePath();
  }
}

/** Distance to the edge of what `draw` paints, as a byte: 128 on the edge, brighter inside. Soft edges cost nothing this way. */
function field(draw: (ctx: CanvasRenderingContext2D) => void): Uint8Array {
  const c = document.createElement('canvas');
  c.width = TW;
  c.height = TH;
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  draw(ctx);
  const px = ctx.getImageData(0, 0, TW, TH).data;
  const n = TW * TH;
  const reach = 16;
  const spread = (inside: boolean): Float32Array => {
    // Two sweeps of a chamfer transform: within a few percent of the true distance, in a few milliseconds.
    const d = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const a = px[i * 4 + 3]! / 255;
      const k = inside ? a : 1 - a;
      d[i] = k > 0.5 ? 0 : k > 0.02 ? 0.5 - k : 99;
    }
    const at = (i: number, j: number, w: number) => {
      const e = d[j]! + w;
      if (e < d[i]!) d[i] = e;
    };
    for (let y = 1; y < TH; y++) for (let i = y * TW + 1, e = (y + 1) * TW - 1; i < e; i++) { at(i, i - 1, 1); at(i, i - TW, 1); at(i, i - TW - 1, 1.414); at(i, i - TW + 1, 1.414); }
    for (let y = TH - 2; y >= 0; y--) for (let i = (y + 1) * TW - 2, e = y * TW; i > e; i--) { at(i, i + 1, 1); at(i, i + TW, 1); at(i, i + TW + 1, 1.414); at(i, i + TW - 1, 1.414); }
    return d;
  };
  const out = spread(true);
  const inn = spread(false);
  const bytes = new Uint8Array(n);
  for (let i = 0; i < n; i++) bytes[i] = Math.round(255 * Math.min(1, Math.max(0, 0.5 + (inn[i]! - out[i]!) / (2 * reach))));
  return bytes;
}

export interface Shadow {
  el: HTMLCanvasElement;
  /** One lamp per service, up to MOST_LAMPS. Always at least one. */
  lamps(n: number): void;
  /** Turns the globe to a country and lets the light through its shape. Null closes it again. */
  country(cc: string | null): void;
  /** The surprise: the globe is a football for a while. */
  ball(on: boolean): void;
  destroy(): void;
}

interface Options {
  /** Page colour behind the picture, as #rrggbb. */
  page: string;
  dark: boolean;
  lamps?: number;
  country?: string | null;
  /** Radius of the globe's shadow as a share of the canvas's shorter side. */
  size?: number;
}

const rgb = (hex: string): [number, number, number] => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number];
const ease = (t: number) => 1 - (1 - t) ** 3;
/** Where the lamps stand: one straight on, then fanned out so each throws its own shadow. */
const stand = (i: number, n: number, close = 1): [number, number, number] => {
  if (n <= 1) return [-0.35, 0.5, 8];
  const a = (i / n) * Math.PI * 2 + 0.6;
  const r = (0.27 + 0.01 * n) * close;
  return [Math.cos(a) * r * 1.15 - 0.3, Math.sin(a) * r + 0.45, 8];
};

const drawnBySoftware = (gl: WebGLRenderingContext) => {
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  return /swiftshader|llvmpipe|software|basic render/i.test(String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER)));
};

export function shadow(o: Options): Shadow | null {
  const el = document.createElement('canvas');
  el.setAttribute('aria-hidden', 'true');
  // A machine that would draw this on its processor gets the still picture instead, so the page stays quick.
  const gl = el.getContext('webgl', { antialias: false, alpha: false, failIfMajorPerformanceCaveat: true });
  if (!gl || drawnBySoftware(gl)) return null;
  const prog = gl.createProgram()!;
  for (const [type, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]] as const) {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      console.warn('shadow:', gl.getShaderInfoLog(s));
      return null;
    }
    gl.attachShader(prog, s);
  }
  gl.linkProgram(prog);
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const corner = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(corner);
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
  const places = new Map<string, WebGLUniformLocation | null>();
  const u = (name: string) => {
    if (!places.has(name)) places.set(name, gl.getUniformLocation(prog, name));
    return places.get(name)!;
  };

  const land = field((c) => {
    c.beginPath();
    for (const rings of Object.values(shapes)) outline(c, rings);
    c.fill('evenodd');
    c.lineWidth = 0.8; // closes the hairlines between neighbours
    c.stroke();
  });
  const bytes = new Uint8Array(TW * TH * 4);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]] as const) gl.texParameteri(gl.TEXTURE_2D, k, v);
  const upload = (here: Uint8Array | null) => {
    for (let i = 0; i < TW * TH; i++) {
      bytes[i * 4] = land[i]!;
      bytes[i * 4 + 1] = here ? here[i]! : 0;
      bytes[i * 4 + 3] = 255;
    }
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, TW, TH, 0, gl.RGBA, gl.UNSIGNED_BYTE, bytes);
  };
  upload(null);

  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const count = (n: number) => Math.max(1, Math.min(MOST_LAMPS, n));
  const S = {
    n: count(o.lamps ?? 1),
    lon: -60, lat: 14, run: 0, open: 0, ball: 0, tip: 0.62, lean: -0.4,
    close: o.country ? 0.12 : 1,
    lamp: LAMPS.map(() => ({ x: 0, y: 0.4, z: 8, a: 0 })),
    nudge: [0, 0] as [number, number], pull: [0, 0] as [number, number],
  };
  LAMPS.forEach((_, i) => { const [x, y, z] = stand(i, S.n); S.lamp[i] = { x, y, z, a: i < S.n ? 1 : 0 }; });
  interface Move { t0: number; ms: number; step(k: number): void; end?: () => void }
  let moves: Move[] = [];
  let raf = 0;
  let w = 0;
  let hgt = 0;

  function draw(): void {
    if (!w) return;
    const scale = Math.min(w, hgt) * (o.size ?? 0.27);
    // The shadow is larger than the globe, by how much nearer the globe stands to the lamp.
    const grow = 8 / (8 - 1.75);
    const unit = scale / grow;
    gl!.uniform2f(u('half_'), w / 2 / unit, hgt / 2 / unit);
    gl!.uniform2f(u('mid'), 0.08, -0.1);
    gl!.uniform1f(u('px'), 0.7 / unit / (el.width / w));
    const tilt = mul(rx(S.lat * rad), ry(-S.lon * rad));
    // From wall space to the globe's: undo the lean of the axis, then the turn.
    const toGlobe = mul(transpose(tilt), rz(-0.0));
    gl!.uniformMatrix3fv(u('turn'), false, columns(toGlobe));
    gl!.uniformMatrix3fv(u('film'), false, columns(mul(rx(S.tip), rz(S.lean))));
    gl!.uniform1f(u('run'), S.run);
    gl!.uniform1f(u('dark'), o.dark ? 1 : 0);
    gl!.uniform1f(u('shade'), 0.93);
    gl!.uniform1f(u('open_'), S.open);
    gl!.uniform1f(u('ball'), S.ball);
    gl!.uniform3f(u('page'), ...rgb(o.page));
    const n = S.ball > 0.5 ? ['#ff2a2a', '#ffffff', '#ff2a2a'] : LAMPS;
    gl!.uniform3fv(u('lampAt'), new Float32Array(S.lamp.flatMap((l) => [l.x + S.nudge[0], l.y + S.nudge[1], l.z])));
    gl!.uniform4fv(u('lampCol'), new Float32Array(S.lamp.flatMap((l, i) => [...rgb(n[i % n.length]!), l.a])));
    gl!.viewport(0, 0, el.width, el.height);
    gl!.drawArrays(gl!.TRIANGLES, 0, 3);
  }
  function transpose(m: Mat): Mat { return [m[0]!, m[3]!, m[6]!, m[1]!, m[4]!, m[7]!, m[2]!, m[5]!, m[8]!]; }

  function tick(now: number): void {
    raf = 0;
    const live = moves;
    moves = [];
    for (const m of live) {
      if (m.t0 < 0) m.t0 = now;
      const k = Math.min(1, (now - m.t0) / m.ms);
      m.step(ease(k));
      if (k < 1) moves.push(m);
      else m.end?.();
    }
    S.nudge[0] += (S.pull[0] - S.nudge[0]) * 0.1;
    S.nudge[1] += (S.pull[1] - S.nudge[1]) * 0.1;
    draw();
    if (moves.length || Math.hypot(S.pull[0] - S.nudge[0], S.pull[1] - S.nudge[1]) > 0.004) wake();
  }
  const wake = () => { if (!raf) raf = requestAnimationFrame(tick); };
  /** Moves values from where they are now. Under reduced motion they are simply there. */
  function go(ms: number, to: () => (k: number) => void, end?: () => void): void {
    const step = to();
    if (still) { step(1); end?.(); draw(); return; }
    moves.push({ t0: -1, ms, step, ...(end ? { end } : {}) });
    wake();
  }
  const from = (a: number, b: number) => (k: number) => a + (b - a) * k;

  function fan(n: number, ms = 900): void {
    S.n = count(n);
    go(ms, () => {
      const parts = S.lamp.map((l, i) => {
        const on = i < S.n;
        const [x, y, z] = stand(Math.min(i, S.n - 1), S.n, S.close);
        if (on && l.a < 0.01) Object.assign(l, { x: x * 0.4, y: y * 0.4, z });
        return { l, x: from(l.x, on ? x : l.x), y: from(l.y, on ? y : l.y), a: from(l.a, on ? 1 : 0) };
      });
      return (k) => { for (const p of parts) { p.l.x = p.x(k); p.l.y = p.y(k); p.l.a = p.a(k); } };
    });
  }
  function turnTo(lon: number, lat: number, ms: number, end?: () => void): void {
    go(ms, () => {
      const by = ((lon - S.lon + 540) % 360) - 180;
      const a = from(S.lon, S.lon + by);
      const b = from(S.lat, lat);
      const c = from(S.run, S.run + (by / 360) * 0.6 + 0.18);
      return (k) => { S.lon = a(k); S.lat = b(k); S.run = c(k); };
    }, end);
  }
  function country(cc: string | null, ms = 2600): void {
    const at = cc ? centres[cc.toUpperCase()] : undefined;
    // The lamps draw together as the globe arrives, so the picture comes into register on the answer.
    S.close = cc && at ? 0.12 : 1;
    fan(S.n, ms * 1.1);
    if (!cc || !at) { go(500, () => { const a = from(S.open, 0); return (k) => { S.open = a(k); }; }); return; }
    const rings = shapes[cc.toUpperCase()];
    upload(field((c) => {
      c.beginPath();
      if (rings) outline(c, rings);
      // A place too small for the map still gets a hole that reads.
      else c.ellipse(((at[0] + 180) / 360) * TW, ((90 - at[1]) / 180) * TH, 5 / Math.max(0.3, Math.cos(at[1] * rad)), 5, 0, 0, 7);
      c.fill('evenodd');
    }));
    S.open = 0;
    turnTo(at[0] - 6, Math.max(-35, Math.min(45, at[1] * 0.8)), ms);
    go(ms * 1.25, () => (k) => { S.open = Math.max(0, (k - 0.75) * 4); });
  }

  const size = new ResizeObserver(() => {
    w = el.clientWidth;
    hgt = el.clientHeight;
    const d = Math.min(2, devicePixelRatio || 1);
    el.width = Math.round(w * d);
    el.height = Math.round(hgt * d);
    draw();
  });
  size.observe(el);

  let held: [number, number] | null = null;
  el.addEventListener('pointerdown', (e) => { held = [e.clientX, e.clientY]; });
  const move = (e: PointerEvent) => {
    if (still) return;
    const r = el.getBoundingClientRect();
    if (held) {
      S.lon -= ((e.clientX - held[0]) / r.width) * 150;
      S.run -= ((e.clientX - held[0]) / r.width) * 0.25;
      held = [e.clientX, e.clientY];
    }
    if (e.pointerType === 'mouse') S.pull = [((e.clientX - r.left) / r.width - 0.5) * -1.5, ((e.clientY - r.top) / r.height - 0.5) * 1.5];
    wake();
  };
  const leave = () => { held = null; S.pull = [0, 0]; wake(); };
  el.addEventListener('pointermove', move, { passive: true });
  el.addEventListener('pointerup', () => { held = null; });
  el.addEventListener('pointerleave', leave);
  el.addEventListener('pointercancel', leave);

  if (o.country) country(o.country, 2800);
  else if (!still) { S.lon -= 75; turnTo(-60, 14, 3200); }

  return {
    el,
    lamps: (n) => fan(n),
    country: (cc) => country(cc),
    ball(on) { S.ball = on ? 1 : 0; fan(on ? 3 : Math.max(1, o.lamps ?? 1)); turnTo(S.lon + 170, 14, 2600); },
    destroy() { cancelAnimationFrame(raf); size.disconnect(); gl.getExtension('WEBGL_lose_context')?.loseContext(); },
  };
}
