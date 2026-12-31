import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync as read } from "node:fs";
import { cars, step, reset, H, rank, clock } from "../src/sim.mjs";
import { at, L } from "../src/track.mjs";
import { touchPad } from "../src/input.mjs";
test("track wraps in either direction", () => {
  for (let s of [-5, 0, 32, L - 2]) {
    let a = at(s),
      b = at(s + L);
    assert.ok(Math.hypot(a.x - b.x, a.z - b.z) < 0.001);
  }
});
test("accelerate, brake, reverse, recover, restart", () => {
  reset();
  const p = cars[0];
  for (let i = 0; i < 170; i++) step(0, 1, 0, 0, false, false, H);
  assert.ok(p.u > 4);
  for (let i = 0; i < 300; i++) step(0, 0, 1, 0, false, false, H);
  assert.ok(p.u < 0);
  p.d = 10;
  step(0, 0, 0, 0, true, false, H);
  assert.ok(Math.abs(p.d) < 5 && p.ghost > 0);
  reset();
  assert.equal(clock, 0);
  assert.equal(rank(cars[0]), 6);
});
test("release contains identical assets online and offline", () => {
  const page = read("release/Vetta-GT.html", "utf8");
  const files = JSON.parse(
    page.split("window.assets=")[1].split("</script>")[0]
  );
  const bundle = read("docs/game.js", "utf8");
  assert.ok(
    bundle.startsWith(
      "window.files=" + JSON.stringify(Object.keys(files)) + ";"
    )
  );
  for (const [name, data] of Object.entries(files))
    assert.ok(
      read("docs/assets/" + name).equals(Buffer.from(data, "base64")),
      name
    );
  assert.ok(read("docs/index.html", "utf8").includes("./game.js"));
});
test("steering and throttle can be held together and released independently", () => {
  const buttons = ["KeyW", "KeyA"].map((key) => ({
    dataset: { key },
    setPointerCapture() {},
    classList: { add() {}, remove() {} },
  }));
  global.document = {
    getElementById: () => ({ querySelectorAll: () => buttons, hidden: false }),
  };
  const pad = touchPad(
    () => {},
    () => {}
  );
  buttons.forEach((b, i) =>
    b.onpointerdown({ preventDefault() {}, pointerId: i })
  );
  assert.ok(pad.has("KeyA") && pad.has("KeyW"));
  buttons[1].onpointercancel({ pointerId: 1 });
  assert.ok(!pad.has("KeyA") && pad.has("KeyW"));
  pad.show(false);
  assert.ok(!pad.has("KeyW"));
  delete global.document;
});
