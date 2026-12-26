// Chapter 5, "Fire on the water", cut into black lacquer and filled with gold (the craft called qiangjin). The fleets
// are thin red lines on polished black. Where the fire touches a moored ship the lacquer is cut open and gold leaf
// fills the cut, and because the ships lie bow to stern the gold runs from hull to hull along the row.
// The picture looks north from the river: Cao Cao's row along the far bank, the wind blowing away and to the left.
import { settled } from '../engine/parts.js';
import { poseAt, place, smooth, rng } from '../engine/timeline.js';
import { NEVER, STRIDE, sheet, towerShip, fireShip, skiff, hills, tent, river, wind, flake } from './engrave.js';

export const LIT = 60;                 // when the crews set the fire ships alight (as in night.js)
const LEAD = 1;                        // a ship is alight a second before the count has lost it
const clamp = (v) => Math.min(1, Math.max(0, v));

/**
 * When the fire reaches each point of the moored row. The battle's numbers say how much of the fleet is lost by when;
 * the order is the page's own sentence: it starts where the fire ships touch and spreads along the row from there.
 */
export function spread(army) {
  const fleet = army.find((u) => u.id === 'caoFleet'), fire = army.find((u) => u.id === 'fireShips');
  const row = poseAt(fleet.keys, 64), at64 = poseAt(fire.keys, 64), x0 = row.x - row.w / 2, x1 = row.x + row.w / 2, whole = poseAt(fleet.keys, LIT).alive;
  const touch = fire.figures.map((f) => place(at64, f.u, f.v)[0]);
  let reach = LIT;
  while (reach < 64 && poseAt(fire.keys, reach).z - poseAt(fire.keys, reach).d / 2 > row.z + row.d / 2) reach += 0.05;
  const caught = (t) => 1 - poseAt(fleet.keys, t + LEAD).alive / whole;
  const N = 400, far = Array.from({ length: N }, (_, i) => { const x = x0 + ((i + 0.5) / N) * (x1 - x0); return { i, d: Math.min(...touch.map((tx) => Math.abs(x - tx))) }; });
  const times = new Float64Array(N);
  far.sort((a, b) => a.d - b.d).forEach(({ i }, rank) => {
    const share = (rank + 0.5) / N;
    if (caught(100) < share) { times[i] = NEVER; return; }
    let lo = LIT, hi = 100;
    for (let k = 0; k < 30; k++) { const mid = (lo + hi) / 2; if (caught(mid) < share) lo = mid; else hi = mid; }
    times[i] = Math.max(reach, hi);
  });
  return { x0, x1, reach, touch, caught, at: (x) => times[Math.min(N - 1, Math.max(0, Math.floor(((x - x0) / (x1 - x0)) * N)))] };
}

/** Every number that depends on the picture's size, in units of a hundredth of its height. A phone gets fewer, bigger ships. */
export function layoutFor(width, height) {
  const W = (width / height) * 100, hulls = Math.min(9, Math.max(5, Math.round(width / 120))), edge = W * 0.04;
  const pitch = (W - edge * 2) / hulls, s = pitch / 29.5, water = Math.max(55, 46 * s + 7);
  return { W, hulls, edge, pitch, s, water, boats: hulls > 6 ? [0, 2, 4, 7, 9] : [0, 3, 5, 7], hill: Math.max(24, 30 * s), drift: 55, unit: height / 100 };
}

