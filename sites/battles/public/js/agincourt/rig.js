// Draws the jointed puppets of figures.js on the graphics card. The bones are worked out in the vertex shader from two or
// three drawn poses, a stride and a fall; each part is then one painted stroke, shaded and outlined in ink by the fragment
// shader, so a figure is as sharp close up as it is far away. Everything is seen at the painter's fixed tilt, not the camera's.
import { PARTS, SLOTS, dyeTable } from './figures.js';
import { POSES } from './moves.js';

export const FIGURE = 28; // numbers per figure, in the order of the attributes i0 to i6 below
const PART = 18;
const HEAD = `#version 300 es
precision highp float;
layout(location=0) in vec4 jt;  // joint at each end, shape, when it is worn
layout(location=1) in vec4 oa; layout(location=2) in vec4 ob; // offset from the joint, radius
layout(location=3) in vec4 cr;  // corner, nudge towards the reader, dye
layout(location=4) in vec2 sd;
layout(location=5) in vec4 i0;  // place, size
layout(location=6) in vec4 i1;  // heading, fall, roll (rearing for a horse), sunk
layout(location=7) in vec4 i2;  // pose, next pose, how far between, resting pose
layout(location=8) in vec4 i3;  // how much the action shows, stride, how hard it steps, seed
layout(location=9) in vec4 i4;  // look, tool, mud, faded
layout(location=10) in vec4 i5; // light, shown, head turn, gallop
layout(location=11) in vec4 i6; // horse's neck, rider up, drop, struck by arrows
uniform mat4 vp; uniform vec2 lens; uniform float camYaw,time,focus; uniform vec4 pose[${POSES.length * 5}]; uniform sampler2D dye;
const float PI=3.14159265, TILT_C=.8776, TILT_S=.4794;`;
const BONES = `
vec3 fL,fR,hL,hR,w; float lean,nod,twist,hipY,drawn;
vec3 rx(vec3 p,float a){ float c=cos(a),s=sin(a); return vec3(p.x,p.y*c-p.z*s,p.y*s+p.z*c); }
vec3 ry(vec3 p,float a){ float c=cos(a),s=sin(a); return vec3(p.x*c+p.z*s,p.y,p.z*c-p.x*s); }
vec3 rz(vec3 p,float a){ float c=cos(a),s=sin(a); return vec3(p.x*c-p.y*s,p.x*s+p.y*c,p.z); }
vec3 bend(vec3 a,inout vec3 b,float l1,float l2,vec3 pole){ vec3 d=b-a; float L=max(length(d),.01),m=(l1+l2)*.985; if(L>m){ b=a+d*m/L; d=b-a; L=m; }
  float x=(L*L+l1*l1-l2*l2)/(2.*L); vec3 u=d/L; pole=normalize(pole-u*dot(pole,u)+1e-4); return a+u*x+pole*sqrt(max(0.,l1*l1-x*x)); }
vec4 at(int k){ int a=int(i2.x)*5+k,b=int(i2.y)*5+k,c=int(i2.w)*5+k; return mix(pose[c],mix(pose[a],pose[b],i2.z),i3.x); }
vec3 chest(vec3 p){ return vec3(0,hipY,0)+rx(ry(p,twist),lean); }
void bones(){
  vec4 a=at(0),b=at(1),c=at(2),d=at(3),e=at(4); lean=a.w; nod=c.w; twist=d.w; hipY=47.-b.w-i6.z; w=e.xyz; fL=a.xyz; fR=b.xyz; hL=c.xyz; hR=d.xyz;
#ifdef HORSE
  hipY=79.; fL=vec3(19,37,12); fR=vec3(-19,37,12); hL.y+=32.; hR.y+=32.; vec3 o=vec3(0,79,0);
#else
  float st=i3.z,ph=i3.y*2.*PI; vec3 o=vec3(0,47,0);
  for(int s=0;s<2;s++){ float q=ph+(s==0?0.:PI); vec3 f=vec3(s==0?7.:-7.,(8.+12.*i1.w)*max(0.,-sin(q)),17.*cos(q)); if(s==0) fL=mix(fL,f,st); else fR=mix(fR,f,st); }
  hL.z-=9.*cos(ph)*st; hR.z+=4.*cos(ph)*st; hipY-=st*(2.+2.4*cos(2.*ph)); twist+=.12*st*cos(ph);
#endif
  hL=vec3(0,hipY,0)+rx(hL-o,lean); hR=vec3(0,hipY,0)+rx(hR-o,lean); w=normalize(rx(w,lean)); }
vec3 socket(int s){ return vec3(s==0?7.:-7.,hipY,0); }
vec3 man(int j,vec3 p){
  if(j==0) return p; if(j==1) return chest(p);
  if(j==2) return chest(vec3(0,35,0))+rx(ry(p,twist*.4+i5.z),lean*.55+nod);
  if(j==15) return vec3(0,hipY,0)+p;
  if(j>=3&&j<=6){ int s=(j-3)%2; vec3 f=(s==0?fL:fR)+vec3(0,5,0),k=bend(socket(s),f,23.,21.,vec3(s==0?.25:-.25,0,1)); return (j<5?k:f)+p; }
  if(j==14){ float l=texelFetch(dye,ivec2(${SLOTS.length},int(i4.x)),0).z*255.; vec3 f=(fL+fR)*.5; return vec3(0,max(hipY-l*(1.-.25*step(.5,abs(lean))),l>40.?2.:-9.),f.z*.3+lean*4.)+p; }
  vec3 l=hL,r=hR,el=bend(chest(vec3(14,30,0)),l,21.,21.,vec3(.55,-1,-.5)),er=bend(chest(vec3(-14,30,0)),r,21.,21.,vec3(-.55,-1,-.5));
  if(j==7) return el+p; if(j==8) return er+p; if(j==9) return l+p; if(j==10) return r+p;
  bool carries=i4.y==14.||i4.y==13.; vec3 y=j==11?w:carries?normalize(vec3(.2,.95,.3)):w; vec3 x=normalize(cross(y,vec3(.001,.3,1))),z=cross(x,y);
  if(j==11) return r+x*p.x+y*p.y+z*p.z;
  drawn=i4.y==12.?1.:0.;
  if(j==12) return l+x*p.x+y*p.y*(1.-.07*drawn)+vec3(0,0,p.z)-vec3(0,0,drawn*7.*abs(p.y)/50.);
  return i4.y==12.?r+p:l+vec3(0,0,-6)+p; }
#ifdef HORSE
vec3 frame(vec3 p){ float r=i1.z,g=i5.w,ph=i3.y*2.*PI; p.y+=g*3.5*sin(ph+1.)-i6.z; p=rx(p-vec3(0,14,-27),-r-g*.07*cos(ph))+vec3(0,14,-27); return p; }
vec3 neck(vec3 p){ return frame(vec3(0,66,28)+rx(p,i6.x+i5.w*.1*sin(i3.y*2.*PI))); }
vec3 beast(int j,vec3 p){
  if(j==20) return frame(p); if(j==21) return neck(p);
  if(j==22) return neck(vec3(0,30,18)+rx(ry(p,i5.z),i6.x*.35));
  if(j==31) return frame(vec3(6.*sin(time*1.3+i3.w*20.)*(1.-i5.w),46.+i5.w*14.,-52.-i5.w*12.))+p;
  int k=(j-23)%4; float g=i5.w,st=i3.z,q=i3.y*2.*PI+mix(k==0?0.:k==1?PI:k==2?PI*.5:PI*1.5,k==0?2.8:k==1?3.6:k==2?0.:.8,g),r=i1.z;
  vec3 rest=vec3(k%2==0?9.:-9.,5,k<2?30.:-29.),f=rest+st*vec3(0,mix(9.,17.,g)*max(0.,-sin(q)),mix(14.,27.,g)*cos(q));
  vec3 hip=frame(vec3(rest.x,52,k<2?28.:-27.)); float up=smoothstep(.1,.5,r)*(k<2?1.:0.);
  f=mix(f,hip+vec3(0,-22.+6.*sin(time*7.+i3.w*30.+float(k)*2.),20.+7.*sin(time*7.+i3.w*30.+float(k)*2.)),up);
  vec3 h=bend(hip,f,24.,25.,vec3(0,.2,k<2?1.:-1.)); return (j<27?h:f)+p; }
#endif
vec3 body(int j,vec3 p){
#ifdef HORSE
  p=j>=20?beast(j,p):frame(man(j,p)); p=rz(p,i1.y)+vec3(-30.*sin(i1.y),12.*abs(sin(i1.y)),0.);
#else
  p=man(j,p); p=rx(p,i1.y)+vec3(0,7.*abs(sin(i1.y)),-46.*sin(i1.y)); p=rz(p,i1.z);
#endif
  p.y-=i1.w*9.; return p; }
float th; vec3 paint(vec3 p){ float c=cos(th),s=sin(th); p.y*=1.12; float near=p.z*c-p.x*s; return vec3(p.x*c+p.z*s,p.y*TILT_C-near*TILT_S,near*TILT_C+p.y*TILT_S); }`;
const FIGURE_VS = HEAD + BONES + `
out vec2 q; out float hy; flat out vec4 form; flat out vec4 dyeA; flat out vec4 wear; flat out vec4 mood; flat out vec2 side;
void main(){
  int row=int(i4.x),when=int(jt.w),tool=int(i4.y); vec4 how=texelFetch(dye,ivec2(${SLOTS.length},row),0)*255.; int extra=int(how.w+.5),helm=int(how.x+.5);
  bool on=when==0||(when<=5&&when==helm)||(when==6&&extra%2==1)||(when==7&&extra>=2)||(when==9&&helm>1&&helm<6)||(when==21&&i6.w>.5)||(when>=10&&when<21&&(when==tool||(when==11&&tool>=12&&tool<=14)));
#ifdef HORSE
  bool person=int(jt.x)<20; if(when==8) on=true; if((person||when==8)&&i6.y<.5) on=false;
#endif
  th=PI-i1.x-camYaw; gl_Position=vec4(2,2,2,1);
  if(!on||i5.y<=0.) return;
  bones(); int shape=int(jt.z);
  vec3 A=body(int(jt.x),oa.xyz),B=body(int(jt.y),ob.xyz); float ya=A.y,yb=B.y,thin=THIN; vec3 a=paint(A),b=paint(B); float ra=oa.w*thin,rb=ob.w*thin;
  if(shape==1){ ra=oa.w*.98; rb=how.z>40.?19.:how.z>20.?18.5:ob.w; }
  if(shape==4){ float f=abs(sin(th))*abs(cos(i1.y)); ra=mix(oa.w,31.,f); rb=mix(ob.w,35.,f); }
  vec4 base=vp*vec4(i0.xyz,1.); float unit=lens.y*i0.w/base.w, pad=1.+1.6/max(unit*focus,.02);
  vec2 d=b.xy-a.xy; float L=length(d); vec2 u=L>.05?d/L:vec2(0,1),n=vec2(u.y,-u.x); float R=max(ra,rb)+pad;
  q=vec2((cr.x*2.-1.)*R,cr.y*(L+2.*R)-R); hy=mix(ya,yb,clamp(q.y/max(L,.01),0.,1.));
  vec2 at=a.xy+u*q.y+n*q.x; gl_Position=base; gl_Position.xy+=at*lens*i0.w;
  float near=((a.z+b.z)*.5+cr.z)*i0.w*.24+i3.w*.12, far=max(base.w-near,2.1); gl_Position.z=(1.003339-4.006678/far)*base.w;
  form=vec4(L,ra,rb,shape); dyeA=texelFetch(dye,ivec2(int(cr.w),row),0); wear=texelFetch(dye,ivec2(8,row),0); wear.a=how.y;
  mood=vec4(i4.z,i4.w,i5.x,i5.y); side=vec2(clamp(dot(n,vec2(.86,-.5))*2.6,-1.,1.),cos(th)); }`;
