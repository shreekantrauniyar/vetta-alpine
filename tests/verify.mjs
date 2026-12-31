import fs from "node:fs";
import z from "node:zlib";
import * as T from "three";
import { makeScene, environment } from "../src/scene.mjs";
import { cars, clock, H, rank, step, reset } from "../src/sim.mjs";
import { hud } from "../src/hud.mjs";
import { createCanvas, loadImage } from "@napi-rs/canvas";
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
let { scene, camera, animate, clear, setPerformance } = makeScene(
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
const posters = await loadImage(Buffer.from(assets["circuits.png"], "base64"));
assert.equal(posters.width, 512);
assert.equal(posters.height, 512);
for (const [w, h, touch] of [
  [1024, 768, true],
  [1194, 834, true],
  [844, 390, true],
  [1366, 768, false],
  [1920, 1080, false],
]) {
  const ctx = createCanvas(w, h).getContext("2d");
  const targets = hud(ctx, w, h, {
    state: "menu",
    car: cars,
    posters,
    level: 2,
    best: 83,
    touch,
  });
  assert.deepEqual(targets.map((b) => b.id).sort(), [
    "alpine",
    "city",
    "friends",
    "level0",
    "level1",
    "level2",
    "mute",
    "quality",
    "start",
  ]);
  for (const [i, a] of targets.entries()) {
    assert(
      a.x >= 0 && a.y >= 0 && a.x + a.w <= w && a.y + a.h <= h,
      a.id + " out of bounds"
    );
    if (["alpine", "city"].includes(a.id)) assert(a.w >= 100 && a.h >= 44);
    for (const b of targets.slice(i + 1)) {
      assert(
        a.x + a.w <= b.x ||
          b.x + b.w <= a.x ||
          a.y + a.h <= b.y ||
          b.y + b.h <= a.y,
        a.id + " overlaps " + b.id
      );
    }
  }
}
console.log("Menu controls OK");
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
const wheels = scene.getObjectByName("Distant wheels");
const pools = scene.getObjectByName("Road lighting");
for (const quality of [false, true, false]) {
  setPerformance(quality);
  // Exercise changes in camera, pose, wheel detail and driver seat.
  for (const s of [0, 260, 556, 925, 1200, 1680, 2100]) {
    for (const car of cars) car.s = s + car.id * 18;
    for (const local of [0, 3, 5]) {
      animate(cars, "chase", "race", 0, 1, 1 / 60, local);
      assert(wheels.count > 0 && wheels.count <= 20);
      assert(wheels.instanceMatrix.array.every(Number.isFinite));
      if (process.env.VETTA_MAP === "city") {
        assert(pools.count > 0 && pools.count <= 12);
        assert(pools.instanceMatrix.array.every(Number.isFinite));
      } else assert(!pools);
      assert(camera.quaternion.toArray().every(Number.isFinite));
    }
  }
}
console.log("Chase views and vehicle details OK");