const VERT = `attribute vec2 p,a;attribute vec4 q;attribute vec2 r;
uniform vec4 place,tm,fx;uniform vec3 view;
varying vec2 vq;varying vec4 vs;varying float vg;
void main(){
  float kind=q.y,t=tm.x,clock=tm.y,tc=q.x+tm.w,alpha=1.,cut=smoothstep(0.,.7,t-tc);vec2 pos=p;
  float come=smoothstep(0.,.08,(tm.z-.42)/.58*1.1-r.y);
  if(kind==2.||kind==9.){vec2 d=p-a;float h=-d.y,g=smoothstep(0.,2.6,t-tc)*(1.-fx.x);
    g*=.86+.14*sin(clock*3.1+r.x*17.);pos=a+d*g;pos.x+=(sin(clock*2.3+r.x*40.+h*.4)*.075-.06)*h*g;alpha=step(.02,g);cut=1.;}
  else if(kind==5.){float age=fract(clock*(.05+.06*fract(r.x*7.))+r.x),spin=clock*(1.5+3.*fract(r.x*13.))+r.x*50.;
    vec2 c=q.zw;float cs=cos(spin*.7),sn=sin(spin*.7);c=vec2(c.x*cs-c.y*sn,c.x*sn+c.y*cs);c.x*=cos(spin);
    pos=a+vec2(-1.,-.5)*age*fx.w+vec2(sin(age*9.+r.x*30.),cos(age*7.+r.x*11.))*2.2*age+c*r.y;
    alpha=step(tc,t)*sin(3.14159*age)*step(.99,tm.z);cut=1.;come=1.;}
  else if(kind==3.){float span=view.x+60.,sx=mod(a.x-clock*(2.5+3.5*fract(r.x*5.))+30.,span)-30.;pos.x+=sx-a.x;pos.y-=(a.x-sx)*.03;
    float e=pos.x/view.x;alpha=smoothstep(-.08,.08,e)*smoothstep(1.08,.92,e);}
  else if(kind==4.){pos.x+=sin(clock*.55+a.y*.11)*.5;pos.y+=cos(clock*.7+a.x*.06)*.22;}
  else if(kind==10.){float ang=sin(t*4.4)*r.x;vec2 d=p-a;pos=a+vec2(d.x*cos(ang)-d.y*sin(ang),d.x*sin(ang)+d.y*cos(ang));}
  float ct=cos(place.w),st=sin(place.w);pos=vec2(pos.x*ct-pos.y*st,pos.x*st+pos.y*ct)*place.z+place.xy;
  alpha*=come*(1.-fx.y);
  float water=place.z==1.?view.z:place.y;vg=0.;
  if(view.y>.5){float deep=water-pos.y;pos.y=water+deep*.82;pos.x+=sin(pos.y*.9+clock*1.3)*.012*deep*deep*.2;vg=deep;alpha*=kind==7.||kind==9.?0.:mix(.2,.62,cut);}
  if(kind==0.)alpha*=1.-r.x;
  vq=pos;vs=vec4(kind,cut,kind==2.?q.z:q.w,alpha);
  gl_Position=vec4(pos.x/view.x*2.-1.,1.-pos.y/50.,0.,1.);
}`;
const NOISE = `precision highp float;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return noise(p)*.55+noise(p*2.1+7.)*.3+noise(p*4.3+3.)*.15;}
uniform vec2 lamp;
// What the gloss reflects: a tall window and a low lamp, both soft (as on the plate).
float room(vec2 d){vec2 w=d-lamp;float win=smoothstep(.34,.0,abs(w.x+w.y*.35))*smoothstep(1.5,.1,abs(w.y));return win*.75+.9*exp(-dot(w,w)*3.2);}
`;
const FRAG = NOISE + `varying vec2 vq;varying vec4 vs;varying float vg;uniform vec4 tm,fx;uniform vec3 view;uniform vec4 lit;
// Gold leaf: crinkled, laid in squares whose seams show, catching the light in patches.
vec3 foil(vec2 q,float ac){
  vec2 dir=(q/vec2(view.x,100.)-.5)*vec2(view.x/100.,1.)*1.15;float grain=hash(floor(q*2.6)),crinkle=fbm(q*1.15+4.);
  vec2 tilt=vec2(crinkle-.5,fbm(q*1.3+31.)-.5)*1.05+(vec2(grain,hash(floor(q*2.6)+5.))-.5)*.16+vec2(ac,-ac)*.25;
  float shine=room(dir*.9+tilt)+.28*pow(max(0.,noise(q*.9+vec2(tm.y*.25,-tm.y*.2))),4.);
  vec2 leaf=abs(fract(q/5.3+vec2(fbm(q*.3),fbm(q*.3+9.))*.12)-.5);float seam=smoothstep(.485,.5,max(leaf.x,leaf.y));shine=shine*.75+.2*hash(floor(q/5.3))-.22*seam;
  return mix(vec3(.50,.255,.055),vec3(1.,.70,.25),clamp(shine*1.15+.18,0.,1.))+vec3(1.,.85,.55)*pow(clamp(shine,0.,1.),3.)*.32;}
void main(){
  float kind=floor(vs.x+.5),c=vs.y,ac=vs.z,al=vs.w;if(al<.004)discard;
  vec3 gold=foil(vq,kind==2.?0.:ac),red=(kind==6.||kind==10.?vec3(1.,.34,.10):vec3(.66,.045,.04))*(.8+.34*fbm(vq*vec2(.5,1.7)))*(1.-.2*ac),col;
  // Fire light warms the red line near it before it is cut.
  float near=smoothstep(lit.x-lit.z,lit.x,vq.x)*smoothstep(lit.y+lit.z,lit.y,vq.x)*lit.w;
  if(kind==7.){col=mix(vec3(.072,.015,.011),vec3(.21,.06,.016),c*.55)+vec3(.06,.015,.0)*near;al*=.95;}
  else if(kind==9.)col=vec3(.09,.026,.01);
  else if(kind==2.)col=mix(vec3(1.,.66,.2),gold*1.25,smoothstep(0.,.45,ac));
  else if(kind==8.||kind==5.)col=gold;
  else if(kind==1.){col=gold;al*=c;}
  else{col=mix(red*(1.+.5*near),gold*(1.+.14*ac),c)+vec3(1.,.8,.5)*c*(1.-c)*1.8;
    if(kind==3.)col*=.9;
    if(kind==4.)col=mix(col,gold*.85,near*exp(-(vq.y-view.z)/26.)*(.35+.65*noise(vq*.3+vec2(tm.y*.4,0.))));}
  if(view.y>.5)al*=smoothstep(-.1,.35,sin(vq.y*2.4+sin(vq.x*.33+tm.y*.8)*1.5))*exp(-vg/(view.z*.5));
  gl_FragColor=vec4(col*al,al);
}`;
const HEAT = 16;
const GROUND_VERT = 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
const GROUND = NOISE + `varying vec2 v;uniform vec4 tm;uniform vec3 view;uniform float reach;uniform vec3 heat[${HEAT}];
void main(){
  vec2 q=vec2(v.x*view.x,(1.-v.y)*100.);
  vec2 rub=vec2(fbm(q*.05+3.),fbm(q*.05+21.))-.5,dir=(v-.5)*vec2(view.x/100.,1.)*1.15;
  float gloss=room(dir+rub*.35),wet=smoothstep(view.z-1.,view.z+2.,q.y),glow=0.,streak=0.;
  for(int i=0;i<${HEAT};i++){vec3 h=heat[i];if(h.z<=0.)continue;
    vec2 d=(q-h.xy)/vec2(reach,reach*1.15);glow+=h.z*exp(-dot(d,d));
    float dx=(q.x-h.x)/(reach*.42);streak+=h.z*exp(-dx*dx)*exp(-max(0.,q.y-h.y)/(reach*2.6));}
  vec3 col=vec3(.030,.013,.011)+vec3(.030,.010,.007)*fbm(q*.021);
  col+=vec3(.34,.25,.20)*gloss*.22;
  col+=vec3(1.,.30,.07)*min(glow,1.7)*(.085+.05*gloss);
  // The polished black gives the fire back, broken where the wave lines cross it.
  float band=smoothstep(.25,.75,noise(vec2(q.x*.1+sin(q.y*.8+tm.y*.6),q.y*1.5-tm.y*.45)));
  col+=vec3(1.,.44,.1)*min(streak,1.6)*wet*(.05+.2*band);
  // It arrives as lacquer does: poured, rising up the picture with a bright lip.
  float a=smoothstep(0.,.1,tm.z*2.6-v.y-fbm(q*.04)*.5);
  col+=vec3(.5,.3,.2)*a*(1.-a)*2.;
  col=pow(col*1.1,vec3(.94));
  gl_FragColor=vec4((col+(hash(gl_FragCoord.xy)-.5)/255.)*a,a);
}`;

