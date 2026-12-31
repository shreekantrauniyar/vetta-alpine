import { alpine } from "./alpine.mjs";
import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { rnd, dir } from "./art.mjs";
import { city, at, N, ds, road, L, mod } from "../src/track.mjs";
import fs from "node:fs";
const { abs, sin, cos, sqrt, PI, max, min, exp, pow } = Math;
let group = 0,
  sets = {},
  mat = new T.Matrix4(),
  vec = new T.Vector3(),
  rot = new T.Quaternion(),
  scale = new T.Vector3();
let col = new T.Color();
const white = 0xebece8,
  black = 0x101318,
  alloy = 0x90959a,
  red = 0xd62518;
function mesh(
  g,
  color,
  material = "flat",
  x = 0,
  y = 0,
  z = 0,
  ry = 0,
  rx = 0,
  rz = 0,
  sx = 1,
  sy = 1,
  sz = 1
) {
  mat.compose(
    vec.set(x, y, z),
    rot.setFromEuler(new T.Euler(rx, ry, rz, "YXZ")),
    scale.set(sx, sy, sz)
  );
  g.applyMatrix4(mat);
  if (!g.index)
    g.setIndex(
      Array.from({ length: g.attributes.position.count }, (_, i) => i)
    );
  if (!g.attributes.normal) g.computeVertexNormals();
  if (!g.attributes.uv)
    g.setAttribute(
      "uv",
      new T.BufferAttribute(
        new Float32Array(g.attributes.position.count * 2),
        2
      )
    );
  let ca = new Float32Array(g.attributes.position.count * 3);
  col.set(color);
  for (let i = 0; i < ca.length; i += 3) {
    ca[i] = col.r;
    ca[i + 1] = col.g;
    ca[i + 2] = col.b;
  }
  g.setAttribute("color", new T.BufferAttribute(ca, 3));
  let key = group + ":" + material;
  (sets[key] ??= []).push(g);
}
const unit = new T.BoxGeometry(),
  plane = new T.PlaneGeometry();
function box(x, y, z, w, h, d, color, m = "flat", ry = 0, rx = 0, rz = 0) {
  mesh(unit.clone(), color, m, x, y, z, ry, rx, rz, w, h, d);
}
function panel(x, y, z, w, h, m, ry = 0, rx = 0, color = 0xffffff, rz = 0) {
  mesh(plane.clone(), color, m, x, y, z, ry, rx, rz, w, h, 1);
}
function cyl(x, y, z, r, h, color, axis = "x", m = "metal", n = 24, r2 = r) {
  mesh(
    new T.CylinderGeometry(r, r2, h, n),
    color,
    m,
    x,
    y,
    z,
    0,
    axis == "z" ? PI / 2 : 0,
    axis == "x" ? PI / 2 : 0
  );
}
function surface(pts, uv, idx, c, m) {
  let g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pts, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  mesh(g, c, m);
}
function strip(rows, c, m, reverse = false) {
  let pts = [],
    uv = [],
    idx = [];
  for (let i = 0; i < rows.length; i++) {
    let n = rows[i].length;
    rows[i].forEach(([x, y, z, u, v], j) => {
      pts.push(x, y, z);
      uv.push(u ?? j / (n - 1), v ?? i / (rows.length - 1));
      if (i && j) {
        let k = i * n + j;
        idx.push(k - n - 1, k - n, k, k - n - 1, k, k - 1);
      }
    });
  }
  if (reverse) idx.reverse();
  surface(pts, uv, idx, c, m);
}
function tube(points, r, c, m = "metal") {
  mesh(
    new T.TubeGeometry(
      new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p))),
      points.length * 3,
      r,
      6,
      false
    ),
    c,
    m
  );
}
group = 1;
// Sections run from nose to tail. Each wheel cut-out is sampled on its own arc.
const sections = [
  [-2.32, 0.74, 0.365, 0.32],
  [-2.23, 0.91, 0.47, 0.43],
  [-2.06, 0.965, 0.56, 0.59],
  [-1.84, 0.99, 0.625, 0.718],
  [-1.56, 1.012, 0.68, 0.814],
  [-1.31, 1.02, 0.715, 0.84],
  [-1.04, 1, 0.75, 0.812],
  [-0.84, 0.96, 0.79, 0.767],
  [-0.49, 0.933, 0.82, 0.78],
  [0.34, 0.94, 0.86, 0.79],
  [0.76, 1, 0.896, 0.835],
  [1.07, 1.035, 0.916, 0.887],
  [1.38, 1.04, 0.924, 0.912],
  [1.7, 1.024, 0.91, 0.886],
  [2.02, 0.996, 0.866, 0.822],
  [2.19, 0.96, 0.827, 0.79],
  [2.235, 0.87, 0.784, 0.749],
];
function profile(arr, z) {
  let i = 1;
  while (i < arr.length - 1 && arr[i][0] < z) i++;
  let t = (z - arr[i - 1][0]) / (arr[i][0] - arr[i - 1][0]);
  return arr[i].map((x, j) => x * t + arr[i - 1][j] * (1 - t));
}
let side = [],
  top = [],
  sills = [];
