// The pictures were rendered with a known camera, so points on an object can be projected onto them.
const RAD = Math.PI / 180;

/** Project [x, y, z] for a camera 6 units away. Returns [x, y, pixels per unit] as picture fractions. */
export function project([x, y, z], { height, target, fov }) {
  const drop = height - target;
  const len = Math.hypot(6, drop);
  const fy = 6 / len;
  const fz = -drop / len;
  const Y = y + 6;
  const Z = z - height;
  const depth = Y * fy + Z * fz;
  const up = Z * fy - Y * fz;
  const scale = 1 / depth / Math.tan((fov / 2) * RAD) / 2;
  return [0.5 + x * scale, 0.5 - up * scale, scale];
}

export const turnZ = ([x, y, z], degrees) => {
  const c = Math.cos(degrees * RAD);
  const s = Math.sin(degrees * RAD);
  return [x * c - y * s, x * s + y * c, z];
};

// ---- the yoga figure's joints
const JOINTS = [
  [0, 0, 1.405], [-0.18, 0, 1.125], [0.18, 0, 1.125], [-0.44, 0, 1.133], [0.44, 0, 1.133],
  [-0.71, 0, 1.139], [0.71, 0, 1.139], [-0.09, 0, 0.665], [0.09, 0, 0.665], [-0.45, -0.01, 0.367],
  [0.505, -0.01, 0.53], [-0.8, 0, 0.08], [0.495, 0, 0.08],
];
export const BONES = [[1, 2], [1, 3], [2, 4], [3, 5], [4, 6], [1, 7], [2, 8], [7, 8], [7, 9], [8, 10], [9, 11], [10, 12]];
const FIGURE_CAMERA = { height: 1.45, target: 0.72, fov: 23 };
export const jointsAt = (yaw) => JOINTS.map((p) => project(turnZ(p, yaw - 16), FIGURE_CAMERA));

// ---- the sound bars
const BAR_CAMERA = { height: 1.7, target: 0.46, fov: 17.5 };
const HEIGHTS = [0.3, 0.52, 0.86, 1.12, 0.74, 0.98, 0.6, 0.36, 0.22];
const SWING = [0.3, 0.34, 0.36, 0.34, 0.42, 0.36, 0.36, 0.3, 0.2];
const SPEED = [1.5, 2.1, 1.7, 1.3, 2.3, 1.6, 1.9, 1.4, 1.8];
export const BARS = HEIGHTS.map((h, i) => {
  const at = (z) => project(turnZ([(i - 4) * 0.168 * 0.9, 0, z], 24), BAR_CAMERA);
  const base = at(0);
  return { x: base[0], radius: 0.0558 * base[2], top: at(h * 0.9)[1], bottom: base[1], swing: SWING[i], speed: SPEED[i] };
});
