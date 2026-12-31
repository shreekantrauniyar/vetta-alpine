// Pre-render the same 28 driver-side spectator poses into an atlas at build time.
import { fan } from "../src/fans.mjs";
import { createCanvas } from "@napi-rs/canvas";
import { writeFileSync } from "node:fs";
import * as T from "three";
const canvas = createCanvas(7 * 96, 4 * 224),
  ctx = canvas.getContext("2d");
const sun = new T.Vector3(0.6, 1, 0.45).normalize();
for (let n = 0; n < 28; n++) {
  const g = fan(n),
    faces = [],
    { position, color } = g.attributes;
  const pt = (i) => new T.Vector3().fromBufferAttribute(position, i);
  for (let j = 0; j < g.index.count; j += 3) {
    const i = g.index.getX(j),
      a = pt(i),
      b = pt(g.index.getX(j + 1)),
      c = pt(g.index.getX(j + 2));
    const normal = b.clone().sub(a).cross(c.clone().sub(a)).normalize();
    if (normal.z <= 0) continue;
    const paint = new T.Color()
      .fromBufferAttribute(color, i)
      .multiplyScalar(0.64 + 0.62 * Math.max(0, sun.dot(normal)));
    faces.push({
      points: [a, b, c],
      depth: a.z + b.z + c.z,
      paint: paint.getStyle(),
    });
  }
  for (const f of faces.sort((a, b) => a.depth - b.depth)) {
    ctx.fillStyle = ctx.strokeStyle = f.paint;
    ctx.lineWidth = 0.78;
    ctx.beginPath();
    for (const v of f.points)
      ctx.lineTo(
        (n % 7) * 96 + 48 + 100 * v.x,
        Math.floor(n / 7) * 224 + 217 - 100 * v.y
      );
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
}
writeFileSync(".generated/stand.png", canvas.toBuffer("image/png"));