for (let j = 0; j <= 164; j++) {
  let z = -2.32 + (j * 4.555) / 164,
    [, w, h, f] = profile(sections, z),
    q = min(abs(z + 1.36), abs(z - 1.32)),
    b = q < 0.397 ? 0.344 + sqrt(0.397 ** 2 - q * q) : 0.153;
  let u = (z + 2.32) / 4.555;
  top.push([
    [-0.92 * w, f, z],
    [-0.8 * w, 0.68 * f + 0.32 * h, z],
    [-0.57 * w, h - 0.021, z],
    [-0.32 * w, h, z],
    [0, h + 0.009, z],
    [0.32 * w, h, z],
    [0.57 * w, h - 0.021, z],
    [0.8 * w, 0.68 * f + 0.32 * h, z],
    [0.92 * w, f, z],
  ]);
  side.push([
    [w * 0.92, f, z],
    [w * 0.98, f - 0.024, z],
    [w, f - 0.071, z],
    [w * 0.998, max(b, f - 0.115), z],
    [w * 0.969, max(b, 0.35 * f + 0.65 * b), z],
    [w * 0.96, b, z],
  ]);
}
strip(top, 0xffffff, "paint", true);
for (let i of [-1, 1]) {
  strip(
    side.map((row) => row.map(([x, y, z]) => [i * x, y, z])),
    0xffffff,
    "paint",
    i > 0
  );
  for (let z of [-1.36, 1.32]) {
    let arc = [];
    for (let j = 0; j <= 32; j++) {
      let a = (j * PI) / 32,
        Z = z + 0.393 * cos(a),
        w = profile(sections, Z)[1];
      arc.push([i * w * 0.985, 0.342 + 0.393 * sin(a), Z]);
    }
    tube(arc, 0.014, black, "carbon");
    cyl(i * 0.77, 0.344, z, 0.379, 0.215, black, "x", "carbon");
  }
  box(i * 0.952, 0.133, 0, 0.105, 0.086, 1.91, black, "carbon");
  box(i * 0.988, 0.171, 0.03, 0.041, 0.025, 1.78, 0xffb21d, "trim");
  tube(
    [
      [i * 0.945, 0.736, -0.85],
      [i * 0.929, 0.724, 0],
      [i * 0.985, 0.742, 0.83],
    ],
    0.009,
    0x191c20,
    "carbon"
  );
  box(
    i * 0.919,
    0.48,
    0.59,
    0.067,
    0.31,
    0.39,
    black,
    "carbon",
    -i * 0.17,
    0.28
  );
  panel(i * 0.949, 0.484, -0.207, 0.55, 0.398, "n07", (i * PI) / 2);
  tube(
    [
      [i * 0.808, 0.826, -0.61],
      [i * 0.985, 0.916, -0.57],
      [i * 1.056, 0.937, -0.52],
    ],
    0.022,
    black,
    "carbon"
  );
  mesh(
    new T.SphereGeometry(1, 16, 10),
    0x12151a,
    "carbon",
    i * 1.055,
    0.951,
    -0.544,
    0,
    0,
    0,
    0.11,
    0.056,
    0.147
  );
  for (let j = 0; j < 4; j++)
    box(
      i * 0.773,
      0.794 - j * 0.006,
      -1.11 + j * 0.058,
      0.221,
      0.016,
      0.024,
      black,
      "carbon",
      i * 0.16,
      0,
      -i * 0.13
    );
}
box(0, 0.155, 0, 1.65, 0.105, 4.34, black, "carbon");
const cab = [
  [-1.014, 0.707, 0.739, 0.739],
  [-0.829, 0.767, 0.777, 0.861],
  [-0.31, 0.705, 0.81, 1.193],
  [-0.149, 0.694, 0.824, 1.247],
  [0.09, 0.701, 0.839, 1.267],
  [0.51, 0.719, 0.853, 1.257],
  [0.695, 0.734, 0.86, 1.216],
  [1.05, 0.776, 0.873, 1.075],
  [1.6, 0.808, 0.899, 0.922],
];
let canopy = cab.map(([z, w, b, h]) => [
  [-w, b, z],
  [-w * 0.875, h - 0.05, z],
  [-w * 0.775, h - 0.014, z],
  [0, h + 0.016, z],
  [w * 0.775, h - 0.014, z],
  [w * 0.875, h - 0.05, z],
  [w, b, z],
]);
strip(canopy, 0x17232a, "glass", true);
strip(
  canopy
    .slice(2, 7)
    .map((r) => r.slice(1, -1).map(([x, y, z]) => [x, y + 0.013, z])),
  0xffffff,
  "paint",
  true
);
for (let i of [-1, 1]) {
  tube(
    cab.slice(0, 5).map(([z, w, b, h]) => [i * w * 0.878, h - 0.044, z]),
    0.034,
    0xffffff,
    "paint"
  );
  tube(
    cab.slice(1).map(([z, w, b]) => [i * w, b, z]),
    0.024,
    black,
    "carbon"
  );
  tube(
    cab.slice(3).map(([z, w, b, h]) => [i * w * 0.869, h - 0.037, z]),
    0.023,
    0xffffff,
    "paint"
  );
  tube(
    [
      [i * 0.713, 0.847, 0.367],
      [i * 0.63, 1.21, 0.357],
    ],
    0.042,
    0x0d1114,
    "carbon"
  );
  strip(
    canopy
      .slice(5)
      .map((r) =>
        (i > 0 ? r.slice(4) : r.slice(0, 3)).map(([x, y, z]) => [
          x * 1.02,
          y + 0.014,
          z,
        ])
      ),
    0xffffff,
    "paint",
    true
  );
  for (let j = 0; j < 4; j++)
    box(
      i * 0.422,
      1.152 - j * 0.049,
      0.886 + j * 0.147,
      0.046,
      0.024,
      0.145,
      black,
      "carbon",
      0,
      0.32
    );
}
// Splitter, nose intakes, lamps
box(0, 0.225, -2.179, 1.79, 0.212, 0.25, black, "carbon");
box(0, 0.111, -2.157, 1.955, 0.063, 0.384, black, "carbon");
box(0, 0.367, -2.259, 1.53, 0.1, 0.132, 0xffffff, "paint");
for (let i of [-1, 1]) {
  box(
    i * 0.558,
    0.267,
    -2.282,
    0.068,
    0.25,
    0.153,
    0xffffff,
    "paint",
    0,
    0,
    -0.22 * i
  );
  box(
    i * 0.756,
    0.466,
    -2.182,
    0.355,
    0.122,
    0.164,
    black,
    "glass",
    -0.21 * i,
    0.36
  );
  for (let k = 0; k < 2; k++)
    box(
      i * 0.752,
      0.452 + k * 0.039,
      -2.278 + k * 0.019,
      0.31,
      0.016,
      0.016,
      0xeaffff,
      "lamp",
      -0.21 * i,
      0,
      i * 0.14
    );
  tube(
    [
      [i * 0.178, 0.453, -2.246],
      [i * 0.222, 0.645, -1.814],
      [i * 0.332, 0.746, -1.07],
    ],
    0.009,
    0x242528,
    "carbon"
  );
}
// Tail and underbody
box(0, 0.465, 2.128, 1.83, 0.558, 0.187, black, "carbon");
box(0, 0.691, 2.196, 1.79, 0.18, 0.087, 0x170d13, "glass");
box(0, 0.554, 2.206, 1.864, 0.098, 0.072, 0xffffff, "paint");
box(0, 0.793, 2.158, 1.846, 0.059, 0.172, 0xffffff, "paint");
box(0, 0.232, 2.169, 1.915, 0.082, 0.255, 0x16191b, "carbon", 0, -0.18);

