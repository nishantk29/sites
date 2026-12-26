// Pours the enamel in two passes. First every drop is drawn as a cone, so that the depth test alone finds whose glass
// each point belongs to. Then the glass is lit: gold wire where two drops meet, engraving glinting up through the colour.
import { MOST, arrows, drops, frameAt, shots } from './press.js';
import { settled } from '../engine/parts.js';
const CONE = `attribute vec2 a_corner;attribute vec4 a_drop;attribute vec2 a_id;uniform vec4 u_view;varying vec2 v_id;varying vec2 v_d;varying vec2 v_shape;varying float v_turn;
void main(){vec2 p=a_drop.xy+a_corner*(a_drop.w*1.75);v_d=p-a_drop.xy;v_id=a_id;v_shape=vec2(a_drop.w,0.);v_turn=a_drop.z;vec2 q=(p-u_view.xy)/u_view.zw;gl_Position=vec4(q*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);}`;
const SHAPE = `float field(vec2 d,float turn,float r,float kind){float c=cos(turn),s=sin(turn);vec2 e=vec2(d.x*c-d.y*s,d.x*s+d.y*c);if(kind>.5&&kind<1.5)e*=vec2(1.5,.84);else if(kind>1.5&&kind<2.5)e*=vec2(1.2,.86);else if(kind>2.5&&kind<4.5)e*=vec2(.96,1.06);return length(e)-r;}`;
const MARK = `#extension GL_EXT_frag_depth:enable
precision highp float;varying vec2 v_id,v_d,v_shape;varying float v_turn;${SHAPE}
void main(){float f=field(v_d,v_turn,v_shape.x,floor(v_id.y*255./16.+.01));if(f>0.||v_shape.x<.05)discard;gl_FragDepthEXT=clamp((f+4.)/8.,0.,1.);gl_FragColor=vec4(v_id.x,mod(floor(v_id.y*255.+.5),16.)/255.,0.,1.);}`;
const FLAT = 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
const POUR = `precision highp float;varying vec2 v;uniform sampler2D u_who,u_data;uniform vec4 u_view;uniform vec2 u_px,u_lamp;uniform float u_t,u_rows,u_wire;uniform vec3 u_shots[3];${SHAPE}
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
vec4 row(float id,float k){return texture2D(u_data,vec2((k+.5)/4.,(id+.5)/u_rows));}
float who(vec2 uv){vec4 w=texture2D(u_who,uv);return floor(w.r*255.+.5)+floor(w.g*255.+.5)*256.;}
float f_of(float id,vec2 p){vec4 a=row(id,0.),b=row(id,1.);return field(p-a.xy,a.z,a.w,b.x);}
float box(vec2 p,vec2 b){vec2 d=abs(p)-b;return length(max(d,0.))+min(max(d.x,d.y),0.);}
// Small gold-edged shapes inside a drop, seen from above. Returns how far inside: x is the figure, y its trim.
void figure(vec2 e,float kind,float r,float tint,inout vec3 glass,inout float clear_,inout float line){float w=u_wire*.5;
  if(kind<.5||kind>4.5){float arm=length(max(abs(e-vec2(0.,-.10*r))-vec2(r*.34,r*.02),0.))-r*.19;if(arm<0.)glass=mix(glass,vec3(1.,.86,.62),.5);line=max(line,smoothstep(w,0.,abs(arm)));
    // A turban seen from above, wound to one side; the Sultan's is gold.
    float pick=fract(tint*7.3);vec3 wound=kind>4.5?vec3(1.,.74,.27):pick<.4?vec3(.95,.92,.85):pick<.6?vec3(.10,.62,.66):pick<.8?vec3(1.,.66,.14):vec3(.10,.24,.62);vec2 h=e-vec2(0.,.10*r);float head=length(h)-r*.27;if(head<0.){glass=wound*(.78+.3*sin((h.x*.8+h.y)*14./r+length(h)*9./r));clear_=.1;}line=max(line,smoothstep(w,0.,abs(head)));
    float spear=max(abs(e.x-r*.55)-w*.45,abs(e.y-r*.25)-r*.62);if(pick>.45&&spear<0.)glass=vec3(.98,.86,.6);}
  else if(kind<1.5){float hind=length((e-vec2(0.,-.42*r))*vec2(1.25,1.))-r*.34,chest=length((e-vec2(0.,.12*r))*vec2(1.35,1.))-r*.34,mid=box(e-vec2(0.,-.15*r),vec2(r*.2,r*.3)),neck=box(e-vec2(0.,.56*r),vec2(r*.09,r*.2))-r*.05,head=length((e-vec2(0.,.88*r))*vec2(1.9,1.))-r*.23,tail=box(e-vec2(sin(e.y*3.+u_t*2.+tint*9.)*r*.05,-.92*r),vec2(r*.03,r*.16))-r*.03;
    float h=min(min(min(hind,chest),mid),min(min(neck,head),tail));vec3 coat=tint<.4?vec3(.93,.90,.84):tint<.75?vec3(.62,.30,.13):vec3(.30,.27,.30);if(h<0.){glass=coat;clear_=.12;if(abs(e.x)<r*.035&&e.y>.3*r&&e.y<.82*r)glass=coat*.35;}line=max(line,smoothstep(w,0.,abs(h)));
    float cloth=box(e-vec2(0.,-.14*r),vec2(r*.34,r*.21));if(cloth<0.){glass=tint<.5?vec3(.86,.05,.12):vec3(.05,.30,.72);clear_=.7;}line=max(line,smoothstep(w,0.,abs(cloth)));float man=length((e-vec2(0.,-.12*r))*vec2(.85,1.5))-r*.24;if(man<0.){glass=vec3(1.,.70,.18);clear_=.3;}line=max(line,smoothstep(w,0.,abs(man)));float cap=length(e-vec2(0.,-.10*r))-r*.13;if(cap<0.)glass=vec3(.95,.93,.88);line=max(line,smoothstep(w,0.,abs(cap))*.7);}
  else if(kind<2.5){float body=length(e*vec2(1.42,1.)-vec2(0.,-.18*r))-r*.72,ears=min(length((e-vec2(r*.40,r*.52))*vec2(1.,1.2)),length((e-vec2(-r*.40,r*.52))*vec2(1.,1.2)))-r*.27,head=length(e-vec2(0.,r*.6))-r*.27,trunk=box(e-vec2(sin(e.y*2.+u_t*1.6)*r*.05,r*.98),vec2(r*.05,r*.24))-r*.05;float h=min(min(body,trunk),min(ears,head));if(h<0.){glass=vec3(.50,.57,.66);clear_=.25;}else{glass=vec3(.10,.28,.20);}line=max(line,max(smoothstep(w,0.,abs(h)),smoothstep(w,0.,abs(min(head,trunk)))*.8));
    float rug=box(e-vec2(0.,-.2*r),vec2(r*.33,r*.40));if(rug<0.){glass=vec3(.86,.03,.10);clear_=1.;}line=max(line,smoothstep(w,0.,abs(rug)));float seat=box(e-vec2(0.,-.18*r),vec2(r*.19,r*.21));if(seat<0.){glass=vec3(1.,.72,.2);clear_=.3;}line=max(line,smoothstep(w,0.,abs(seat)));}
  else if(kind<3.5){float b=box(e,vec2(r*.42,r*.62));if(b<0.){glass=vec3(.05,.50,.30);clear_=.7;}line=max(line,smoothstep(w,0.,abs(b)));float wh=min(length(e-vec2(r*.62,0.)),length(e+vec2(r*.62,0.)))-r*.2;if(wh<0.)glass=vec3(.86,.05,.1);line=max(line,smoothstep(w,0.,abs(wh)));}
  else{float b=box(e-vec2(0.,r*.25),vec2(r*.16,r*.72));if(b<0.){glass=vec3(1.,.78,.32);clear_=0.;}else glass=vec3(.10,.12,.3);line=max(line,smoothstep(w,0.,abs(b)));}}
void main(){vec2 uv=v,p=u_view.xy+vec2(v.x,1.-v.y)*u_view.zw;float me=who(uv);vec4 mark=texture2D(u_who,uv);
  vec2 d=(p-(u_view.xy+u_lamp*u_view.zw))*vec2(.022,.032);float pool=exp(-dot(d,d)*1.1);
  float gun=0.,push=0.;for(int i=0;i<3;i++){vec3 s=u_shots[i];if(s.z<0.)continue;float r=length(p-s.xy),front=s.z*24.;gun+=exp(-pow((r-front)/3.4,2.))*exp(-s.z*1.0)*1.5+exp(-r*r*.05)*exp(-s.z*5.)*3.;}
  vec3 col;
  if(mark.b>.5){
    // The open ground: clear green glass over fine engraving, with small plants set in rows.
    float ring=length(p-vec2(-3.,-60.)),a=atan(p.x+3.,p.y+60.),cut_=sin(ring*7.+sin(a*150.)*.7)*.5+.5;float g=(mix(.42,.56,cut_)+.16*pow(cut_,4.)*pool)*(.55+.6*pool)+gun*.35;col=mix(vec3(.0,.07,.06),vec3(.02,.46,.31),g);
    vec2 c=p/4.;c.x+=.5*mod(floor(c.y),2.);vec2 id=floor(c),f=(fract(c)-.5)*4.;float leaf=1e3,bud=1e3;for(int i=0;i<5;i++){float w=float(i)*1.2566;vec2 o=vec2(cos(w),sin(w))*.36;bud=min(bud,length(f-vec2(0.,-.5)-o)-.24);}leaf=min(length((f-vec2(.55,.75))*mat2(.8,-.6,.6,.8)*vec2(1.,2.6)),length((f-vec2(-.55,.75))*mat2(.8,.6,-.6,.8)*vec2(1.,2.6)))-.55;float w=u_wire*.42;
    if(bud<0.){float odd=mod(id.x+id.y*2.,3.);col=(odd<.5?vec3(.62,.05,.10):odd<1.5?vec3(.70,.52,.16):vec3(.09,.42,.46))*(.55+.5*pool);}if(leaf<0.)col=vec3(.03,.50,.30)*(.5+.6*pool);float wl=max(smoothstep(w,0.,abs(bud)),smoothstep(w,0.,abs(leaf)));col=mix(col,vec3(.62,.38,.12)*(.6+.6*pool),wl*.9);
  }else{
    vec4 a=row(me,0.),b=row(me,1.),dye=row(me,2.);float mine=field(p-a.xy,a.z,a.w,b.x),gap=-mine,near=1e3;
    for(int i=0;i<14;i++){float w=float(i)*.4488,r=(i-(i/2)*2==0)?1.:.55;vec2 o=vec2(cos(w),sin(w))*u_wire*2.3*r/u_view.zw;vec4 m=texture2D(u_who,uv+o);if(m.b>.5)continue;float id=floor(m.r*255.+.5)+floor(m.g*255.+.5)*256.;if(abs(id-me)<.5)continue;near=min(near,(f_of(id,p)-mine)*.55);}
    float edge=min(gap,near),strain=b.y,c=cos(a.z),s=sin(a.z);vec2 q=p-a.xy,e=vec2(q.x*c-q.y*s,q.x*s+q.y*c);vec3 glass=dye.rgb;float clear_=1.,line=0.;figure(e,b.x,a.w,dye.a,glass,clear_,line);
    float r=length(q),cut_=sin(r*9.+sin(atan(q.y,q.x)*10.)*.8)*.5+.5,flash=pow(max(0.,cos(atan(q.y,q.x)*3.+u_t*.4+dye.a*6.)),4.);float depth=mix(.48,.86,cut_)*(.64+.5*pool)+flash*.22;depth=mix(.82,depth,clear_*.9);
    // Pressed glass darkens. A gun's flash runs out through it from cell to cell.
    col=glass*(.16+.92*depth);col=mix(col,col*vec3(.62,.36,.42),strain*.62);col+=glass*gun*.85+vec3(1.,.55,.2)*gun*.16;
    vec2 dir=normalize(u_lamp*u_view.zw+u_view.xy-p+.01);float dome=dot(q/max(a.w,.2),dir);col*=.80+.34*smoothstep(-.6,.7,dome);col+=vec3(1.,.95,.9)*smoothstep(.16,.02,length(q-dir*a.w*.46)/max(a.w,.2)*.8)*.34*pool;
    col*=1.-.5*smoothstep(u_wire*2.6,u_wire,edge);
    vec3 gold=mix(vec3(.42,.21,.05),vec3(1.,.77,.32),.5+.35*pool+.2*noise(p*6.));col=mix(col,gold*.86,line*.85);
    float wide=min(u_wire*(1.+strain*.15),a.w*.22),wire=smoothstep(wide+u_px.x,wide-u_px.x,edge),round_=1.-abs(edge/wide-.35);vec3 g2=mix(vec3(.38,.19,.04),vec3(1.,.77,.32),clamp(.35+.45*round_+.25*pool,0.,1.))+vec3(1.,.93,.72)*pow(max(0.,round_),7.)*.5*pool;g2+=vec3(1.,.6,.25)*gun*.5;col=mix(col,g2,wire);}
  gl_FragColor=vec4(pow(col,vec3(.90)),1.);}`;
