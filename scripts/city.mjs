import * as T from "three";
import { rnd } from "./art.mjs";
import { at, L, road } from "../src/track.mjs";

export function buildCity({ box, mesh, block, cyl, sign }) {
  const white = 0xe9e2d8,
    night = 0x172944,
    mint = 0x40fff0,
    pink = 0xff478d;
  function beam(a, b, r, c, m = "flat") {
    const v = new T.Vector3(...b).sub(new T.Vector3(...a));
    const rod = new T.CylinderGeometry(r, r, v.length(), 6);
    rod.applyQuaternion(
      new T.Quaternion().setFromUnitVectors(
        new T.Vector3(0, 1, 0),
        v.normalize()
      )
    );
    mesh(rod, c, m, ...a.map((x, i) => (x + b[i]) / 2));
  }
  box(-445, -2.15, -50, 1930, 4, 2400, 0x88818a);
  const water = new T.PlaneGeometry(3600, 3600);
  for (let i = 0; i < 4; i++)
    water.attributes.uv.setXY(
      i,
      water.attributes.uv.getX(i) * 80,
      water.attributes.uv.getY(i) * 48
    );
  mesh(water, 0xffffff, "bay", 300, -3, 0, 0, -Math.PI / 2);
  // Repeated window modules keep high-rises to one box per shaft.
  for (let x = -550; x < 490; x += 56)
    for (let z = -860; z < 735; z += 55) {
      const X = x + rnd() * 10,
        Z = z + rnd() * 10;
      if (
        rnd() < 0.22 ||
        road.some((p) => (p.x - X) ** 2 + (p.z - Z) ** 2 < 51 ** 2)
      )
        continue;
      const w = 22 + rnd() * 16,
        d = 21 + rnd() * 16,
        h = 16 + Math.pow(rnd(), 2) * 130 + (X < 0 ? 22 : 0);
      const tower = new T.BoxGeometry(w, h, d),
        uv = tower.attributes.uv;
      for (let i = 0; i < uv.count; i++)
        uv.setXY(i, uv.getX(i) * 0.75, (uv.getY(i) * Math.ceil(h / 4)) / 16);
      mesh(
        tower,
        [0x99edff, 0xefddff, 0xffffff, 0x91b9df][Math.floor(rnd() * 4)],
        "facade",
        X,
        h / 2 - 0.2,
        Z
      );
      const accent = rnd() < 0.5 ? mint : pink;
      box(X, h, Z, w + 0.7, 0.8, d + 0.7, white);
      box(X, h + 2, Z, w * 0.58, 4, d * 0.57, night);
      box(X, 4, Z, w + 4, 8, d + 4, 0x485267, "glass");
      box(X, 8, Z, w + 5, 0.4, d + 5, accent, "neon");
      if (h > 82) {
        box(X, h - 0.9, Z, w + 0.3, 0.55, d + 0.3, accent, "neon");
        for (const i of [-1, 1])
          box(X + (i * w) / 2, h / 2, Z + d / 2, 0.7, h, 0.7, white);
        cyl(X, h + 11, Z, 0.23, 17, white, "y", "flat", 6);
        box(X, h + 20, Z, 0.85, 0.85, 0.85, pink, "neon");
      } else
        for (let y = 12; y < h; y += 9) box(X, y, Z, w + 2, 0.48, d + 2, white);
    }
  // The eastern straight follows a cable-stayed viaduct.
  box(533, -0.6, -55, 34, 1, 583, 0x626782);
  for (const z of [-94, 94])
    for (const side of [-1, 1]) {
      const x = 535 + side * 13.6;
      beam([x, -3, z], [535 + side * 6, 43, z], 1.2, white);
      beam([535 + side * 6, 43, z], [535 + side * 6, 47, z], 1, mint, "neon");
      if (side === 1) box(535, 30, z, 17, 1.6, 2, white);
      for (let i = 1; i <= 9; i++)
        for (const dir of [-1, 1])
          beam(
            [535 + side * (6 + i * 0.34), 44 - i * 2, z],
            [x, 0, z + dir * (85 - i * 8)],
            0.105,
            white
          );
    }
  // Marina and observation wheel.
  for (let j = 0; j < 19; j++) {
    const x = 575 + rnd() * 130,
      z = -410 + j * 45;
    box(x, -2, z, 7, 2.6, 22, white);
    box(x, -0.35, z, 5, 1.7, 12, night);
    box(x, 0.6, z, 6, 0.4, 14, white);
    beam([x, 0, z], [x, 7, z], 0.11, white);
  }
  const center = [577, 35, 343];
  const rim = (a) => [center[0] + 33 * Math.cos(a), 35 + 33 * Math.sin(a), 343];
  for (let j = 0; j < 36; j++) {
    const p = rim((j * Math.PI) / 18);
    beam(p, rim(((j + 1) * Math.PI) / 18), 0.48, mint, "neon");
    beam(center, p, 0.15, white);
    box(...p, 3, 3, 3, j % 2 ? pink : white, "neon");
  }
  for (const i of [-1, 1]) beam(center, [577 + i * 16, -4, 343], 1, white);
  box(577, -2, 343, 60, 3, 24, night);
  // Waterfront promenade and palm crowns.
  // Keep shop fronts close to the kerb. Leave the bridge and pit lane open.
  function storefront(s, d, y, w, h, row, windows, angle) {
    const p = at(s, d),
      plane = new T.PlaneGeometry(w, h),
      uv = plane.attributes.uv;
    for (let j = 0; j < 4; j++)
      uv.setXY(
        j,
        (windows ? 0.502 : 0.002) + 0.496 * uv.getX(j),
        1 - (row + 0.01 + 0.98 * (1 - uv.getY(j))) / 8
      );
    mesh(plane, 0xffffff, "arcade", p.x, y, p.z, -p.a + angle);
  }
  for (let s = 0; s < L - 10; s += 16) {
    const point = at(s);
    if (point.x > 501) continue;
    for (let i = -8; i <= 8; i++) {
      const y = 9.6 + 0.024 * i * i;
      sign(s, i * 1.58, y, 1.85, 1.85, "festoon");
    }
    for (const side of [-1, 1]) {
      block(s, side * 12.95, 5.6, 0.105, 11.7, 0.105, night);
      if (s < 155 || s > L - 155) continue;
      const row = Math.floor(rnd() * 8),
        h = 10 + Math.floor(rnd() * 5) * 3;
      const yaw = (-side * Math.PI) / 2;
      const width = 16 * (1 - point.k * side * 19);
      block(s, side * 22, h / 2, 8, h, width + 0.15, night);
      block(s, side * 17.94, h / 2, 0.11, h, width, 0x88798e, "facade");
      storefront(s, side * 17.76, 2.4, width * 0.94, 4.5, row, true, yaw);
      storefront(s, side * 17.64, 5.8, width * 0.72, 2.2, row, false, yaw);
      block(s, side * 17.25, 4.63, 1.7, 0.16, width, 0xffbd76, "neon");
      block(
        s,
        side * 17.6,
        h,
        0.8,
        0.15,
        width,
        side > 0 ? pink : mint,
        "neon"
      );
      block(s, side * 15.75, 8, 4.6, 2.38, 0.26, night);
      storefront(
        s - 0.15,
        side * 15.75,
        8,
        4.55,
        2.34,
        (row + 2) % 8,
        false,
        0
      );
      for (let j = 0; j < 4; j++)
        block(
          s + j * 4,
          side * 11.7,
          0.24,
          0.4,
          0.49,
          4,
          j % 2 ? 0xf6ae31 : night
        );
    }
  }
  for (let s = 176; s < L - 162; s += 25) {
    const p = at(s);
    if (p.x > 500) continue;
    for (const side of [-1, 1]) {
      const { x, z } = at(s, side * 17);
      const h = 7 + rnd() * 6;
      cyl(x, h / 2, z, 0.16, h, 0x946441, "y", "flat", 7, 0.34);
      box(x, 0.35, z, 3, 0.8, 3, white);
      for (let j = 0; j < 10; j++) {
        const angle = j * 2.4,
          reach = 3 + rnd() * 2;
        const leaf = new T.BufferGeometry();
        leaf.setAttribute(
          "position",
          new T.Float32BufferAttribute(
            [
              0,
              0,
              0,
              1.8,
              1,
              -0.6,
              2.4,
              1.35,
              0,
              1.8,
              1,
              0.6,
              reach,
              -rnd() * 2,
              0,
            ],
            3
          )
        );
        leaf.setIndex([0, 1, 2, 0, 2, 3, 2, 1, 4, 2, 4, 3]);
        mesh(leaf, j % 2 ? 0x38764c : 0x80ad55, "flat", x, h, z, angle);
      }
      block(s + 7, side * 13.5, 4, 0.17, 8, 0.17, night);
      block(s + 7, side * 12, 8, 3.2, 0.16, 0.32, night);
      block(s + 7, side * 11, 7.88, 1.1, 0.09, 0.28, white, "lamp");
      if (Math.floor(s / 25) % 4 === 0) {
        block(s + 7, side * 14.6, 5, 4, 2, 0.23, night);
        sign(s + 6.85, side * 14.6, 5, 3.55, 0.82, "nova", 0);
      }
    }
  }
}