for (let j = -5; j <= 5; j++)
  box(
    j * 0.158,
    0.176,
    2.165,
    0.022,
    0.168,
    0.324,
    0x15171a,
    "carbon",
    0,
    0.175
  );
box(0, 0.732, 2.246, 1.688, 0.016, 0.014, 0xcc0812, "tail");
for (let i of [-1, 1]) {
  for (let j = 0; j < 6; j++)
    box(
      i * (0.455 + j * 0.071),
      0.688,
      2.25,
      0.045,
      0.073,
      0.015,
      0xff0a12,
      "tail",
      0,
      0,
      -0.31 * i
    );
  box(i * 0.927, 0.527, 2.124, 0.094, 0.389, 0.178, 0xffffff, "paint", i * 0.2);
  for (let j = 0; j < 4; j++)
    box(
      i * 0.764,
      0.34 + j * 0.036,
      2.224,
      0.224,
      0.014,
      0.024,
      alloy,
      "metal"
    );
  for (let j = 0; j < 2; j++) {
    cyl(i * (0.414 + j * 0.14), 0.358, 2.248, 0.066, 0.171, alloy, "z");
    cyl(
      i * (0.414 + j * 0.14),
      0.358,
      2.337,
      0.053,
      0.012,
      0x050608,
      "z",
      "carbon"
    );
  }
  box(i * 0.48, 1.029, 1.953, 0.04, 0.557, 0.116, black, "carbon", 0, 0.28);
  box(i * 1.009, 1.286, 2.053, 0.024, 0.224, 0.421, black, "carbon", 0, -0.08);
  box(i * 1.024, 1.316, 2.048, 0.01, 0.036, 0.396, 0xffb024, "trim", 0, -0.08);
}
box(0, 1.295, 2.061, 2.018, 0.046, 0.337, 0x16181a, "carbon", 0, -0.124);
box(0, 1.327, 2.226, 2.003, 0.049, 0.024, black, "carbon");
panel(0, 1.326, 2.05, 0.986, 0.177, "vetta", 0, -PI / 2 - 0.124);
for (let i of [-1, 1])
  box(i * 0.117, 0.814, 2.138, 0.065, 0.016, 0.185, black, "carbon");