/** Cuts the whole picture once, a ship at a time. Returns the corners and where each part lies in them. */
export function* engrave(lay, army, thin) {
  const { W, hulls, edge, pitch, s, water } = lay, fire = spread(army), rand = rng(208), page = sheet(thin), parts = {};
  const X = (x) => edge + ((x - fire.x0) / (fire.x1 - fire.x0)) * (W - edge * 2), back = (px) => fire.x0 + ((px - edge) / (W - edge * 2)) * (fire.x1 - fire.x0);
  const part = function* (name, draw) { const from = page.count; yield* draw(); parts[name] = [from, page.count - from]; yield; };
  page.pen.order = (x) => clamp(x / W) * 0.9;
  const row = Array.from({ length: hulls }, (_, i) => {
    const x = edge + (i + 0.5) * pitch, span = Array.from({ length: 9 }, (_, k) => fire.at(back(x + (k / 8 - 0.5) * pitch)));
    return { x, t: Math.min(...span), world: back(x) };
  });
  yield; yield* part('back', function* () {
    wind(page, W, 5, water - lay.hill - 2, 9, 5.2, rand);
    page.poly(Array.from({ length: 28 }, (_, i) => [W * 0.84 + Math.cos(i / 28 * 6.2832) * (3.6 + s * 2), 13 + Math.sin(i / 28 * 6.2832) * (3.6 + s * 2)]), 8, NEVER);
    hills(page, -4, W + 8, water - 5 * s, lay.hill, rand);
    // The camp stands behind the row and shows between the ships. The fire reaches a tent by the same rule as in the usual picture.
    for (let i = 0; i <= hulls; i++) for (let k = 0; k < 2; k++) {
      yield;
      const x = edge + i * pitch + (k - 0.5) * 4.6 * s, world = back(x), at = 67 + Math.abs(world + 6) * 0.16 + k * 4.5 + rand() * 4;
      tent(page, x, water - (19 + k * 5) * s, (1.7 - k * 0.3) * s, at, rand);
    }
  });
  yield* part('row', function* () { for (const hull of row) {
    // Once a hull has caught the fire runs its length quickly, then waits at the next bow: that is the jump.
    const when = (px, py) => { const at = fire.at(back(px)); return at >= NEVER && hull.t >= NEVER ? NEVER : hull.t + Math.min(1.3, at - hull.t) + Math.max(0, water - py) / s * 0.045; };
    towerShip(page, hull.x, water, s, when, rand); yield;
  } });
  yield* part('water', function* () { river(page, W, water + 2.5 * s, 2.6 + s * 2.2, rand); yield; wind(page, W, water + 8, 96, 7, 5.5, rand, false); });
  yield* part('flakes', function* () { for (const hull of row) if (hull.t < NEVER) for (let i = 0; i < 16; i++) flake(page, hull.x + (rand() - 0.5) * pitch * 0.8, water - (7 + rand() * 20) * s, (0.34 + rand() * 0.5) * (0.7 + s * 0.5), hull.t + 1.2 + rand() * 3, rand()); });
  page.pen.order = () => 0;
  yield* part('boat', function* () { fireShip(page); });
  yield* part('skiff', function* () { skiff(page); });
  return { data: new Float32Array(page.out), parts, row, fire, X };
}

