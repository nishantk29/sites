// The lacquer itself: a black gloss with red line lying a hair proud of it and gold foil that catches the light.
// The drawing is painted once into two pictures; the shader lights them, sails the fire boats in and lets the flames up.
import { HEIGHT, bank, blaze, fireBoat, hook, layoutFor, river, seeded, stroke, towerShip } from './lacquer-drawing.js';

const VERT = 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
const FRAG = `precision highp float;
varying vec2 v;uniform sampler2D plate,parts;uniform vec2 size;uniform float t,wide;uniform vec2 lamp;uniform vec3 ships[5];uniform vec4 boats[3];uniform vec3 moon;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return noise(p)*.55+noise(p*2.1+7.)*.3+noise(p*4.3+3.)*.15;}
vec3 at(vec2 q){return texture2D(plate,vec2(q.x/wide,1.-q.y/100.)).rgb;}
// The atlas: the fire boat in the left half, the moon in the right, 40 units square each.
vec3 part(vec2 q,float side){vec2 u=q/40.+.5;if(u.x<.01||u.x>.99||u.y<.01||u.y>.99)return vec3(0.);return texture2D(parts,vec2(u.x*.5+side*.5,1.-u.y)).rgb;}
// What the gloss reflects: a tall window and a low lamp, both soft.
float room(vec2 d){vec2 w=d-lamp;float win=smoothstep(.34,.0,abs(w.x+w.y*.35))*smoothstep(1.5,.1,abs(w.y));return win*.75+.9*exp(-dot(w,w)*3.2);}
struct Lay{float ink,wash,gold;};
float burn(vec3 s){return clamp((t-s.z)/2.6,0.,1.);}
Lay lay(vec2 q,vec2 lick,float up){
  vec3 a=at(q);vec3 f=at(q+lick);
  Lay l;l.ink=a.r;l.wash=a.g;l.gold=smoothstep(.0,.5,up)*f.b;
  for(int i=0;i<3;i++){vec4 b=boats[i];vec2 d=(q-b.xy)/b.z;float c=cos(b.w),s=sin(b.w);d=mat2(c,-s,s,c)*d;
    vec3 k=part(d,0.);vec3 kf=part(d+lick*.8*smoothstep(0.,-9.,d.y),0.);
    float hide=max(k.g,k.r);l.ink=mix(l.ink,k.r,hide);l.wash=mix(l.wash,k.g*.9,hide);l.gold=max(l.gold*(1.-hide),kf.b);}
  vec3 m=part((q-moon.xy)/moon.z,1.);l.ink*=1.-m.g;l.wash*=1.-m.g;l.gold=max(l.gold,m.b);
  return l;}
void main(){
  vec2 q=vec2(v.x*wide,(1.-v.y)*100.);float px=100./size.y;
  // The river breathes: its lines slide a little along themselves.
  float wet=smoothstep(60.,70.,q.y);vec2 sway=vec2(sin(t*.55+q.y*.11)*.55,cos(t*.7+q.x*.06)*.3)*wet;
  vec2 lick=vec2(noise(vec2(q.x*.16,q.y*.11+t*1.7))-.5,noise(vec2(q.x*.13+9.,q.y*.1+t*1.3))-.5)*vec2(3.2,2.2);
  float up=0.,heat=0.;
  for(int i=0;i<5;i++){vec3 s=ships[i];float b=burn(s);if(b<=0.)continue;
    float side=abs(q.x-s.x),above=s.y+4.-q.y,rag=fbm(vec2(q.x*.22,t*.9))*9.;
    float r=smoothstep(0.,5.,b*(46.+rag)-above+(b-1.)*8.)*smoothstep(18.6,16.4,side);
    up=max(up,r*step(-6.,above));
    vec2 d=(q-vec2(s.x,s.y-9.))/vec2(26.,24.);heat+=b*exp(-dot(d,d))*(.85+.15*noise(vec2(t*3.,s.x)));}
  for(int i=0;i<3;i++){vec4 b=boats[i];vec2 d=(q-b.xy+vec2(-4.*b.z,5.))/vec2(15.,13.);heat+=.7*exp(-dot(d,d));}
  heat=min(heat,1.6);
  vec2 g=q+sway;
  Lay c=lay(g,lick,up);
  float e=max(px*1.3,.11);Lay r=lay(g+vec2(e,0.),lick,up),d=lay(g+vec2(0.,e),lick,up);
  // The line stands proud: its edges tilt the light.
  vec2 slope=vec2(c.ink-r.ink,d.ink-c.ink)*.8+vec2(c.gold-r.gold,d.gold-c.gold)*1.1;
  vec2 rub=vec2(fbm(q*.05+3.),fbm(q*.05+21.))-.5;
  vec2 dir=(v-.5)*vec2(wide/100.,1.)*1.15;
  float gloss=room(dir+rub*.35),glossLine=room(dir+rub*.35+slope*1.6);
  vec3 col=vec3(.030,.013,.011)+vec3(.030,.010,.007)*fbm(q*.021);
  col+=vec3(.34,.25,.20)*gloss*.24;
  // A thin red wash inside the ships and hills.
  col=mix(col,vec3(.235,.030,.018)*(.75+.5*fbm(q*.4))+gloss*.03,c.wash*.92);
  float load=.78+.34*fbm(q*vec2(.5,1.7));
  vec3 red=vec3(.66,.085,.032)*load+vec3(1.,.55,.4)*glossLine*.17+max(0.,slope.x*.4-slope.y*.6)*vec3(.9,.35,.2)*.35;
  // Fire light turns the red line to gold where it falls.
  float lit=clamp(heat*(.45+.55*noise(q*.12+vec2(0.,t*.8))),0.,1.);
  float grain=hash(floor(q*2.6)),crinkle=fbm(q*1.15+4.);
  vec2 tilt=vec2(crinkle-.5,fbm(q*1.3+31.)-.5)*1.05+(vec2(grain,hash(floor(q*2.6)+5.))-.5)*.16+slope*1.3;
  float shine=room(dir*.9+tilt)+.28*pow(max(0.,noise(q*.9+vec2(t*.25,-t*.2))),4.);
  vec2 leaf=abs(fract(q/5.3+vec2(fbm(q*.3),fbm(q*.3+9.))*.12)-.5);float seam=smoothstep(.485,.5,max(leaf.x,leaf.y));shine=shine*.75+.2*hash(floor(q/5.3))-.22*seam;
  vec3 foil=mix(vec3(.50,.255,.055),vec3(1.,.70,.25),clamp(shine*1.15+.18,0.,1.))+vec3(1.,.85,.55)*pow(clamp(shine,0.,1.),3.)*.32;
  red=mix(red,foil*vec3(1.,.80,.62),lit*.72);
  col=mix(col,red,c.ink);
  float hot=clamp(up*.9,0.,1.);vec3 flame=mix(foil,vec3(1.,.50,.10)*(1.+.35*shine),.28*hot);
  col=mix(col,flame,smoothstep(.12,.62,c.gold));
  col+=vec3(1.,.30,.07)*heat*(.055+.05*gloss)+vec3(1.,.36,.08)*heat*.10*wet*fbm(vec2(q.x*.08,q.y*.7-t*.3));
  // Sparks of loose foil, drifting with the wind.
  for(int i=0;i<2;i++){float k=float(i);vec2 s=(q+vec2(-t*(5.+k*3.),t*(3.2+k)))*(.16+.07*k);vec2 id=floor(s),f=fract(s)-.5;float h=hash(id+k*17.);vec2 o=(vec2(hash(id+3.),hash(id+8.))-.5)*.7;
    float dotted=smoothstep(.055,.02,length(f-o))*step(.62,h);col+=vec3(1.,.66,.24)*dotted*clamp(heat*1.5-.25,0.,1.)*(.5+.5*sin(t*5.+h*40.));}
  col=pow(col*1.12,vec3(.93));
  float foot=smoothstep(0.,14.,100.-q.y);
  gl_FragColor=vec4(col+(hash(gl_FragCoord.xy)-.5)/255.,foot);gl_FragColor.rgb*=foot;
}`;