// Rear race hardware and livery
panel(0, 0.422, 2.224, 1.81, 0.208, "grille");
box(0, 0.415, 2.232, 0.63, 0.137, 0.012, black, "carbon");
panel(0, 0.416, 2.241, 0.595, 0.116, "vetta");
panel(0, 1.324, 2.235, 1.992, 0.047, "weave");
box(0, 0.637, 2.245, 1.78, 0.008, 0.009, alloy, "metal");
box(0, 0.686, 2.245, 0.37, 0.028, 0.007, 0x65676d, "metal");
for (let j = -6; j <= 6; j++)
  box(j * 0.024, 0.686, 2.251, 0.017, 0.018, 0.009, red, "tail");
for (let i of [-1, 1]) {
  // Aero stays, mounting plates and exposed fasteners
  box(i * 0.48, 0.882, 1.915, 0.142, 0.022, 0.211, black, "carbon", 0, 0.12);
  tube(
    [
      [i * 0.474, 0.872, 1.94],
      [i * 0.739, 1.258, 2.175],
    ],
    0.006,
    alloy
  );
  for (let x of [0.431, 0.526])
    cyl(i * x, 0.904, 1.974, 0.011, 0.019, alloy, "y", "metal", 6);
  for (let z of [1.925, 2.17])
    for (let y of [1.255, 1.355])
      cyl(i * 1.027, y, z, 0.011, 0.012, alloy, "x", "metal", 6);
  for (let x of [0.295, 0.872])
    cyl(i * x, 0.554, 2.249, 0.012, 0.014, alloy, "z", "metal", 8);
  for (let j = 0; j < 2; j++)
    mesh(
      new T.TorusGeometry(0.061, 0.005, 6, 32),
      0xc9bda5,
      "metal",
      i * (0.414 + j * 0.14),
      0.358,
      2.338
    );
  for (let j = 0; j < 6; j++)
    box(
      i * (0.455 + j * 0.071),
      0.692,
      2.26,
      0.053,
      0.007,
      0.005,
      0x3e1111,
      "carbon"
    );
  box(i * 0.792, 0.279, 2.282, 0.18, 0.019, 0.014, red, "tail");
  box(i * 0.951, 0.685, 0.172, 0.022, 0.024, 0.153, black, "carbon");
  tube(
    [
      [i * 0.949, 0.705, -0.675],
      [i * 0.919, 0.37, -0.636],
      [i * 0.918, 0.224, -0.56],
      [i * 0.928, 0.216, 0.326],
      [i * 0.954, 0.703, 0.394],
    ],
    0.005,
    black,
    "carbon"
  );
  for (let j = 0; j < 3; j++)
    box(
      i * 0.961,
      0.502,
      0.485 + j * 0.076,
      0.026,
      0.22,
      0.022,
      black,
      "carbon",
      -i * 0.15,
      0.32
    );
  for (let j = 0; j < 7; j++)
    cyl(
      i * 1.009,
      0.135,
      -0.78 + j * 0.257,
      0.009,
      0.011,
      alloy,
      "x",
      "metal",
      6
    );
}
mesh(
  new T.TorusGeometry(0.041, 0.009, 8, 22),
  0xff3520,
  "trim",
  -0.68,
  0.257,
  2.328
);
cyl(-0.68, 0.29, 2.297, 0.012, 0.075, red, "z");
tube(
  [
    [0, 1.27, 0.338],
    [0, 1.442, 0.405],
  ],
  0.005,
  black,
  "carbon"
);
cyl(0, 1.284, 0.338, 0.026, 0.027, black, "y", "carbon");

group = 2;
// Outward face points +X. Mirrored by yaw at left hubs.
cyl(0, 0, 0, 0.339, 0.282, 0x191a1b, "x", "rubber", 40);
for (let i of [-1, 1])
  mesh(
    new T.TorusGeometry(0.302, 0.041, 10, 40),
    0x191918,
    "rubber",
    0.131 * i,
    0,
    0,
    PI / 2
  );
cyl(0.152, 0, 0, 0.256, 0.034, 0x0c1013, "x", "carbon", 36);
cyl(0.173, 0, 0, 0.192, 0.016, 0x686565, "x", "metal", 32);
for (let j = 0; j < 12; j++) {
  let a = (PI * j) / 6;
  box(
    0.185,
    0.136 * cos(a),
    0.136 * sin(a),
    0.029,
    0.216,
    0.032,
    0x484647,
    "metal",
    0,
    a + 0.135
  );
}
for (let r of [0.225, 0.247, 0.266])
  mesh(
    new T.TorusGeometry(r, 0.007, 5, 36),
    r > 0.25 ? 0xb6ac93 : 0x5b5650,
    "metal",
    0.177,
    0,
    0,
    PI / 2
  );
