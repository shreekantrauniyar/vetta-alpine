import { CatmullRomCurve3, Vector3 } from "three";
const points = [
  [0, 0, 0],
  [0, 0, -170],
  [8, 1, -245],
  [46, 3, -299],
  [126, 6, -326],
  [228, 9, -356],
  [305, 14, -431],
  [348, 16, -443],
  [388, 17, -422],
  [413, 19, -348],
  [465, 23, -281],
  [573, 25, -238],
  [610, 24, -178],
  [588, 22, -132],
  [532, 20, -127],
  [421, 16, -159],
  [347, 12, -124],
  [316, 10, -44],
  [345, 8, 36],
  [428, 4, 107],
  [449, 1, 162],
  [423, -1, 205],
  [346, -2, 232],
  [274, -3, 294],
  [184, -3, 332],
  [99, -2, 325],
  [37, -1, 286],
  [4, 0, 216],
  [0, 0, 100],
];
const curve = new CatmullRomCurve3(
  points.map((p) => new Vector3(...p)),
  true
);
curve.arcLengthDivisions = 12000;
export const L = curve.getLength(),
  N = Math.round(L / 2),
  ds = L / N;
export const road = Array.from({ length: N }, (_, i) => {
  let p = curve.getPointAt(i / N),
    d = curve.getTangentAt(i / N);
  return { x: p.x, y: p.y, z: p.z, a: Math.atan2(d.x, -d.z), g: d.y, k: 0 };
});
export const wrap = (x) => Math.atan2(Math.sin(x), Math.cos(x)),
  mod = (x) => ((x % L) + L) % L;
for (let i = 0; i < N; i++)
  road[i].k = wrap(road[(i + 3) % N].a - road[(i + N - 3) % N].a) / (6 * ds);
export function at(s, d = 0) {
  let f = mod(s) / ds,
    i = Math.floor(f) % N,
    t = f % 1,
    p = road[i],
    q = road[(i + 1) % N],
    a = p.a + wrap(q.a - p.a) * t;
  return {
    x: p.x + (q.x - p.x) * t + Math.cos(a) * d,
    z: p.z + (q.z - p.z) * t + Math.sin(a) * d,
    y: p.y + (q.y - p.y) * t,
    a,
    g: p.g + (q.g - p.g) * t,
    k: p.k + (q.k - p.k) * t,
  };
}
