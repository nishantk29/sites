// The plotting table itself. The table and its ships are lit once, properly, with a ray for every pixel; after that
// each frame only lays the pencil marks and the aircraft over that picture, so it stays light on a phone.
import { HEIGHT, bomberAt, flights, layoutFor, marks } from './plot-drawing.js';

const FULL = 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
const SHAPES = `precision highp float;varying vec2 v;uniform float wide,job;uniform vec4 ships[7];uniform vec2 kinds[7];uniform vec2 atoll;uniform float px;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return noise(p)*.5+noise(p*2.03+7.)*.28+noise(p*4.1+3.)*.14+noise(p*8.3)*.08;}
float box(vec3 p,vec3 b,float r){vec3 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
// A carrier, bow towards +x: hull, flight deck, island and funnel. kind 0 is Japanese, 1 American.
vec2 carrier(vec3 p,float kind){
  float taper=1.-.62*smoothstep(4.,12.6,p.x)-.28*smoothstep(7.,12.6,-p.x);vec3 h=vec3(p.x,p.y-1.05,p.z/max(taper,.2));float hull=box(h,vec3(12.2,1.1,1.75*(.78+.14*p.y)),.25)*.62;
  float nose=1.-.35*smoothstep(8.5,13.,p.x)-.12*smoothstep(9.,13.,-p.x);float deck=box(vec3(p.x+.1,p.y-2.45,p.z/nose),vec3(12.6,.24,2.35),.12)*.72;
  float posts=box(vec3(mod(p.x+1.,2.)-1.,p.y-1.9,abs(p.z)-1.85),vec3(.13,.5,.13),.04);posts=max(posts,abs(p.x)-9.8);
  float k=mix(1.,1.75,kind);float isle=box(p-vec3(1.8,3.3,1.75),vec3(.85*k,.8,.42),.12);isle=min(isle,box(p-vec3(2.2,4.35,1.75),vec3(.45*k,.45,.32),.1));isle=min(isle,box(p-vec3(2.,5.6,1.75),vec3(.07,1.2,.07),.05));
  float fun=kind>.5?box(p-vec3(-.7,3.9,1.75),vec3(.95,1.2,.4),.2):length(vec2(length((p-vec3(-1.6,1.9,2.9)).xy)-.0,0.))-.5;if(kind<.5)fun=max(fun,abs(p.z-2.9)-.8);
  vec2 r=vec2(hull,1.);if(deck<r.x)r=vec2(deck,2.);if(posts<r.x)r=vec2(posts,1.);float top=min(isle,fun);if(top<r.x)r=vec2(top,3.);return r;}
// A dive bomber, nose towards +x: wood body, tapered wing, tail.
vec2 plane(vec3 p){float b=length(vec3(p.x*.24,p.y,p.z))-.46+.05*p.x;b*=.7;vec3 w=vec3(p.x-.55+abs(p.z)*.13,p.y+.08-abs(p.z)*.07,p.z);float wing=box(w,vec3(.78-abs(p.z)*.09,.1,4.1),.09)*.8;vec3 q=p-vec3(-2.9,.1,0.);float tail=box(q,vec3(.4,.07,1.35),.06);tail=min(tail,box(p-vec3(-3.,.6,0.),vec3(.4,.6,.08),.06));float cab=length((p-vec3(-.1,.42,0.))*vec3(.55,1.,1.5))-.36;
  float gear=box(vec3(p.x-1.9,p.y,p.z),vec3(.05,1.,.1),.04);vec2 r=vec2(min(min(b,wing),min(tail,gear)),4.);if(cab*.7<r.x)r=vec2(cab*.7,5.);return r;}
vec2 map(vec3 p){if(job>.5)return plane(p);vec2 r=vec2(1e3,0.);for(int i=0;i<7;i++){vec4 s=ships[i];vec3 q=p-vec3(s.x,0.,s.y);if(dot(q.xz,q.xz)>324.*s.w*s.w){r.x=min(r.x,length(q.xz)-14.2*s.w);continue;}float c=cos(s.z),n=sin(s.z);q.xz=mat2(c,-n,n,c)*q.xz;q/=s.w;vec2 d=carrier(q,kinds[i].x);d.x*=s.w;if(d.x<r.x)r=vec2(d.x,d.y+10.*float(i+1));}return r;}
vec3 normal(vec3 p){vec2 e=vec2(.02,0.);return normalize(vec3(map(p+e.xyy).x-map(p-e.xyy).x,map(p+e.yxy).x-map(p-e.yxy).x,map(p+e.yyx).x-map(p-e.yyx).x));}
float shade(vec3 p,vec3 l,float far){float s=1.,t=.12;for(int i=0;i<34;i++){float d=map(p+l*t).x;s=min(s,9.*d/t);t+=clamp(d,.08,1.6);if(s<.01||t>far)break;}return clamp(s,0.,1.);}
vec3 lampAt(){return vec3(wide*.5,62.,18.);}
vec3 wood(vec3 q,vec3 c){float g=fbm(vec2(q.x*.35,q.z*3.+q.y*2.));return c*(.78+.42*g);}
vec3 paint(vec3 p,vec3 n,float id){
  if(job>.5)return id>4.5?vec3(.13,.17,.2):wood(p*3.,vec3(.30,.42,.56))*(1.-.0)+0.;
  int k=int(id/10.)-1;vec4 s=ships[0];float kind=0.;for(int i=0;i<7;i++)if(i==k){s=ships[i];kind=kinds[i].x;}
  vec3 q=p-vec3(s.x,0.,s.y);float c=cos(s.z),m=sin(s.z);q.xz=mat2(c,-m,m,c)*q.xz;q/=s.w;float part=mod(id,10.);
  vec3 hull=kind>.5?vec3(.26,.36,.47):vec3(.34,.31,.29),deck=kind>.5?vec3(.33,.43,.54):vec3(.80,.60,.35);
  if(part<1.5)return wood(q,hull)*mix(vec3(.55,.18,.12)/hull,vec3(1.),smoothstep(.45,.6,q.y));if(part>2.5)return wood(q.yxz,hull*1.2);
  vec3 d=wood(q,deck);if(n.y<.5)return hull*.8;
  float seam=smoothstep(.06,.0,abs(mod(q.x+.6,1.2)-.6)-.0);d*=1.-.12*seam;
  // Deck lines, lifts, and the red disc the Japanese carriers wore on the bow.
  float line=step(abs(q.z),.07)*step(.4,fract(q.x*.55))*step(abs(q.x),10.);d=mix(d,vec3(.93,.9,.82),line);
  float lift=0.;for(int i=0;i<3;i++){vec2 e=abs(q.xz-vec2(-7.+float(i)*6.6,0.))-vec2(1.,.95);float b=max(e.x,e.y);lift=max(lift,smoothstep(.12,.05,abs(b)));}d*=1.-.5*lift;
  if(kind<.5){float r=length(q.xz-vec2(9.6,0.));d=mix(d,vec3(.93,.88,.78),smoothstep(1.62,1.54,r));d=mix(d,vec3(.70,.07,.05),smoothstep(1.25,1.17,r));}
  return d;}
float grid(vec2 q,float step_,float w){vec2 g=abs(fract(q/step_+.5)-.5)*step_;return max(smoothstep(w+px,w,g.x),smoothstep(w+px,w,g.y));}
// The chart: deep water printed on glass, lit from underneath by lamps that are a little uneven.
vec3 chart(vec2 q){
  float deep=fbm(q*.017+vec2(3.,8.))+.25*exp(-dot((q-atoll)*.045,(q-atoll)*.045));float under=.55+.45*noise(q*.012+1.);under*=.72+.38*exp(-pow((q.x/wide-.45)*1.35,2.)*2.);
  vec3 c=mix(vec3(.010,.085,.175),vec3(.030,.285,.44),smoothstep(.28,.86,deep))*under*1.55;
  float iso=abs(fract(deep*11.)-.5)/11.;float slope=max(.0012,fwidthish(q));c+=vec3(.10,.42,.55)*smoothstep(slope*1.5,0.,iso)*.30*under;
  c+=vec3(.14,.55,.68)*grid(q,12.5,.05)*.20*under+vec3(.2,.7,.82)*grid(q,50.,.09)*.32*under;
  // The compass rose, a fine circle with a tick for every ten degrees.
  vec2 r=q-vec2(wide*.545,72.);if(wide>200.){float l=length(r),a=atan(r.y,r.x);float t=abs(fract(a*36./6.28318)-.5)/36.*6.28318*l;float ringy=smoothstep(.16,.04,abs(l-15.))+smoothstep(.13,.03,abs(l-12.6));ringy+=smoothstep(.13,.04,.5*l*6.28318/36.-t)*step(12.6,l)*step(l,15.);
    c+=vec3(.25,.75,.85)*min(ringy,1.)*.30*under;}
  // Midway: a reef and two small islands.
  vec2 m=(q-atoll);float reef=abs(length(m*vec2(1.,1.1))-3.7-.5*noise(m*.9));c=mix(c,vec3(.45,.85,.80),smoothstep(.36,.1,reef)*.85);c=mix(c,vec3(.12,.46,.55),smoothstep(3.6,2.4,length(m))*.6);float isl=min(length((m-vec2(.4,1.7))*vec2(.8,1.6)),length((m-vec2(-1.3,1.9))*vec2(1.1,1.7)));c=mix(c,vec3(.93,.83,.55),smoothstep(.95,.7,isl));
  return c;}`.replace('float slope=max(.0012,fwidthish(q));', 'float slope=.0022;');
