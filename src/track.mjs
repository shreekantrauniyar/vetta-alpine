import { CatmullRomCurve3, Vector3 } from "three";
export const city =
  typeof location !== "undefined"
    ? new URLSearchParams(location.search).get("map") === "city"
    : globalThis.process?.env?.VETTA_MAP === "city";
const points = city
  ? [
      [0, 0, 0],
      [0, 0, -175],
      [26, 0, -252],
      [105, 0, -285],
      [220, 0, -285],
      [286, 0, -325],
      [326, 0, -410],
      [400, 0, -443],
      [489, 0, -417],
      [535, 0, -336],
      [535, 0, -215],
      [535, 0, 0],
      [535, 0, 198],
      [498, 0, 272],
      [400, 0, 291],
      [341, 0, 240],
      [309, 0, 134],
      [245, 0, 111],
      [186, 0, 161],
      [173, 0, 262],
      [115, 0, 318],
      [36, 0, 302],
      [0, 0, 222],
      [0, 0, 104],
    ]
  : [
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
// The driving and braking lookahead loops only need curvature. Match at()
// exactly without computing a full world transform for every sample.
export function curvature(s) {
  const f = mod(s) / ds,
    i = Math.floor(f) % N,
    k = road[i].k;
  return k + (road[(i + 1) % N].k - k) * (f % 1);
}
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

// A fresh circuit should not reconnect to the room from a previous invite.
export function circuitLink(href, nextCity) {
  const url = new URL(href);
  url.hash = "";
  if (nextCity) url.searchParams.set("map", "city");
  else url.searchParams.delete("map");
  return url.href;
}