const FIGURE_FS = `#version 300 es
precision highp float;
in vec2 q; in float hy; flat in vec4 form; flat in vec4 dyeA; flat in vec4 wear; flat in vec4 mood; flat in vec2 side;
uniform vec3 day; uniform float time; out vec4 c;
const vec3 INK=vec3(.169,.102,.078),SHADE=vec3(.114,.07,.19),LIT=vec3(1.,.965,.875),VELLUM=vec3(.90,.85,.73),MUD=vec3(.36,.245,.15);
float hash(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
void main(){
  float L=form.x,ra=form.y,rb=form.z,e=length(vec2(dFdx(q.x),dFdy(q.x))),d,r; int shape=int(form.w+.5); float x=abs(q.x),y=q.y;
  if(shape==1||shape==4){ // cloth that hangs: a coat's skirt in folds, or a horse's trapper with a cut hem
    float v=clamp(y/max(L,.01),0.,1.); r=mix(ra,rb,shape==1?v*(1.6-.6*v):v); float hem=shape==1?L+3.+1.6*cos(q.x/max(rb,1.)*12.56):L-2.6+3.4*abs(fract(q.x/7.)-.5)*2.;
    d=max(x-r,max(-y-(shape==4?9.:1.),y-hem)); }
  else { float k=(ra-rb)/max(L,.001); if(L<=abs(ra-rb)+.01){ d=length(vec2(x,y-(ra>rb?0.:L)))-max(ra,rb); r=max(ra,rb); }
    else { float g=sqrt(1.-k*k),o=-k*x+g*y; d=o<0.?length(vec2(x,y))-ra:o>g*L?length(vec2(x,y-L))-rb:x*g+y*k-ra; r=mix(ra,rb,clamp(y/L,0.,1.)); } }
  float ink=max(shape==2?.5:.68,.33*e),bold=clamp(1.5/e,.3,1.),cover=clamp(.5-(d-ink)/e,0.,1.)*mood.w; if(cover<.03) discard;
  vec3 col=dyeA.rgb; float u=q.x/max(r,.5)*side.x,fine=smoothstep(.34,.12,e/r),px=e/r;
  #define STROKE(at,w,to,k) col=mix(col,to,(1.-smoothstep(w,w+px*1.2,abs(u-(at))))*(k)*fine)
  if(shape==1||shape==4){ float f=q.x/max(r,1.);
    if(shape==4){ vec2 g=vec2(q.x/8.+step(.5,fract(y/16.))*.5,y/8.); float s=length((fract(g)-.5)*vec2(1.,.8)); if(dyeA.a<.1) col=mix(col,vec3(.86,.66,.24),(1.-smoothstep(.13,.13+e*.12,s))*fine); }
    for(int i=0;i<6;i++){ float a=-.72+float(i)*.31; bool lit=i==0||i==2; col=mix(col,lit?LIT:SHADE,(1.-smoothstep(.05,.09+px,abs(f-a)))*(lit?.36:.28)*fine); }
    col=mix(col,SHADE,smoothstep(.62,.8,f)*.42); }
  else if(shape!=2){
    u+=.05*sin(y*.4+mood.z*90.);
    if(shape==3){ // the badge on the breast, seen from in front and behind
      float s=abs(side.y),bx=q.x/max(s,.15),by=y; int b=int(wear.a+.5); float m=0.;
      if(s>.3){ float a=e*.8;
        if(b==1) m=max((1.-smoothstep(2.1,2.1+a,abs(bx)))*step(-2.,by),(1.-smoothstep(2.1,2.1+a,abs(by-15.)))*(1.-smoothstep(11.,11.+a,abs(bx))));
        if(b==3) m=max((1.-smoothstep(1.7,1.7+a,abs(bx)))*(1.-smoothstep(7.,7.+a,abs(by-12.))),(1.-smoothstep(1.7,1.7+a,abs(by-13.)))*(1.-smoothstep(6.,6.+a,abs(bx))));
        if(b==2||b==4){ vec2 g=vec2(bx/8.5,by/9.); g.x+=step(1.,mod(g.y,2.))*.5; vec2 h=fract(g)-.5; m=1.-smoothstep(.17,.17+a*.12,length(h*vec2(1.25,.8))); if(b==4&&(bx>0.)!=(by>13.)) col=mix(col,vec3(.14,.28,.63),1.); } }
      col=mix(col,wear.rgb,m); }
    col=mix(col,SHADE,smoothstep(.52,.66,u)*.38); STROKE(.42,.03,SHADE,.26); STROKE(.22,.03,SHADE,.14);
    col=mix(col,LIT,(1.-smoothstep(-.68,-.56,u))*.28); STROKE(-.45,.035,LIT,.46); STROKE(-.22,.03,LIT,.3); STROKE(0.,.03,LIT,.15); }
  // Gold leaf flashes as the light moves; steel is silver leaf, and answers more quietly.
  if(dyeA.a>.3){ float g=pow(max(0.,sin(gl_FragCoord.x*.012-gl_FragCoord.y*.02+time*.9)),18.); col+=(dyeA.a>.8?vec3(.55,.45,.2):vec3(.16,.17,.18))*g*(1.-mood.y); }
  // Mud climbs from the feet, in dabs. A painted man who falls loses his colour and keeps his drawing.
  float splash=mood.x*78.-hy+30.*(noise(vec2(q.x*.35+mood.z*50.,hy*.3))-.5); col=mix(col,MUD*(.85+.4*noise(q*.5)),smoothstep(-2.,5.,splash)*.86);
  col=mix(col,mix(VELLUM,col,.42),mood.y);
  col*=mood.z; col=mix(col,mix(INK,INK*1.5,mood.y),bold*smoothstep(-ink-e*.5,-ink+e*.5,d));
  c=vec4(col*day,cover); }`;