const TABLE = `${SHAPES}
const float A=.93;
void main(){
  vec3 dir=normalize(vec3(0.,-sin(A),-cos(A)));vec3 up=vec3(0.,cos(A),-sin(A));vec3 o;float spread;
  if(job>.5){vec2 s=(v-.5)*11.;o=vec3(s.x,0.,0.)+up*s.y-dir*14.;}
  else{vec2 q=vec2(v.x*wide,(1.-v.y)*100.);o=vec3(q.x,0.,q.y)-dir*9.;}
  // On the table a unit up the picture is a unit along the chart, so ships are drawn at their true place.
  float t=0.;vec2 h=vec2(1.);bool hit=false;for(int i=0;i<70;i++){vec3 p=o+dir*t;h=map(p);if(h.x<.012){hit=true;break;}if(job<.5&&p.y<0.)break;t+=max(h.x*.8,.01);if(t>30.)break;}
  vec3 p=o+dir*t;
  if(job>.5){if(!hit){gl_FragColor=vec4(0.);return;}vec3 n=normal(p),l=normalize(vec3(.25,1.,.35));float d=max(0.,dot(n,l));vec3 c=paint(p,n,h.y)*(vec3(1.,.86,.66)*d*1.55+vec3(.10,.30,.42)*(.5-.5*n.y)+vec3(.16,.2,.26))+vec3(1.,.9,.7)*pow(max(0.,dot(reflect(dir,n),l)),24.)*.4;gl_FragColor=vec4(pow(c,vec3(.85)),1.);return;}
  if(!hit){t=9./sin(A);p=o+dir*t;p.y=0.;}
  vec3 lamp=lampAt(),l=lamp-p;float far=length(l);l/=far;vec2 fall=(p.xz-lamp.xz)/vec2(wide*.62,88.);float pool=exp(-dot(fall,fall)*1.1);vec3 warm=vec3(1.,.80,.54)*pool;
  vec3 col;
  if(!hit){col=chart(p.xz);float sh=shade(p+vec3(0.,.02,0.),l,30.);float near=smoothstep(0.,2.6,map(p+vec3(0.,.4,0.)).x);
    col*=mix(.42,1.,near);col*=mix(.50,1.,sh);col+=warm*vec3(.055,.06,.055)*sh;
    // The glass gives back a little of the lamp, and of the ships standing on it.
    vec3 r=vec3(dir.x,-dir.y,dir.z);float g=.0,s=.1;vec3 mc=vec3(0.);for(int i=0;i<26;i++){vec2 k=map(p+r*s);if(k.x<.03){vec3 pp=p+r*s;vec3 n=normal(pp);mc=paint(pp,n,k.y)*(.35+.5*pool);g=1.;break;}s+=max(k.x*.85,.03);if(s>9.)break;}
    col=mix(col,mc*vec3(.6,.8,1.),g*.20);col+=vec3(1.,.85,.6)*pow(max(0.,dot(r,l)),420.)*.10;col*=1.+.05*(noise(p.xz*3.)-.5);}
  else{vec3 n=normal(p);float d=max(0.,dot(n,l)),sh=shade(p+n*.03,l,24.);vec3 base=paint(p,n,h.y);col=base*(warm*d*sh*2.1+vec3(.05,.24,.34)*max(0.,.62-.5*n.y)*exp(-p.y*.35)+vec3(.09,.12,.17)*(.6+.4*n.y));float ao=clamp(map(p+n*.6).x/.6,0.,1.);col*=.55+.45*ao;col+=warm*pow(max(0.,dot(reflect(dir,n),l)),30.)*.22*sh;}
  gl_FragColor=vec4(pow(max(col,0.),vec3(.80)),1.);}`;