/** Where a fire ship and its crew's boat are at battle time t, in the picture: [x, y, how near (0 to 1)] each. */
export function boatsAt(lay, cut, unit, f, t) {
  const { s, water } = lay, depth = (z) => 1 - Math.exp(-Math.max(0, z + 8) / 4.5), y = (z) => water + 1.5 * s + (100 - water) * 1.08 * depth(z);
  const [x, z] = place(poseAt(unit.keys, t), f.u, f.v), rank = f.v > 0.5 ? 5.5 * s * (1 - depth(z)) : 0;
  // The crew: aboard until the ships are lit, then dropping back (the same path as in the usual picture).
  const u = smooth(clamp((t - LIT) / 13)), [lx, lz] = t < LIT ? [x, z] : place(poseAt(unit.keys, LIT), f.u, f.v), sx = lx + 1.5 - u * 7, sz = lz + 1.5 + u * 12 + f.jz;
  return { ship: [cut.X(x), y(z) + rank, depth(z)], crew: [cut.X(sx), y(sz) + rank, depth(sz)] };
}

function program(gl, vert, frag, names) {
  const p = gl.createProgram();
  for (const [kind, text] of [[gl.VERTEX_SHADER, vert], [gl.FRAGMENT_SHADER, frag]]) { const sh = gl.createShader(kind); gl.shaderSource(sh, text); gl.compileShader(sh); gl.attachShader(p, sh); }
  names.forEach((n, i) => gl.bindAttribLocation(p, i, n));
  gl.linkProgram(p);
  const at = {};
  return { p, u: (n) => at[n] ?? (at[n] = gl.getUniformLocation(p, n)) };
}

