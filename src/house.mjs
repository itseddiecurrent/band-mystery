// World units are metres. Negative z points toward the back garden.
// The stairs are a continuous ramp between two landings, shared by both floors.
export const rise = 3.2;
export const spawn = () => ({ x: 0, z: 3.8 });
export const stairs = (z) => Math.max(0, Math.min(1, (2 - z) / 5));
export const height = ({ x, z, upper }) =>
  Math.abs(x) < 1.15 && z >= -3 && z <= 2 ? rise * stairs(z) : upper ? rise : 0;
export const upstairs = (p) => height(p) > rise * 0.7;
export const spots = {
  hall: [5.7, 3.5],
  house: [0, -4, true],
  inn: [5.5, -2.7],
  well: [-5.6, -2.7],
  pier: [-3, -7.4],
  field: [3, -10],
  lot: [-4, 9],
  base: [0, 2.6],
  room: [-5, -2, true],
  lounge: [5, -2, true],
  girls: [-5, 2.3, true],
};
export function destinations(before) {
  return before ? spots : { ...spots, fieldAfter: spots.field, field: spots.pier, pier: [3.5, 8.7] };
}
// [centre x, centre z, width, depth]. Openings are gaps between wall segments.
const stairsides = [
  [-1.15, -0.5, 0.12, 5],
  [1.15, -0.5, 0.12, 5],
];
export const walls = [
  [
    ...stairsides,
    [-5.95, -6, 4.1, 0.18],
    [2.95, -6, 10.1, 0.18],
    [-4.5, 6, 7, 0.18],
    [4.5, 6, 7, 0.18],
    [-8, 0, 0.18, 12],
    [8, 0, 0.18, 12],
    [3, -4.25, 0.16, 3.5],
    [3, -0.4, 0.16, 1.2],
    [5.5, 0.2, 5, 0.16],
  ],
  [
    ...stairsides,
    [0, -6, 16, 0.18],
    [0, 6, 16, 0.18],
    [-8, 0, 0.18, 12],
    [8, 0, 0.18, 12],
    ...[-3, 3].flatMap((x) => [
      [x, -4.7, 0.16, 2.6],
      [x, 0, 0.16, 3.2],
      [x, 4.7, 0.16, 2.6],
    ]),
    [-5.5, 0.35, 5, 0.16],
    [0, 2, 2.3, 0.14],
  ],
];
export const furniture = [
  [
    [-6.6, -4.7, 2.5, 1],
    [-5, 1.6, 3.6, 1.2],
    [-5, -0.35, 2.2, 0.9],
    [-7.45, 2.7, 0.8, 2.1],
    [5, -4.5, 2.2, 2.6],
    [7.1, -1.4, 1.2, 1.9],
    [6.2, 4.9, 2.9, 1.2],
    [7.3, 2, 0.9, 1.8],
    [-5.5, 9, 2.1, 4.1],
    [5.5, 9, 2.1, 4.1],
  ],
  [
    [-5.4, -4.2, 2.5, 3],
    [-5.4, 4.3, 2.5, 2.8],
    [5.5, -4.7, 3.5, 1.2],
    [5.5, -2.7, 2.3, 0.95],
    [7.25, 3.3, 1.2, 3],
    [-7.45, -1, 1, 1.9],
    [-7.45, 1.6, 1, 1.9],
  ],
];
export function inside(p, [x, z, w, d], margin = 0) {
  return Math.abs(p.x - x) < w / 2 + margin && Math.abs(p.z - z) < d / 2 + margin;
}
export function passable(p) {
  const level = p.upper ? 1 : 0;
  if (Math.abs(p.x) > (p.upper ? 7.7 : 10) || p.z < (p.upper ? -5.7 : -12) || p.z > (p.upper ? 5.7 : 11.5))
    return false;
  return !walls[level].some((b) => inside(p, b, 0.22)) && !furniture[level].some((b) => inside(p, b, 0.2));
}
export function move(p, dx, dz) {
  // Small substeps keep even a slow frame from crossing walls.
  const n = Math.ceil(Math.hypot(dx, dz) / 0.09);
  for (let i = 0; i < n; i++) {
    for (const [axis, delta] of [
      ['x', dx / n],
      ['z', dz / n],
    ]) {
      const next = { ...p, [axis]: p[axis] + delta };
      if (Math.abs(next.x) < 1.15 && next.z >= -3 && next.z <= 2) {
        if (axis === 'x' && Math.abs(p.x) >= 1.15) continue;
        if (!p.upper && p.z < -3) continue;
        if (p.upper && p.z > 2) continue;
        next.upper = next.z < -0.5;
      }
      if (!passable(next)) continue;
      Object.assign(p, next);
    }
  }
}
export function nearby(p, point) {
  const [x, z, upper = false] = point;
  if (Boolean(p.upper) !== upper || Math.hypot(x - p.x, z - p.z) > 2.35) return false;
  const sample = { ...p };
  move(sample, x - p.x, z - p.z);
  return Math.hypot(sample.x - x, sample.z - z) < 0.12;
}

// Door thresholds are deliberately narrower than the clickable pin radius.
// Walking along the hall or passing underneath a bedroom isn't an entry.
export function roomAt({ x, z, upper }) {
  if (upper) {
    if (x < -3.25) return z < 0.35 ? 'band-bedroom' : 'miko-lili-bedroom';
    if (x > 3.25) return 'wake';
    if (z < -3.1) return 'landing';
    return null;
  }
  if (z < -8.8 && x > 1) return 'cornfield';
  if (z < -6.25) return 'yard';
  if (z > 6.5 && x < -1.5) return 'tony-car';
  if (Math.abs(x) > 8 || z > 6) return null;
  if (x > 3.25 && z < 0.2) return 'tony';
  if (x < -3.5 && z > -4 && z < 3.5) return 'fireplace';
  if (Math.abs(x) < 1 && z >= 2 && z < 3.2) return 'arthur';
  return null;
}