const PAGE = `precision highp float;varying vec2 v;uniform sampler2D table,pencil;uniform float t,wide,span;uniform vec4 glow[3];
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
void main(){vec2 q=vec2(v.x*wide,(1.-v.y)*100.);vec3 c=texture2D(table,v).rgb;vec2 u=vec2(v.x,1.-v.y);vec4 m=texture2D(pencil,u);
  // Pencil on lit glass: the wax glows with the light behind it. Its blue holds the moment it was drawn.
  float when=m.b/max(m.a,.01)*span,on=smoothstep(when-.02,when+.05,t)*m.a;float red=m.r/max(m.a,.01);float wax=.72+.28*hash(floor(q*7.));vec3 ink=mix(vec3(.93,.98,.90),vec3(1.,.23,.12),red);
  for(int i=0;i<3;i++){vec4 g=glow[i];float a=t-g.z;if(a>0.){vec2 d=(q-g.xy)/vec2(15.,9.);float beat=(1.-exp(-a*3.))*(.55+.10*sin(a*2.1)+1.3*exp(-a*2.2));c+=vec3(.95,.16,.05)*exp(-dot(d,d)*1.3)*beat*.62;}}
  c=mix(c,ink,on*wax*.92);c+=ink*on*.12;float foot=smoothstep(0.,14.,100.-q.y);gl_FragColor=vec4((c+(hash(gl_FragCoord.xy)-.5)/200.)*foot,foot);}`;