cyl(0.198, 0, 0, 0.061, 0.05, 0x28292b);
cyl(0.226, 0, 0, 0.033, 0.015, 0xd59737);
for (let j = 0; j < 30; j++) {
  let a = (PI * j) / 15;
  for (let r of [0.156, 0.178])
    cyl(0.182, r * cos(a), r * sin(a), 0.006, 0.004, black, "x", "carbon", 6);
  if (j % 6 == 0)
    cyl(
      0.224,
      0.047 * cos(a),
      0.047 * sin(a),
      0.008,
      0.011,
      alloy,
      "x",
      "metal",
      6
    );
}
for (let r of [0.284, 0.319])
  mesh(
    new T.TorusGeometry(r, 0.0024, 4, 48),
    0x414143,
    "rubber",
    0.17,
    0,
    0,
    PI / 2
  );
group = 0;
const tint = (color, t) => new T.Color(color).multiplyScalar(t);
const blacktop = 0x25262c;
function loc(s, d, h) {
  let p = at(s, d);
  return [p.x, p.y + h, p.z];
}
function block(s, d, h, w, H, D, c, m = "flat", angle = 0, rx = 0, rz = 0) {
  box(...loc(s, d, h), w, H, D, c, m, -at(s).a + angle, rx, rz);
}
function sign(s, d, h, w, H, m, ang = 0) {
  panel(...loc(s, d, h), w, H, m, -at(s).a + ang);
}
function lane(a, b, h, c, m, tu, tv, h2 = h, from = 0, to = N) {
  let rows = [];
  for (let j = from; j <= to; j++) {
    let s = j * ds;
    rows.push([
      [...loc(s, a, h), 0, s / tv],
      [...loc(s, b, h2), tu, s / tv],
    ]);
  }
  strip(rows, c, m, b < a);
}
lane(-7.1, 7.1, 0, 0xffffff, "road", 1, 20);
for (let i of [-1, 1]) {
  if (city) {
    lane(i * 0.095, i * 0.225, 0.009, 0xffbd35, "flat", 1, 1);
    for (let j = 0; j < N - 2; j += 5)
      lane(i * 3.68, i * 3.8, 0.009, white, "flat", 1, 1, 0.009, j, j + 2);
  }
  if (city) lane(7 * i, 13 * i, -0.034, 0x8c8893, "flat", 1, 6);
  else {
    lane(7 * i, 12.6 * i, -0.034, 0xffffff, "grass", 1, 6);
    lane(12.6 * i, 25 * i, -0.034, 0xb8b792, "grass", 1.5, 10, -1.2);
    lane(25 * i, 43 * i, -1.2, 0x999690, "grass", 2, 10, -5);
  }
  lane(6.76 * i, 6.941 * i, 0.015, white, "flat", 1, 1);
  lane(6.63 * i, 6.695 * i, 0.013, 0xb4aea6, "flat", 1, 1);
  lane(12.06 * i, 12.09 * i, 0, 0xb9b2a4, "stone", 0.2, 6, 0.3);
  for (let k = 0; k < 3; k++) {
    let y = 0.28 + 0.221 * k;
    lane(12.045 * i, 11.943 * i, y, 0xb5b9b7, "metal", 1, 1, y + 0.108);
    lane(11.943 * i, 12.045 * i, y + 0.108, 0x858783, "metal", 1, 1, y + 0.215);
  }
  for (let j = 0; j < N; j++) {
    let s = j * ds,
      p = at(s),
      curve = abs(p.k) > 0.004;
    if (curve) {
      lane(
        i * 7,
        i * 8.12,
        0.018,
        j % 2 ? 0xd53621 : 0xf3edda,
        "flat",
        1,
        1,
        0.071,
        j,
        j + 1
      );
      lane(i * 8.12, i * 9.36, 0.012, 0x46715a, "flat", 1, 1, 0, j, j + 1);
    }
    if (j % 2 == 0)
      block(s, 12.14 * i, 0.56, 0.118, 1.13, 0.137, 0x55585a, "metal");
    if (j % 4 == 0 && (s < 242 || s > L - 160 || (curve && p.k * i < 0))) {
      block(s, 12.54 * i, 1.69, 0.095, 3.64, 0.095, 0x494745);
      block(
        s,
        12.34 * i,
        3.941,
        0.077,
        1.04,
        0.077,
        alloy,
        "metal",
        0,
        0,
        i * 0.47
      );
      let f = at(s + 2 * ds, 12.54 * i);
      let len = 4 * ds * (1 - f.k * 12.54 * i);
      strip(
        [
          [
            [...loc(s, 12.54 * i, 0.85), 0, 0],
            [...loc(s, 12.54 * i, 3.52), 0, 12],
          ],
          [
            [...loc(s + 4 * ds, 12.54 * i, 0.85), len * 5, 0],
            [...loc(s + 4 * ds, 12.54 * i, 3.52), len * 5, 12],
          ],
        ],
        0xffffff,
        "wire",
        i < 0
      );
    }
    if (j % 15 == 0) {
      block(s, i * 11.86, 0.61, 0.05, 0.24, 0.32, 0xff9d21);
    }
    if (j % 6 == 0 && i * p.k < -0.012)
      sign(s, 11.76 * i, 1.58, 1.36, 1.32, i < 0 ? "right" : "left", -0.49 * i);
    if (j % 38 == 0 && !curve) {
      block(s, i * 11.9, 0.683, 0.24, 1.25, 6.6, blacktop);
      sign(
        s,
        11.725 * i,
        0.685,
        6.55,
        1.232,
        ["vetta", "monte", "speed", "corsa"][(j / 38) % 4],
        (-i * PI) / 2
      );
    }
  }
}
let bends = [];
for (let j = 0; j < N; j++) {
  if (
    abs(road[j].k) > 0.013 &&
    (j == 0 || abs(road[j - 1].k) < 0.013) &&
    (!bends.length || j * ds - bends.at(-1) > 138)
  ) {
    let s = j * ds,
      i = road[j].k > 0 ? -1 : 1;
    bends.push(s);
    for (let dist of [150, 100, 50]) {
      block(s - dist, 10.84 * i, 0.98, 0.11, 1.93, 0.11, alloy);
      sign(s - dist, 10.84 * i, 1.68, 1.66, 1.16, "n" + dist);
    }
  }
}
for (let j = 0; j < 12; j++) {
  let s = -50 + j * 8.5,
    d = j % 2 ? -2.55 : 2.55;
  block(s + 2.48, d, 0.014, 2.96, 0.017, 0.145, white);
  for (let i of [-1, 1])
    block(s + 1.95, d + i * 1.43, 0.014, 0.095, 0.016, 1.12, white);
}
for (let i = 0; i < 32; i++)
  for (let j = 0; j < 3; j++)
    block(
      0.45 * j,
      -6.53 + i * 0.421,
      0.016,
      0.422,
      0.02,
      0.45,
      (i + j) % 2 ? white : 0x191a18
    );
