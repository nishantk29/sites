// An X-ray of a broken wrist. Bone is worked out the way a film records it: a beam crosses more hard wall at the edge of a
// hollow bone than through its middle, so the edges come out white. The plate develops as the beam passes, then dye runs
// down the arteries to the fingertips.
import { BREAK, REACH, WRIST, arteries, bones, flesh } from './hand.js';

export const END = 9;
const COUNT = bones.length;
const VERT = 'attribute vec2 p;varying vec2 uv;void main(){uv=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
const NOISE = `float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}`;
// The first pass: how much bone and how much flesh the beam meets at each point. It is drawn once.
const PLATE = `precision highp float;varying vec2 uv;uniform vec2 size,origin;uniform vec4 turn;uniform vec4 ends[${COUNT}];uniform vec4 wide[${COUNT}];uniform vec4 small[${WRIST.length}];uniform vec2 smallTurn[${WRIST.length}];uniform vec4 skin[${flesh.length}];uniform vec2 skinWide[${flesh.length}];
${NOISE}
float chord(float r,float d){return sqrt(max(0.,r*r-d*d));}
float lattice(vec2 p,vec2 dir){vec2 q=vec2(dot(p,dir),dot(p,vec2(-dir.y,dir.x)));return noise(q*vec2(4.,13.))*.6+noise(q*vec2(9.,22.)+4.)*.4;}
float longBone(vec2 p,vec4 e,vec4 w){vec2 d=e.zw-e.xy;float l=length(d);d/=l;vec2 q=p-e.xy;float s=dot(q,d),t=s/l;float v=abs(dot(q,vec2(-d.y,d.x)));float near=min(.30,1.7/l);
  float a=smoothstep(near,0.,t),b=smoothstep(1.-near,1.,t);float r=w.y+(w.x-w.y)*a*a+(w.z-w.y)*b*b;float over=max(0.,max(-s,s-l)+r*.34);float k=length(vec2(v,over*1.9*step(0.,over)*(over/(r*.34+.001)<1.?over/(r*.34):1.)));
  if(k>r)return 0.;float wall=mix(w.w,.10,max(a,b));float outer=chord(r,k),inner=chord(r*(1.-wall),k);float grain=lattice(p,d);float full=max(a,b);return (outer-inner*(1.-.26*full-.07))*1.25+inner*full*(grain-.45)*.55;}
void main(){vec2 c=(uv*size-origin);vec2 p=vec2(dot(c,turn.xy),dot(c,turn.zw));float bone=0.;
  // The broken end sits a little up and turned, and the line between the pieces is jagged.
  float jag=${BREAK.toFixed(2)}+(noise(vec2(p.y*2.3,3.))-.5)*.75+(noise(vec2(p.y*7.,1.))-.5)*.22+(p.y-1.)*.16;float past=step(jag,p.x);
  for(int i=0;i<${COUNT};i++){vec2 q=p;if(i==0&&past>.5){q-=vec2(${BREAK.toFixed(2)},1.05);float a=-.12;q=mat2(cos(a),-sin(a),sin(a),cos(a))*q;q+=vec2(${BREAK.toFixed(2)}+.12,.86);}float b=longBone(q,ends[i],wide[i]);if(i==0){float g=p.x-jag;b*=1.-.72*exp(-g*g/.0045);b+=step(.001,b)*.55*exp(-(g-.17)*(g-.17)/.010);}bone+=b;}
  for(int i=0;i<${WRIST.length};i++){vec2 q=p-small[i].xy;vec2 u=smallTurn[i];q=vec2(q.x*u.x+q.y*u.y,-q.x*u.y+q.y*u.x);float a=atan(q.y,q.x);float k=length(q/small[i].zw)*(1.+.07*sin(a*3.+float(i)*2.)+.05*sin(a*5.+float(i)));if(k<1.){float o=sqrt(1.-k*k),n=sqrt(max(0.,1.-k*k/.80));bone+=small[i].w*((o-n*.72)*1.3+n*(lattice(p,vec2(.8,.6))-.4)*.5);}}
  float m=9.;for(int i=0;i<${flesh.length};i++){vec2 a=skin[i].xy,b=skin[i].zw,d=b-a;float t=clamp(dot(p-a,d)/dot(d,d),0.,1.);float s=length(p-a-d*t)-mix(skinWide[i].x,skinWide[i].y,t);float h=max(.62-abs(m-s),0.)/.62;m=min(m,s)-h*h*.62*.25;}
  float depth=max(0.,-m);float soft=sqrt(depth*(1.6))*.62;soft+=smoothstep(0.,.10,depth)*.10;soft*=.90+.2*noise(p*vec2(.7,1.6));gl_FragColor=vec4(clamp(bone*.42,0.,1.),clamp(soft*.42,0.,1.),0.,1.);}`;