const SPRITE_V = 'attribute vec2 a_c;attribute vec4 a_at;attribute vec3 a_how;uniform vec2 view;varying vec2 v;varying vec2 k;void main(){float c=cos(a_how.x),s=sin(a_how.x);vec2 d=a_c*a_at.z;d=vec2(c*d.x-s*d.y,s*d.x+c*d.y);vec2 p=a_at.xy+d;gl_Position=vec4(p/view*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);v=vec2(a_c.x,-a_c.y)*.5+.5;k=a_how.yz;}';
const SPRITE_F = 'precision mediump float;varying vec2 v,k;uniform sampler2D art;void main(){vec4 c=vec4(0.);if(k.x>.5){for(int x=-2;x<3;x++)for(int y=-2;y<3;y++)c+=texture2D(art,v+vec2(float(x),float(y))*.022);c/=25.;gl_FragColor=vec4(0.,0.,0.,c.a*.5*k.y);}else{c=texture2D(art,v);gl_FragColor=c*k.y;}}';

function pencilSheet(W, unit, list, span) {
  const canvas = document.createElement('canvas'); canvas.width = Math.round(W * unit); canvas.height = Math.round(HEIGHT * unit);
  const ctx = canvas.getContext('2d'); ctx.scale(unit, unit); ctx.lineCap = ctx.lineJoin = 'round';
  for (const { points, tint, when, long, weight } of list) for (let i = 1; i < points.length; i++) {
    ctx.strokeStyle = `rgb(${tint === 'red' ? 255 : 0},0,${Math.round(((when + (long * i) / points.length) / span) * 255)})`; ctx.lineWidth = weight * (0.9 + 0.2 * Math.sin(i * 1.9));
    ctx.beginPath(); ctx.moveTo(...points[i - 1]); ctx.lineTo(...points[i]); ctx.stroke();
  }
  return canvas;
}

