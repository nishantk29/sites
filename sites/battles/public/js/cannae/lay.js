// Lays the stones: one instanced square each, cut, chipped and polished in the shader, over a bed of mortar.
import { FLOATS, MOST, men, plain } from './pocket.js';
import { settled } from '../engine/parts.js';
const VERT = `attribute vec2 a_corner;attribute vec4 a_from,a_to,a_time;attribute vec3 a_size;attribute vec4 a_dye;uniform vec4 u_view;uniform float u_t,u_pass,u_come;varying vec2 v_at,v_half,v_pos;varying vec4 v_dye;varying float v_round,v_turn,v_live;
float ease(float u){u=clamp(u,0.,1.);return u*u*(3.-2.*u);}
void main(){float k=ease((u_t-a_time.x)/a_time.y),gone=clamp((u_t-a_time.z)/.8,0.,1.);vec2 mid=mix(a_from.xy,a_to.xy,k);float a=mix(a_from.z,a_to.z,k),up=sin(k*3.14159);v_live=a_from.w*(1.-gone);if(u_pass<.5)v_live=step(.001,gone)*step(a_time.z,9e5);
  // The floor is laid outward from the middle as the picture arrives; a stone drops the last little way into its bed.
  float land=clamp((u_come*1.3-length(mid-u_view.xy-u_view.zw*.5)/(length(u_view.zw)*.5)-a_dye.w*.12)/.14,0.,1.);v_live*=land;
  // On the move a stone stands a little proud of the bed; when it is lost it lifts right out.
  float grow=(u_pass<.5?1.:1.+up*.10+gone*.5+(1.-a_from.w)*.25)+(1.-land)*.5;vec2 half_=a_size.xy*.5,p=a_corner*(half_+.12);float tip=a_time.w>0.&&u_pass>.5?max(.12,abs(cos(k*3.14159))):1.;float c=cos(a),s=sin(a);vec2 w=mid+mat2(c,s,-s,c)*(p*vec2(1.,tip))*grow;if(u_pass>.5&&u_pass<1.5)w+=vec2(.10,.16)*(1.+up*2.+gone*3.);
  v_at=p;v_half=half_;v_pos=w;v_dye=a_dye;if(a_time.w>0.&&k<.5)v_dye.rgb=vec3(.54,.33,.16)*a_time.w;v_round=a_size.z;v_turn=a;vec2 q=(w-u_view.xy)/u_view.zw;gl_Position=v_live<=0.?vec4(2.):vec4(q*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);}`;
const FRAG = `precision highp float;varying vec2 v_at,v_half,v_pos;varying vec4 v_dye;varying float v_round,v_turn,v_live;uniform vec4 u_view;uniform vec2 u_lamp;uniform float u_pass,u_px;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
void main(){float flat_=step(v_round,0.),h=v_dye.a,h2=hash(vec2(h*91.,7.)),r=abs(v_round)+.045;vec2 d=abs(v_at)-v_half+r;float edge=length(max(d,0.))+min(max(d.x,d.y),0.)-r+(noise(v_at*5.+h*60.)-.5)*.10*(1.-flat_);
  if(u_pass<.5){float in_=smoothstep(.05,-.05,edge);vec2 side=v_at/max(length(v_at),.01);float c=cos(v_turn),s=sin(v_turn);side=mat2(c,s,-s,c)*side;float lip=smoothstep(-.22,.0,edge)*dot(side,vec2(.45,.8));gl_FragColor=vec4(vec3(.40,.33,.265)*(.62+.3*noise(v_pos*2.6))*(1.+lip*.8),in_*.75);return;}
  float cover=smoothstep(u_px,-u_px,edge)*min(1.,v_live*1.6);if(u_pass<1.5){gl_FragColor=vec4(.03,.015,.01,.55*smoothstep(.12,-.12,edge)*min(1.,v_live*1.6));return;}if(cover<=0.)discard;
  float c=cos(v_turn),s=sin(v_turn);mat2 R=mat2(c,s,-s,c);vec3 col=v_dye.rgb*(.82+.32*h);col=mix(col,col.gbr,.05*(h2-.5));col*=.88+.22*noise(v_at*6.+h*40.);
  vec2 q=(v_pos-u_view.xy)/u_view.w,l=(u_lamp-q)*vec2(1.,1.);float pool=exp(-dot(l,l)*1.5);vec2 lean=vec2(h-.5,h2-.5)*.34;float face=max(0.,dot(normalize(vec3(lean+R*v_at*.25,1.)),normalize(vec3(l*.9,.8))));
  vec2 side=R*(v_at/max(length(v_at),.01));float rim=smoothstep(-.17,-.02,edge)*(1.-flat_);col*=(.50+.62*face)*(.74+.48*pool);col+=col*rim*dot(side,normalize(vec2(-.5,-.85)+l*.6))*.62;col+=vec3(1.,.9,.7)*pow(face,36.)*.16*pool*(1.-flat_);
  if(flat_>.5)col=vec3(.075,.045,.035)*(.7+.5*pool);gl_FragColor=vec4(pow(col*1.30,vec3(.94)),cover);}`;