function bridge(s, m) {
  for (let i of [-1, 1]) {
    block(s, 11.68 * i, 3.91, 0.62, 7.82, 0.94, 0x303237);
    block(s, 11.68 * i, 0.7, 0.89, 1.41, 1.44, red);
  }
  block(s, 0, 7.035, 24, 2.34, 0.811, 0x11151b);
  for (let j of [-1, 1]) sign(s - 0.415, 7.08 * j, 7.03, 8.95, 1.72, "vetta");
  sign(s - 0.42, 0, 7.03, 5.4, 1.027, m);
  for (let j of [-1, 1])
    block(s - 0.45, 10.99 * j, 7.035, 1.9, 2.33, 0.05, 0xe44822);
}
bridge(4, "monte");
bridge(863, "speed");
bridge(1614, "corsa");
block(3.85, 0, 5.49, 4.55, 0.852, 0.518, black);
for (let j = -2; j <= 2; j++)
  cyl(...loc(3.49, j * 0.791, 5.486), 0.263, 0.18, 0x321611, "z", "signal");
// Pit garages, glass race control and main grandstand
for (let j = 0; j < 24; j++) {
  let s = -121 + j * 8.1;
  block(s, 23.82, 3.3, 16.6, 6.6, 8.12, 0xb3aca3, "stone");
  block(s, 15.41, 2.05, 0.28, 4.1, 7.53, 0x353a3c);
  for (let f = 0; f < 6; f++)
    block(s, 15.21, 1.3 + f * 0.43, 0.051, 0.046, 7.54, 0x636669);
  block(s, 15.064, 4.37, 1.43, 0.61, 8.1, j % 3 ? 0xce3922 : white);
  block(s, 15.22, 5.85, 0.44, 2.24, 8, 0x344451, "glass");
  for (let z of [-3.9, -1.98, 0, 1.98])
    block(s + z, 14.966, 5.85, 0.11, 2.24, 0.12, 0x15171b);
  block(s, 21.15, 7.12, 15.36, 0.29, 8.11, 0xe6ded1);
  if (j % 2 == 0) sign(s, 14.32, 4.356, 3, 0.522, "vetta", -PI / 2);
  if (j % 3 == 0) {
    block(s, 15.43, 9.24, 0.055, 4.41, 0.055, white);
    sign(
      s - 0.99,
      15.46,
      10.59,
      1.98,
      0.95,
      j % 2 ? "monte" : "vetta",
      -PI / 2
    );
  }
}
for (let j = 0; j < 9; j++) {
  let s = -67 + j * 13.2;
  for (let f = 0; f < 10; f++) {
    block(s, -16.52 - f * 0.858, 1.1 + f * 0.441, 1.05, 0.53, 13.22, 0xa39e92);
    block(s, -16.66 - f * 0.858, 1.43 + f * 0.441, 0.32, 0.12, 12.04, 0x263342);
    block(
      s - 6.25,
      -16.52 - f * 0.858,
      1.38 + f * 0.441,
      0.95,
      0.048,
      0.92,
      0xe7bc5c
    );
  }
  for (let edge of [-1, 1]) {
    block(
      s + edge * 6.06,
      -20.38,
      4.32,
      0.046,
      0.055,
      8.78,
      alloy,
      "metal",
      PI / 2,
      -0.475
    );
    for (let f of [0, 3, 6, 9])
      block(
        s + edge * 6.06,
        -16.52 - f * 0.858,
        1.855 + f * 0.441,
        0.049,
        1.01,
        0.049,
        alloy,
        "metal"
      );
  }
  block(s, -20.85, 8.6, 13.75, 0.28, 13.29, 0xb4b5ae, "flat", 0, 0, -0.12);
  block(s, -14.07, 7.781, 0.3, 0.672, 13.22, red);
  for (let a of [-24, -15])
    block(s - 6.4, a, 4.23, 0.188, 8.39, 0.197, 0x46494b);
}
for (let s of [
  -107, -71, -27, 16, 52, 97, 133, 176, 230, 715, 824, 1012, 1233, 1695, 1950,
  2166, 2290,
]) {
  for (let i of [-1, 1]) {
    cyl(
      ...loc(s, i * 13.71, 6.61),
      0.092,
      13.22,
      0x676660,
      "y",
      "metal",
      8,
      0.143
    );
    block(s, 13.71 * i, 13.22, 2.66, 1.14, 0.24, black);
    for (let j = -2; j <= 2; j++)
      block(
        s - 0.145,
        13.71 * i + j * 0.5,
        13.22,
        0.404,
        0.91,
        0.1,
        0xffecc4,
        "lamp"
      );
  }
}
if (city) {
  const { buildCity } = await import("./city.mjs");
  buildCity({ box, mesh, block, cyl, sign });
} else {
  // Mountain terrain and forest
  function terrain(x, z) {
    let base =
      2 +
      18 * exp(-((x - 482) ** 2 + (z + 300) ** 2) / 74000) +
      6 * exp(-((x - 224) ** 2 + (z + 398) ** 2) / 41000);
    let near = 1e9,
      y = 0;
    for (let i = 0; i < N; i += 5) {
      let p = road[i],
        d = (p.x - x) ** 2 + (p.z - z) ** 2;
      if (d < near) {
        near = d;
        y = p.y;
      }
    }
    near = sqrt(near);
    let h =
      base -
      4 +
      sin(x * 0.041 + z * 0.014) * 3.7 +
      sin(z * 0.052) * 3 +
      sin(x * 0.014 - z * 0.021) * 4 +
      max(0, near - 46) * (0.19 + 0.14 * sin(z * 0.02 + x * 0.025));
    let t = min(1, max(0, (near - 26) / 45));
    return [near, (1 - t) * (y - 1.4) + t * h];
  }
  let land = [];
  for (let z = -900; z <= 800; z += 10) {
    let row = [];
    for (let x = -510; x <= 1070; x += 10)
      row.push([x, terrain(x, z)[1], z, x / 16, z / 16]);
    land.push(row);
  }
  strip(land, 0xada787, "grass", true);
  sets["0:rock"] = [0, 1, 2].map(alpine);
  function tree(x, y, z, h, quality) {
    let tint0 = tint(0xcfd6c4, 0.64 + rnd() * 0.92),
      a = rnd() * PI,
      w = h * (0.35 + rnd() * 0.23),
      m = "fir" + ((rnd() * 3) | 0);
    for (let j = 0; j < (quality ? 3 : 2); j++)
      panel(
        x,
        y + h * 0.5,
        z,
        w,
        h,
        m,
        a + (j * PI) / (quality ? 3 : 2),
        0,
        tint0
      );
  }
  for (let j = 0; j < 3320; j++) {
    let s = rnd() * L,
      i = rnd() < 0.5 ? 1 : -1,
      d = 15 + rnd() ** 1.4 * 111;
    if (s < 84 || s > L - 145) continue;
    let p = at(s, i * d),
      [n, y] = terrain(p.x, p.z);
    if (n < 15 || (p.x > -32 && p.x < 40 && abs(p.z) < 153)) continue;
    tree(p.x, y - 0.76, p.z, 5 + rnd() ** 1.6 * 18, n < 42);
  }
  for (let j = 0; j < 100; j++) {
    let x = rnd() * 820 - 110,
      z = rnd() * 980 - 543,
      [n, y] = terrain(x, z);
    if (n < 55) continue;
    let w = 8 + rnd() * 6,
      h = 6 + rnd() * 9;
    box(x, y + h / 2 - 2, z, w, h + 4, 9, 0xc4b699, "stone");
    for (let i of [-1, 1])
      box(
        x + w * 0.255 * i,
        y + h + 1,
        z,
        w * 0.59,
        0.54,
        10,
        0x7c4335,
        "flat",
        0,
        0,
        -i * 0.372
      );
    for (let i of [-1, 1])
      for (let k = -1; k <= 1; k++)
        box(
          x + k * w * 0.27,
          y + h * 0.68,
          z + i * 4.52,
          1.42,
          1.742,
          0.12,
          0x2a3638
        );
  }
  for (let j = 0; j < 36; j++) {
    let s = 135 + rnd() * (L - 286),
      p = at(s, 14.9 * (rnd() < 0.5 ? 1 : -1));
    cyl(p.x, p.y + 3.25, p.z, 0.052, 6.5, alloy, "y");
    panel(p.x, p.y + 5.15, p.z, 3.54, 0.85, "monte", -p.a, 0, 0xffffff, PI / 2);
  }
}
// Rubber along the braking line
for (let d of [-0.83, 0.83]) {
  for (let s0 of bends) {
    let rows = [];
    for (let k = -39; k < 39; k++) {
      let s = s0 + k * 1.8,
        mid =
          d +
          Math.max(-3.5, Math.min(3.5, at(s + 6).k * 154 - at(s + 38).k * 96));
      let wid = 0.035 + 0.92 * Math.sin((PI * (k + 39)) / 78);
      rows.push([
        [...loc(s, mid - wid, 0.017), 0, k / 16],
        [...loc(s, mid + wid, 0.017), 1, k / 16],
      ]);
    }
    strip(rows, 0xffffff, "rubberline");
  }
}
for (let j = 0; j < 980; j++) {
  let p = at(rnd() * L, (9.4 + rnd() * 2.37) * (rnd() < 0.5 ? 1 : -1));
  let h = 0.06 + rnd() * 0.1;
  for (let i = 0; i < 3; i++) {
    let a = rnd() * PI,
      d = 0.12 * rnd();
    surface(
      [
        p.x + d,
        p.y - 0.04,
        p.z,
        p.x + 0.03 + d,
        p.y + h,
        p.z + 0.017,
        p.x + d + 0.039 * cos(a),
        p.y - 0.04,
        p.z + 0.039 * sin(a),
      ],
      [0, 0, 0, 1, 1, 0],
      [0, 1, 2],
      tint(0x787642, 0.62 + rnd() * 0.91),
      "flat"
    );
  }
}
// World-space batches for both renderers.
// Bake sky occlusion into static vertex colors. Sample eight nearby horizons.
{
  const surfaces = Object.entries(sets)
    .filter(([k]) => /^0:(flat|metal|grass|stone|road)$/.test(k))
    .flatMap(([, gs]) => gs);
  const heights = new Map(),
    stride = 10000;
  const cell = (p, i) =>
    Math.round(p.getX(i) / 2) * stride + Math.round(p.getZ(i) / 2);
  for (const {
    attributes: { position: p },
  } of surfaces) {
    for (let i = 0; i < p.count; i++) {
      const key = cell(p, i);
      heights.set(key, max(heights.get(key) ?? -Infinity, p.getY(i)));
    }
  }
  const rays = [
    1,
    -1,
    stride,
    -stride,
    stride + 1,
    stride - 1,
    1 - stride,
    -1 - stride,
  ];
  for (const {
    attributes: { position: p, color: c },
  } of surfaces) {
    for (let i = 0; i < p.count; i++) {
      const key = cell(p, i),
        y = p.getY(i) + 0.4;
      let shade = 0;
      for (const ray of rays) {
        const near = (heights.get(key + ray) ?? y) - y,
          far = (heights.get(key + 3 * ray) ?? y) - y;
        shade += min(1, max(0, near / 3, far / 9)) / 8;
      }
      c.setXYZ(
        i,
        c.getX(i) * (1 - 0.38 * shade),
        c.getY(i) * (1 - 0.34 * shade),
        c.getZ(i) * (1 - 0.26 * shade)
      );
    }
  }
}
let out = [],
  count = 0;