const DART = `attribute vec2 a_corner;attribute vec4 a_dart;uniform vec4 u_view;varying vec2 v_c;varying float v_k;void main(){vec2 d=vec2(cos(a_dart.z),sin(a_dart.z)),n=vec2(-d.y,d.x),p=a_dart.xy+d*a_corner.x*1.25+n*a_corner.y*.22;v_c=a_corner;v_k=a_dart.w;vec2 q=(p-u_view.xy)/u_view.zw;gl_Position=vec4(q*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);}`;
const DARTS = `precision mediump float;varying vec2 v_c;varying float v_k;void main(){float shaft=smoothstep(.42,.2,abs(v_c.y)),head=smoothstep(.0,-.1,abs(v_c.y)-(1.-v_c.x)*3.2)*step(.7,v_c.x),tail=smoothstep(.95,.8,abs(v_c.y))*step(v_c.x,-.72);float a=max(max(shaft*step(v_c.x,.75),head),tail);vec3 c=mix(vec3(1.,.93,.74),vec3(.98,.98,1.),head);if(v_c.x<-.72)c=vec3(.95,.97,1.);gl_FragColor=vec4(c,a*v_k);}`;

/** Pours the moment into a canvas. Returns { frame(clock, now) } or null when it can't be drawn. */
export function* enamel(canvas, view, { width, height, dpr = 1 }) {
  canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
  const gl = canvas.getContext('webgl', { antialias: false }), many = gl?.getExtension('ANGLE_instanced_arrays'); if (!many || !gl.getExtension('EXT_frag_depth') || !gl.getExtension('OES_texture_float')) return null;
  const make = (vs, fs) => { const p = gl.createProgram(); for (const [k, text] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(k); gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(p, s); } gl.linkProgram(p); return p; };
  const cone = make(CONE, MARK), pour = make(FLAT, POUR), dart = make(DART, DARTS), list = [], flying = [], W = canvas.width, H = canvas.height;
  const texture = (unit, w, h, format, type) => { const x = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, x); for (const [k, value] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, value); gl.texImage2D(gl.TEXTURE_2D, 0, format, w, h, 0, format, type, null); return x; };
  const whose = texture(0, W, H, gl.RGBA, gl.UNSIGNED_BYTE); texture(1, 4, MOST, gl.RGBA, gl.FLOAT); const frame = gl.createFramebuffer(), depth = gl.createRenderbuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, frame); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, whose, 0); gl.bindRenderbuffer(gl.RENDERBUFFER, depth); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, W, H); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
  const buffer = (d, use) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, use); return b; }, tri = buffer(new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW), quad = buffer(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW), cones = new Float32Array(MOST * 6), data = new Float32Array(MOST * 16), conesAt = buffer(cones.byteLength, gl.DYNAMIC_DRAW), dartsAt = buffer(400 * 16, gl.DYNAMIC_DRAW);
  const U = (p, n) => gl.getUniformLocation(p, n), bind = (p, n, size, stride, off, each) => { const at = gl.getAttribLocation(p, n); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, size, gl.FLOAT, false, stride * 4, off * 4); many.vertexAttribDivisorANGLE(at, each); };
  if (!(yield* settled(gl, [cone, pour, dart]))) return null;
  return { list, frame(clock, now = clock, come = 1) {
    const near = frameAt(view, clock), box = [near.x - near.wide / 2, near.top, near.wide, near.high];
    drops(view, clock, list); if (come < 1) list.forEach((d, i) => { d[3] *= Math.min(1, Math.max(0, come * 1.8 - (i / list.length) * 0.8)); }); list.forEach((d, i) => { cones.set([d[0], d[1], d[2], d[3], (i % 256) / 255, (d[4] * 16 + Math.floor(i / 256)) / 255], i * 6); data.set([d[0], d[1], d[2], d[3], d[4], d[5], 0, 0, d[6], d[7], d[8], d[9]], i * 16); });
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame); gl.viewport(0, 0, W, H); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.clearColor(0, 0, 1, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.useProgram(cone); gl.uniform4fv(U(cone, 'u_view'), box); gl.bindBuffer(gl.ARRAY_BUFFER, quad); bind(cone, 'a_corner', 2, 2, 0, 0); gl.bindBuffer(gl.ARRAY_BUFFER, conesAt); gl.bufferSubData(gl.ARRAY_BUFFER, 0, cones); bind(cone, 'a_drop', 4, 6, 0, 1); bind(cone, 'a_id', 2, 6, 4, 1); many.drawArraysInstancedANGLE(gl.TRIANGLE_STRIP, 0, 4, list.length);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.disable(gl.DEPTH_TEST); gl.activeTexture(gl.TEXTURE1); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 4, MOST, gl.RGBA, gl.FLOAT, data); gl.useProgram(pour); gl.uniform4fv(U(pour, 'u_view'), box); gl.uniform1i(U(pour, 'u_who'), 0); gl.uniform1i(U(pour, 'u_data'), 1); gl.uniform1f(U(pour, 'u_rows'), MOST); gl.uniform2f(U(pour, 'u_px'), near.high / H, 0); gl.uniform1f(U(pour, 'u_wire'), Math.max(0.105, (near.high / H) * 1.25)); gl.uniform1f(U(pour, 'u_t'), now); gl.uniform2f(U(pour, 'u_lamp'), 0.5 + Math.sin(now * 0.19) * 0.16, 0.34);
    const fired = shots(clock); gl.uniform3fv(U(pour, 'u_shots'), [0, 1, 2].flatMap((i) => fired[i] ?? [0, 0, -1])); gl.bindBuffer(gl.ARRAY_BUFFER, tri); bind(pour, 'p', 2, 2, 0, 0); gl.drawArrays(gl.TRIANGLES, 0, 3);
    arrows(view, clock, list, flying); if (!flying.length) return; gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.useProgram(dart); gl.uniform4fv(U(dart, 'u_view'), box); gl.bindBuffer(gl.ARRAY_BUFFER, quad); bind(dart, 'a_corner', 2, 2, 0, 0); gl.bindBuffer(gl.ARRAY_BUFFER, dartsAt); gl.bufferSubData(gl.ARRAY_BUFFER, 0, new Float32Array(flying.slice(0, 400).flat())); bind(dart, 'a_dart', 4, 4, 0, 1); many.drawArraysInstancedANGLE(gl.TRIANGLE_STRIP, 0, 4, Math.min(400, flying.length));
  } };
}