const BED = `precision highp float;varying vec2 v;uniform vec4 u_view;uniform vec2 u_lamp;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
void main(){vec2 p=u_view.xy+vec2(v.x,1.-v.y)*u_view.zw,q=(p-u_view.xy)/u_view.w,l=u_lamp-q;float pool=exp(-dot(l,l)*1.5);gl_FragColor=vec4(vec3(.15,.10,.07)*(.7+.35*noise(p*3.1)+.25*noise(p*.4))*(.7+.55*pool),1.);}`;

/** Lays the moment into a canvas. Returns { frame(clock, now) } or null when there is no WebGL. */
export function* floor(canvas, view, { width, height, dpr = 1 }) {
  canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
  const gl = canvas.getContext('webgl', { antialias: false }), many = gl?.getExtension('ANGLE_instanced_arrays'); if (!many) return null;
  const make = (vs, fs) => { const p = gl.createProgram(); for (const [k, text] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(k); gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(p, s); } gl.linkProgram(p); return p; };
  const bed = make('attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}', BED), stone = make(VERT, FRAG), stones = yield* plain(view), fixed = new Float32Array(stones.length * 19), live = new Float32Array(MOST * FLOATS);
  for (let i = 0; i < stones.length; i++) { const s = stones[i]; if (i % 500 === 0) yield; fixed.set([s.x, s.z, s.a, 1, s.to.x, s.to.z, s.to.a, 0, s.start, s.long, s.out, s.shade ?? 0, s.w, s.h, 0.05, ...s.dye, s.seed], i * 19); }
  if (!(yield* settled(gl, [bed, stone]))) return null;
  const buffer = (d, use) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, use); return b; }, tri = buffer(new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW), quad = buffer(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW), ground = buffer(fixed, gl.STATIC_DRAW), troops = buffer(live.byteLength, gl.DYNAMIC_DRAW);
  const U = (p, n) => gl.getUniformLocation(p, n), bind = (p, n, size, stride, off, each) => { const at = gl.getAttribLocation(p, n); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, size, gl.FLOAT, false, stride * 4, off * 4); many.vertexAttribDivisorANGLE(at, each); };
  const box = [-view.wide / 2, view.top, view.wide, view.high];
  const common = (p, lamp) => { gl.useProgram(p); gl.uniform4fv(U(p, 'u_view'), box); gl.uniform2fv(U(p, 'u_lamp'), lamp); };
  const pass = (n, count) => { gl.uniform1f(U(stone, 'u_pass'), n); many.drawArraysInstancedANGLE(gl.TRIANGLE_STRIP, 0, 4, count); };
  return { stones: stones.length, troops: MOST, draw: (t) => men(live, view, t), frame(clock, now = clock, come = 1) {
    const lamp = [view.wide / view.high * 0.42 + Math.sin(now * 0.17) * 0.12, 0.28], count = men(live, view, clock); gl.viewport(0, 0, canvas.width, canvas.height); gl.disable(gl.BLEND);
    common(bed, lamp); gl.bindBuffer(gl.ARRAY_BUFFER, tri); bind(bed, 'p', 2, 0, 0, 0); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA); common(stone, lamp); gl.uniform1f(U(stone, 'u_t'), clock); gl.uniform1f(U(stone, 'u_come'), come); gl.uniform1f(U(stone, 'u_px'), (view.high / canvas.height) * 0.75);
    gl.bindBuffer(gl.ARRAY_BUFFER, quad); bind(stone, 'a_corner', 2, 0, 0, 0); gl.bindBuffer(gl.ARRAY_BUFFER, ground); [['a_from', 4, 0], ['a_to', 4, 4], ['a_time', 4, 8], ['a_size', 3, 12], ['a_dye', 4, 15]].forEach(([n, size, off]) => bind(stone, n, size, 19, off, 1));
    for (const n of [0, 1, 2]) pass(n, stones.length);
    gl.bindBuffer(gl.ARRAY_BUFFER, troops); gl.bufferSubData(gl.ARRAY_BUFFER, 0, live.subarray(0, count * FLOATS)); bind(stone, 'a_from', 4, FLOATS, 0, 1); bind(stone, 'a_size', 3, FLOATS, 4, 1); bind(stone, 'a_dye', 4, FLOATS, 7, 1);
    for (const n of ['a_to', 'a_time']) gl.disableVertexAttribArray(gl.getAttribLocation(stone, n)); gl.vertexAttrib4f(gl.getAttribLocation(stone, 'a_to'), 0, 0, 0, 0); gl.vertexAttrib4f(gl.getAttribLocation(stone, 'a_time'), 1e6, 1, 1e6, 0);
    pass(1, count); pass(2, count);
  } };
}
