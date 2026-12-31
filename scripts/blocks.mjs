import * as T from "three";
import { at, L, road } from "../src/track.mjs";
import {
  GLASS,
  BRICK,
  DECO,
  HOTEL,
  LOFT,
  RESIDENCE,
  BRONZE,
  GALLERY,
  shops,
} from "./architecture.mjs";

// Stable parcels so lighting or storefront changes don't move the skyline.
function random(seed) {
  return () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}
const ivory = 0xe9dcca,
  iron = 0x293441,
  amber = 0xffb45a;
export function buildings({ mesh, box, cyl }) {
  // Map whole windows to each elevation, including the exposed end walls.
  function shell(x, z, y, w, h, d, angle, style, round = null) {
    const g = round
      ? new T.CylinderGeometry(
          round.top,
          round.bottom,
          2,
          4,
          1,
          true,
          round.start,
          (2 * Math.PI) / 3
        )
      : new T.BoxGeometry();
    const { uv, normal } = g.attributes;
    const r = random(Math.floor(x * 301 + z * 349 + y * 19));
    const floors = Math.min(16, Math.max(1, Math.round(h / 3.5)));
    const row = Math.floor(r() * (17 - floors));
    for (let j = 0; j < uv.count; j++) {
      const length = Math.abs(normal.getX(j)) > 0.5 ? d : w;
      const bays = round ? 8 : Math.min(8, Math.max(1, Math.round(length / 3)));
      const col = (Math.floor(j / 4) * 3 + row) % (9 - bays);
      const u =
        Math.abs(normal.getY(j)) > 0.5
          ? 0.012
          : col + 0.025 + (bays - 0.05) * uv.getX(j);
      uv.setXY(
        j,
        ((style % 4) + u / 8) / 4,
        1 -
          (Math.floor(style / 4) +
            (row + 0.025 + (floors - 0.05) * (1 - uv.getY(j))) / 16) /
            2
      );
    }
    if (round) g.scale(w / 2, h / 2, d / 2);
    else g.scale(w, h, d);
    mesh(
      g,
      [0xffffff, 0xdaf1ff, 0xffe9d1, 0xd6d2ea][Math.floor(r() * 4)],
      "facade",
      x,
      y + h / 2,
      z,
      angle
    );
  }
  // Distinct commercial, waterfront and residential skylines.
  for (let x = -550; x < 490; x += 56)
    for (let z = -860; z < 735; z += 55) {
      const r = random((x + 560) * 317 + (z + 900) * 97);
      const X = x + r() * 10,
        Z = z + r() * 10;
      if (
        r() < 0.22 ||
        road.some((p) => (p.x - X) ** 2 + (p.z - Z) ** 2 < 51 ** 2)
      )
        continue;
      const w = 23 + r() * 12,
        d = 22 + r() * 12;
      const kind = Math.floor(r() * 6);
      const h = 24 + Math.floor(r() ** 1.6 * (Z < 0 ? 39 : 24)) * 3.5;
      const accent = [amber, 0x69ebfa, 0xff6477, ivory][Math.floor(r() * 4)];
      const slab = (y, width, depth, height, color, mat = "flat") =>
        box(X, y, Z, width, height, depth, color, mat);
      function tower(start, height, width, depth, style, offset = 0) {
        // Limit how far a single set of windows stretches on tall towers.
        const n = Math.ceil(height / 56);
        for (let j = 0; j < n; j++)
          shell(
            X + offset,
            Z,
            start + (j * height) / n,
            width,
            height / n,
            depth,
            0,
            style
          );
      }
      if (kind === 0) {
        // Tapered cylindrical hotels, with illuminated rooftop restaurants.
        const radius = Math.min(w, d) / 2;
        // Split the tower into three arcs and stack sections to keep windows at room scale.
        const sections = Math.ceil(h / 56);
        for (let j = 0; j < sections; j++)
          for (let arc = 0; arc < 3; arc++)
            shell(
              X,
              Z,
              -0.2 + (j * h) / sections,
              radius * 2,
              h / sections,
              radius * 2,
              0,
              HOTEL,
              {
                start: (arc * 2 * Math.PI) / 3,
                top: 1 - (0.12 * (j + 1)) / sections,
                bottom: 1 - (0.12 * j) / sections,
              }
            );
        cyl(X, h, Z, radius * 0.91, 0.65, accent, "y", "neon", 12);
        cyl(X, h + 1.9, Z, radius * 0.72, 3.4, iron, "y", "flat", 12);
      } else if (kind === 1) {
        tower(-0.2, h * 0.68, w, d, DECO);
        tower(h * 0.68 - 0.2, h * 0.22, w * 0.72, d * 0.74, BRONZE);
        tower(h * 0.9 - 0.2, h * 0.1, w * 0.43, d * 0.44, DECO);
        slab(h, w * 0.46, d * 0.47, 0.6, amber, "neon");
        cyl(X, h + 6, Z, 0.12, 12, ivory, "y", "flat", 5, 0.95);
      } else if (kind === 2) {
        // Unequal twin towers with an enclosed sky bridge.
        tower(-0.2, h, w * 0.39, d, GLASS, -w * 0.3);
        tower(-0.2, h * 0.8, w * 0.39, d, BRONZE, w * 0.3);
        slab(h * 0.6, w * 0.24, d * 0.46, 4, iron);
        slab(h * 0.6 - 1.8, w * 0.24, d * 0.48, 0.4, accent, "neon");
      } else if (kind === 3) {
        tower(-0.2, h * 0.66, w, d, RESIDENCE);
        tower(h * 0.66 - 0.2, h * 0.34, w * 0.65, d * 0.78, HOTEL, w * 0.15);
        slab(h * 0.66, w + 1, d + 1, 0.55, ivory);
      } else if (kind === 4) {
        tower(-0.2, h, w, d, GLASS);
        for (const i of [-1, 1])
          box(
            X + i * w * 0.45,
            h / 2,
            Z + d * 0.5,
            0.45,
            h,
            0.5,
            accent,
            "neon"
          );
        slab(h, w + 1, d + 1, 1, iron);
        slab(h + 3, w * 0.5, d * 0.67, 6, iron);
      } else {
        const height = Math.min(48, h);
        tower(-0.2, height, w, d, Z > 0 ? BRICK : LOFT);
        slab(height, w + 1, d + 1, 1, ivory);
        cyl(X, height + 3, Z, 3, 6, iron, "y", "flat", 8);
      }
    }
  // Different lot widths and businesses on each side of the course.
  for (const side of [-1, 1]) {
    const r = random(13591 + side * 1731),
      pick = (a) => a[Math.floor(r() * a.length)];
    let previous = -1,
      lastShop = -1;
    for (let start = 152; start < L - 170; ) {
      const span = 12 + Math.floor(r() * 11),
        s = start + span / 2;
      start += span;
      const p = at(s);
      if (p.x > 486) continue;
      const district =
        p.z < -305
          ? [GLASS, BRONZE, DECO, HOTEL]
          : p.z < 0
          ? [BRICK, LOFT, GALLERY, DECO]
          : [RESIDENCE, HOTEL, GALLERY, BRICK];
      const style = pick(district.filter((k) => k !== previous));
      previous = style;
      const shop = pick(
        [
          [1, 9, 15],
          [3, 5, 8],
          [0, 2, 4],
          [6, 7, 13],
          [2, 9, 14],
          [5, 8, 11],
          [4, 12, 13],
          [10, 11, 15],
        ][style].filter((k) => k !== lastShop)
      );
      lastShop = shop;
      const accent = Number("0x" + shops[shop][2].slice(1));
      const front = 18.5 + r() * 2.6,
        outer = side * p.k < 0;
      const width = Math.max(
        5,
        (span - 0.8) * (1 - p.k * side * (outer ? front : 26))
      );
      const levels = [8, 3, 4, 6, 2, 4, 7, 2][style] + Math.floor(r() * 3);
      const floor = 3.4,
        h = levels * floor + 5;
      const anchor = at(s, side * front),
        yaw = -p.a;
      // Local coordinates: distance along the shop, height, depth behind glass.
      function place(u, v) {
        return [
          anchor.x + side * v * Math.cos(p.a) + u * Math.sin(p.a),
          anchor.z + side * v * Math.sin(p.a) - u * Math.cos(p.a),
        ];
      }
      function part(u, y, v, w, height, depth, color, mat = "flat") {
        const [x, z] = place(u, v);
        box(x, y, z, depth, height, w, color, mat, yaw);
      }
      function panel(u, y, v, w, height, windows, blade = false) {
        const g = new T.PlaneGeometry(w, height),
          uv = g.attributes.uv;
        for (let j = 0; j < 4; j++)
          uv.setXY(
            j,
            (windows ? 0.502 : 0.002) + 0.496 * uv.getX(j),
            1 - (shop + 0.02 + 0.96 * (1 - uv.getY(j))) / shops.length
          );
        const [x, z] = place(u, v);
        mesh(
          g,
          0xffffff,
          "arcade",
          x,
          y,
          z,
          yaw - (blade ? 0 : (side * Math.PI) / 2)
        );
      }
      const [x, z] = place(0, 4.5);
      shell(x, z, 5, 9, h - 5, width, yaw, style);
      part(0, 2.4, 4.5, width, 5.2, 9, iron);
      panel(0, 2.1, -0.04, width * 0.94, 3.8, true);
      const cornice =
        style === BRICK ? 0xb78568 : style === LOFT ? iron : ivory;
      part(0, h + 0.12, 4.5, width + 0.4, 0.32, 9.5, cornice);
      if (r() < 0.6) part(width * 0.18, h + 1.15, 5, width * 0.37, 2, 4, iron);
      if (style === BRICK || style === GALLERY) {
        // Stone piers and projecting awnings.
        for (let i = -1; i <= 1; i++)
          part(i * width * 0.48, 2.46, -0.19, 0.45, 5, 0.56, cornice);
        for (let i of [-1, 1]) {
          part(
            i * width * 0.24,
            4,
            -0.92,
            width * 0.45,
            0.38,
            1.85,
            style === BRICK ? 0x8a2c26 : 0x20645f
          );
          part(
            i * width * 0.24,
            3.86,
            -1.86,
            width * 0.45,
            0.06,
            0.06,
            amber,
            "neon"
          );
        }
      } else if (style === DECO) {
        for (const i of [-1, 1]) {
          part(i * width * 0.39, h / 2 + 1, -0.38, 1, h + 2, 0.8, ivory);
          part(
            i * width * 0.39,
            h / 2 + 3,
            -0.81,
            0.12,
            h - 2,
            0.1,
            amber,
            "neon"
          );
        }
        part(0, 4.4, -1.45, width * 0.95, 0.68, 3, accent, "neon");
        part(0, h + 1, 2, width * 0.53, 2, 4, ivory);
      } else if (style === RESIDENCE || style === HOTEL) {
        for (let j = 0; j < levels; j += 2) {
          const y = 5 + j * floor;
          part(0, y, -0.72, width * 0.87, 0.24, 1.5, cornice);
          part(0, y + 0.64, -1.44, width * 0.87, 1, 0.09, 0x375568, "glass");
        }
      } else if (style === LOFT) {
        for (let j = -1; j <= 1; j++)
          part(j * width * 0.37, h + 0.85, 4, 2, 1.4, 3, iron);
        part(0, 4.2, -0.82, width, 0.25, 1.7, iron);
      } else {
        for (const i of [-1, 0, 1])
          part(i * width * 0.46, h / 2, -0.21, 0.39, h, 0.51, iron);
        part(0, h - 0.2, -0.12, width, 0.2, 0.28, accent, "neon");
        part(0, 4.12, -0.93, width, 0.18, 2, ivory);
      }
      // Alternate wall lettering, perpendicular lightboxes and marquee signs.
      const blade = style === HOTEL || style === DECO || r() < 0.36;
      if (blade) {
        const size = style === DECO ? 5.35 : 4.15;
        part(0, 7.1, -size / 2, 0.36, size * 0.29, size, iron);
        panel(-0.2, 7.1, -size / 2, size * 0.97, size * 0.255, false, true);
        if (style === HOTEL) part(0, 10.9, -0.7, 0.6, 6, 1.4, accent, "neon");
      }
      if (!blade || style === DECO) {
        const sw = Math.min(width * 0.7, 9.5);
        part(0, 5.38, -0.57, sw + 0.24, 2.13, 0.32, iron);
        panel(0, 5.38, -0.76, sw, 1.98, false);
      }
    }
  }
}