/** A canvas painted one colour channel per material: red for line, green for wash, blue for gold. */
function sheet(w, h, unit, make = () => document.createElement('canvas')) {
  const canvas = make(); canvas.width = Math.round(w * unit); canvas.height = Math.round(h * unit);
  const ctx = canvas.getContext('2d'); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, canvas.width, canvas.height); ctx.scale(unit, unit);
  const lay = (color, mode) => (draw) => { ctx.globalCompositeOperation = mode; ctx.fillStyle = color; ctx.strokeStyle = color; draw(ctx); };
  const clear = lay('#000', 'source-over');
  return { canvas, ctx, clear, ink: lay('#f00', 'lighter'), gold: lay('#00f', 'lighter'), douse: lay('#ff0', 'multiply'), wash(draw) { clear(draw); lay('#0f0', 'lighter')(draw); } };
}

function paintPlate(W, unit, plan) {
  const paper = sheet(W, HEIGHT, unit), rand = seeded(208);
  paper.ink((ctx) => {
    for (let i = 0; i < W / 26; i++) { const x = rand() * W, y = 6 + rand() * 24; if (Math.hypot(x - plan.moon.x, y - plan.moon.y) < 20) continue; hook(ctx, x, y, (rand() - 0.5) * 0.5, 4 + rand() * 3.4, rand() < 0.5 ? 1 : -1, 0.42); stroke(ctx, [[x - 13, y + 1.6], [x - 6, y + 0.3], [x, y]], 0.4, { swell: 0.7, tip: 0 }); }
  });
  bank(paper, -4, W * 0.42, plan.water, 21, rand); bank(paper, W * 0.5, W + 8, plan.water - 1.5, 13, rand);
  paper.clear((ctx) => ctx.fillRect(0, plan.water, W, HEIGHT));
  paper.ink((ctx) => river(ctx, W, plan.water + 2, rand));
  plan.ships.forEach((ship, i) => {
    towerShip(paper, ship.x, ship.y, ship.s);
    // The iron chains that held the northern ships together, and doomed them.
    const next = plan.ships[i + 1];
    if (next) paper.ink((ctx) => { for (let k = 0; k <= 8; k++) { const u = k / 8; ctx.beginPath(); ctx.arc(ship.x + 16 * ship.s + (next.x - ship.x - 32 * ship.s) * u, ship.y - 1 + (next.y - ship.y) * u + Math.sin(u * Math.PI) * 2.2, 0.62, 0, 7); ctx.lineWidth = 0.34; ctx.stroke(); } });
  });
  for (const ship of plan.ships) blaze(paper, ship.x, ship.y, ship.s, rand);
  return paper.canvas;
}