const FILM = `precision highp float;varying vec2 uv;uniform sampler2D plate,flow,late;uniform vec2 size,origin,lamp,px;uniform vec4 turn;uniform float t,ratio,alone;
${NOISE}
void main(){vec2 c=uv*size-origin;vec2 p=vec2(dot(c,turn.xy),dot(c,turn.zw));vec4 d=texture2D(plate,uv);vec2 f=vec2(uv.x,uv.y);float vessel=texture2D(flow,f).r,when=texture2D(late,f).r;
  float beam=mix(-15.,19.,clamp((t-.2)/2.6,0.,1.));float done=smoothstep(.9,-.9,p.x-beam);float line=exp(-abs(p.x-beam)*3.2)*step(.2,t)*(1.-step(2.8,t));
  float bone=d.r/.42*done,soft=d.g/.42;float lit=exp(-dot(c+origin-lamp,c+origin-lamp)*.006);
  float value=soft*(.24+.05*done)+bone*(.60+.14*lit);value+=line*(.08+.30*soft+.4*bone);
  // The arm fades out where the plate ends, so the picture has no edge on the page.
  value*=smoothstep(0.,.16,dot(uv,turn.xy));
  // From the plate's deep blue, through violet grey, to the white of the hardest bone.
  vec3 base=vec3(.1098,.102,.3529);vec3 col=mix(base,vec3(.42,.47,.80),smoothstep(.0,.55,value));col=mix(col,vec3(.80,.87,.985),smoothstep(.38,.92,value));col=mix(col,vec3(1.),smoothstep(.85,1.35,value));
  float reach=(t-2.9)/4.6*1.08;float in_=smoothstep(0.,.018,reach-when)*step(2.9,t);float head=exp(-max(0.,reach-when)*13.);float dye=vessel*smoothstep(0.,.16,dot(uv,turn.xy))*in_*(.72+.5*head);
  col=mix(col,vec3(1.,.40,.33),clamp(dye*1.05,0.,.96));col+=vec3(1.,.55,.42)*vessel*in_*head*.35;
  float grain=(hash(floor(gl_FragCoord.xy/ratio))-.5);col+=grain*.04*value;
  // Alone, the film ends where the hand does.
  float a=mix(1.,smoothstep(.02,.16,soft)*smoothstep(0.,.16,dot(uv,turn.xy)),alone);gl_FragColor=vec4(col*a,a);}`;

/** How the hand lies: upright beside the words, or along a phone's width with the fingers to the right. */
export function pose(width, height) {
  const upright = height > width * 0.75, long = 31.5, across = upright ? 15.5 : 15.2;
  const scale = upright ? Math.max(long / height, across / width) : Math.max(28.5 / width, across / height), size = [width * scale, height * scale];
  // Rows are the film's right and up, written in the hand's own directions.
  return upright ? { size, turn: [0, 1, 1, 0], origin: [size[0] * 0.47, size[1] - 20.1], scale } : { size, turn: [1, 0, 0, -1], origin: [size[0] - 20.4, size[1] * 0.625], scale };
}

