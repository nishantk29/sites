// An orbiting camera: where it looks (x, z), how far (dist), turned (yaw) and tipped (pitch, from the ground).
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => { const l = Math.hypot(...a); return [a[0] / l, a[1] / l, a[2] / l]; };
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

export function view(cam, aspect) {
  const { x, y = 0, z, dist, yaw, pitch } = cam;               // y: how high the point looked at is; most battles look at the ground plane
  const fov = 0.56;
  // On a narrow screen step back far enough that the same width of ground stays in view.
  const d = dist * Math.max(1, 1.12 / aspect);
  const eye = [x + Math.sin(yaw) * Math.cos(pitch) * d, y + Math.sin(pitch) * d, z + Math.cos(yaw) * Math.cos(pitch) * d];
  const f = unit(sub([x, y, z], eye)), s = unit(cross(f, [0, 1, 0])), u = cross(s, f);
  const t = 1 / Math.tan(fov / 2), near = 2, far = 1200;
  const a = t / aspect, c = (far + near) / (near - far), e = (2 * far * near) / (near - far);
  const tx = -dot(s, eye), ty = -dot(u, eye), tz = dot(f, eye);
  const viewProj = new Float32Array([
    a * s[0], t * u[0], -c * f[0], f[0],
    a * s[1], t * u[1], -c * f[1], f[1],
    a * s[2], t * u[2], -c * f[2], f[2],
    a * tx, t * ty, c * tz + e, -tz,
  ]);
  return { viewProj, eye };
}

// Screen position (0..1 across and down) of a point, or null when it is behind the camera.
export function project(m, x, y, z) {
  const w = m[3] * x + m[7] * y + m[11] * z + m[15];
  if (w <= 0) return null;
  return [((m[0] * x + m[4] * y + m[8] * z + m[12]) / w + 1) / 2, (1 - (m[1] * x + m[5] * y + m[9] * z + m[13]) / w) / 2];
}