function paintParts(unit) {
  const paper = sheet(80, 40, unit);
  fireBoat(paper, 20, 24, 1);
  paper.wash((ctx) => { ctx.beginPath(); ctx.arc(60, 20, 9.4, 0, 7); ctx.fill(); });
  paper.gold((ctx) => { ctx.beginPath(); ctx.arc(60, 20, 8.6, 0, 7); ctx.fill(); });
  return paper.canvas;
}

/** When each boat strikes and each ship catches, in seconds. */
export function timing(plan) {
  const first = 5.2;
  return { first, ships: plan.ships.map((_, i) => first + i * 1.35), boats: Array.from({ length: plan.boats }, (_, i) => first + i * 0.7) };
}

/** Where a boat is at time t: it runs in with the wind and slows against the hull it hits. */
export function boatAt(plan, i, t) {
  const ship = plan.ships[0], goalX = ship.x - 24 * ship.s - i * 23, goalY = ship.y + 5 + (i % 2) * 11, hit = timing(plan).boats[i];
  const u = Math.max(0, Math.min(1, t / hit)), run = 1 - (1 - u) ** 1.7, from = goalX - 74 - i * 6;
  return [from + (goalX - from) * run, goalY + Math.sin(t * 1.4 + i * 2) * 0.35, 0.95 + (i % 2) * 0.14, Math.sin(t * 1.1 + i) * 0.025];
}

/** Lays the picture into a canvas. Returns { frame(t), light(x, y), destroy } or null when it can't be drawn. */
export function lacquer(canvas, { width, height, dpr = 1 }) {
  canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true });
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [kind, text] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) { const s = gl.createShader(kind); gl.shaderSource(s, text); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.error(gl.getShaderInfoLog(s)); return null; } gl.attachShader(program, s); }
  gl.linkProgram(program); gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.bindAttribLocation(program, 0, 'p'); gl.vertexAttribPointer(gl.getAttribLocation(program, 'p'), 2, gl.FLOAT, false, 0, 0);
  const W = (width / height) * HEIGHT, plan = layoutFor(W), when = timing(plan), max = gl.getParameter(gl.MAX_TEXTURE_SIZE);
  const unit = Math.min(canvas.height / HEIGHT * 1.35, max / W, 4096 / W);
  [paintPlate(W, unit, plan), paintParts(Math.min(unit * 1.1, 24))].forEach((image, i) => {
    gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image);
    for (const [k, value] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, value);
  });
  const u = (name) => gl.getUniformLocation(program, name), lamp = [0.35, 0.3];
  gl.uniform1i(u('plate'), 0); gl.uniform1i(u('parts'), 1); gl.uniform2f(u('size'), canvas.width, canvas.height); gl.uniform1f(u('wide'), W);
  gl.uniform3f(u('moon'), plan.moon.x, plan.moon.y, plan.moon.r / 8.6);
  gl.uniform3fv(u('ships'), Array.from({ length: 5 }, (_, i) => (plan.ships[i] ? [plan.ships[i].x, plan.ships[i].y, when.ships[i]] : [-999, 0, 1e6])).flat());
  return {
    frame(t) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform1f(u('t'), t); gl.uniform2f(u('lamp'), lamp[0] + Math.sin(t * 0.13) * 0.25, lamp[1]);
      gl.uniform4fv(u('boats'), Array.from({ length: 3 }, (_, i) => (i < plan.boats ? boatAt(plan, i, t) : [-999, -999, 1, 0])).flat());
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    light(x, y) { lamp[0] = x; lamp[1] = y; },
    destroy() { gl.getExtension('WEBGL_lose_context')?.loseContext(); },
  };
}
