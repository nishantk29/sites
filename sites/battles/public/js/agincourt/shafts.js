// Arrows and stakes. Every arrow is worked out once, when the page loads: which archer looses it, when, and where it comes
// down. The card then draws the whole storm from the battle's clock alone, so the slider can run it backwards, and an
// arrow that finds the ground stays standing in it.
import { poseAt, rng } from '../engine/timeline.js';
import { VOLLEY, STAKES, looseTime, standing } from './moves.js';

export const SHAFT = 12;
const SHOWN = 44; // the close-up hides the later volleys, so only what they leave in the ground is kept

// [from x y z, launch] [to x y z, flight] [stays, seed, kind, unused]; kind 0 is an arrow, 1 a stake.
export function flights(army) {
  const rand = rng(1346), out = [], unit = (id) => army.find((u) => u.id === id);
  for (const u of army.filter((q) => q.kind === 'archer')) {
    const s = u.id.endsWith('West') ? -1 : 1, horse = unit(s < 0 ? 'horseWest' : 'horseEast');
    for (const f of u.figures) for (let n = 0; looseTime(u, f, n) < VOLLEY.to; n++) {
      const at = looseTime(u, f, n), late = at > SHOWN;
      if (late && rand() > 0.06) continue;
      const [x, z] = standing(poseAt(u.keys, at), f, u.kind), lands = at + 1.75;
      const charge = lands > 29.5 && lands < 41 && u.id.startsWith('archers') && rand() < 0.7, aim = charge ? horse : unit(Math.abs(x) < 14 ? 'vanCentre' : s < 0 ? 'vanWest' : 'vanEast');
      const q = poseAt(aim.keys, lands), tx = q.x + (rand() - 0.5) * (q.w + 7), tz = Math.min(z - 5, q.z + (rand() - 0.5) * (q.d + 7) + (charge ? 1 : 3.5 * rand()));
      const far = Math.hypot(tx - x, tz - z);
      out.push(x - 0.35 * s, 4.7, z - 0.9, at, tx, 0, tz, 0.75 + far * 0.022, late || rand() < 0.15 ? 1 : 0, rand(), 0, late ? 1 : 0);
    }
  }
  return out;
}

// Three ragged rows of stakes before each body of archers, points towards the enemy and breast high to a horse.
export function stakes() {
  const rand = rng(9), out = [];
  const plant = (x, z) => out.push(x, 0, z, STAKES.from + 0.5 + rand() * 0.7, x + (rand() - 0.5) * 1.1, 2.5 + rand() * 0.6, z - 2 - rand() * 0.5, 1.5, 1, rand(), 1, 0);
  for (const s of [-1, 1]) for (let row = 0; row < 3; row++) {
    for (let k = 0; k < 13; k++) plant(s * (24.6 + k * 1.28 + (row % 2) * 0.6 + rand() * 0.4), 11.4 + row * 1.5 + rand() * 0.5);
    if (row < 2) for (let k = 0; k < 5; k++) plant(s * (6.2 + k * 1.3 + row * 0.6), 14.2 + row * 1.5 + rand() * 0.4);
  }
  return out;
}