function pack(k, arr) {
  const [id, m] = k.split(":"),
    g = mergeGeometries(arr),
    a = g.attributes,
    n = a.position.count,
    indices = g.index.array;
  let bytes = Buffer.alloc(44 + n * 36 + indices.length * 4);
  bytes.writeInt32LE(+id);
  bytes.write(city && m === "monte" ? "nova" : m, 4, 32);
  bytes.writeInt32LE(n, 36);
  bytes.writeInt32LE(indices.length, 40);
  let data = new Float32Array(bytes.buffer, bytes.byteOffset + 44, n * 9),
    buf = new Uint8Array(data.buffer, data.byteOffset);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < 3; j++) {
      data[i * 9 + j] = a.position.array[3 * i + j];
      data[i * 9 + 3 + j] = a.normal.array[3 * i + j];
      buf[i * 36 + 32 + j] = min(
        255,
        Math.round(255 * Math.pow(a.color.array[3 * i + j], 1 / 2.2))
      );
    }
    data[i * 9 + 6] = a.uv.array[2 * i];
    data[i * 9 + 7] = a.uv.array[2 * i + 1];
    buf[i * 36 + 35] = 255;
  }
  new Uint32Array(
    bytes.buffer,
    bytes.byteOffset + 44 + n * 36,
    indices.length
  ).set(indices);
  out.push(bytes);
  count += indices.length / 3;
}
for (let [k, gs] of Object.entries(sets)) {
  let batch = [],
    n = 0;
  for (let g of gs) {
    batch.push(g);
    n += g.attributes.position.count;
    if (n > 54000) {
      pack(k, batch);
      batch = [];
      n = 0;
    }
  }
  if (batch.length) pack(k, batch);
}
fs.writeFileSync(
  dir + (city ? "city.bin" : "mountain.bin"),
  Buffer.concat(out)
);
console.log("triangles", count, "batches", out.length, bends);

await import("./crowd.mjs");