/** Sets the table into a canvas. Returns { frame(t), destroy } or null. */
export function plot(canvas, { width, height, dpr = 1 }) {
  canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: true, preserveDrawingBuffer: true }); if (!gl) return null;
  const make = (vs, fs) => { const p = gl.createProgram(); for (const [k, t] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(k); gl.shaderSource(s, t); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); } gl.linkProgram(p); return p; };
  const W = (width / height) * HEIGHT, plan = layoutFor(W), list = marks(W), planes = flights(W), span = 12, U = (p, n) => gl.getUniformLocation(p, n);
  const texture = (unit, w, h, image) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); if (image) { gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image); } else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };
  const tri = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, tri); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const full = (p) => { gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER, tri); const at = gl.getAttribLocation(p, 'p'); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0); };
  const table = make(FULL, TABLE), fine = 1.4, big = [Math.round(canvas.width * fine), Math.round(canvas.height * fine)], small = 160;
  [[0, ...big], [2, small, small]].forEach(([unit, w, h], job) => {
    const t = texture(unit, w, h), fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.viewport(0, 0, w, h); full(table);
    gl.uniform1f(U(table, 'job'), job); gl.uniform1f(U(table, 'wide'), W); gl.uniform1f(U(table, 'px'), HEIGHT / h); gl.uniform2f(U(table, 'atoll'), plan.atoll.x, plan.atoll.y);
    const fill = Array.from({ length: 7 }, (_, i) => plan.ships[i]); gl.uniform4fv(U(table, 'ships'), fill.flatMap((s) => (s ? [s.x, s.y, s.heading, s.size] : [-900, 0, 0, 1]))); gl.uniform2fv(U(table, 'kinds'), fill.flatMap((s) => [s?.kind ?? 0, 0])); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.deleteFramebuffer(fb);
  });
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); texture(1, 0, 0, pencilSheet(W, Math.min((canvas.height / HEIGHT) * 1.5, 4096 / W), list, span));
  const page = make(FULL, PAGE), sprite = make(SPRITE_V, SPRITE_F), buf = gl.createBuffer(), quad = [[-1, -1], [1, -1], [-1, 1], [-1, 1], [1, -1], [1, 1]], size = plan.wide ? 6 : 4.6;
  return {
    frame(t) {
      gl.viewport(0, 0, canvas.width, canvas.height); gl.disable(gl.BLEND); full(page);
      gl.uniform1i(U(page, 'table'), 0); gl.uniform1i(U(page, 'pencil'), 1); gl.uniform1f(U(page, 't'), t); gl.uniform1f(U(page, 'wide'), W); gl.uniform1f(U(page, 'span'), span);
      gl.uniform4fv(U(page, 'glow'), plan.ships.filter((s) => s.hit).flatMap((s) => [s.x, s.y, s.hit, 0])); gl.drawArrays(gl.TRIANGLES, 0, 3);
      const data = []; for (const shadow of [1, 0]) for (const f of planes) { const b = bomberAt(f, t); if (b.seen <= 0) continue; const k = size * (1 + b.high * 0.012); for (const [x, y] of quad) data.push(x, y, b.x + (shadow ? -b.high * 0.35 : 0), b.y - (shadow ? -b.high * 0.1 : b.high * 0.6), k, 0, b.turn, shadow, b.seen); }
      if (!data.length) return;
      gl.useProgram(sprite); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.DYNAMIC_DRAW);
      [['a_c', 2, 0], ['a_at', 4, 8], ['a_how', 3, 24]].forEach(([n, c, off]) => { const at = gl.getAttribLocation(sprite, n); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, c, gl.FLOAT, false, 36, off); });
      gl.uniform1i(U(sprite, 'art'), 2); gl.uniform2f(U(sprite, 'view'), W, HEIGHT); gl.drawArrays(gl.TRIANGLES, 0, data.length / 9);
    },
    light() {}, destroy() { gl.getExtension('WEBGL_lose_context')?.loseContext(); },
  };
}