const VS = `#version 300 es
precision highp float;
layout(location=0) in vec4 a; layout(location=1) in vec4 b; layout(location=2) in vec4 k;
uniform mat4 vp; uniform vec2 lens; uniform float t,focus; out vec2 q; flat out vec4 form; flat out vec4 tone; out float hy;
vec3 path(float u){ float d=length(b.xz-a.xz); return mix(a.xyz,b.xyz,u)+vec3(0,4.*(4.5+d*.17)*u*(1.-u),0); }
void main(){
  gl_Position=vec4(2,2,2,1); int id=gl_VertexID%6, part=gl_VertexID/6; vec2 e=vec2(id==1||id==4||id==5,id==2||id==3||id==5);
  float age=t-a.w; if(age<0.) return; vec3 P,Q; float ra,rb; vec3 col;
  if(k.z<.5){ if(k.w>.5&&t<80.) return; float u=age/b.w; if(u>1.&&k.x<.5) return; u=min(u,1.); vec3 p=path(u),d=normalize(path(u+.015)-path(u-.015));
    if(u>=1.){ d=normalize(vec3(d.x*.8+(k.y-.5)*.5,-1.,d.z*.8)); p-=d*.45; }
    P=p-d*(u>=1.?.55:.95); Q=p+d*(u>=1.?.5:.95); ra=rb=.04; col=vec3(.93,.83,.60); if(part==1){ Q=P+d*.5; ra=.05; rb=.085; col=vec3(.98,.96,.90); } if(part==2) return; }
  else { float down=clamp(age/b.w,0.,1.),s=.45+.55*(1.-pow(1.-down,2.)); vec3 up=(b.xyz-a.xyz)*1.25; P=a.xyz-vec3(0,.2,0)-up*.12*s; Q=P+up*(1.35-.35*s);
    ra=.17; rb=.15; col=vec3(.69,.52,.33); if(part==1){ P=Q-up*.02; Q=Q+normalize(up)*.75; ra=.15; rb=.02; col=vec3(.93,.87,.72); } if(part==2) return; }
  vec4 A=vp*vec4(P,1.),B=vp*vec4(Q,1.); if(A.w<1.||B.w<1.) return; vec2 ea=A.xy/A.w/lens,eb=B.xy/B.w/lens; float w=(A.w+B.w)*.5; ea*=w; eb*=w;
  float unit=focus*lens.y/w,pad=1.8/unit+.05; vec2 d=eb-ea; float L=length(d); vec2 u=L>.001?d/L:vec2(0,1),n=vec2(u.y,-u.x); float R=max(ra,rb)+pad;
  q=vec2((e.x*2.-1.)*R,e.y*(L+2.*R)-R); vec4 M=e.y<.5?A:B; gl_Position=M; gl_Position.xy=(ea+u*q.y+n*q.x)/w*M.w*lens;
  form=vec4(L,ra,rb,1./unit); tone=vec4(col,k.z); hy=mix(P.y,Q.y,clamp(q.y/max(L,.01),0.,1.)); }`;
const FS = `#version 300 es
precision highp float; in vec2 q; flat in vec4 form; flat in vec4 tone; in float hy; uniform vec3 day; out vec4 c;
void main(){ float L=form.x,e=form.w,x=abs(q.x),y=q.y,r=mix(form.y,form.z,clamp(y/max(L,.001),0.,1.)); float d=max(x-r,max(-y,y-L)),ink=max(.022,.34*e),bold=clamp(.05/e,.3,.85);
  float cover=clamp(.5-(d-ink)/e,0.,1.); if(cover<.03) discard; vec3 col=tone.rgb; if(tone.w>.5) col=mix(col,vec3(.2,.12,.1),smoothstep(.1,.5,q.x/r)*.5);
  col=mix(col,vec3(.33,.22,.14),(1.-smoothstep(.0,.7,hy))*.6*tone.w); col=mix(col,vec3(.169,.102,.078),bold*smoothstep(-ink-e*.5,-ink+e*.5,d)); c=vec4(col*day,cover); }`;

export function quiver(gl, program, army) {
  const p = program(VS, FS, ['vp', 'lens', 't', 'focus', 'day']), data = new Float32Array([...stakes(), ...flights(army)]), n = data.length / SHAFT;
  const vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  for (let i = 0; i < 3; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, SHAFT * 4, i * 16); gl.vertexAttribDivisor(i, 1); }
  gl.bindVertexArray(null);
  return { draw(light, t) {
    if (t < STAKES.from) return;
    const v = light.viewProj; gl.useProgram(p.p); gl.bindVertexArray(vao); gl.uniformMatrix4fv(p.vp, false, v); gl.uniform1f(p.t, t); gl.uniform1f(p.focus, light.tall / 2); gl.uniform3fv(p.day, light.day);
    gl.uniform2f(p.lens, Math.hypot(v[0], v[4], v[8]), Math.hypot(v[1], v[5], v[9])); gl.drawArraysInstanced(gl.TRIANGLES, 0, 12, n);
  } };
}