/** The arteries, painted twice: how thick, and how long the dye takes to arrive. */
function vessels(width, height, { size, turn, origin }) {
  const to = ([x, y]) => { const u = turn[0] * x + turn[2] * y + origin[0], v = turn[1] * x + turn[3] * y + origin[1]; return [(u / size[0]) * width, height - (v / size[1]) * height]; }, unit = width / size[0];
  const make = () => { const c = document.createElement('canvas'); c.width = width; c.height = height; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, width, height); x.lineCap = 'round'; return x; }, flow = make(), late = make(); flow.globalCompositeOperation = 'lighten';
  for (const { points, start, end, from, length } of arteries()) { let gone = 0; for (let i = 1; i < points.length; i++) {
    const [a, b] = [to(points[i - 1]), to(points[i])], u = i / points.length, w = (start + (end - start) * u) * 2 * unit; gone += Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
    const stroke = (c, colour, wide) => { c.strokeStyle = colour; c.lineWidth = Math.max(0.6, wide); c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke(); };
    for (const [k, g] of [[1.25, 70], [1, 150], [0.72, 205], [0.42, 240]]) stroke(flow, `rgb(${g},${g},${g})`, w * k); const g = Math.round(((from + Math.min(gone, length)) / REACH) * 255); stroke(late, `rgb(${g},${g},${g})`, w * 1.6 + 2);
  } }
  return [flow.canvas, late.canvas];
}

/** `alone` leaves out the film, so the hand lies on whatever is behind the canvas. */
export function xray(canvas, { width, height, dpr = 1, alone = false }) {
  canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
  const gl = canvas.getContext('webgl', { alpha: alone, antialias: false, preserveDrawingBuffer: true }); if (!gl) return null;
  const build = (text) => { const program = gl.createProgram(); for (const [kind, body] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, text]]) { const s = gl.createShader(kind); gl.shaderSource(s, body); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s)); gl.attachShader(program, s); } gl.bindAttribLocation(program, 0, 'p'); gl.linkProgram(program); return program; };
  const at = pose(width, height), W = canvas.width, H = canvas.height, common = (program) => { gl.useProgram(program); const U = (n) => gl.getUniformLocation(program, n); gl.uniform2f(U('size'), ...at.size); gl.uniform2f(U('origin'), ...at.origin); gl.uniform4f(U('turn'), ...at.turn); return U; };
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.viewport(0, 0, W, H);
  const texture = (unit, source) => { const tex = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, tex); if (source) { gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source); } else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return tex; };
  const first = texture(0), frame = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, frame); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, first, 0);
  const P = common(build(PLATE)); gl.uniform4fv(P('ends'), bones.flatMap((b) => [...b.from, ...b.to])); gl.uniform4fv(P('wide'), bones.flatMap((b) => [b.start, b.middle, b.end, b.wall]));
  gl.uniform4fv(P('small'), WRIST.flatMap(([x, y, a, b]) => [x, y, a, b])); gl.uniform2fv(P('smallTurn'), WRIST.flatMap(([, , , , r]) => [Math.cos((r * Math.PI) / 180), Math.sin((r * Math.PI) / 180)]));
  gl.uniform4fv(P('skin'), flesh.flatMap(([a, b]) => [...a, ...b])); gl.uniform2fv(P('skinWide'), flesh.flatMap(([, , a, b]) => [a, b])); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  const [flow, late] = vessels(W, H, at); texture(1, flow); texture(2, late);
  const F = common(build(FILM)); gl.uniform1i(F('plate'), 0); gl.uniform1i(F('flow'), 1); gl.uniform1i(F('late'), 2); gl.uniform1f(F('ratio'), Math.max(1, dpr)); gl.uniform1f(F('alone'), alone ? 1 : 0); let lamp = [at.size[0] * 0.5, at.size[1] * 0.62];
  return {
    frame(t) { gl.uniform1f(F('t'), t); gl.uniform2f(F('lamp'), ...lamp); gl.drawArrays(gl.TRIANGLES, 0, 3); },
    /** Where the pointer is, in pixels from the top left. */
    light(x, y) { lamp = [x * at.scale, at.size[1] - y * at.scale]; }, destroy() { gl.getExtension('WEBGL_lose_context')?.loseContext(); },
  };
}
