import fs from "node:fs";
import z from "node:zlib";
import * as T from "three";
import { makeScene, environment } from "../src/scene.mjs";
import { cars, clock, H, rank, step, reset } from "../src/sim.mjs";
import { hud } from "../src/hud.mjs";
import { createCanvas } from "@napi-rs/canvas";
import assert from "node:assert/strict";
let html = fs.readFileSync("release/Vetta-GT.html", "utf8"),
  assets = JSON.parse(html.split("window.assets=")[1].split("</script>")[0]);
function binary(k) {
  let a = z.gunzipSync(Buffer.from(assets[k], "base64"));
  return a.buffer.slice(a.byteOffset, a.byteOffset + a.length);
}
let env = environment(binary("hdr")),
  tex = {};
for (let a in assets)
  if (a.endsWith(".png")) tex[a.split(".")[0]] = new T.Texture();
let { scene, camera, animate, clear } = makeScene(
  binary(process.env.VETTA_MAP === "city" ? "city" : "track"),
  tex,
  env
);
console.log("HDR", env.image.width, "meshes", scene.children.length);
let count = 0;
scene.traverse((o) => {
  if (o.isMesh) {
    count++;
    let g = o.geometry;
    g.computeBoundingSphere();
    assert(Number.isFinite(g.boundingSphere.radius));
    if (g.index)
      for (let v of g.index.array) assert(v < g.attributes.position.count);
  }
});
console.log(count, "meshes OK");
let ctx = createCanvas(1280, 720).getContext("2d");
let frame = (state, t = 0) => {
  cars.forEach((c) => (c.rank = rank(c)));
  animate(
    cars,
    state == "menu" ? "menu" : t % 2 ? "hood" : "chase",
    state,
    2,
    t,
    0.016
  );
  scene.updateMatrixWorld();
  camera.updateMatrixWorld();
  for (let a of camera.matrixWorld.elements) assert(Number.isFinite(a));
  return hud(ctx, 1280, 720, { state, car: cars, clock, count: 2 }).map(
    (x) => x.id
  );
};
for (let state of ["menu", "count", "race", "pause"])
  console.log(state, frame(state));
let contacts = 0,
  recoveries = 0;
for (let i = 0; i < H ** -1 * 300; i++) {
  step(0, 0, 0, 0, false, true, H);
  if (cars.some((c) => c.impact > 0)) contacts++;
  if (cars.some((c) => c.ghost > 0)) recoveries++;
  if (i % 120 == 0) frame("race", i / 120);
  if (cars.every((c) => c.finish)) break;
}
for (let c of cars) {
  assert(c.finish > 0 && c.times.every((t) => t > 0));
  console.log(c.rank, c.finish.toFixed(2));
}
console.log("results", frame("results"), contacts, recoveries);
reset();
clear();
for (let t = 0; t < 1500; t++) {
  step(0.73, 1, 0, t >= 500 && t < 680 ? 1 : 0, t === 910, false, H);
  if (t % 4 == 0) frame("race", t);
}
reset();
assert(cars[0].lap == 1 && clock == 0);
console.log("Reset OK");