// A shadow of wet earth under each figure, laid before the figures.
const SHADOW_VS = HEAD + `
out vec2 q; flat out float k; uniform float wide;
void main(){ q=cr.xy*2.-1.; k=i5.y*(1.-.45*i1.w); float down=min(1.,abs(i1.y)); vec2 r=vec2(wide,wide*.62)*i0.w*(1.+down*.9);
#ifdef HORSE
  float s=sin(i1.x),c=cos(i1.x); r=i0.w*vec2(mix(24.,54.,abs(s)),mix(24.,48.,abs(c)));
#endif
  gl_Position=vp*vec4(i0.x+q.x*r.x+.25,0.,i0.z+q.y*r.y,1.); }`;
const SHADOW_FS = `#version 300 es
precision highp float; in vec2 q; flat in float k; out vec4 c; void main(){ float a=(1.-smoothstep(.55,1.,length(q)))*.34*k; c=vec4(vec3(.13,.085,.06)*a,a); }`;

export function rig(gl, program) {
  const uniforms = ['vp', 'lens', 'camYaw', 'time', 'pose', 'dye', 'day', 'wide'];
  const build = (vs, fs, horse, thin) => program(vs.replace('es\n', `es\n#define THIN ${thin}\n${horse ? '#define HORSE\n' : ''}`), fs, [...uniforms, 'focus']);
  const dyes = dyeTable(), dye = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, dye); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, dyes.wide, dyes.tall, 0, gl.RGBA, gl.UNSIGNED_BYTE, dyes.data);
  for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, gl.NEAREST);
  const posed = new Float32Array(POSES.flatMap((p) => [...p.fL, p.lean, ...p.fR, p.drop, ...p.hL, p.nod, ...p.hR, p.twist, ...p.w, 0]));
  // One list of parts, six corners each, and one growing buffer of figures, for people and for horses.
  const model = (parts, horse) => {
    const corners = [[0, 0], [1, 0], [0, 1], [0, 1], [1, 0], [1, 1]], mesh = new Float32Array(parts.flatMap((p) => corners.flatMap(([x, y]) => [p.ja, p.jb, p.shape, p.when, ...p.a, p.ra, ...p.b, p.rb, x, y, p.nudge, p.slot, 0, 0])));
    const vao = gl.createVertexArray(), still = gl.createBuffer(), buf = gl.createBuffer();
    gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, still); gl.bufferData(gl.ARRAY_BUFFER, mesh, gl.STATIC_DRAW);
    [4, 4, 4, 4, 2].reduce((off, n, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, PART * 4, off * 4); return off + n; }, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    for (let i = 0; i < 7; i++) { gl.enableVertexAttribArray(5 + i); gl.vertexAttribPointer(5 + i, 4, gl.FLOAT, false, FIGURE * 4, i * 16); gl.vertexAttribDivisor(5 + i, 1); }
    gl.bindVertexArray(null);
    return { vao, buf, room: 0, corners: parts.length * 6, count: 0, paint: build(FIGURE_VS, FIGURE_FS, horse, horse ? '.9' : '.84'), shade: build(SHADOW_VS, SHADOW_FS, horse, '1.') };
  };
  const models = [model(PARTS.man(), false), model(PARTS.horse(), true)];
  const run = (which, light) => models.forEach((m) => {
    if (!m.count) return;
    const p = m[which], v = light.viewProj; gl.useProgram(p.p); gl.bindVertexArray(m.vao);
    gl.uniformMatrix4fv(p.vp, false, v); gl.uniform1f(p.camYaw, light.yaw); gl.uniform1f(p.time, light.time); gl.uniform1f(p.wide, 22); gl.uniform1f(p.focus, light.tall / 2);
    gl.uniform2f(p.lens, Math.hypot(v[0], v[4], v[8]), Math.hypot(v[1], v[5], v[9])); gl.uniform4fv(p.pose, posed); gl.uniform3fv(p.day, light.day);
    gl.uniform1i(p.dye, 0); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, dye);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, which === 'shade' ? 6 : m.corners, m.count);
  });
  return {
    // `lists` are [people, horses]: { data, n }.
    load(lists) {
      lists.forEach(({ data, n }, i) => {
        const m = models[i]; m.count = n; gl.bindBuffer(gl.ARRAY_BUFFER, m.buf);
        if (m.room !== data.length) { m.room = data.length; gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW); }
        if (n) gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, n * FIGURE);
      });
    },
    shadows: (light) => run('shade', light),
    figures: (light) => run('paint', light),
  };
}
