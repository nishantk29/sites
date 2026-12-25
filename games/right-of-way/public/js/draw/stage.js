// Draws the drive with WebGL 2. The city is sent to the graphics chip once; after that each picture only moves the
// camera and the cars. No library.
import { makeCity, carShape, COLOURS, SUNWAY, CELL } from './shapes.js';

const VERT = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec3 c; layout(location=2) in vec2 m;
uniform mat4 view; uniform mat4 model; uniform vec3 eye;
out vec3 colour; out vec3 away; out vec2 wall; out float high;
void main(){ vec4 w=model*vec4(p,1.0); colour=c; wall=m; high=p.y; away=w.xyz-eye; gl_Position=view*w; }`;
const FRAG = `#version 300 es
precision highp float;
in vec3 colour; in vec3 away; in vec2 wall; in float high;
uniform vec3 haze; uniform vec3 paint; uniform float tint;
out vec4 o;
void main(){
  vec3 k=colour;
  if(tint>0.5 && min(colour.r,min(colour.g,colour.b))>0.55) k=colour*paint;
  float d=length(away);
  if(wall.y>0.5){
    // windows: rows every floor, fading out with distance so they never shimmer
    float fine=clamp(1.0-(d-90.0)/320.0,0.0,1.0);
    float row=step(0.3,fract(high/3.6)), col=step(0.16,fract(wall.x/(wall.y<1.5?2.4:3.4)));
    float glass=row*col*(wall.y<1.5?1.0:0.8);
    k=mix(k,k*vec3(0.5,0.62,0.78),mix(0.55,glass,fine));
    k+=vec3(0.2,0.14,0.06)*smoothstep(40.0,260.0,high);
  }
  o=vec4(mix(k,haze,1.0-exp(-pow(d/1500.0,2.0))),1.0);
}`;
const SKY_VERT = `#version 300 es
void main(){ vec2 p=vec2((gl_VertexID<<1)&2, gl_VertexID&2); gl_Position=vec4(p*2.0-1.0,0.9999,1.0); }`;
const SKY_FRAG = `#version 300 es
precision highp float;
uniform vec2 size; uniform float level; uniform vec3 haze; out vec4 o;
void main(){
  float up=clamp((gl_FragCoord.y/size.y-level)*1.7,0.0,1.0);
  vec3 sky=mix(haze,vec3(0.56,0.76,0.90),smoothstep(0.0,0.45,up));
  o=vec4(mix(sky,vec3(0.27,0.50,0.78),smoothstep(0.35,1.0,up)),1.0);
}`;

const HAZE = [0.93, 0.85, 0.74];
const PAINTS = [[0.95, 0.95, 0.93], [0.75, 0.77, 0.8], [0.2, 0.22, 0.27], [0.16, 0.33, 0.55], [0.55, 0.12, 0.13], [0.86, 0.78, 0.62]];
const MINE = [0.94, 0.62, 0.2];
const FOV = 1.05;

export function makeStage(canvas, data) {
  const gl = canvas.getContext('webgl2', { antialias: true, stencil: true, powerPreference: 'high-performance' });
  if (!gl) return null;
  const program = (v, f) => {
    const p = gl.createProgram();
    for (const [type, text] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) {
      const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    const at = {};
    for (const n of ['view', 'model', 'eye', 'haze', 'paint', 'tint', 'size', 'level']) at[n] = gl.getUniformLocation(p, n);
    return { p, at };
  };
  const upload = (floats) => {
    const vao = gl.createVertexArray(), buffer = gl.createBuffer();
    gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(floats), gl.STATIC_DRAW);
    [[0, 3, 0], [1, 3, 12], [2, 2, 24]].forEach(([i, n, off]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 32, off); });
    return { vao, count: floats.length / 8 };
  };
  const world = program(VERT, FRAG), sky = program(SKY_VERT, SKY_FRAG), none = gl.createVertexArray();
  const city = makeCity(data);
  const layer = (mesh) => [...mesh.cells.values()].map((c) => ({ x: c.x, z: c.z, ...upload(c.data) }));
  const ground = layer(city.ground), shade = layer(city.shadows), solid = layer(city.mesh), car = upload(carShape());
  const G = 6000, c = COLOURS.sand;
  const sand = upload([[-G, -G], [G, -G], [G, G], [-G, -G], [G, G], [-G, G]].flatMap(([x, z]) => [x, -0.02, z, c[0], c[1], c[2], 0, 0]));
  const still = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  const stats = { drawn: 0, calls: 0 };

  // The camera: eye and target in metres, then a perspective view of them.
  function look(eye, at, aspect) {
    const f = [at[0] - eye[0], at[1] - eye[1], at[2] - eye[2]], l = Math.hypot(...f); f.forEach((v, i) => (f[i] = v / l));
    const r = [-f[2], 0, f[0]], rl = Math.hypot(...r); r.forEach((v, i) => (r[i] = v / rl));
    const u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
    // An upright phone gets a wider view up and down, so the road ahead stays clear of the thumbs.
    const fov = aspect < 1 ? 1.35 : FOV, t = 1 / Math.tan(fov / 2), near = 1, far = 4000;
    const dot = (a) => a[0] * eye[0] + a[1] * eye[1] + a[2] * eye[2];
    const x = [r[0], r[1], r[2], -dot(r)], y = [u[0], u[1], u[2], -dot(u)], z = [-f[0], -f[1], -f[2], dot(f)];
    const A = (far + near) / (near - far), B = (2 * far * near) / (near - far), m = new Float32Array(16);
    for (let i = 0; i < 4; i++) { m[i * 4] = x[i] * (t / aspect); m[i * 4 + 1] = y[i] * t; m[i * 4 + 2] = z[i] * A + (i === 3 ? B : 0); m[i * 4 + 3] = -z[i]; }
    return { m, f, fov };
  }

  function cells(list, eye, f) {
    for (const k of list) {
      const dx = k.x - eye[0], dz = k.z - eye[2], d = Math.hypot(dx, dz);
      if (d > 2100 || d > CELL * 1.6 && (dx * f[0] + dz * f[2]) / d < 0.25) continue;
      gl.bindVertexArray(k.vao); gl.drawArrays(gl.TRIANGLES, 0, k.count); stats.drawn += k.count / 3; stats.calls++;
    }
  }

  function place(at, x, y, z, h) {
    const co = Math.cos(h), si = Math.sin(h);
    gl.uniformMatrix4fv(at.model, false, [co, 0, si, 0, 0, 1, 0, 0, -si, 0, co, 0, x, y, z, 1]);
  }

  function drawCar(x, z, h, colour) {
    place(world.at, x, 0.06, z, h); gl.uniform3fv(world.at.paint, colour);
    gl.drawArrays(gl.TRIANGLES, 0, car.count); stats.drawn += car.count / 3; stats.calls++;
  }

  let cam = null;
  function draw(state, dt) {
    const W = gl.drawingBufferWidth, H = gl.drawingBufferHeight, road = city.road, back = city.back;
    const me = road.place(state.s, state.d);
    // The camera hangs behind the car and swings round a little after it.
    const aim = me.h + state.psi * 0.45;
    if (!cam || dt > 0.5) cam = { h: aim };
    cam.h += Math.atan2(Math.sin(aim - cam.h), Math.cos(aim - cam.h)) * Math.min(1, dt * 5);
    const upright = W < H, back_ = upright ? 11.5 : 9.4, up = upright ? 5 : 3.7;
    const eye = [me.x - Math.cos(cam.h) * back_, up, me.z - Math.sin(cam.h) * back_];
    const at = [me.x + Math.cos(cam.h) * 14, 1.4, me.z + Math.sin(cam.h) * 14];
    const v = look(eye, at, W / H);
    stats.drawn = 0; stats.calls = 0;
    gl.viewport(0, 0, W, H); gl.clearColor(...HAZE, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);

    gl.useProgram(sky.p); gl.disable(gl.DEPTH_TEST);
    gl.uniform2f(sky.at.size, W, H); gl.uniform3fv(sky.at.haze, HAZE);
    gl.uniform1f(sky.at.level, 0.5 + (v.f[1] / Math.hypot(v.f[0], v.f[2])) / -(2 * Math.tan(v.fov / 2)));
    gl.bindVertexArray(none); gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.useProgram(world.p);
    gl.uniformMatrix4fv(world.at.view, false, v.m); gl.uniformMatrix4fv(world.at.model, false, still);
    gl.uniform3fv(world.at.eye, eye); gl.uniform3fv(world.at.haze, HAZE); gl.uniform1f(world.at.tint, 0);
    // The ground is flat layers, painted in order with no depth test, so nothing flickers.
    gl.bindVertexArray(sand.vao); gl.drawArrays(gl.TRIANGLES, 0, sand.count);
    cells(ground, eye, v.f);
    // Shadows darken the ground once, however many walls fall on the same spot.
    gl.enable(gl.STENCIL_TEST); gl.stencilFunc(gl.EQUAL, 0, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.INCR);
    gl.enable(gl.BLEND); gl.blendFunc(gl.DST_COLOR, gl.ZERO);
    cells(shade, eye, v.f);
    gl.disable(gl.STENCIL_TEST); gl.disable(gl.BLEND);

    gl.enable(gl.DEPTH_TEST);
    cells(solid, eye, v.f);
    gl.uniform1f(world.at.tint, 1); gl.bindVertexArray(car.vao);
    drawCar(me.x, me.z, me.h + state.psi, MINE);
    for (const o of state.traffic) {
      if (o.s < state.s - 40 || o.s > road.length + 150) continue;
      const p = road.place(o.s, o.d);
      drawCar(p.x, p.z, p.h, PAINTS[o.paint]);
    }
    // The other side of the road runs on by itself; these cars are scenery.
    for (let i = 0; i < 18; i++) {
      const s = ((i * 211 + state.t * (19 + (i % 4) * 2)) % back.length);
      const p = back.place(s, [-3.6, 0, 3.6][i % 3]);
      if (Math.hypot(p.x - me.x, p.z - me.z) < 700) drawCar(p.x, p.z, p.h, PAINTS[(i * 5) % PAINTS.length]);
    }
  }

  // ratio is how many canvas pixels to draw for each pixel of the page.
  function size(width, height, ratio) {
    canvas.width = Math.round(width * ratio); canvas.height = Math.round(height * ratio);
  }

  return { draw, size, road: city.road, stats, gl };
}