/** Lays the picture into a canvas: { frame({ t, clock, k }), light(x, y), destroy } or null when it cannot be drawn. */
export function* qiangjin(canvas, { width, height, dpr = 1, army }) {
  canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: true });
  if (!gl) return null;
  const lay = layoutFor(width, height), cut = yield* engrave(lay, army, 1.25 / (lay.unit * dpr));
  const ground = program(gl, GROUND_VERT, GROUND, ['p']), lines = program(gl, VERT, FRAG, ['p', 'a', 'q', 'r']);
  if (!(yield* settled(gl, [ground.p, lines.p]))) return null;
  const full = gl.createBuffer(), mesh = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, full); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.bindBuffer(gl.ARRAY_BUFFER, mesh); gl.bufferData(gl.ARRAY_BUFFER, cut.data, gl.STATIC_DRAW);
  const fireShips = army.find((u) => u.id === 'fireShips'), crews = lay.boats.map((i) => fireShips.figures[i]);
  const heat = new Float32Array(HEAT * 3), lamp = [0.35, 0.3], { W, s, water, pitch } = lay, where = crews.map(() => null);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  function frame({ t, clock, k }) {
    gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    // Where the light comes from this frame: each hull that has caught, each fire ship, and the camp behind.
    let n = 0, left = W, right = 0, power = 0;
    const warm = (x, y, p) => { if (p > 0.01 && n < HEAT) heat.set([x, y, p], n++ * 3); };
    heat.fill(0);
    for (const hull of cut.row) { const p = clamp((t - hull.t) / 3); if (p > 0) { left = Math.min(left, hull.x); right = Math.max(right, hull.x); power = Math.max(power, p); } warm(hull.x, water - 11 * s, p * (0.86 + 0.14 * Math.sin(clock * 5 + hull.x))); }
    crews.forEach((f, i) => {
      const at = boatsAt(lay, cut, fireShips, f, t), sunk = clamp((t - f.falls) / 4), burn = clamp((t - LIT - f.luck * 1.5) / 2) * (1 - sunk);
      where[i] = { ...at, f, sunk, size: s * 1.2 * (1 + 0.35 * at.ship[2]) };
      warm(at.ship[0], at.ship[1] - 6 * where[i].size, burn * 0.7);
      if (burn > 0.3 && at.ship[2] < 0.2) { left = Math.min(left, at.ship[0]); right = Math.max(right, at.ship[0]); power = Math.max(power, burn * 0.6); }
    });
    warm((left + right) / 2, water - 22 * s, clamp((t - 68) / 5) * 0.6);

    gl.useProgram(ground.p);
    gl.bindBuffer(gl.ARRAY_BUFFER, full); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    for (let i = 1; i < 4; i++) gl.disableVertexAttribArray(i);
    gl.uniform4f(ground.u('tm'), t, clock, k, 0); gl.uniform3f(ground.u('view'), W, 0, water); gl.uniform2f(ground.u('lamp'), lamp[0] + Math.sin(clock * 0.13) * 0.2, lamp[1]);
    gl.uniform1f(ground.u('reach'), 9 + 13 * s); gl.uniform3fv(ground.u('heat[0]'), heat);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.useProgram(lines.p); gl.bindBuffer(gl.ARRAY_BUFFER, mesh);
    for (const [i, size, off] of [[0, 2, 0], [1, 2, 2], [2, 4, 4], [3, 2, 8]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, size, gl.FLOAT, false, STRIDE * 4, off * 4); }
    gl.uniform2f(lines.u('lamp'), lamp[0] + Math.sin(clock * 0.13) * 0.2, lamp[1]);
    gl.uniform4f(lines.u('lit'), left, right, pitch * 1.6, power);
    const draw = (name, mirror = 0, at = [0, 0, 1, 0], base = 0, die = 0, fade = 0) => {
      gl.uniform4f(lines.u('place'), ...at); gl.uniform4f(lines.u('tm'), t, clock, k, base); gl.uniform3f(lines.u('view'), W, mirror, water); gl.uniform4f(lines.u('fx'), die, fade, 0, lay.drift);
      gl.drawArrays(gl.TRIANGLES, ...cut.parts[name]);
    };
    // A boat pitches as it runs and lies over a little once it is abandoned; the nearer it is, the bigger.
    const ship = (b, mirror) => draw('boat', mirror, [b.ship[0], b.ship[1] + Math.sin(clock * 1.5 + b.f.phase) * 0.25 * b.size + b.sunk * 5 * b.size, b.size, Math.sin(clock * 1.2 + b.f.phase) * 0.035 + b.sunk * 0.5 * (b.f.jx > 0 ? 1 : -1)], LIT + b.f.luck * 1.5, b.sunk, b.sunk * 0.9);
    const near = where.slice().sort((p, q) => p.ship[1] - q.ship[1]);
    draw('back'); draw('row', 1);
    for (const b of near) ship(b, 1);
    draw('water'); draw('row');
    for (const b of near) ship(b, 0);
    for (const b of where) if (b.crew[1] < 112) draw('skiff', 0, [b.crew[0], b.crew[1] + Math.sin(clock * 1.7 + b.f.phase) * 0.2, s * 1.3 * (1 + 0.5 * b.crew[2]), Math.sin(clock * 1.4 + b.f.phase) * 0.05]);
    draw('flakes');
  }
  return { frame, light(x, y) { lamp[0] = x; lamp[1] = y; }, destroy() { gl.getExtension('WEBGL_lose_context')?.loseContext(); } };
}
