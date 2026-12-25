// Pieces of painting program that the battles seen from among the men have in common: noise, painted leaves, and how a program
// hands on its colours. A picture is laid down first (colour, and beside it which way each surface faces and how strongly to
// outline it); the battle's last program goes round the shapes with ink.
export const HEAD = `#version 300 es
precision highp float;
precision highp sampler2D;
`;
export const NOISE = `
float hash(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) { return noise(p) * 0.55 + noise(p * 2.03 + 7.1) * 0.29 + noise(p * 4.1 + 3.7) * 0.16; }
`;
export const OUT = `layout(location=0) out vec4 oColour; layout(location=1) out vec4 oForm;
`;
// One layer of painted leaves, each a pointed oval lying its own way: how much of a leaf is here, which leaf, and which side of its rib.
export const FOLIAGE = `
vec3 foliage(vec2 q) {
  vec2 g = floor(q - 0.5); vec3 best = vec3(0.0); float top = -1.0;
  for (int k = 0; k < 4; k++) {
    vec2 id = g + vec2(k & 1, k >> 1); float r = hash(id * 1.7 + 0.3), s = hash(id + 4.1); vec2 v = q - id - 0.5 - (vec2(s, fract(r * 7.3)) - 0.5) * 0.45; float t = r * 6.28; v = mat2(cos(t), -sin(t), sin(t), cos(t)) * v;
    float e = 1.0 - v.y * v.y / 0.46, d = abs(v.x) - 0.40 * max(e, 0.0), f = fwidth(q.x) + fwidth(q.y);
    if (d < 0.0 && e > 0.0 && s > top) { top = s; best = vec3(smoothstep(0.0, 0.04 + f * 0.5, -d), s, sign(v.x)); }
  }
  return best;
}`;
export const INK_V = `${HEAD}
layout(location=0) in vec2 aAt; out vec2 vUv;
void main() { vUv = aAt * 0.5 + 0.5; gl_Position = vec4(aAt, 0.0, 1.0); }`;
