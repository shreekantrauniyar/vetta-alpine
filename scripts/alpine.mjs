import * as T from "three";
const { sin, cos, abs, floor, PI } = Math;
const smooth = (t) => t * t * (3 - 2 * t);
const mix = (a, b, t) => a + (b - a) * t;
function hash(i, j) {
  let x = Math.imul(i, 374761393) + Math.imul(j, 668265263);
  x = Math.imul(x ^ (x >>> 13), 1274126177);
  return ((x ^ (x >>> 16)) >>> 0) / 2147483648 - 1;
}
function noise(x, y) {
  let i = floor(x),
    j = floor(y),
    a = smooth(x - i),
    b = smooth(y - j);
  return mix(
    mix(hash(i, j), hash(i + 1, j), a),
    mix(hash(i, j + 1), hash(i + 1, j + 1), a),
    b
  );
}
export function alpine(band) {
  const cols = [768, 1024, 1024][band],
    rows = [25, 34, 32][band];
  let positions = [],
    uv = [],
    indices = [],
    colors = [],
    samples = [];
  for (let j = 0; j <= cols; j++) {
    let a = ((j % cols) * 2 * PI) / cols,
      x = sin(a),
      z = cos(a),
      offset = 39 * band;
    const field = (freq, t = 0) =>
      noise(offset + x * freq + t, z * freq + t * 0.65);
    let summit =
      [130, 292, 455][band] +
      field(4) * 77 +
      field(11) * 68 +
      field(23) * 38 +
      field(62) * 16 +
      field(145) * 7;
    for (let k = 0; k <= rows; k++) {
      let u = k / rows,
        v = 1 - u,
        warp = field(8, u) * 0.52;
      let spine = abs(field(16, u * 1.7 + warp)),
        crags = abs(field(49, u * 3 + warp));
      let n = field(106, u * 7) + 0.55 * field(221, u * 17);
      let r =
        [562, 916, 1330][band] +
        u * [305, 422, 475][band] +
        field(5) * 55 +
        spine * 80 +
        crags * 24 +
        9 * n;
      let y =
        -61 +
        (summit + 61) * u +
        (1 - v ** 4) *
          v ** 0.45 *
          (49 - 87 * spine - 39 * crags + 12 * n + field(25, u * 5) * 28);
      positions.push(245 + r * x, y, -127 + r * z);
      uv.push((j / cols) * 96, k * 0.63 + field(9) * 0.8);
      samples.push([y, spine, crags, n, field(12, u * 2)]);
      let i = j * (rows + 1) + k;
      if (k && j)
        indices.push(i - rows - 2, i - rows - 1, i, i - rows - 2, i, i - 1);
    }
  }
  let geo = new T.BufferGeometry();
  geo.setIndex(indices);
  geo.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geo.computeVertexNormals();
  let c = new T.Color(),
    pine = new T.Color(0x334c38),
    meadow = new T.Color(0x83905a),
    stone = new T.Color(0x817971),
    ice = new T.Color(0xf5f8ff);
  for (let i = 0; i < samples.length; i++) {
    let [y, s, g, n, d] = samples[i],
      slope = 1 - abs(geo.attributes.normal.getY(i));
    let fade = (t) => smooth(T.MathUtils.clamp(t, 0, 1));
    c.copy(pine).lerp(meadow, fade(0.42 + d + n * 0.28));
    c.lerp(stone, fade((y - 92) / 80 + slope * 1.4 + d * 0.4));
    c.multiplyScalar(
      0.94 - 0.31 * s - 0.16 * g + n * 0.13 + 0.09 * sin(y * 0.44 + d * 7)
    );
    let snow = fade(
      (y - 187 + 42 * s + 22 * g + 18 * n + 28 * d - slope * 192) / 36
    );
    c.lerp(ice, snow * 0.98);
    colors.push(c.r, c.g, c.b);
  }
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  return geo;
}
