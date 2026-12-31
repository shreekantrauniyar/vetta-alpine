import { at } from "./track.mjs";
export const colors = [
  0xff5422, 0xf0ebda, 0x1995d0, 0xeeba11, 0x23b199, 0xb82536,
];
export const names = [
  "YOU",
  "L. RIVA",
  "S. ITO",
  "M. COSTA",
  "R. NAIR",
  "F. KLEIN",
];
export function pose(c, mode = "chase", orbit = 0, lookAhead = 0) {
  let p = at(c.s, c.d),
    a = p.a + c.h,
    g = Math.atan(p.g),
    b = p.y + c.bounce;
  let body = [p.x, b, p.z, -a, g + c.pitch, c.roll];
  function offset(x, y, z, A = a) {
    return [
      p.x + x * Math.cos(A) - z * Math.sin(A),
      b + y - z * p.g,
      p.z + z * Math.cos(A) + x * Math.sin(A),
    ];
  }
  let wheels = [];
  for (let i of [-1, 1])
    for (let j of [-1, 1]) {
      let z = j < 0 ? -1.36 : 1.32,
        x = i * 0.833;
      wheels.push([
        ...offset(x, 0.344 - c.bounce * 0.65, z),
        -a + (i < 0 ? Math.PI : 0) - (j < 0 ? c.steer : 0),
        -i * c.spin,
        0,
      ]);
    }
  let pos, target, fov;
  if (mode == "menu") {
    pos = offset(4.12 + orbit, 1.52, 5.51);
    target = offset(-1.38, 0.782, 0.725);
    fov = 35;
  } else if (mode == "hood") {
    pos = offset(0, 1.127, -0.86);
    target = offset(0, 1.06, -13.1);
    fov = 65;
  } else {
    let A = a - c.w * 0.107;
    pos = offset(
      0,
      2.176 + 0.003 * Math.abs(c.u),
      6.21 + 0.007 * Math.abs(c.u),
      A
    );
    target = offset(lookAhead, 0.58, -9.25, A);
    fov = 53 + Math.max(0, c.u) * 0.086;
  }
  return { body, wheels, pos, target, fov };
}
